<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# EDI-PO Integration Spec

Connect the existing EDI module to the PO workflow so inbound vendor messages
(DESADV, ORDRSP) automatically update purchase orders, and outbound orders
route through EDI when the vendor supports it. Target vendor: Ingram.

**Date:** 2026-05-07
**Status:** Draft
**Scope:** 4 integration points, no new tables, no new API endpoints

---

## Integration Point 1: DESADV -> Auto-Receive

**Goal:** When a shipment notice arrives from Ingram, automatically receive
the shipped items against the PO using the same logic as manual receiving.

### What changes

| File | Method | Change |
|------|--------|--------|
| `backend/app/services/edi/edi_processor.py` | `_process_shipment_notice()` | Add PO receiving logic after creating the EDIShipmentNotice record |
| `backend/app/services/po_facade_service.py` | `receive_order_from_edi()` | New method -- internal-only variant of `receive_order()` that takes structured data instead of HTTP request, no auth check |
| `backend/app/services/repositories/po_repository.py` | (no change) | Reused as-is |

### Logic

In `_process_shipment_notice()`, after the existing EDIShipmentNotice creation:

```python
# 1. Guard: need a linked PO in a receivable state
if not po:
    logger.warning("DESADV %s: no PO linked, skipping auto-receive",
                    parsed.shipment_number)
    return

if po.status not in [PurchaseOrderStatus.SUBMITTED,
                      PurchaseOrderStatus.PARTIALLY_RECEIVED]:
    logger.warning("DESADV %s: PO %s status is %s, skipping auto-receive",
                    parsed.shipment_number, po.po_number, po.status)
    return

# 2. Reload PO with items/fund/vendor for receiving
po_result = await self.db.execute(
    select(PurchaseOrder)
    .where(PurchaseOrder.id == po.id)
    .options(
        selectinload(PurchaseOrder.items),
        selectinload(PurchaseOrder.fund),
        selectinload(PurchaseOrder.vendor),
    )
)
po = po_result.scalar_one()

# 3. Build ISBN -> PO item lookup (strip hyphens/spaces)
po_items_by_isbn = {}
for item in po.items:
    if item.isbn:
        clean = item.isbn.replace("-", "").replace(" ", "")
        po_items_by_isbn[clean] = item

# 4. Match shipped items to PO items
items_to_receive = []
unmatched_isbns = []

for shipped_item in parsed.line_items:
    qty_shipped = shipped_item.quantity_shipped or 0
    if qty_shipped <= 0:
        continue

    isbn = shipped_item.isbn
    if not isbn:
        unmatched_isbns.append(f"line {shipped_item.line_number}: no ISBN")
        continue

    clean_isbn = isbn.replace("-", "").replace(" ", "")
    po_item = po_items_by_isbn.get(clean_isbn)

    if not po_item:
        unmatched_isbns.append(f"ISBN {isbn}: not found on PO")
        continue

    # Cap at remaining unreceived quantity
    remaining = (po_item.quantity or 0) - (po_item.received_quantity or 0)
    receive_qty = min(qty_shipped, remaining)

    if receive_qty > 0:
        items_to_receive.append({
            "item_id": po_item.id,
            "received_quantity": receive_qty,
        })

if unmatched_isbns:
    logger.warning("DESADV %s: unmatched items: %s",
                    parsed.shipment_number, unmatched_isbns)

if not items_to_receive:
    logger.info("DESADV %s: no receivable items matched", parsed.shipment_number)
    return

# 5. Call PO receiving logic
facade = POFacadeService(self.db)
await facade.receive_order_from_edi(po, items_to_receive)
```

### New method on POFacadeService

```python
async def receive_order_from_edi(
    self,
    po: PurchaseOrder,
    items_to_receive: list[dict],
) -> None:
    """
    Receive items triggered by an inbound EDI DESADV.

    Same logic as receive_order() but:
    - No auth check (system-initiated)
    - No ReceiveItemsRequest schema (takes raw dicts)
    - No lifecycle event callback (lifecycle events created inline)
    - Operates on an already-loaded PO instance (items/fund/vendor loaded)
    """
    received_value = Decimal("0.00")
    all_received = True

    for recv in items_to_receive:
        item_id = recv["item_id"]
        qty = recv["received_quantity"]

        po_item = next((i for i in po.items if i.id == item_id), None)
        if not po_item:
            continue

        new_received = (po_item.received_quantity or 0) + qty
        po_item.received_quantity = new_received
        received_value += Decimal(str(qty)) * po_item.unit_price

        # Find or create catalog item (same as receive_order)
        catalog_item = None
        if po_item.catalog_item_id:
            catalog_item = await self.repo.get_catalog_item_by_id(
                self.db, po_item.catalog_item_id
            )
        if not catalog_item:
            catalog_item = await self.repo.create_catalog_item(
                self.db,
                title=po_item.title,
                author=po_item.author,
                isbn=po_item.isbn,
            )
            po_item.catalog_item_id = catalog_item.id

        # Create item copies
        for _ in range(qty):
            from .po_pdf import generate_barcode
            barcode = generate_barcode()
            copy_number = (
                await self.repo.get_item_copy_count_for_catalog(
                    self.db, catalog_item.id
                )
            ) + 1

            item_copy = await self.repo.create_item_copy(
                self.db,
                catalog_item_id=catalog_item.id,
                barcode=barcode,
                copy_number=copy_number,
                condition="new",
                acquisition_source="purchase",
                purchase_order_item_id=po_item.id,
                replacement_cost=po_item.unit_price,
            )
            item_copy.processing_step = ProcessingStep.RECEIVED

        if not po_item.is_fully_received:
            all_received = False

    # Update fund: move encumbered -> spent
    fund = po.fund
    if fund:
        fund.encumbered_amount = (
            fund.encumbered_amount or Decimal("0.00")
        ) - received_value
        fund.spent_amount = (
            fund.spent_amount or Decimal("0.00")
        ) + received_value

    # Update PO status
    po.status = (
        PurchaseOrderStatus.RECEIVED
        if all_received
        else PurchaseOrderStatus.PARTIALLY_RECEIVED
    )
    if all_received:
        po.actual_delivery = date.today()

    # Note: commit handled by caller (_create_inbound_transaction)
```

### Error handling

| Scenario | Behavior |
|----------|----------|
| PO not found / not linked | Log warning, skip auto-receive, still create EDIShipmentNotice record |
| PO status not SUBMITTED/PARTIALLY_RECEIVED | Log warning, skip. The DESADV is still recorded for auditing |
| ISBN on DESADV not on PO | Log warning per unmatched item, receive what matches |
| shipped_qty > remaining on PO item | Cap at remaining unreceived. Log if Ingram ships more than ordered |
| Fund is CLOSED | Skip auto-receive, log error. Staff must reopen fund and receive manually |
| DB error during receive | Exception bubbles to `_create_inbound_transaction`, which will NOT commit. Transaction status stays PENDING for retry |

### Data flow

```
Ingram SFTP -> download .edi file
  -> EDIParser.parse_desadv() -> ParsedShipmentNotice
    -> _create_inbound_transaction()
      -> _process_shipment_notice()
        -> Creates EDIShipmentNotice row
        -> Matches parsed.line_items[].isbn to PurchaseOrderItem.isbn
        -> POFacadeService.receive_order_from_edi()
          -> Updates PurchaseOrderItem.received_quantity
          -> Creates CatalogItem + ItemCopy per received unit
          -> Moves Fund.encumbered_amount to Fund.spent_amount
          -> Sets PO status to PARTIALLY_RECEIVED or RECEIVED
      -> Transaction status -> PROCESSED
    -> commit()
```

### Testing

- Unit test: DESADV with 3 items, all match PO -> PO status = RECEIVED, all items fully received, fund encumbered decremented and spent incremented
- Unit test: DESADV with 3 items, 2 match -> PO status = PARTIALLY_RECEIVED, only matched items updated
- Unit test: DESADV shipped_qty exceeds ordered qty -> capped at remaining
- Unit test: DESADV with no linked PO -> EDIShipmentNotice created, no receiving happens
- Unit test: PO status is DRAFT -> skip, no error
- Integration test: Parse a real Ingram DESADV sample, verify end-to-end flow

---

## Integration Point 2: ORDRSP -> PO Item Status

**Goal:** When Ingram sends an order response, update individual PO items
based on accepted/rejected/backordered status and adjust financials.

### What changes

| File | Method | Change |
|------|--------|--------|
| `backend/app/services/edi/edi_processor.py` | `_process_order_response()` | Add PO item update logic after creating EDIOrderResponse record |

### Logic

After the existing EDIOrderResponse creation in `_process_order_response()`:

```python
# NEW: Update PO items based on line-level responses
if not po:
    return

# Load PO with items and fund
po_result = await self.db.execute(
    select(PurchaseOrder)
    .where(PurchaseOrder.id == po.id)
    .options(
        selectinload(PurchaseOrder.items),
        selectinload(PurchaseOrder.fund),
    )
)
po = po_result.scalar_one()

# Build ISBN lookup
po_items_by_isbn = {}
for item in po.items:
    if item.isbn:
        clean = item.isbn.replace("-", "").replace(" ", "")
        po_items_by_isbn[clean] = item

total_price_adjustment = Decimal("0.00")
cancelled_count = 0

for resp_item in parsed.line_items:
    isbn = resp_item.isbn
    if not isbn:
        continue

    clean_isbn = isbn.replace("-", "").replace(" ", "")
    po_item = po_items_by_isbn.get(clean_isbn)
    if not po_item:
        continue

    # --- Rejected ---
    if resp_item.response_code == "RJ":
        old_line_total = po_item.line_total
        po_item.quantity = 0
        po_item.notes = (po_item.notes or "") + (
            f"\n[EDI] Rejected by vendor"
            + (f": {resp_item.response_description}" if resp_item.response_description else "")
        ).strip()
        total_price_adjustment -= old_line_total
        cancelled_count += 1

    # --- Backordered ---
    elif resp_item.quantity_backordered and resp_item.quantity_backordered > 0:
        po_item.notes = (po_item.notes or "") + (
            f"\n[EDI] {resp_item.quantity_backordered} backordered"
            + (f", expected ship: {resp_item.expected_ship_date.strftime('%Y-%m-%d')}"
               if resp_item.expected_ship_date else "")
        ).strip()

    # --- Accepted with price change ---
    elif resp_item.unit_price and resp_item.unit_price != po_item.unit_price:
        old_line_total = po_item.line_total
        po_item.unit_price = resp_item.unit_price
        new_line_total = po_item.line_total
        price_diff = new_line_total - old_line_total
        total_price_adjustment += price_diff
        po_item.notes = (po_item.notes or "") + (
            f"\n[EDI] Price changed from "
            f"${old_line_total / po_item.quantity:.2f} "
            f"to ${resp_item.unit_price:.2f}"
        ).strip()

# Adjust PO total amount
if total_price_adjustment != Decimal("0.00"):
    po.total_amount = (po.total_amount or Decimal("0.00")) + total_price_adjustment

    # Adjust fund encumbrance if PO is SUBMITTED
    fund = po.fund
    if fund and po.status == PurchaseOrderStatus.SUBMITTED:
        fund.encumbered_amount = (
            fund.encumbered_amount or Decimal("0.00")
        ) + total_price_adjustment
        # Ensure encumbered doesn't go negative
        if fund.encumbered_amount < Decimal("0.00"):
            fund.encumbered_amount = Decimal("0.00")

# If ALL items cancelled, cancel the PO
active_items = [i for i in po.items if (i.quantity or 0) > 0]
if not active_items and po.items:
    po.status = PurchaseOrderStatus.CANCELLED
    # Release all remaining encumbrance
    if po.fund:
        po.fund.encumbered_amount = max(
            Decimal("0.00"),
            (po.fund.encumbered_amount or Decimal("0.00"))
        )
    po.notes = (po.notes or "") + "\n[EDI] All items rejected by vendor, PO cancelled"

# Update expected delivery if provided
if parsed.expected_delivery_date:
    po.expected_delivery = parsed.expected_delivery_date.date()
```

### Error handling

| Scenario | Behavior |
|----------|----------|
| No PO linked | EDIOrderResponse still created, no item updates |
| ISBN not on PO | Skipped, other items still processed |
| Price change on already-received item | Skip price adjustment (check `received_quantity > 0` before applying) |
| All items rejected | PO status -> CANCELLED, encumbrance released back to fund |
| Fund closed | Log warning, still update PO items but skip fund adjustment |

### Data flow

```
Ingram SFTP -> download .edi file
  -> EDIParser.parse_ordrsp() -> ParsedOrderResponse
    -> _create_inbound_transaction()
      -> _process_order_response()
        -> Creates EDIOrderResponse row
        -> For each line_item in parsed response:
          -> Match by ISBN to PurchaseOrderItem
          -> RJ: set qty=0, append notes, adjust PO total, release encumbrance
          -> Backordered: append notes with expected date
          -> Price change: update unit_price, adjust PO total and encumbrance
        -> If all items qty=0: PO status -> CANCELLED
      -> Transaction status -> PROCESSED
    -> commit()
```

### Testing

- Unit test: ORDRSP with 1 rejected item out of 3 -> PO total reduced, fund encumbrance reduced, PO stays SUBMITTED
- Unit test: ORDRSP all 3 items rejected -> PO status = CANCELLED, all encumbrance released
- Unit test: ORDRSP with price increase -> PO total increased, fund encumbrance increased
- Unit test: ORDRSP with backordered item -> notes updated, no financial change
- Unit test: ORDRSP with no linked PO -> EDIOrderResponse created, no PO changes

---

## Integration Point 3: Scheduled Background Polling

**Goal:** Add APScheduler jobs to poll for inbound EDI messages and process
retries on a regular schedule.

### What changes

| File | Method | Change |
|------|--------|--------|
| `backend/app/services/schedulers/main.py` | `init_scheduler()` | Add 2 new jobs + import |
| `backend/app/services/schedulers/edi_jobs.py` | (new file) | Job wrapper functions |
| `backend/app/services/unified_scheduler.py` | `ScheduleType` | Add `EDI_POLLING` and `EDI_RETRY` values |

### New file: `backend/app/services/schedulers/edi_jobs.py`

```python
"""EDI background jobs for polling inbound messages and processing retries."""

from ...core.database import get_async_session
from ...core.logging import get_logger

logger = get_logger(__name__)


async def poll_edi_inbound_messages() -> None:
    """Poll all enabled vendor SFTP/FTP endpoints for inbound EDI messages."""
    async with get_async_session() as db:
        try:
            from ..edi.edi_processor import EDIProcessor

            processor = EDIProcessor(db)
            results = await processor.process_inbound_messages()
            logger.info(
                "EDI inbound poll complete",
                extra={
                    "vendors_processed": results["vendors_processed"],
                    "files_processed": results["files_processed"],
                    "transactions_created": results["transactions_created"],
                    "errors": len(results["errors"]),
                },
            )
            if results["errors"]:
                for err in results["errors"]:
                    logger.warning("EDI poll error: %s", err)
        except Exception:
            logger.exception("EDI inbound poll failed")


async def process_edi_retries() -> None:
    """Retry failed EDI transactions that are due for retry."""
    async with get_async_session() as db:
        try:
            from ..edi.edi_processor import EDIProcessor

            processor = EDIProcessor(db)
            results = await processor.process_pending_retries()
            logger.info(
                "EDI retry processing complete",
                extra={
                    "processed": results["processed"],
                    "succeeded": results["succeeded"],
                    "failed": results["failed"],
                },
            )
        except Exception:
            logger.exception("EDI retry processing failed")
```

### Additions to `main.py`

```python
# At the top, add import:
from .edi_jobs import poll_edi_inbound_messages, process_edi_retries

# In init_scheduler(), add after the INDIE LENDING section:

    # === EDI JOBS ===

    # Poll inbound EDI messages every 15 minutes
    # (at :07, :22, :37, :52 to avoid colliding with other :00/:15/:30/:45 jobs)
    _add_job_to_unified(
        poll_edi_inbound_messages,
        CronTrigger(minute="7,22,37,52"),
        "edi_inbound_poll",
        ScheduleType.EDI_POLLING,
        "EDI Inbound Message Polling",
        misfire_grace_time=600,
    )

    # Process EDI retries every 30 minutes (at :00 and :30)
    _add_job_to_unified(
        process_edi_retries,
        CronTrigger(minute="0,30"),
        "edi_retry_processing",
        ScheduleType.EDI_RETRY,
        "EDI Failed Transaction Retry",
        misfire_grace_time=600,
    )
```

### Addition to `unified_scheduler.py` ScheduleType enum

```python
    # EDI processing
    EDI_POLLING = "edi_polling"
    EDI_RETRY = "edi_retry"
```

### Error handling

| Scenario | Behavior |
|----------|----------|
| SFTP connection timeout | Logged per-vendor in `process_inbound_messages()`, other vendors still polled |
| File download fails | Logged, file skipped, other files still processed |
| Parse failure | File logged as error, moved to error directory (not processed directory) |
| Retry exceeds max_retries | Transaction status set to FAILED permanently (existing logic in `retry_failed_transaction`) |
| Scheduler worker lock | Only one gunicorn worker runs scheduler (existing file lock in `init_scheduler`) |

### Testing

- Unit test: mock `EDIProcessor.process_inbound_messages()`, verify job calls it
- Unit test: mock `EDIProcessor.process_pending_retries()`, verify job calls it
- Integration test: Verify jobs appear in scheduler job list after init
- Manual test: Temporarily set poll interval to 1 minute, verify Ingram SFTP is polled

---

## Integration Point 4: PO Facade "Submit via EDI"

**Goal:** When `submit_to_vendor()` is called, automatically detect if the
vendor has an enabled EDI profile and route the order through EDI transmission
instead of just flipping the status flag.

### What changes

| File | Method | Change |
|------|--------|--------|
| `backend/app/services/po_facade_service.py` | `submit_to_vendor()` | After encumbering budget, check for EDI profile and optionally send via EDI |
| `backend/app/services/po_facade_service.py` | `_try_edi_submit()` | New private method -- attempts EDI send, never raises |

### Logic

The key principle: EDI transmission is **additive**. The existing status flip
and budget encumbrance always happen. EDI send is attempted afterward. If EDI
fails, the PO is still SUBMITTED -- the failed EDI transaction is recorded and
will be retried by the background job.

Modified `submit_to_vendor()`:

```python
async def submit_to_vendor(
    self,
    po_id: int,
    current_user: User,
) -> PurchaseOrderResponse:
    # ... (existing validation, fund check, encumbrance -- unchanged) ...

    fund.encumbered_amount = (
        fund.encumbered_amount or Decimal("0.00")
    ) + po.total_amount
    po.status = PurchaseOrderStatus.SUBMITTED

    await self.db.flush()  # Changed from commit() to flush()

    # NEW: Attempt EDI transmission if vendor supports it
    edi_result = await self._try_edi_submit(po)

    await self.db.commit()
    await self.db.refresh(po, attribute_names=["items"])

    if edi_result and not edi_result["success"]:
        logger.warning(
            "PO %s submitted but EDI send failed: %s (will retry)",
            po.po_number, edi_result["error"]
        )

    return PurchaseOrderResponse.model_validate(po)
```

New private method:

```python
async def _try_edi_submit(self, po: PurchaseOrder) -> dict | None:
    """
    Attempt to send PO via EDI if vendor supports it.

    Returns None if vendor has no EDI profile (manual vendor).
    Returns {"success": True/False, "error": str} if EDI was attempted.

    Never raises -- EDI failure should not block PO submission.
    """
    try:
        from .edi.edi_processor import EDIProcessor

        processor = EDIProcessor(self.db)
        profile = await processor.get_vendor_profile(po.vendor_id)

        if not profile or not profile.is_enabled or not profile.supports_orders:
            return None  # Not an EDI vendor, manual submission

        success, transaction, message = await processor.send_purchase_order(po.id)
        return {
            "success": success,
            "transaction_id": transaction.id if transaction else None,
            "error": message if not success else None,
        }

    except Exception as e:
        logger.exception("EDI submit attempt failed for PO %s: %s",
                         po.po_number, e)
        return {"success": False, "error": str(e)}
```

### Critical design decisions

1. **flush() before EDI, commit() after.** The EDI send creates an
   EDITransaction record via `self.db.add()`, so it needs the PO to already be
   flushed (for the `purchase_order_id` FK). The final commit covers both the
   PO status change and the EDI transaction record.

2. **Never block on EDI failure.** If SFTP is down, the PO is still SUBMITTED
   with budget encumbered. The EDI transaction is recorded as FAILED with a
   retry timer. The background retry job (Integration Point 3) will pick it up.

3. **Idempotency.** `send_purchase_order()` already checks for existing
   SENT/PENDING transactions for the same PO. If `submit_to_vendor()` is
   called twice, the second EDI send is blocked, and the PO stays SUBMITTED.

4. **Transparent to callers.** The API response is unchanged. Frontend does not
   need to know or care whether EDI was used. A staff member clicking "Submit
   to Vendor" gets the same response either way.

### Error handling

| Scenario | Behavior |
|----------|----------|
| Vendor has no EDI profile | `_try_edi_submit` returns None, submit proceeds normally (status flip only) |
| EDI profile disabled | Same as above |
| SFTP connection fails | PO is SUBMITTED, EDI transaction recorded as FAILED with retry timer |
| EDI message generation error | PO is SUBMITTED, error logged, no transaction created |
| `send_purchase_order()` raises exception | Caught by `_try_edi_submit`, returns error dict, PO still SUBMITTED |
| Duplicate send attempt | `send_purchase_order()` returns False with "already sent" message |

### Data flow

```
Frontend: POST /api/v1/acquisitions/purchase-orders/{id}/submit-to-vendor
  -> POFacadeService.submit_to_vendor()
    -> Validates PO status (must be APPROVED)
    -> Validates fund (active, sufficient balance)
    -> Encumbers budget (fund.encumbered_amount += po.total_amount)
    -> Sets PO status = SUBMITTED
    -> flush()
    -> _try_edi_submit(po)
      -> EDIProcessor.get_vendor_profile(vendor_id)
      -> If profile.is_enabled and profile.supports_orders:
        -> EDIProcessor.send_purchase_order(po.id)
          -> EDIGenerator.generate_orders_message(po)
          -> EDITransport.upload_file(message, filename) -- SFTP to Ingram
          -> Creates EDITransaction (SENT or FAILED)
      -> Else: return None (manual vendor)
    -> commit()
    -> Return PurchaseOrderResponse (same as before)
```

### Testing

- Unit test: Submit PO for vendor with EDI profile -> EDITransaction created, status SENT
- Unit test: Submit PO for vendor without EDI profile -> no EDI transaction, PO still SUBMITTED
- Unit test: Submit PO, SFTP fails -> PO still SUBMITTED, EDITransaction FAILED with retry
- Unit test: Submit PO twice -> second call blocked by idempotency check
- Integration test: End-to-end with test mode Ingram profile

---

## Ingram-Specific Configuration

### VendorEDIProfile values for Ingram

| Field | Value | Notes |
|-------|-------|-------|
| `is_enabled` | `True` | Set to `True` once testing complete |
| `edi_standard` | `edifact` | Ingram uses EDIFACT |
| `sender_id` | Library's SAN | 7-digit Standard Address Number assigned by ISBN agency |
| `sender_qualifier` | `31B` | SAN qualifier in EDIFACT |
| `receiver_id` | `1697978` | Ingram's SAN |
| `receiver_qualifier` | `31B` | SAN qualifier |
| `transport_protocol` | `sftp` | Ingram uses SFTP |
| `transport_host` | `edi.ingramcontent.com` | Ingram's EDI SFTP endpoint |
| `transport_port` | `22` | Standard SFTP |
| `transport_username` | (provided by Ingram) | Per-library credentials |
| `transport_password` | (provided by Ingram) | Or use SSH key |
| `transport_directory_outbound` | `/outbound` | Where we drop ORDERS files |
| `transport_directory_inbound` | `/inbound` | Where Ingram drops ORDRSP/DESADV/INVOIC |
| `supports_orders` | `True` | |
| `supports_ordrsp` | `True` | |
| `supports_desadv` | `True` | |
| `supports_invoic` | `True` | |
| `auto_send_orders` | `False` | Start manual, enable after testing |
| `auto_process_responses` | `True` | |
| `is_test_mode` | `True` | **Start in test mode.** Adds test indicator to UNB segment |
| `max_retries` | `3` | |
| `retry_interval_minutes` | `60` | Base interval, exponential backoff applies |
| `vendor_settings` | `{"currency": "USD", "date_format": "CCYYMMDD", "decimal_notation": "."}` | Standard US settings |

### Ingram-specific notes

- Ingram assigns the library a **SAN (Standard Address Number)**. This goes in `sender_id`. Contact Ingram's EDI onboarding team to get credentials.
- Ingram's SFTP dirs may use a different structure per account. Confirm actual paths during onboarding.
- Ingram's DESADV includes tracking numbers in the EQD segment (already parsed by `parse_desadv()`).
- Ingram may send multiple DESADVs per PO (split shipments). The partial receive logic handles this -- each DESADV increments `received_quantity` toward the ordered total.
- Ingram's ORDRSP uses response codes: `29` (accepted), `27` (not accepted / rejected), `4` (changed). The parser captures these in `response_code`. At the line-item level, `RJ` indicates rejection.
- Test mode: Ingram provides a test SFTP endpoint. Use `is_test_mode=True` until live. The test indicator (`1`) is appended to the UNB segment by `EDIGenerator._build_unb_segment()`.

---

## Migration Needs

**None.** All required tables and columns already exist:

- `vendor_edi_profiles` -- all config fields present
- `edi_transactions` -- tracks sends and receives
- `edi_shipment_notices` -- DESADV records
- `edi_order_responses` -- ORDRSP records
- `edi_invoices` -- INVOIC records
- `purchase_orders.status` -- already has CANCELLED, PARTIALLY_RECEIVED, RECEIVED
- `purchase_order_items.notes` -- Text field, used for EDI annotations
- `purchase_order_items.received_quantity` -- used for partial receiving

The only schema change is adding `EDI_POLLING` and `EDI_RETRY` to the
`ScheduleType` enum in `unified_scheduler.py`, which is a Python-only enum (not
a database column).

---

## Rollout Plan

### Phase 1: Code (1-2 days)

1. Add `receive_order_from_edi()` to `POFacadeService`
2. Update `_process_shipment_notice()` in `edi_processor.py`
3. Update `_process_order_response()` in `edi_processor.py`
4. Add `_try_edi_submit()` and modify `submit_to_vendor()` in `po_facade_service.py`
5. Create `edi_jobs.py` scheduler wrapper
6. Add EDI jobs to `main.py` scheduler init
7. Add `ScheduleType.EDI_POLLING` and `EDI_RETRY`

### Phase 2: Unit Tests (1 day)

8. Tests for DESADV auto-receive (match, partial, cap, no PO)
9. Tests for ORDRSP item updates (reject, backorder, price change, full cancel)
10. Tests for EDI-aware submit (EDI vendor, non-EDI vendor, SFTP failure)
11. Tests for scheduler job wrappers

### Phase 3: Ingram Test Mode (1-2 days)

12. Create VendorEDIProfile for Ingram with `is_test_mode=True`
13. Configure Ingram test SFTP credentials
14. Submit a test PO via EDI, verify file arrives on Ingram's test server
15. Have Ingram send test ORDRSP, verify PO items updated
16. Have Ingram send test DESADV, verify items auto-received and fund updated
17. Verify retry logic by temporarily using wrong SFTP credentials

### Phase 4: Go Live

18. Set `is_test_mode=False` on Ingram profile
19. Set `auto_send_orders=True` if desired (optional -- can stay manual)
20. Monitor first few real orders closely
21. Verify fund accounting is correct after first real DESADV
22. Enable invoice reconciliation for Ingram INVOICs (existing, just needs real data)

### Feature Flag Approach

No global feature flag needed. The integration is controlled per-vendor by the
`VendorEDIProfile`:

- **EDI submit:** Only triggers if vendor has `is_enabled=True` + `supports_orders=True`
- **DESADV/ORDRSP processing:** Only triggers if PO is linked to the inbound message
- **Scheduler jobs:** Safe to run even with zero enabled profiles (no-op)
- **Test mode:** `is_test_mode=True` adds test indicator to outbound messages but does not change processing logic

To disable EDI for Ingram at any point, set `is_enabled=False` on their profile.
POs will revert to manual-only submission.

---

## Files Modified Summary

| File | Type of Change |
|------|---------------|
| `backend/app/services/edi/edi_processor.py` | Modify `_process_shipment_notice()` and `_process_order_response()` |
| `backend/app/services/po_facade_service.py` | Add `receive_order_from_edi()`, add `_try_edi_submit()`, modify `submit_to_vendor()` |
| `backend/app/services/schedulers/edi_jobs.py` | **New file** -- job wrappers |
| `backend/app/services/schedulers/main.py` | Add 2 job registrations + import |
| `backend/app/services/unified_scheduler.py` | Add 2 enum values to `ScheduleType` |

No frontend changes. No API changes. No migration.
