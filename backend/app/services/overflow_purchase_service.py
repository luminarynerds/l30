"""
Overflow Purchase Service

Handles the full lifecycle of overflow ebook purchases:
- Creating Stripe Checkout Sessions
- Processing successful payments
- Handling refunds with royalty clawback
- Session expiry cleanup
"""
import logging
import math
from datetime import datetime, timezone

import stripe
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..core.config import get_settings
from ..models.overflow_purchase import OverflowPurchase, OverflowPurchaseStatus
from ..models.indie_author import (
    IndieEbook,
    RoyaltyTransaction,
    RoyaltyTransactionStatus,
    AuthorBalance,
)
from ..utils.patron_hash import generate_patron_hash
from .liberlibrary_client import get_liberlibrary_client

logger = logging.getLogger(__name__)


class OverflowPurchaseService:
    """Service for overflow ebook purchase lifecycle."""

    def __init__(self, db: AsyncSession):
        self.db = db
        self.settings = get_settings()
        stripe.api_key = self.settings.stripe_secret_key

    async def create_checkout_session(
        self,
        user_id: int,
        liberlibrary_ebook_id: int,
        ebook_title: str,
        ebook_author: str | None,
        success_url: str,
        cancel_url: str,
    ) -> dict:
        """Create a Stripe Checkout Session for an overflow ebook purchase.

        Returns dict with checkout_url, session_id, and purchase_id.
        """
        if not self.settings.overflow_purchase_enabled:
            raise ValueError("Overflow purchases are currently disabled")

        price_cents = self.settings.overflow_purchase_price_cents

        session = stripe.checkout.Session.create(
            mode="payment",
            payment_method_types=["card"],
            line_items=[
                {
                    "price_data": {
                        "currency": "usd",
                        "unit_amount": price_cents,
                        "product_data": {
                            "name": ebook_title,
                            "description": f"Ebook purchase - {ebook_author or 'Unknown author'}",
                        },
                    },
                    "quantity": 1,
                }
            ],
            metadata={
                "type": "overflow_purchase",
                "user_id": str(user_id),
                "liberlibrary_ebook_id": str(liberlibrary_ebook_id),
            },
            success_url=success_url,
            cancel_url=cancel_url,
        )

        purchase = OverflowPurchase(
            user_id=user_id,
            liberlibrary_ebook_id=liberlibrary_ebook_id,
            ebook_title=ebook_title,
            ebook_author=ebook_author,
            stripe_checkout_session_id=session.id,
            sale_price_cents=price_cents,
            library_kickback_percent=self.settings.library_kickback_percent,
            status=OverflowPurchaseStatus.PENDING,
        )
        self.db.add(purchase)
        await self.db.commit()
        await self.db.refresh(purchase)

        return {
            "checkout_url": session.url,
            "session_id": session.id,
            "purchase_id": purchase.id,
        }

    async def handle_payment_success(
        self, session_id: str, payment_intent_id: str
    ) -> OverflowPurchase | None:
        """Process a successful payment from Stripe webhook.

        Calculates revenue split, grants ebook access, creates royalty
        transaction for indie authors, and updates author balance.
        """
        result = await self.db.execute(
            select(OverflowPurchase).where(
                OverflowPurchase.stripe_checkout_session_id == session_id
            )
        )
        purchase = result.scalar_one_or_none()
        if not purchase:
            logger.error("No purchase found for session_id=%s", session_id)
            return None

        # Idempotency: if already processed, don't re-process
        if purchase.status != OverflowPurchaseStatus.PENDING:
            logger.warning(
                "Purchase %d already in status %s, skipping",
                purchase.id, purchase.status.value,
            )
            return purchase

        purchase.stripe_payment_intent_id = payment_intent_id

        # Retrieve actual Stripe fee from the balance transaction
        stripe_fee_cents = self._estimate_stripe_fee(purchase.sale_price_cents)
        try:
            pi = stripe.PaymentIntent.retrieve(
                payment_intent_id, expand=["latest_charge.balance_transaction"]
            )
            charge = pi.latest_charge
            if charge and hasattr(charge, "balance_transaction") and charge.balance_transaction:
                bt = charge.balance_transaction
                if hasattr(bt, "fee"):
                    stripe_fee_cents = bt.fee
        except Exception:
            logger.warning(
                "Could not retrieve Stripe fee for %s, using estimate",
                payment_intent_id,
                exc_info=True,
            )

        # Revenue split
        net_cents = purchase.sale_price_cents - stripe_fee_cents
        kickback_cents = math.floor(
            net_cents * self.settings.library_kickback_percent / 100
        )
        author_cents = net_cents - kickback_cents

        purchase.stripe_fee_cents = stripe_fee_cents
        purchase.library_kickback_cents = kickback_cents
        purchase.author_royalty_cents = author_cents

        # Grant ebook access via LiberLibrary
        try:
            client = get_liberlibrary_client()
            patron_hash = generate_patron_hash(purchase.user_id)
            access_result = await client.checkout(
                purchase.liberlibrary_ebook_id, patron_hash
            )
            access_id = access_result.get("access_id") or access_result.get("id")
            if access_id:
                purchase.liberlibrary_access_id = access_id
        except Exception:
            logger.error(
                "LiberLibrary checkout failed for purchase %d (ebook %d), "
                "continuing with payment processing",
                purchase.id,
                purchase.liberlibrary_ebook_id,
                exc_info=True,
            )

        # Create royalty transaction for indie authors
        await self._create_royalty_transaction(purchase)

        purchase.status = OverflowPurchaseStatus.COMPLETED
        purchase.completed_at = datetime.now(timezone.utc)
        await self.db.commit()
        await self.db.refresh(purchase)

        logger.info(
            "Purchase %d completed: sale=%dc, fee=%dc, kickback=%dc, author=%dc",
            purchase.id,
            purchase.sale_price_cents,
            stripe_fee_cents,
            kickback_cents,
            author_cents,
        )
        return purchase

    async def handle_session_expired(self, session_id: str) -> None:
        """Handle an expired Stripe Checkout Session.

        Marks the associated purchase as CANCELLED if still PENDING.
        """
        result = await self.db.execute(
            select(OverflowPurchase).where(
                OverflowPurchase.stripe_checkout_session_id == session_id
            )
        )
        purchase = result.scalar_one_or_none()
        if not purchase:
            logger.warning("No purchase found for expired session %s", session_id)
            return

        if purchase.status != OverflowPurchaseStatus.PENDING:
            logger.info(
                "Purchase %d already %s, ignoring expiry",
                purchase.id, purchase.status.value,
            )
            return

        purchase.status = OverflowPurchaseStatus.CANCELLED
        await self.db.commit()
        logger.info("Purchase %d cancelled due to session expiry", purchase.id)

    async def handle_refund(self, payment_intent_id: str) -> None:
        """Handle a Stripe refund.

        Sets purchase to REFUNDED, claws back royalty transaction,
        and deducts from author balance.
        """
        result = await self.db.execute(
            select(OverflowPurchase).where(
                OverflowPurchase.stripe_payment_intent_id == payment_intent_id
            )
        )
        purchase = result.scalar_one_or_none()
        if not purchase:
            logger.error(
                "No purchase found for refunded payment_intent=%s",
                payment_intent_id,
            )
            return

        purchase.status = OverflowPurchaseStatus.REFUNDED
        purchase.refunded_at = datetime.now(timezone.utc)

        # Claw back royalty if one was created
        if purchase.royalty_transaction_id:
            rt_result = await self.db.execute(
                select(RoyaltyTransaction).where(
                    RoyaltyTransaction.id == purchase.royalty_transaction_id
                )
            )
            royalty_tx = rt_result.scalar_one_or_none()
            if royalty_tx:
                royalty_tx.status = RoyaltyTransactionStatus.CLAWED_BACK
                royalty_tx.notes = (
                    f"Clawed back due to refund on purchase {purchase.id}"
                )

                # Deduct from author balance
                bal_result = await self.db.execute(
                    select(AuthorBalance).where(
                        AuthorBalance.author_id == royalty_tx.author_id
                    )
                )
                balance = bal_result.scalar_one_or_none()
                if balance:
                    balance.available_balance -= royalty_tx.amount
                    balance.total_transactions -= 1
                    logger.info(
                        "Clawed back $%.2f from author %d balance",
                        royalty_tx.amount, royalty_tx.author_id,
                    )

        await self.db.commit()
        logger.info(
            "Purchase %d refunded (payment_intent=%s)",
            purchase.id, payment_intent_id,
        )

    async def _create_royalty_transaction(
        self, purchase: OverflowPurchase
    ) -> None:
        """Create a royalty transaction for indie author purchases.

        Looks up IndieEbook by title to find the author.
        If no indie author is found (e.g. public domain), this is a no-op.

        Note: IndieEbook does not currently have a direct LiberLibrary ID column.
        We do a best-effort title match. When a direct mapping column or
        table is added, this lookup should be updated.
        """
        result = await self.db.execute(
            select(IndieEbook).where(
                IndieEbook.title == purchase.ebook_title
            ).limit(1)
        )
        indie_ebook = result.scalar_one_or_none()

        if not indie_ebook:
            logger.debug(
                "No indie ebook found for '%s' (liberlibrary_id=%d), skipping royalty",
                purchase.ebook_title,
                purchase.liberlibrary_ebook_id,
            )
            return

        author_id = indie_ebook.author_id
        royalty_amount = purchase.author_royalty_cents / 100.0 if purchase.author_royalty_cents else 0.0

        if royalty_amount <= 0:
            return

        royalty_tx = RoyaltyTransaction(
            author_id=author_id,
            ebook_id=indie_ebook.id,
            borrow_id=None,  # No borrow -- this is a direct purchase
            amount=royalty_amount,
            royalty_rate=royalty_amount,  # Full author share as the "rate"
            status=RoyaltyTransactionStatus.EARNED,
            notes=f"Overflow purchase #{purchase.id}",
        )
        self.db.add(royalty_tx)
        await self.db.flush()  # Get the ID

        purchase.royalty_transaction_id = royalty_tx.id

        # Upsert AuthorBalance
        bal_result = await self.db.execute(
            select(AuthorBalance).where(AuthorBalance.author_id == author_id)
        )
        balance = bal_result.scalar_one_or_none()

        if balance:
            balance.available_balance += royalty_amount
            balance.total_transactions += 1
        else:
            balance = AuthorBalance(
                author_id=author_id,
                available_balance=royalty_amount,
                total_transactions=1,
            )
            self.db.add(balance)

        logger.info(
            "Created royalty $%.2f for author %d from purchase %d",
            royalty_amount, author_id, purchase.id,
        )

    @staticmethod
    def _estimate_stripe_fee(amount_cents: int) -> int:
        """Estimate Stripe processing fee: 2.9% + 30 cents."""
        return math.ceil(amount_cents * 0.029) + 30
