"""
Minimal registry configuration for webinar attendees.

This file shows how to enable only core ILS features and disable everything else.
Copy this into backend/app/api/v1/registry.py to use the minimal configuration.

To use:
    cp webinar/registry_minimal.py backend/app/api/v1/registry.py
    docker compose restart backend
"""

from fastapi import FastAPI
from app.api.v1 import (
    auth, catalog, circulation, admin,
    organization, users, events
)

def register_all_routers(app: FastAPI) -> None:
    """Register only essential routers for a small library."""
    
    # CORE - Always enable these
    auth.register_routers(app)
    catalog.register_routers(app)
    circulation.register_routers(app)
    admin.register_routers(app)
    organization.register_routers(app)
    users.register_routers(app)
    
    # OPTIONAL - Uncomment to enable
    # events.register_routers(app)  # Event calendar
    # learning_platform.register_routers(app)  # Online courses
    # acquisitions.register_routers(app)  # Purchase orders
