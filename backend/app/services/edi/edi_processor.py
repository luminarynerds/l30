"""
EDI processor service for orchestrating EDI operations.
Handles sending orders, receiving responses, and processing transactions.
"""

import asyncio
import json
import logging
from datetime import datetime, timedelta
from decimal import Decimal
from typing import Any

from sqlalchemy import select, and_, or_
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.acquisition import PurchaseOrder, PurchaseOrderStatus
from app.models.edi import (
    EDIInvoice,
    EDIInvoiceStatus,
    EDIMessageType,
    EDIOrderResponse,
    EDIShipmentNotice,
    EDITransaction,
    EDITransactionStatus,
    VendorEDIProfile,
)
from .edi_generator import EDIGenerator
from .edi_parser import EDIParser, ParsedInvoice, ParsedOrderResponse, ParsedShipmentNotice
from .edi_transport import EDITransport

logger = logging.getLogger(__name__)


class EDIProcessor:
    """
    Main processor for EDI operations.

    Handles:
    - Sending purchase orders via EDI
    - Receiving and processing vendor responses
    - Managing transaction status and retries
    - Error handling and logging
    """

    def __init__(self, db: AsyncSession):
        """
        Initialize processor with database session.

        Args:
            db: AsyncSession for database operations
        """
        self.db = db
        self.parser = EDIParser()

    async def get_vendor_profile(self, vendor_id: int) -> VendorEDIProfile | None:
        """
        Get EDI profile for a vendor.

        Args:
            vendor_id: Vendor ID

        Returns:
            VendorEDIProfile or None if not found
        """
        result = await self.db.execute(
            select(VendorEDIProfile)
            .where(VendorEDIProfile.vendor_id == vendor_id)
            .options(selectinload(VendorEDIProfile.vendor))
        )
        return result.scalar_one_or_none()

    async def send_purchase_order(
        self,
        purchase_order_id: int
    ) -> tuple[bool, EDITransaction | None, str]:
        """
        Send a purchase order via EDI.

        Args:
            purchase_order_id: ID of the purchase order to send

        Returns:
            Tuple of (success, transaction, message/error)
        """
        # Get purchase order with items
        result = await self.db.execute(
            select(PurchaseOrder)
            .where(PurchaseOrder.id == purchase_order_id)
            .options(
                selectinload(PurchaseOrder.items),
                selectinload(PurchaseOrder.vendor),
                selectinload(PurchaseOrder.fund)
            )
        )
        po = result.scalar_one_or_none()

        if not po:
            return False, None, "Purchase order not found"

        if po.status not in [PurchaseOrderStatus.APPROVED, PurchaseOrderStatus.SUBMITTED]:
            return False, None, f"Purchase order must be approved before sending. Current status: {po.status}"

        # Get vendor EDI profile
        profile = await self.get_vendor_profile(po.vendor_id)

        if not profile:
            return False, None, "No EDI profile configured for this vendor"

        if not profile.is_enabled:
            return False, None, "EDI is not enabled for this vendor"

        if not profile.supports_orders:
            return False, None, "Vendor does not accept EDI orders"

        try:
            # Idempotency check: prevent duplicate orders for the same PO.
            # If a SENT or PENDING transaction already exists for this PO, don't resend.
            existing = await self.db.execute(
                select(EDITransaction).where(
                    EDITransaction.purchase_order_id == po.id,
                    EDITransaction.message_type == EDIMessageType.ORDERS,
                    EDITransaction.status.in_([EDITransactionStatus.SENT, EDITransactionStatus.PENDING]),
                )
            )
            if existing.scalar_one_or_none():
                return False, None, "An EDI order has already been sent or is pending for this purchase order"

            # Generate EDI message
            generator = EDIGenerator(profile)
            message, control_number = generator.generate_orders_message(po)
            filename = generator.generate_filename(po)

            # Create transaction record
            transaction = EDITransaction(
                vendor_edi_profile_id=profile.id,
                purchase_order_id=po.id,
                message_type=EDIMessageType.ORDERS,
                direction="outbound",
                interchange_control_number=control_number,
                status=EDITransactionStatus.PENDING,
                raw_message=message,
                filename=filename
            )
            self.db.add(transaction)
            # Flush to session (not DB yet) so transaction has an ID for references
            await self.db.flush()

            try:
                # Send via transport
                transport = EDITransport(profile)
                result = await transport.upload_file(message, filename)

                if result.success:
                    transaction.status = EDITransactionStatus.SENT
                    transaction.sent_at = datetime.now()
                    transaction.file_path = result.file_path

                    # Update PO status to submitted if not already
                    if po.status == PurchaseOrderStatus.APPROVED:
                        po.status = PurchaseOrderStatus.SUBMITTED

                    # Update profile last transmission
                    profile.last_transmission_at = datetime.now()
                    profile.last_successful_transmission_at = datetime.now()

                    await self.db.commit()
                    return True, transaction, "Order sent successfully"
                else:
                    transaction.status = EDITransactionStatus.FAILED
                    transaction.last_error = result.error
                    transaction.retry_count = 0
                    transaction.next_retry_at = datetime.now() + timedelta(
                        minutes=profile.retry_interval_minutes
                    )

                    profile.last_transmission_at = datetime.now()

                    await self.db.commit()
                    return False, transaction, f"Failed to send: {result.error}"
            except Exception:
                # Network call failed — rollback the flushed PENDING transaction so retries work
                await self.db.rollback()
                raise

        except Exception as e:
            logger.exception(f"Error sending EDI order: {e}")
            return False, None, str(e)

    async def retry_failed_transaction(
        self,
        transaction_id: int
    ) -> tuple[bool, str]:
        """
        Retry a failed EDI transaction.

        Args:
            transaction_id: ID of the transaction to retry

        Returns:
            Tuple of (success, message)
        """
        result = await self.db.execute(
            select(EDITransaction)
            .where(EDITransaction.id == transaction_id)
            .options(selectinload(EDITransaction.vendor_edi_profile))
        )
        transaction = result.scalar_one_or_none()

        if not transaction:
            return False, "Transaction not found"

        if transaction.status not in [EDITransactionStatus.FAILED, EDITransactionStatus.RETRY]:
            return False, f"Cannot retry transaction with status: {transaction.status}"

        profile = transaction.vendor_edi_profile

        if not profile:
            return False, "Vendor EDI profile not found"

        if transaction.retry_count >= profile.max_retries:
            return False, f"Maximum retries ({profile.max_retries}) exceeded"

        try:
            # Resend the message
            transport = EDITransport(profile)
            result = await transport.upload_file(
                transaction.raw_message,
                transaction.filename
            )

            if result.success:
                transaction.status = EDITransactionStatus.SENT
                transaction.sent_at = datetime.now()
                transaction.file_path = result.file_path
                transaction.last_error = None
                transaction.next_retry_at = None

                profile.last_transmission_at = datetime.now()
                profile.last_successful_transmission_at = datetime.now()

                await self.db.commit()
                return True, "Transaction retry successful"
            else:
                transaction.retry_count += 1
                transaction.last_error = result.error
                transaction.status = EDITransactionStatus.RETRY

                if transaction.retry_count >= profile.max_retries:
                    transaction.status = EDITransactionStatus.FAILED
                    transaction.next_retry_at = None
                else:
                    transaction.next_retry_at = datetime.now() + timedelta(
                        minutes=profile.retry_interval_minutes * (2 ** transaction.retry_count)
                    )

                profile.last_transmission_at = datetime.now()

                await self.db.commit()
                return False, f"Retry failed: {result.error}"

        except Exception as e:
            logger.exception(f"Error retrying transaction: {e}")
            await self.db.rollback()
            return False, str(e)

    async def process_inbound_messages(
        self,
        vendor_id: int | None = None
    ) -> dict[str, Any]:
        """
        Process inbound EDI messages from vendors.

        Args:
            vendor_id: Optional vendor ID to process only one vendor

        Returns:
            Processing results summary
        """
        results = {
            "vendors_processed": 0,
            "files_processed": 0,
            "transactions_created": 0,
            "errors": []
        }

        # Get enabled profiles
        query = select(VendorEDIProfile).where(
            VendorEDIProfile.is_enabled == True
        ).options(selectinload(VendorEDIProfile.vendor))

        if vendor_id:
            query = query.where(VendorEDIProfile.vendor_id == vendor_id)

        profile_result = await self.db.execute(query)
        profiles = profile_result.scalars().all()

        for profile in profiles:
            try:
                vendor_results = await self._process_vendor_inbound(profile)
                results["vendors_processed"] += 1
                results["files_processed"] += vendor_results["files_processed"]
                results["transactions_created"] += vendor_results["transactions_created"]
                results["errors"].extend(vendor_results["errors"])
            except Exception as e:
                logger.exception(f"Error processing vendor {profile.vendor_id}: {e}")
                results["errors"].append({
                    "vendor_id": profile.vendor_id,
                    "error": str(e)
                })

        return results

    async def _process_vendor_inbound(
        self,
        profile: VendorEDIProfile
    ) -> dict[str, Any]:
        """Process inbound messages for a single vendor."""
        results = {
            "files_processed": 0,
            "transactions_created": 0,
            "errors": []
        }

        transport = EDITransport(profile)

        # List files in inbound directory
        files, list_result = await transport.list_files(pattern="*.edi")

        if not list_result.success:
            results["errors"].append({
                "operation": "list_files",
                "error": list_result.error
            })
            return results

        for file_info in files:
            try:
                # Download file
                content, download_result = await transport.download_file(file_info.filename)

                if not download_result.success:
                    results["errors"].append({
                        "filename": file_info.filename,
                        "error": download_result.error
                    })
                    continue

                if not content:
                    continue

                # Parse message
                parsed = self.parser.parse_message(content)

                if not parsed:
                    results["errors"].append({
                        "filename": file_info.filename,
                        "error": "Failed to parse message"
                    })
                    continue

                # Create transaction and process
                transaction = await self._create_inbound_transaction(
                    profile, file_info.filename, content, parsed
                )

                if transaction:
                    results["transactions_created"] += 1

                    # Move processed file to archive
                    archive_dir = f"{profile.transport_directory_inbound}/processed"
                    await transport.move_file(
                        file_info.filename,
                        profile.transport_directory_inbound,
                        archive_dir
                    )

                results["files_processed"] += 1

            except Exception as e:
                logger.exception(f"Error processing file {file_info.filename}: {e}")
                results["errors"].append({
                    "filename": file_info.filename,
                    "error": str(e)
                })

        return results

    async def _create_inbound_transaction(
        self,
        profile: VendorEDIProfile,
        filename: str,
        content: str,
        parsed: ParsedOrderResponse | ParsedShipmentNotice | ParsedInvoice
    ) -> EDITransaction | None:
        """Create transaction and related records for inbound message."""
        # Determine message type
        if isinstance(parsed, ParsedOrderResponse):
            message_type = EDIMessageType.ORDRSP
        elif isinstance(parsed, ParsedShipmentNotice):
            message_type = EDIMessageType.DESADV
        elif isinstance(parsed, ParsedInvoice):
            message_type = EDIMessageType.INVOIC
        else:
            return None

        # Find related purchase order
        po = None
        if parsed.purchase_order_number:
            po_result = await self.db.execute(
                select(PurchaseOrder)
                .where(PurchaseOrder.po_number == parsed.purchase_order_number)
            )
            po = po_result.scalar_one_or_none()

        # Create transaction
        transaction = EDITransaction(
            vendor_edi_profile_id=profile.id,
            purchase_order_id=po.id if po else None,
            message_type=message_type,
            direction="inbound",
            interchange_control_number=parsed.interchange_control_number,
            message_reference_number=parsed.message_reference,
            status=EDITransactionStatus.PENDING,
            raw_message=content,
            parsed_data=json.dumps(self._serialize_parsed(parsed)),
            filename=filename,
            received_at=datetime.now()
        )
        self.db.add(transaction)
        await self.db.flush()

        # Process based on message type
        if isinstance(parsed, ParsedOrderResponse):
            await self._process_order_response(transaction, parsed, profile, po)
        elif isinstance(parsed, ParsedShipmentNotice):
            await self._process_shipment_notice(transaction, parsed, profile, po)
        elif isinstance(parsed, ParsedInvoice):
            await self._process_invoice(transaction, parsed, profile, po)

        transaction.status = EDITransactionStatus.PROCESSED
        transaction.processed_at = datetime.now()

        await self.db.commit()
        return transaction

    def _serialize_parsed(self, parsed: Any) -> dict:
        """Serialize parsed message to dict for storage."""
        if hasattr(parsed, "__dict__"):
            result = {}
            for key, value in parsed.__dict__.items():
                if key == "raw_segments":
                    continue  # Skip raw segments
                if isinstance(value, datetime):
                    result[key] = value.isoformat()
                elif isinstance(value, Decimal):
                    result[key] = str(value)
                elif isinstance(value, list):
                    result[key] = [self._serialize_parsed(item) for item in value]
                elif hasattr(value, "__dict__"):
                    result[key] = self._serialize_parsed(value)
                else:
                    result[key] = value
            return result
        return {"value": str(parsed)}

    async def _process_order_response(
        self,
        transaction: EDITransaction,
        parsed: ParsedOrderResponse,
        profile: VendorEDIProfile,
        po: PurchaseOrder | None
    ) -> None:
        """Process ORDRSP message."""
        # Count item statuses
        items_accepted = 0
        items_rejected = 0
        items_backordered = 0

        for item in parsed.line_items:
            if item.quantity_accepted:
                items_accepted += item.quantity_accepted
            if item.quantity_backordered:
                items_backordered += item.quantity_backordered
            if item.response_code == "RJ":
                items_rejected += 1

        # Create order response record
        order_response = EDIOrderResponse(
            edi_transaction_id=transaction.id,
            purchase_order_id=po.id if po else None,
            vendor_id=profile.vendor_id,
            vendor_order_number=parsed.vendor_order_number,
            response_date=parsed.response_date,
            response_code=parsed.response_code,
            response_description=parsed.response_description,
            items_accepted=items_accepted,
            items_rejected=items_rejected,
            items_backordered=items_backordered,
            expected_ship_date=parsed.expected_ship_date,
            expected_delivery_date=parsed.expected_delivery_date,
            line_items=json.dumps([self._serialize_parsed(item) for item in parsed.line_items]),
            is_processed=True,
            processed_at=datetime.now()
        )
        self.db.add(order_response)

        # Update PO expected delivery if provided
        if po and parsed.expected_delivery_date:
            po.expected_delivery = parsed.expected_delivery_date.date()

    async def _process_shipment_notice(
        self,
        transaction: EDITransaction,
        parsed: ParsedShipmentNotice,
        profile: VendorEDIProfile,
        po: PurchaseOrder | None
    ) -> None:
        """Process DESADV message."""
        total_shipped = sum(
            item.quantity_shipped or 0
            for item in parsed.line_items
        )

        # Create shipment notice record
        shipment = EDIShipmentNotice(
            edi_transaction_id=transaction.id,
            purchase_order_id=po.id if po else None,
            vendor_id=profile.vendor_id,
            shipment_number=parsed.shipment_number,
            ship_date=parsed.ship_date,
            expected_delivery_date=parsed.expected_delivery_date,
            carrier_name=parsed.carrier_name,
            carrier_code=parsed.carrier_code,
            tracking_number=parsed.tracking_number,
            package_count=parsed.package_count,
            total_weight=parsed.total_weight,
            weight_unit=parsed.weight_unit,
            shipped_items=json.dumps([self._serialize_parsed(item) for item in parsed.line_items]),
            total_items_shipped=total_shipped,
            is_processed=True,
            processed_at=datetime.now()
        )
        self.db.add(shipment)

        # Update PO expected delivery
        if po and parsed.expected_delivery_date:
            po.expected_delivery = parsed.expected_delivery_date.date()

    async def _process_invoice(
        self,
        transaction: EDITransaction,
        parsed: ParsedInvoice,
        profile: VendorEDIProfile,
        po: PurchaseOrder | None
    ) -> None:
        """Process INVOIC message."""
        # Calculate variance if PO exists
        variance_amount = None
        if po and parsed.total_amount:
            variance_amount = parsed.total_amount - (po.total_amount or Decimal("0"))

        # Create invoice record
        invoice = EDIInvoice(
            edi_transaction_id=transaction.id,
            purchase_order_id=po.id if po else None,
            vendor_id=profile.vendor_id,
            invoice_number=parsed.invoice_number,
            invoice_date=parsed.invoice_date,
            due_date=parsed.due_date,
            subtotal=parsed.subtotal,
            tax_amount=parsed.tax_amount,
            shipping_amount=parsed.shipping_amount,
            discount_amount=parsed.discount_amount,
            total_amount=parsed.total_amount,
            currency_code=parsed.currency_code,
            status=EDIInvoiceStatus.PENDING,
            po_total=po.total_amount if po else None,
            variance_amount=variance_amount,
            total_line_items=len(parsed.line_items),
            line_items=json.dumps([self._serialize_parsed(item) for item in parsed.line_items])
        )
        self.db.add(invoice)

    async def get_pending_retries(self) -> list[EDITransaction]:
        """
        Get transactions due for retry.

        Returns:
            List of transactions ready to retry
        """
        result = await self.db.execute(
            select(EDITransaction)
            .where(
                and_(
                    EDITransaction.status == EDITransactionStatus.RETRY,
                    EDITransaction.next_retry_at <= datetime.now()
                )
            )
            .options(selectinload(EDITransaction.vendor_edi_profile))
        )
        return list(result.scalars().all())

    async def process_pending_retries(self) -> dict[str, Any]:
        """
        Process all pending retries.

        Returns:
            Summary of retry processing
        """
        results = {
            "processed": 0,
            "succeeded": 0,
            "failed": 0,
            "errors": []
        }

        transactions = await self.get_pending_retries()

        for transaction in transactions:
            results["processed"] += 1
            success, message = await self.retry_failed_transaction(transaction.id)
            if success:
                results["succeeded"] += 1
            else:
                results["failed"] += 1
                results["errors"].append({
                    "transaction_id": transaction.id,
                    "error": message
                })

        return results

    async def get_statistics(
        self,
        vendor_id: int | None = None
    ) -> dict[str, Any]:
        """
        Get EDI statistics.

        Args:
            vendor_id: Optional vendor ID to filter by

        Returns:
            Statistics dictionary
        """
        from sqlalchemy import func

        base_query = select(EDITransaction)
        if vendor_id:
            base_query = base_query.join(VendorEDIProfile).where(
                VendorEDIProfile.vendor_id == vendor_id
            )

        # Total transactions
        total_result = await self.db.execute(
            select(func.count(EDITransaction.id)).select_from(
                base_query.subquery()
            )
        )
        total = total_result.scalar() or 0

        # Pending transactions
        pending_result = await self.db.execute(
            select(func.count(EDITransaction.id))
            .where(EDITransaction.status == EDITransactionStatus.PENDING)
        )
        pending = pending_result.scalar() or 0

        # Failed transactions
        failed_result = await self.db.execute(
            select(func.count(EDITransaction.id))
            .where(EDITransaction.status == EDITransactionStatus.FAILED)
        )
        failed = failed_result.scalar() or 0

        # Last 24 hours
        last_24h = datetime.now() - timedelta(hours=24)
        recent_result = await self.db.execute(
            select(func.count(EDITransaction.id))
            .where(EDITransaction.sent_at >= last_24h)
        )
        recent = recent_result.scalar() or 0

        # Pending invoices
        pending_invoices_result = await self.db.execute(
            select(func.count(EDIInvoice.id))
            .where(EDIInvoice.status == EDIInvoiceStatus.PENDING)
        )
        pending_invoices = pending_invoices_result.scalar() or 0

        # Disputed invoices
        disputed_invoices_result = await self.db.execute(
            select(func.count(EDIInvoice.id))
            .where(EDIInvoice.status == EDIInvoiceStatus.DISPUTED)
        )
        disputed_invoices = disputed_invoices_result.scalar() or 0

        # Total invoice amount
        invoice_amount_result = await self.db.execute(
            select(func.coalesce(func.sum(EDIInvoice.total_amount), 0))
        )
        invoice_amount = invoice_amount_result.scalar() or Decimal("0")

        # By message type
        type_result = await self.db.execute(
            select(
                EDITransaction.message_type,
                func.count(EDITransaction.id)
            ).group_by(EDITransaction.message_type)
        )
        by_type = {str(row[0].value if hasattr(row[0], "value") else row[0] or "unknown"): row[1] for row in type_result.all()}

        return {
            "total_transactions": total,
            "pending_transactions": pending,
            "failed_transactions": failed,
            "successful_transactions": total - pending - failed,
            "pending_invoices": pending_invoices,
            "disputed_invoices": disputed_invoices,
            "total_invoice_amount": str(invoice_amount),
            "last_24h_transactions": recent,
            "by_message_type": by_type
        }
