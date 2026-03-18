"""
Context Map - defines relationships between bounded contexts.

This module documents how bounded contexts communicate and what
data crosses context boundaries. It serves as the architectural
blueprint for inter-context integration.

=============================================================================
                         L30 CONTEXT MAP
=============================================================================

  ┌─────────────┐       events        ┌─────────────┐
  │ CIRCULATION  │ ──────────────────> │   FINANCE   │
  │              │  ItemCheckedOut     │             │
  │  Loan        │  LoanBecameOverdue  │ PatronAcct  │
  │  HoldRequest │  LoanMarkedLost    │             │
  │              │  LoanMarkedDamaged  │ Fine Policy │
  │              │  ItemReturned       │             │
  └──────┬───────┘                    └──────┬──────┘
         │                                    │
         │ events                            │ query
         ▼                                    ▼
  ┌─────────────┐                    ┌─────────────┐
  │  CATALOGING  │ <── query ──────  │ PUBLISHING  │
  │              │                    │             │
  │  BibRecord   │ events ─────────> │ EbookSubmit │
  │  ItemCopy    │  ItemCatalogued   │ AuthorProf  │
  └──────┬───────┘                    └──────┬──────┘
         │                                    │
         │ query                             │ ACL
         ▼                                    ▼
  ┌─────────────┐                    ┌─────────────┐
  │ GOVERNANCE   │                    │  EXTERNAL   │
  │              │                    │  SYSTEMS    │
  │ BoardMeeting │                    │             │
  │ Motion       │                    │ ┌─ Stripe  │
  └─────────────┘                    │ ├─ SIP2    │
                                      │ └─ MARC    │
  ┌─────────────┐                    └─────────────┘
  │ MAKERSPACES  │
  │              │
  │ Booking      │
  │ Equipment    │
  └─────────────┘

=============================================================================
RELATIONSHIP TYPES:
=============================================================================

1. Circulation → Finance  (Customer-Supplier, events)
   - Circulation publishes loan lifecycle events
   - Finance subscribes and assesses fines/charges
   - Finance provides checkout eligibility checks

2. Circulation → Cataloging  (Customer-Supplier, events + query)
   - Circulation queries item availability
   - Circulation events update item copy status

3. Publishing → Cataloging  (Conformist)
   - Published ebooks become catalog items
   - Publishing conforms to Cataloging's bibliographic model

4. Publishing → Stripe  (Anti-Corruption Layer)
   - Royalty payouts go through Stripe ACL
   - Domain never imports stripe directly

5. Circulation → SIP2  (Anti-Corruption Layer)
   - Self-checkout kiosk protocol translation
   - SIP2 messages translated to domain commands

6. Cataloging → MARC  (Anti-Corruption Layer)
   - MARC21/MARCXML import/export
   - Z39.50 search integration

7. Finance → Circulation  (Query, read-only)
   - Finance checks checkout status for fine context
   - Circulation checks financial eligibility before checkout

8. Governance, Makerspaces  (Separate Contexts)
   - Minimal integration with other contexts
   - Operate independently with shared auth infrastructure
"""

from __future__ import annotations

from dataclasses import dataclass
from enum import Enum


class RelationshipType(str, Enum):
    """How two bounded contexts relate to each other."""

    CUSTOMER_SUPPLIER = "customer_supplier"  # Upstream/downstream event flow
    CONFORMIST = "conformist"                # One context conforms to another's model
    ANTI_CORRUPTION = "anti_corruption"      # ACL shields domain from external
    SHARED_KERNEL = "shared_kernel"          # Shared code/models between contexts
    SEPARATE_WAYS = "separate_ways"          # Independent contexts
    PUBLISHED_LANGUAGE = "published_language" # Shared event schemas


class CommunicationPattern(str, Enum):
    """How messages flow between contexts."""

    DOMAIN_EVENTS = "domain_events"   # Async event-driven
    COMMAND = "command"               # Sync command dispatch
    QUERY = "query"                   # Sync read query
    SAGA = "saga"                     # Long-running orchestrated workflow


@dataclass
class ContextRelationship:
    """Documents a relationship between two bounded contexts."""

    upstream: str
    downstream: str
    relationship_type: RelationshipType
    communication: CommunicationPattern
    events_published: list[str]
    description: str


# All context relationships in the system
CONTEXT_RELATIONSHIPS: list[ContextRelationship] = [
    ContextRelationship(
        upstream="Circulation",
        downstream="Finance",
        relationship_type=RelationshipType.CUSTOMER_SUPPLIER,
        communication=CommunicationPattern.DOMAIN_EVENTS,
        events_published=[
            "ItemCheckedOut",
            "ItemReturned",
            "LoanBecameOverdue",
            "LoanMarkedLost",
            "LoanMarkedDamaged",
        ],
        description=(
            "Circulation publishes loan lifecycle events. "
            "Finance subscribes to assess fines and track payments."
        ),
    ),
    ContextRelationship(
        upstream="Circulation",
        downstream="Cataloging",
        relationship_type=RelationshipType.CUSTOMER_SUPPLIER,
        communication=CommunicationPattern.DOMAIN_EVENTS,
        events_published=[
            "ItemCheckedOut",
            "ItemReturned",
            "HoldPlaced",
            "HoldFulfilled",
            "HoldExpired",
        ],
        description=(
            "Circulation events trigger item status updates in Cataloging. "
            "Cataloging provides availability queries."
        ),
    ),
    ContextRelationship(
        upstream="Finance",
        downstream="Circulation",
        relationship_type=RelationshipType.CUSTOMER_SUPPLIER,
        communication=CommunicationPattern.QUERY,
        events_published=[
            "PatronAccountBlocked",
            "PatronAccountUnblocked",
        ],
        description=(
            "Finance publishes account block/unblock events. "
            "Circulation queries financial eligibility before checkout."
        ),
    ),
    ContextRelationship(
        upstream="Publishing",
        downstream="Cataloging",
        relationship_type=RelationshipType.CONFORMIST,
        communication=CommunicationPattern.DOMAIN_EVENTS,
        events_published=[
            "EbookPublished",
        ],
        description=(
            "Published ebooks are added to the catalog. "
            "Publishing conforms to Cataloging's bibliographic data model."
        ),
    ),
    ContextRelationship(
        upstream="Publishing",
        downstream="Stripe",
        relationship_type=RelationshipType.ANTI_CORRUPTION,
        communication=CommunicationPattern.COMMAND,
        events_published=[
            "RoyaltyPaidOut",
        ],
        description=(
            "Royalty payouts are processed through the Stripe ACL. "
            "The domain never interacts with Stripe directly."
        ),
    ),
    ContextRelationship(
        upstream="Circulation",
        downstream="SIP2",
        relationship_type=RelationshipType.ANTI_CORRUPTION,
        communication=CommunicationPattern.COMMAND,
        events_published=[],
        description=(
            "SIP2 self-checkout terminals communicate through the SIP2 ACL. "
            "Protocol messages are translated to domain commands."
        ),
    ),
    ContextRelationship(
        upstream="Cataloging",
        downstream="MARC",
        relationship_type=RelationshipType.ANTI_CORRUPTION,
        communication=CommunicationPattern.COMMAND,
        events_published=[],
        description=(
            "MARC21/MARCXML records are imported/exported through the MARC ACL. "
            "Z39.50 search results are translated to domain types."
        ),
    ),
]


def get_upstream_contexts(context_name: str) -> list[ContextRelationship]:
    """Get all contexts that publish events this context subscribes to."""
    return [r for r in CONTEXT_RELATIONSHIPS if r.downstream == context_name]


def get_downstream_contexts(context_name: str) -> list[ContextRelationship]:
    """Get all contexts that subscribe to this context's events."""
    return [r for r in CONTEXT_RELATIONSHIPS if r.upstream == context_name]
