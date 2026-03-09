"""Generate stable patron hashes for MetisLib integration."""
import hashlib


def generate_patron_hash(user_id: int | str) -> str:
    """Generate a stable hash identifier for a patron (anonymized user ID).

    Args:
        user_id: LSC user ID

    Returns:
        Stable hash string for use with MetisLib patron tracking
    """
    user_str = str(user_id)
    hash_obj = hashlib.sha256(user_str.encode())
    return hash_obj.hexdigest()[:16]
