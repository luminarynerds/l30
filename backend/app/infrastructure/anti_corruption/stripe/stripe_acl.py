"""
Stripe Anti-Corruption Layer

Translates between our domain's financial concepts (Money, PaymentMethod,
RoyaltyPayout) and Stripe's API model (amounts in cents, transfer objects,
Connect accounts).

Our domain NEVER imports stripe directly. All Stripe interactions go through
this layer, which:
1. Translates domain commands into Stripe API calls
2. Translates Stripe responses/webhooks into domain events
3. Handles Stripe-specific error recovery
4. Isolates Stripe SDK version changes from the domain
"""

from __future__ import annotations

import logging
from dataclasses import dataclass
from typing import Any

from app.domain.shared.value_objects.base import Money

logger = logging.getLogger(__name__)


@dataclass
class StripePaymentResult:
    """Domain-friendly result from a Stripe operation."""

    success: bool
    transfer_id: str = ""
    error_message: str = ""
    stripe_account_id: str = ""
    amount: Money = Money.zero()


@dataclass
class StripeAccountInfo:
    """Domain-friendly view of a Stripe Connect account."""

    account_id: str
    charges_enabled: bool
    payouts_enabled: bool
    verified: bool
    email: str = ""


class StripeAntiCorruptionLayer:
    """
    Translates between domain financial operations and Stripe's API.

    All Stripe-specific types and error handling are contained here.
    The domain layer only sees domain value objects (Money, payment results).
    """

    def __init__(self, api_key: str, client_id: str = "") -> None:
        self._api_key = api_key
        self._client_id = client_id

    async def transfer_royalties(
        self,
        stripe_account_id: str,
        amount: Money,
        description: str = "",
        metadata: dict[str, str] | None = None,
    ) -> StripePaymentResult:
        """
        Transfer royalties to an author's Stripe Connect account.

        Translates our Money value object to Stripe's cents-based amount,
        creates the transfer, and returns a domain-friendly result.
        """
        try:
            import stripe

            stripe.api_key = self._api_key
            transfer = stripe.Transfer.create(
                amount=amount.to_cents(),
                currency=amount.currency.lower(),
                destination=stripe_account_id,
                description=description,
                metadata=metadata or {},
            )
            return StripePaymentResult(
                success=True,
                transfer_id=transfer.id,
                stripe_account_id=stripe_account_id,
                amount=amount,
            )
        except ImportError:
            logger.warning("Stripe SDK not installed, returning mock result")
            return StripePaymentResult(
                success=False,
                error_message="Stripe SDK not available",
            )
        except Exception as e:
            logger.error(f"Stripe transfer failed: {e}")
            return StripePaymentResult(
                success=False,
                error_message=str(e),
                stripe_account_id=stripe_account_id,
                amount=amount,
            )

    async def get_account_status(
        self, stripe_account_id: str
    ) -> StripeAccountInfo | None:
        """
        Retrieve the verification/capability status of a Connect account.
        Translates Stripe's account object to our domain-friendly view.
        """
        try:
            import stripe

            stripe.api_key = self._api_key
            account = stripe.Account.retrieve(stripe_account_id)
            return StripeAccountInfo(
                account_id=account.id,
                charges_enabled=account.charges_enabled,
                payouts_enabled=account.payouts_enabled,
                verified=account.charges_enabled and account.payouts_enabled,
                email=getattr(account, "email", ""),
            )
        except ImportError:
            logger.warning("Stripe SDK not installed")
            return None
        except Exception as e:
            logger.error(f"Failed to retrieve Stripe account {stripe_account_id}: {e}")
            return None

    async def generate_oauth_url(
        self, redirect_uri: str, state: str
    ) -> str:
        """Generate a Stripe Connect OAuth authorization URL."""
        base_url = "https://connect.stripe.com/oauth/authorize"
        return (
            f"{base_url}"
            f"?response_type=code"
            f"&client_id={self._client_id}"
            f"&scope=read_write"
            f"&redirect_uri={redirect_uri}"
            f"&state={state}"
        )

    async def complete_oauth(self, authorization_code: str) -> StripeAccountInfo | None:
        """
        Complete the OAuth flow by exchanging the authorization code.
        Returns domain-friendly account info.
        """
        try:
            import stripe

            stripe.api_key = self._api_key
            response = stripe.OAuth.token(
                grant_type="authorization_code",
                code=authorization_code,
            )
            account_id = response.get("stripe_user_id", "")
            if not account_id:
                return None
            return await self.get_account_status(account_id)
        except ImportError:
            logger.warning("Stripe SDK not installed")
            return None
        except Exception as e:
            logger.error(f"Stripe OAuth completion failed: {e}")
            return None

    def translate_webhook_event(self, payload: dict[str, Any]) -> dict[str, Any] | None:
        """
        Translate a Stripe webhook payload into domain-relevant data.
        Returns None if the webhook type isn't relevant to our domain.
        """
        event_type = payload.get("type", "")
        data = payload.get("data", {}).get("object", {})

        translations = {
            "transfer.created": self._translate_transfer_created,
            "transfer.failed": self._translate_transfer_failed,
            "account.updated": self._translate_account_updated,
        }

        translator = translations.get(event_type)
        if translator is None:
            return None
        return translator(data)

    def _translate_transfer_created(self, data: dict[str, Any]) -> dict[str, Any]:
        return {
            "domain_event": "RoyaltyPaidOut",
            "transfer_id": data.get("id", ""),
            "amount": Money.from_cents(data.get("amount", 0)),
            "stripe_account_id": data.get("destination", ""),
        }

    def _translate_transfer_failed(self, data: dict[str, Any]) -> dict[str, Any]:
        return {
            "domain_event": "RoyaltyPayoutFailed",
            "transfer_id": data.get("id", ""),
            "error": data.get("failure_message", "Unknown error"),
            "stripe_account_id": data.get("destination", ""),
        }

    def _translate_account_updated(self, data: dict[str, Any]) -> dict[str, Any]:
        return {
            "domain_event": "AuthorPaymentAccountUpdated",
            "stripe_account_id": data.get("id", ""),
            "charges_enabled": data.get("charges_enabled", False),
            "payouts_enabled": data.get("payouts_enabled", False),
        }
