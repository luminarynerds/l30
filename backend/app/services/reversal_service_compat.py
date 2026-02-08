"""
Compatibility layer for migrated reversal/recovery services.

This module maintains backward compatibility by providing aliases to the
unified reversal service. All old service imports are redirected to
the new unified_reversal_service.

To migrate code:
- Old: from .audit_reversal_service import AuditReversalService, ReversalResult
- Old: from .circulation_reversal_service import CirculationReversalResult
- Old: from .enhanced_reversal_service import EnhancedReversalService, ReversalResult
- Old: from .fine_reversal_service import FineReversalResult
- Old: from .patron_recovery_service import PatronRecoveryResult
- New: from .unified_reversal_service import UnifiedReversalService, ReversalResult
"""

# Re-export the unified service with old names for backward compatibility
from .unified_reversal_service import (
    UnifiedReversalService,
    ReversalResult,
    ReversalType,
    CanRevertResult,
    NON_REVERSIBLE_ACTIONS,
    REVERSIBLE_ACTIONS,
    ACTION_TO_REVERT_ACTION,
    UNDO_CHECKOUT_WINDOW_MINUTES,
    UNDO_HOLD_WINDOW_MINUTES,
    UNDO_RENEWAL_WINDOW_DAYS,
    UNDO_FINE_PAYMENT_WINDOW_DAYS,
)

# Backward-compatible type aliases
CirculationReversalResult = ReversalResult
FineReversalResult = ReversalResult
PatronRecoveryResult = ReversalResult

__all__ = [
    # Unified service
    "UnifiedReversalService",
    "ReversalResult",
    "ReversalType",
    "CanRevertResult",
    # Backward-compatible aliases
    "CirculationReversalResult",
    "FineReversalResult",
    "PatronRecoveryResult",
    # Constants
    "NON_REVERSIBLE_ACTIONS",
    "REVERSIBLE_ACTIONS",
    "ACTION_TO_REVERT_ACTION",
    "UNDO_CHECKOUT_WINDOW_MINUTES",
    "UNDO_HOLD_WINDOW_MINUTES",
    "UNDO_RENEWAL_WINDOW_DAYS",
    "UNDO_FINE_PAYMENT_WINDOW_DAYS",
]
