"""
Stripe Connect Service

Handles Stripe Connect OAuth flow and royalty payouts.
Authors manage their Stripe accounts entirely on Stripe - zero banking data on library servers.
"""

import hashlib
import logging
import os
import secrets
from typing import Optional, Tuple, List
from datetime import datetime, timezone

try:
    import stripe
except ImportError:
    stripe = None

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.indie_author import IndieAuthor, RoyaltyTransaction, RoyaltyTransactionStatus, AuthorBalance, AuthorPayoutHistory
from .notifications import notification_factory, NotificationType
from .fiscal_sponsor import get_fiscal_sponsor_config

logger = logging.getLogger(__name__)

# Initialize Stripe API
if stripe:
    stripe.api_key = os.getenv("STRIPE_SECRET_KEY")
# STRIPE_CLIENT_ID and STRIPE_ACCOUNT_ID now resolved per-request
# via get_fiscal_sponsor_config() (supports library/friends/shared modes)
REDIRECT_URI = os.getenv("STRIPE_REDIRECT_URI", "http://localhost:8000/api/v1/indie/stripe/callback")


class StripeConnectService:
    """Service for managing Stripe Connect OAuth and royalty transfers."""

    @staticmethod
    def generate_oauth_url(state: str, client_id: str) -> str:
        """
        Generate a Stripe Connect OAuth URL for the author to authorize.

        Args:
            state: Unique state token for CSRF protection

        Returns:
            OAuth authorization URL
        """
        params = {
            "client_id": client_id,
            "state": state,
            "stripe_landing": "login",
            "redirect_uri": REDIRECT_URI,
        }

        base_url = "https://connect.stripe.com/oauth/authorize"
        query_string = "&".join([f"{k}={v}" for k, v in params.items()])
        return f"{base_url}?{query_string}"

    @staticmethod
    async def create_oauth_state(author_id: int, db: AsyncSession) -> str:
        """
        Create and store a state token for OAuth flow.

        Args:
            author_id: Author ID
            db: Database session

        Returns:
            State token
        """
        author = await db.get(IndieAuthor, author_id)
        if not author:
            raise ValueError(f"Author {author_id} not found")

        # Generate secure random state
        state = secrets.token_urlsafe(32)
        author.stripe_oauth_state = state

        await db.commit()

        return state

    @staticmethod
    async def complete_oauth_flow(
        code: str,
        state: str,
        author_id: int,
        db: AsyncSession
    ) -> Tuple[bool, str]:
        """
        Complete the OAuth flow by exchanging code for Stripe account ID.

        Args:
            code: Authorization code from Stripe
            state: State token (verified against stored value)
            author_id: Author ID
            db: Database session

        Returns:
            Tuple of (success, message)
        """
        # Get author and verify state
        author = await db.get(IndieAuthor, author_id)
        if not author:
            raise ValueError(f"Author {author_id} not found")

        if author.stripe_oauth_state != state:
            logger.warning(
                f"State mismatch for author {author_id}. "
                f"Expected {author.stripe_oauth_state}, got {state}"
            )
            return False, "Invalid state token - possible CSRF attack"

        try:
            # Exchange code for account ID
            response = stripe.OAuth.token(
                grant_type="authorization_code",
                code=code,
            )

            stripe_account_id = response["stripe_user_id"]
            response.get("stripe_publishable_key")

            # Store account ID
            author.stripe_account_id = stripe_account_id
            author.stripe_connected_at = datetime.now(timezone.utc)
            author.stripe_oauth_state = None  # Clear the state token

            # Verify account is ready for transfers
            account = stripe.Account.retrieve(stripe_account_id)
            author.stripe_verified = account.get("verification", {}).get("status") == "verified"
            author.stripe_charges_enabled = account.get("charges_enabled", False)

            await db.commit()

            logger.info(
                f"Author {author_id} connected to Stripe account {stripe_account_id}. "
                f"Verified: {author.stripe_verified}, Charges enabled: {author.stripe_charges_enabled}"
            )

            return True, f"Successfully connected to Stripe account {stripe_account_id}"

        except stripe.error.InvalidGrantError as e:
            logger.error(f"Invalid authorization code for author {author_id}: {e}")
            author.stripe_oauth_state = None
            await db.commit()
            return False, "Invalid authorization code"

        except (stripe.error.StripeError, ValueError, KeyError) as e:
            logger.error(
                f"Stripe OAuth error for author {author_id}: {e}",
                extra={"error_type": type(e).__name__, "author_id": author_id},
            )
            return False, f"Failed to connect Stripe account: {str(e)}"

    @staticmethod
    async def get_account_status(author_id: int, db: AsyncSession) -> Optional[dict]:
        """
        Get current status of author's Stripe account.

        Args:
            author_id: Author ID
            db: Database session

        Returns:
            Dict with account status or None if not connected
        """
        author = await db.get(IndieAuthor, author_id)
        if not author or not author.stripe_account_id:
            return None

        try:
            account = stripe.Account.retrieve(author.stripe_account_id)

            return {
                "connected": True,
                "stripe_account_id": author.stripe_account_id,
                "verified": account.get("verification", {}).get("status") == "verified",
                "charges_enabled": account.get("charges_enabled", False),
                "connected_at": author.stripe_connected_at.isoformat() if author.stripe_connected_at else None,
                "email": account.get("email"),
                "business_url": account.get("business_url"),
            }

        except stripe.error.StripeError as e:
            logger.error(
                f"Error retrieving Stripe account status for author {author_id}: {e}",
                extra={"error_type": type(e).__name__, "author_id": author_id},
            )
            return {
                "connected": True,
                "stripe_account_id": author.stripe_account_id,
                "verified": author.stripe_verified,
                "charges_enabled": author.stripe_charges_enabled,
                "error": str(e),
            }

    @staticmethod
    async def transfer_royalties(
        author_id: int,
        amount_cents: int,
        db: AsyncSession,
        description: str = "Royalty payout",
        stripe_account_id: str = ""
    ) -> Tuple[bool, str, Optional[str]]:
        """
        Transfer earned royalties to author's Stripe account.

        Args:
            author_id: Author ID
            amount_cents: Amount in cents (e.g., 1500 = $15.00)
            db: Database session
            description: Transfer description

        Returns:
            Tuple of (success, message, transfer_id)
        """
        author = await db.get(IndieAuthor, author_id)
        if not author:
            raise ValueError(f"Author {author_id} not found")

        if not author.stripe_account_id:
            return False, "Author has not connected a Stripe account", None

        if not author.stripe_charges_enabled:
            return False, "Author's Stripe account is not ready to receive transfers", None

        try:
            # Build idempotency key from transfer parameters to prevent
            # duplicate charges on retry (e.g., network drop after Stripe
            # processes but before L30 receives the response).
            idempotency_key = hashlib.sha256(
                f"transfer:{author_id}:{amount_cents}:{description}:{datetime.now(timezone.utc).strftime('%Y-%m-%d')}".encode()
            ).hexdigest()

            # Create transfer from library account to author's Stripe account
            transfer = stripe.Transfer.create(
                amount=amount_cents,
                currency="usd",
                destination=author.stripe_account_id,
                description=description,
                # Use library account as the source (connected account)
                stripe_account=stripe_account_id,
                idempotency_key=idempotency_key,
            )

            amount_dollars = amount_cents / 100.0

            # Record payout in history
            payout = AuthorPayoutHistory(
                author_id=author_id,
                amount=amount_dollars,
                stripe_transfer_id=transfer.id,
                status="success",
                processed_at=datetime.now(timezone.utc)
            )
            db.add(payout)
            await db.commit()

            # Send notification
            user = await db.execute(
                select(IndieAuthor).where(IndieAuthor.id == author_id)
            )
            author = user.scalar_one_or_none()

            if author and author.user:
                # Send payout notification via unified service
                context = {
                    "author_name": author.pen_name,
                    "amount": amount_dollars,
                    "transfer_id": transfer.id,
                    "ebook_count": author.approved_books,
                    "checkout_count": author.total_borrows,
                }
                await notification_factory.send_alert_notification(
                    notification_type=NotificationType.PAYOUT_SENT,
                    recipient_email=author.user.email,
                    subject=f"Royalty Payout Received - ${amount_dollars:.2f}",
                    body=f"Your payout of ${amount_dollars:.2f} has been processed.",
                    context_data=context,
                )

            logger.info(
                f"Transferred ${amount_dollars:.2f} to author {author_id} "
                f"(Stripe account {author.stripe_account_id}). "
                f"Transfer ID: {transfer.id}"
            )

            return True, f"Transferred ${amount_dollars:.2f}", transfer.id

        except stripe.error.CardError as e:
            logger.error(f"Card error during transfer to author {author_id}: {e}")
            # Record failed payout
            payout = AuthorPayoutHistory(
                author_id=author_id,
                amount=amount_cents / 100.0,
                status="failed",
                error_message=str(e)
            )
            db.add(payout)
            await db.commit()
            return False, "Card declined - contact Stripe support", None

        except stripe.error.RateLimitError:
            logger.error(f"Rate limit hit during transfer to author {author_id}")
            payout = AuthorPayoutHistory(
                author_id=author_id,
                amount=amount_cents / 100.0,
                status="failed",
                error_message="Stripe rate limit"
            )
            db.add(payout)
            await db.commit()
            return False, "Rate limited - please try again later", None

        except stripe.error.StripeConnectionError:
            logger.error(f"Connection error during transfer to author {author_id}")
            payout = AuthorPayoutHistory(
                author_id=author_id,
                amount=amount_cents / 100.0,
                status="pending",
                error_message="Connection error - will retry"
            )
            db.add(payout)
            await db.commit()
            return False, "Connection error - please try again", None

        except (stripe.error.StripeError, ValueError, KeyError) as e:
            logger.error(
                f"Unexpected error during transfer to author {author_id}: {e}",
                exc_info=True,
                extra={"error_type": type(e).__name__, "author_id": author_id},
            )
            payout = AuthorPayoutHistory(
                author_id=author_id,
                amount=amount_cents / 100.0,
                status="failed",
                error_message=str(e)
            )
            db.add(payout)
            await db.commit()
            return False, f"Transfer failed: {str(e)}", None

    @staticmethod
    async def batch_transfer_royalties(
        db: AsyncSession,
        min_payout_threshold: float = 25.0
    ) -> dict:
        """
        Batch process royalty payouts for all authors with sufficient balance.

        Args:
            db: Database session
            min_payout_threshold: Minimum balance required for payout (default $25)

        Returns:
            Dict with payout summary
        """
        sponsor = await get_fiscal_sponsor_config(db)

        # Get all earned royalty transactions
        result = await db.execute(
            select(RoyaltyTransaction).where(
                RoyaltyTransaction.status == RoyaltyTransactionStatus.EARNED
            )
        )
        earned_transactions = result.scalars().all()

        if not earned_transactions:
            return {
                "success": True,
                "message": "No earned royalties to process",
                "total_transferred": 0.0,
                "authors_paid": 0,
                "transfers": []
            }

        # Group by author and calculate totals
        author_totals = {}
        for txn in earned_transactions:
            if txn.author_id not in author_totals:
                author_totals[txn.author_id] = {
                    "amount": 0.0,
                    "transactions": []
                }
            author_totals[txn.author_id]["amount"] += txn.amount
            author_totals[txn.author_id]["transactions"].append(txn.id)

        # Process payouts
        transfers = []
        total_transferred = 0.0
        authors_paid = 0

        for author_id, data in author_totals.items():
            amount = data["amount"]

            # Check minimum threshold
            if amount < min_payout_threshold:
                logger.info(
                    f"Author {author_id} has ${amount:.2f} earned - below "
                    f"${min_payout_threshold:.2f} threshold, skipping"
                )
                continue

            # Perform transfer
            amount_cents = int(amount * 100)  # Convert to cents
            success, message, transfer_id = await StripeConnectService.transfer_royalties(
                author_id=author_id,
                amount_cents=amount_cents,
                db=db,
                description=f"Royalty payout for {len(data['transactions'])} checkouts",
                stripe_account_id=sponsor.stripe_account_id
            )

            if success:
                # Mark transactions as paid
                for txn_id in data["transactions"]:
                    await RoyaltyCalculationService.mark_as_paid(txn_id, db)

                # Update author balance
                balance = await db.execute(
                    select(AuthorBalance).where(AuthorBalance.author_id == author_id)
                )
                author_balance = balance.scalar_one_or_none()
                if author_balance:
                    author_balance.pending_payout_amount = 0.0

                    await db.commit()

                transfers.append({
                    "author_id": author_id,
                    "amount": amount,
                    "transfer_id": transfer_id,
                    "status": "success"
                })

                total_transferred += amount
                authors_paid += 1

            else:
                transfers.append({
                    "author_id": author_id,
                    "amount": amount,
                    "error": message,
                    "status": "failed"
                })

                logger.warning(f"Failed to pay author {author_id}: {message}")

        return {
            "success": True,
            "message": f"Batch payout completed: {authors_paid} authors paid, ${total_transferred:.2f} transferred",
            "total_transferred": total_transferred,
            "authors_paid": authors_paid,
            "transfers": transfers
        }

    @staticmethod
    async def disconnect_stripe_account(author_id: int, db: AsyncSession) -> Tuple[bool, str]:
        """
        Disconnect a Stripe account from an author (author initiated).

        Args:
            author_id: Author ID
            db: Database session

        Returns:
            Tuple of (success, message)
        """
        author = await db.get(IndieAuthor, author_id)
        if not author:
            raise ValueError(f"Author {author_id} not found")

        if not author.stripe_account_id:
            return False, "No Stripe account connected"

        # Deauthorize the account
        stripe_account_id = author.stripe_account_id
        sponsor = await get_fiscal_sponsor_config(db)

        try:
            stripe.OAuth.deauthorize(
                client_id=sponsor.stripe_client_id,
                stripe_user_id=stripe_account_id
            )

            # Clear all Stripe fields
            author.stripe_account_id = None
            author.stripe_connected_at = None
            author.stripe_verified = False
            author.stripe_charges_enabled = False
            author.stripe_oauth_state = None

            await db.commit()

            logger.info(f"Author {author_id} disconnected from Stripe account {stripe_account_id}")
            return True, "Stripe account disconnected successfully"

        except stripe.error.StripeError as e:
            logger.error(
                f"Error disconnecting Stripe account for author {author_id}: {e}",
                extra={"error_type": type(e).__name__, "author_id": author_id},
            )
            return False, f"Failed to disconnect: {str(e)}"


# Import this here to avoid circular imports
from .indie_royalty_service import RoyaltyCalculationService
