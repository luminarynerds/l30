"""Privacy and Compliance API module.

Handles:
- COPPA: Parental consent workflow for minors
- GDPR Article 17: Right to erasure (account deletion)
- GDPR Article 20: Data portability (comprehensive export)

Module structure:
- common.py              - Shared schemas, constants, helper functions
- child_accounts.py      - COPPA child registration and parental consent
- data_exports.py        - Data portability (basic + enhanced export)
- account_deletion.py    - Patron-initiated account deletion (GDPR Art. 17)
- staff_deletion.py      - Staff-initiated deletion + data sharing recording
- privacy_settings.py    - Privacy settings management
- consent.py             - Consent records + data sharing disclosure
- data_corrections.py    - Data correction requests + staff approval
- deletion_verification.py - Deletion verification endpoint
"""

from fastapi import APIRouter

from .child_accounts import router as child_accounts_router
from .data_exports import router as data_exports_router
from .account_deletion import router as account_deletion_router
from .staff_deletion import router as staff_deletion_router
from .privacy_settings import router as privacy_settings_router
from .consent import router as consent_router
from .data_corrections import router as data_corrections_router
from .deletion_verification import router as deletion_verification_router

router = APIRouter(prefix="/privacy", tags=["privacy"])

router.include_router(child_accounts_router)
router.include_router(data_exports_router)
router.include_router(account_deletion_router)
router.include_router(staff_deletion_router)
router.include_router(privacy_settings_router)
router.include_router(consent_router)
router.include_router(data_corrections_router)
router.include_router(deletion_verification_router)

__all__ = ["router"]
