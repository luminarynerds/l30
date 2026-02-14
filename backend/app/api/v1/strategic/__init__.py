"""Strategic Planning API module.

This module is organized as a package to support future expansion into
domain-specific sub-modules (plans, goals, milestones, etc.). For now,
it aggregates the main strategic.py router with shared utilities.

Future structure:
- strategic/plans.py - Plan CRUD endpoints
- strategic/goals.py - Goal management endpoints
- strategic/milestones.py - Milestone endpoints
- strategic/comments.py - Comment endpoints
- strategic/notifications.py - Notification endpoints
- strategic/attachments.py - File attachment endpoints
- strategic/templates.py - Template management endpoints
- strategic/analytics.py - Analytics endpoints
- strategic/public.py - Public facing endpoints
"""

# Import the main router from parent strategic.py
# Once endpoints are split, they'll be aggregated here
