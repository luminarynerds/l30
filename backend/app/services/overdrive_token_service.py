"""
OverDrive Patron Token Management Service.

Provides secure storage and retrieval of patron OAuth2 tokens:
- Encrypts tokens at rest using Fernet encryption
- Manages token expiration and refresh
- Provides caching for performance

Tokens are stored in the overdrive_patron_tokens table with
field-level encryption applied to the access_token field.
"""
import logging
from datetime import datetime, timedelta, timezone
from typing import Optional

from sqlalchemy import delete, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from ..core.encryption import decrypt_pii, encrypt_pii, is_encryption_enabled
from ..models.overdrive import OverDrivePatronToken

logger = logging.getLogger(__name__)


class OverDriveTokenService:
    """
    Service for managing OverDrive patron authentication tokens.

    Tokens are encrypted at rest and cached for performance.
    """

    # Refresh tokens 5 minutes before expiry
    TOKEN_REFRESH_BUFFER_MINUTES = 5

    def __init__(self, db: AsyncSession):
        self.db = db

    async def store_token(
        self,
        user_id: int,
        access_token: str,
        token_type: str = "bearer",
        expires_in_seconds: int = 3600,
    ) -> OverDrivePatronToken:
        """
        Store a patron's OAuth2 token securely.

        The access token is encrypted before storage if encryption is enabled.

        Args:
            user_id: The local user ID
            access_token: The OAuth2 access token from OverDrive
            token_type: Token type (usually "bearer")
            expires_in_seconds: Token lifetime in seconds

        Returns:
            The created or updated token record
        """
        # Encrypt the token
        encrypted_token = encrypt_pii(access_token)

        # Calculate expiration
        expires_at = datetime.now(timezone.utc) + timedelta(seconds=expires_in_seconds)

        # Check for existing token
        existing = await self.get_token_record(user_id)

        if existing:
            # Update existing token
            existing.access_token = encrypted_token
            existing.token_type = token_type
            existing.expires_at = expires_at
            existing.refreshed_at = datetime.now(timezone.utc)
            await self.db.commit()
            await self.db.refresh(existing)

            logger.debug(f"Updated OverDrive token for user {user_id}")
            return existing

        else:
            # Create new token record
            token_record = OverDrivePatronToken(
                user_id=user_id,
                access_token=encrypted_token,
                token_type=token_type,
                expires_at=expires_at,
            )
            self.db.add(token_record)
            await self.db.commit()
            await self.db.refresh(token_record)

            logger.debug(f"Created new OverDrive token for user {user_id}")
            return token_record

    async def get_token(self, user_id: int) -> Optional[str]:
        """
        Retrieve and decrypt a patron's access token.

        Returns None if:
        - No token exists for the user
        - The token has expired

        Args:
            user_id: The local user ID

        Returns:
            The decrypted access token, or None if not available/expired
        """
        token_record = await self.get_token_record(user_id)

        if not token_record:
            return None

        # Check if expired (with buffer for refresh)
        buffer = timedelta(minutes=self.TOKEN_REFRESH_BUFFER_MINUTES)
        if token_record.expires_at <= datetime.now(timezone.utc) + buffer:
            logger.debug(f"OverDrive token for user {user_id} is expired or expiring soon")
            return None

        # Decrypt and return
        decrypted = decrypt_pii(token_record.access_token)
        return decrypted

    async def get_token_record(self, user_id: int) -> Optional[OverDrivePatronToken]:
        """
        Get the raw token record for a user.

        Args:
            user_id: The local user ID

        Returns:
            The token record, or None if not found
        """
        result = await self.db.execute(
            select(OverDrivePatronToken).where(
                OverDrivePatronToken.user_id == user_id
            )
        )
        return result.scalar_one_or_none()

    async def is_token_valid(self, user_id: int) -> bool:
        """
        Check if a user has a valid (non-expired) token.

        Args:
            user_id: The local user ID

        Returns:
            True if a valid token exists
        """
        token_record = await self.get_token_record(user_id)

        if not token_record:
            return False

        buffer = timedelta(minutes=self.TOKEN_REFRESH_BUFFER_MINUTES)
        return token_record.expires_at > datetime.now(timezone.utc) + buffer

    async def get_token_expiry(self, user_id: int) -> Optional[datetime]:
        """
        Get the expiration time of a user's token.

        Args:
            user_id: The local user ID

        Returns:
            The expiration datetime, or None if no token exists
        """
        token_record = await self.get_token_record(user_id)
        return token_record.expires_at if token_record else None

    async def delete_token(self, user_id: int) -> bool:
        """
        Delete a user's stored token (logout).

        Args:
            user_id: The local user ID

        Returns:
            True if a token was deleted
        """
        result = await self.db.execute(
            delete(OverDrivePatronToken).where(
                OverDrivePatronToken.user_id == user_id
            )
        )
        await self.db.commit()

        deleted = result.rowcount > 0
        if deleted:
            logger.debug(f"Deleted OverDrive token for user {user_id}")

        return deleted

    async def cleanup_expired_tokens(self) -> int:
        """
        Remove all expired tokens from the database.

        This should be run periodically to clean up stale tokens.

        Returns:
            Number of tokens deleted
        """
        result = await self.db.execute(
            delete(OverDrivePatronToken).where(
                OverDrivePatronToken.expires_at < datetime.now(timezone.utc)
            )
        )
        await self.db.commit()

        count = result.rowcount
        if count > 0:
            logger.info(f"Cleaned up {count} expired OverDrive tokens")

        return count

    async def get_all_valid_tokens_count(self) -> int:
        """
        Get count of users with valid tokens.

        Useful for monitoring active OverDrive sessions.

        Returns:
            Count of valid tokens
        """
        from sqlalchemy import func

        result = await self.db.execute(
            select(func.count(OverDrivePatronToken.id)).where(
                OverDrivePatronToken.expires_at > datetime.now(timezone.utc)
            )
        )
        return result.scalar() or 0


    async def revalidate_token(self, user_id: int) -> bool:
        """
        Revalidate a stored token against the OverDrive API.

        Catches the case where a provider returns expires_in=3600 but
        the token is actually already revoked or invalid. Makes a
        lightweight API call to verify the token is still accepted.

        Args:
            user_id: The local user ID

        Returns:
            True if token is valid, False if invalid/missing
        """
        token = await self.get_token(user_id)
        if not token:
            return False

        try:
            import httpx
            from ..core.config import get_settings
            settings = get_settings()

            # Lightweight check: request patron info with the token
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.get(
                    f"{settings.overdrive_api_base}/v1/patrons/me",
                    headers={"Authorization": f"Bearer {token}"},
                )

            if response.status_code == 401:
                logger.warning(
                    f"Token revalidation failed for user {user_id}: "
                    "token rejected by OverDrive (401)"
                )
                await self.delete_token(user_id)
                return False

            return response.status_code == 200

        except Exception as e:
            logger.error(f"Token revalidation error for user {user_id}: {e}")
            # On network error, keep the token (don't penalize the user)
            return True


def get_overdrive_token_service(db: AsyncSession) -> OverDriveTokenService:
    """Get OverDrive token service instance."""
    return OverDriveTokenService(db)
