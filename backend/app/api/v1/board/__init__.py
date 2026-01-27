"""
Board governance API - modular structure.

This package splits the board API into logical submodules:
- members.py: Board member management
- meetings.py: Meeting scheduling and agenda management
- minutes.py: Minutes creation and approval
- voting.py: Board voting system
- documents.py: Document management

All routers are combined here and exposed as a single router.
"""

from fastapi import APIRouter

from . import documents, members, meetings, minutes, voting

# Create the main board router
router = APIRouter(prefix="/board", tags=["board"])

# Include all submodule routers
router.include_router(members.router)
router.include_router(meetings.router)
router.include_router(minutes.router)
router.include_router(voting.router)
router.include_router(documents.router)

__all__ = ["router"]
