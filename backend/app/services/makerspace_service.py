# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Makerspace resource management services.

This module re-exports all service classes from the makerspace package
for backwards compatibility. New code should import directly from
the specific service modules:

    from app.services.makerspace.resource_service import MakerspaceResourceService
    from app.services.makerspace.certification_service import CertificationService

Or from the package itself:

    from app.services.makerspace import MakerspaceResourceService, CertificationService
"""

from .makerspace import (  # noqa: F401
    BaseMakerspaceService,
    MakerspaceResourceService,
    CertificationService,
    ReservationService,
    JobQueueService,
    ConsumableService,
    SafetyIncidentService,
    MaintenanceService,
    MakerspacePaymentService,
    MakerspaceReportsService,
)

__all__ = [
    "BaseMakerspaceService",
    "MakerspaceResourceService",
    "CertificationService",
    "ReservationService",
    "JobQueueService",
    "ConsumableService",
    "SafetyIncidentService",
    "MaintenanceService",
    "MakerspacePaymentService",
    "MakerspaceReportsService",
]
