# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Legal resources API router package.

This module provides a modular API for legal resources including forms,
guides, clinics, courts, and other legal information resources.

Sub-routers:
- forms: Form library and downloads
- packets: Form packet management
- guides: Guide content, topics, Know Your Rights, staff guidelines, feedback
- providers: Legal service provider directory
- clinics: Clinic scheduling and registration
- courts: Court location directory
- wizard: Form finder wizard (state machine)
- glossary: Legal terminology
- calculators: Deadline calculator, fee waiver eligibility, expungement checks
- emergency: Emergency resources
- collections: Content collections
"""

from fastapi import APIRouter

# Import all sub-routers
from .forms import router as forms_router
from .packets import router as packets_router
from .guides import router as guides_router
from .providers import router as providers_router
from .clinics import router as clinics_router
from .courts import router as courts_router
from .wizard import router as wizard_router
from .glossary import router as glossary_router
from .calculators import router as calculators_router
from .emergency import router as emergency_router
from .collections import router as collections_router
from .documents import router as documents_router
from .compliance import router as compliance_router
from .reviews import router as reviews_router
from .reporting import router as reporting_router
from .bankruptcy import router as bankruptcy_router

# Create the main router
router = APIRouter(tags=["legal-resources"])

# Include all sub-routers
router.include_router(forms_router)
router.include_router(packets_router)
router.include_router(guides_router)
router.include_router(providers_router)
router.include_router(clinics_router)
router.include_router(courts_router)
router.include_router(wizard_router)
router.include_router(glossary_router)
router.include_router(calculators_router)
router.include_router(emergency_router)
router.include_router(collections_router)
router.include_router(documents_router)
router.include_router(compliance_router)
router.include_router(reviews_router)
router.include_router(reporting_router)
router.include_router(bankruptcy_router)

__all__ = ["router"]
