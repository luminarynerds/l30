"""
Legal resources API router package.

This module provides a modular API for legal resources including forms,
guides, clinics, courts, and other legal information resources.

Sub-routers:
- contracts: Form and packet management
- compliance: Courts, deadlines, fee waivers, expungement
- policies: Guides, providers, clinics
- documents: Topics, glossary, collections, feedback
"""

from fastapi import APIRouter

# Import all sub-routers
from .contracts import router as contracts_router
from .compliance import router as compliance_router
from .policies import router as policies_router
from .documents import router as documents_router

# Create the main router
router = APIRouter(prefix="/legal", tags=["legal-resources"])

# Include all sub-routers
router.include_router(contracts_router, tags=["legal-forms"])
router.include_router(compliance_router, tags=["legal-compliance"])
router.include_router(policies_router, tags=["legal-resources"])
router.include_router(documents_router, tags=["legal-documents"])

__all__ = ["router"]
