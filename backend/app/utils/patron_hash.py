"""Generate anonymous patron references for MetisLib."""
import hashlib
from ..core.config import get_settings


def generate_patron_hash(user_id: int) -> str:
    """Generate anonymous patron reference for MetisLib.
    Uses HMAC-SHA256 with a library-specific secret to prevent
    cross-library correlation."""
    settings = get_settings()
    secret = settings.metislib_patron_hash_secret
    return hashlib.sha256(f"{secret}:{user_id}".encode()).hexdigest()[:32]
