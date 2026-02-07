"""
Migration Bridge - enables gradual migration from legacy architecture to DDD.

The bridge layer allows old and new code to coexist by:
1. Wrapping existing SQLAlchemy models behind repository interfaces
2. Translating between old model state and domain events
3. Allowing incremental migration of one context at a time

Migration order (recommended):
  Phase 1: Circulation (highest business value, most complex workflows)
  Phase 2: Finance (tightly coupled to Circulation, benefits from events)
  Phase 3: Cataloging (large volume, benefits from CQRS read models)
  Phase 4: Publishing (relatively isolated, clean migration)
  Phase 5: Governance, Makerspaces (independent, lowest risk)
"""
