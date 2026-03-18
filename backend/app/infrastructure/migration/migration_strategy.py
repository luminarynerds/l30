"""
Migration Strategy - phased plan for moving from legacy to DDD architecture.

=============================================================================
                    L30 DDD MIGRATION STRATEGY
=============================================================================

OVERVIEW
--------
This is a Strangler Fig migration: the new DDD layer wraps the old code
progressively, replacing it piece by piece while the system stays live.

At no point does the system require a big-bang cutover. Each phase delivers
value independently and can be rolled back.


PHASE 1: FOUNDATION (Current)
------------------------------
Status: ✓ Complete

What was built:
  - Domain layer structure (domain/ directory with bounded contexts)
  - Shared kernel (value objects, events, aggregate base, saga base)
  - Event store infrastructure (PostgreSQL-backed, append-only)
  - Message bus (in-process command/event routing)
  - Anti-corruption layers (Stripe, SIP2, MARC)
  - Context map documenting all relationships
  - Bridge repositories (wrap existing models behind DDD interfaces)

What it enables:
  - New features can be built using DDD patterns
  - Existing code continues working unchanged
  - Teams can learn the patterns on low-risk work


PHASE 2: CIRCULATION MIGRATION
-------------------------------
Order: First (highest value, most complex)

Steps:
  1. Deploy BridgeLoanRepository and BridgeHoldRepository
     - New domain services work with existing database
     - Old API routes call new domain services
     - Zero database changes needed

  2. Run event store in parallel (dual-write)
     - Bridge repositories emit events to event store
     - Old code continues writing to checkout/hold tables
     - Verify event consistency via reconciliation job

  3. Migrate API routes one at a time
     - /checkout → uses CirculationDomainService
     - /return → uses CirculationDomainService
     - /renew → uses CirculationDomainService
     - /holds → uses CirculationDomainService
     - Each route can be feature-flagged independently

  4. Enable saga-based workflow
     - LoanLifecycleSaga replaces scattered job logic
     - Overdue processing via saga instead of batch job
     - Hold expiration via saga event handling

  5. Deprecate old service layer
     - Remove old circulation_service.py callers
     - Remove old fine_service.py callers
     - Old models become read-only views

Rollback: Disable feature flags → old code still works


PHASE 3: FINANCE MIGRATION
---------------------------
Order: Second (tightly coupled to Circulation)

Steps:
  1. Deploy PatronAccount aggregate with bridge repository
  2. Wire Circulation → Finance event handlers
  3. Fine assessment via domain events (not batch jobs)
  4. Payment recording through PatronAccount aggregate
  5. Retire old fine_service.py and fine_jobs.py

Prerequisites: Phase 2 complete (events flowing from Circulation)


PHASE 4: CATALOGING MIGRATION
------------------------------
Order: Third (high volume, benefits from CQRS)

Steps:
  1. Deploy BibliographicRecord aggregate with bridge repository
  2. MARC import/export through ACL only
  3. Add read-model projections (denormalized search views)
  4. Wire Circulation events to update item availability
  5. Wire Publishing events to add ebooks to catalog

Benefits: Search performance via read-optimized projections


PHASE 5: PUBLISHING MIGRATION
------------------------------
Order: Fourth (relatively isolated)

Steps:
  1. Deploy EbookSubmission aggregate with bridge repository
  2. Stripe interactions through ACL only
  3. Royalty calculations in domain layer
  4. Wire to Cataloging for auto-catalog on publish

Benefits: Clean publishing workflow, royalty audit trail


PHASE 6: GOVERNANCE & MAKERSPACES
----------------------------------
Order: Last (independent, lowest risk)

Steps:
  1. Deploy BoardMeeting + Motion aggregates
  2. Deploy EquipmentBooking aggregate
  3. Migrate API routes one at a time
  4. These contexts have minimal cross-context dependencies

Benefits: Complete DDD coverage


POST-MIGRATION
--------------
Once all phases are complete:
  1. Remove bridge repositories
  2. Remove legacy service layer files
  3. Consolidate database schema (event store becomes primary)
  4. Optional: Add CQRS read models for all contexts
  5. Optional: Extract message bus to external broker (RabbitMQ/Redis Streams)


FEATURE FLAG STRATEGY
---------------------
Each migration uses feature flags for safe rollout:

  DDD_CIRCULATION_ENABLED = True/False
  DDD_FINANCE_ENABLED = True/False
  DDD_CATALOGING_ENABLED = True/False
  DDD_PUBLISHING_ENABLED = True/False
  DDD_GOVERNANCE_ENABLED = True/False
  DDD_MAKERSPACES_ENABLED = True/False

API routes check the flag and delegate to either:
  - New: domain service (via message bus / repository)
  - Old: existing service layer (direct database access)


TESTING STRATEGY
----------------
  - Unit tests for aggregates (test state transitions via events)
  - Unit tests for domain services (mock repositories)
  - Integration tests for bridge repositories (verify translation)
  - Contract tests for event schemas (ensure backward compatibility)
  - Shadow testing: run old + new in parallel, compare results
  - Load testing: verify event store performance at scale
"""

# Migration phase configuration
MIGRATION_PHASES = {
    "phase_1_foundation": {
        "name": "Foundation",
        "status": "complete",
        "description": "Core DDD infrastructure, event store, message bus, ACLs",
    },
    "phase_2_circulation": {
        "name": "Circulation Migration",
        "status": "ready",
        "description": "Migrate checkouts, returns, holds, renewals",
        "feature_flag": "DDD_CIRCULATION_ENABLED",
        "contexts": ["Circulation"],
    },
    "phase_3_finance": {
        "name": "Finance Migration",
        "status": "pending",
        "description": "Migrate fines, payments, patron accounts",
        "feature_flag": "DDD_FINANCE_ENABLED",
        "depends_on": ["phase_2_circulation"],
        "contexts": ["Finance"],
    },
    "phase_4_cataloging": {
        "name": "Cataloging Migration",
        "status": "pending",
        "description": "Migrate catalog records, item copies, search",
        "feature_flag": "DDD_CATALOGING_ENABLED",
        "depends_on": ["phase_2_circulation"],
        "contexts": ["Cataloging"],
    },
    "phase_5_publishing": {
        "name": "Publishing Migration",
        "status": "pending",
        "description": "Migrate ebook submissions, reviews, royalties",
        "feature_flag": "DDD_PUBLISHING_ENABLED",
        "depends_on": ["phase_4_cataloging"],
        "contexts": ["Publishing"],
    },
    "phase_6_governance_makerspaces": {
        "name": "Governance & Makerspaces Migration",
        "status": "pending",
        "description": "Migrate board meetings, motions, equipment bookings",
        "feature_flag": "DDD_GOVERNANCE_ENABLED,DDD_MAKERSPACES_ENABLED",
        "depends_on": [],
        "contexts": ["Governance", "Makerspaces"],
    },
}
