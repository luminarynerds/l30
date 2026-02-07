"""
Anti-Corruption Layers (ACLs) - protect domain models from external system leakage.

Each ACL translates between our domain model and an external system's model.
External systems never directly touch our aggregates or domain events.

ACLs provided:
- Stripe: Payment processing via Stripe Connect for author royalties
- SIP2: Self-checkout kiosk protocol translation
- MARC: MARC21/MARCXML bibliographic record format translation
"""
