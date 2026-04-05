# L30 API Endpoint Map

Generated: 2026-04-05

## Summary

- **Total endpoints:** 3987
- **Total paths:** 3218
- **API tags:** 329
- **Domains:** 35

## Table of Contents

- [System & Operations](#system--operations) (149 endpoints)
- [Authentication & Security](#authentication--security) (60 endpoints)
- [Catalog & Bibliographic](#catalog--bibliographic) (197 endpoints)
- [Circulation](#circulation) (172 endpoints)
- [Patron Services](#patron-services) (190 endpoints)
- [Fines & Payments](#fines--payments) (38 endpoints)
- [Lost & Damaged Items](#lost--damaged-items) (53 endpoints)
- [Collection Management](#collection-management) (86 endpoints)
- [Acquisitions](#acquisitions) (97 endpoints)
- [Digital & E-Resources](#digital--e-resources) (131 endpoints)
- [Reading & Programs](#reading--programs) (237 endpoints)
- [Events & Programming](#events--programming) (88 endpoints)
- [Facilities & Equipment](#facilities--equipment) (231 endpoints)
- [Staff & Administration](#staff--administration) (485 endpoints)
- [HR & Scheduling](#hr--scheduling) (96 endpoints)
- [Staff Wellness](#staff-wellness) (16 endpoints)
- [Board & Governance](#board--governance) (115 endpoints)
- [Strategic Planning](#strategic-planning) (46 endpoints)
- [Reports & Analytics](#reports--analytics) (97 endpoints)
- [Audit & Logging](#audit--logging) (17 endpoints)
- [Indie Author Platform](#indie-author-platform) (284 endpoints)
- [Outreach & Community](#outreach--community) (160 endpoints)
- [Home Delivery](#home-delivery) (78 endpoints)
- [Learning & Literacy](#learning--literacy) (140 endpoints)
- [Legal Resources](#legal-resources) (109 endpoints)
- [Genealogy](#genealogy) (64 endpoints)
- [Privacy & Compliance](#privacy--compliance) (163 endpoints)
- [Safety & Emergency](#safety--emergency) (83 endpoints)
- [AI & Knowledge Tools](#ai--knowledge-tools) (60 endpoints)
- [Marketing](#marketing) (25 endpoints)
- [Announcements & Communication](#announcements--communication) (14 endpoints)
- [Branch & Hours](#branch--hours) (60 endpoints)
- [Navigation & UI](#navigation--ui) (6 endpoints)
- [Consortiums & ILL](#consortiums--ill) (38 endpoints)
- [Other](#other) (102 endpoints)

---

## Domain Overview

| # | Domain | Endpoints | Tags |
|---|--------|-----------|------|
| 1 | System & Operations | 149 | 17 |
| 2 | Authentication & Security | 60 | 7 |
| 3 | Catalog & Bibliographic | 197 | 19 |
| 4 | Circulation | 172 | 9 |
| 5 | Patron Services | 190 | 20 |
| 6 | Fines & Payments | 38 | 3 |
| 7 | Lost & Damaged Items | 53 | 1 |
| 8 | Collection Management | 86 | 8 |
| 9 | Acquisitions | 97 | 9 |
| 10 | Digital & E-Resources | 131 | 14 |
| 11 | Reading & Programs | 237 | 23 |
| 12 | Events & Programming | 88 | 4 |
| 13 | Facilities & Equipment | 231 | 9 |
| 14 | Staff & Administration | 485 | 39 |
| 15 | HR & Scheduling | 96 | 7 |
| 16 | Staff Wellness | 16 | 1 |
| 17 | Board & Governance | 115 | 14 |
| 18 | Strategic Planning | 46 | 7 |
| 19 | Reports & Analytics | 97 | 10 |
| 20 | Audit & Logging | 17 | 4 |
| 21 | Indie Author Platform | 284 | 45 |
| 22 | Outreach & Community | 160 | 8 |
| 23 | Home Delivery | 78 | 4 |
| 24 | Learning & Literacy | 140 | 12 |
| 25 | Legal Resources | 109 | 7 |
| 26 | Genealogy | 64 | 2 |
| 27 | Privacy & Compliance | 163 | 9 |
| 28 | Safety & Emergency | 83 | 5 |
| 29 | AI & Knowledge Tools | 60 | 5 |
| 30 | Marketing | 25 | 2 |
| 31 | Announcements & Communication | 14 | 2 |
| 32 | Branch & Hours | 60 | 2 |
| 33 | Navigation & UI | 6 | 1 |
| 34 | Consortiums & ILL | 38 | 1 |
| 35 | Other | 102 | 0 |

---

## System & Operations

### API Status & Monitoring

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/api-status/dashboard` | Get Status Dashboard Html | Yes |
| GET | `/api/v1/api-status/endpoints` | Get Api Endpoints Status | Yes |
| GET | `/api/v1/api-status/summary` | Get Status Summary |  |

### Import

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/import/history` | Get Import History | Yes |
| GET | `/api/v1/import/templates` | List Templates | Yes |
| POST | `/api/v1/import/upload` | Upload Import File | Yes |
| POST | `/api/v1/import/{job_id}/column-mapping` | Set Column Mapping | Yes |
| POST | `/api/v1/import/{job_id}/dry-run` | Run Dry Run | Yes |
| POST | `/api/v1/import/{job_id}/execute` | Execute Import | Yes |
| GET | `/api/v1/import/{job_id}/preview` | Get Import Preview | Yes |
| POST | `/api/v1/import/{job_id}/rollback` | Rollback Import | Yes |
| GET | `/api/v1/import/{job_id}/status` | Get Import Status | Yes |

### Migration

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/migration/history` | Get Migration History | Yes |
| POST | `/api/v1/migration/upload` | Upload Migration File | Yes |
| POST | `/api/v1/migration/{job_id}/configure` | Configure Migration | Yes |
| POST | `/api/v1/migration/{job_id}/dry-run` | Run Dry Run | Yes |
| POST | `/api/v1/migration/{job_id}/execute` | Execute Migration | Yes |
| GET | `/api/v1/migration/{job_id}/preview` | Get Migration Preview | Yes |
| POST | `/api/v1/migration/{job_id}/rollback` | Rollback Migration | Yes |
| GET | `/api/v1/migration/{job_id}/status` | Get Migration Status | Yes |

### Migration Project

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/migration-project/` | List Projects | Yes |
| POST | `/api/v1/migration-project/` | Create Project | Yes |
| GET | `/api/v1/migration-project/{project_id}` | Get Project | Yes |
| POST | `/api/v1/migration-project/{project_id}/phases/{phase}/dry-run` | Dry Run Phase | Yes |
| POST | `/api/v1/migration-project/{project_id}/phases/{phase}/execute` | Execute Phase | Yes |
| POST | `/api/v1/migration-project/{project_id}/phases/{phase}/rollback` | Rollback Phase | Yes |
| POST | `/api/v1/migration-project/{project_id}/phases/{phase}/upload` | Upload Phase File | Yes |
| GET | `/api/v1/migration-project/{project_id}/report` | Get Migration Report | Yes |

### beta

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/beta-feedback/` | List Feedback | Yes |
| POST | `/api/v1/beta-feedback/` | Submit Feedback | Yes |
| GET | `/api/v1/beta-feedback/stats` | Feedback Stats | Yes |
| PATCH | `/api/v1/beta-feedback/{feedback_id}` | Update Feedback | Yes |
| GET | `/api/v1/beta-invites/` | List Invites | Yes |
| POST | `/api/v1/beta-invites/generate` | Generate Invite | Yes |
| POST | `/api/v1/beta-invites/generate-batch` | Generate Batch | Yes |
| POST | `/api/v1/beta-invites/redeem/{code}` | Redeem Invite | Yes |
| GET | `/api/v1/beta-invites/validate/{code}` | Validate Invite |  |
| DELETE | `/api/v1/beta-invites/{invite_id}` | Revoke Invite | Yes |

### health

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/health/cache` | Cache warming status | Yes |
| POST | `/api/v1/health/cache/warm` | Trigger cache warming | Yes |
| GET | `/api/v1/health/dashboard` | Staff-facing dependency health dashboard | Yes |
| GET | `/api/v1/health/detailed` | Detailed health information | Yes |
| GET | `/api/v1/health/drift` | Schema drift report |  |
| GET | `/api/v1/health/live` | Liveness probe |  |
| GET | `/api/v1/health/ready` | Readiness check with dependencies |  |
| GET | `/api/v1/health/startup` | Startup probe |  |

### link-health

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/link-health/alerts` | Get Open Alerts | Yes |
| POST | `/api/v1/link-health/alerts/{alert_id}/acknowledge` | Acknowledge Alert | Yes |
| POST | `/api/v1/link-health/alerts/{alert_id}/resolve` | Resolve Alert | Yes |
| GET | `/api/v1/link-health/broken` | Get Broken Links | Yes |
| GET | `/api/v1/link-health/check` | Check Check | Yes |
| POST | `/api/v1/link-health/check` | Check Single Url | Yes |
| GET | `/api/v1/link-health/check/external-resources` | Check Check External Resources | Yes |
| POST | `/api/v1/link-health/check/external-resources` | Check All External Resources | Yes |
| GET | `/api/v1/link-health/check/lesson-resources` | Check Check Lesson Resources | Yes |
| POST | `/api/v1/link-health/check/lesson-resources` | Check All Lesson Resources | Yes |
| GET | `/api/v1/link-health/check/platforms` | Check Check Platforms | Yes |
| POST | `/api/v1/link-health/check/platforms` | Check Digital Platforms | Yes |
| GET | `/api/v1/link-health/cleanup` | Get Cleanup | Yes |
| POST | `/api/v1/link-health/cleanup` | Cleanup Old Data | Yes |
| GET | `/api/v1/link-health/config` | Get Config | Yes |
| PATCH | `/api/v1/link-health/config` | Update Config | Yes |
| GET | `/api/v1/link-health/degraded` | Get Degraded Links | Yes |
| GET | `/api/v1/link-health/history` | Get Url History | Yes |
| GET | `/api/v1/link-health/stats` | Get Health Stats | Yes |

### navigation

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/navigation` | Get role-based navigation | Yes |
| GET | `/api/v1/navigation/check-access/{path}` | Check if user can access a path | Yes |

### organization-features

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/organization-features` | Get Organization Features |  |
| PATCH | `/api/v1/organization-features` | Patch Organization Features | Yes |
| PUT | `/api/v1/organization-features` | Update Organization Features | Yes |
| GET | `/api/v1/organization-features/check/{feature_name}` | Check Feature Enabled |  |
| POST | `/api/v1/organization-features/presets/{preset_name}` | Apply Feature Preset | Yes |

### releases

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/releases/authors` | List Followed Authors | Yes |
| GET | `/api/v1/releases/authors/create-and-follow` | Get Create Follow Info | Yes |
| POST | `/api/v1/releases/authors/create-and-follow` | Create And Follow Author | Yes |
| GET | `/api/v1/releases/authors/search` | Search Authors | Yes |
| DELETE | `/api/v1/releases/authors/{author_id}/follow` | Unfollow Author | Yes |
| POST | `/api/v1/releases/authors/{author_id}/follow` | Follow Author | Yes |
| GET | `/api/v1/releases/librarian/create-po` | Get Librarian Create Po | Yes |
| POST | `/api/v1/releases/librarian/create-po` | Create Po From Releases | Yes |
| GET | `/api/v1/releases/librarian/refresh-all` | Get Librarian Refresh All | Yes |
| POST | `/api/v1/releases/librarian/refresh-all` | Refresh All Authors | Yes |
| GET | `/api/v1/releases/librarian/refresh-author/{author_id}` | Get Librarian Refresh Author Info | Yes |
| POST | `/api/v1/releases/librarian/refresh-author/{author_id}` | Refresh Author | Yes |
| GET | `/api/v1/releases/librarian/releases` | Get Librarian Releases | Yes |
| GET | `/api/v1/releases/my-releases` | Get My Releases | Yes |
| GET | `/api/v1/releases/staff/authors` | List All Authors | Yes |
| POST | `/api/v1/releases/staff/authors` | Create Author | Yes |

### support

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/support/tickets` | List Support Tickets | Yes |
| POST | `/api/v1/support/tickets` | Create Support Ticket | Yes |
| GET | `/api/v1/support/tickets/user/me` | Get User Support Tickets | Yes |
| GET | `/api/v1/support/tickets/{ticket_id}` | Get Support Ticket | Yes |
| PATCH | `/api/v1/support/tickets/{ticket_id}` | Update Support Ticket | Yes |
| POST | `/api/v1/support/tickets/{ticket_id}/close` | Close Support Ticket | Yes |
| POST | `/api/v1/support/tickets/{ticket_id}/notes` | Add Support Ticket Note | Yes |

### system-status

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/system-status` | Get Current Status |  |
| POST | `/api/v1/system-status/auto-save` | Auto Save | Yes |
| GET | `/api/v1/system-status/auto-save/recover` | Recover Auto Saves | Yes |
| POST | `/api/v1/system-status/auto-save/{entry_id}/mark-recovered` | Mark Auto Save Recovered | Yes |
| GET | `/api/v1/system-status/degradation-info` | Get Degradation Info |  |
| GET | `/api/v1/system-status/health-metrics` | Get Health Metrics | Yes |
| GET | `/api/v1/system-status/health-summary` | Get Health Summary |  |
| POST | `/api/v1/system-status/issues` | Report Issue | Yes |
| PUT | `/api/v1/system-status/issues/{issue_id}` | Update Issue | Yes |
| POST | `/api/v1/system-status/issues/{issue_id}/resolve` | Resolve Issue | Yes |
| GET | `/api/v1/system-status/offline-mode/active` | Get Active Offline Session |  |
| POST | `/api/v1/system-status/offline-mode/start` | Start Offline Mode | Yes |
| POST | `/api/v1/system-status/offline-mode/{session_id}/end` | End Offline Mode | Yes |
| GET | `/api/v1/system-status/paper-backups` | Get Paper Backups | Yes |
| POST | `/api/v1/system-status/paper-backups` | Create Paper Backup | Yes |
| GET | `/api/v1/system-status/paper-backups/{procedure_id}/print` | Get Printable Form | Yes |
| GET | `/api/v1/system-status/recent-recoveries` | Get Recent Recoveries |  |
| GET | `/api/v1/system-status/staff-notifications` | Get Staff Notifications | Yes |
| POST | `/api/v1/system-status/staff-notifications/{notification_id}/acknowledge` | Acknowledge Notification | Yes |
| GET | `/api/v1/system-status/status-page` | Get Status Page |  |

### tech-support

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/tech-support/classes` | Get Classes |  |
| GET | `/api/v1/tech-support/help-options` | Get Help Options |  |
| GET | `/api/v1/tech-support/quick-links` | Get Quick Links |  |
| GET | `/api/v1/tech-support/resources` | Get Resources |  |

### undo-operations

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/api/v1/undo/action/{audit_log_id}` | Undo Any Recent Action | Yes |
| GET | `/api/v1/api/v1/undo/audit-trail/{user_id}` | Get User Change History | Yes |
| GET | `/api/v1/api/v1/undo/can-undo/{action_type}/{action_id}` | Check Can Undo | Yes |
| POST | `/api/v1/api/v1/undo/checkout/{checkout_id}` | Undo Recent Checkout | Yes |
| GET | `/api/v1/api/v1/undo/confirm-before` | Get Confirmation Requirements | Yes |
| GET | `/api/v1/api/v1/undo/deleted-entities` | Get Deleted Entities | Yes |
| POST | `/api/v1/api/v1/undo/fine/{fine_id}/payment` | Undo Fine Payment | Yes |
| GET | `/api/v1/api/v1/undo/history/{entity_type}/{entity_id}` | Get Version History | Yes |
| POST | `/api/v1/api/v1/undo/patron/{user_id}/restore/{version_number}` | Restore Patron Version | Yes |
| POST | `/api/v1/api/v1/undo/patron/{user_id}/suspension` | Undo Patron Suspension | Yes |
| GET | `/api/v1/api/v1/undo/recent-activity` | Get Recent Activity | Yes |
| POST | `/api/v1/api/v1/undo/recover/{entity_type}/{entity_id}` | Recover Deleted Entity | Yes |
| GET | `/api/v1/api/v1/undo/regret-timeline` | Get All Regret Timelines | Yes |
| GET | `/api/v1/api/v1/undo/regret-timeline/{action_key}` | Get Regret Timeline | Yes |
| POST | `/api/v1/api/v1/undo/renewal/{checkout_id}` | Undo Renewal | Yes |
| POST | `/api/v1/api/v1/undo/return/{checkout_id}` | Undo Return | Yes |
| POST | `/api/v1/api/v1/undo/settings/revert` | Revert System Setting | Yes |

### webhooks

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/webhooks/stripe/overflow` | Stripe Overflow Webhook |  |

### workflows

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/staff/workflows` | List Workflows | Yes |
| POST | `/api/v1/staff/workflows` | Create New Workflow | Yes |
| GET | `/api/v1/staff/workflows/executions/all` | List All Executions | Yes |
| GET | `/api/v1/staff/workflows/executions/{execution_id}` | Get Execution Detail | Yes |
| POST | `/api/v1/staff/workflows/executions/{execution_id}/cancel` | Cancel Workflow Execution | Yes |
| DELETE | `/api/v1/staff/workflows/{workflow_id}` | Delete Existing Workflow | Yes |
| GET | `/api/v1/staff/workflows/{workflow_id}` | Get Workflow Detail | Yes |
| PUT | `/api/v1/staff/workflows/{workflow_id}` | Update Existing Workflow | Yes |
| GET | `/api/v1/staff/workflows/{workflow_id}/executions` | List Workflow Executions | Yes |
| GET | `/api/v1/staff/workflows/{workflow_id}/preview` | Preview Workflow | Yes |
| POST | `/api/v1/staff/workflows/{workflow_id}/run` | Execute Workflow | Yes |
| POST | `/api/v1/staff/workflows/{workflow_id}/toggle` | Toggle Workflow Active | Yes |

---

## Authentication & Security

### account-security

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/account/security/2fa/confirm` | Confirm 2Fa | Yes |
| POST | `/api/v1/account/security/2fa/disable` | Disable 2Fa | Yes |
| POST | `/api/v1/account/security/2fa/dismiss-setup` | Dismiss 2Fa Setup | Yes |
| POST | `/api/v1/account/security/2fa/recovery` | Verify 2Fa Recovery |  |
| POST | `/api/v1/account/security/2fa/setup` | Setup 2Fa | Yes |
| POST | `/api/v1/account/security/2fa/verify` | Verify 2Fa Login |  |
| GET | `/api/v1/account/security/activity` | Get Security Activity | Yes |
| GET | `/api/v1/account/security/alert-preferences` | Get Alert Preferences | Yes |
| PUT | `/api/v1/account/security/alert-preferences` | Update Alert Preferences | Yes |
| GET | `/api/v1/account/security/overview` | Get Security Overview | Yes |
| GET | `/api/v1/account/security/recovery-codes/count` | Get Recovery Codes Count | Yes |
| POST | `/api/v1/account/security/recovery-codes/regenerate` | Regenerate Recovery Codes | Yes |
| DELETE | `/api/v1/account/security/recovery-email` | Remove Recovery Email | Yes |
| POST | `/api/v1/account/security/recovery-email` | Set Recovery Email | Yes |
| POST | `/api/v1/account/security/recovery-email/verify` | Verify Recovery Email | Yes |

### auth

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/auth/address-suggestions` | Get Address Suggestions |  |
| GET | `/api/v1/auth/change-password` | Get Change Password | Yes |
| POST | `/api/v1/auth/change-password` | Change Password | Yes |
| POST | `/api/v1/auth/check-duplicate` | Check Duplicate |  |
| GET | `/api/v1/auth/forgot-password` | Get Forgot Password |  |
| POST | `/api/v1/auth/forgot-password` | Forgot Password |  |
| GET | `/api/v1/auth/login` | Get Login |  |
| POST | `/api/v1/auth/login` | Login |  |
| GET | `/api/v1/auth/logout` | Get Logout |  |
| POST | `/api/v1/auth/logout` | Logout | Yes |
| POST | `/api/v1/auth/magic-link` | Request Magic Link |  |
| POST | `/api/v1/auth/magic-link/verify` | Verify Magic Link |  |
| GET | `/api/v1/auth/me` | Get Me | Yes |
| PUT | `/api/v1/auth/me` | Update Me | Yes |
| PATCH | `/api/v1/auth/me/ui-mode` | Update Ui Mode | Yes |
| GET | `/api/v1/auth/oauth/{provider}/callback` | Oauth Callback |  |
| POST | `/api/v1/auth/oauth/{provider}/link` | Oauth Link | Yes |
| GET | `/api/v1/auth/oauth/{provider}/login` | Oauth Login |  |
| POST | `/api/v1/auth/oauth/{provider}/unlink` | Oauth Unlink | Yes |
| POST | `/api/v1/auth/refresh` | Refresh Token |  |
| POST | `/api/v1/auth/register` | Register |  |
| POST | `/api/v1/auth/registration-preferences` | Save Registration Preferences | Yes |
| POST | `/api/v1/auth/resend-verification` | Resend Verification |  |
| POST | `/api/v1/auth/reset-password` | Reset Password |  |
| GET | `/api/v1/auth/sessions` | List Sessions | Yes |
| POST | `/api/v1/auth/sessions/revoke-all-others` | Revoke All Other Sessions | Yes |
| DELETE | `/api/v1/auth/sessions/{session_id}` | Revoke Session | Yes |
| POST | `/api/v1/auth/staff/upgrade-card/{patron_id}` | Upgrade Patron Card | Yes |
| POST | `/api/v1/auth/verify-email` | Verify Email |  |

### card-applications

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/card-applications` | Submit Application | Yes |
| GET | `/api/v1/card-applications/check/{email}` | Check Application Status | Yes |
| GET | `/api/v1/card-applications/my` | Get My Applications | Yes |
| GET | `/api/v1/card-applications/staff` | List Applications | Yes |
| GET | `/api/v1/card-applications/staff/stats` | Get Application Stats | Yes |
| GET | `/api/v1/card-applications/staff/{application_id}` | Get Application | Yes |
| POST | `/api/v1/card-applications/staff/{application_id}/review` | Review Application | Yes |

### permissions

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/permissions` | List Permissions | Yes |
| GET | `/api/v1/permissions/{permission_id}` | Get Permission | Yes |

### roles

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/roles` | List Roles | Yes |
| POST | `/api/v1/roles` | Create Role | Yes |
| DELETE | `/api/v1/roles/{role_id}` | Delete Role | Yes |
| GET | `/api/v1/roles/{role_id}` | Get Role | Yes |
| PUT | `/api/v1/roles/{role_id}` | Update Role | Yes |
| DELETE | `/api/v1/roles/{role_id}/permissions/{permission_id}` | Remove Permission From Role | Yes |
| POST | `/api/v1/roles/{role_id}/permissions/{permission_id}` | Add Permission To Role | Yes |

---

## Catalog & Bibliographic

### Linked Data

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/linked-data/authority-links` | List Authority Links |  |
| POST | `/api/v1/linked-data/authority-links` | Create Authority Link | Yes |
| GET | `/api/v1/linked-data/authority-links/lookup/{source}/{authority_id}` | Lookup Authority |  |
| POST | `/api/v1/linked-data/contributors` | Create Contributor | Yes |
| GET | `/api/v1/linked-data/contributors/{contributor_id}` | Get Contributor |  |
| POST | `/api/v1/linked-data/convert/marc-to-bibframe` | Convert Marc To Bibframe | Yes |
| POST | `/api/v1/linked-data/export/rdf` | Export Rdf | Yes |
| POST | `/api/v1/linked-data/import/loc` | Import From Loc | Yes |
| POST | `/api/v1/linked-data/import/loc/search` | Search Loc Bibframe | Yes |
| GET | `/api/v1/linked-data/instances` | List Instances |  |
| POST | `/api/v1/linked-data/instances` | Create Instance | Yes |
| GET | `/api/v1/linked-data/instances/{instance_id}` | Get Instance |  |
| GET | `/api/v1/linked-data/items` | List Items |  |
| POST | `/api/v1/linked-data/items` | Create Item | Yes |
| GET | `/api/v1/linked-data/items/{item_id}` | Get Item |  |
| GET | `/api/v1/linked-data/schema-org/catalog/{catalog_item_id}` | Get Catalog Item Schema Org |  |
| GET | `/api/v1/linked-data/schema-org/instance/{instance_id}` | Get Instance Schema Org |  |
| GET | `/api/v1/linked-data/schema-org/library` | Get Library Schema Org |  |
| GET | `/api/v1/linked-data/schema-org/work/{work_id}` | Get Work Schema Org |  |
| POST | `/api/v1/linked-data/subjects` | Create Subject | Yes |
| GET | `/api/v1/linked-data/subjects/{subject_id}` | Get Subject |  |
| GET | `/api/v1/linked-data/works` | List Works |  |
| POST | `/api/v1/linked-data/works` | Create Work | Yes |
| DELETE | `/api/v1/linked-data/works/{work_id}` | Delete Work | Yes |
| GET | `/api/v1/linked-data/works/{work_id}` | Get Work |  |
| PATCH | `/api/v1/linked-data/works/{work_id}` | Update Work | Yes |

### SPARQL

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/sparql` | Sparql Service Description |  |
| GET | `/api/v1/sparql/examples` | Get Example Queries |  |
| GET | `/api/v1/sparql/prefixes` | Get Prefixes |  |
| GET | `/api/v1/sparql/query` | Sparql Query Get |  |
| POST | `/api/v1/sparql/query` | Sparql Query Post |  |

### admin-z3950

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/admin/z3950-sources` | List Sources | Yes |
| POST | `/api/v1/admin/z3950-sources` | Create Source | Yes |
| POST | `/api/v1/admin/z3950-sources/seed` | Seed Defaults | Yes |
| DELETE | `/api/v1/admin/z3950-sources/{source_id}` | Delete Source | Yes |
| PUT | `/api/v1/admin/z3950-sources/{source_id}` | Update Source | Yes |
| POST | `/api/v1/admin/z3950-sources/{source_id}/test` | Test Source | Yes |

### bibframe-catalog

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/bibframe-catalog/` | List Bibframe Works |  |
| GET | `/api/v1/bibframe-catalog/search` | Search Bibframe Catalog |  |
| GET | `/api/v1/bibframe-catalog/{work_id}` | Get Bibframe Work |  |
| GET | `/api/v1/bibframe-catalog/{work_id}/linked-data` | Get Bibframe Linked Data |  |

### catalog

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/catalog/` | List Catalog Root | Yes |
| POST | `/api/v1/catalog/` | Create Catalog Item | Yes |
| GET | `/api/v1/catalog/advanced-search` | Get Advanced Search Options |  |
| POST | `/api/v1/catalog/advanced-search` | Advanced Catalog Search |  |
| GET | `/api/v1/catalog/barcode/{barcode}` | Get Catalog Item By Barcode | Yes |
| POST | `/api/v1/catalog/batch-availability` | Get Batch Availability |  |
| GET | `/api/v1/catalog/books` | List Books |  |
| GET | `/api/v1/catalog/browse` | Browse Catalog | Yes |
| GET | `/api/v1/catalog/bulk-update` | Get Bulk Update Status | Yes |
| POST | `/api/v1/catalog/bulk-update` | Bulk Update Catalog Items | Yes |
| POST | `/api/v1/catalog/check-duplicates` | Check Catalog Duplicates | Yes |
| POST | `/api/v1/catalog/covers/populate` | Populate Covers Batch | Yes |
| GET | `/api/v1/catalog/covers/stats` | Get Cover Stats |  |
| GET | `/api/v1/catalog/export/marc` | Export Catalog Marc Batch | Yes |
| GET | `/api/v1/catalog/items` | List Catalog Items | Yes |
| GET | `/api/v1/catalog/items/{item_id}` | Get Catalog Item By Id | Yes |
| GET | `/api/v1/catalog/materials` | List Materials |  |
| GET | `/api/v1/catalog/search` | Search Catalog | Yes |
| POST | `/api/v1/catalog/search/advanced` | Simple Advanced Search |  |
| GET | `/api/v1/catalog/special/new-arrivals` | Get New Arrivals |  |
| GET | `/api/v1/catalog/suggest` | Suggest Catalog |  |
| DELETE | `/api/v1/catalog/{item_id}` | Delete Catalog Item | Yes |
| GET | `/api/v1/catalog/{item_id}` | Get Catalog Item | Yes |
| PATCH | `/api/v1/catalog/{item_id}` | Update Catalog Item | Yes |
| POST | `/api/v1/catalog/{item_id}/fetch-cover` | Fetch Cover For Item | Yes |
| GET | `/api/v1/catalog/{item_id}/images` | List Catalog Images |  |
| POST | `/api/v1/catalog/{item_id}/images` | Upload Catalog Image | Yes |
| PUT | `/api/v1/catalog/{item_id}/images/reorder` | Reorder Catalog Images | Yes |
| DELETE | `/api/v1/catalog/{item_id}/images/{image_id}` | Delete Catalog Image | Yes |
| PATCH | `/api/v1/catalog/{item_id}/images/{image_id}` | Update Catalog Image | Yes |
| GET | `/api/v1/catalog/{item_id}/marc` | Export Item Marc | Yes |

### cataloging

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/cataloging/subjects/autocomplete` | Autocomplete Subjects | Yes |
| GET | `/api/v1/cataloging/subjects/browse` | Browse Subjects | Yes |
| GET | `/api/v1/cataloging/subjects/validate` | Validate Subject | Yes |
| POST | `/api/v1/cataloging/z3950/import-to-bibframe` | Import Z3950 To Bibframe | Yes |
| GET | `/api/v1/cataloging/z3950/record/{control_number}` | Get Z3950 Record | Yes |
| POST | `/api/v1/cataloging/z3950/search` | Search Z3950 | Yes |
| GET | `/api/v1/cataloging/z3950/sources` | Get Z3950 Sources | Yes |

### comic-cataloging

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/comic-cataloging/issues` | List Comic Issues |  |
| POST | `/api/v1/comic-cataloging/issues` | Create Comic Issue | Yes |
| POST | `/api/v1/comic-cataloging/issues/quick-add` | Quick Add Comic Issue | Yes |
| GET | `/api/v1/comic-cataloging/issues/{issue_id}` | Get Comic Issue |  |
| PUT | `/api/v1/comic-cataloging/issues/{issue_id}` | Update Comic Issue | Yes |
| GET | `/api/v1/comic-cataloging/issues/{issue_id}/advisories` | List Content Advisories |  |
| POST | `/api/v1/comic-cataloging/issues/{issue_id}/advisories` | Create Content Advisory | Yes |
| GET | `/api/v1/comic-cataloging/issues/{issue_id}/creators` | List Issue Creators |  |
| POST | `/api/v1/comic-cataloging/issues/{issue_id}/creators` | Add Issue Creator | Yes |
| GET | `/api/v1/comic-cataloging/issues/{issue_id}/variants` | List Variant Covers |  |
| POST | `/api/v1/comic-cataloging/issues/{issue_id}/variants` | Create Variant Cover | Yes |
| GET | `/api/v1/comic-cataloging/reading-order-events` | List Reading Order Events |  |
| POST | `/api/v1/comic-cataloging/reading-order-events` | Create Reading Order Event | Yes |
| GET | `/api/v1/comic-cataloging/series` | List Comic Series |  |
| POST | `/api/v1/comic-cataloging/series` | Create Comic Series | Yes |
| GET | `/api/v1/comic-cataloging/series/{series_id}` | Get Comic Series |  |
| PUT | `/api/v1/comic-cataloging/series/{series_id}` | Update Comic Series | Yes |
| GET | `/api/v1/comic-cataloging/series/{series_id}/story-arcs` | List Story Arcs |  |
| POST | `/api/v1/comic-cataloging/story-arcs` | Create Story Arc | Yes |
| PUT | `/api/v1/comic-cataloging/story-arcs/{arc_id}` | Update Story Arc | Yes |

### content-flags

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/admin/content-flags/` | Get Flagged Content | Yes |
| GET | `/api/v1/admin/content-flags/statistics/by-review-type` | Get Statistics By Review Type | Yes |
| GET | `/api/v1/admin/content-flags/statistics/by-type` | Get Statistics By Type | Yes |
| GET | `/api/v1/admin/content-flags/statistics/summary` | Get Flag Statistics | Yes |
| GET | `/api/v1/admin/content-flags/{flag_id}` | Get Flag Details | Yes |
| POST | `/api/v1/admin/content-flags/{flag_id}/feedback` | Submit Flag Feedback | Yes |
| PATCH | `/api/v1/admin/content-flags/{flag_id}/resolve` | Resolve Flag | Yes |

### federated-search

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/federated-search/consortium/{consortium_id}/availability` | Check Consortium Availability | Yes |
| POST | `/api/v1/federated-search/consortium/{consortium_id}/cross-hold` | Request Cross System Hold | Yes |
| POST | `/api/v1/federated-search/search` | Federated Search | Yes |
| GET | `/api/v1/federated-search/sources` | Get Available Sources | Yes |
| GET | `/api/v1/federated-search/sources/{source_id}/health` | Check Source Health | Yes |

### manga-cataloging

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/manga-cataloging/batch-create-volumes` | Batch Create Manga Volumes | Yes |
| POST | `/api/v1/manga-cataloging/copy-and-increment` | Copy And Increment Volume | Yes |
| GET | `/api/v1/manga-cataloging/isbn/{isbn}/cover` | Fetch Cover From Isbn | Yes |
| GET | `/api/v1/manga-cataloging/isbn/{isbn}/lookup` | Isbn Lookup Autofill | Yes |
| POST | `/api/v1/manga-cataloging/quick-add-volume` | Quick Add Manga Volume | Yes |
| GET | `/api/v1/manga-cataloging/series/{series_title}/info` | Get Series Info | Yes |
| GET | `/api/v1/manga-cataloging/stats` | Get Manga Cataloging Stats | Yes |
| GET | `/api/v1/manga-cataloging/templates` | List Manga Templates | Yes |
| POST | `/api/v1/manga-cataloging/templates` | Create Manga Template | Yes |
| DELETE | `/api/v1/manga-cataloging/templates/{template_id}` | Delete Manga Template | Yes |
| GET | `/api/v1/manga-cataloging/templates/{template_id}` | Get Manga Template | Yes |
| PUT | `/api/v1/manga-cataloging/templates/{template_id}` | Update Manga Template | Yes |
| GET | `/api/v1/manga-cataloging/volumes` | List Manga Volumes | Yes |
| POST | `/api/v1/manga-cataloging/volumes` | Create Manga Volume | Yes |
| DELETE | `/api/v1/manga-cataloging/volumes/{volume_id}` | Delete Manga Volume | Yes |
| GET | `/api/v1/manga-cataloging/volumes/{volume_id}` | Get Manga Volume | Yes |
| PUT | `/api/v1/manga-cataloging/volumes/{volume_id}` | Update Manga Volume | Yes |

### marc-batch

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/marc-batch/export` | Create Export | Yes |
| GET | `/api/v1/marc-batch/export/{job_id}/download` | Download Export | Yes |
| POST | `/api/v1/marc-batch/import/upload` | Upload Marc File | Yes |
| POST | `/api/v1/marc-batch/import/{job_id}/execute` | Execute Import | Yes |
| GET | `/api/v1/marc-batch/jobs` | List Jobs | Yes |

### meta-tags

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/meta-tags` | Generate dynamic meta tags for social sharing |  |
| GET | `/api/v1/meta-tags/preview` | Get HTML meta tags preview |  |

### postgres-search

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/search/pg` | Postgres Search |  |
| GET | `/api/v1/search/pg/health` | Postgres Search Health |  |
| GET | `/api/v1/search/pg/suggestions` | Search Suggestions |  |

### publishers

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/publishers` | List Publishers |  |
| POST | `/api/v1/publishers` | Create Publisher | Yes |
| GET | `/api/v1/publishers/collection-development/{publisher_id}` | Get Collection Development Info |  |
| GET | `/api/v1/publishers/magazines` | List Magazines |  |
| POST | `/api/v1/publishers/magazines` | Create Magazine | Yes |
| POST | `/api/v1/publishers/metadata` | Create Manga Metadata | Yes |
| GET | `/api/v1/publishers/metadata/{work_id}` | Get Manga Metadata |  |
| GET | `/api/v1/publishers/new-releases/{publisher_id}` | Get Publisher New Releases |  |
| POST | `/api/v1/publishers/serializations` | Create Serialization | Yes |
| GET | `/api/v1/publishers/series` | List Publisher Series |  |
| POST | `/api/v1/publishers/series` | Create Publisher Series | Yes |
| GET | `/api/v1/publishers/works/{work_id}/serializations` | Get Work Serializations |  |
| GET | `/api/v1/publishers/{publisher_id}` | Get Publisher |  |
| PATCH | `/api/v1/publishers/{publisher_id}` | Update Publisher | Yes |

### search

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/search` | Site Search |  |
| GET | `/api/v1/search/unified` | Unified Search |  |
| GET | `/api/v1/search/unified/item/{source}/{source_id}` | Get Unified Item Details |  |
| GET | `/api/v1/search/unified/quick` | Quick Search |  |
| GET | `/api/v1/search/unified/sources` | Get Available Sources |  |

### semantic-search

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/search/author-embeddings/rebuild` | Rebuild Author Embeddings | Yes |
| GET | `/api/v1/search/autocomplete` | Autocomplete |  |
| GET | `/api/v1/search/cross-collection` | Cross Collection Search |  |
| POST | `/api/v1/search/embeddings/generate` | Generate Embeddings | Yes |
| GET | `/api/v1/search/embeddings/health` | Embedding Health |  |
| GET | `/api/v1/search/embeddings/progress/{entity_type}` | Embedding Progress | Yes |
| GET | `/api/v1/search/embeddings/stats` | Embedding Stats | Yes |
| GET | `/api/v1/search/hidden-gems` | Get Hidden Gems |  |
| POST | `/api/v1/search/hidden-gems/recalculate` | Recalculate Gem Scores | Yes |
| GET | `/api/v1/search/hybrid` | Hybrid Search |  |
| GET | `/api/v1/search/semantic` | Semantic Search |  |
| GET | `/api/v1/search/semantic/suggestions` | Semantic Suggestions |  |
| GET | `/api/v1/search/similar-authors` | Find Similar Authors |  |
| GET | `/api/v1/search/similar/{source}/{source_id}` | Find Similar Items |  |

### series

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/series/analytics` | Get Series Analytics | Yes |
| GET | `/api/v1/series/available-next-books` | Get Available Next Books | Yes |
| GET | `/api/v1/series/completion` | Get All Series Progress | Yes |
| GET | `/api/v1/series/completion/{series_title}` | Get Series Completion | Yes |
| PATCH | `/api/v1/series/completion/{series_title}` | Update Series Completion | Yes |
| GET | `/api/v1/series/notifications/rules` | Get My Notification Rules | Yes |
| POST | `/api/v1/series/notifications/rules` | Create Notification Rule | Yes |
| DELETE | `/api/v1/series/notifications/rules/{rule_id}` | Delete Notification Rule | Yes |
| PATCH | `/api/v1/series/notifications/rules/{rule_id}` | Update Notification Rule | Yes |
| GET | `/api/v1/series/popular` | Get Popular Series |  |
| GET | `/api/v1/series/popularity/{series_title}` | Get Series Popularity |  |
| GET | `/api/v1/series/reading-history` | Get Reading History | Yes |
| POST | `/api/v1/series/reading-history` | Log Book Read | Yes |
| GET | `/api/v1/series/reading-history/{series_title}` | Get Reading History For Series | Yes |
| POST | `/api/v1/series/reading-history/{work_id}/favorite` | Mark As Favorite | Yes |
| POST | `/api/v1/series/reading-order` | Add Book To Series | Yes |
| GET | `/api/v1/series/reading-order/{series_title}` | Get Series Reading Order |  |
| GET | `/api/v1/series/recommendations` | Get My Recommendations | Yes |
| POST | `/api/v1/series/recommendations/{rec_id}/click` | Track Recommendation Click | Yes |
| POST | `/api/v1/series/recommendations/{rec_id}/view` | Track Recommendation View | Yes |
| GET | `/api/v1/series/suggestions/next-books` | Get Next Book Suggestions | Yes |
| GET | `/api/v1/series/trending` | Get Trending Series |  |
| GET | `/api/v1/series/waitlist` | Get My Waitlist | Yes |
| POST | `/api/v1/series/waitlist` | Add To Waitlist | Yes |
| DELETE | `/api/v1/series/waitlist/{waitlist_id}` | Remove From Waitlist | Yes |
| GET | `/api/v1/series/{series_title}/info` | Get Series Info | Yes |

---

## Circulation

### book-drop

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/book-drop/check-in-results/{result_id}/damage-check-required` | Get Damage Check Requirement | Yes |
| POST | `/api/v1/book-drop/check-in-results/{result_id}/resolve-claims-returned` | Resolve Claims Returned | Yes |
| GET | `/api/v1/book-drop/exceptions` | List Exceptions | Yes |
| POST | `/api/v1/book-drop/exceptions/{exception_id}/resolve` | Resolve Exception | Yes |
| GET | `/api/v1/book-drop/locations` | List Book Drops | Yes |
| POST | `/api/v1/book-drop/locations` | Create Book Drop | Yes |
| DELETE | `/api/v1/book-drop/locations/{book_drop_id}` | Delete Book Drop | Yes |
| GET | `/api/v1/book-drop/locations/{book_drop_id}` | Get Book Drop | Yes |
| PATCH | `/api/v1/book-drop/locations/{book_drop_id}` | Update Book Drop | Yes |
| POST | `/api/v1/book-drop/process-book-drop` | Process Book Drop | Yes |
| GET | `/api/v1/book-drop/sessions` | List Sessions | Yes |
| POST | `/api/v1/book-drop/sessions` | Start Checkin Session | Yes |
| GET | `/api/v1/book-drop/sessions/active` | List Active Sessions | Yes |
| GET | `/api/v1/book-drop/sessions/{session_id}` | Get Session | Yes |
| POST | `/api/v1/book-drop/sessions/{session_id}/batch` | Checkin Batch | Yes |
| POST | `/api/v1/book-drop/sessions/{session_id}/checkin` | Checkin Single Item | Yes |
| GET | `/api/v1/book-drop/sessions/{session_id}/destination-summary` | Get Destination Summary | Yes |
| POST | `/api/v1/book-drop/sessions/{session_id}/end` | End Session | Yes |
| POST | `/api/v1/book-drop/sessions/{session_id}/fast-scan` | Fast Processing Scan | Yes |
| GET | `/api/v1/book-drop/sessions/{session_id}/results` | Get Session Results | Yes |
| GET | `/api/v1/book-drop/sessions/{session_id}/summary` | Get Session Summary | Yes |
| GET | `/api/v1/book-drop/sip2-devices` | List Sip2 Devices | Yes |
| POST | `/api/v1/book-drop/sip2-devices` | Create Sip2 Device | Yes |
| GET | `/api/v1/book-drop/sip2-devices/{device_id}` | Get Sip2 Device | Yes |
| PATCH | `/api/v1/book-drop/sip2-devices/{device_id}` | Update Sip2 Device | Yes |
| POST | `/api/v1/book-drop/sip2-devices/{device_id}/test` | Test Sip2 Device | Yes |
| GET | `/api/v1/book-drop/statistics` | Get Statistics | Yes |
| GET | `/api/v1/book-drop/statistics/summary` | Get Statistics Summary | Yes |

### circulation

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/circulation/checkin` | Checkin Item | Yes |
| POST | `/api/v1/circulation/checkout` | Checkout Item | Yes |
| GET | `/api/v1/circulation/checkouts` | Get User Checkouts | Yes |
| GET | `/api/v1/circulation/checkouts/active` | Get Active Checkouts | Yes |
| GET | `/api/v1/circulation/fines` | Get User Fines | Yes |
| GET | `/api/v1/circulation/fines/summary` | Get Fines Summary | Yes |
| GET | `/api/v1/circulation/history` | Get Checkout History | Yes |
| GET | `/api/v1/circulation/holds` | Get User Holds | Yes |
| POST | `/api/v1/circulation/holds` | Place Hold | Yes |
| GET | `/api/v1/circulation/holds/active` | Get Active Holds | Yes |
| GET | `/api/v1/circulation/holds/aging-report` | Get Hold Aging Report | Yes |
| POST | `/api/v1/circulation/holds/batch-assign-slots` | Batch Assign Shelf Slots | Yes |
| GET | `/api/v1/circulation/holds/expiring` | Get Expiring Holds | Yes |
| POST | `/api/v1/circulation/holds/process-expired` | Process Expired Holds Endpoint | Yes |
| GET | `/api/v1/circulation/holds/pull-list` | Get Holds Pull List | Yes |
| POST | `/api/v1/circulation/holds/qr-pickup` | Qr Code Pickup |  |
| GET | `/api/v1/circulation/holds/shelf-capacity-alert/{branch_id}` | Get Shelf Capacity Alert | Yes |
| GET | `/api/v1/circulation/holds/shelf-capacity/{branch_id}` | Get Hold Shelf Capacity | Yes |
| DELETE | `/api/v1/circulation/holds/{hold_id}` | Cancel Hold | Yes |
| POST | `/api/v1/circulation/holds/{hold_id}/assign-shelf-slot` | Assign Hold Shelf Slot | Yes |
| POST | `/api/v1/circulation/holds/{hold_id}/mark-not-picked-up` | Mark Hold Not Picked Up | Yes |
| GET | `/api/v1/circulation/holds/{hold_id}/no-show-stats` | Get Hold No Show Stats | Yes |
| POST | `/api/v1/circulation/holds/{hold_id}/patron-on-way` | Patron On Way | Yes |
| POST | `/api/v1/circulation/holds/{hold_id}/requeue` | Requeue Hold | Yes |
| GET | `/api/v1/circulation/holds/{hold_id}/slip` | Get Hold Shelf Slip | Yes |
| POST | `/api/v1/circulation/jobs/process-expired-holds` | Job Process Expired Holds | Yes |
| POST | `/api/v1/circulation/jobs/process-overdue-fines` | Job Process Overdue Fines | Yes |
| POST | `/api/v1/circulation/patron-on-way` | Signal Patron On Way | Yes |
| GET | `/api/v1/circulation/patron-on-way/status` | Get Patron On Way Status | Yes |
| POST | `/api/v1/circulation/patron-on-way/{hold_id}/cancel` | Cancel Patron On Way | Yes |
| POST | `/api/v1/circulation/renew/{checkout_id}` | Renew Item | Yes |
| POST | `/api/v1/circulation/resolve-problem` | Resolve Checkout Problem | Yes |
| POST | `/api/v1/circulation/return/{checkout_id}` | Return Item | Yes |

### delivery-requests

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/delivery-requests` | List Delivery Requests | Yes |
| POST | `/api/v1/delivery-requests` | Create Delivery Request | Yes |
| GET | `/api/v1/delivery-requests/me` | Get My Delivery Requests | Yes |
| GET | `/api/v1/delivery-requests/{request_id}` | Get Delivery Request | Yes |
| PATCH | `/api/v1/delivery-requests/{request_id}/approve` | Approve Delivery Request | Yes |
| PATCH | `/api/v1/delivery-requests/{request_id}/cancel` | Cancel Delivery Request | Yes |
| PATCH | `/api/v1/delivery-requests/{request_id}/decline` | Decline Delivery Request | Yes |
| PATCH | `/api/v1/delivery-requests/{request_id}/mark-delivered` | Mark Delivered | Yes |
| PATCH | `/api/v1/delivery-requests/{request_id}/mark-in-delivery` | Mark In Delivery | Yes |

### found-items

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/found-items` | List Found Items | Yes |
| POST | `/api/v1/found-items` | Log Found Item | Yes |
| GET | `/api/v1/found-items/checkin/retention` | Get Retention Checkin Items | Yes |
| POST | `/api/v1/found-items/claims/{claim_id}/mark-pickup` | Mark Pickup | Yes |
| POST | `/api/v1/found-items/claims/{claim_id}/review` | Review Claim | Yes |
| POST | `/api/v1/found-items/claims/{claim_id}/verify-identity` | Verify Identity | Yes |
| PUT | `/api/v1/found-items/matches/{match_id}` | Confirm Match | Yes |
| POST | `/api/v1/found-items/search` | Search Found Items | Yes |
| GET | `/api/v1/found-items/storage-locations` | List Storage Locations | Yes |
| POST | `/api/v1/found-items/storage-locations` | Create Storage Location | Yes |
| PUT | `/api/v1/found-items/storage-locations/{location_id}` | Update Storage Location | Yes |
| GET | `/api/v1/found-items/{found_item_id}` | Get Found Item | Yes |
| PUT | `/api/v1/found-items/{found_item_id}` | Update Found Item | Yes |
| POST | `/api/v1/found-items/{found_item_id}/auto-match` | Auto Match Item | Yes |
| POST | `/api/v1/found-items/{found_item_id}/claim` | File Claim | Yes |
| POST | `/api/v1/found-items/{found_item_id}/dispose` | Dispose Found Item | Yes |
| POST | `/api/v1/found-items/{found_item_id}/move-storage` | Move To Storage | Yes |
| POST | `/api/v1/found-items/{found_item_id}/photos` | Upload Photo | Yes |

### interlibrary-loan

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/ill/requests` | Create Ill Request | Yes |
| GET | `/api/v1/ill/requests/my` | Get My Ill Requests | Yes |
| POST | `/api/v1/ill/requests/{request_id}/cancel` | Cancel Ill Request | Yes |
| GET | `/api/v1/ill/requests/{request_id}/tracking` | Get Request Tracking | Yes |
| GET | `/api/v1/ill/search-partners` | Search Partner Catalogs | Yes |
| GET | `/api/v1/ill/staff/due-reminders` | Get Due Date Reminders | Yes |
| GET | `/api/v1/ill/staff/partners` | List Partner Libraries | Yes |
| POST | `/api/v1/ill/staff/partners` | Create Partner Library | Yes |
| GET | `/api/v1/ill/staff/partners/{partner_id}` | Get Partner Library | Yes |
| PATCH | `/api/v1/ill/staff/partners/{partner_id}` | Update Partner Library | Yes |
| GET | `/api/v1/ill/staff/reports/costs` | Get Cost Summary Report | Yes |
| GET | `/api/v1/ill/staff/reports/fill-rate` | Get Fill Rate Report | Yes |
| GET | `/api/v1/ill/staff/reports/reciprocal-dashboard` | Get Reciprocal Lending Dashboard | Yes |
| GET | `/api/v1/ill/staff/requests` | Staff List Ill Requests | Yes |
| POST | `/api/v1/ill/staff/requests` | Staff Create Ill Request | Yes |
| GET | `/api/v1/ill/staff/requests/{request_id}` | Staff Get Ill Request | Yes |
| PATCH | `/api/v1/ill/staff/requests/{request_id}` | Staff Update Ill Request | Yes |
| POST | `/api/v1/ill/staff/requests/{request_id}/auto-search` | Staff Auto Search And Submit | Yes |
| GET | `/api/v1/ill/staff/requests/{request_id}/costs` | Get Cost Records | Yes |
| POST | `/api/v1/ill/staff/requests/{request_id}/costs` | Add Cost Record | Yes |
| POST | `/api/v1/ill/staff/requests/{request_id}/renew` | Staff Renew Ill Request | Yes |
| GET | `/api/v1/ill/staff/requests/{request_id}/shipping-label` | Get Return Shipping Label | Yes |
| POST | `/api/v1/ill/staff/requests/{request_id}/tracking` | Staff Add Tracking Update | Yes |

### patron-claims-returned

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/patron/claims-returned/` | List My Claims | Yes |
| GET | `/api/v1/patron/claims-returned/eligible-checkouts` | Get Eligible Checkouts | Yes |
| POST | `/api/v1/patron/claims-returned/file` | File Claim | Yes |
| GET | `/api/v1/patron/claims-returned/policy` | Get Claims Policy | Yes |
| GET | `/api/v1/patron/claims-returned/{claim_id}` | Get Claim Details | Yes |

### rfid

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/rfid/batch-checkin` | Get Batch Checkin Info | Yes |
| POST | `/api/v1/rfid/batch-checkin` | Batch Checkin | Yes |
| GET | `/api/v1/rfid/batch-checkout` | Get Batch Checkout Info | Yes |
| POST | `/api/v1/rfid/batch-checkout` | Batch Checkout | Yes |
| GET | `/api/v1/rfid/dashboard` | Get Dashboard | Yes |
| POST | `/api/v1/rfid/inventory/scan/{session_id}` | Process Inventory Scan | Yes |
| POST | `/api/v1/rfid/inventory/start` | Start Inventory Session | Yes |
| POST | `/api/v1/rfid/missing-items` | Find Missing Items | Yes |
| GET | `/api/v1/rfid/readers` | List Readers | Yes |
| POST | `/api/v1/rfid/readers` | Create Reader | Yes |
| DELETE | `/api/v1/rfid/readers/{reader_id}` | Delete Reader | Yes |
| GET | `/api/v1/rfid/readers/{reader_id}` | Get Reader | Yes |
| PATCH | `/api/v1/rfid/readers/{reader_id}` | Update Reader | Yes |
| POST | `/api/v1/rfid/readers/{reader_id}/heartbeat` | Reader Heartbeat | Yes |
| GET | `/api/v1/rfid/security/alerts` | List Security Alerts | Yes |
| POST | `/api/v1/rfid/security/alerts` | Create Security Alert | Yes |
| POST | `/api/v1/rfid/security/alerts/{alert_id}/resolve` | Resolve Security Alert | Yes |
| POST | `/api/v1/rfid/sessions` | Create Session | Yes |
| GET | `/api/v1/rfid/sessions/{session_id}` | Get Session | Yes |
| POST | `/api/v1/rfid/sessions/{session_id}/end` | End Session | Yes |
| POST | `/api/v1/rfid/sessions/{session_id}/scan` | Record Scan | Yes |
| GET | `/api/v1/rfid/sessions/{session_id}/scans` | Get Session Scans | Yes |
| POST | `/api/v1/rfid/shelf-read/start` | Start Shelf Read | Yes |
| GET | `/api/v1/rfid/shelf-read/{session_id}/results` | Get Shelf Read Results | Yes |
| GET | `/api/v1/rfid/tags` | List Tags | Yes |
| GET | `/api/v1/rfid/tags/lookup/{barcode}` | Lookup Tag By Barcode | Yes |
| POST | `/api/v1/rfid/tags/program` | Program Tag | Yes |
| GET | `/api/v1/rfid/tags/{tag_id}` | Get Tag | Yes |
| PATCH | `/api/v1/rfid/tags/{tag_id}` | Update Tag | Yes |
| POST | `/api/v1/rfid/tags/{tag_id}/security` | Set Tag Security | Yes |
| DELETE | `/api/v1/rfid/ws/session/{session_id}` | Terminate Websocket Session | Yes |
| GET | `/api/v1/rfid/ws/session/{session_id}` | Get Websocket Session Info | Yes |
| GET | `/api/v1/rfid/ws/stats` | Websocket Stats | Yes |

### rfid-simulator

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/rfid/simulator/auto-scan/start` | Get Auto Scan Start Info | Yes |
| POST | `/api/v1/rfid/simulator/auto-scan/start` | Start Auto Scan | Yes |
| GET | `/api/v1/rfid/simulator/auto-scan/status` | Get Auto Scan Status | Yes |
| GET | `/api/v1/rfid/simulator/auto-scan/stop-all` | Get Stop All Info | Yes |
| POST | `/api/v1/rfid/simulator/auto-scan/stop-all` | Stop All Auto Scans | Yes |
| GET | `/api/v1/rfid/simulator/auto-scan/stop/{session_id}` | Get Stop Scan Info | Yes |
| POST | `/api/v1/rfid/simulator/auto-scan/stop/{session_id}` | Stop Auto Scan | Yes |
| GET | `/api/v1/rfid/simulator/batch-scan` | Get Batch Scan Info | Yes |
| POST | `/api/v1/rfid/simulator/batch-scan` | Simulate Batch Read | Yes |
| POST | `/api/v1/rfid/simulator/reader-status` | Simulate Reader Status | Yes |
| POST | `/api/v1/rfid/simulator/readers` | Create Simulated Reader | Yes |
| POST | `/api/v1/rfid/simulator/scan` | Simulate Tag Read | Yes |
| POST | `/api/v1/rfid/simulator/security-alert` | Simulate Security Alert | Yes |
| POST | `/api/v1/rfid/simulator/test-tags` | Create Test Tags | Yes |

### sip2

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/sip2/stats/terminals` | Get Terminal Stats | Yes |
| GET | `/api/v1/sip2/stats/transactions` | Get Transaction Stats | Yes |
| GET | `/api/v1/sip2/terminals` | List Terminals | Yes |
| POST | `/api/v1/sip2/terminals` | Create Terminal | Yes |
| DELETE | `/api/v1/sip2/terminals/{terminal_id}` | Delete Terminal | Yes |
| GET | `/api/v1/sip2/terminals/{terminal_id}` | Get Terminal | Yes |
| PATCH | `/api/v1/sip2/terminals/{terminal_id}` | Update Terminal | Yes |
| GET | `/api/v1/sip2/transactions` | List Transactions | Yes |
| GET | `/api/v1/sip2/transactions/{transaction_id}` | Get Transaction | Yes |

---

## Patron Services

### Notifications

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/notifications/digest-config` | Get Digest Config | Yes |
| PUT | `/api/v1/notifications/digest-config` | Update Digest Config | Yes |
| GET | `/api/v1/notifications/quiet-hours` | Get Quiet Hours | Yes |
| PUT | `/api/v1/notifications/quiet-hours` | Update Quiet Hours | Yes |

### cohorts

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/cohorts` | List Cohorts | Yes |
| POST | `/api/v1/cohorts` | Create Cohort | Yes |
| DELETE | `/api/v1/cohorts/{cohort_id}` | Delete Cohort | Yes |
| GET | `/api/v1/cohorts/{cohort_id}` | Get Cohort | Yes |
| PUT | `/api/v1/cohorts/{cohort_id}` | Update Cohort | Yes |
| POST | `/api/v1/cohorts/{cohort_id}/members` | Add Member | Yes |
| DELETE | `/api/v1/cohorts/{cohort_id}/members/{user_id}` | Remove Member | Yes |
| POST | `/api/v1/cohorts/{cohort_id}/trainings` | Add Training | Yes |
| DELETE | `/api/v1/cohorts/{cohort_id}/trainings/{training_id}` | Remove Training | Yes |

### favorites

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/favorites` | Get My Favorites | Yes |
| POST | `/api/v1/favorites` | Add Favorite | Yes |
| DELETE | `/api/v1/favorites/{catalog_item_id}` | Remove Favorite | Yes |
| GET | `/api/v1/lists` | Get My Lists | Yes |
| POST | `/api/v1/lists` | Create List | Yes |
| DELETE | `/api/v1/lists/{list_id}` | Delete List | Yes |
| GET | `/api/v1/lists/{list_id}` | Get List | Yes |
| PATCH | `/api/v1/lists/{list_id}` | Update List | Yes |
| POST | `/api/v1/lists/{list_id}/items` | Add To List | Yes |
| DELETE | `/api/v1/lists/{list_id}/items/{catalog_item_id}` | Remove From List | Yes |
| POST | `/api/v1/lists/{list_id}/share/generate-token` | Generate Share Token Endpoint | Yes |
| GET | `/api/v1/reading-lists/share/{token}` | Get Shared Reading List |  |

### households

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/households/link-request` | Create Link Request | Yes |
| GET | `/api/v1/households/me` | Get Household Overview | Yes |
| GET | `/api/v1/households/pending-requests` | Get Pending Requests | Yes |
| DELETE | `/api/v1/households/{link_id}` | Delete Household Link | Yes |
| PATCH | `/api/v1/households/{link_id}/approve-link` | Approve Link | Yes |

### notifications

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/notifications/live` | Get Live Notifications | Yes |
| POST | `/api/v1/notifications/live/read-all` | Mark All Notifications As Read | Yes |
| GET | `/api/v1/notifications/live/unread-count` | Get Unread Notification Count | Yes |
| DELETE | `/api/v1/notifications/live/{notification_id}` | Dismiss Notification | Yes |
| POST | `/api/v1/notifications/live/{notification_id}/read` | Mark Notification As Read | Yes |
| GET | `/api/v1/notifications/preferences` | Get Notification Preferences | Yes |
| PUT | `/api/v1/notifications/preferences` | Update Notification Preferences | Yes |
| GET | `/api/v1/notifications/templates` | Get Notification Templates | Yes |

### onboarding

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/onboarding` | List Onboardings | Yes |
| POST | `/api/v1/onboarding` | Create Onboarding | Yes |
| GET | `/api/v1/onboarding/config/checklist-categories` | Get Checklist Categories | Yes |
| GET | `/api/v1/onboarding/config/feedback-types` | Get Feedback Types | Yes |
| GET | `/api/v1/onboarding/config/follow-up-periods` | Get Follow Up Periods | Yes |
| GET | `/api/v1/onboarding/config/periods` | Get Checkin Periods | Yes |
| GET | `/api/v1/onboarding/me` | Get My Onboarding | Yes |
| GET | `/api/v1/onboarding/policies` | List Policies | Yes |
| POST | `/api/v1/onboarding/policies` | Create Policy | Yes |
| GET | `/api/v1/onboarding/progress/summary` | Get Progress Summary | Yes |
| GET | `/api/v1/onboarding/systems` | List Systems | Yes |
| POST | `/api/v1/onboarding/systems` | Create System Access | Yes |
| POST | `/api/v1/onboarding/training-modules` | Create Training Module | Yes |
| GET | `/api/v1/onboarding/{onboarding_id}` | Get Onboarding | Yes |
| PATCH | `/api/v1/onboarding/{onboarding_id}` | Update Onboarding | Yes |
| POST | `/api/v1/onboarding/{onboarding_id}/acknowledge-policy` | Acknowledge Policy | Yes |
| POST | `/api/v1/onboarding/{onboarding_id}/check-in-meetings` | Schedule Check In Meeting | Yes |
| PATCH | `/api/v1/onboarding/{onboarding_id}/check-in-meetings/{meeting_id}` | Complete Check In Meeting | Yes |
| POST | `/api/v1/onboarding/{onboarding_id}/feedback` | Create Feedback | Yes |
| GET | `/api/v1/onboarding/{onboarding_id}/introduction-announcements` | List Introduction Announcements | Yes |
| POST | `/api/v1/onboarding/{onboarding_id}/introduction-announcements` | Create Introduction Announcement | Yes |
| PATCH | `/api/v1/onboarding/{onboarding_id}/introduction-announcements/{announcement_id}` | Update Introduction Announcement | Yes |
| POST | `/api/v1/onboarding/{onboarding_id}/orientation` | Create Orientation Item | Yes |
| PATCH | `/api/v1/onboarding/{onboarding_id}/orientation/{item_id}` | Update Orientation Item | Yes |
| POST | `/api/v1/onboarding/{onboarding_id}/pre-arrival-checklist` | Create Checklist Item | Yes |
| PATCH | `/api/v1/onboarding/{onboarding_id}/pre-arrival-checklist/{item_id}` | Update Checklist Item | Yes |
| POST | `/api/v1/onboarding/{onboarding_id}/request-access` | Request System Access | Yes |
| PATCH | `/api/v1/onboarding/{onboarding_id}/system-access/{provisioning_id}` | Update System Access | Yes |
| POST | `/api/v1/onboarding/{onboarding_id}/training-assignments` | Assign Training Module | Yes |
| PATCH | `/api/v1/onboarding/{onboarding_id}/training-assignments/{assignment_id}` | Update Training Assignment | Yes |

### parent-onboarding

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/parent-onboarding/care-assignments` | List Care Assignments | Yes |
| POST | `/api/v1/parent-onboarding/care-assignments` | Create Care Assignment | Yes |
| GET | `/api/v1/parent-onboarding/care-assignments/{assignment_id}` | Get Care Assignment | Yes |
| PATCH | `/api/v1/parent-onboarding/care-assignments/{assignment_id}` | Update Care Assignment | Yes |
| GET | `/api/v1/parent-onboarding/care-assignments/{assignment_id}/check-ins` | List Check Ins | Yes |
| POST | `/api/v1/parent-onboarding/care-assignments/{assignment_id}/check-ins` | Create Check In | Yes |
| PATCH | `/api/v1/parent-onboarding/childcare/registrations/{registration_id}` | Update Childcare Registration | Yes |
| GET | `/api/v1/parent-onboarding/childcare/sessions` | List Childcare Sessions | Yes |
| POST | `/api/v1/parent-onboarding/childcare/sessions` | Create Childcare Session | Yes |
| POST | `/api/v1/parent-onboarding/childcare/sessions/{session_id}/register` | Register For Childcare | Yes |
| GET | `/api/v1/parent-onboarding/connection-groups` | List Connection Groups |  |
| POST | `/api/v1/parent-onboarding/connection-groups` | Create Connection Group | Yes |
| GET | `/api/v1/parent-onboarding/connection-groups/{group_id}` | Get Connection Group |  |
| PATCH | `/api/v1/parent-onboarding/connection-groups/{group_id}` | Update Connection Group | Yes |
| POST | `/api/v1/parent-onboarding/connection-groups/{group_id}/join` | Join Connection Group | Yes |
| DELETE | `/api/v1/parent-onboarding/connection-groups/{group_id}/members/{user_id}` | Leave Connection Group | Yes |
| GET | `/api/v1/parent-onboarding/dashboard` | Get Dashboard | Yes |
| GET | `/api/v1/parent-onboarding/home-visits` | List Home Visits | Yes |
| POST | `/api/v1/parent-onboarding/home-visits` | Create Home Visit | Yes |
| GET | `/api/v1/parent-onboarding/home-visits/{visit_id}` | Get Home Visit | Yes |
| PATCH | `/api/v1/parent-onboarding/home-visits/{visit_id}` | Update Home Visit | Yes |
| POST | `/api/v1/parent-onboarding/home-visits/{visit_id}/complete` | Complete Home Visit | Yes |
| DELETE | `/api/v1/parent-onboarding/resource-guide/items/{item_id}` | Delete Resource Guide Item | Yes |
| PATCH | `/api/v1/parent-onboarding/resource-guide/items/{item_id}` | Update Resource Guide Item | Yes |
| GET | `/api/v1/parent-onboarding/resource-guide/sections` | List Resource Guide Sections |  |
| POST | `/api/v1/parent-onboarding/resource-guide/sections` | Create Resource Guide Section | Yes |
| PATCH | `/api/v1/parent-onboarding/resource-guide/sections/{section_id}` | Update Resource Guide Section | Yes |
| POST | `/api/v1/parent-onboarding/resource-guide/sections/{section_id}/items` | Create Resource Guide Item | Yes |
| GET | `/api/v1/parent-onboarding/service-enrollments` | List Service Enrollments | Yes |
| POST | `/api/v1/parent-onboarding/service-enrollments` | Create Service Enrollment | Yes |
| PATCH | `/api/v1/parent-onboarding/service-enrollments/{enrollment_id}` | Update Service Enrollment | Yes |
| GET | `/api/v1/parent-onboarding/sessions` | List Sessions | Yes |
| POST | `/api/v1/parent-onboarding/sessions` | Create Session | Yes |
| GET | `/api/v1/parent-onboarding/sessions/{session_id}` | Get Session | Yes |
| PATCH | `/api/v1/parent-onboarding/sessions/{session_id}` | Update Session | Yes |
| POST | `/api/v1/parent-onboarding/sessions/{session_id}/complete` | Complete Session | Yes |

### patron-account

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/patron/account` | Get Account Balance | Yes |
| POST | `/api/v1/patron/account/deposit` | Deposit Funds | Yes |
| GET | `/api/v1/patron/account/transactions` | Get Transactions | Yes |

### patron-communication

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/staff/patrons/{patron_id}/messages` | Get Patron Messages | Yes |
| POST | `/api/v1/staff/patrons/{patron_id}/messages` | Send Patron Message | Yes |
| GET | `/api/v1/staff/patrons/{patron_id}/notes` | Get Patron Notes | Yes |
| POST | `/api/v1/staff/patrons/{patron_id}/notes` | Create Patron Note | Yes |
| DELETE | `/api/v1/staff/patrons/{patron_id}/notes/{note_id}` | Delete Patron Note | Yes |
| PUT | `/api/v1/staff/patrons/{patron_id}/notes/{note_id}` | Update Patron Note | Yes |
| GET | `/api/v1/staff/patrons/{patron_id}/notes/{note_id}/audit` | Get Note Audit Trail | Yes |
| GET | `/api/v1/staff/patrons/{patron_id}/preferences` | Get Patron Preferences | Yes |
| PUT | `/api/v1/staff/patrons/{patron_id}/preferences` | Update Patron Preferences | Yes |

### patron-engagement

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/patron-engagement/celebrate-100th-checkout/{user_id}` | Celebrate 100Th Checkout | Yes |
| POST | `/api/v1/patron-engagement/celebrate-card-anniversary/{user_id}` | Celebrate Card Anniversary | Yes |
| POST | `/api/v1/patron-engagement/send-event-thank-you/{user_id}` | Send Event Thank You | Yes |

### patron-onboarding

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| PATCH | `/api/v1/patrons/me/home-branch` | Update Home Branch |  |
| GET | `/api/v1/patrons/me/onboarding-status` | Get Onboarding Status |  |
| POST | `/api/v1/patrons/me/onboarding/analytics` | Log Analytics Event |  |
| POST | `/api/v1/patrons/me/onboarding/reset` | Reset Onboarding |  |
| POST | `/api/v1/patrons/me/onboarding/skip` | Skip Onboarding |  |
| POST | `/api/v1/patrons/me/onboarding/step` | Complete Step |  |
| PATCH | `/api/v1/patrons/me/preferences` | Update Preferences |  |

### patron-preferences

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/patron/preferences` | Get My Preferences | Yes |
| PUT | `/api/v1/patron/preferences` | Update My Preferences | Yes |
| GET | `/api/v1/patron/preferences/{patron_id}` | Get Patron Preferences Staff | Yes |

### patron-profile

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/patron/profile` | Get My Profile | Yes |
| PUT | `/api/v1/patron/profile` | Update My Profile | Yes |
| POST | `/api/v1/patron/profile/change-email` | Request Email Change | Yes |
| GET | `/api/v1/patron/profile/fines` | Get My Fines | Yes |
| GET | `/api/v1/patron/profile/fines/{fine_id}/payments` | Get My Fine Payments | Yes |

### patron-requests

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/patron-requests/` | Submit Patron Request |  |
| POST | `/api/v1/patron-requests/libraries/add` | Add Library |  |
| GET | `/api/v1/patron-requests/libraries/search` | Search Libraries |  |
| GET | `/api/v1/patron-requests/stats/{library_directory_id}` | Get Request Stats |  |

### patron-segmentation

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/staff/patron-groups` | List Groups | Yes |
| POST | `/api/v1/staff/patron-groups` | Create Group | Yes |
| DELETE | `/api/v1/staff/patron-groups/{group_id}` | Delete Group | Yes |
| GET | `/api/v1/staff/patron-groups/{group_id}` | Get Group Detail | Yes |
| PUT | `/api/v1/staff/patron-groups/{group_id}` | Update Group | Yes |
| GET | `/api/v1/staff/patron-groups/{group_id}/export` | Export Group Members | Yes |
| GET | `/api/v1/staff/patron-groups/{group_id}/members` | Add Group Member | Yes |
| POST | `/api/v1/staff/patron-groups/{group_id}/members` | Add Group Member | Yes |
| GET | `/api/v1/staff/patron-groups/{group_id}/members/bulk` | Bulk Add Group Members | Yes |
| POST | `/api/v1/staff/patron-groups/{group_id}/members/bulk` | Bulk Add Group Members | Yes |
| DELETE | `/api/v1/staff/patron-groups/{group_id}/members/{patron_id}` | Remove Group Member | Yes |
| GET | `/api/v1/staff/patron-groups/{group_id}/members/{patron_id}` | Remove Group Member | Yes |
| GET | `/api/v1/staff/patron-groups/{group_id}/message` | Send Group Message | Yes |
| POST | `/api/v1/staff/patron-groups/{group_id}/message` | Send Group Message | Yes |
| GET | `/api/v1/staff/patron-groups/{group_id}/stats` | Get Group Stats | Yes |
| GET | `/api/v1/staff/patrons/by-group/{group_id}` | Get Patrons By Group | Yes |
| GET | `/api/v1/staff/patrons/by-tag/{tag_id}` | Get Patrons By Tag | Yes |
| GET | `/api/v1/staff/patrons/{patron_id}/tags` | Get Patron Tags | Yes |
| POST | `/api/v1/staff/patrons/{patron_id}/tags` | Assign Tag To Patron | Yes |
| DELETE | `/api/v1/staff/patrons/{patron_id}/tags/{tag_id}` | Remove Tag From Patron | Yes |
| GET | `/api/v1/staff/patrons/{patron_id}/tags/{tag_id}` | Remove Tag From Patron | Yes |
| GET | `/api/v1/staff/tags` | List Tags | Yes |
| POST | `/api/v1/staff/tags` | Create Tag | Yes |
| GET | `/api/v1/staff/tags/bulk-assign` | Bulk Assign Tag | Yes |
| POST | `/api/v1/staff/tags/bulk-assign` | Bulk Assign Tag | Yes |
| POST | `/api/v1/staff/tags/seed` | Seed System Tags | Yes |
| DELETE | `/api/v1/staff/tags/{tag_id}` | Delete Tag | Yes |
| PUT | `/api/v1/staff/tags/{tag_id}` | Update Tag | Yes |

### patron-tags

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/patron-tags` | Get All Tags | Yes |
| PUT | `/api/v1/patron-tags/rename` | Rename Tag | Yes |
| DELETE | `/api/v1/patron-tags/{tag_name}` | Delete Tag | Yes |

### shelf-preferences

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/shelf-preferences` | Get Shelf Preferences | Yes |
| PUT | `/api/v1/shelf-preferences` | Update Shelf Preferences | Yes |

### sms

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/sms/admin/dnd/global` | Get Global Dnd | Yes |
| PUT | `/api/v1/sms/admin/dnd/global` | Set Global Dnd | Yes |
| DELETE | `/api/v1/sms/dnd` | Disable Dnd Hours | Yes |
| GET | `/api/v1/sms/dnd` | Get Dnd | Yes |
| PUT | `/api/v1/sms/dnd` | Update Dnd Hours | Yes |
| DELETE | `/api/v1/sms/phone` | Remove Verified Phone | Yes |
| GET | `/api/v1/sms/preferences` | Get Sms Preferences | Yes |
| PUT | `/api/v1/sms/preferences` | Update Sms Preferences | Yes |
| POST | `/api/v1/sms/staff/bulk` | Staff Bulk Sms | Yes |
| GET | `/api/v1/sms/staff/patron/{patron_id}/history` | Get Patron Sms History | Yes |
| GET | `/api/v1/sms/staff/queue` | Get Sms Queue | Yes |
| POST | `/api/v1/sms/staff/send` | Staff Send Sms | Yes |
| GET | `/api/v1/sms/staff/stats` | Get Sms Stats | Yes |
| POST | `/api/v1/sms/verify/confirm` | Confirm Phone Verification | Yes |
| POST | `/api/v1/sms/verify/initiate` | Initiate Phone Verification | Yes |
| POST | `/api/v1/sms/verify/resend` | Resend Verification Code | Yes |
| POST | `/api/v1/sms/webhook/incoming` | Twilio Incoming Message |  |
| POST | `/api/v1/sms/webhook/status` | Twilio Status Callback |  |

### websocket

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/ws/patron/health` | WebSocket connection health stats |  |

---

## Fines & Payments

### cash-drawers

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/cash-drawers` | List Drawers | Yes |
| POST | `/api/v1/cash-drawers` | Create Drawer | Yes |
| POST | `/api/v1/cash-drawers/sessions/{session_id}/approve` | Approve Session | Yes |
| GET | `/api/v1/cash-drawers/sessions/{session_id}/deposit-slip` | Get Deposit Slip | Yes |
| GET | `/api/v1/cash-drawers/sessions/{session_id}/reconciliation-report` | Get Reconciliation Report | Yes |
| GET | `/api/v1/cash-drawers/sessions/{session_id}/transactions` | List Transactions | Yes |
| POST | `/api/v1/cash-drawers/sessions/{session_id}/transactions` | Create Transaction | Yes |
| DELETE | `/api/v1/cash-drawers/sessions/{session_id}/transactions/{txn_id}` | Void Transaction | Yes |
| DELETE | `/api/v1/cash-drawers/{drawer_id}` | Delete Drawer | Yes |
| PATCH | `/api/v1/cash-drawers/{drawer_id}` | Update Drawer | Yes |
| POST | `/api/v1/cash-drawers/{drawer_id}/close` | Close Session | Yes |
| GET | `/api/v1/cash-drawers/{drawer_id}/current-session` | Get Current Session | Yes |
| GET | `/api/v1/cash-drawers/{drawer_id}/history` | Get Session History | Yes |
| POST | `/api/v1/cash-drawers/{drawer_id}/open` | Open Session | Yes |

### donations

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/donations` | List Donations | Yes |
| POST | `/api/v1/donations` | Create Donation | Yes |
| GET | `/api/v1/donations/stats` | Donation Stats | Yes |
| GET | `/api/v1/donations/{donation_id}` | Get Donation | Yes |
| PATCH | `/api/v1/donations/{donation_id}` | Update Donation | Yes |
| POST | `/api/v1/donations/{donation_id}/process` | Process Donation | Yes |
| POST | `/api/v1/donations/{donation_id}/review` | Review Donation | Yes |

### staff-fines

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/staff/fines` | List Fines | Yes |
| POST | `/api/v1/staff/fines` | Create Fine | Yes |
| GET | `/api/v1/staff/fines/patron/{patron_id}/detail` | Get Patron Fines Detail | Yes |
| POST | `/api/v1/staff/fines/{fine_id}/partial-payment` | Make Partial Payment | Yes |
| POST | `/api/v1/staff/fines/{fine_id}/pay` | Record Payment | Yes |
| GET | `/api/v1/staff/fines/{fine_id}/receipt` | Get Receipt | Yes |
| POST | `/api/v1/staff/fines/{fine_id}/waive` | Waive Fine | Yes |
| GET | `/api/v1/staff/patrons/{patron_id}/fines/analytics` | Get Patron Fine Analytics | Yes |
| GET | `/api/v1/staff/patrons/{patron_id}/fines/history` | Get Patron Fine History | Yes |
| GET | `/api/v1/staff/patrons/{patron_id}/payment-plan` | Get Payment Plan | Yes |
| POST | `/api/v1/staff/patrons/{patron_id}/payment-plan` | Create Payment Plan | Yes |
| PUT | `/api/v1/staff/patrons/{patron_id}/payment-plan` | Update Payment Plan | Yes |
| POST | `/api/v1/staff/patrons/{patron_id}/payment-plan/payment` | Record Payment Plan Payment | Yes |
| GET | `/api/v1/staff/patrons/{patron_id}/payments` | Get Patron Payments | Yes |
| GET | `/api/v1/staff/payments/pending-checks` | List Pending Checks | Yes |
| POST | `/api/v1/staff/payments/{payment_id}/check-bounced` | Mark Check Bounced | Yes |
| POST | `/api/v1/staff/payments/{payment_id}/check-cleared` | Mark Check Cleared | Yes |

---

## Lost & Damaged Items

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/staff/lost-damaged/bulk/mark-lost` | Get Bulk Mark Lost Info | Yes |
| POST | `/api/v1/staff/lost-damaged/bulk/mark-lost` | Bulk Mark Items Lost | Yes |
| GET | `/api/v1/staff/lost-damaged/bulk/mending-assign` | Get Bulk Mending Assign Info | Yes |
| POST | `/api/v1/staff/lost-damaged/bulk/mending-assign` | Bulk Assign Mending | Yes |
| GET | `/api/v1/staff/lost-damaged/bulk/mending-priority` | Get Bulk Mending Priority Info | Yes |
| POST | `/api/v1/staff/lost-damaged/bulk/mending-priority` | Bulk Update Mending Priority | Yes |
| GET | `/api/v1/staff/lost-damaged/bulk/write-off` | Get Bulk Write Off Info | Yes |
| POST | `/api/v1/staff/lost-damaged/bulk/write-off` | Bulk Write Off Lost Items | Yes |
| GET | `/api/v1/staff/lost-damaged/claims-returned` | List Claims | Yes |
| GET | `/api/v1/staff/lost-damaged/claims-returned/file` | Get Claims Returned File Info | Yes |
| POST | `/api/v1/staff/lost-damaged/claims-returned/file` | File Claims Returned Claim | Yes |
| GET | `/api/v1/staff/lost-damaged/claims-returned/overdue` | Get Overdue Disputes | Yes |
| GET | `/api/v1/staff/lost-damaged/claims-returned/patron/{patron_id}/history` | Get Patron Claims History | Yes |
| GET | `/api/v1/staff/lost-damaged/claims-returned/resolve` | Get Claims Returned Resolve Info | Yes |
| GET | `/api/v1/staff/lost-damaged/claims-returned/start-review` | Get Claims Returned Start Review Info | Yes |
| GET | `/api/v1/staff/lost-damaged/claims-returned/start-search` | Get Claims Returned Start Search Info | Yes |
| POST | `/api/v1/staff/lost-damaged/claims-returned/{dispute_id}/resolve` | Resolve Claim | Yes |
| POST | `/api/v1/staff/lost-damaged/claims-returned/{dispute_id}/start-review` | Start Review | Yes |
| POST | `/api/v1/staff/lost-damaged/claims-returned/{dispute_id}/start-search` | Start Search | Yes |
| GET | `/api/v1/staff/lost-damaged/config/loss-classifications` | Get Loss Classifications | Yes |
| GET | `/api/v1/staff/lost-damaged/damaged-items` | List Damaged Items | Yes |
| GET | `/api/v1/staff/lost-damaged/damaged-items/assess` | Get Damaged Items Assess Info | Yes |
| GET | `/api/v1/staff/lost-damaged/damaged-items/mending` | Get Damaged Items Mending Info | Yes |
| GET | `/api/v1/staff/lost-damaged/damaged-items/repair-complete` | Get Damaged Items Repair Complete Info | Yes |
| GET | `/api/v1/staff/lost-damaged/damaged-items/report` | Get Damaged Items Report Info | Yes |
| GET | `/api/v1/staff/lost-damaged/damaged-items/withdraw` | Get Damaged Items Withdraw Info | Yes |
| POST | `/api/v1/staff/lost-damaged/damaged/assess` | Complete Assessment | Yes |
| POST | `/api/v1/staff/lost-damaged/damaged/report` | Report Damage | Yes |
| POST | `/api/v1/staff/lost-damaged/damaged/{damage_record_id}/send-to-mending` | Send To Mending | Yes |
| POST | `/api/v1/staff/lost-damaged/damaged/{damage_record_id}/withdraw` | Withdraw Damaged Item | Yes |
| POST | `/api/v1/staff/lost-damaged/damaged/{mending_entry_id}/repair-complete` | Complete Repair | Yes |
| GET | `/api/v1/staff/lost-damaged/item-issues` | List Unified Item Issues | Yes |
| POST | `/api/v1/staff/lost-damaged/item-issues/bulk-update-status` | Bulk Update Issue Statuses | Yes |
| GET | `/api/v1/staff/lost-damaged/item-issues/stats/summary` | Get Item Issues Summary | Yes |
| POST | `/api/v1/staff/lost-damaged/item-issues/{issue_id}/contact-patron` | Contact Patron About Issue | Yes |
| PATCH | `/api/v1/staff/lost-damaged/item-issues/{issue_id}/status` | Update Item Issue Status | Yes |
| GET | `/api/v1/staff/lost-damaged/lost-items` | List Lost Items | Yes |
| GET | `/api/v1/staff/lost-damaged/lost-items/auto-convert` | Get Lost Items Auto Convert Info | Yes |
| GET | `/api/v1/staff/lost-damaged/lost-items/found` | Get Lost Items Found Info | Yes |
| GET | `/api/v1/staff/lost-damaged/lost-items/mark` | Get Lost Items Mark Info | Yes |
| GET | `/api/v1/staff/lost-damaged/lost-items/{record_id}/write-off` | Get Lost Items Write Off Info | Yes |
| POST | `/api/v1/staff/lost-damaged/lost/auto-convert` | Auto Convert Overdue To Lost | Yes |
| POST | `/api/v1/staff/lost-damaged/lost/{checkout_id}/mark-lost` | Mark Item Lost | Yes |
| POST | `/api/v1/staff/lost-damaged/lost/{lost_record_id}/mark-found` | Process Found Item | Yes |
| POST | `/api/v1/staff/lost-damaged/lost/{record_id}/write-off` | Write Off Lost Item | Yes |
| GET | `/api/v1/staff/lost-damaged/mending-queue` | List Mending Queue | Yes |
| GET | `/api/v1/staff/lost-damaged/reports/charges-by-type` | Get Charges By Type | Yes |
| GET | `/api/v1/staff/lost-damaged/reports/financial-summary` | Get Financial Summary | Yes |
| GET | `/api/v1/staff/lost-damaged/reports/inventory-summary` | Get Inventory Summary | Yes |
| GET | `/api/v1/staff/lost-damaged/reports/lost-by-category` | Get Lost By Category | Yes |
| GET | `/api/v1/staff/lost-damaged/reports/lost-by-location` | Get Lost By Location | Yes |
| GET | `/api/v1/staff/lost-damaged/reports/monthly-trend` | Get Monthly Trend | Yes |
| GET | `/api/v1/staff/lost-damaged/reports/patron-risk` | Get Patron Risk Report | Yes |

---

## Collection Management

### inventory

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/inventory/audits` | List Audits | Yes |
| POST | `/api/v1/inventory/audits` | Create Audit | Yes |
| GET | `/api/v1/inventory/audits/{audit_id}` | Get Audit | Yes |
| GET | `/api/v1/inventory/audits/{audit_id}/complete` | Get Completion Status | Yes |
| POST | `/api/v1/inventory/audits/{audit_id}/complete` | Complete Audit | Yes |
| GET | `/api/v1/inventory/audits/{audit_id}/scan` | Get Scan Status | Yes |
| POST | `/api/v1/inventory/audits/{audit_id}/scan` | Scan Item | Yes |
| POST | `/api/v1/inventory/audits/{audit_id}/scan/batch` | Batch Scan Items | Yes |
| GET | `/api/v1/inventory/copies` | List Copies | Yes |
| POST | `/api/v1/inventory/copies` | Create Copy | Yes |
| GET | `/api/v1/inventory/copies/{copy_id}` | Get Copy | Yes |
| PATCH | `/api/v1/inventory/copies/{copy_id}` | Update Copy | Yes |
| GET | `/api/v1/inventory/copies/{copy_id}/condition` | Get Copies Condition Info | Yes |
| POST | `/api/v1/inventory/copies/{copy_id}/condition` | Log Condition Change | Yes |
| GET | `/api/v1/inventory/copies/{copy_id}/condition-history` | Get Condition History | Yes |
| GET | `/api/v1/inventory/copies/{copy_id}/repair` | Get Copies Repair Info | Yes |
| POST | `/api/v1/inventory/copies/{copy_id}/repair` | Repair Copy | Yes |
| GET | `/api/v1/inventory/copies/{copy_id}/withdraw` | Get Copies Withdraw Info | Yes |
| POST | `/api/v1/inventory/copies/{copy_id}/withdraw` | Withdraw Copy | Yes |
| GET | `/api/v1/inventory/dashboard` | Inventory Dashboard | Yes |
| GET | `/api/v1/inventory/lookup/{barcode}` | Lookup Barcode | Yes |
| GET | `/api/v1/inventory/sections` | List Sections | Yes |
| GET | `/api/v1/inventory/sections/{location}/items` | Get Section Items | Yes |

### lifecycle

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/lifecycle/events` | Create Manual Lifecycle Event | Yes |
| GET | `/api/v1/lifecycle/item-copy/{copy_id}` | Get Item Copy Lifecycle | Yes |
| GET | `/api/v1/lifecycle/item/{item_id}` | Get Catalog Item Lifecycle | Yes |
| GET | `/api/v1/lifecycle/search` | Search Items For Lifecycle | Yes |

### processing

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/processing/queue` | Get Processing Queue | Yes |
| POST | `/api/v1/processing/queue/bulk-advance` | Bulk Advance | Yes |
| GET | `/api/v1/processing/queue/stats` | Get Queue Stats | Yes |
| POST | `/api/v1/processing/queue/{copy_id}/advance` | Advance Item | Yes |

### repairs

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/repairs` | List Repairs | Yes |
| POST | `/api/v1/repairs` | Create Repair | Yes |
| GET | `/api/v1/repairs/dashboard` | Get Dashboard | Yes |
| GET | `/api/v1/repairs/{repair_id}` | Get Repair | Yes |
| PATCH | `/api/v1/repairs/{repair_id}` | Update Repair | Yes |
| PATCH | `/api/v1/repairs/{repair_id}/status` | Update Repair Status | Yes |

### serials

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/serials/dashboard` | Get Dashboard | Yes |
| GET | `/api/v1/serials/issues` | List Issues | Yes |
| POST | `/api/v1/serials/issues/checkin` | Checkin Issues | Yes |
| POST | `/api/v1/serials/issues/{issue_id}/claim` | Create Claim | Yes |
| GET | `/api/v1/serials/subscriptions` | List Subscriptions | Yes |
| POST | `/api/v1/serials/subscriptions` | Create Subscription | Yes |
| PATCH | `/api/v1/serials/subscriptions/{sub_id}` | Update Subscription | Yes |
| GET | `/api/v1/serials/titles` | List Titles | Yes |
| POST | `/api/v1/serials/titles` | Create Title | Yes |
| GET | `/api/v1/serials/titles/{title_id}` | Get Title | Yes |
| PATCH | `/api/v1/serials/titles/{title_id}` | Update Title | Yes |
| POST | `/api/v1/serials/titles/{title_id}/patterns` | Create Prediction Pattern | Yes |
| POST | `/api/v1/serials/titles/{title_id}/predict` | Predict Issues | Yes |

### shelf-export

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/shelf-export` | Export Shelf Data | Yes |

### shelf-reading

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/shelf-reading/leaderboard` | Get Leaderboard | Yes |
| GET | `/api/v1/shelf-reading/reports/accuracy` | Get Accuracy Report | Yes |
| GET | `/api/v1/shelf-reading/reports/branches` | Get Branch Summaries | Yes |
| GET | `/api/v1/shelf-reading/reports/history/{branch_id}` | Get Historical Accuracy | Yes |
| GET | `/api/v1/shelf-reading/schedules` | List Schedules | Yes |
| POST | `/api/v1/shelf-reading/schedules` | Create Schedule | Yes |
| GET | `/api/v1/shelf-reading/schedules/due` | List Due Schedules | Yes |
| DELETE | `/api/v1/shelf-reading/schedules/{schedule_id}` | Delete Schedule | Yes |
| GET | `/api/v1/shelf-reading/schedules/{schedule_id}` | Get Schedule | Yes |
| PATCH | `/api/v1/shelf-reading/schedules/{schedule_id}` | Update Schedule | Yes |
| GET | `/api/v1/shelf-reading/sessions` | List Sessions | Yes |
| POST | `/api/v1/shelf-reading/sessions` | Create Session | Yes |
| GET | `/api/v1/shelf-reading/sessions/{session_id}` | Get Session | Yes |
| POST | `/api/v1/shelf-reading/sessions/{session_id}/cancel` | Cancel Session | Yes |
| POST | `/api/v1/shelf-reading/sessions/{session_id}/complete` | Complete Session | Yes |
| POST | `/api/v1/shelf-reading/sessions/{session_id}/pause` | Pause Session | Yes |
| GET | `/api/v1/shelf-reading/sessions/{session_id}/progress` | Get Session Progress | Yes |
| POST | `/api/v1/shelf-reading/sessions/{session_id}/resume` | Resume Session | Yes |
| POST | `/api/v1/shelf-reading/sessions/{session_id}/scan` | Scan Item | Yes |
| GET | `/api/v1/shelf-reading/sessions/{session_id}/scans` | List Session Scans | Yes |

### weeding

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/weeding/analyze` | Run Analysis | Yes |
| GET | `/api/v1/weeding/candidates` | List Candidates | Yes |
| POST | `/api/v1/weeding/candidates` | Create Candidate | Yes |
| POST | `/api/v1/weeding/candidates/batch-approve` | Batch Approve | Yes |
| POST | `/api/v1/weeding/candidates/batch-withdraw` | Batch Withdraw | Yes |
| GET | `/api/v1/weeding/candidates/{candidate_id}` | Get Candidate | Yes |
| POST | `/api/v1/weeding/candidates/{candidate_id}/review` | Review Candidate | Yes |
| POST | `/api/v1/weeding/candidates/{candidate_id}/withdraw` | Withdraw Candidate | Yes |
| GET | `/api/v1/weeding/duplicates` | Duplicate Detection | Yes |
| GET | `/api/v1/weeding/rules` | List Rules | Yes |
| POST | `/api/v1/weeding/rules` | Create Rule | Yes |
| DELETE | `/api/v1/weeding/rules/{rule_id}` | Delete Rule | Yes |
| GET | `/api/v1/weeding/section-pressure` | Section Pressure | Yes |
| GET | `/api/v1/weeding/summary` | Weeding Summary | Yes |
| GET | `/api/v1/weeding/superseded` | Superseded Editions | Yes |

---

## Acquisitions

### acquisition-external

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/acquisition/check-catalog/{isbn}` | Check Isbn In Catalog | Yes |
| GET | `/api/v1/acquisition/external-search` | Search External Catalogs | Yes |
| GET | `/api/v1/acquisition/isbn-lookup/bulk` | Get Isbn Lookup Bulk Status | Yes |
| POST | `/api/v1/acquisition/isbn-lookup/bulk` | Bulk Lookup Isbns | Yes |
| GET | `/api/v1/acquisition/isbn-lookup/{isbn}` | Lookup Isbn | Yes |
| GET | `/api/v1/acquisition/isbn-validate/{isbn}` | Validate Isbn | Yes |

### acquisition-funds

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/acquisition/funds` | List Funds | Yes |
| POST | `/api/v1/acquisition/funds` | Create Fund | Yes |
| POST | `/api/v1/acquisition/funds/rollover` | Rollover Funds | Yes |
| GET | `/api/v1/acquisition/funds/{fund_id}` | Get Fund | Yes |
| PATCH | `/api/v1/acquisition/funds/{fund_id}` | Update Fund | Yes |

### acquisition-intelligence

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/acquisition/dashboard` | Acquisition Dashboard | Yes |
| GET | `/api/v1/acquisition/funds/intelligence` | Fund Intelligence | Yes |
| POST | `/api/v1/acquisition/selection-list/auto-enrich` | Batch Auto Enrich | Yes |
| POST | `/api/v1/acquisition/selection-list/auto-generate-pos` | Auto Generate Pos | Yes |
| POST | `/api/v1/acquisition/selection-list/{item_id}/enrich` | Enrich Selection Item | Yes |
| GET | `/api/v1/acquisition/templates/suggestions` | Template Suggestions | Yes |
| GET | `/api/v1/acquisition/vendors/compare` | Vendor Comparison | Yes |
| GET | `/api/v1/acquisition/vendors/{vendor_id}/performance` | Vendor Performance | Yes |

### acquisition-po

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/acquisition/funds/{fund_id}/budget-check` | Check Fund Budget | Yes |
| GET | `/api/v1/acquisition/purchase-orders` | List Purchase Orders | Yes |
| POST | `/api/v1/acquisition/purchase-orders` | Create Purchase Order | Yes |
| DELETE | `/api/v1/acquisition/purchase-orders/{po_id}` | Delete Purchase Order | Yes |
| GET | `/api/v1/acquisition/purchase-orders/{po_id}` | Get Purchase Order | Yes |
| PATCH | `/api/v1/acquisition/purchase-orders/{po_id}` | Update Purchase Order | Yes |
| PATCH | `/api/v1/acquisition/purchase-orders/{po_id}/approve` | Approve Purchase Order | Yes |
| GET | `/api/v1/acquisition/purchase-orders/{po_id}/budget-validation` | Validate Po Budget | Yes |
| POST | `/api/v1/acquisition/purchase-orders/{po_id}/email-vendor` | Email Purchase Order To Vendor | Yes |
| POST | `/api/v1/acquisition/purchase-orders/{po_id}/items` | Add Po Item | Yes |
| DELETE | `/api/v1/acquisition/purchase-orders/{po_id}/items/{item_id}` | Delete Purchase Order Item | Yes |
| PATCH | `/api/v1/acquisition/purchase-orders/{po_id}/items/{item_id}` | Update Purchase Order Item | Yes |
| GET | `/api/v1/acquisition/purchase-orders/{po_id}/pdf` | Download Purchase Order Pdf | Yes |
| PATCH | `/api/v1/acquisition/purchase-orders/{po_id}/receive` | Receive Order | Yes |
| PATCH | `/api/v1/acquisition/purchase-orders/{po_id}/reject` | Reject Purchase Order | Yes |
| PATCH | `/api/v1/acquisition/purchase-orders/{po_id}/submit` | Submit To Vendor | Yes |
| PATCH | `/api/v1/acquisition/purchase-orders/{po_id}/submit-for-approval` | Submit For Approval | Yes |

### acquisition-selection

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/acquisition/collection-intelligence/add-to-selection` | Add Insight To Selection | Yes |
| GET | `/api/v1/acquisition/collection-intelligence/report` | Collection Intelligence Report | Yes |
| GET | `/api/v1/acquisition/selection-list` | List Selection Items | Yes |
| POST | `/api/v1/acquisition/selection-list` | Add Selection Item | Yes |
| POST | `/api/v1/acquisition/selection-list/convert-to-po` | Convert To Purchase Order | Yes |
| DELETE | `/api/v1/acquisition/selection-list/{item_id}` | Remove Selection Item | Yes |
| PATCH | `/api/v1/acquisition/selection-list/{item_id}/approve` | Approve Selection Item | Yes |
| PATCH | `/api/v1/acquisition/selection-list/{item_id}/reject` | Reject Selection Item | Yes |

### acquisition-templates

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/acquisition/order-templates` | List Templates | Yes |
| POST | `/api/v1/acquisition/order-templates` | Create Template | Yes |
| DELETE | `/api/v1/acquisition/order-templates/{template_id}` | Delete Template | Yes |
| GET | `/api/v1/acquisition/order-templates/{template_id}` | Get Template | Yes |
| PATCH | `/api/v1/acquisition/order-templates/{template_id}` | Update Template | Yes |
| POST | `/api/v1/acquisition/order-templates/{template_id}/create-po` | Create Po From Template | Yes |
| POST | `/api/v1/acquisition/purchase-orders/{po_id}/save-as-template` | Save Po As Template | Yes |

### acquisition-vendors

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/acquisition/vendors` | List Vendors | Yes |
| POST | `/api/v1/acquisition/vendors` | Create Vendor | Yes |
| GET | `/api/v1/acquisition/vendors/{vendor_id}` | Get Vendor | Yes |
| PATCH | `/api/v1/acquisition/vendors/{vendor_id}` | Update Vendor | Yes |

### edi

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/edi/invoices` | List Invoices | Yes |
| POST | `/api/v1/edi/invoices/auto-approve` | Auto Approve Invoices | Yes |
| GET | `/api/v1/edi/invoices/batch-reconcile` | Get Invoices Batch Reconcile Status | Yes |
| POST | `/api/v1/edi/invoices/batch-reconcile` | Batch Reconcile | Yes |
| GET | `/api/v1/edi/invoices/{invoice_id}` | Get Invoice | Yes |
| POST | `/api/v1/edi/invoices/{invoice_id}/approve` | Approve Invoice | Yes |
| POST | `/api/v1/edi/invoices/{invoice_id}/dispute` | Dispute Invoice | Yes |
| POST | `/api/v1/edi/invoices/{invoice_id}/reconcile` | Reconcile Invoice | Yes |
| GET | `/api/v1/edi/order-responses` | List Order Responses | Yes |
| POST | `/api/v1/edi/process-inbound` | Process Inbound Messages | Yes |
| GET | `/api/v1/edi/profiles` | List Edi Profiles | Yes |
| POST | `/api/v1/edi/profiles` | Create Edi Profile | Yes |
| GET | `/api/v1/edi/profiles/vendor/{vendor_id}` | Get Vendor Edi Profile | Yes |
| DELETE | `/api/v1/edi/profiles/{profile_id}` | Delete Edi Profile | Yes |
| GET | `/api/v1/edi/profiles/{profile_id}` | Get Edi Profile | Yes |
| PATCH | `/api/v1/edi/profiles/{profile_id}` | Update Edi Profile | Yes |
| POST | `/api/v1/edi/send-order` | Send Edi Order | Yes |
| GET | `/api/v1/edi/shipment-notices` | List Shipment Notices | Yes |
| GET | `/api/v1/edi/statistics` | Get Statistics | Yes |
| POST | `/api/v1/edi/test-connection` | Test Connection | Yes |
| GET | `/api/v1/edi/transactions` | List Transactions | Yes |
| GET | `/api/v1/edi/transactions/{transaction_id}` | Get Transaction | Yes |
| POST | `/api/v1/edi/transactions/{transaction_id}/retry` | Retry Transaction | Yes |

### purchase-requests

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/purchase-requests` | Submit Purchase Request | Yes |
| GET | `/api/v1/purchase-requests/check-duplicate` | Check Duplicate Endpoint | Yes |
| GET | `/api/v1/purchase-requests/decline-templates` | List Decline Templates | Yes |
| POST | `/api/v1/purchase-requests/decline-templates` | Create Decline Template | Yes |
| DELETE | `/api/v1/purchase-requests/decline-templates/{template_id}` | Delete Decline Template | Yes |
| PUT | `/api/v1/purchase-requests/decline-templates/{template_id}` | Update Decline Template | Yes |
| GET | `/api/v1/purchase-requests/mine` | List My Requests | Yes |
| GET | `/api/v1/purchase-requests/mine/{request_id}` | Get My Request | Yes |
| POST | `/api/v1/purchase-requests/mine/{request_id}/cancel` | Cancel My Request | Yes |
| GET | `/api/v1/purchase-requests/queue` | Staff Review Queue | Yes |
| POST | `/api/v1/purchase-requests/queue/bulk-approve` | Staff Bulk Approve | Yes |
| POST | `/api/v1/purchase-requests/queue/bulk-decline` | Staff Bulk Decline | Yes |
| GET | `/api/v1/purchase-requests/queue/{request_id}` | Staff Get Request | Yes |
| POST | `/api/v1/purchase-requests/queue/{request_id}/add-to-selection` | Add To Selection List | Yes |
| POST | `/api/v1/purchase-requests/queue/{request_id}/approve` | Staff Approve Request | Yes |
| POST | `/api/v1/purchase-requests/queue/{request_id}/decline` | Staff Decline Request | Yes |
| POST | `/api/v1/purchase-requests/queue/{request_id}/link-order` | Staff Link To Order | Yes |
| POST | `/api/v1/purchase-requests/queue/{request_id}/mark-received` | Staff Mark Received | Yes |
| GET | `/api/v1/purchase-requests/stats` | Staff Fulfillment Stats | Yes |

---

## Digital & E-Resources

### admin-ebook-access-cards

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/admin/ebook-access-cards/cards` | List All Cards | Yes |
| GET | `/api/v1/admin/ebook-access-cards/stats` | Get Card Stats | Yes |

### audiobooks

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/audiobooks/` | List Audiobooks | Yes |
| POST | `/api/v1/audiobooks/` | Create Audiobook | Yes |
| GET | `/api/v1/audiobooks/stats` | Get Audiobooks Stats | Yes |
| DELETE | `/api/v1/audiobooks/{audiobook_id}` | Delete Audiobook | Yes |
| GET | `/api/v1/audiobooks/{audiobook_id}` | Get Audiobook | Yes |
| PUT | `/api/v1/audiobooks/{audiobook_id}` | Update Audiobook | Yes |

### databases

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/databases/access/{database_id}` | Check Database Access | Yes |
| POST | `/api/v1/databases/access/{database_id}` | Log Database Access | Yes |
| GET | `/api/v1/databases/dashboard` | Get Subscription Dashboard | Yes |
| POST | `/api/v1/databases/generate-proxy-url` | Generate Proxy Url | Yes |
| GET | `/api/v1/databases/proxy-configs` | List Proxy Configs | Yes |
| POST | `/api/v1/databases/proxy-configs` | Create Proxy Config | Yes |
| DELETE | `/api/v1/databases/proxy-configs/{config_id}` | Delete Proxy Config | Yes |
| PUT | `/api/v1/databases/proxy-configs/{config_id}` | Update Proxy Config | Yes |
| GET | `/api/v1/databases/public/list` | Get Public Database List | Yes |
| GET | `/api/v1/databases/public/{database_id}` | Get Public Database | Yes |
| GET | `/api/v1/databases/subscriptions` | List Subscriptions | Yes |
| POST | `/api/v1/databases/subscriptions` | Create Subscription | Yes |
| DELETE | `/api/v1/databases/subscriptions/{subscription_id}` | Delete Subscription | Yes |
| GET | `/api/v1/databases/subscriptions/{subscription_id}` | Get Subscription | Yes |
| PUT | `/api/v1/databases/subscriptions/{subscription_id}` | Update Subscription | Yes |
| GET | `/api/v1/databases/subscriptions/{subscription_id}/notifications` | Get Renewal Notifications | Yes |
| GET | `/api/v1/databases/subscriptions/{subscription_id}/usage` | Get Subscription Usage | Yes |
| POST | `/api/v1/databases/subscriptions/{subscription_id}/usage` | Add Usage Stats | Yes |
| GET | `/api/v1/databases/vendors` | List Vendors | Yes |
| POST | `/api/v1/databases/vendors` | Create Vendor | Yes |
| DELETE | `/api/v1/databases/vendors/{vendor_id}` | Delete Vendor | Yes |
| PUT | `/api/v1/databases/vendors/{vendor_id}` | Update Vendor | Yes |

### digital-access

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/indie/digital-access/my-cards` | Get My Digital Cards | Yes |
| POST | `/api/v1/indie/digital-access/purchase` | Purchase Digital Access | Yes |

### ebook-access-cards

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/ebook-access-cards/my-card` | Get My Card | Yes |
| POST | `/api/v1/ebook-access-cards/my-card/cancel` | Cancel My Card | Yes |
| POST | `/api/v1/ebook-access-cards/my-card/renew` | Renew My Card | Yes |
| POST | `/api/v1/ebook-access-cards/purchase` | Purchase Ebook Card | Yes |
| GET | `/api/v1/ebook-access-cards/tiers` | List Tiers |  |

### ebooks

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/ebooks` | Browse Ebooks |  |
| GET | `/api/v1/ebooks/collections` | Get Ebook Collections |  |
| GET | `/api/v1/ebooks/featured` | Get Featured Ebooks |  |
| GET | `/api/v1/ebooks/me/checkouts` | Get My Checkouts | Yes |
| GET | `/api/v1/ebooks/popular` | Get Popular Ebooks |  |
| POST | `/api/v1/ebooks/{access_id}/return` | Return Ebook | Yes |
| GET | `/api/v1/ebooks/{ebook_id}` | Get Ebook Detail |  |
| POST | `/api/v1/ebooks/{ebook_id}/borrow` | Borrow Ebook | Yes |
| POST | `/api/v1/ebooks/{ebook_id}/buy` | Overflow Purchase | Yes |
| POST | `/api/v1/ebooks/{ebook_id}/buy/cancel` | Cancel Overflow Purchase | Yes |
| GET | `/api/v1/ebooks/{ebook_id}/download` | Get Download Url | Yes |
| POST | `/api/v1/ebooks/{ebook_id}/hold` | Place Hold On Ebook | Yes |

### feedbooks

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/feedbooks/books/{book_id}` | Get Book | Yes |
| POST | `/api/v1/feedbooks/downloads` | Record Download | Yes |
| POST | `/api/v1/feedbooks/favorites` | Add Favorite | Yes |
| DELETE | `/api/v1/feedbooks/favorites/{book_id}` | Remove Favorite | Yes |
| GET | `/api/v1/feedbooks/search` | Search Books | Yes |
| GET | `/api/v1/feedbooks/stats` | Get Statistics | Yes |
| POST | `/api/v1/feedbooks/sync` | Trigger Sync | Yes |

### free-ebooks

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/free-ebooks/ingest` | Ingest To Catalog | Yes |
| GET | `/api/v1/free-ebooks/ingestion-status` | Get Ingestion Status | Yes |
| GET | `/api/v1/free-ebooks/overview` | Get Overview | Yes |
| GET | `/api/v1/free-ebooks/search` | Unified Search | Yes |

### gutenberg

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/gutenberg/books/gutenberg/{gutenberg_id}` | Get Book By Gutenberg Id | Yes |
| GET | `/api/v1/gutenberg/books/{book_id}` | Get Book | Yes |
| GET | `/api/v1/gutenberg/dashboard` | Get Patron Dashboard | Yes |
| GET | `/api/v1/gutenberg/downloads` | Get My Downloads | Yes |
| POST | `/api/v1/gutenberg/downloads` | Record Download | Yes |
| GET | `/api/v1/gutenberg/downloads/user/{user_id}` | Get User Downloads | Yes |
| GET | `/api/v1/gutenberg/favorites` | Get My Favorites | Yes |
| POST | `/api/v1/gutenberg/favorites` | Add Favorite | Yes |
| DELETE | `/api/v1/gutenberg/favorites/{book_id}` | Remove Favorite | Yes |
| GET | `/api/v1/gutenberg/popular` | Get Popular Books | Yes |
| GET | `/api/v1/gutenberg/search` | Search Books | Yes |
| POST | `/api/v1/gutenberg/search` | Search Books Post | Yes |
| GET | `/api/v1/gutenberg/stats` | Get Statistics | Yes |
| POST | `/api/v1/gutenberg/sync` | Trigger Sync | Yes |
| GET | `/api/v1/gutenberg/sync/status` | Get Sync Status | Yes |

### librivox

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/librivox/audiobooks/{book_id}` | Get Audiobook | Yes |
| POST | `/api/v1/librivox/favorites` | Add Favorite | Yes |
| DELETE | `/api/v1/librivox/favorites/{audiobook_id}` | Remove Favorite | Yes |
| POST | `/api/v1/librivox/listens` | Record Listen | Yes |
| GET | `/api/v1/librivox/search` | Search Audiobooks | Yes |
| GET | `/api/v1/librivox/stats` | Get Statistics | Yes |
| POST | `/api/v1/librivox/sync` | Trigger Sync | Yes |

### manybooks

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/manybooks/books/{book_id}` | Get Book | Yes |
| POST | `/api/v1/manybooks/downloads` | Record Download | Yes |
| POST | `/api/v1/manybooks/favorites` | Add Favorite | Yes |
| DELETE | `/api/v1/manybooks/favorites/{book_id}` | Remove Favorite | Yes |
| GET | `/api/v1/manybooks/search` | Search Books | Yes |
| GET | `/api/v1/manybooks/stats` | Get Statistics | Yes |
| POST | `/api/v1/manybooks/sync` | Trigger Sync | Yes |

### open-library

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/open-library/books/{book_id}` | Get Book | Yes |
| POST | `/api/v1/open-library/downloads` | Record Download | Yes |
| POST | `/api/v1/open-library/favorites` | Add Favorite | Yes |
| DELETE | `/api/v1/open-library/favorites/{book_id}` | Remove Favorite | Yes |
| GET | `/api/v1/open-library/search` | Search Books | Yes |
| GET | `/api/v1/open-library/stats` | Get Statistics | Yes |
| POST | `/api/v1/open-library/sync` | Trigger Sync | Yes |
| GET | `/api/v1/open-library/sync/status` | Get Sync Status | Yes |

### standard-ebooks

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/standard-ebooks/books/{book_id}` | Get Book | Yes |
| POST | `/api/v1/standard-ebooks/downloads` | Record Download | Yes |
| POST | `/api/v1/standard-ebooks/favorites` | Add Favorite | Yes |
| DELETE | `/api/v1/standard-ebooks/favorites/{book_id}` | Remove Favorite | Yes |
| GET | `/api/v1/standard-ebooks/search` | Search Books | Yes |
| GET | `/api/v1/standard-ebooks/stats` | Get Statistics | Yes |
| POST | `/api/v1/standard-ebooks/sync` | Trigger Sync | Yes |

### streaming

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/streaming/availability/bulk` | Get Bulk Availability Info | Yes |
| POST | `/api/v1/streaming/availability/bulk` | Get Bulk Streaming Availability | Yes |
| GET | `/api/v1/streaming/availability/{catalog_item_id}` | Get Streaming Availability | Yes |
| GET | `/api/v1/streaming/budgets` | Get Budgets | Yes |
| POST | `/api/v1/streaming/budgets` | Create Budget | Yes |
| GET | `/api/v1/streaming/checkouts` | Get My Checkouts | Yes |
| POST | `/api/v1/streaming/checkouts` | Checkout Streaming Content | Yes |
| GET | `/api/v1/streaming/checkouts/patron/{patron_id}` | Get User Checkouts | Yes |
| GET | `/api/v1/streaming/checkouts/user/{patron_id}` | Get User Checkouts | Yes |
| GET | `/api/v1/streaming/config` | Get Service Configs | Yes |
| POST | `/api/v1/streaming/config` | Create Service Config | Yes |
| PATCH | `/api/v1/streaming/config/{config_id}` | Update Service Config | Yes |
| GET | `/api/v1/streaming/dashboard` | Get Patron Dashboard | Yes |
| GET | `/api/v1/streaming/dashboard/stats` | Get Dashboard Stats | Yes |
| GET | `/api/v1/streaming/deeplink/{streaming_item_id}` | Get Deep Link | Yes |
| POST | `/api/v1/streaming/jobs/aggregate-stats` | Job Aggregate Stats | Yes |
| POST | `/api/v1/streaming/jobs/expire-checkouts` | Job Expire Checkouts | Yes |
| POST | `/api/v1/streaming/jobs/reset-monthly-limits` | Job Reset Monthly Limits | Yes |
| GET | `/api/v1/streaming/limits/defaults` | Get Default Limits | Yes |
| POST | `/api/v1/streaming/limits/defaults` | Set Default Limit | Yes |
| GET | `/api/v1/streaming/limits/patron/{patron_id}` | Get Patron Limits | Yes |
| PATCH | `/api/v1/streaming/limits/patron/{user_id}/{service_config_id}` | Update Patron Limit | Yes |
| POST | `/api/v1/streaming/link/{streaming_item_id}/catalog/{catalog_item_id}` | Link Streaming To Catalog | Yes |
| GET | `/api/v1/streaming/reports/collection-development` | Get Collection Development Report | Yes |
| POST | `/api/v1/streaming/return/{checkout_id}` | Return Streaming Content | Yes |
| GET | `/api/v1/streaming/search` | Search Streaming | Yes |
| POST | `/api/v1/streaming/search` | Unified Search | Yes |

---

## Reading & Programs

### Book Clubs

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/book-clubs` | List Book Clubs |  |
| GET | `/api/v1/book-clubs/{club_id}` | Get Book Club | Yes |
| GET | `/api/v1/book-clubs/{club_id}/discussions/{discussion_id}/replies` | List Replies | Yes |
| POST | `/api/v1/book-clubs/{club_id}/discussions/{discussion_id}/replies` | Create Reply | Yes |
| POST | `/api/v1/book-clubs/{club_id}/join` | Join Book Club | Yes |
| DELETE | `/api/v1/book-clubs/{club_id}/leave` | Leave Book Club | Yes |
| GET | `/api/v1/book-clubs/{club_id}/meetings/{meeting_id}/discussions` | List Discussions | Yes |
| POST | `/api/v1/book-clubs/{club_id}/meetings/{meeting_id}/discussions` | Create Discussion | Yes |

### Reading Insights

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/reading/insights/genre-breakdown` | Get Genre Breakdown | Yes |
| GET | `/api/v1/reading/insights/heatmap` | Get Activity Heatmap | Yes |
| GET | `/api/v1/reading/insights/summary` | Get Reading Summary | Yes |
| GET | `/api/v1/reading/insights/velocity` | Get Reading Velocity | Yes |
| GET | `/api/v1/reading/insights/year-in-review` | Get Year In Review | Yes |

### book-challenges

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/book-challenges` | List Challenges | Yes |
| POST | `/api/v1/book-challenges` | Create Challenge | Yes |
| GET | `/api/v1/book-challenges/export` | Export Challenges Csv | Yes |
| GET | `/api/v1/book-challenges/public` | List Public Challenges |  |
| POST | `/api/v1/book-challenges/public/request` | Submit Reconsideration Request |  |
| GET | `/api/v1/book-challenges/public/stats` | Get Public Stats |  |
| GET | `/api/v1/book-challenges/stats` | Get Stats | Yes |
| DELETE | `/api/v1/book-challenges/{challenge_id}` | Delete Challenge | Yes |
| GET | `/api/v1/book-challenges/{challenge_id}` | Get Challenge | Yes |
| PUT | `/api/v1/book-challenges/{challenge_id}` | Update Challenge | Yes |
| GET | `/api/v1/book-challenges/{challenge_id}/notes` | List Challenge Notes | Yes |
| POST | `/api/v1/book-challenges/{challenge_id}/notes` | Add Challenge Note | Yes |

### book-clubs

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/book-clubs/` | List Book Clubs |  |
| POST | `/api/v1/book-clubs/` | Create Book Club | Yes |
| POST | `/api/v1/book-clubs/checkouts/{checkout_id}/return` | Return Kit | Yes |
| POST | `/api/v1/book-clubs/guides` | Create Discussion Guide | Yes |
| GET | `/api/v1/book-clubs/guides/{guide_id}` | Get Discussion Guide |  |
| GET | `/api/v1/book-clubs/kits/{kit_id}/availability` | Get Kit Availability |  |
| GET | `/api/v1/book-clubs/kits/{kit_id}/calendar` | Get Kit Calendar |  |
| POST | `/api/v1/book-clubs/kits/{kit_id}/checkout` | Checkout Kit | Yes |
| GET | `/api/v1/book-clubs/kits/{kit_id}/holds` | Get Kit Hold Queue |  |
| POST | `/api/v1/book-clubs/kits/{kit_id}/holds` | Place Group Hold | Yes |
| GET | `/api/v1/book-clubs/popular-picks` | Get Popular Picks |  |
| PATCH | `/api/v1/book-clubs/{club_id}` | Update Book Club | Yes |
| GET | `/api/v1/book-clubs/{club_id}/kits` | List Club Kits |  |
| POST | `/api/v1/book-clubs/{club_id}/kits` | Create Kit | Yes |
| GET | `/api/v1/book-clubs/{club_id}/members` | List Club Members | Yes |
| POST | `/api/v1/book-clubs/{club_id}/members` | Add Club Member | Yes |

### collectible-cards

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/indie/collectible-cards/admin` | Admin Create Card | Yes |
| GET | `/api/v1/indie/collectible-cards/admin/all` | Admin List All Cards | Yes |
| DELETE | `/api/v1/indie/collectible-cards/admin/{card_id}` | Admin Delete Card | Yes |
| PATCH | `/api/v1/indie/collectible-cards/admin/{card_id}` | Admin Update Card | Yes |
| POST | `/api/v1/indie/collectible-cards/admin/{card_id}/art` | Admin Upload Card Art | Yes |
| GET | `/api/v1/indie/collectible-cards/gallery` | Get Card Gallery |  |
| GET | `/api/v1/indie/collectible-cards/my-cards` | Get My Collectible Cards | Yes |
| POST | `/api/v1/indie/collectible-cards/{card_id}/printed` | Record Card Printed | Yes |

### reading

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/reading/achievements` | Get Achievements | Yes |
| GET | `/api/v1/reading/balance` | Get Reading Balance | Yes |
| GET | `/api/v1/reading/community` | Get Community Stats | Yes |
| POST | `/api/v1/reading/export` | Create Reading Export | Yes |
| GET | `/api/v1/reading/leaderboard` | Get Reading Leaderboard | Yes |
| POST | `/api/v1/reading/log` | Submit Reading Log | Yes |
| GET | `/api/v1/reading/logs` | Get My Reading Logs | Yes |
| GET | `/api/v1/reading/my-stats` | Get My Reading Stats | Yes |
| GET | `/api/v1/reading/pending` | Get Pending Logs | Yes |
| GET | `/api/v1/reading/stats` | Get Program Stats | Yes |
| GET | `/api/v1/reading/verify/{code}` | Verify Reading Report |  |
| POST | `/api/v1/reading/{log_id}/review` | Review Reading Log | Yes |

### reading-activity

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/reading-activity` | Get Reading Activity | Yes |

### reading-certificates

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/reading/certificates/admin/certificates` | List All Certificates | Yes |
| PUT | `/api/v1/reading/certificates/admin/certificates/{id}/verify` | Verify Certificate Admin | Yes |
| GET | `/api/v1/reading/certificates/my/certificates` | Get User Certificates | Yes |
| POST | `/api/v1/reading/certificates/registrations/{registration_id}/certificate/generate` | Generate Certificate | Yes |
| GET | `/api/v1/reading/certificates/{certificate_code}` | Verify Certificate |  |
| GET | `/api/v1/reading/certificates/{certificate_code}/download` | Download Certificate Pdf | Yes |
| POST | `/api/v1/reading/certificates/{id}/email` | Send Certificate Email | Yes |

### reading-goals

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/reading-goals` | Get Reading Goals | Yes |
| DELETE | `/api/v1/reading-goals/{year}` | Remove Reading Goal | Yes |
| PUT | `/api/v1/reading-goals/{year}` | Set Reading Goal | Yes |
| GET | `/api/v1/reading-goals/{year}/progress` | Get Goal Progress | Yes |

### reading-history

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/reading/history` | Get Reading History | Yes |

### reading-leaderboards

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/reading/leaderboards/` | List Active Leaderboards | Yes |
| POST | `/api/v1/reading/leaderboards/admin/create` | Create Leaderboard | Yes |
| PUT | `/api/v1/reading/leaderboards/admin/{id}` | Update Leaderboard | Yes |
| POST | `/api/v1/reading/leaderboards/admin/{id}/recalculate` | Recalculate Rankings | Yes |
| GET | `/api/v1/reading/leaderboards/programs/{program_id}/leaderboards` | Get Program Leaderboards | Yes |
| GET | `/api/v1/reading/leaderboards/{leaderboard_id}` | Get Leaderboard Entries | Yes |
| GET | `/api/v1/reading/leaderboards/{leaderboard_id}/my-rank` | Get User Rank | Yes |
| GET | `/api/v1/reading/leaderboards/{leaderboard_id}/top` | Get Top Entries | Yes |

### reading-lists-public

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/reading-lists/public` | Browse Public Reading Lists |  |
| GET | `/api/v1/reading-lists/public/search/creators` | Search Creators |  |
| GET | `/api/v1/reading-lists/public/stats/trending` | Get Trending Lists |  |
| GET | `/api/v1/reading-lists/public/{list_id}/preview` | Get Public List Preview |  |

### reading-milestones

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/reading-milestones` | Get Milestones | Yes |
| POST | `/api/v1/reading-milestones/{milestone_id}/dismiss` | Dismiss Milestone | Yes |

### reading-minutes

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/reading-minutes/leaderboard` | Get Reading Leaderboard | Yes |
| POST | `/api/v1/reading-minutes/log` | Log Reading Time | Yes |
| GET | `/api/v1/reading-minutes/status` | Get Reading Minutes Status | Yes |

### reading-prizes

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/reading/prizes/admin/redemptions` | List All Redemptions | Yes |
| PUT | `/api/v1/reading/prizes/admin/redemptions/{id}/approve` | Approve Redemption | Yes |
| PUT | `/api/v1/reading/prizes/admin/redemptions/{id}/cancel` | Cancel Redemption | Yes |
| PUT | `/api/v1/reading/prizes/admin/redemptions/{id}/deliver` | Mark Redemption Delivered | Yes |
| GET | `/api/v1/reading/prizes/my/redemptions` | Get User Redemptions | Yes |
| GET | `/api/v1/reading/prizes/prizes/{prize_id}` | Get Prize Details | Yes |
| POST | `/api/v1/reading/prizes/prizes/{prize_id}/redeem` | Redeem Prize | Yes |
| GET | `/api/v1/reading/prizes/programs/{program_id}/prizes` | List Prizes For Program | Yes |

### reading-programs

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/reading-programs` | List Reading Programs Root |  |
| GET | `/api/v1/reading-programs/join` | Get Join | Yes |
| POST | `/api/v1/reading-programs/join` | Join Reading Program | Yes |
| GET | `/api/v1/reading-programs/log-entries` | Get Log Entries | Yes |
| POST | `/api/v1/reading-programs/log-entries` | Create Log Entry | Yes |
| GET | `/api/v1/reading-programs/log-entries-with-achievements` | Get Log Entries With Achievements | Yes |
| POST | `/api/v1/reading-programs/log-entries-with-achievements` | Create Log Entry With Achievements | Yes |
| GET | `/api/v1/reading-programs/log-entries/my` | Get My Log Entries | Yes |
| GET | `/api/v1/reading-programs/log-reading` | Get Log Reading | Yes |
| POST | `/api/v1/reading-programs/log-reading` | Log Reading | Yes |
| GET | `/api/v1/reading-programs/my-programs` | Get My Programs | Yes |
| GET | `/api/v1/reading-programs/programs` | List Reading Programs |  |
| POST | `/api/v1/reading-programs/programs` | Create Reading Program | Yes |
| DELETE | `/api/v1/reading-programs/programs/{program_id}` | Delete Reading Program | Yes |
| GET | `/api/v1/reading-programs/programs/{program_id}` | Get Reading Program |  |
| PUT | `/api/v1/reading-programs/programs/{program_id}` | Update Reading Program | Yes |
| POST | `/api/v1/reading-programs/programs/{program_id}/launch-summer` | Launch Summer Reading Automation | Yes |
| GET | `/api/v1/reading-programs/programs/{program_id}/leaderboard` | Get Program Leaderboard | Yes |
| GET | `/api/v1/reading-programs/progress` | Get Reading Progress | Yes |
| GET | `/api/v1/reading-programs/progress/{registration_id}` | Get Program Progress | Yes |
| GET | `/api/v1/reading-programs/registrations` | List Registrations | Yes |
| POST | `/api/v1/reading-programs/registrations` | Register For Program | Yes |
| GET | `/api/v1/reading-programs/registrations/my` | Get My Registrations | Yes |
| GET | `/api/v1/reading-programs/registrations/{registration_id}/badges` | Get Badge Progress | Yes |
| GET | `/api/v1/reading-programs/registrations/{registration_id}/streak` | Get Registration Streak | Yes |

### reading-progress

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/reading-progress/all/latest` | Get All Latest Progress | Yes |
| GET | `/api/v1/reading-progress/{catalog_item_id}` | Get Progress History | Yes |
| POST | `/api/v1/reading-progress/{catalog_item_id}` | Log Reading Progress | Yes |
| GET | `/api/v1/reading-progress/{catalog_item_id}/pace` | Get Reading Pace | Yes |

### reading-status

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/reading-status` | Get My Reading Statuses | Yes |
| GET | `/api/v1/reading-status/stats` | Get Reading Stats | Yes |
| DELETE | `/api/v1/reading-status/{catalog_item_id}` | Remove Reading Status | Yes |
| PUT | `/api/v1/reading-status/{catalog_item_id}` | Set Reading Status | Yes |

### review-responses

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| DELETE | `/api/v1/review-responses/event-response/{response_id}` | Delete Event Review Response | Yes |
| PUT | `/api/v1/review-responses/event-response/{response_id}` | Update Event Review Response | Yes |
| POST | `/api/v1/review-responses/event-response/{response_id}/approve` | Approve Event Review Response | Yes |
| GET | `/api/v1/review-responses/event/{review_id}` | Get Event Review Responses |  |
| POST | `/api/v1/review-responses/event/{review_id}` | Create Event Review Response | Yes |
| DELETE | `/api/v1/review-responses/indie-ebook-response/{response_id}` | Delete Indie Ebook Review Response | Yes |
| PUT | `/api/v1/review-responses/indie-ebook-response/{response_id}` | Update Indie Ebook Review Response | Yes |
| POST | `/api/v1/review-responses/indie-ebook-response/{response_id}/approve` | Approve Indie Ebook Review Response | Yes |
| GET | `/api/v1/review-responses/indie-ebook/{borrow_id}` | Get Indie Ebook Review Responses |  |
| POST | `/api/v1/review-responses/indie-ebook/{borrow_id}` | Create Indie Ebook Review Response | Yes |

### reviews

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/reviews/catalog-item/{catalog_item_id}` | Get Catalog Item Reviews | Yes |
| GET | `/api/v1/reviews/me` | Get My Reviews | Yes |
| GET | `/api/v1/reviews/staff` | Get All Staff Reviews |  |
| DELETE | `/api/v1/reviews/{catalog_item_id}` | Delete Review | Yes |
| PUT | `/api/v1/reviews/{catalog_item_id}` | Upsert Review | Yes |
| POST | `/api/v1/reviews/{review_id}/publish` | Publish Review | Yes |
| POST | `/api/v1/reviews/{review_id}/unpublish` | Unpublish Review | Yes |

### school-partnerships

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/school-partnerships/ambassador-certifications` | Create Ambassador Certification | Yes |
| GET | `/api/v1/school-partnerships/bulk-checkout/{checkout_id}/program-recommendations` | Get Program Book Recommendations |  |
| POST | `/api/v1/school-partnerships/consultation-slots` | Create Consultation Slot | Yes |
| GET | `/api/v1/school-partnerships/consultation-slots/{school_id}` | List Consultation Slots |  |
| GET | `/api/v1/school-partnerships/consultation-slots/{school_id}/my-registrations` | Get User Consultation Registrations | Yes |
| POST | `/api/v1/school-partnerships/consultation-slots/{slot_id}/register` | Register For Consultation | Yes |
| DELETE | `/api/v1/school-partnerships/consultation-slots/{slot_id}/unregister` | Unregister From Consultation | Yes |
| POST | `/api/v1/school-partnerships/family-challenges` | Create Family Reading Challenge | Yes |
| GET | `/api/v1/school-partnerships/family-challenges/{challenge_id}` | Get Family Challenge |  |
| POST | `/api/v1/school-partnerships/family-challenges/{challenge_id}/register` | Register Family In Challenge | Yes |
| GET | `/api/v1/school-partnerships/partnership-tiers` | Get All Partnership Tiers |  |
| GET | `/api/v1/school-partnerships/reading-lists/{list_id}` | Get Reading List |  |
| POST | `/api/v1/school-partnerships/reading-lists/{list_id}/items` | Add Item To Reading List | Yes |
| DELETE | `/api/v1/school-partnerships/reading-lists/{list_id}/items/{item_id}` | Remove Item From Reading List | Yes |
| GET | `/api/v1/school-partnerships/reports/school-comparison` | Get School Comparison Report | Yes |
| GET | `/api/v1/school-partnerships/reports/school-program-impact/{school_id}` | Get School Program Impact Report | Yes |
| GET | `/api/v1/school-partnerships/schools` | List Active Schools |  |
| GET | `/api/v1/school-partnerships/schools/{school_id}/badges` | List School Badges |  |
| POST | `/api/v1/school-partnerships/schools/{school_id}/badges` | Create School Badge | Yes |
| POST | `/api/v1/school-partnerships/schools/{school_id}/bulk-checkout-request` | Create Bulk Checkout Request For Reading Program | Yes |
| GET | `/api/v1/school-partnerships/schools/{school_id}/bulk-checkouts` | List School Bulk Checkouts |  |
| GET | `/api/v1/school-partnerships/schools/{school_id}/partnership-tier` | Get School Partnership Tier |  |
| GET | `/api/v1/school-partnerships/schools/{school_id}/programs` | List School Programs |  |
| POST | `/api/v1/school-partnerships/schools/{school_id}/programs` | Create School Reading Program | Yes |
| GET | `/api/v1/school-partnerships/schools/{school_id}/reading-lists` | List School Reading Lists |  |
| POST | `/api/v1/school-partnerships/schools/{school_id}/reading-lists` | Create Shared Reading List | Yes |
| GET | `/api/v1/school-partnerships/schools/{school_id}/tier-benefits` | Get School Tier Benefits |  |
| POST | `/api/v1/school-partnerships/schools/{school_id}/upgrade-tier/{new_tier}` | Upgrade Partnership Tier | Yes |
| POST | `/api/v1/school-partnerships/take-home-bundles` | Create Take Home Bundle | Yes |
| POST | `/api/v1/school-partnerships/take-home-bundles/{bundle_id}/distribute` | Distribute Take Home Bundle | Yes |
| GET | `/api/v1/school-partnerships/teacher-dashboard/{school_id}` | Get Teacher Dashboard | Yes |
| POST | `/api/v1/school-partnerships/training-modules` | Create Training Module | Yes |
| POST | `/api/v1/school-partnerships/training-modules/{module_id}/start` | Start Training Module | Yes |
| GET | `/api/v1/school-partnerships/training-modules/{school_id}` | List Training Modules |  |

### sharing

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/sharing/analytics/platform-breakdown` | Get Platform Breakdown | Yes |
| GET | `/api/v1/sharing/analytics/top-shared` | Get Top Shared Resources | Yes |
| GET | `/api/v1/sharing/config` | Get Sharing Config |  |
| PUT | `/api/v1/sharing/config` | Update Sharing Config | Yes |
| GET | `/api/v1/sharing/stats` | Get Aggregate Share Stats | Yes |
| GET | `/api/v1/sharing/stats/{resource_type}/{resource_id}` | Get Share Stats |  |
| POST | `/api/v1/sharing/track` | Track Share | Yes |
| GET | `/api/v1/sharing/user/share-history` | Get User Share History | Yes |

### storytime

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/storytime/annual-plans` | Create Annual Plan | Yes |
| GET | `/api/v1/storytime/annual-plans/{year}` | Get Annual Plan | Yes |
| POST | `/api/v1/storytime/attendance` | Record Attendance | Yes |
| GET | `/api/v1/storytime/attendance/{session_id}` | Get Session Attendance | Yes |
| GET | `/api/v1/storytime/books` | List Books | Yes |
| POST | `/api/v1/storytime/books` | Create Book | Yes |
| GET | `/api/v1/storytime/books/{book_id}` | Get Book | Yes |
| GET | `/api/v1/storytime/caregiver-communications` | List Communications | Yes |
| POST | `/api/v1/storytime/caregiver-communications` | Create Communication | Yes |
| GET | `/api/v1/storytime/caregiver-contacts` | List Caregiver Contacts | Yes |
| POST | `/api/v1/storytime/caregiver-contacts` | Create Caregiver Contact | Yes |
| PATCH | `/api/v1/storytime/caregiver-contacts/{contact_id}` | Update Caregiver Contact | Yes |
| GET | `/api/v1/storytime/craft-supplies` | List Craft Supplies | Yes |
| POST | `/api/v1/storytime/craft-supplies` | Create Craft Supply | Yes |
| GET | `/api/v1/storytime/craft-supplies/low-stock` | Get Low Stock Supplies | Yes |
| GET | `/api/v1/storytime/crafts` | List Crafts | Yes |
| POST | `/api/v1/storytime/crafts` | Create Craft | Yes |
| GET | `/api/v1/storytime/dashboard/summary` | Get Storytime Dashboard | Yes |
| GET | `/api/v1/storytime/monthly-plans` | List Monthly Plans | Yes |
| POST | `/api/v1/storytime/monthly-plans` | Create Monthly Plan | Yes |
| GET | `/api/v1/storytime/repeat-attendees` | List Repeat Attendees | Yes |
| GET | `/api/v1/storytime/rhymes` | List Rhymes | Yes |
| POST | `/api/v1/storytime/rhymes` | Create Rhyme | Yes |
| GET | `/api/v1/storytime/series` | List Storytime Series | Yes |
| POST | `/api/v1/storytime/series` | Create Storytime Series | Yes |
| DELETE | `/api/v1/storytime/series/{series_id}` | Delete Storytime Series | Yes |
| GET | `/api/v1/storytime/series/{series_id}` | Get Storytime Series | Yes |
| PATCH | `/api/v1/storytime/series/{series_id}` | Update Storytime Series | Yes |
| GET | `/api/v1/storytime/sessions` | List Storytime Sessions | Yes |
| POST | `/api/v1/storytime/sessions` | Create Storytime Session | Yes |
| GET | `/api/v1/storytime/sessions/{session_id}` | Get Storytime Session | Yes |
| PATCH | `/api/v1/storytime/sessions/{session_id}` | Update Storytime Session | Yes |
| GET | `/api/v1/storytime/songs` | List Songs | Yes |
| POST | `/api/v1/storytime/songs` | Create Song | Yes |
| POST | `/api/v1/storytime/sub-leader-assignments` | Create Assignment | Yes |
| GET | `/api/v1/storytime/sub-leader-assignments/{session_id}` | Get Session Assignments | Yes |
| GET | `/api/v1/storytime/sub-leaders` | List Sub Leaders | Yes |
| POST | `/api/v1/storytime/sub-leaders` | Create Sub Leader | Yes |
| PATCH | `/api/v1/storytime/sub-leaders/{leader_id}` | Update Sub Leader | Yes |
| GET | `/api/v1/storytime/themes` | List Themes | Yes |
| POST | `/api/v1/storytime/themes` | Create Theme | Yes |
| GET | `/api/v1/storytime/themes/{theme_id}` | Get Theme | Yes |
| PATCH | `/api/v1/storytime/themes/{theme_id}` | Update Theme | Yes |
| GET | `/api/v1/storytime/weather-alerts` | List Weather Alerts | Yes |
| POST | `/api/v1/storytime/weather-alerts` | Create Weather Alert | Yes |
| POST | `/api/v1/storytime/weather-alerts/{alert_id}/apply-cancellations` | Apply Weather Cancellations | Yes |

---

## Events & Programming

### attendance

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/attendance/check-in/head-count` | Update Head Count | Yes |
| POST | `/api/v1/attendance/check-in/library-card` | Check In Library Card | Yes |
| POST | `/api/v1/attendance/check-in/qr` | Check In Qr |  |
| POST | `/api/v1/attendance/check-in/walk-in` | Check In Walk In | Yes |
| GET | `/api/v1/attendance/dashboard` | Get Dashboard | Yes |
| GET | `/api/v1/attendance/roi` | Get Roi Report | Yes |
| GET | `/api/v1/attendance/sessions` | List Sessions | Yes |
| POST | `/api/v1/attendance/sessions` | Create Session | Yes |
| GET | `/api/v1/attendance/sessions/{session_id}` | Get Session | Yes |
| PUT | `/api/v1/attendance/sessions/{session_id}` | Update Session | Yes |
| GET | `/api/v1/attendance/sessions/{session_id}/check-ins` | Get Session Check Ins | Yes |
| POST | `/api/v1/attendance/sessions/{session_id}/close` | Close Session | Yes |
| POST | `/api/v1/attendance/sessions/{session_id}/finalize` | Finalize Session | Yes |
| POST | `/api/v1/attendance/sessions/{session_id}/send-surveys` | Send Surveys | Yes |
| GET | `/api/v1/attendance/trends` | Get Trends | Yes |

### event-marketing

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/event-marketing/campaigns` | List Campaigns | Yes |
| POST | `/api/v1/event-marketing/campaigns` | Create Campaign | Yes |
| GET | `/api/v1/event-marketing/campaigns/{campaign_id}` | Get Campaign | Yes |
| PUT | `/api/v1/event-marketing/campaigns/{campaign_id}` | Update Campaign | Yes |
| GET | `/api/v1/event-marketing/campaigns/{campaign_id}/analytics` | Get Campaign Analytics | Yes |
| POST | `/api/v1/event-marketing/campaigns/{campaign_id}/archive` | Archive Campaign | Yes |
| POST | `/api/v1/event-marketing/campaigns/{campaign_id}/calendars` | Submit To Calendar | Yes |
| POST | `/api/v1/event-marketing/campaigns/{campaign_id}/distribute` | Distribute Campaign | Yes |
| GET | `/api/v1/event-marketing/campaigns/{campaign_id}/distributions` | Get Distributions | Yes |
| POST | `/api/v1/event-marketing/campaigns/{campaign_id}/feedback` | Submit Feedback |  |
| GET | `/api/v1/event-marketing/campaigns/{campaign_id}/feedback/summary` | Get Feedback Summary | Yes |
| GET | `/api/v1/event-marketing/campaigns/{campaign_id}/flyers` | List Flyers | Yes |
| POST | `/api/v1/event-marketing/campaigns/{campaign_id}/flyers` | Generate Flyer | Yes |
| GET | `/api/v1/event-marketing/campaigns/{campaign_id}/graphics` | List Graphics | Yes |
| POST | `/api/v1/event-marketing/campaigns/{campaign_id}/graphics` | Generate Graphic | Yes |
| POST | `/api/v1/event-marketing/campaigns/{campaign_id}/graphics/generate-all` | Generate All Graphics | Yes |
| POST | `/api/v1/event-marketing/campaigns/{campaign_id}/send-email` | Send Event Email | Yes |
| POST | `/api/v1/event-marketing/campaigns/{campaign_id}/tracking-links` | Create Tracking Link | Yes |
| GET | `/api/v1/event-marketing/social-media-config/{platform}` | Get Social Media Config | Yes |
| PUT | `/api/v1/event-marketing/social-media-config/{platform}` | Update Social Media Config | Yes |

### events

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/events` | List Events |  |
| POST | `/api/v1/events` | Create Event | Yes |
| GET | `/api/v1/events/audiences` | List Event Audiences |  |
| GET | `/api/v1/events/categories` | List Event Categories |  |
| GET | `/api/v1/events/moderation/queue` | Get Moderation Queue | Yes |
| GET | `/api/v1/events/my-registrations` | Get My Registrations | Yes |
| GET | `/api/v1/events/reviews/stats` | Get Moderation Stats | Yes |
| DELETE | `/api/v1/events/reviews/{review_id}` | Delete Review By Staff | Yes |
| PATCH | `/api/v1/events/reviews/{review_id}/edit` | Edit Review By Staff | Yes |
| POST | `/api/v1/events/reviews/{review_id}/moderate` | Moderate Review | Yes |
| GET | `/api/v1/events/tags` | List Event Tags |  |
| DELETE | `/api/v1/events/{event_id}` | Delete Event | Yes |
| GET | `/api/v1/events/{event_id}` | Get Event |  |
| PUT | `/api/v1/events/{event_id}` | Update Event | Yes |
| POST | `/api/v1/events/{event_id}/register` | Register For Event |  |
| DELETE | `/api/v1/events/{event_id}/register/{registration_id}` | Cancel Registration | Yes |
| GET | `/api/v1/events/{event_id}/registrations` | Get Event Registrations | Yes |
| DELETE | `/api/v1/events/{event_id}/registrations/{registration_id}/admin` | Staff Cancel Registration | Yes |
| GET | `/api/v1/events/{event_id}/related` | Get Related Events |  |
| GET | `/api/v1/events/{event_id}/reviews` | Get Event Reviews |  |
| POST | `/api/v1/events/{event_id}/reviews` | Submit Event Review | Yes |
| GET | `/api/v1/events/{event_id}/reviews/summary` | Get Event Review Summary |  |

### program-planning

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/program-planning/budget-items` | Add Budget Item | Yes |
| DELETE | `/api/v1/program-planning/budget-items/{item_id}` | Delete Budget Item | Yes |
| PATCH | `/api/v1/program-planning/budget-items/{item_id}` | Update Budget Item | Yes |
| POST | `/api/v1/program-planning/copy-program` | Copy Program | Yes |
| POST | `/api/v1/program-planning/equipment-bookings` | Create Equipment Booking | Yes |
| PATCH | `/api/v1/program-planning/equipment-bookings/{booking_id}` | Update Equipment Booking | Yes |
| POST | `/api/v1/program-planning/evaluations` | Create Evaluation | Yes |
| GET | `/api/v1/program-planning/evaluations/by-plan/{plan_id}` | Get Evaluation | Yes |
| PATCH | `/api/v1/program-planning/evaluations/{eval_id}` | Update Evaluation | Yes |
| POST | `/api/v1/program-planning/marketing-milestones` | Add Marketing Milestone | Yes |
| PATCH | `/api/v1/program-planning/marketing-milestones/{milestone_id}` | Update Marketing Milestone | Yes |
| GET | `/api/v1/program-planning/marketing-reminders` | Get Marketing Reminders | Yes |
| POST | `/api/v1/program-planning/plans` | Create Plan | Yes |
| GET | `/api/v1/program-planning/plans/by-program/{program_id}` | Get Plan By Program | Yes |
| GET | `/api/v1/program-planning/plans/{plan_id}` | Get Plan | Yes |
| PATCH | `/api/v1/program-planning/plans/{plan_id}` | Update Plan | Yes |
| POST | `/api/v1/program-planning/room-bookings` | Create Room Booking | Yes |
| GET | `/api/v1/program-planning/success-metrics` | Compare Success Metrics | Yes |
| POST | `/api/v1/program-planning/supply-items` | Add Supply Item | Yes |
| DELETE | `/api/v1/program-planning/supply-items/{item_id}` | Delete Supply Item | Yes |
| PATCH | `/api/v1/program-planning/supply-items/{item_id}` | Update Supply Item | Yes |
| GET | `/api/v1/program-planning/supply-items/{plan_id}` | Get Supply Checklist | Yes |
| GET | `/api/v1/program-planning/templates` | List Templates | Yes |
| POST | `/api/v1/program-planning/templates` | Create Template | Yes |
| POST | `/api/v1/program-planning/templates/from-program/{program_id}` | Create Template From Program | Yes |
| DELETE | `/api/v1/program-planning/templates/{template_id}` | Delete Template | Yes |
| GET | `/api/v1/program-planning/templates/{template_id}` | Get Template | Yes |
| PATCH | `/api/v1/program-planning/templates/{template_id}` | Update Template | Yes |
| POST | `/api/v1/program-planning/volunteer-assignments` | Assign Volunteer | Yes |
| DELETE | `/api/v1/program-planning/volunteer-assignments/{assignment_id}` | Delete Volunteer Assignment | Yes |
| PATCH | `/api/v1/program-planning/volunteer-assignments/{assignment_id}` | Update Volunteer Assignment | Yes |

---

## Facilities & Equipment

### Walk-in Rooms

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/walk-in/entrance-display` | Get Entrance Display Endpoint |  |
| GET | `/api/v1/walk-in/queue-display/{room_id}` | Get Queue Display Endpoint |  |
| POST | `/api/v1/walk-in/reservations` | Create Walkin Reservation Endpoint | Yes |
| POST | `/api/v1/walk-in/reservations/{reservation_id}/extend` | Extend Reservation Endpoint | Yes |
| POST | `/api/v1/walk-in/reservations/{reservation_id}/release-early` | Release Room Early Endpoint | Yes |
| GET | `/api/v1/walk-in/rooms/available` | Get Available Walkin Rooms Endpoint | Yes |
| POST | `/api/v1/walk-in/rooms/{room_id}/auto-release` | Auto Release Rooms Endpoint | Yes |
| POST | `/api/v1/walk-in/sensor-reading` | Record Sensor Reading Endpoint | Yes |

### computers

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/computers` | List Computers |  |
| GET | `/api/v1/computers/availability` | Get Availability Slots |  |
| GET | `/api/v1/computers/available` | Get Available Computers |  |
| GET | `/api/v1/computers/computers/{computer_id}/stats` | Get Computer Stats | Yes |
| GET | `/api/v1/computers/computers/{computer_id}/waitlist` | Get Waitlist |  |
| POST | `/api/v1/computers/extensions/{extension_id}/approve` | Approve Extension | Yes |
| POST | `/api/v1/computers/guest-passes` | Create Guest Pass | Yes |
| GET | `/api/v1/computers/guest-passes/{pass_code}` | Validate Guest Pass |  |
| POST | `/api/v1/computers/reservations` | Create Reservation | Yes |
| POST | `/api/v1/computers/reservations/book` | Book Reservation | Yes |
| GET | `/api/v1/computers/reservations/mine` | List My Reservations | Yes |
| DELETE | `/api/v1/computers/reservations/{reservation_id}` | Delete Reservation | Yes |
| GET | `/api/v1/computers/reservations/{reservation_id}` | Get Reservation | Yes |
| POST | `/api/v1/computers/reservations/{reservation_id}/cancel` | Cancel Reservation | Yes |
| POST | `/api/v1/computers/reservations/{reservation_id}/check-in` | Check In |  |
| POST | `/api/v1/computers/reservations/{reservation_id}/check-in/walk-in` | Check In Reservation | Yes |
| GET | `/api/v1/computers/sessions/current` | Get Current Session | Yes |
| POST | `/api/v1/computers/sessions/end` | End Current Session | Yes |
| POST | `/api/v1/computers/sessions/extend` | Extend Current Session | Yes |
| POST | `/api/v1/computers/sessions/start` | Start Walk In Session | Yes |
| GET | `/api/v1/computers/sessions/{session_id}` | Get Session |  |
| POST | `/api/v1/computers/sessions/{session_id}/end` | End Session | Yes |
| POST | `/api/v1/computers/sessions/{session_id}/extend` | Request Extension | Yes |
| GET | `/api/v1/computers/stations` | List Stations |  |
| GET | `/api/v1/computers/stats/system` | Get System Stats | Yes |
| POST | `/api/v1/computers/waitlist` | Join Waitlist | Yes |
| POST | `/api/v1/computers/waitlist/join` | Join Computer Waitlist | Yes |
| GET | `/api/v1/computers/waitlist/position` | Get Waitlist Position | Yes |
| GET | `/api/v1/computers/{computer_id}` | Get Computer |  |
| GET | `/api/v1/computers/{computer_id}/availability` | Check Computer Availability |  |

### equipment

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/equipment` | List Equipment | Yes |
| POST | `/api/v1/equipment` | Create Equipment | Yes |
| GET | `/api/v1/equipment/agreements` | Get My Agreements | Yes |
| POST | `/api/v1/equipment/agreements` | Create Agreement | Yes |
| GET | `/api/v1/equipment/agreements/my` | Get My Agreement Status | Yes |
| GET | `/api/v1/equipment/agreements/patron/{patron_id}` | Get Patron Agreement Status | Yes |
| GET | `/api/v1/equipment/agreements/{agreement_id}/revoke` | Check Agreement Revocable | Yes |
| POST | `/api/v1/equipment/agreements/{agreement_id}/revoke` | Revoke Agreement | Yes |
| GET | `/api/v1/equipment/agreements/{agreement_id}/sign` | Check Agreement Signable | Yes |
| POST | `/api/v1/equipment/agreements/{agreement_id}/sign` | Sign Agreement | Yes |
| GET | `/api/v1/equipment/alerts` | Get Active Alerts | Yes |
| GET | `/api/v1/equipment/alerts/process-overdue` | Check Overdue Processing Status | Yes |
| POST | `/api/v1/equipment/alerts/process-overdue` | Process Overdue Alerts | Yes |
| GET | `/api/v1/equipment/alerts/{alert_id}/acknowledge` | Check Alert Acknowledgeable | Yes |
| POST | `/api/v1/equipment/alerts/{alert_id}/acknowledge` | Acknowledge Alert | Yes |
| GET | `/api/v1/equipment/alerts/{alert_id}/resolve` | Check Alert Resolvable | Yes |
| POST | `/api/v1/equipment/alerts/{alert_id}/resolve` | Resolve Alert | Yes |
| GET | `/api/v1/equipment/available` | List Available Equipment | Yes |
| GET | `/api/v1/equipment/barcode/{barcode}` | Get Equipment By Barcode | Yes |
| GET | `/api/v1/equipment/catalog` | List Equipment Catalog | Yes |
| POST | `/api/v1/equipment/checkout` | Checkout Equipment | Yes |
| POST | `/api/v1/equipment/checkouts` | Patron Checkout Equipment | Yes |
| GET | `/api/v1/equipment/checkouts/mine` | Patron Get My Loans | Yes |
| GET | `/api/v1/equipment/checkouts/my` | Get My Equipment Checkouts | Yes |
| GET | `/api/v1/equipment/checkouts/patron/{patron_id}` | Get Patron Equipment Checkouts | Yes |
| POST | `/api/v1/equipment/checkouts/{checkout_id}/return` | Patron Return Equipment | Yes |
| POST | `/api/v1/equipment/maintenance` | Schedule Maintenance | Yes |
| GET | `/api/v1/equipment/maintenance/due` | Get Equipment Due For Maintenance | Yes |
| GET | `/api/v1/equipment/maintenance/{maintenance_id}/complete` | Get Maintenance  Maintenance Id  Complete | Yes |
| POST | `/api/v1/equipment/maintenance/{maintenance_id}/complete` | Complete Maintenance | Yes |
| GET | `/api/v1/equipment/maintenance/{maintenance_id}/start` | Get Maintenance  Maintenance Id  Start Status | Yes |
| POST | `/api/v1/equipment/maintenance/{maintenance_id}/start` | Start Maintenance | Yes |
| POST | `/api/v1/equipment/renew/{checkout_id}` | Renew Equipment Checkout | Yes |
| GET | `/api/v1/equipment/reports/by-type` | Get Equipment By Type Report | Yes |
| GET | `/api/v1/equipment/reports/condition-trends` | Get Condition Trends Report | Yes |
| GET | `/api/v1/equipment/reports/dashboard` | Get Equipment Dashboard | Yes |
| GET | `/api/v1/equipment/reports/demand-analytics` | Get Demand Analytics Report | Yes |
| GET | `/api/v1/equipment/reports/maintenance` | Get Maintenance Report | Yes |
| GET | `/api/v1/equipment/reports/overdue` | Get Overdue Equipment Report | Yes |
| GET | `/api/v1/equipment/reports/patron/{patron_id}` | Get Patron Equipment Report | Yes |
| GET | `/api/v1/equipment/reports/popular` | Get Popular Equipment Report | Yes |
| GET | `/api/v1/equipment/reports/summary` | Get Equipment Summary Report | Yes |
| GET | `/api/v1/equipment/reports/utilization` | Get Utilization Report | Yes |
| POST | `/api/v1/equipment/reservations` | Create Reservation | Yes |
| GET | `/api/v1/equipment/reservations/my` | Get My Reservations | Yes |
| DELETE | `/api/v1/equipment/reservations/{reservation_id}` | Cancel Reservation | Yes |
| POST | `/api/v1/equipment/return/barcode/{barcode}` | Return Equipment By Barcode | Yes |
| POST | `/api/v1/equipment/return/{checkout_id}` | Return Equipment | Yes |
| GET | `/api/v1/equipment/{equipment_id}` | Get Equipment | Yes |
| PATCH | `/api/v1/equipment/{equipment_id}` | Update Equipment | Yes |
| GET | `/api/v1/equipment/{equipment_id}/availability` | Check Equipment Availability | Yes |
| GET | `/api/v1/equipment/{equipment_id}/maintenance` | Get Equipment Maintenance History | Yes |
| GET | `/api/v1/equipment/{equipment_id}/reservations` | Get Equipment Reservations | Yes |
| POST | `/api/v1/equipment/{equipment_id}/retire` | Retire Equipment | Yes |

### makerspace

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/makerspace/calculate-cost` | Calculate Cost | Yes |
| POST | `/api/v1/makerspace/certifications/enroll/{type_id}` | Enroll Certification | Yes |
| GET | `/api/v1/makerspace/certifications/types` | List Certification Types |  |
| GET | `/api/v1/makerspace/certifications/types/{type_id}` | Get Certification Type |  |
| POST | `/api/v1/makerspace/certifications/{certification_id}/complete-training` | Complete Training | Yes |
| POST | `/api/v1/makerspace/certifications/{certification_id}/submit-quiz` | Submit Quiz | Yes |
| POST | `/api/v1/makerspace/jobs` | Submit Job | Yes |
| GET | `/api/v1/makerspace/jobs/number/{job_number}` | Get Job By Number | Yes |
| POST | `/api/v1/makerspace/jobs/upload` | Upload Job File | Yes |
| DELETE | `/api/v1/makerspace/jobs/{job_id}` | Cancel Job | Yes |
| GET | `/api/v1/makerspace/jobs/{job_id}` | Get Job | Yes |
| GET | `/api/v1/makerspace/my/certifications` | Get My Certifications | Yes |
| GET | `/api/v1/makerspace/my/jobs` | Get My Jobs | Yes |
| GET | `/api/v1/makerspace/my/reservations` | Get My Reservations | Yes |
| GET | `/api/v1/makerspace/my/waitlist` | Get My Waitlist Entries | Yes |
| GET | `/api/v1/makerspace/my/workshops` | Get My Workshop Registrations | Yes |
| GET | `/api/v1/makerspace/queue` | Get Queue Status |  |
| POST | `/api/v1/makerspace/reservations` | Create Reservation | Yes |
| DELETE | `/api/v1/makerspace/reservations/{reservation_id}` | Cancel Reservation | Yes |
| GET | `/api/v1/makerspace/reservations/{reservation_id}` | Get Reservation | Yes |
| GET | `/api/v1/makerspace/resource-types` | List Resource Types |  |
| GET | `/api/v1/makerspace/resources` | List Resources |  |
| GET | `/api/v1/makerspace/resources/{resource_id}` | Get Resource |  |
| GET | `/api/v1/makerspace/resources/{resource_id}/availability` | Get Resource Availability |  |
| GET | `/api/v1/makerspace/resources/{resource_id}/dynamic-availability` | Get Dynamic Availability |  |
| GET | `/api/v1/makerspace/resources/{resource_id}/operating-hours` | Get Resource Operating Hours |  |
| POST | `/api/v1/makerspace/waitlist` | Join Waitlist | Yes |
| DELETE | `/api/v1/makerspace/waitlist/{waitlist_id}` | Leave Waitlist | Yes |
| GET | `/api/v1/makerspace/waitlist/{waitlist_id}/position` | Get Waitlist Position | Yes |
| GET | `/api/v1/makerspace/workshops` | List Workshops |  |
| GET | `/api/v1/makerspace/workshops/{workshop_id}` | Get Workshop |  |
| POST | `/api/v1/makerspace/workshops/{workshop_id}/register` | Register For Workshop | Yes |
| DELETE | `/api/v1/makerspace/workshops/{workshop_id}/registration` | Cancel Workshop Registration | Yes |

### meeting-rooms

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/rooms` | List Rooms |  |
| GET | `/api/v1/rooms/bookings` | List Bookings | Yes |
| POST | `/api/v1/rooms/bookings` | Create Booking | Yes |
| DELETE | `/api/v1/rooms/bookings/{booking_id}` | Cancel Booking | Yes |
| GET | `/api/v1/rooms/{room_id}/availability` | Get Room Availability |  |

### print

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/print/alerts` | Get Printer Alerts | Yes |
| POST | `/api/v1/print/alerts/{alert_id}/resolve` | Resolve Printer Alert | Yes |
| POST | `/api/v1/print/cost-estimate` | Estimate Print Cost | Yes |
| GET | `/api/v1/print/jobs` | List Print Jobs | Yes |
| POST | `/api/v1/print/jobs` | Create Print Job | Yes |
| DELETE | `/api/v1/print/jobs/{job_id}` | Cancel Print Job | Yes |
| GET | `/api/v1/print/jobs/{job_id}` | Get Print Job | Yes |
| PATCH | `/api/v1/print/jobs/{job_id}` | Update Print Job | Yes |
| GET | `/api/v1/print/jobs/{job_id}/preview` | Get Print Job Preview | Yes |
| GET | `/api/v1/print/my-jobs` | Get My Print Jobs | Yes |
| POST | `/api/v1/print/pay` | Process Print Payment | Yes |
| GET | `/api/v1/print/printers` | List Printers | Yes |
| POST | `/api/v1/print/printers` | Register Printer | Yes |
| GET | `/api/v1/print/printers/{printer_id}/stats` | Get Printer Statistics | Yes |
| GET | `/api/v1/print/queue` | Get Print Queue | Yes |
| GET | `/api/v1/print/quota` | Get Print Quota | Yes |
| POST | `/api/v1/print/quota/reset` | Reset Monthly Quotas | Yes |
| POST | `/api/v1/print/refund` | Request Print Refund | Yes |
| POST | `/api/v1/print/release` | Release Print Job | Yes |
| GET | `/api/v1/print/release-station/{station_id}` | Get Release Station |  |
| POST | `/api/v1/print/release-station/{station_id}/heartbeat` | Release Station Heartbeat |  |
| POST | `/api/v1/print/release/{job_id}` | Release Job To Printer | Yes |
| POST | `/api/v1/print/submit` | Submit Print Job | Yes |

### rooms

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/rooms/amenities` | List Amenities |  |
| GET | `/api/v1/rooms/availability/multi` | Get Multi Room Availability |  |
| GET | `/api/v1/rooms/equipment` | List Equipment |  |
| GET | `/api/v1/rooms/my/reservations` | Get My Reservations | Yes |
| DELETE | `/api/v1/rooms/my/reservations/{reservation_id}` | Cancel My Reservation | Yes |
| GET | `/api/v1/rooms/my/reservations/{reservation_id}` | Get My Reservation | Yes |
| PUT | `/api/v1/rooms/my/reservations/{reservation_id}` | Update My Reservation | Yes |
| POST | `/api/v1/rooms/my/reservations/{reservation_id}/check-in` | Check In To Reservation | Yes |
| GET | `/api/v1/rooms/my/waitlist` | Get My Waitlist | Yes |
| DELETE | `/api/v1/rooms/my/waitlist/{waitlist_id}` | Remove From Waitlist | Yes |
| GET | `/api/v1/rooms/room-types` | List Room Types |  |
| POST | `/api/v1/rooms/waitlist` | Join Waitlist | Yes |
| GET | `/api/v1/rooms/{room_id}` | Get Room |  |
| GET | `/api/v1/rooms/{room_id}/availability/range` | Get Room Availability Range |  |
| GET | `/api/v1/rooms/{room_id}/availability/week` | Get Room Availability Week |  |
| POST | `/api/v1/rooms/{room_id}/reservations` | Create Reservation | Yes |

### signage

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/signage/analytics/content/{content_id}` | Get Content Analytics | Yes |
| GET | `/api/v1/signage/analytics/display/{display_id}` | Get Display Analytics | Yes |
| POST | `/api/v1/signage/analytics/event` | Record Analytics Event | Yes |
| GET | `/api/v1/signage/branch-content` | List Branch Content | Yes |
| POST | `/api/v1/signage/branch-content` | Create Branch Content | Yes |
| DELETE | `/api/v1/signage/branch-content/{branch_content_id}` | Delete Branch Content | Yes |
| GET | `/api/v1/signage/branch-content/{branch_content_id}` | Get Branch Content | Yes |
| PUT | `/api/v1/signage/branch-content/{branch_content_id}` | Update Branch Content | Yes |
| GET | `/api/v1/signage/branches/{branch_id}/content` | Get Content For Branch | Yes |
| GET | `/api/v1/signage/content` | List Content | Yes |
| POST | `/api/v1/signage/content` | Create Content | Yes |
| DELETE | `/api/v1/signage/content/{content_id}` | Delete Content | Yes |
| GET | `/api/v1/signage/content/{content_id}` | Get Content | Yes |
| PUT | `/api/v1/signage/content/{content_id}` | Update Content | Yes |
| POST | `/api/v1/signage/content/{content_id}/approve` | Approve Content | Yes |
| POST | `/api/v1/signage/content/{content_id}/reject` | Reject Content | Yes |
| POST | `/api/v1/signage/content/{content_id}/submit-for-approval` | Submit For Approval | Yes |
| GET | `/api/v1/signage/displays` | List Displays | Yes |
| POST | `/api/v1/signage/displays` | Create Signage Display | Yes |
| DELETE | `/api/v1/signage/displays/{display_id}` | Delete Display | Yes |
| GET | `/api/v1/signage/displays/{display_id}` | Get Display | Yes |
| PUT | `/api/v1/signage/displays/{display_id}` | Update Display | Yes |
| GET | `/api/v1/signage/displays/{display_id}/current-content` | Get Current Content |  |
| POST | `/api/v1/signage/displays/{display_id}/heartbeat` | Record Heartbeat | Yes |
| GET | `/api/v1/signage/emergency-messages` | Get Active Emergency Messages | Yes |
| POST | `/api/v1/signage/emergency-messages` | Create Emergency Message | Yes |
| POST | `/api/v1/signage/emergency-messages/{message_id}/deactivate` | Deactivate Emergency Message | Yes |
| GET | `/api/v1/signage/event-promotions` | List Event Promotions | Yes |
| POST | `/api/v1/signage/event-promotions` | Create Event Promotion | Yes |
| DELETE | `/api/v1/signage/event-promotions/{promotion_id}` | Delete Event Promotion | Yes |
| GET | `/api/v1/signage/event-promotions/{promotion_id}` | Get Event Promotion | Yes |
| PUT | `/api/v1/signage/event-promotions/{promotion_id}` | Update Event Promotion | Yes |
| POST | `/api/v1/signage/event-promotions/{promotion_id}/deactivate` | Deactivate Event Promotion | Yes |
| GET | `/api/v1/signage/events/{event_id}/promotions` | Get Promotions For Event | Yes |
| POST | `/api/v1/signage/schedules` | Schedule Content | Yes |
| GET | `/api/v1/signage/schedules/{display_id}` | Get Display Schedule | Yes |
| DELETE | `/api/v1/signage/schedules/{schedule_id}` | Delete Schedule | Yes |
| PUT | `/api/v1/signage/schedules/{schedule_id}` | Update Schedule | Yes |
| GET | `/api/v1/signage/status` | Signage System Status | Yes |
| GET | `/api/v1/signage/templates` | List Templates | Yes |
| POST | `/api/v1/signage/templates` | Create Template | Yes |
| DELETE | `/api/v1/signage/templates/{template_id}` | Delete Template | Yes |
| GET | `/api/v1/signage/templates/{template_id}` | Get Template | Yes |
| GET | `/api/v1/signage/wayfinding/nodes` | List Wayfinding Nodes | Yes |
| POST | `/api/v1/signage/wayfinding/nodes` | Create Wayfinding Node | Yes |
| GET | `/api/v1/signage/wayfinding/nodes/{node_id}` | Get Wayfinding Node | Yes |

### tech-booking

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/tech-booking` | List My Bookings | Yes |
| POST | `/api/v1/tech-booking` | Create Booking | Yes |
| GET | `/api/v1/tech-booking/availability` | Get Availability |  |
| GET | `/api/v1/tech-booking/history` | Get Booking History | Yes |
| GET | `/api/v1/tech-booking/impact-summary` | Get My Impact Summary | Yes |
| GET | `/api/v1/tech-booking/skill-levels` | List Skill Levels |  |
| GET | `/api/v1/tech-booking/topics` | List Tech Topics |  |
| GET | `/api/v1/tech-booking/volunteer-tutors` | List Volunteer Tutors |  |
| GET | `/api/v1/tech-booking/{booking_id}` | Get Booking Details | Yes |
| PATCH | `/api/v1/tech-booking/{booking_id}` | Update Booking | Yes |
| POST | `/api/v1/tech-booking/{booking_id}/cancel` | Cancel Booking | Yes |
| POST | `/api/v1/tech-booking/{booking_id}/check-in` | Check In | Yes |
| POST | `/api/v1/tech-booking/{booking_id}/follow-up/{follow_up_id}/accept` | Accept Follow Up | Yes |
| POST | `/api/v1/tech-booking/{booking_id}/follow-up/{follow_up_id}/decline` | Decline Follow Up | Yes |
| POST | `/api/v1/tech-booking/{booking_id}/impact-tracking` | Record Impact | Yes |
| POST | `/api/v1/tech-booking/{booking_id}/session-notes` | Add Session Notes | Yes |

---

## Staff & Administration

### Admin Scheduler

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/admin/scheduler/jobs` | List Scheduler Jobs | Yes |
| GET | `/api/v1/admin/scheduler/jobs/{job_id}` | Get Job Info | Yes |
| POST | `/api/v1/admin/scheduler/jobs/{job_id}/run` | Run Job Now | Yes |

### Staff

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/staff/command-search` | Command Search | Yes |

### Staff Knowledge Base

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/staff-knowledge/articles` | Get Knowledge Articles | Yes |
| POST | `/api/v1/staff-knowledge/articles` | Create Knowledge Article | Yes |
| GET | `/api/v1/staff-knowledge/articles/search` | Search Articles | Yes |
| DELETE | `/api/v1/staff-knowledge/articles/{article_id}` | Delete Article | Yes |
| GET | `/api/v1/staff-knowledge/articles/{article_id}` | Get Article | Yes |
| PUT | `/api/v1/staff-knowledge/articles/{article_id}` | Update Article | Yes |
| POST | `/api/v1/staff-knowledge/articles/{article_id}/helpful` | Mark Helpful | Yes |
| GET | `/api/v1/staff-knowledge/bookmarks` | Get User Bookmarks | Yes |
| POST | `/api/v1/staff-knowledge/bookmarks` | Bookmark Article | Yes |
| DELETE | `/api/v1/staff-knowledge/bookmarks/{article_id}` | Remove Bookmark | Yes |
| GET | `/api/v1/staff-knowledge/decision-trees` | Get Decision Trees | Yes |
| POST | `/api/v1/staff-knowledge/decision-trees` | Create Decision Tree | Yes |
| GET | `/api/v1/staff-knowledge/decision-trees/{tree_id}` | Get Decision Tree | Yes |
| PUT | `/api/v1/staff-knowledge/decision-trees/{tree_id}` | Update Decision Tree | Yes |
| GET | `/api/v1/staff-knowledge/flags` | Get Content Flags | Yes |
| POST | `/api/v1/staff-knowledge/flags` | Flag Content | Yes |
| PUT | `/api/v1/staff-knowledge/flags/{flag_id}` | Resolve Content Flag | Yes |
| POST | `/api/v1/staff-knowledge/onboarding-checklists` | Create Onboarding Checklist | Yes |
| GET | `/api/v1/staff-knowledge/onboarding-checklists/user/{user_id}` | Get User Onboarding Checklists | Yes |
| PUT | `/api/v1/staff-knowledge/onboarding-checklists/{checklist_id}` | Update Onboarding Checklist | Yes |
| GET | `/api/v1/staff-knowledge/qa` | Get Qa Questions | Yes |
| POST | `/api/v1/staff-knowledge/qa` | Create Qa Question | Yes |
| POST | `/api/v1/staff-knowledge/qa/{qa_id}/answer` | Answer Qa Question | Yes |
| POST | `/api/v1/staff-knowledge/qa/{qa_id}/upvote` | Upvote Qa Answer | Yes |
| GET | `/api/v1/staff-knowledge/video-tutorials` | Get Video Tutorials | Yes |
| POST | `/api/v1/staff-knowledge/video-tutorials` | Create Video Tutorial | Yes |
| GET | `/api/v1/staff-knowledge/video-tutorials/{video_id}` | Get Video Tutorial | Yes |
| PUT | `/api/v1/staff-knowledge/video-tutorials/{video_id}` | Update Video Tutorial | Yes |

### admin

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/admin/audit-logs` | System audit logs | Yes |
| POST | `/api/v1/admin/cache/evict` | Cache Evict | Yes |
| GET | `/api/v1/admin/cache/keys` | Cache Keys | Yes |
| GET | `/api/v1/admin/cache/stats` | Cache Stats | Yes |
| GET | `/api/v1/admin/dashboard` | Admin dashboard summary stats | Yes |
| GET | `/api/v1/admin/endpoint-stats` | Get endpoint usage statistics | Yes |
| POST | `/api/v1/admin/endpoint-stats/clear` | Clear endpoint statistics | Yes |
| GET | `/api/v1/admin/endpoint-stats/endpoint/{method}/{path}` | Get statistics for a specific endpoint | Yes |
| GET | `/api/v1/admin/endpoint-stats/summary` | Get endpoint statistics summary | Yes |
| GET | `/api/v1/admin/settings` | System settings overview | Yes |

### admin-ai

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/admin/ai/configs` | Get All Configs | Yes |
| GET | `/api/v1/admin/ai/configs/{config_key}` | Get Config | Yes |
| PUT | `/api/v1/admin/ai/configs/{config_key}` | Update Config | Yes |
| POST | `/api/v1/admin/ai/ollama/pull-model` | Pull Ollama Model | Yes |
| GET | `/api/v1/admin/ai/ollama/status` | Get Ollama Status | Yes |
| GET | `/api/v1/admin/ai/stats` | Get Ai Stats | Yes |
| POST | `/api/v1/admin/ai/test-generation` | Test Generation | Yes |

### admin-analytics

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/admin/analytics/sharing-dashboard` | Get social sharing analytics dashboard | Yes |

### admin-monitoring

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/admin/monitoring/app-metrics` | Get application-level metrics for Prometheus scraping | Yes |
| POST | `/api/v1/admin/monitoring/check-moderation-alerts` | Manually trigger moderation alert check | Yes |
| POST | `/api/v1/admin/monitoring/check-privacy-alerts` | Manually trigger privacy alert check | Yes |
| GET | `/api/v1/admin/monitoring/http-405-debug/{method}/{path}` | Get debugging context for 405 endpoint | Yes |
| GET | `/api/v1/admin/monitoring/http-405-health` | Get 405 monitoring system health | Yes |
| GET | `/api/v1/admin/monitoring/http-405-metrics` | Get HTTP 405 error metrics | Yes |
| POST | `/api/v1/admin/monitoring/http-405-test` | Test 405 monitoring (admin only) | Yes |
| GET | `/api/v1/admin/monitoring/http-405-trend` | Get HTTP 405 error trend over time | Yes |
| GET | `/api/v1/admin/monitoring/memory-usage` | Get endpoint memory allocation metrics | Yes |
| POST | `/api/v1/admin/monitoring/moderation-alerts/{alert_id}/resolve` | Resolve a moderation alert | Yes |
| GET | `/api/v1/admin/monitoring/moderation-queue-status` | Get moderation queue status | Yes |
| GET | `/api/v1/admin/monitoring/notification-dlq-status` | Get notification dead letter queue status | Yes |
| GET | `/api/v1/admin/monitoring/privacy-alerts` | Get privacy change alerts | Yes |
| POST | `/api/v1/admin/monitoring/privacy-alerts/{alert_id}/acknowledge` | Acknowledge a privacy alert | Yes |
| POST | `/api/v1/admin/monitoring/send-daily-digest` | Send daily alert digest | Yes |
| GET | `/api/v1/admin/monitoring/system-health` | Get system health status | Yes |
| GET | `/api/v1/admin/monitoring/thresholds` | Get alert thresholds | Yes |
| PUT | `/api/v1/admin/monitoring/thresholds/{threshold_id}` | Update alert threshold | Yes |

### admin-ollama

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/admin/ollama/guardrails` | List Guardrails | Yes |
| POST | `/api/v1/admin/ollama/guardrails` | Create Guardrail | Yes |
| DELETE | `/api/v1/admin/ollama/guardrails/{guardrail_id}` | Delete Guardrail | Yes |
| GET | `/api/v1/admin/ollama/guardrails/{guardrail_id}` | Get Guardrail | Yes |
| PUT | `/api/v1/admin/ollama/guardrails/{guardrail_id}` | Update Guardrail | Yes |
| GET | `/api/v1/admin/ollama/models/allowlist` | List Allowed Models | Yes |
| POST | `/api/v1/admin/ollama/models/allowlist` | Add Model To Allowlist | Yes |
| DELETE | `/api/v1/admin/ollama/models/allowlist/{model_id}` | Remove Model From Allowlist | Yes |
| PUT | `/api/v1/admin/ollama/models/allowlist/{model_id}` | Update Allowed Model | Yes |
| GET | `/api/v1/admin/ollama/tools` | List All Tools | Yes |
| PUT | `/api/v1/admin/ollama/tools/{tool_id}/prompt` | Update Tool Prompt | Yes |
| PUT | `/api/v1/admin/ollama/tools/{tool_id}/toggle` | Toggle Tool | Yes |
| GET | `/api/v1/admin/ollama/usage-limits` | List Usage Limits | Yes |
| POST | `/api/v1/admin/ollama/usage-limits` | Create Usage Limit | Yes |
| DELETE | `/api/v1/admin/ollama/usage-limits/{limit_id}` | Delete Usage Limit | Yes |
| PUT | `/api/v1/admin/ollama/usage-limits/{limit_id}` | Update Usage Limit | Yes |
| GET | `/api/v1/admin/ollama/usage-logs` | List Usage Logs | Yes |
| GET | `/api/v1/admin/ollama/usage-logs/summary` | Usage Logs Summary | Yes |

### admin-onboarding-analytics

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/admin/onboarding/analytics` | Get Onboarding Analytics |  |

### professional-judgment

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/professional-judgment/committees` | List Committees | Yes |
| POST | `/api/v1/professional-judgment/committees` | Create Committee | Yes |
| GET | `/api/v1/professional-judgment/committees/{committee_id}` | Get Committee | Yes |
| PATCH | `/api/v1/professional-judgment/committees/{committee_id}` | Update Committee | Yes |
| POST | `/api/v1/professional-judgment/committees/{committee_id}/join` | Join Committee | Yes |
| POST | `/api/v1/professional-judgment/committees/{committee_id}/leave` | Leave Committee | Yes |
| GET | `/api/v1/professional-judgment/committees/{committee_id}/members` | List Committee Members | Yes |
| GET | `/api/v1/professional-judgment/development/activities` | List My Activities | Yes |
| POST | `/api/v1/professional-judgment/development/activities` | Record Development Activity | Yes |
| PATCH | `/api/v1/professional-judgment/development/activities/{activity_id}` | Update Development Activity | Yes |
| POST | `/api/v1/professional-judgment/development/plans` | Create Development Plan | Yes |
| GET | `/api/v1/professional-judgment/development/plans/me` | Get My Development Plans | Yes |
| GET | `/api/v1/professional-judgment/development/plans/{plan_id}` | Get Development Plan | Yes |
| PATCH | `/api/v1/professional-judgment/development/plans/{plan_id}` | Update Development Plan | Yes |
| GET | `/api/v1/professional-judgment/expertise` | Search Expertise | Yes |
| POST | `/api/v1/professional-judgment/expertise` | Register Expertise | Yes |
| GET | `/api/v1/professional-judgment/expertise/me` | Get My Expertise | Yes |
| PATCH | `/api/v1/professional-judgment/expertise/{expertise_id}` | Update Expertise | Yes |
| GET | `/api/v1/professional-judgment/feedback` | List Policy Feedback | Yes |
| POST | `/api/v1/professional-judgment/feedback` | Submit Policy Feedback | Yes |
| GET | `/api/v1/professional-judgment/feedback/{feedback_id}` | Get Policy Feedback | Yes |
| POST | `/api/v1/professional-judgment/feedback/{feedback_id}/review` | Review Policy Feedback | Yes |
| GET | `/api/v1/professional-judgment/overrides` | List Policy Overrides | Yes |
| POST | `/api/v1/professional-judgment/overrides` | Create Policy Override | Yes |
| GET | `/api/v1/professional-judgment/overrides/{override_id}` | Get Policy Override | Yes |
| PATCH | `/api/v1/professional-judgment/overrides/{override_id}` | Update Policy Override | Yes |
| GET | `/api/v1/professional-judgment/projects` | List Projects | Yes |
| POST | `/api/v1/professional-judgment/projects` | Propose Project | Yes |
| GET | `/api/v1/professional-judgment/projects/{project_id}` | Get Project | Yes |
| PATCH | `/api/v1/professional-judgment/projects/{project_id}` | Update Project | Yes |
| POST | `/api/v1/professional-judgment/projects/{project_id}/approve` | Approve Project | Yes |
| POST | `/api/v1/professional-judgment/recognitions` | Recognize Expertise | Yes |
| GET | `/api/v1/professional-judgment/recognitions/{staff_id}` | Get Staff Recognitions | Yes |

### rubrics

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/rubrics` | List Rubrics | Yes |
| POST | `/api/v1/rubrics` | Create Rubric | Yes |
| GET | `/api/v1/rubrics/categories` | List Rubric Categories |  |
| DELETE | `/api/v1/rubrics/{rubric_id}` | Delete Rubric | Yes |
| GET | `/api/v1/rubrics/{rubric_id}` | Get Rubric | Yes |
| PUT | `/api/v1/rubrics/{rubric_id}` | Update Rubric | Yes |
| GET | `/api/v1/rubrics/{rubric_id}/assessments` | List My Assessments | Yes |
| POST | `/api/v1/rubrics/{rubric_id}/assessments` | Create Assessment | Yes |
| DELETE | `/api/v1/rubrics/{rubric_id}/assessments/{assessment_id}` | Delete Assessment | Yes |
| GET | `/api/v1/rubrics/{rubric_id}/assessments/{assessment_id}` | Get Assessment | Yes |
| PUT | `/api/v1/rubrics/{rubric_id}/assessments/{assessment_id}` | Update Assessment | Yes |
| POST | `/api/v1/rubrics/{rubric_id}/criteria` | Add Criterion | Yes |
| POST | `/api/v1/rubrics/{rubric_id}/criteria/bulk` | Add Criteria Bulk | Yes |
| DELETE | `/api/v1/rubrics/{rubric_id}/criteria/{criterion_id}` | Delete Criterion | Yes |
| PUT | `/api/v1/rubrics/{rubric_id}/criteria/{criterion_id}` | Update Criterion | Yes |
| GET | `/api/v1/rubrics/{rubric_id}/stats` | Get Rubric Stats | Yes |

### staff-analytics

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/analytics` | Analytics Overview | Yes |
| GET | `/api/v1/analytics/circulation/trends` | Get Circulation Trends | Yes |
| GET | `/api/v1/analytics/collection/usage` | Get Collection Usage | Yes |
| GET | `/api/v1/analytics/fines/aging` | Get Fine Aging | Yes |
| GET | `/api/v1/analytics/fines/payment-methods` | Get Payment Methods | Yes |
| GET | `/api/v1/analytics/fines/summary` | Get Fines Summary | Yes |
| GET | `/api/v1/analytics/fines/waived` | Get Waived Fines | Yes |
| GET | `/api/v1/analytics/patrons/stats` | Get Patron Stats | Yes |
| GET | `/api/v1/analytics/popular-items` | Get Popular Items | Yes |

### staff-catalog

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/staff/catalog` | Staff Search Catalog | Yes |
| POST | `/api/v1/staff/catalog` | Staff Create Catalog Item | Yes |
| POST | `/api/v1/staff/catalog/bulk-ai-enrich` | Bulk Ai Enrich | Yes |
| POST | `/api/v1/staff/catalog/bulk-enhance-from-google-books` | Bulk Enhance Catalog From Google Books | Yes |
| GET | `/api/v1/staff/catalog/items` | Staff List Catalog Items | Yes |
| DELETE | `/api/v1/staff/catalog/{item_id}` | Staff Delete Catalog Item | Yes |
| GET | `/api/v1/staff/catalog/{item_id}` | Staff Get Catalog Item | Yes |
| PUT | `/api/v1/staff/catalog/{item_id}` | Staff Update Catalog Item | Yes |
| POST | `/api/v1/staff/catalog/{item_id}/ai-apply-enrichment` | Ai Apply Enrichment | Yes |
| POST | `/api/v1/staff/catalog/{item_id}/ai-generate-description` | Ai Generate Description | Yes |
| POST | `/api/v1/staff/catalog/{item_id}/ai-generate-subjects` | Ai Generate Subjects | Yes |
| POST | `/api/v1/staff/catalog/{item_id}/enhance-from-google-books` | Enhance Catalog Item From Google Books | Yes |
| GET | `/api/v1/staff/catalog/{item_id}/google-books-preview` | Preview Google Books Enhancement | Yes |

### staff-collection-alerts

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/staff/collection-alerts` | Get Collection Alerts | Yes |
| GET | `/api/v1/staff/collection-alerts/summary` | Get Collection Alerts Summary | Yes |
| GET | `/api/v1/staff/collection-alerts/{alert_id}` | Get Collection Alert | Yes |
| POST | `/api/v1/staff/collection-alerts/{alert_id}/dismiss` | Dismiss Collection Alert | Yes |
| POST | `/api/v1/staff/collection-alerts/{alert_id}/resolve` | Resolve Collection Alert | Yes |

### staff-dashboard

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/staff/dashboard/active-patrons` | Get Active Patrons | Yes |
| GET | `/api/v1/staff/dashboard/activity` | Get Dashboard Activity | Yes |
| GET | `/api/v1/staff/dashboard/alerts` | Get System Alerts | Yes |
| GET | `/api/v1/staff/dashboard/busiest-hour` | Get Busiest Hour | Yes |
| GET | `/api/v1/staff/dashboard/circulation` | Get Circulation Snapshot | Yes |
| GET | `/api/v1/staff/dashboard/collection-health` | Get Collection Health | Yes |
| GET | `/api/v1/staff/dashboard/comparison` | Get Comparison Stats | Yes |
| GET | `/api/v1/staff/dashboard/holds-queue` | Get Holds Queue Status | Yes |
| GET | `/api/v1/staff/dashboard/metrics` | Get Complete Metrics | Yes |
| GET | `/api/v1/staff/dashboard/outreach` | Get Outreach Stats | Yes |
| GET | `/api/v1/staff/dashboard/overdue` | Get Overdue Items | Yes |
| GET | `/api/v1/staff/dashboard/popular-items` | Get Popular Items | Yes |
| POST | `/api/v1/staff/dashboard/quick-actions` | Execute Quick Action | Yes |
| GET | `/api/v1/staff/dashboard/stats` | Get Dashboard Stats | Yes |
| GET | `/api/v1/staff/dashboard/stats/enhanced` | Get Enhanced Dashboard Stats | Yes |
| GET | `/api/v1/staff/dashboard/theme-velocity` | Get Theme Velocity | Yes |
| GET | `/api/v1/staff/dashboard/trending` | Get Trending Items | Yes |

### staff-directory

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/staff/directory` | List Staff Directory | Yes |
| GET | `/api/v1/staff/directory/{staff_id}` | Get Staff Member | Yes |

### staff-ebook-curation

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/staff/ebook-curation/collections` | List Collections | Yes |
| POST | `/api/v1/staff/ebook-curation/collections` | Create Collection | Yes |
| DELETE | `/api/v1/staff/ebook-curation/collections/{collection_id}` | Delete Collection | Yes |
| PATCH | `/api/v1/staff/ebook-curation/collections/{collection_id}` | Update Collection | Yes |
| GET | `/api/v1/staff/ebook-curation/collections/{collection_id}/items` | List Collection Items | Yes |
| POST | `/api/v1/staff/ebook-curation/collections/{collection_id}/items` | Add Item To Collection | Yes |
| DELETE | `/api/v1/staff/ebook-curation/collections/{collection_id}/items/{ebook_id}` | Remove Item From Collection | Yes |
| PUT | `/api/v1/staff/ebook-curation/collections/{collection_id}/reorder` | Reorder Collection Items | Yes |
| GET | `/api/v1/staff/ebook-curation/featured` | List Featured Ebooks | Yes |
| POST | `/api/v1/staff/ebook-curation/featured` | Add Featured Ebook | Yes |
| PUT | `/api/v1/staff/ebook-curation/featured/reorder` | Reorder Featured Ebooks | Yes |
| DELETE | `/api/v1/staff/ebook-curation/featured/{featured_id}` | Remove Featured Ebook | Yes |
| PATCH | `/api/v1/staff/ebook-curation/featured/{featured_id}` | Update Featured Ebook | Yes |

### staff-error-recovery

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/staff/error-recovery/checkout/reverse-return` | Reverse Mistaken Return | Yes |
| POST | `/api/v1/staff/error-recovery/checkout/undo` | Undo Accidental Checkout | Yes |
| POST | `/api/v1/staff/error-recovery/confirm-action` | Confirm Destructive Action | Yes |
| POST | `/api/v1/staff/error-recovery/fine/undo-waiver` | Undo Fine Waiver Endpoint | Yes |
| POST | `/api/v1/staff/error-recovery/item/revert-status` | Revert Item Status Change Endpoint | Yes |
| POST | `/api/v1/staff/error-recovery/patron/restore` | Restore Patron Endpoint | Yes |
| POST | `/api/v1/staff/error-recovery/patron/unblock` | Unblock Patron Endpoint | Yes |
| POST | `/api/v1/staff/error-recovery/patron/unsuspend` | Unsuspend Patron Endpoint | Yes |
| GET | `/api/v1/staff/error-recovery/patrons/recoverable` | List Recoverable Patrons Endpoint | Yes |

### staff-makerspace

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/staff/makerspace/certification-types` | Create Certification Type | Yes |
| PUT | `/api/v1/staff/makerspace/certification-types/{type_id}` | Update Certification Type | Yes |
| GET | `/api/v1/staff/makerspace/certifications` | List Certifications | Yes |
| GET | `/api/v1/staff/makerspace/certifications/expiring` | Get Expiring Certifications | Yes |
| POST | `/api/v1/staff/makerspace/certifications/{certification_id}/reinstate` | Reinstate Certification | Yes |
| POST | `/api/v1/staff/makerspace/certifications/{certification_id}/suspend` | Suspend Certification | Yes |
| POST | `/api/v1/staff/makerspace/certifications/{user_id}/certify` | Certify User | Yes |
| GET | `/api/v1/staff/makerspace/consumables` | List Consumables | Yes |
| POST | `/api/v1/staff/makerspace/consumables` | Create Consumable | Yes |
| GET | `/api/v1/staff/makerspace/consumables/low-stock` | Get Low Stock | Yes |
| PUT | `/api/v1/staff/makerspace/consumables/{consumable_id}` | Update Consumable | Yes |
| POST | `/api/v1/staff/makerspace/consumables/{consumable_id}/adjust-stock` | Adjust Consumable Stock | Yes |
| GET | `/api/v1/staff/makerspace/incidents` | List Incidents | Yes |
| POST | `/api/v1/staff/makerspace/incidents` | Create Incident | Yes |
| PUT | `/api/v1/staff/makerspace/incidents/{incident_id}` | Update Incident | Yes |
| POST | `/api/v1/staff/makerspace/incidents/{incident_id}/resolve` | Resolve Incident | Yes |
| GET | `/api/v1/staff/makerspace/jobs` | List Jobs | Yes |
| GET | `/api/v1/staff/makerspace/jobs/queue` | Get Job Queue | Yes |
| POST | `/api/v1/staff/makerspace/jobs/reorder` | Reorder Queue | Yes |
| POST | `/api/v1/staff/makerspace/jobs/{job_id}/complete` | Complete Job | Yes |
| POST | `/api/v1/staff/makerspace/jobs/{job_id}/fail` | Fail Job | Yes |
| POST | `/api/v1/staff/makerspace/jobs/{job_id}/pickup` | Mark Picked Up | Yes |
| POST | `/api/v1/staff/makerspace/jobs/{job_id}/ready-pickup` | Mark Ready Pickup | Yes |
| POST | `/api/v1/staff/makerspace/jobs/{job_id}/review` | Review Job | Yes |
| POST | `/api/v1/staff/makerspace/jobs/{job_id}/start` | Start Job | Yes |
| GET | `/api/v1/staff/makerspace/maintenance` | List Maintenance | Yes |
| POST | `/api/v1/staff/makerspace/maintenance` | Schedule Maintenance | Yes |
| GET | `/api/v1/staff/makerspace/maintenance/overdue` | Get Overdue Maintenance | Yes |
| GET | `/api/v1/staff/makerspace/maintenance/upcoming` | Get Upcoming Maintenance | Yes |
| POST | `/api/v1/staff/makerspace/maintenance/{maintenance_id}/complete` | Complete Maintenance | Yes |
| POST | `/api/v1/staff/makerspace/maintenance/{maintenance_id}/start` | Start Maintenance | Yes |
| POST | `/api/v1/staff/makerspace/payments` | Create Payment | Yes |
| POST | `/api/v1/staff/makerspace/payments/{payment_id}/refund` | Refund Payment | Yes |
| GET | `/api/v1/staff/makerspace/reports/incidents` | Get Incident Report | Yes |
| GET | `/api/v1/staff/makerspace/reports/popular-equipment` | Get Popular Equipment Report | Yes |
| GET | `/api/v1/staff/makerspace/reports/revenue` | Get Revenue Report | Yes |
| GET | `/api/v1/staff/makerspace/reports/utilization` | Get Utilization Report | Yes |
| GET | `/api/v1/staff/makerspace/reservations` | List Reservations | Yes |
| POST | `/api/v1/staff/makerspace/reservations/{reservation_id}/approve` | Approve Reservation | Yes |
| POST | `/api/v1/staff/makerspace/reservations/{reservation_id}/check-in` | Check In Reservation | Yes |
| POST | `/api/v1/staff/makerspace/reservations/{reservation_id}/check-out` | Check Out Reservation | Yes |
| POST | `/api/v1/staff/makerspace/reservations/{reservation_id}/no-show` | Mark No Show | Yes |
| GET | `/api/v1/staff/makerspace/resources` | List All Resources | Yes |
| POST | `/api/v1/staff/makerspace/resources` | Create Resource | Yes |
| PUT | `/api/v1/staff/makerspace/resources/{resource_id}` | Update Resource | Yes |
| PATCH | `/api/v1/staff/makerspace/resources/{resource_id}/status` | Update Resource Status | Yes |

### staff-medical-emergencies

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/staff/aed-locations` | Get Aed Locations Endpoint | Yes |
| GET | `/api/v1/staff/first-aid-kit-locations` | Get First Aid Kit Locations Endpoint | Yes |
| POST | `/api/v1/staff/medical-emergency` | Trigger Medical Emergency | Yes |
| GET | `/api/v1/staff/medical-emergency/active` | List Active Emergencies | Yes |
| POST | `/api/v1/staff/medical-emergency/{alert_id}/call-911` | Call 911 For Emergency | Yes |
| POST | `/api/v1/staff/medical-emergency/{alert_id}/record-aed-usage` | Record Aed Deployed | Yes |
| POST | `/api/v1/staff/medical-emergency/{alert_id}/resolve` | Resolve Emergency | Yes |
| GET | `/api/v1/staff/medical-emergency/{alert_id}/response-package` | Get Emergency Response Package | Yes |
| GET | `/api/v1/staff/medical-training/staff` | Get Trained Staff | Yes |

### staff-message-board

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/staff/message-board` | List Posts | Yes |
| POST | `/api/v1/staff/message-board` | Create Post | Yes |
| GET | `/api/v1/staff/message-board/categories` | List Categories | Yes |
| DELETE | `/api/v1/staff/message-board/{post_id}` | Delete Post | Yes |
| GET | `/api/v1/staff/message-board/{post_id}` | Get Post | Yes |
| PUT | `/api/v1/staff/message-board/{post_id}` | Update Post | Yes |
| POST | `/api/v1/staff/message-board/{post_id}/replies` | Create Reply | Yes |
| DELETE | `/api/v1/staff/message-board/{post_id}/replies/{reply_id}` | Delete Reply | Yes |
| PUT | `/api/v1/staff/message-board/{post_id}/replies/{reply_id}` | Update Reply | Yes |

### staff-outreach

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/staff/outreach/audit/partner-engagement` | Get Partner Engagement Audit | Yes |
| GET | `/api/v1/staff/outreach/audit/visit-completion-rate` | Get Visit Completion Audit | Yes |
| GET | `/api/v1/staff/outreach/bulk-checkouts/bulk-extend` | Get Bulk Checkouts Bulk Extend Status | Yes |
| POST | `/api/v1/staff/outreach/bulk-checkouts/bulk-extend` | Bulk Extend Due Dates | Yes |
| GET | `/api/v1/staff/outreach/deposits/bulk-forfeit` | Get Deposits Bulk Forfeit Status | Yes |
| POST | `/api/v1/staff/outreach/deposits/bulk-forfeit` | Bulk Forfeit Deposits | Yes |
| GET | `/api/v1/staff/outreach/export/bulk-checkouts` | Export Bulk Checkouts Csv | Yes |
| GET | `/api/v1/staff/outreach/export/deposits` | Export Deposits Csv | Yes |
| GET | `/api/v1/staff/outreach/export/institutional-cards` | Export Institutional Cards Csv | Yes |
| GET | `/api/v1/staff/outreach/export/partners` | Export Partners Csv | Yes |
| GET | `/api/v1/staff/outreach/export/visits` | Export Visits Csv | Yes |
| GET | `/api/v1/staff/outreach/notification-logs` | List Notification Logs | Yes |
| GET | `/api/v1/staff/outreach/notification-logs/stats` | Get Notification Stats | Yes |
| GET | `/api/v1/staff/outreach/notification-templates` | List Notification Templates | Yes |
| POST | `/api/v1/staff/outreach/notification-templates` | Create Notification Template | Yes |
| POST | `/api/v1/staff/outreach/notification-templates/preview` | Preview Notification | Yes |
| POST | `/api/v1/staff/outreach/partners/bulk-status-update` | Bulk Update Partner Status | Yes |
| GET | `/api/v1/staff/outreach/reports/deposit-summary` | Get Deposit Summary | Yes |
| GET | `/api/v1/staff/outreach/reports/overdue-summary` | Get Overdue Summary | Yes |
| GET | `/api/v1/staff/outreach/reports/partner-activity` | Get Partner Activity Report | Yes |
| POST | `/api/v1/staff/outreach/statistics/regenerate` | Regenerate Statistics | Yes |
| POST | `/api/v1/staff/outreach/visits/bulk-cancel` | Bulk Cancel Visits | Yes |

### staff-patron-account

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/staff/patron/{patron_id}/account` | Staff Get Account Balance | Yes |
| POST | `/api/v1/staff/patron/{patron_id}/deposit` | Staff Deposit | Yes |
| POST | `/api/v1/staff/patron/{patron_id}/refund` | Staff Refund | Yes |
| GET | `/api/v1/staff/patron/{patron_id}/transactions` | Staff Get Transactions | Yes |
| POST | `/api/v1/staff/patrons/merge` | Merge Patron Records | Yes |
| GET | `/api/v1/staff/patrons/merge-audit/{audit_id}` | Get Merge Audit Details | Yes |
| POST | `/api/v1/staff/patrons/merge/preview` | Preview Patron Merge | Yes |
| GET | `/api/v1/staff/patrons/{patron_id}/card` | Get Library Card Data | Yes |
| POST | `/api/v1/staff/patrons/{patron_id}/card-printed` | Log Card Printed | Yes |
| GET | `/api/v1/staff/patrons/{patron_id}/duplicates` | Find Duplicate Patrons | Yes |
| PUT | `/api/v1/staff/patrons/{patron_id}/estate-contact` | Update Estate Contact | Yes |
| GET | `/api/v1/staff/patrons/{patron_id}/estate-outstanding` | Get Estate Outstanding Items | Yes |
| POST | `/api/v1/staff/patrons/{patron_id}/estate-resolved` | Mark Estate Resolved | Yes |
| POST | `/api/v1/staff/patrons/{patron_id}/mark-deceased` | Mark Patron Deceased | Yes |
| GET | `/api/v1/staff/patrons/{patron_id}/merge-history` | Get Patron Merge History | Yes |
| GET | `/api/v1/staff/patrons/{patron_id}/password-info` | Get Patron Password Info | Yes |
| POST | `/api/v1/staff/patrons/{patron_id}/reset-password` | Reset Patron Password | Yes |
| GET | `/api/v1/staff/patrons/{patron_id}/settings` | Get Patron Account Settings | Yes |
| PUT | `/api/v1/staff/patrons/{patron_id}/settings` | Update Patron Account Settings | Yes |

### staff-patron-operations

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/staff/patrons` | List Patrons | Yes |
| GET | `/api/v1/staff/patrons/config/approval-statuses` | Get Approval Statuses | Yes |
| GET | `/api/v1/staff/patrons/statistics` | Get Patron Statistics | Yes |
| GET | `/api/v1/staff/patrons/status-filters` | Get Patron Status Filters | Yes |
| GET | `/api/v1/staff/patrons/{patron_id}` | Get Patron Detail | Yes |
| PUT | `/api/v1/staff/patrons/{patron_id}` | Update Patron | Yes |
| GET | `/api/v1/staff/patrons/{patron_id}/context-card` | Get Patron Context Card | Yes |
| GET | `/api/v1/staff/patrons/{patron_id}/fraud-alerts` | Get Patron Fraud Alerts | Yes |
| POST | `/api/v1/staff/patrons/{patron_id}/report-stolen-card` | Report Stolen Card | Yes |

### staff-patron-profile-edit

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| PUT | `/api/v1/staff/patrons/{patron_id}/profile` | Staff Edit Patron Profile | Yes |
| GET | `/api/v1/staff/patrons/{patron_id}/reading-minutes` | Staff Get Reading Minutes | Yes |
| POST | `/api/v1/staff/patrons/{patron_id}/reading-minutes/add` | Staff Add Reading Minutes Owed | Yes |
| POST | `/api/v1/staff/patrons/{patron_id}/reading-minutes/log` | Staff Log Reading Minutes | Yes |

### staff-patrons

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/staff` | List Staff | Yes |
| POST | `/api/v1/staff/checkin-barcode` | Staff Checkin By Barcode | Yes |
| POST | `/api/v1/staff/patrons/bulk-block` | Bulk Block Patrons | Yes |
| POST | `/api/v1/staff/patrons/bulk-notify` | Bulk Send Notification | Yes |
| POST | `/api/v1/staff/patrons/bulk-waive-fines` | Bulk Waive Fines | Yes |
| GET | `/api/v1/staff/patrons/export` | Export Patrons | Yes |
| GET | `/api/v1/staff/patrons/{patron_id}/activity` | Get Patron Activity | Yes |
| POST | `/api/v1/staff/patrons/{patron_id}/block` | Block Unblock Patron | Yes |
| GET | `/api/v1/staff/patrons/{patron_id}/checkouts` | Get Patron Checkouts | Yes |
| GET | `/api/v1/staff/patrons/{patron_id}/family` | Get Patron Family | Yes |
| GET | `/api/v1/staff/patrons/{patron_id}/holds` | Get Patron Holds | Yes |
| DELETE | `/api/v1/staff/patrons/{patron_id}/photo` | Delete Patron Photo | Yes |
| POST | `/api/v1/staff/patrons/{patron_id}/photo` | Upload Patron Photo | Yes |
| POST | `/api/v1/staff/patrons/{patron_id}/place-hold` | Place Hold For Patron | Yes |
| POST | `/api/v1/staff/patrons/{patron_id}/quick-checkout` | Quick Checkout For Patron | Yes |
| POST | `/api/v1/staff/patrons/{patron_id}/renew-all` | Renew All Eligible For Patron | Yes |
| POST | `/api/v1/staff/patrons/{patron_id}/return-all` | Return All For Patron | Yes |
| POST | `/api/v1/staff/patrons/{patron_id}/status` | Update Patron Status | Yes |
| GET | `/api/v1/staff/{staff_id}` | Get Staff Member | Yes |

### staff-picks

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/staff/picks` | Get Staff Picks Lists | Yes |
| POST | `/api/v1/staff/picks` | Create Staff Picks List | Yes |
| GET | `/api/v1/staff/picks/public/lists` | Get Public Staff Picks Lists |  |
| GET | `/api/v1/staff/picks/public/{list_id}` | Get Public Staff Picks List |  |
| DELETE | `/api/v1/staff/picks/{list_id}` | Delete Staff Picks List | Yes |
| GET | `/api/v1/staff/picks/{list_id}` | Get Staff Picks List | Yes |
| PUT | `/api/v1/staff/picks/{list_id}` | Update Staff Picks List | Yes |
| POST | `/api/v1/staff/picks/{list_id}/items` | Add Item To Picks List | Yes |
| DELETE | `/api/v1/staff/picks/{list_id}/items/{item_id}` | Remove Item From Picks List | Yes |

### staff-positivity

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/staff/positivity` | List Positivity Entries | Yes |
| POST | `/api/v1/staff/positivity` | Create Positivity Entry | Yes |
| GET | `/api/v1/staff/positivity/advocacy` | Get Advocacy Entries | Yes |
| GET | `/api/v1/staff/positivity/digest` | Get Positivity Digest | Yes |
| GET | `/api/v1/staff/positivity/moderation` | Get Moderation Queue | Yes |
| DELETE | `/api/v1/staff/positivity/{entry_id}` | Delete Positivity Entry | Yes |
| GET | `/api/v1/staff/positivity/{entry_id}` | Get Positivity Entry | Yes |
| PATCH | `/api/v1/staff/positivity/{entry_id}/flag` | Toggle Advocacy Flag | Yes |
| PATCH | `/api/v1/staff/positivity/{entry_id}/moderate` | Moderate Entry | Yes |

### staff-print-notices

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/staff/print-notices/batches` | List Batches | Yes |
| POST | `/api/v1/staff/print-notices/batches` | Create Batch | Yes |
| GET | `/api/v1/staff/print-notices/batches/{batch_id}` | Get Batch | Yes |
| GET | `/api/v1/staff/print-notices/batches/{batch_id}/add-notices` | Check Batch Can Add Notices | Yes |
| POST | `/api/v1/staff/print-notices/batches/{batch_id}/add-notices` | Add Notices To Batch | Yes |
| GET | `/api/v1/staff/print-notices/batches/{batch_id}/add-pending` | Check Pending Notices | Yes |
| POST | `/api/v1/staff/print-notices/batches/{batch_id}/add-pending` | Add All Pending To Batch | Yes |
| GET | `/api/v1/staff/print-notices/batches/{batch_id}/close` | Check Batch Closeable | Yes |
| POST | `/api/v1/staff/print-notices/batches/{batch_id}/close` | Close Batch | Yes |
| GET | `/api/v1/staff/print-notices/batches/{batch_id}/generate-pdfs` | Check Batch Pdf Status | Yes |
| POST | `/api/v1/staff/print-notices/batches/{batch_id}/generate-pdfs` | Generate Batch Pdfs | Yes |
| GET | `/api/v1/staff/print-notices/batches/{batch_id}/manifest` | Get Batch Manifest | Yes |
| GET | `/api/v1/staff/print-notices/batches/{batch_id}/mark-mailed` | Check Batch Mail Status | Yes |
| POST | `/api/v1/staff/print-notices/batches/{batch_id}/mark-mailed` | Mark Batch Mailed | Yes |
| GET | `/api/v1/staff/print-notices/batches/{batch_id}/mark-printed` | Check Batch Print Status | Yes |
| POST | `/api/v1/staff/print-notices/batches/{batch_id}/mark-printed` | Mark Batch Printed | Yes |
| GET | `/api/v1/staff/print-notices/batches/{batch_id}/merge` | Check Batch Merge Status | Yes |
| POST | `/api/v1/staff/print-notices/batches/{batch_id}/merge` | Merge Batch Notices | Yes |
| GET | `/api/v1/staff/print-notices/cost-config` | Get Cost Config | Yes |
| POST | `/api/v1/staff/print-notices/cost-config` | Update Cost Config | Yes |
| GET | `/api/v1/staff/print-notices/cost-summary` | Get Cost Summary | Yes |
| GET | `/api/v1/staff/print-notices/dashboard-stats` | Get Print Notice Dashboard Stats | Yes |
| GET | `/api/v1/staff/print-notices/history` | Get Notice History | Yes |
| GET | `/api/v1/staff/print-notices/notices` | List Notices | Yes |
| POST | `/api/v1/staff/print-notices/notices/account-expiring` | Create Account Expiring Notice | Yes |
| POST | `/api/v1/staff/print-notices/notices/bulk-returned` | Mark Notices Bulk Returned | Yes |
| POST | `/api/v1/staff/print-notices/notices/fine` | Create Fine Notice | Yes |
| POST | `/api/v1/staff/print-notices/notices/hold-ready` | Create Hold Ready Notice | Yes |
| POST | `/api/v1/staff/print-notices/notices/overdue` | Create Overdue Notice | Yes |
| GET | `/api/v1/staff/print-notices/notices/{notice_id}` | Get Notice | Yes |
| GET | `/api/v1/staff/print-notices/notices/{notice_id}/pdf` | Get Notice Pdf | Yes |
| POST | `/api/v1/staff/print-notices/notices/{notice_id}/returned` | Mark Notice Returned | Yes |
| GET | `/api/v1/staff/print-notices/patrons-requiring-print` | Get Patrons Requiring Print Notices | Yes |
| PUT | `/api/v1/staff/print-notices/patrons/{patron_id}/address-status` | Update Patron Address Status | Yes |
| PUT | `/api/v1/staff/print-notices/patrons/{patron_id}/notice-preference` | Update Patron Notice Preference | Yes |
| POST | `/api/v1/staff/print-notices/validate-address` | Validate Patron Address | Yes |

### staff-reports

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/staff/reports/circulation` | Get Circulation Report | Yes |
| GET | `/api/v1/staff/reports/popular` | Get Popular Items | Yes |

### staff-room-bookings

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/staff/rooms/bookings/pending` | List Pending Bookings | Yes |
| POST | `/api/v1/staff/rooms/bookings/{booking_id}/approve` | Approve Booking | Yes |
| POST | `/api/v1/staff/rooms/bookings/{booking_id}/deny` | Deny Booking | Yes |

### staff-rooms

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/staff/rooms` | List All Rooms | Yes |
| POST | `/api/v1/staff/rooms` | Create Room | Yes |
| GET | `/api/v1/staff/rooms/equipment` | List All Equipment | Yes |
| POST | `/api/v1/staff/rooms/equipment` | Create Equipment | Yes |
| GET | `/api/v1/staff/rooms/equipment/{equipment_id}` | Get Equipment  Equipment Id  | Yes |
| PUT | `/api/v1/staff/rooms/equipment/{equipment_id}` | Update Equipment | Yes |
| GET | `/api/v1/staff/rooms/reports/no-shows` | Get No Show Report | Yes |
| GET | `/api/v1/staff/rooms/reports/popular-times` | Get Popular Times Report | Yes |
| GET | `/api/v1/staff/rooms/reports/utilization` | Get Utilization Report | Yes |
| GET | `/api/v1/staff/rooms/reservations/all` | List All Reservations | Yes |
| POST | `/api/v1/staff/rooms/reservations/override` | Create Override Booking | Yes |
| GET | `/api/v1/staff/rooms/reservations/pending` | List Pending Reservations | Yes |
| GET | `/api/v1/staff/rooms/reservations/{reservation_id}` | Get Reservation Details | Yes |
| POST | `/api/v1/staff/rooms/reservations/{reservation_id}/approve` | Approve Reservation | Yes |
| POST | `/api/v1/staff/rooms/reservations/{reservation_id}/cancel` | Staff Cancel Reservation | Yes |
| POST | `/api/v1/staff/rooms/reservations/{reservation_id}/check-in` | Staff Check In Patron | Yes |
| DELETE | `/api/v1/staff/rooms/{room_id}` | Deactivate Room | Yes |
| GET | `/api/v1/staff/rooms/{room_id}` | Get Room Details | Yes |
| PUT | `/api/v1/staff/rooms/{room_id}` | Update Room | Yes |
| POST | `/api/v1/staff/rooms/{room_id}/activate` | Activate Room | Yes |

### staff-safety

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/staff/incident-patterns` | Get Incident Patterns | Yes |
| POST | `/api/v1/staff/incident-report` | File Incident Report | Yes |
| GET | `/api/v1/staff/incident-reports` | Get Incident Reports | Yes |
| GET | `/api/v1/staff/incident-reports/{report_id}` | Get Incident Report | Yes |
| POST | `/api/v1/staff/panic-alert` | Activate Panic Alert | Yes |
| GET | `/api/v1/staff/panic-alerts` | Get Panic Alerts | Yes |
| GET | `/api/v1/staff/policies/no-retaliation` | Get Retaliation Policies | Yes |
| GET | `/api/v1/staff/safety-system/status` | Safety System Status | Yes |
| GET | `/api/v1/staff/support-resources` | Get Support Resources | Yes |

### staff-search

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/staff/search/recent` | Get Recent Search List | Yes |
| GET | `/api/v1/staff/search/unified` | Unified Search | Yes |

### staff-tech-booking

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/staff/tech-booking/admin/mark-no-shows` | Trigger No Show Detection | Yes |
| POST | `/api/v1/staff/tech-booking/admin/send-reminders` | Trigger Reminders | Yes |
| GET | `/api/v1/staff/tech-booking/bookings` | List All Bookings | Yes |
| PATCH | `/api/v1/staff/tech-booking/bookings/{booking_id}` | Assign Staff To Booking | Yes |
| POST | `/api/v1/staff/tech-booking/bookings/{booking_id}/complete` | Complete Session | Yes |
| POST | `/api/v1/staff/tech-booking/bookings/{booking_id}/follow-up` | Create Follow Up | Yes |
| POST | `/api/v1/staff/tech-booking/bookings/{booking_id}/resources` | Add Resource Handout | Yes |
| POST | `/api/v1/staff/tech-booking/bookings/{booking_id}/send-resources` | Send Resources To Patron | Yes |
| GET | `/api/v1/staff/tech-booking/my-bookings` | List My Assigned Bookings | Yes |
| GET | `/api/v1/staff/tech-booking/patron/{patron_id}/history` | Get Patron History | Yes |
| GET | `/api/v1/staff/tech-booking/patron/{patron_id}/impact` | Get Patron Impact | Yes |
| POST | `/api/v1/staff/tech-booking/staff` | Register Staff Expertise | Yes |
| GET | `/api/v1/staff/tech-booking/staff/me` | Get My Expertise | Yes |
| PATCH | `/api/v1/staff/tech-booking/staff/{staff_id}` | Update Staff Expertise | Yes |
| GET | `/api/v1/staff/tech-booking/stats/staff-workload` | Get Staff Workload | Yes |
| GET | `/api/v1/staff/tech-booking/volunteer-tutors` | List Volunteer Tutors | Yes |
| POST | `/api/v1/staff/tech-booking/volunteer-tutors` | Register Volunteer Tutor | Yes |
| PATCH | `/api/v1/staff/tech-booking/volunteer-tutors/{tutor_id}` | Update Volunteer Tutor | Yes |
| POST | `/api/v1/staff/tech-booking/volunteer-tutors/{tutor_id}/approve` | Approve Volunteer Tutor | Yes |

### staff-training

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/staff/training/config/lesson-types` | Get Lesson Types | Yes |
| GET | `/api/v1/staff/training/config/rating-scales` | Get Rating Scales | Yes |
| GET | `/api/v1/staff/training/modules` | Get Training Modules | Yes |

### training

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/training/skills` | List Skills | Yes |
| POST | `/api/v1/training/skills` | Create Skill | Yes |
| GET | `/api/v1/training/skills/gap-analysis` | Get Skill Gap Analysis | Yes |
| DELETE | `/api/v1/training/skills/{skill_id}` | Delete Skill | Yes |
| GET | `/api/v1/training/skills/{skill_id}` | Get Skill | Yes |
| PUT | `/api/v1/training/skills/{skill_id}` | Update Skill | Yes |
| GET | `/api/v1/training/skills/{skill_id}/questions` | Get Skill Questions | Yes |
| POST | `/api/v1/training/skills/{skill_id}/questions` | Add Skill Question | Yes |
| POST | `/api/v1/training/skills/{skill_id}/questions/reorder` | Reorder Skill Questions | Yes |
| DELETE | `/api/v1/training/skills/{skill_id}/questions/{question_id}` | Delete Skill Question | Yes |
| GET | `/api/v1/training/skills/{skill_id}/users` | Get Skill Users | Yes |

### users

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/users` | List Users | Yes |
| POST | `/api/v1/users` | Create User | Yes |
| GET | `/api/v1/users/bulk-activate` | Get Bulk Activate Status | Yes |
| POST | `/api/v1/users/bulk-activate` | Bulk Activate Users | Yes |
| GET | `/api/v1/users/bulk-deactivate` | Get Bulk Deactivate Status | Yes |
| POST | `/api/v1/users/bulk-deactivate` | Bulk Deactivate Users | Yes |
| GET | `/api/v1/users/bulk-delete` | Get Bulk Delete Status | Yes |
| POST | `/api/v1/users/bulk-delete` | Bulk Delete Users | Yes |
| GET | `/api/v1/users/bulk-lock` | Get Bulk Lock Status | Yes |
| POST | `/api/v1/users/bulk-lock` | Bulk Lock Users | Yes |
| GET | `/api/v1/users/bulk-unlock` | Get Bulk Unlock Status | Yes |
| POST | `/api/v1/users/bulk-unlock` | Bulk Unlock Users | Yes |
| GET | `/api/v1/users/export` | Export Users Csv | Yes |
| GET | `/api/v1/users/me` | Get Current User Profile | Yes |
| GET | `/api/v1/users/stats` | Get User Stats | Yes |
| DELETE | `/api/v1/users/{user_id}` | Deactivate User | Yes |
| GET | `/api/v1/users/{user_id}` | Get User | Yes |
| PUT | `/api/v1/users/{user_id}` | Update User | Yes |
| POST | `/api/v1/users/{user_id}/lock` | Lock User | Yes |
| POST | `/api/v1/users/{user_id}/reset-password` | Admin Reset Password | Yes |
| POST | `/api/v1/users/{user_id}/unlock` | Unlock User | Yes |

---

## HR & Scheduling

### Work Relationships

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/work-relationships/` | Create work relationship | Yes |
| GET | `/api/v1/work-relationships/discovery/{series_name}` | Cross-format discovery |  |
| POST | `/api/v1/work-relationships/suggestions` | Create format suggestion | Yes |
| GET | `/api/v1/work-relationships/work/{work_id}/all-formats` | Get all formats of work |  |
| GET | `/api/v1/work-relationships/work/{work_id}/related` | Get related works |  |
| GET | `/api/v1/work-relationships/work/{work_id}/suggestions` | Get format suggestions |  |
| DELETE | `/api/v1/work-relationships/{relationship_id}` | Delete work relationship | Yes |
| GET | `/api/v1/work-relationships/{relationship_id}` | Get work relationship |  |
| PUT | `/api/v1/work-relationships/{relationship_id}` | Update work relationship | Yes |

### end-of-day

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/end-of-day/quick-close` | Quick Close | Yes |
| GET | `/api/v1/end-of-day/sessions` | List Sessions | Yes |
| POST | `/api/v1/end-of-day/sessions` | Create Closing Session | Yes |
| GET | `/api/v1/end-of-day/sessions/{session_id}` | Get Session | Yes |
| POST | `/api/v1/end-of-day/sessions/{session_id}/complete` | Complete Session | Yes |
| POST | `/api/v1/end-of-day/sessions/{session_id}/schedule-logout` | Schedule Auto Logout | Yes |
| GET | `/api/v1/end-of-day/statistics` | List Statistics | Yes |
| GET | `/api/v1/end-of-day/statistics/{date_str}/{branch_location}` | Get Statistics | Yes |
| GET | `/api/v1/end-of-day/tasks/{task_id}` | Get Task | Yes |
| POST | `/api/v1/end-of-day/tasks/{task_id}/execute` | Execute Task | Yes |
| POST | `/api/v1/end-of-day/tasks/{task_id}/retry` | Retry Task | Yes |
| POST | `/api/v1/end-of-day/tasks/{task_id}/skip` | Skip Task | Yes |

### fair-scheduling

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/fair-scheduling/callout` | Create Callout | Yes |
| GET | `/api/v1/fair-scheduling/callout/open` | Get Open Callouts | Yes |
| POST | `/api/v1/fair-scheduling/callout/{request_id}/assign` | Assign Callout Coverage | Yes |
| GET | `/api/v1/fair-scheduling/callout/{request_id}/candidates` | Get Coverage Candidates | Yes |
| POST | `/api/v1/fair-scheduling/callout/{request_id}/respond` | Respond To Callout | Yes |
| GET | `/api/v1/fair-scheduling/dashboard` | Get Fair Scheduling Dashboard | Yes |
| GET | `/api/v1/fair-scheduling/explanations/staff/{staff_id}` | Get Staff Schedule Explanation | Yes |
| GET | `/api/v1/fair-scheduling/explanations/{generation_id}` | Get Schedule Explanations | Yes |
| GET | `/api/v1/fair-scheduling/fatigue/team/{branch_id}` | Get Team Fatigue | Yes |
| GET | `/api/v1/fair-scheduling/fatigue/{staff_id}` | Get Staff Fatigue | Yes |
| GET | `/api/v1/fair-scheduling/fatigue/{staff_id}/history` | Get Fatigue History | Yes |
| POST | `/api/v1/fair-scheduling/generate` | Generate Schedule | Yes |
| GET | `/api/v1/fair-scheduling/generations` | List Generations | Yes |
| GET | `/api/v1/fair-scheduling/generations/{generation_id}` | Get Generation | Yes |
| POST | `/api/v1/fair-scheduling/generations/{generation_id}/publish` | Publish Schedule | Yes |
| POST | `/api/v1/fair-scheduling/payroll/approve` | Approve Payroll | Yes |
| POST | `/api/v1/fair-scheduling/payroll/export` | Export Payroll | Yes |
| POST | `/api/v1/fair-scheduling/payroll/generate` | Generate Payroll | Yes |
| GET | `/api/v1/fair-scheduling/payroll/summary` | Get Payroll Summary | Yes |
| POST | `/api/v1/fair-scheduling/preferences/learn` | Learn Staff Preferences | Yes |
| GET | `/api/v1/fair-scheduling/preferences/learned/{staff_id}` | Get Learned Preferences | Yes |
| POST | `/api/v1/fair-scheduling/preferences/{preference_id}/confirm` | Confirm Learned Preference | Yes |
| POST | `/api/v1/fair-scheduling/profiles` | Create Scheduling Profile | Yes |
| GET | `/api/v1/fair-scheduling/profiles/{staff_id}` | Get Scheduling Profile | Yes |
| PUT | `/api/v1/fair-scheduling/profiles/{staff_id}` | Update Scheduling Profile | Yes |

### intelligent-scheduling

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/scheduling/intelligent` | Intelligent Schedule | Yes |

### pto

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/pto/balance` | Get Pto Balance | Yes |
| GET | `/api/v1/pto/calendar` | Get Pto Calendar | Yes |
| GET | `/api/v1/pto/conflicts` | Check Pto Conflicts | Yes |
| GET | `/api/v1/pto/reminders` | Get Pto Reminders | Yes |
| GET | `/api/v1/pto/requests` | List Pto Requests | Yes |
| POST | `/api/v1/pto/requests` | Create Pto Request | Yes |
| DELETE | `/api/v1/pto/requests/{request_id}` | Cancel Pto Request | Yes |
| GET | `/api/v1/pto/requests/{request_id}` | Get Pto Request | Yes |
| PUT | `/api/v1/pto/requests/{request_id}` | Update Pto Request | Yes |
| POST | `/api/v1/pto/requests/{request_id}/approve` | Approve Pto Request | Yes |
| POST | `/api/v1/pto/requests/{request_id}/celebrate` | Celebrate Vacation | Yes |
| GET | `/api/v1/pto/requests/{request_id}/delegation` | Get Delegation Info | Yes |
| POST | `/api/v1/pto/requests/{request_id}/deny` | Deny Pto Request | Yes |
| GET | `/api/v1/pto/requests/{request_id}/inbox-return` | Get Inbox Return Schedule | Yes |
| GET | `/api/v1/pto/team-coverage` | Get Team Coverage | Yes |
| GET | `/api/v1/pto/upcoming` | Get Upcoming Pto | Yes |

### pto-promotion

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/pto-promotion/batch-send-reminders` | Batch Send Reminders | Yes |
| POST | `/api/v1/pto-promotion/create-celebration/{request_id}` | Create Celebration | Yes |
| GET | `/api/v1/pto-promotion/dashboard` | Get Promotion Dashboard | Yes |
| POST | `/api/v1/pto-promotion/enable-auto-delegation/{request_id}` | Enable Auto Delegation | Yes |
| GET | `/api/v1/pto-promotion/gradual-return/{request_id}` | Get Gradual Return | Yes |
| GET | `/api/v1/pto-promotion/pre-vacation-triage/{request_id}` | Get Pre Vacation Triage | Yes |
| POST | `/api/v1/pto-promotion/send-balance-reminder` | Send Balance Reminder | Yes |
| POST | `/api/v1/pto-promotion/send-coverage-manageable` | Send Coverage Manageable | Yes |
| POST | `/api/v1/pto-promotion/send-no-guilt` | Send No Guilt Message | Yes |
| POST | `/api/v1/pto-promotion/send-planning-encouragement` | Send Planning Encouragement | Yes |
| POST | `/api/v1/pto-promotion/send-strength-message` | Send Strength Message | Yes |
| POST | `/api/v1/pto-promotion/send-welcome-back/{request_id}` | Send Welcome Back | Yes |

### shift-swap

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/shift-swap/claims` | Claim Shift | Yes |
| POST | `/api/v1/shift-swap/claims/{claim_id}/approve` | Approve Claim | Yes |
| POST | `/api/v1/shift-swap/claims/{claim_id}/reject` | Reject Claim | Yes |
| GET | `/api/v1/shift-swap/dashboard` | Get Dashboard | Yes |
| GET | `/api/v1/shift-swap/listings` | Get Listings | Yes |
| POST | `/api/v1/shift-swap/listings` | Create Listing | Yes |
| GET | `/api/v1/shift-swap/listings/{listing_id}` | Get Listing | Yes |
| PUT | `/api/v1/shift-swap/listings/{listing_id}` | Update Listing | Yes |
| GET | `/api/v1/shift-swap/listings/{listing_id}/claims` | Get Listing Claims | Yes |
| POST | `/api/v1/shift-swap/listings/{listing_id}/withdraw` | Withdraw Listing | Yes |
| GET | `/api/v1/shift-swap/matches` | Get My Matches | Yes |
| POST | `/api/v1/shift-swap/matches/run` | Run Matching | Yes |
| POST | `/api/v1/shift-swap/matches/{match_id}/accept` | Accept Match | Yes |
| POST | `/api/v1/shift-swap/matches/{match_id}/reject` | Reject Match | Yes |
| GET | `/api/v1/shift-swap/notifications` | Get Notifications | Yes |
| PUT | `/api/v1/shift-swap/notifications/{notification_id}/read` | Mark Notification Read | Yes |
| GET | `/api/v1/shift-swap/preferences` | Get Preference Profile | Yes |
| POST | `/api/v1/shift-swap/preferences` | Create Preference Profile | Yes |
| PUT | `/api/v1/shift-swap/preferences` | Update Preference Profile | Yes |
| GET | `/api/v1/shift-swap/reliability` | Get My Reliability Score | Yes |
| GET | `/api/v1/shift-swap/reliability/{user_id}` | Get Reliability Score | Yes |

---

## Staff Wellness

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/perfectionism-antidotes/antidotes` | Get all perfectionism antidotes |  |
| GET | `/api/v1/perfectionism-antidotes/antidotes/{antidote_type}` | Get specific antidote |  |
| GET | `/api/v1/perfectionism-antidotes/coaching-sessions` | Get user's coaching sessions | Yes |
| POST | `/api/v1/perfectionism-antidotes/coaching-sessions` | Create coaching session | Yes |
| PUT | `/api/v1/perfectionism-antidotes/coaching-sessions/{session_id}` | Update coaching session | Yes |
| GET | `/api/v1/perfectionism-antidotes/manager/balance-model` | Get manager's balance model | Yes |
| POST | `/api/v1/perfectionism-antidotes/manager/balance-model` | Create manager balance model | Yes |
| PUT | `/api/v1/perfectionism-antidotes/manager/balance-model` | Update manager's balance model | Yes |
| GET | `/api/v1/perfectionism-antidotes/milestones` | Get user's progress milestones | Yes |
| POST | `/api/v1/perfectionism-antidotes/milestones` | Record progress milestone | Yes |
| POST | `/api/v1/perfectionism-antidotes/milestones/{milestone_id}/celebrate` | Celebrate milestone | Yes |
| GET | `/api/v1/perfectionism-antidotes/reminders/pending` | Get pending reminders | Yes |
| POST | `/api/v1/perfectionism-antidotes/reminders/{reminder_id}/acknowledge` | Acknowledge reminder | Yes |
| GET | `/api/v1/perfectionism-antidotes/user/antidotes` | Get user's antidote progress | Yes |
| POST | `/api/v1/perfectionism-antidotes/user/antidotes/{antidote_id}/favorite` | Mark antidote as favorite | Yes |
| POST | `/api/v1/perfectionism-antidotes/user/antidotes/{antidote_id}/track` | Track antidote application | Yes |

---

## Board & Governance

### Board

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/board/meetings/{meeting_id}/prep` | Get Meeting Prep | Yes |

### board

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/board/minutes` | Get Approved Minutes |  |

### board-action-items

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/board/action-items` | Get All Action Items | Yes |
| DELETE | `/api/v1/board/action-items/{action_item_id}` | Delete Action Item | Yes |
| GET | `/api/v1/board/action-items/{action_item_id}` | Get Action Item | Yes |
| PUT | `/api/v1/board/action-items/{action_item_id}` | Update Action Item | Yes |
| GET | `/api/v1/board/action-items/{action_item_id}/status` | Get Action Item Status | Yes |
| POST | `/api/v1/board/action-items/{action_item_id}/status` | Update Action Item Status | Yes |
| GET | `/api/v1/board/meetings/{meeting_id}/action-items` | Get Meeting Action Items | Yes |
| POST | `/api/v1/board/meetings/{meeting_id}/action-items` | Create Action Item | Yes |

### board-attendance

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/board/meetings/{meeting_id}/attendance/checkin` | Checkin Endpoint | Yes |
| POST | `/api/v1/board/meetings/{meeting_id}/attendance/checkout` | Checkout Endpoint | Yes |
| POST | `/api/v1/board/meetings/{meeting_id}/attendance/mark-absent` | Mark Absent Endpoint | Yes |

### board-committees

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/board/committees` | Get Committees |  |
| POST | `/api/v1/board/committees` | Create Committee | Yes |
| DELETE | `/api/v1/board/committees/{committee_id}` | Delete Committee | Yes |
| GET | `/api/v1/board/committees/{committee_id}` | Get Committee |  |
| PUT | `/api/v1/board/committees/{committee_id}` | Update Committee | Yes |
| POST | `/api/v1/board/committees/{committee_id}/dissolve` | Dissolve Committee | Yes |
| GET | `/api/v1/board/committees/{committee_id}/documents` | Get Committee Documents |  |
| GET | `/api/v1/board/committees/{committee_id}/meetings` | Get Committee Meetings |  |
| GET | `/api/v1/board/committees/{committee_id}/members` | Get Committee Members |  |
| POST | `/api/v1/board/committees/{committee_id}/members` | Add Committee Member | Yes |
| PUT | `/api/v1/board/committees/{committee_id}/members/{member_id}` | Update Committee Member | Yes |
| POST | `/api/v1/board/committees/{committee_id}/members/{member_id}/remove` | Remove Committee Member | Yes |

### board-documents

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/board/documents` | Get Public Documents |  |
| POST | `/api/v1/board/documents` | Upload Document | Yes |
| DELETE | `/api/v1/board/documents/{document_id}` | Delete Document | Yes |
| GET | `/api/v1/board/documents/{document_id}` | Get Document |  |
| PUT | `/api/v1/board/documents/{document_id}` | Update Document | Yes |
| POST | `/api/v1/board/documents/{document_id}/archive` | Archive Document | Yes |
| POST | `/api/v1/board/documents/{document_id}/publish` | Publish Document | Yes |
| GET | `/api/v1/board/documents/{document_id}/versions` | List Document Versions |  |
| POST | `/api/v1/board/documents/{document_id}/versions` | Create Document Version | Yes |
| GET | `/api/v1/board/documents/{document_id}/versions/{version_number}` | Get Document Version |  |

### board-members

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/board/members` | Get Board Members |  |
| POST | `/api/v1/board/members` | Create Board Member Endpoint | Yes |
| DELETE | `/api/v1/board/members/{member_id}` | Delete Board Member Endpoint | Yes |
| GET | `/api/v1/board/members/{member_id}` | Get Board Member |  |
| PUT | `/api/v1/board/members/{member_id}` | Update Board Member Endpoint | Yes |

### board-minutes

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/board/meetings/{meeting_id}/minutes` | Get Meeting Minutes |  |
| POST | `/api/v1/board/meetings/{meeting_id}/minutes` | Create Minutes | Yes |
| POST | `/api/v1/board/meetings/{meeting_id}/minutes/approve` | Approve Minutes | Yes |

### board-motions

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/board/meetings/{meeting_id}/motions` | Get Meeting Motions | Yes |
| POST | `/api/v1/board/meetings/{meeting_id}/motions` | Create Motion | Yes |
| DELETE | `/api/v1/board/motions/{motion_id}` | Delete Motion | Yes |
| PUT | `/api/v1/board/motions/{motion_id}` | Update Motion | Yes |
| POST | `/api/v1/board/motions/{motion_id}/close-discussion` | Close Motion Discussion | Yes |
| POST | `/api/v1/board/motions/{motion_id}/open-discussion` | Open Motion Discussion | Yes |
| POST | `/api/v1/board/motions/{motion_id}/record-outcome` | Record Motion Outcome | Yes |
| POST | `/api/v1/board/motions/{motion_id}/refer` | Refer Motion | Yes |
| POST | `/api/v1/board/motions/{motion_id}/second` | Second Motion | Yes |
| POST | `/api/v1/board/motions/{motion_id}/table` | Table Motion | Yes |
| POST | `/api/v1/board/motions/{motion_id}/withdraw` | Withdraw Motion | Yes |
| GET | `/api/v1/board/resolutions` | Get Resolutions |  |
| POST | `/api/v1/board/resolutions` | Create Resolution | Yes |
| DELETE | `/api/v1/board/resolutions/{resolution_id}` | Delete Resolution | Yes |
| GET | `/api/v1/board/resolutions/{resolution_id}` | Get Resolution |  |
| PUT | `/api/v1/board/resolutions/{resolution_id}` | Update Resolution | Yes |
| POST | `/api/v1/board/resolutions/{resolution_id}/adopt` | Adopt Resolution | Yes |
| POST | `/api/v1/board/resolutions/{resolution_id}/propose` | Propose Resolution | Yes |
| POST | `/api/v1/board/resolutions/{resolution_id}/publish` | Publish Resolution | Yes |
| POST | `/api/v1/board/resolutions/{resolution_id}/rescind` | Rescind Resolution | Yes |
| POST | `/api/v1/board/resolutions/{resolution_id}/supersede` | Supersede Resolution | Yes |

### board-notices

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/board/meetings/{meeting_id}/notice/compliance` | Check Notice Compliance | Yes |
| POST | `/api/v1/board/meetings/{meeting_id}/notice/generate` | Generate Meeting Notice | Yes |
| POST | `/api/v1/board/meetings/{meeting_id}/notice/post` | Post Meeting Notice | Yes |
| DELETE | `/api/v1/board/meetings/{meeting_id}/notice/posting/{location}` | Remove Posting Location | Yes |
| POST | `/api/v1/board/meetings/{meeting_id}/notice/publish` | Publish Meeting Notice | Yes |
| GET | `/api/v1/board/notices/compliance-report` | Get Compliance Report | Yes |

### board-pdf-exports

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/board/meetings/{meeting_id}/agenda/pdf` | Export Meeting Agenda Pdf |  |
| GET | `/api/v1/board/meetings/{meeting_id}/minutes/pdf` | Export Meeting Minutes Pdf |  |
| GET | `/api/v1/board/meetings/{meeting_id}/notice/pdf` | Export Public Notice Pdf |  |
| GET | `/api/v1/board/meetings/{meeting_id}/packet/pdf` | Export Board Packet Pdf | Yes |
| GET | `/api/v1/board/votes/{vote_id}/pdf` | Export Vote Record Pdf | Yes |

### board-reports

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/board/reports` | List Board Reports | Yes |
| POST | `/api/v1/board/reports/generate` | Generate Board Report | Yes |
| GET | `/api/v1/board/reports/quick/monthly-report` | Get Monthly Report | Yes |
| GET | `/api/v1/board/reports/schedules` | List Schedules | Yes |
| POST | `/api/v1/board/reports/schedules` | Create Schedule | Yes |
| DELETE | `/api/v1/board/reports/schedules/{schedule_id}` | Delete Schedule | Yes |
| GET | `/api/v1/board/reports/schedules/{schedule_id}` | Get Schedule | Yes |
| PUT | `/api/v1/board/reports/schedules/{schedule_id}` | Update Schedule | Yes |
| GET | `/api/v1/board/reports/templates` | List Templates |  |
| POST | `/api/v1/board/reports/templates` | Create Template | Yes |
| GET | `/api/v1/board/reports/{report_id}` | Get Board Report | Yes |
| GET | `/api/v1/board/reports/{report_id}/pdf` | Download Pdf | Yes |
| GET | `/api/v1/board/reports/{report_id}/powerpoint` | Download Powerpoint | Yes |
| POST | `/api/v1/board/reports/{report_id}/send-email` | Send Report Email | Yes |
| GET | `/api/v1/board/reports/{report_id}/stats` | Get Report Stats | Yes |

### meetings

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/board/meetings` | Get Public Meetings |  |
| POST | `/api/v1/board/meetings` | Create Meeting Endpoint | Yes |
| GET | `/api/v1/board/meetings/search` | Search Meetings |  |
| DELETE | `/api/v1/board/meetings/{meeting_id}` | Delete Meeting | Yes |
| GET | `/api/v1/board/meetings/{meeting_id}` | Get Public Meeting |  |
| PUT | `/api/v1/board/meetings/{meeting_id}` | Update Meeting | Yes |
| GET | `/api/v1/board/meetings/{meeting_id}/agenda` | Get Meeting Agenda |  |
| POST | `/api/v1/board/meetings/{meeting_id}/agenda` | Add Agenda Item | Yes |
| GET | `/api/v1/board/meetings/{meeting_id}/attendance` | Get Meeting Attendance | Yes |
| POST | `/api/v1/board/meetings/{meeting_id}/attendance` | Add Attendance Record | Yes |
| POST | `/api/v1/board/meetings/{meeting_id}/attendance/{attendance_id}/absent` | Mark Absent | Yes |
| POST | `/api/v1/board/meetings/{meeting_id}/attendance/{attendance_id}/checkin` | Check In Attendee | Yes |
| POST | `/api/v1/board/meetings/{meeting_id}/attendance/{attendance_id}/checkout` | Check Out Attendee | Yes |
| DELETE | `/api/v1/board/meetings/{meeting_id}/brief` | Delete Meeting Brief | Yes |
| GET | `/api/v1/board/meetings/{meeting_id}/brief` | Get Meeting Brief | Yes |
| POST | `/api/v1/board/meetings/{meeting_id}/brief` | Generate Meeting Brief | Yes |
| POST | `/api/v1/board/meetings/{meeting_id}/cancel` | Cancel Meeting | Yes |
| GET | `/api/v1/board/meetings/{meeting_id}/checklist` | Get Meeting Checklist | Yes |
| GET | `/api/v1/board/meetings/{meeting_id}/quorum` | Check Meeting Quorum | Yes |

### voting

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/board/votes` | Get Votes | Yes |
| POST | `/api/v1/board/votes` | Create Vote | Yes |
| DELETE | `/api/v1/board/votes/{vote_id}` | Delete Vote | Yes |
| POST | `/api/v1/board/votes/{vote_id}/cast` | Cast Vote | Yes |
| POST | `/api/v1/board/votes/{vote_id}/close` | Close Vote | Yes |
| POST | `/api/v1/board/votes/{vote_id}/open` | Open Vote | Yes |

---

## Strategic Planning

### strategic-analytics

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/strategic/analytics` | Get Analytics | Yes |
| GET | `/api/v1/strategic/dashboard` | Get Strategic Dashboard | Yes |
| GET | `/api/v1/strategic/our-story` | Get Our Story |  |
| GET | `/api/v1/strategic/plans/{plan_id}/board-report` | Get Board Report | Yes |

### strategic-attachments

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| DELETE | `/api/v1/strategic/attachments/{attachment_id}` | Delete Attachment | Yes |
| GET | `/api/v1/strategic/attachments/{attachment_id}` | Get Attachment | Yes |
| GET | `/api/v1/strategic/goals/{goal_id}/attachments` | List Attachments |  |
| POST | `/api/v1/strategic/goals/{goal_id}/attachments` | Upload Attachment | Yes |

### strategic-collaboration

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| DELETE | `/api/v1/strategic/comments/{comment_id}` | Delete Comment | Yes |
| GET | `/api/v1/strategic/comments/{comment_id}` | Get Comment | Yes |
| PUT | `/api/v1/strategic/comments/{comment_id}` | Update Comment | Yes |
| GET | `/api/v1/strategic/goals/{goal_id}/comments` | List Comments |  |
| POST | `/api/v1/strategic/goals/{goal_id}/comments` | Create Comment | Yes |
| GET | `/api/v1/strategic/notifications` | List Notifications | Yes |
| POST | `/api/v1/strategic/notifications/mark-all-read` | Mark All Notifications Read | Yes |
| GET | `/api/v1/strategic/notifications/unread-count` | Get Unread Notification Count | Yes |
| PUT | `/api/v1/strategic/notifications/{notification_id}/read` | Mark Notification Read | Yes |

### strategic-goals

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| DELETE | `/api/v1/strategic/goals/{goal_id}` | Delete Goal | Yes |
| GET | `/api/v1/strategic/goals/{goal_id}` | Get Goal | Yes |
| PUT | `/api/v1/strategic/goals/{goal_id}` | Update Goal | Yes |
| GET | `/api/v1/strategic/goals/{goal_id}/progress` | Get Goal Progress | Yes |
| POST | `/api/v1/strategic/goals/{goal_id}/progress` | Update Goal Progress Endpoint | Yes |
| GET | `/api/v1/strategic/plans/{plan_id}/goals` | List Goals |  |
| POST | `/api/v1/strategic/plans/{plan_id}/goals` | Create Goal | Yes |
| PUT | `/api/v1/strategic/plans/{plan_id}/goals/reorder` | Reorder Goals | Yes |
| GET | `/api/v1/strategic/staff/my-goals` | Get Staff Goals | Yes |

### strategic-milestones

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| DELETE | `/api/v1/strategic/milestones/{milestone_id}` | Delete Milestone | Yes |
| PUT | `/api/v1/strategic/milestones/{milestone_id}` | Update Milestone | Yes |
| GET | `/api/v1/strategic/plans/{plan_id}/milestones` | List Milestones | Yes |
| POST | `/api/v1/strategic/plans/{plan_id}/milestones` | Create Milestone | Yes |

### strategic-plans

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/strategic/import` | Get Import | Yes |
| POST | `/api/v1/strategic/import` | Import Plan | Yes |
| GET | `/api/v1/strategic/plans` | List Plans | Yes |
| POST | `/api/v1/strategic/plans` | Create Plan Endpoint | Yes |
| GET | `/api/v1/strategic/plans/active` | Get Active Plan |  |
| DELETE | `/api/v1/strategic/plans/{plan_id}` | Delete Plan | Yes |
| GET | `/api/v1/strategic/plans/{plan_id}` | Get Plan |  |
| PUT | `/api/v1/strategic/plans/{plan_id}` | Update Plan Endpoint | Yes |
| POST | `/api/v1/strategic/plans/{plan_id}/activate` | Activate Plan | Yes |
| GET | `/api/v1/strategic/plans/{plan_id}/export` | Export Plan | Yes |

### strategic-templates

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/strategic/templates` | List Templates | Yes |
| POST | `/api/v1/strategic/templates` | Create Template | Yes |
| POST | `/api/v1/strategic/templates/seed` | Seed Default Templates | Yes |
| DELETE | `/api/v1/strategic/templates/{template_id}` | Delete Template | Yes |
| GET | `/api/v1/strategic/templates/{template_id}` | Get Template |  |
| PUT | `/api/v1/strategic/templates/{template_id}` | Update Template | Yes |

---

## Reports & Analytics

### annual-reports

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/annual-reports` | List Annual Reports | Yes |
| POST | `/api/v1/annual-reports/generate` | Generate Annual Report | Yes |
| GET | `/api/v1/annual-reports/{report_id}` | Get Annual Report | Yes |
| GET | `/api/v1/annual-reports/{report_id}/comparison` | Year-over-Year Comparison | Yes |
| GET | `/api/v1/annual-reports/{report_id}/export/excel` | Export as Excel | Yes |
| GET | `/api/v1/annual-reports/{report_id}/export/pdf` | Export as PDF | Yes |
| GET | `/api/v1/annual-reports/{report_id}/export/xml` | Export as XML | Yes |
| POST | `/api/v1/annual-reports/{report_id}/validate` | Validate Annual Report | Yes |

### financial-reports

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/financial/board/acquisition-spending` | Get Acquisition Spending | Yes |
| GET | `/api/v1/financial/board/dashboard-summary` | Get Board Dashboard Summary | Yes |
| GET | `/api/v1/financial/board/financial-health` | Get Financial Health | Yes |
| GET | `/api/v1/financial/board/funds` | Get Board Funds | Yes |
| GET | `/api/v1/financial/board/reports/monthly` | List Monthly Reports | Yes |
| POST | `/api/v1/financial/board/reports/monthly/generate` | Generate Monthly Report | Yes |
| GET | `/api/v1/financial/board/reports/monthly/{report_id}/download` | Download Monthly Report | Yes |
| POST | `/api/v1/financial/cache/clear` | Clear Cache | Yes |
| GET | `/api/v1/financial/reports/budget-vs-actual` | Get Budget Vs Actual | Yes |
| GET | `/api/v1/financial/reports/export/{report_type}` | Export Report | Yes |
| GET | `/api/v1/financial/reports/fine-trends` | Get Fine Trends | Yes |
| GET | `/api/v1/financial/reports/outstanding-balances` | Get Outstanding Balances | Yes |
| GET | `/api/v1/financial/reports/payment-methods` | Get Payment Methods | Yes |
| GET | `/api/v1/financial/reports/revenue-summary` | Get Revenue Summary | Yes |
| GET | `/api/v1/financial/reports/waived-fines` | Get Waived Fines | Yes |

### journey-analytics

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/analytics/journeys` | Get journey analytics dashboard | Yes |
| GET | `/api/v1/analytics/journeys/alerts/active` | Get active regression alerts | Yes |
| POST | `/api/v1/analytics/journeys/alerts/{alert_id}/resolve` | Resolve a regression alert | Yes |
| GET | `/api/v1/analytics/journeys/health` | Health check for analytics system | Yes |
| GET | `/api/v1/analytics/journeys/{journey_id}/dropoffs` | Get drop-off analysis for a journey | Yes |
| GET | `/api/v1/analytics/journeys/{journey_id}/funnel` | Get funnel metrics for a journey | Yes |
| GET | `/api/v1/analytics/journeys/{journey_id}/segments` | Get segmented metrics for a journey | Yes |

### pls-export

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/pls-export/generate` | Generate Pls Csv | Yes |
| GET | `/api/v1/pls-export/preview` | Preview Pls | Yes |

### public-stats

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/public/stats/monthly-trends` | Get Public Monthly Trends |  |
| GET | `/api/v1/public/stats/overview` | Get Public Overview |  |
| GET | `/api/v1/public/stats/popular-items` | Get Public Popular Items |  |

### report-exports

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/reports/export` | List Available Exports | Yes |
| GET | `/api/v1/reports/export/{report_type}` | Export Report | Yes |

### reports

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/reports` | Reports Index | Yes |
| GET | `/api/v1/reports/analytics/circulation-trends` | Get Circulation Trends | Yes |
| GET | `/api/v1/reports/analytics/drifting-items` | Get Drifting Items | Yes |
| GET | `/api/v1/reports/analytics/popular-items` | Get Popular Items | Yes |
| GET | `/api/v1/reports/analytics/top-readers` | Get Top Readers | Yes |
| GET | `/api/v1/reports/circulation/daily` | Get Daily Stats | Yes |
| GET | `/api/v1/reports/circulation/fines` | Get Fine Stats | Yes |
| GET | `/api/v1/reports/circulation/holds` | Get Hold Stats | Yes |
| GET | `/api/v1/reports/circulation/overdue` | Get Overdue Items | Yes |
| GET | `/api/v1/reports/circulation/popular` | Get Popular Items | Yes |
| GET | `/api/v1/reports/circulation/trends` | Get Circulation Trends | Yes |
| GET | `/api/v1/reports/inventory/summary` | Get Inventory Summary | Yes |

### stats

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/stats/community-pulse` | Get Community Pulse |  |
| GET | `/api/v1/stats/library-numbers` | Get Library Numbers |  |

### unified-reports

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/unified-reports/cache/invalidate` | Invalidate Report Cache | Yes |
| POST | `/api/v1/unified-reports/generate-async/{report_type}` | Generate Report Async | Yes |
| GET | `/api/v1/unified-reports/generate/{report_type}` | Generate Report | Yes |
| GET | `/api/v1/unified-reports/progress/{report_id}` | Get Report Progress | Yes |
| GET | `/api/v1/unified-reports/result/{report_id}` | Get Report Result | Yes |
| GET | `/api/v1/unified-reports/types` | List Report Types | Yes |

### usage-statistics

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/usage-statistics/circulation` | Get Circulation | Yes |
| POST | `/api/v1/usage-statistics/circulation` | Create Circulation Statistics | Yes |
| GET | `/api/v1/usage-statistics/circulation/history` | Get Circulation History | Yes |
| GET | `/api/v1/usage-statistics/circulation/summary` | Get Circulation Summary | Yes |
| GET | `/api/v1/usage-statistics/collection` | Get Collection | Yes |
| POST | `/api/v1/usage-statistics/collection` | Create Collection Statistics | Yes |
| GET | `/api/v1/usage-statistics/collection/summary` | Get Collection Summary | Yes |
| GET | `/api/v1/usage-statistics/computer` | Get Computer | Yes |
| POST | `/api/v1/usage-statistics/computer` | Create Computer Usage Statistics | Yes |
| GET | `/api/v1/usage-statistics/computer/summary` | Get Computer Usage Summary | Yes |
| GET | `/api/v1/usage-statistics/dashboard` | Get Statistics Dashboard | Yes |
| POST | `/api/v1/usage-statistics/export` | Export Statistics | Yes |
| GET | `/api/v1/usage-statistics/imls-survey/{fiscal_year}` | Get Imls Survey  Fiscal Year  | Yes |
| POST | `/api/v1/usage-statistics/imls-survey/{fiscal_year}` | Generate Imls Survey | Yes |
| GET | `/api/v1/usage-statistics/imls-survey/{fiscal_year}/data` | Get Imls Survey Data | Yes |
| POST | `/api/v1/usage-statistics/patron` | Create Patron Statistics | Yes |
| GET | `/api/v1/usage-statistics/patron/summary` | Get Patron Summary | Yes |
| GET | `/api/v1/usage-statistics/peers` | List Peer Libraries | Yes |
| POST | `/api/v1/usage-statistics/peers` | Create Peer Library | Yes |
| GET | `/api/v1/usage-statistics/peers/comparison/{data_year}` | Get Peer Comparison | Yes |
| DELETE | `/api/v1/usage-statistics/peers/{peer_id}` | Delete Peer Library | Yes |
| PATCH | `/api/v1/usage-statistics/peers/{peer_id}` | Update Peer Library | Yes |
| POST | `/api/v1/usage-statistics/peers/{peer_id}/data` | Add Peer Comparison Data | Yes |
| POST | `/api/v1/usage-statistics/program` | Create Program Statistics | Yes |
| GET | `/api/v1/usage-statistics/program/summary` | Get Program Summary | Yes |
| GET | `/api/v1/usage-statistics/reference/questions` | List Reference Questions | Yes |
| POST | `/api/v1/usage-statistics/reference/questions` | Log Reference Question | Yes |
| GET | `/api/v1/usage-statistics/reference/summary` | Get Reference Summary | Yes |
| GET | `/api/v1/usage-statistics/reports` | List Reports | Yes |
| GET | `/api/v1/usage-statistics/reports/{report_id}` | Get Report | Yes |
| GET | `/api/v1/usage-statistics/reports/{report_id}/download` | Download Report | Yes |
| GET | `/api/v1/usage-statistics/settings` | List Settings | Yes |
| POST | `/api/v1/usage-statistics/settings` | Create Settings | Yes |
| PATCH | `/api/v1/usage-statistics/settings/{settings_id}` | Update Settings | Yes |
| GET | `/api/v1/usage-statistics/trends/month-over-month` | Get Month Over Month Trends | Yes |
| GET | `/api/v1/usage-statistics/trends/year-over-year` | Get Year Over Year Trends | Yes |
| POST | `/api/v1/usage-statistics/visits/count` | Record Visit Count | Yes |
| PATCH | `/api/v1/usage-statistics/visits/count/{count_date}` | Update Visit Count | Yes |
| GET | `/api/v1/usage-statistics/visits/counts` | List Visit Counts | Yes |
| GET | `/api/v1/usage-statistics/visits/summary` | Get Visit Summary | Yes |

---

## Audit & Logging

### audit

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/admin/audit/privacy-changes` | Get privacy change audit logs | Yes |
| GET | `/api/v1/admin/audit/privacy-changes/by-type/{resource_type}` | Get privacy changes by resource type | Yes |
| GET | `/api/v1/admin/audit/privacy-changes/user/{user_id}` | Get privacy changes for a specific user | Yes |
| GET | `/api/v1/admin/audit/staff-activity` | Get staff activity audit logs | Yes |
| GET | `/api/v1/audit/admin` | Get admin-visible audit logs | Yes |

### audit-logs

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/audit-logs` |  Audit Logs Alias | Yes |

### audit-reversal

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/admin/audit/reversible-actions` | Get Reversible Action Types | Yes |
| GET | `/api/v1/admin/audit/{audit_log_id}/can-revert` | Check Can Revert | Yes |
| GET | `/api/v1/admin/audit/{audit_log_id}/reversal-preview` | Preview Reversal | Yes |
| GET | `/api/v1/admin/audit/{audit_log_id}/reversible` | Check If Reversible | Yes |
| POST | `/api/v1/admin/audit/{audit_log_id}/revert` | Revert Audit Action | Yes |

### operations-audit

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/admin/operations-audit/circulation-trends` | Daily circulation statistics | Yes |
| GET | `/api/v1/admin/operations-audit/events` | Query operations audit log | Yes |
| GET | `/api/v1/admin/operations-audit/fine-waivers/by-staff` | Fine waivers aggregated by staff member | Yes |
| GET | `/api/v1/admin/operations-audit/items/{item_id}/history` | Get complete history for a catalog item | Yes |
| GET | `/api/v1/admin/operations-audit/patron/{patron_id}/history` | Get complete history for a patron | Yes |
| GET | `/api/v1/admin/operations-audit/policy-changes` | Policy change history | Yes |

---

## Indie Author Platform

### Indie Analytics

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/indie/analytics/admin/aggregate` | Trigger Aggregation | Yes |
| GET | `/api/v1/indie/analytics/audience/demographics` | Get Audience Demographics | Yes |
| GET | `/api/v1/indie/analytics/books/compare` | Compare Books Performance | Yes |
| GET | `/api/v1/indie/analytics/books/{ebook_id}/analytics` | Get Book Analytics | Yes |
| GET | `/api/v1/indie/analytics/dashboard` | Get Author Dashboard | Yes |
| PUT | `/api/v1/indie/analytics/dashboard/config` | Update Dashboard Config | Yes |
| GET | `/api/v1/indie/analytics/export/data` | Export Raw Data | Yes |
| GET | `/api/v1/indie/analytics/genre/analysis` | Get Genre Analysis | Yes |
| GET | `/api/v1/indie/analytics/insights/retention` | Get Retention Insights | Yes |
| GET | `/api/v1/indie/analytics/insights/trending` | Get Trending Insights | Yes |
| GET | `/api/v1/indie/analytics/metrics` | Get Author Metrics | Yes |
| GET | `/api/v1/indie/analytics/performance/{ebook_id}` | Get Content Performance | Yes |
| GET | `/api/v1/indie/analytics/recommendations` | Get Recommendations | Yes |
| POST | `/api/v1/indie/analytics/recommendations/generate` | Generate Recommendations | Yes |
| DELETE | `/api/v1/indie/analytics/recommendations/{recommendation_id}` | Dismiss Recommendation | Yes |
| PUT | `/api/v1/indie/analytics/recommendations/{recommendation_id}/feedback` | Submit Recommendation Feedback | Yes |
| GET | `/api/v1/indie/analytics/reports` | List Analytics Reports | Yes |
| POST | `/api/v1/indie/analytics/reports` | Create Analytics Report | Yes |
| GET | `/api/v1/indie/analytics/reports/{report_id}` | Get Report Status | Yes |
| GET | `/api/v1/indie/analytics/reports/{report_id}/download` | Download Report | Yes |

### amas

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/amas/questions/{question_id}/feature` | Toggle Featured | Yes |
| POST | `/api/v1/amas/questions/{question_id}/moderate` | Moderate Question | Yes |
| POST | `/api/v1/amas/questions/{question_id}/upvote` | Toggle Upvote | Yes |
| GET | `/api/v1/amas/sessions` | List Sessions |  |
| POST | `/api/v1/amas/sessions` | Create Session | Yes |
| DELETE | `/api/v1/amas/sessions/{session_id}` | Delete Session | Yes |
| GET | `/api/v1/amas/sessions/{session_id}` | Get Session Detail | Yes |
| PUT | `/api/v1/amas/sessions/{session_id}` | Update Session | Yes |
| GET | `/api/v1/amas/sessions/{session_id}/moderate` | Get Moderation Queue | Yes |
| GET | `/api/v1/amas/sessions/{session_id}/my-questions` | Get My Questions | Yes |
| POST | `/api/v1/amas/sessions/{session_id}/questions` | Submit Question | Yes |
| PUT | `/api/v1/amas/sessions/{session_id}/status` | Transition Session Status | Yes |

### indie-accessibility

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/indie/accessibility/{ebook_id}/override` | Override Accessibility Score | Yes |
| POST | `/api/v1/indie/accessibility/{ebook_id}/recheck` | Recheck Accessibility | Yes |
| GET | `/api/v1/indie/accessibility/{ebook_id}/report` | Get Accessibility Report | Yes |
| GET | `/api/v1/indie/accessibility/{ebook_id}/summary` | Get Accessibility Summary |  |

### indie-admin-advanced

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/indie/admin` | Indie Admin Overview | Yes |
| GET | `/api/v1/indie/admin/analytics/author/{author_id}/earnings-projection` | Get Earnings Projection | Yes |
| GET | `/api/v1/indie/admin/analytics/author/{author_id}/trending-books` | Get Trending Books | Yes |
| GET | `/api/v1/indie/admin/analytics/benchmarks` | Get Program Benchmarks | Yes |
| GET | `/api/v1/indie/admin/reports/all-authors-earnings/{year}` | Export All Authors Earnings | Yes |
| GET | `/api/v1/indie/admin/tax-reporting/1099-data/{author_id}/{year}` | Get 1099 Nec Data | Yes |
| GET | `/api/v1/indie/admin/tax-reporting/annual-summary/{year}` | Get Annual Tax Summary | Yes |
| GET | `/api/v1/indie/admin/tax-reporting/export-csv/{year}` | Export 1099 Csv | Yes |

### indie-admin-analytics

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/indie/admin/analytics/dashboard` | Get Analytics Dashboard | Yes |

### indie-admin-audit

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/indie/admin/audit` | List Audit Logs | Yes |

### indie-admin-authors

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/indie/admin/authors` | List Authors | Yes |
| GET | `/api/v1/indie/admin/authors/{author_id}/ebooks` | List Author Ebooks | Yes |
| POST | `/api/v1/indie/admin/authors/{author_id}/reinstate` | Reinstate Author | Yes |
| POST | `/api/v1/indie/admin/authors/{author_id}/suspend` | Suspend Author | Yes |
| POST | `/api/v1/indie/admin/authors/{author_id}/verify` | Verify Author | Yes |

### indie-admin-content

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/indie/admin/content` | List Content | Yes |
| GET | `/api/v1/indie/admin/content/stats` | Get Content Stats | Yes |
| PATCH | `/api/v1/indie/admin/content/{ebook_id}/metadata` | Update Ebook Metadata | Yes |
| POST | `/api/v1/indie/admin/content/{ebook_id}/review` | Review Content | Yes |

### indie-admin-curation

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/indie/admin/curation` | Get Curation Dashboard | Yes |
| POST | `/api/v1/indie/admin/curation/bulk` | Bulk Update Curation | Yes |
| PUT | `/api/v1/indie/admin/curation/{ebook_id}` | Update Curation | Yes |

### indie-admin-financials

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/indie/admin/financials/export/csv` | Export Transactions Csv | Yes |
| GET | `/api/v1/indie/admin/financials/export/pdf` | Export Financial Report | Yes |
| GET | `/api/v1/indie/admin/financials/export/summary-csv` | Export Author Summary Csv | Yes |
| GET | `/api/v1/indie/admin/financials/payout-queue` | Get Payout Queue | Yes |
| GET | `/api/v1/indie/admin/financials/stats` | Get Financial Stats | Yes |
| GET | `/api/v1/indie/admin/financials/transactions` | List Transactions | Yes |

### indie-admin-settings

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/indie/admin/settings` | Get Platform Settings | Yes |
| PUT | `/api/v1/indie/admin/settings` | Update Platform Settings | Yes |

### indie-application

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/indie/application/my-status` | Get My Application Status | Yes |
| GET | `/api/v1/indie/application/queue` | Get Application Queue | Yes |
| POST | `/api/v1/indie/application/resubmit` | Resubmit Application | Yes |
| POST | `/api/v1/indie/application/submit` | Submit Application | Yes |
| POST | `/api/v1/indie/application/{author_id}/call-notes` | Record Call Notes | Yes |
| POST | `/api/v1/indie/application/{author_id}/decide` | Decide Application | Yes |
| GET | `/api/v1/indie/application/{author_id}/manuscript` | Download Manuscript | Yes |
| POST | `/api/v1/indie/application/{author_id}/no-show` | Mark No Show | Yes |
| POST | `/api/v1/indie/application/{author_id}/schedule-call` | Schedule Call | Yes |

### indie-audiobooks

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/indie/audiobooks/borrows/active` | Get Active Audiobook Borrows | Yes |

### indie-author-analytics

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/indie/author-analytics/borrows` | Get Borrows | Yes |
| GET | `/api/v1/indie/author-analytics/earnings` | Get Earnings | Yes |
| GET | `/api/v1/indie/author-analytics/engagement` | Get Engagement | Yes |
| GET | `/api/v1/indie/author-analytics/events` | Get Events | Yes |
| GET | `/api/v1/indie/author-analytics/followers` | Get Followers | Yes |
| GET | `/api/v1/indie/author-analytics/top-books` | Get Top Books | Yes |

### indie-author-dashboard

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/indie/author/dashboard` | Get Author Dashboard | Yes |
| GET | `/api/v1/indie/author/earnings` | Get Author Earnings | Yes |
| GET | `/api/v1/indie/author/earnings/by-ebook` | Get Earnings By Ebook | Yes |
| GET | `/api/v1/indie/author/earnings/monthly` | Get Monthly Earnings Report | Yes |
| GET | `/api/v1/indie/author/earnings/transactions` | Get Earnings Transactions | Yes |
| GET | `/api/v1/indie/author/payouts` | Get Payout History | Yes |
| GET | `/api/v1/indie/author/payouts/{payout_id}` | Get Payout Detail | Yes |
| GET | `/api/v1/indie/author/settings` | Get Payout Settings | Yes |
| POST | `/api/v1/indie/author/settings` | Update Payout Settings | Yes |

### indie-author-updates

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/indie/updates/` | Create Update | Yes |
| GET | `/api/v1/indie/updates/author/{author_id}` | Get Author Updates Public |  |
| GET | `/api/v1/indie/updates/feed` | Get Update Feed | Yes |
| GET | `/api/v1/indie/updates/mine` | List My Updates | Yes |
| GET | `/api/v1/indie/updates/pending` | Get Pending Updates | Yes |
| GET | `/api/v1/indie/updates/recent` | Get Recent Updates |  |
| GET | `/api/v1/indie/updates/types` | List Update Types | Yes |
| POST | `/api/v1/indie/updates/types` | Create Update Type | Yes |
| PUT | `/api/v1/indie/updates/types/{type_id}` | Edit Update Type | Yes |
| DELETE | `/api/v1/indie/updates/{update_id}` | Delete Update | Yes |
| PUT | `/api/v1/indie/updates/{update_id}` | Edit Update | Yes |
| POST | `/api/v1/indie/updates/{update_id}/approve` | Approve Update | Yes |
| POST | `/api/v1/indie/updates/{update_id}/publish` | Publish Update | Yes |
| DELETE | `/api/v1/indie/updates/{update_id}/react` | Unreact To Update | Yes |
| POST | `/api/v1/indie/updates/{update_id}/react` | React To Update | Yes |
| POST | `/api/v1/indie/updates/{update_id}/reject` | Reject Update | Yes |

### indie-authors

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/indie/authors/register` | Get Registration Info | Yes |

### indie-catalog

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/indie/cache/metrics` | Get Cache Metrics | Yes |
| GET | `/api/v1/indie/catalog` | Browse Indie Catalog |  |
| GET | `/api/v1/indie/catalog/{ebook_id}` | Get Catalog Ebook |  |
| GET | `/api/v1/indie/catalog/{ebook_id}/recommendations` | Get Ebook Recommendations |  |
| GET | `/api/v1/indie/ebook/{ebook_id}/buy-now-status` | Get Buy Now Status |  |
| GET | `/api/v1/indie/patron-type` | Get Patron Type | Yes |

### indie-collections

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/indie/public/collection/{slug}` | Get Collection |  |
| GET | `/api/v1/indie/public/collections` | List Collections |  |
| GET | `/api/v1/indie/public/embed/author/{author_id}` | Get Author Embed Widget |  |
| GET | `/api/v1/indie/public/embed/book/{book_id}` | Get Book Embed Widget |  |
| GET | `/api/v1/indie/public/feed` | Get Discovery Feed |  |
| GET | `/api/v1/indie/public/feed.atom` | Get Atom Feed |  |
| GET | `/api/v1/indie/public/feed.rss` | Get Rss Feed |  |

### indie-content

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/indie/authors/me` | Get My Author Profile | Yes |
| PATCH | `/api/v1/indie/authors/me` | Update My Author Profile | Yes |
| GET | `/api/v1/indie/authors/me/dashboard` | Get Author Dashboard | Yes |
| POST | `/api/v1/indie/authors/register` | Register As Author | Yes |
| POST | `/api/v1/indie/ebooks` | Create Ebook | Yes |
| DELETE | `/api/v1/indie/ebooks/mine/{ebook_id}` | Delete My Ebook | Yes |
| GET | `/api/v1/indie/ebooks/mine/{ebook_id}` | Get My Ebook | Yes |
| PATCH | `/api/v1/indie/ebooks/mine/{ebook_id}` | Update My Ebook | Yes |
| POST | `/api/v1/indie/ebooks/mine/{ebook_id}/cover` | Upload Ebook Cover | Yes |
| PATCH | `/api/v1/indie/ebooks/mine/{ebook_id}/lending` | Update Ebook Lending Config | Yes |
| POST | `/api/v1/indie/ebooks/mine/{ebook_id}/submit` | Submit Ebook For Review | Yes |
| POST | `/api/v1/indie/ebooks/mine/{ebook_id}/unpublish` | Unpublish Ebook | Yes |
| POST | `/api/v1/indie/ebooks/mine/{ebook_id}/upload` | Upload Ebook File | Yes |
| GET | `/api/v1/indie/ebooks/mine/{ebook_id}/versions` | Get Ebook Versions | Yes |
| POST | `/api/v1/indie/ebooks/mine/{ebook_id}/versions/revert` | Revert Ebook To Version | Yes |
| GET | `/api/v1/indie/ebooks/mine/{ebook_id}/versions/{version_id}` | Get Ebook Version | Yes |

### indie-discovery

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/indie/public/author/{slug}` | Get Author Profile |  |
| GET | `/api/v1/indie/public/author/{slug}/books` | Get Author Books |  |
| GET | `/api/v1/indie/public/book/{slug}` | Get Book Detail |  |
| GET | `/api/v1/indie/public/book/{slug}/recommendations` | Get Book Recommendations |  |
| GET | `/api/v1/indie/public/book/{slug}/reviews` | Get Book Reviews |  |
| GET | `/api/v1/indie/public/discover` | Get Discovery Page |  |
| GET | `/api/v1/indie/public/genre/{genre}` | Get Genre Page |  |
| GET | `/api/v1/indie/public/genres` | List Genres |  |
| GET | `/api/v1/indie/public/sitemap.xml` | Get Sitemap |  |

### indie-discovery-alias

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/indie/discovery` | Indie Discovery Root |  |
| GET | `/api/v1/indie/discovery/feed` | Indie Discovery Feed Alias |  |

### indie-discovery-feed

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/indie/discovery-feed/for-you` | Get For You Feed | Yes |
| GET | `/api/v1/indie/discovery-feed/happening-now` | Happening Now |  |

### indie-dmca

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/indie/dmca/authors/{author_id}/strikes` | Get Author Strikes | Yes |
| POST | `/api/v1/indie/dmca/counter-notices` | File Counter Notice | Yes |
| POST | `/api/v1/indie/dmca/notices` | Submit Takedown Notice |  |
| GET | `/api/v1/indie/dmca/notices/{notice_id}/audit` | Get Audit Trail | Yes |
| GET | `/api/v1/indie/dmca/staff/notices` | List Pending Notices | Yes |
| GET | `/api/v1/indie/dmca/staff/notices/{notice_id}` | Get Notice Detail | Yes |
| POST | `/api/v1/indie/dmca/staff/notices/{notice_id}/restore` | Restore Content | Yes |
| POST | `/api/v1/indie/dmca/staff/notices/{notice_id}/review` | Review Notice | Yes |

### indie-downloads

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/indie/downloads/anomalies` | List Anomalies | Yes |
| POST | `/api/v1/indie/downloads/anomalies/{anomaly_id}/review` | Review Anomaly | Yes |
| GET | `/api/v1/indie/downloads/stats` | Get Download Stats | Yes |
| GET | `/api/v1/indie/downloads/stats/{ebook_id}` | Get Ebook Download Stats | Yes |

### indie-ebooks

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/indie/ebooks/mine` | Get My Ebooks | Yes |

### indie-editorial

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/indie/editorial/` | List Published Features |  |
| POST | `/api/v1/indie/editorial/` | Create Feature | Yes |
| PUT | `/api/v1/indie/editorial/reorder` | Reorder Features | Yes |
| GET | `/api/v1/indie/editorial/types` | List Feature Types | Yes |
| POST | `/api/v1/indie/editorial/types` | Create Feature Type | Yes |
| PUT | `/api/v1/indie/editorial/types/{type_id}` | Update Feature Type | Yes |
| DELETE | `/api/v1/indie/editorial/{feature_id}` | Delete Feature | Yes |
| GET | `/api/v1/indie/editorial/{feature_id}` | Get Feature Detail |  |
| PUT | `/api/v1/indie/editorial/{feature_id}` | Update Feature | Yes |

### indie-engagement

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/indie/authors/{author_id}` | Get Author Profile | Yes |
| DELETE | `/api/v1/indie/authors/{author_id}/follow` | Unfollow Author | Yes |
| GET | `/api/v1/indie/authors/{author_id}/follow` | Get Follow Status | Yes |
| POST | `/api/v1/indie/authors/{author_id}/follow` | Follow Author | Yes |
| GET | `/api/v1/indie/books/{ebook_id}/rate` | Get Rating Info | Yes |
| POST | `/api/v1/indie/books/{ebook_id}/rate` | Rate Book | Yes |
| GET | `/api/v1/indie/books/{ebook_id}/reviews` | Get Book Reviews |  |
| GET | `/api/v1/indie/followed-authors` | Get Followed Authors | Yes |

### indie-favorites

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/indie/favorites/` | List Favorites | Yes |
| DELETE | `/api/v1/indie/favorites/{ebook_id}` | Unfavorite Ebook | Yes |
| POST | `/api/v1/indie/favorites/{ebook_id}` | Favorite Ebook | Yes |
| GET | `/api/v1/indie/favorites/{ebook_id}/count` | Get Favorite Count |  |
| GET | `/api/v1/indie/favorites/{ebook_id}/status` | Check Favorite Status | Yes |

### indie-follows

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/indie/follows/` | List Followed Authors | Yes |
| DELETE | `/api/v1/indie/follows/{author_id}` | Unfollow Author | Yes |
| POST | `/api/v1/indie/follows/{author_id}` | Follow Author | Yes |
| GET | `/api/v1/indie/follows/{author_id}/count` | Get Follower Count |  |
| GET | `/api/v1/indie/follows/{author_id}/status` | Check Follow Status | Yes |

### indie-lending

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/indie/lending/borrow` | Get Borrow Info | Yes |
| POST | `/api/v1/indie/lending/borrow` | Borrow Ebook | Yes |
| GET | `/api/v1/indie/lending/borrows/active` | Get Active Borrows | Yes |
| POST | `/api/v1/indie/lending/borrows/{borrow_id}/return` | Return Ebook | Yes |
| DELETE | `/api/v1/indie/lending/borrows/{borrow_id}/review` | Delete Review | Yes |
| POST | `/api/v1/indie/lending/borrows/{borrow_id}/review/restore` | Restore Review | Yes |
| GET | `/api/v1/indie/lending/download/{access_token}` | Download Ebook | Yes |
| POST | `/api/v1/indie/lending/waitlist/{ebook_id}` | Join Waitlist | Yes |

### indie-marc

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/indie/staff/ebooks/{ebook_id}/marc` | Get Ebook Marc Data | Yes |
| PATCH | `/api/v1/indie/staff/ebooks/{ebook_id}/marc` | Update Ebook Marc Data | Yes |
| GET | `/api/v1/indie/staff/ebooks/{ebook_id}/marc/export` | Export Single Marc Record | Yes |
| POST | `/api/v1/indie/staff/marc/export-batch` | Export Batch Marc Records | Yes |
| GET | `/api/v1/indie/staff/marc/pending-cataloging` | Get Pending Cataloging | Yes |

### indie-platform-settings

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| PUT | `/api/v1/indie/settings` | Update Platform Settings | Yes |
| GET | `/api/v1/indie/settings/all` | Get All Platform Settings | Yes |
| GET | `/api/v1/indie/settings/public` | Get Public Platform Settings |  |

### indie-pod

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/indie/pod/admin/orders` | Admin List Orders | Yes |
| GET | `/api/v1/indie/pod/admin/revenue` | Admin Revenue Report | Yes |
| GET | `/api/v1/indie/pod/book/{ebook_id}` | Get Pod Availability |  |
| POST | `/api/v1/indie/pod/book/{ebook_id}/shipping-estimate` | Calculate Shipping |  |
| POST | `/api/v1/indie/pod/config` | Create Pod Config | Yes |
| PUT | `/api/v1/indie/pod/config/{config_id}` | Update Pod Config | Yes |
| GET | `/api/v1/indie/pod/config/{config_id}/cost-estimate` | Get Cost Estimate | Yes |
| POST | `/api/v1/indie/pod/config/{config_id}/cover` | Upload Pod Cover | Yes |
| POST | `/api/v1/indie/pod/config/{config_id}/publish` | Publish To Lulu | Yes |
| GET | `/api/v1/indie/pod/my-titles` | List Author Pod Titles | Yes |
| POST | `/api/v1/indie/pod/order` | Create Pod Order | Yes |
| GET | `/api/v1/indie/pod/orders` | List Patron Orders | Yes |
| GET | `/api/v1/indie/pod/orders/{order_id}` | Get Order Detail | Yes |
| POST | `/api/v1/indie/pod/webhooks/lulu` | Lulu Webhook |  |
| POST | `/api/v1/indie/pod/webhooks/stripe-pod` | Stripe Pod Webhook |  |

### indie-preorder

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/indie/ebooks/{ebook_id}/preorder/hold` | Place Preorder Hold | Yes |
| GET | `/api/v1/indie/preorders` | List Preorder Ebooks |  |
| PATCH | `/api/v1/indie/staff/ebooks/{ebook_id}/preorder` | Update Preorder Entry | Yes |
| POST | `/api/v1/indie/staff/ebooks/{ebook_id}/preorder` | Create Preorder Entry | Yes |
| GET | `/api/v1/indie/staff/preorders/interest` | Get Preorder Interest | Yes |

### indie-procurement

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/indie/procurement/catalog` | Browse Available | Yes |
| GET | `/api/v1/indie/procurement/history` | Purchase History | Yes |
| POST | `/api/v1/indie/procurement/purchase` | Purchase Copies | Yes |

### indie-reading-lists

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/indie/reading-lists` | Get My Indie Lists | Yes |
| POST | `/api/v1/indie/reading-lists` | Create Indie List | Yes |
| GET | `/api/v1/indie/reading-lists/` | List My Reading Lists | Yes |
| POST | `/api/v1/indie/reading-lists/` | Create Reading List | Yes |
| DELETE | `/api/v1/indie/reading-lists/{list_id}` | Delete Indie List | Yes |
| GET | `/api/v1/indie/reading-lists/{list_id}` | Get Indie List | Yes |
| PATCH | `/api/v1/indie/reading-lists/{list_id}` | Update Indie List | Yes |
| PUT | `/api/v1/indie/reading-lists/{list_id}` | Update Reading List | Yes |
| POST | `/api/v1/indie/reading-lists/{list_id}/items` | Add To Indie List | Yes |
| PUT | `/api/v1/indie/reading-lists/{list_id}/items/reorder` | Reorder List Items | Yes |
| DELETE | `/api/v1/indie/reading-lists/{list_id}/items/{ebook_id}` | Remove From Indie List | Yes |

### indie-reading-lists-public

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/indie/lists/{share_token}` | Get Shared List |  |

### indie-recommendations

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/indie/by-genre/{genre}` | Get Indie Books By Genre |  |
| GET | `/api/v1/indie/recommendations` | Get Personalized Recommendations | Yes |
| GET | `/api/v1/indie/similar-to/{ebook_id}` | Get Similar Books |  |
| GET | `/api/v1/indie/top-rated` | Get Top Rated Indie Books |  |
| GET | `/api/v1/indie/trending` | Get Trending Indie Books |  |

### indie-review

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/indie/staff/authors/pending` | Get Pending Author Verifications | Yes |
| POST | `/api/v1/indie/staff/authors/{author_id}/verify` | Verify Author | Yes |
| GET | `/api/v1/indie/staff/auto-returned` | Get Auto Returned Queue | Yes |
| GET | `/api/v1/indie/staff/ebooks/{ebook_id}` | Get Ebook For Review | Yes |
| POST | `/api/v1/indie/staff/ebooks/{ebook_id}/override-return` | Override Auto Return | Yes |
| POST | `/api/v1/indie/staff/ebooks/{ebook_id}/review` | Submit Staff Review | Yes |
| GET | `/api/v1/indie/staff/review-queue` | Get Staff Review Queue | Yes |

### indie-staff-author-lists

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/indie/author-lists` | Get Public Author Lists |  |
| GET | `/api/v1/indie/staff/author-lists` | List Staff Author Lists | Yes |
| POST | `/api/v1/indie/staff/author-lists` | Create Staff Author List | Yes |
| DELETE | `/api/v1/indie/staff/author-lists/{list_id}` | Delete Staff Author List | Yes |
| GET | `/api/v1/indie/staff/author-lists/{list_id}` | Get Staff Author List | Yes |
| PATCH | `/api/v1/indie/staff/author-lists/{list_id}` | Update Staff Author List | Yes |
| POST | `/api/v1/indie/staff/author-lists/{list_id}/authors` | Add Author To List | Yes |
| DELETE | `/api/v1/indie/staff/author-lists/{list_id}/authors/{author_id}` | Remove Author From List | Yes |

### indie-tax-compliance

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/indie/admin/1099-report` | Generate 1099 Report | Yes |
| POST | `/api/v1/indie/admin/backup-withholding/disable` | Disable Backup Withholding | Yes |
| POST | `/api/v1/indie/admin/backup-withholding/enable` | Enable Backup Withholding | Yes |
| GET | `/api/v1/indie/tax/1099-status` | Get 1099 Status | Yes |
| GET | `/api/v1/indie/tax/compliance-status` | Get Compliance Status | Yes |
| POST | `/api/v1/indie/tax/sign-w9` | Sign W9 Form | Yes |
| POST | `/api/v1/indie/tax/verify-tax-id` | Verify Tax Id | Yes |

### indie-vault

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/indie/vault/admin/orders` | Admin List Orders | Yes |
| GET | `/api/v1/indie/vault/admin/revenue` | Admin Revenue Summary | Yes |
| GET | `/api/v1/indie/vault/cards` | List Cards | Yes |
| GET | `/api/v1/indie/vault/cards/{card_id}` | Get Card Detail | Yes |
| GET | `/api/v1/indie/vault/cards/{card_id}/download` | Download Vault Ebook | Yes |
| GET | `/api/v1/indie/vault/orders` | List Orders | Yes |
| POST | `/api/v1/indie/vault/orders` | Create Order | Yes |
| GET | `/api/v1/indie/vault/orders/{order_id}` | Get Order Detail | Yes |
| POST | `/api/v1/indie/vault/test/orders/{order_id}/approve` | Test Approve Order | Yes |

### indie-verification

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/indie/verification/evidence` | Submit Evidence | Yes |
| POST | `/api/v1/indie/verification/evidence/upload` | Upload Evidence File | Yes |
| GET | `/api/v1/indie/verification/my-evidence` | List My Evidence | Yes |
| GET | `/api/v1/indie/verification/my-level` | Get My Level | Yes |
| POST | `/api/v1/indie/verification/staff/evidence/{evidence_id}/review` | Review Evidence | Yes |
| GET | `/api/v1/indie/verification/staff/queue` | Staff Evidence Queue | Yes |

### indie-watermark

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/indie/watermark/trace` | Trace Watermark | Yes |

---

## Outreach & Community

### advocacy

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/advocacy/letter-templates` | List Letter Templates |  |
| POST | `/api/v1/advocacy/letter-templates` | Create Letter Template | Yes |
| DELETE | `/api/v1/advocacy/letter-templates/{template_id}` | Delete Letter Template | Yes |
| GET | `/api/v1/advocacy/letter-templates/{template_id}` | Get Letter Template |  |
| PUT | `/api/v1/advocacy/letter-templates/{template_id}` | Update Letter Template | Yes |
| GET | `/api/v1/advocacy/reps` | Lookup Reps |  |

### bookmobile

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/bookmobile` | List Bookmobile Routes | Yes |
| GET | `/api/v1/bookmobile/schedule` | Get Bookmobile Schedule | Yes |
| GET | `/api/v1/bookmobile/stops` | List Bookmobile Stops | Yes |

### community

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/community/admin/cookie` | Set Cookie Of Week | Yes |
| POST | `/api/v1/community/admin/ernie` | Report Ernie Sighting | Yes |
| POST | `/api/v1/community/admin/staff` | Create Staff Bio | Yes |
| DELETE | `/api/v1/community/admin/staff/{staff_id}` | Delete Staff Bio | Yes |
| GET | `/api/v1/community/admin/staff/{staff_id}` | Get Staff Bio | Yes |
| PUT | `/api/v1/community/admin/staff/{staff_id}` | Update Staff Bio | Yes |
| GET | `/api/v1/community/cookie` | Get Cookie Of Week |  |
| GET | `/api/v1/community/cookie/history` | Get Cookie History |  |
| GET | `/api/v1/community/ernie` | Get Latest Ernie Sighting |  |
| GET | `/api/v1/community/ernie/history` | Get Ernie History |  |
| GET | `/api/v1/community/staff` | List Staff Bios |  |
| GET | `/api/v1/community/staff/me` | Get My Bio | Yes |
| PUT | `/api/v1/community/staff/me` | Update My Bio | Yes |
| GET | `/api/v1/community/staff/{staff_id}` | Get Staff Bio |  |

### immigrant-services

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/immigrant-services/citizenship-resources` | List Citizenship Resources |  |
| POST | `/api/v1/immigrant-services/citizenship-resources` | Create Citizenship Resource | Yes |
| DELETE | `/api/v1/immigrant-services/citizenship-resources/{resource_id}` | Delete Citizenship Resource | Yes |
| GET | `/api/v1/immigrant-services/citizenship-resources/{resource_id}` | Get Citizenship Resource |  |
| PATCH | `/api/v1/immigrant-services/citizenship-resources/{resource_id}` | Update Citizenship Resource | Yes |
| GET | `/api/v1/immigrant-services/community-liaison-contacts` | List Community Liaison Contacts |  |
| POST | `/api/v1/immigrant-services/community-liaison-contacts` | Create Community Liaison Contact | Yes |
| GET | `/api/v1/immigrant-services/community-liaison-contacts/{contact_id}` | Get Community Liaison Contact |  |
| PATCH | `/api/v1/immigrant-services/community-liaison-contacts/{contact_id}` | Update Community Liaison Contact | Yes |
| GET | `/api/v1/immigrant-services/conversation-circles` | List Conversation Circles |  |
| POST | `/api/v1/immigrant-services/conversation-circles` | Create Conversation Circle | Yes |
| GET | `/api/v1/immigrant-services/conversation-circles/{circle_id}` | Get Conversation Circle |  |
| PATCH | `/api/v1/immigrant-services/conversation-circles/{circle_id}` | Update Conversation Circle | Yes |
| GET | `/api/v1/immigrant-services/cultural-programs` | List Cultural Programs |  |
| POST | `/api/v1/immigrant-services/cultural-programs` | Create Cultural Program | Yes |
| GET | `/api/v1/immigrant-services/cultural-programs/{program_id}` | Get Cultural Program |  |
| PATCH | `/api/v1/immigrant-services/cultural-programs/{program_id}` | Update Cultural Program | Yes |
| GET | `/api/v1/immigrant-services/esl-classes` | List Esl Classes |  |
| POST | `/api/v1/immigrant-services/esl-classes` | Create Esl Class | Yes |
| DELETE | `/api/v1/immigrant-services/esl-classes/{class_id}` | Delete Esl Class | Yes |
| GET | `/api/v1/immigrant-services/esl-classes/{class_id}` | Get Esl Class |  |
| PATCH | `/api/v1/immigrant-services/esl-classes/{class_id}` | Update Esl Class | Yes |
| POST | `/api/v1/immigrant-services/esl-enrollments` | Create Esl Enrollment | Yes |
| PATCH | `/api/v1/immigrant-services/esl-enrollments/{enrollment_id}` | Update Esl Enrollment | Yes |
| GET | `/api/v1/immigrant-services/impact-stories` | List Impact Stories |  |
| POST | `/api/v1/immigrant-services/impact-stories` | Create Impact Story | Yes |
| GET | `/api/v1/immigrant-services/impact-stories/{story_id}` | Get Impact Story |  |
| PATCH | `/api/v1/immigrant-services/impact-stories/{story_id}` | Update Impact Story | Yes |
| GET | `/api/v1/immigrant-services/multilingual-resources` | List Multilingual Resources |  |
| POST | `/api/v1/immigrant-services/multilingual-resources` | Create Multilingual Resource | Yes |
| GET | `/api/v1/immigrant-services/multilingual-resources/{resource_id}` | Get Multilingual Resource |  |
| PATCH | `/api/v1/immigrant-services/multilingual-resources/{resource_id}` | Update Multilingual Resource | Yes |
| GET | `/api/v1/immigrant-services/partner-organizations` | List Partner Organizations |  |
| POST | `/api/v1/immigrant-services/partner-organizations` | Create Partner Organization | Yes |
| GET | `/api/v1/immigrant-services/partner-organizations/{org_id}` | Get Partner Organization |  |
| PATCH | `/api/v1/immigrant-services/partner-organizations/{org_id}` | Update Partner Organization | Yes |
| GET | `/api/v1/immigrant-services/translation-requests` | List Translation Requests |  |
| POST | `/api/v1/immigrant-services/translation-requests` | Create Translation Request | Yes |
| PATCH | `/api/v1/immigrant-services/translation-requests/{request_id}` | Update Translation Request | Yes |
| GET | `/api/v1/immigrant-services/translation-services` | List Translation Services |  |
| POST | `/api/v1/immigrant-services/translation-services` | Create Translation Service | Yes |
| GET | `/api/v1/immigrant-services/translation-services/{service_id}` | Get Translation Service |  |
| PATCH | `/api/v1/immigrant-services/translation-services/{service_id}` | Update Translation Service | Yes |
| GET | `/api/v1/immigrant-services/welcome-packets` | List Welcome Packets |  |
| POST | `/api/v1/immigrant-services/welcome-packets` | Create Welcome Packet | Yes |
| GET | `/api/v1/immigrant-services/welcome-packets/{packet_id}` | Get Welcome Packet |  |
| PATCH | `/api/v1/immigrant-services/welcome-packets/{packet_id}` | Update Welcome Packet | Yes |

### outreach

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/outreach/bulk-checkouts` | List Bulk Checkouts | Yes |
| POST | `/api/v1/outreach/bulk-checkouts` | Create Bulk Checkout | Yes |
| GET | `/api/v1/outreach/bulk-checkouts/{checkout_id}` | Get Bulk Checkout | Yes |
| POST | `/api/v1/outreach/bulk-checkouts/{checkout_id}/items` | Add Items To Bulk Checkout | Yes |
| POST | `/api/v1/outreach/bulk-checkouts/{checkout_id}/return` | Return Bulk Checkout Item | Yes |
| POST | `/api/v1/outreach/bulk-checkouts/{checkout_id}/return-all` | Return All Bulk Checkout Items | Yes |
| GET | `/api/v1/outreach/dashboard` | Get Outreach Dashboard | Yes |
| GET | `/api/v1/outreach/deposits` | List Deposits | Yes |
| POST | `/api/v1/outreach/deposits` | Collect Deposit | Yes |
| POST | `/api/v1/outreach/deposits/{deposit_id}/apply` | Apply Deposit | Yes |
| POST | `/api/v1/outreach/deposits/{deposit_id}/refund` | Refund Deposit | Yes |
| GET | `/api/v1/outreach/institutional-cards` | List Institutional Cards | Yes |
| POST | `/api/v1/outreach/institutional-cards` | Create Institutional Card | Yes |
| GET | `/api/v1/outreach/institutional-cards/{card_id}` | Get Institutional Card | Yes |
| PATCH | `/api/v1/outreach/institutional-cards/{card_id}` | Update Institutional Card | Yes |
| POST | `/api/v1/outreach/institutional-cards/{card_id}/checkout` | Institutional Checkout | Yes |
| GET | `/api/v1/outreach/institutional-cards/{card_id}/checkouts` | List Institutional Checkouts | Yes |
| GET | `/api/v1/outreach/partners` | List Partners | Yes |
| POST | `/api/v1/outreach/partners` | Create Partner | Yes |
| DELETE | `/api/v1/outreach/partners/{partner_id}` | Delete Partner | Yes |
| GET | `/api/v1/outreach/partners/{partner_id}` | Get Partner | Yes |
| PATCH | `/api/v1/outreach/partners/{partner_id}` | Update Partner | Yes |
| GET | `/api/v1/outreach/partners/{partner_id}/contacts` | List Partner Contacts | Yes |
| POST | `/api/v1/outreach/partners/{partner_id}/contacts` | Add Partner Contact | Yes |
| POST | `/api/v1/outreach/reports` | Create Outreach Report | Yes |
| POST | `/api/v1/outreach/reports/generate` | Generate Outreach Report | Yes |
| GET | `/api/v1/outreach/statistics` | Get Outreach Statistics | Yes |
| GET | `/api/v1/outreach/statistics/monthly` | Get Monthly Statistics | Yes |
| GET | `/api/v1/outreach/visits` | List Visits | Yes |
| POST | `/api/v1/outreach/visits` | Schedule Visit | Yes |
| GET | `/api/v1/outreach/visits/{visit_id}` | Get Visit | Yes |
| PATCH | `/api/v1/outreach/visits/{visit_id}` | Update Visit | Yes |
| POST | `/api/v1/outreach/visits/{visit_id}/cancel` | Cancel Visit | Yes |
| POST | `/api/v1/outreach/visits/{visit_id}/complete` | Complete Visit | Yes |

### partner-collaboration

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/partner-collaboration/agreements` | Create Agreement | Yes |
| GET | `/api/v1/partner-collaboration/agreements/partner/{partner_id}` | Get Partner Agreements | Yes |
| POST | `/api/v1/partner-collaboration/agreements/{agreement_id}/sign` | Sign Agreement | Yes |
| POST | `/api/v1/partner-collaboration/contacts` | Add Partner Contact | Yes |
| GET | `/api/v1/partner-collaboration/contacts/partner/{partner_id}` | Get Partner Contacts | Yes |
| PUT | `/api/v1/partner-collaboration/contacts/{contact_id}` | Update Partner Contact | Yes |
| POST | `/api/v1/partner-collaboration/events` | Create Shared Event | Yes |
| GET | `/api/v1/partner-collaboration/events/partner/{partner_id}` | Get Partner Events | Yes |
| PUT | `/api/v1/partner-collaboration/events/{event_id}` | Update Shared Event | Yes |
| GET | `/api/v1/partner-collaboration/grants` | List Grant Opportunities | Yes |
| POST | `/api/v1/partner-collaboration/grants` | Create Grant Opportunity | Yes |
| POST | `/api/v1/partner-collaboration/impact-reports` | Create Impact Report | Yes |
| GET | `/api/v1/partner-collaboration/impact-reports/partner/{partner_id}` | Get Partner Impact Reports | Yes |
| POST | `/api/v1/partner-collaboration/meetings` | Create Meeting | Yes |
| GET | `/api/v1/partner-collaboration/meetings/partner/{partner_id}` | Get Partner Meetings | Yes |
| POST | `/api/v1/partner-collaboration/programs` | Create Program | Yes |
| GET | `/api/v1/partner-collaboration/programs/partner/{partner_id}` | Get Partner Programs | Yes |
| POST | `/api/v1/partner-collaboration/programs/{program_id}/sessions` | Add Program Session | Yes |
| POST | `/api/v1/partner-collaboration/recognition` | Create Recognition | Yes |
| GET | `/api/v1/partner-collaboration/recognition/partner/{partner_id}` | Get Partner Recognition | Yes |
| POST | `/api/v1/partner-collaboration/resource-requests` | Create Resource Request | Yes |
| GET | `/api/v1/partner-collaboration/resource-requests/partner/{partner_id}` | Get Partner Resource Requests | Yes |
| PUT | `/api/v1/partner-collaboration/resource-requests/{request_id}` | Update Resource Request | Yes |
| POST | `/api/v1/partner-collaboration/resource-requests/{request_id}/approve` | Approve Resource Request | Yes |
| POST | `/api/v1/partner-collaboration/thank-you` | Send Thank You | Yes |
| GET | `/api/v1/partner-collaboration/thank-you/partner/{partner_id}` | Get Thank You Messages | Yes |

### public-positivity

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/public/positivity` | Submit Patron Positivity |  |

### volunteers

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/volunteers/applications` | List Volunteer Applications | Yes |
| POST | `/api/v1/volunteers/applications/{app_id}/review` | Review Application | Yes |
| POST | `/api/v1/volunteers/apply` | Apply As Volunteer | Yes |
| POST | `/api/v1/volunteers/apply/submit/{application_id}` | Submit Application For Review | Yes |
| POST | `/api/v1/volunteers/background-checks/{volunteer_id}` | Initiate Background Check | Yes |
| GET | `/api/v1/volunteers/config/roles` | Get Volunteer Roles | Yes |
| GET | `/api/v1/volunteers/config/skill-levels` | Get Skill Levels | Yes |
| POST | `/api/v1/volunteers/hour-logs/{log_id}/verify` | Verify Hours | Yes |
| GET | `/api/v1/volunteers/me` | Get My Volunteer Profile | Yes |
| GET | `/api/v1/volunteers/shifts` | List Available Shifts |  |
| POST | `/api/v1/volunteers/shifts` | Create Shift | Yes |
| POST | `/api/v1/volunteers/shifts/{shift_id}/signup` | Signup For Shift | Yes |
| POST | `/api/v1/volunteers/signups/{signup_id}/confirm` | Confirm Shift Signup | Yes |
| GET | `/api/v1/volunteers/{volunteer_id}/appreciation` | Get Volunteer Appreciation |  |
| POST | `/api/v1/volunteers/{volunteer_id}/appreciation` | Record Appreciation | Yes |
| POST | `/api/v1/volunteers/{volunteer_id}/availability` | Set Availability | Yes |
| GET | `/api/v1/volunteers/{volunteer_id}/background-check` | Get Background Check | Yes |
| POST | `/api/v1/volunteers/{volunteer_id}/communicate` | Send Volunteer Communication | Yes |
| GET | `/api/v1/volunteers/{volunteer_id}/hours` | Get Volunteer Hours | Yes |
| POST | `/api/v1/volunteers/{volunteer_id}/hours/log` | Log Volunteer Hours | Yes |
| GET | `/api/v1/volunteers/{volunteer_id}/milestones` | Get Volunteer Milestones |  |
| POST | `/api/v1/volunteers/{volunteer_id}/recognition` | Record Recognition | Yes |
| POST | `/api/v1/volunteers/{volunteer_id}/reference-letter` | Generate Reference Letter | Yes |
| GET | `/api/v1/volunteers/{volunteer_id}/reference-letters` | Get Volunteer Reference Letters | Yes |
| GET | `/api/v1/volunteers/{volunteer_id}/skill-matches` | Get Skill Matches | Yes |
| POST | `/api/v1/volunteers/{volunteer_id}/skills` | Add Volunteer Skill | Yes |
| GET | `/api/v1/volunteers/{volunteer_id}/training` | Get Volunteer Training | Yes |
| POST | `/api/v1/volunteers/{volunteer_id}/training/{training_id}/complete` | Mark Training Complete | Yes |
| POST | `/api/v1/volunteers/{volunteer_id}/training/{training_type_id}` | Assign Training | Yes |

---

## Home Delivery

### home-delivery

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/home-delivery/applications` | List Applications | Yes |
| POST | `/api/v1/home-delivery/applications` | Create Application | Yes |
| GET | `/api/v1/home-delivery/applications/my` | Get My Applications | Yes |
| GET | `/api/v1/home-delivery/enrollment/my` | Get My Enrollment | Yes |
| PATCH | `/api/v1/home-delivery/enrollment/my` | Update My Enrollment | Yes |
| GET | `/api/v1/home-delivery/enrollment/my/pause` | Get Enrollment My Pause | Yes |
| POST | `/api/v1/home-delivery/enrollment/my/pause` | Pause My Enrollment | Yes |
| GET | `/api/v1/home-delivery/enrollment/my/preferences` | Get Enrollment My Preferences | Yes |
| PATCH | `/api/v1/home-delivery/enrollment/my/preferences` | Update My Reading Preferences | Yes |
| GET | `/api/v1/home-delivery/enrollment/my/resume` | Get Enrollment My Resume | Yes |
| POST | `/api/v1/home-delivery/enrollment/my/resume` | Resume My Enrollment | Yes |
| GET | `/api/v1/home-delivery/item-requests` | Get Item Requests | Yes |
| POST | `/api/v1/home-delivery/item-requests` | Create Item Request | Yes |
| GET | `/api/v1/home-delivery/item-requests/my` | Get My Item Requests | Yes |
| GET | `/api/v1/home-delivery/staff/applications` | List Applications | Yes |
| GET | `/api/v1/home-delivery/staff/applications/{application_id}` | Get Application | Yes |
| POST | `/api/v1/home-delivery/staff/applications/{application_id}/review` | Review Application | Yes |
| GET | `/api/v1/home-delivery/staff/enrollments` | List Enrollments | Yes |
| POST | `/api/v1/home-delivery/staff/enrollments` | Create Enrollment | Yes |
| GET | `/api/v1/home-delivery/staff/enrollments/{enrollment_id}` | Get Enrollment | Yes |
| PATCH | `/api/v1/home-delivery/staff/enrollments/{enrollment_id}` | Update Enrollment | Yes |
| GET | `/api/v1/home-delivery/staff/enrollments/{enrollment_id}/item-requests` | Get Enrollment Item Requests | Yes |
| GET | `/api/v1/home-delivery/staff/enrollments/{enrollment_id}/preferences` | Get Reading Preferences | Yes |
| PATCH | `/api/v1/home-delivery/staff/enrollments/{enrollment_id}/preferences` | Update Reading Preferences | Yes |
| POST | `/api/v1/home-delivery/staff/enrollments/{enrollment_id}/status` | Update Enrollment Status | Yes |

### home-delivery-deliveries

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/home-delivery/deliveries/my` | Get My Deliveries | Yes |
| GET | `/api/v1/home-delivery/deliveries/my/tracking/{delivery_id}` | Track My Delivery | Yes |
| GET | `/api/v1/home-delivery/deliveries/my/upcoming` | Get My Upcoming Deliveries | Yes |
| GET | `/api/v1/home-delivery/deliveries/my/{delivery_id}` | Get My Delivery | Yes |
| POST | `/api/v1/home-delivery/deliveries/my/{delivery_id}/reschedule` | Reschedule My Delivery | Yes |
| POST | `/api/v1/home-delivery/deliveries/{delivery_id}/feedback` | Submit Feedback | Yes |
| GET | `/api/v1/home-delivery/staff/deliveries` | List Deliveries | Yes |
| POST | `/api/v1/home-delivery/staff/deliveries` | Create Delivery | Yes |
| GET | `/api/v1/home-delivery/staff/deliveries/{delivery_id}` | Get Delivery | Yes |
| PATCH | `/api/v1/home-delivery/staff/deliveries/{delivery_id}` | Update Delivery | Yes |
| GET | `/api/v1/home-delivery/staff/deliveries/{delivery_id}/items` | Get Delivery Items | Yes |
| POST | `/api/v1/home-delivery/staff/deliveries/{delivery_id}/items` | Add Item To Delivery | Yes |
| DELETE | `/api/v1/home-delivery/staff/deliveries/{delivery_id}/items/{item_id}` | Remove Item From Delivery | Yes |
| PATCH | `/api/v1/home-delivery/staff/deliveries/{delivery_id}/items/{item_id}` | Update Delivery Item | Yes |
| POST | `/api/v1/home-delivery/staff/deliveries/{delivery_id}/status` | Update Delivery Status | Yes |
| GET | `/api/v1/home-delivery/staff/feedback/requiring-followup` | Get Feedback Requiring Followup | Yes |
| POST | `/api/v1/home-delivery/staff/feedback/{feedback_id}/follow-up` | Complete Feedback Followup | Yes |
| GET | `/api/v1/home-delivery/staff/routes` | List Routes | Yes |
| POST | `/api/v1/home-delivery/staff/routes` | Create Route | Yes |
| GET | `/api/v1/home-delivery/staff/routes/{route_id}` | Get Route | Yes |
| PATCH | `/api/v1/home-delivery/staff/routes/{route_id}` | Update Route | Yes |
| POST | `/api/v1/home-delivery/staff/routes/{route_id}/assign-deliveries` | Assign Deliveries To Route | Yes |
| POST | `/api/v1/home-delivery/staff/routes/{route_id}/optimize` | Optimize Route | Yes |
| POST | `/api/v1/home-delivery/staff/routes/{route_id}/status` | Update Route Status | Yes |

### home-delivery-reports

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/home-delivery/reports/analytics/deliveries` | Get Delivery Analytics | Yes |
| GET | `/api/v1/home-delivery/reports/analytics/service` | Get Service Analytics | Yes |
| GET | `/api/v1/home-delivery/reports/analytics/volunteers` | Get Volunteer Analytics | Yes |
| GET | `/api/v1/home-delivery/reports/application-pipeline` | Get Application Pipeline | Yes |
| GET | `/api/v1/home-delivery/reports/deliveries` | Get Delivery Reports | Yes |
| POST | `/api/v1/home-delivery/reports/export` | Request Export | Yes |
| GET | `/api/v1/home-delivery/reports/export/{export_id}` | Get Export Status | Yes |
| GET | `/api/v1/home-delivery/reports/export/{export_id}/download` | Download Export | Yes |
| GET | `/api/v1/home-delivery/reports/full` | Get Full Report | Yes |
| GET | `/api/v1/home-delivery/reports/patrons` | Get Patron Reports | Yes |
| GET | `/api/v1/home-delivery/reports/route-suggestions` | Get Route Suggestions | Yes |
| GET | `/api/v1/home-delivery/reports/satisfaction-metrics` | Get Satisfaction Metrics | Yes |
| GET | `/api/v1/home-delivery/reports/summary` | Get Summary Stats | Yes |
| GET | `/api/v1/home-delivery/reports/volunteer-recognition` | Get Volunteer Recognition | Yes |
| GET | `/api/v1/home-delivery/reports/volunteers` | Get Volunteer Reports | Yes |

### home-delivery-volunteers

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/home-delivery/volunteers` | List Volunteers | Yes |
| POST | `/api/v1/home-delivery/volunteers/hours/{log_id}/verify` | Verify Volunteer Hours | Yes |
| GET | `/api/v1/home-delivery/volunteers/my-hours` | Get My Hours | Yes |
| GET | `/api/v1/home-delivery/volunteers/my-profile` | Get My Volunteer Profile | Yes |
| PATCH | `/api/v1/home-delivery/volunteers/my-profile` | Update My Volunteer Profile | Yes |
| POST | `/api/v1/home-delivery/volunteers/register` | Register As Volunteer | Yes |
| GET | `/api/v1/home-delivery/volunteers/{volunteer_id}` | Get Volunteer | Yes |
| PATCH | `/api/v1/home-delivery/volunteers/{volunteer_id}` | Update Volunteer | Yes |
| GET | `/api/v1/home-delivery/volunteers/{volunteer_id}/hours` | Get Volunteer Hours | Yes |
| POST | `/api/v1/home-delivery/volunteers/{volunteer_id}/hours` | Log Volunteer Hours | Yes |
| GET | `/api/v1/home-delivery/volunteers/{volunteer_id}/schedule` | Get Volunteer Schedule | Yes |
| POST | `/api/v1/home-delivery/volunteers/{volunteer_id}/schedule` | Create Schedule Entry | Yes |
| DELETE | `/api/v1/home-delivery/volunteers/{volunteer_id}/schedule/{schedule_date}` | Delete Schedule Entry | Yes |
| POST | `/api/v1/home-delivery/volunteers/{volunteer_id}/status` | Update Volunteer Status | Yes |

---

## Learning & Literacy

### Learning Platform

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/learning-platform/analytics/courses/{course_id}` | Get Course Analytics | Yes |
| GET | `/api/v1/learning-platform/analytics/summary` | Get Platform Analytics | Yes |
| GET | `/api/v1/learning-platform/assessments` | Get Available Assessments | Yes |
| POST | `/api/v1/learning-platform/assessments` | Create Assessment | Yes |
| POST | `/api/v1/learning-platform/assessments/attempts/{attempt_id}/submit` | Submit Assessment Attempt | Yes |
| POST | `/api/v1/learning-platform/assessments/{assessment_id}/start` | Start Assessment Attempt | Yes |
| GET | `/api/v1/learning-platform/badges` | Get Available Badges | Yes |
| GET | `/api/v1/learning-platform/badges/earned` | Get Earned Badges | Yes |
| POST | `/api/v1/learning-platform/badges/{badge_id}/showcase` | Toggle Badge Showcase | Yes |
| POST | `/api/v1/learning-platform/checkpoints/{checkpoint_id}/submit` | Submit Checkpoint | Yes |
| GET | `/api/v1/learning-platform/dashboard` | Get Learning Dashboard | Yes |
| POST | `/api/v1/learning-platform/events/track` | Track Engagement Event | Yes |
| GET | `/api/v1/learning-platform/interests` | Get User Interests | Yes |
| POST | `/api/v1/learning-platform/interests` | Add User Interest | Yes |
| GET | `/api/v1/learning-platform/milestones` | Get Available Milestones | Yes |
| GET | `/api/v1/learning-platform/milestones/{milestone_id}` | Get Milestone Detail | Yes |
| GET | `/api/v1/learning-platform/objectives` | Get Learning Objectives | Yes |
| POST | `/api/v1/learning-platform/objectives` | Create Learning Objective | Yes |
| PATCH | `/api/v1/learning-platform/objectives/{objective_id}` | Update Learning Objective | Yes |
| GET | `/api/v1/learning-platform/recommendations/courses` | Get Course Recommendations | Yes |
| GET | `/api/v1/learning-platform/recommendations/paths` | Get Path Recommendations | Yes |
| POST | `/api/v1/learning-platform/recommendations/{recommendation_id}/dismiss` | Dismiss Recommendation | Yes |
| GET | `/api/v1/learning-platform/reports/latest` | Get Latest Report | Yes |
| GET | `/api/v1/learning-platform/reports/my-learning` | Get My Learning Reports | Yes |
| GET | `/api/v1/learning-platform/sessions/history` | Get Study Sessions | Yes |
| POST | `/api/v1/learning-platform/sessions/start` | Start Study Session | Yes |
| POST | `/api/v1/learning-platform/sessions/{session_id}/end` | End Study Session | Yes |
| GET | `/api/v1/learning-platform/streak` | Get Learning Streak | Yes |
| POST | `/api/v1/learning-platform/streak/freeze` | Use Streak Freeze | Yes |

### learning

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/learning/admin/courses` | List All Courses Admin | Yes |
| GET | `/api/v1/learning/courses` | List Courses | Yes |
| POST | `/api/v1/learning/courses` | Create Course | Yes |
| DELETE | `/api/v1/learning/courses/{course_id}` | Delete Course | Yes |
| GET | `/api/v1/learning/courses/{course_id}` | Get Course | Yes |
| PUT | `/api/v1/learning/courses/{course_id}` | Update Course | Yes |
| GET | `/api/v1/learning/courses/{course_id}/enroll` | Get Courses  Course Id  Enroll | Yes |
| POST | `/api/v1/learning/courses/{course_id}/enroll` | Enroll In Course | Yes |
| GET | `/api/v1/learning/courses/{course_id}/modules` | Get Courses  Course Id  Modules | Yes |
| POST | `/api/v1/learning/courses/{course_id}/modules` | Create Module | Yes |
| GET | `/api/v1/learning/courses/{course_id}/prerequisites` | Get Course Prerequisites | Yes |
| GET | `/api/v1/learning/external-resources` | List External Resources | Yes |
| POST | `/api/v1/learning/external-resources` | Create External Resource | Yes |
| GET | `/api/v1/learning/external-resources/user/enrollments` | Get User External Resource Enrollments | Yes |
| DELETE | `/api/v1/learning/external-resources/{resource_id}` | Delete External Resource | Yes |
| GET | `/api/v1/learning/external-resources/{resource_id}` | Get External Resource | Yes |
| PATCH | `/api/v1/learning/external-resources/{resource_id}` | Update External Resource | Yes |
| GET | `/api/v1/learning/external-resources/{resource_id}/click` | Get External Resources  Resource Id  Click | Yes |
| POST | `/api/v1/learning/external-resources/{resource_id}/click` | Track External Resource Click | Yes |
| GET | `/api/v1/learning/external-resources/{resource_id}/complete` | Get External Resources  Resource Id  Complete | Yes |
| POST | `/api/v1/learning/external-resources/{resource_id}/complete` | Mark External Resource Complete | Yes |
| GET | `/api/v1/learning/external-resources/{resource_id}/rate` | Get External Resources  Resource Id  Rate | Yes |
| POST | `/api/v1/learning/external-resources/{resource_id}/rate` | Rate External Resource | Yes |
| DELETE | `/api/v1/learning/lessons/{lesson_id}` | Delete Lesson | Yes |
| PUT | `/api/v1/learning/lessons/{lesson_id}` | Update Lesson | Yes |
| DELETE | `/api/v1/learning/modules/{module_id}` | Delete Module | Yes |
| PUT | `/api/v1/learning/modules/{module_id}` | Update Module | Yes |
| POST | `/api/v1/learning/modules/{module_id}/lessons` | Create Lesson | Yes |
| GET | `/api/v1/learning/my-courses` | List My Courses | Yes |
| GET | `/api/v1/learning/progress/{course_id}` | Get Course Progress | Yes |

### learning-certificates

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/learning/certificates` | List Certificates | Yes |
| GET | `/api/v1/learning/certificates/{cert_number}/verify` | Verify Certificate |  |
| GET | `/api/v1/learning/certificates/{course_id}/download` | Download Certificate Pdf | Yes |
| GET | `/api/v1/learning/courses/{course_id}/certificate` | Get Courses  Course Id  Certificate | Yes |
| POST | `/api/v1/learning/courses/{course_id}/certificate` | Generate Certificate | Yes |
| GET | `/api/v1/learning/courses/{course_id}/certificate/pdf` | Download Certificate Pdf Alias | Yes |

### learning-feedback

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/learning/admin/feedback` | List Feedback | Yes |
| DELETE | `/api/v1/learning/admin/feedback/{feedback_id}` | Delete Feedback | Yes |
| PATCH | `/api/v1/learning/admin/feedback/{feedback_id}` | Update Feedback | Yes |
| GET | `/api/v1/learning/courses/{course_id}/reviews` | Get Course Reviews | Yes |
| POST | `/api/v1/learning/courses/{course_id}/reviews` | Submit Course Review | Yes |
| POST | `/api/v1/learning/feedback` | Submit Feedback | Yes |

### learning-gamification

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/learning/gamification/achievements` | Get All Achievements | Yes |
| GET | `/api/v1/learning/gamification/analytics` | Get Comprehensive Analytics | Yes |
| GET | `/api/v1/learning/gamification/my-achievements` | Get My Achievements | Yes |
| GET | `/api/v1/learning/gamification/stats` | Get My Stats | Yes |
| GET | `/api/v1/learning/gamification/weekly-activity` | Get Weekly Activity | Yes |

### learning-lessons

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/learning/courses/{course_id}/view` | Track Course View | Yes |
| GET | `/api/v1/learning/lessons/{lesson_id}` | Get Lesson | Yes |
| DELETE | `/api/v1/learning/lessons/{lesson_id}/bookmark` | Remove Bookmark | Yes |
| POST | `/api/v1/learning/lessons/{lesson_id}/bookmark` | Add Bookmark | Yes |
| GET | `/api/v1/learning/lessons/{lesson_id}/complete` | Get Lesson Completion Status | Yes |
| POST | `/api/v1/learning/lessons/{lesson_id}/complete` | Complete Lesson | Yes |
| PUT | `/api/v1/learning/lessons/{lesson_id}/position` | Save Lesson Position | Yes |
| PUT | `/api/v1/learning/lessons/{lesson_id}/progress` | Update Lesson Progress | Yes |
| GET | `/api/v1/learning/my-bookmarks` | Get Bookmarks | Yes |
| GET | `/api/v1/learning/my-recent-courses` | Get Recent Courses | Yes |
| GET | `/api/v1/learning/preferences` | Get Preferences | Yes |
| PUT | `/api/v1/learning/preferences` | Update Preferences | Yes |

### learning-paths

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/learning-paths` | List Learning Paths | Yes |
| POST | `/api/v1/learning-paths` | Create Learning Path | Yes |
| DELETE | `/api/v1/learning-paths/courses/{path_course_id}` | Remove Course From Path | Yes |
| GET | `/api/v1/learning-paths/courses/{path_course_id}` | Get Courses  Path Course Id  | Yes |
| PUT | `/api/v1/learning-paths/courses/{path_course_id}` | Update Path Course | Yes |
| GET | `/api/v1/learning-paths/enrollments/my` | Get My Enrollments | Yes |
| DELETE | `/api/v1/learning-paths/{path_id}` | Delete Learning Path | Yes |
| GET | `/api/v1/learning-paths/{path_id}` | Get Learning Path Detail | Yes |
| PUT | `/api/v1/learning-paths/{path_id}` | Update Learning Path | Yes |
| POST | `/api/v1/learning-paths/{path_id}/courses` | Add Course To Path | Yes |
| POST | `/api/v1/learning-paths/{path_id}/enroll` | Enroll In Path | Yes |
| POST | `/api/v1/learning-paths/{path_id}/progress` | Update Course Progress | Yes |

### learning-quizzes

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/learning/lessons/{lesson_id}/quiz/start` | Get Lessons  Lesson Id  Quiz Start Status | Yes |
| POST | `/api/v1/learning/lessons/{lesson_id}/quiz/start` | Start Quiz Attempt | Yes |
| GET | `/api/v1/learning/lessons/{lesson_id}/quiz/submit` | Get Lessons  Lesson Id  Quiz Submit | Yes |
| POST | `/api/v1/learning/lessons/{lesson_id}/quiz/submit` | Submit Quiz | Yes |

### literacy_learners

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/literacy/learners` | List Learners |  |
| POST | `/api/v1/literacy/learners` | Create Learner |  |
| GET | `/api/v1/literacy/learners/{learner_id}` | Get Learner |  |
| PUT | `/api/v1/literacy/learners/{learner_id}` | Update Learner |  |
| POST | `/api/v1/literacy/learners/{learner_id}/assessments` | Create Assessment |  |
| GET | `/api/v1/literacy/learners/{learner_id}/goals` | List Learner Goals |  |
| POST | `/api/v1/literacy/learners/{learner_id}/goals` | Create Goal |  |
| GET | `/api/v1/literacy/learners/{learner_id}/progress` | Get Progress |  |

### literacy_matching

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/literacy/learner-matching` | Find Tutors For Learner |  |
| POST | `/api/v1/literacy/matches` | Create Match |  |
| GET | `/api/v1/literacy/matches/{match_id}` | Get Match |  |
| POST | `/api/v1/literacy/matches/{match_id}/activate` | Activate Match |  |
| POST | `/api/v1/literacy/matches/{match_id}/end` | End Match |  |
| GET | `/api/v1/literacy/sessions` | List Sessions |  |
| POST | `/api/v1/literacy/sessions/schedule` | Schedule Session |  |
| GET | `/api/v1/literacy/sessions/{session_id}` | Get Session |  |
| PUT | `/api/v1/literacy/sessions/{session_id}` | Update Session |  |
| POST | `/api/v1/literacy/sessions/{session_id}/log` | Log Session |  |
| POST | `/api/v1/literacy/sessions/{session_id}/notes` | Add Session Notes |  |

### literacy_outcomes

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/literacy/cohorts` | Create Cohort |  |
| GET | `/api/v1/literacy/cohorts/{cohort_id}` | Get Cohort Analysis |  |
| POST | `/api/v1/literacy/cohorts/{cohort_id}/add-learner` | Add Learner To Cohort |  |
| GET | `/api/v1/literacy/outcomes` | List Outcomes |  |
| GET | `/api/v1/literacy/outcomes/ged-completions` | Get Ged Completions |  |
| POST | `/api/v1/literacy/outcomes/{learner_id}/record` | Record Outcome |  |
| GET | `/api/v1/literacy/reports/impact` | Get Impact Metrics |  |
| GET | `/api/v1/literacy/reports/outcomes` | Get Outcome Statistics |  |

### literacy_tutors

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/literacy/tutors/register` | Register Tutor |  |
| GET | `/api/v1/literacy/tutors/search` | Search Tutors |  |
| GET | `/api/v1/literacy/tutors/{tutor_id}` | Get Tutor |  |
| PUT | `/api/v1/literacy/tutors/{tutor_id}` | Update Tutor |  |
| GET | `/api/v1/literacy/tutors/{tutor_id}/availability` | Get Availability |  |
| PUT | `/api/v1/literacy/tutors/{tutor_id}/availability` | Set Availability |  |
| POST | `/api/v1/literacy/tutors/{tutor_id}/qualifications` | Add Qualification |  |
| POST | `/api/v1/literacy/tutors/{tutor_id}/training` | Record Training |  |
| GET | `/api/v1/literacy/tutors/{tutor_id}/training-history` | Get Training History |  |

---

## Legal Resources

### legal-bankruptcy

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/legal/bankruptcy/courts` | List Bankruptcy Courts |  |
| GET | `/api/v1/legal/bankruptcy/recent` | Recent Filings |  |
| GET | `/api/v1/legal/bankruptcy/search` | Search Filings |  |

### legal-compliance

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| PUT | `/api/v1/legal/compliance/checklist-items/{item_id}/complete` | Complete Checklist Item | Yes |
| GET | `/api/v1/legal/compliance/requirements` | List Requirements | Yes |
| POST | `/api/v1/legal/compliance/requirements` | Create Requirement | Yes |
| GET | `/api/v1/legal/compliance/requirements/{requirement_id}` | Get Requirement | Yes |
| GET | `/api/v1/legal/compliance/requirements/{requirement_id}/checklist` | Get Requirement Checklist | Yes |
| POST | `/api/v1/legal/compliance/requirements/{requirement_id}/checklist` | Add Checklist Item | Yes |
| POST | `/api/v1/legal/compliance/requirements/{requirement_id}/documents` | Link Document To Requirement | Yes |
| PUT | `/api/v1/legal/compliance/requirements/{requirement_id}/status` | Update Requirement Status | Yes |
| GET | `/api/v1/legal/courts` | List Courts |  |
| POST | `/api/v1/legal/courts` | Create Court | Yes |
| GET | `/api/v1/legal/courts/{court_id}` | Get Court |  |
| GET | `/api/v1/legal/deadlines/calculate` | Get Deadlines Calculate | Yes |
| POST | `/api/v1/legal/deadlines/calculate` | Calculate Deadline | Yes |
| GET | `/api/v1/legal/deadlines/rules` | List Deadline Rules |  |
| GET | `/api/v1/legal/expungement/check` | Check Expungement Check | Yes |
| POST | `/api/v1/legal/expungement/check` | Check Expungement Eligibility |  |
| GET | `/api/v1/legal/fee-waiver/check` | Get Fee Waiver Check | Yes |
| POST | `/api/v1/legal/fee-waiver/check` | Check Fee Waiver Eligibility |  |

### legal-documents

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/legal/collections` | List Collections |  |
| POST | `/api/v1/legal/collections` | Create Collection | Yes |
| GET | `/api/v1/legal/collections/slug/{slug}` | Get Collection By Slug |  |
| GET | `/api/v1/legal/collections/{collection_id}` | Get Collection |  |
| PATCH | `/api/v1/legal/collections/{collection_id}` | Update Collection | Yes |
| GET | `/api/v1/legal/collections/{collection_id}/analytics` | Get Collection Analytics | Yes |
| POST | `/api/v1/legal/collections/{collection_id}/helpful` | Record Collection Helpful |  |
| GET | `/api/v1/legal/collections/{collection_id}/related` | Get Related Collections |  |
| GET | `/api/v1/legal/documents` | List Documents | Yes |
| POST | `/api/v1/legal/documents` | Create Document | Yes |
| GET | `/api/v1/legal/documents/{document_id}` | Get Document | Yes |
| PUT | `/api/v1/legal/documents/{document_id}` | Update Document | Yes |
| POST | `/api/v1/legal/documents/{document_id}/approve` | Approve Document | Yes |
| GET | `/api/v1/legal/documents/{document_id}/audit-log` | Get Document Audit Log | Yes |
| GET | `/api/v1/legal/documents/{document_id}/versions` | List Document Versions | Yes |
| POST | `/api/v1/legal/documents/{document_id}/versions` | Create Document Version | Yes |
| GET | `/api/v1/legal/glossary` | List Glossary Terms |  |
| POST | `/api/v1/legal/glossary` | Create Glossary Term | Yes |
| GET | `/api/v1/legal/glossary/{slug}` | Get Glossary Term |  |

### legal-forms

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/legal/forms` | List Forms |  |
| POST | `/api/v1/legal/forms` | Create Form | Yes |
| GET | `/api/v1/legal/forms/search` | Get Forms Search | Yes |
| POST | `/api/v1/legal/forms/search` | Search Forms |  |
| GET | `/api/v1/legal/forms/{form_id}` | Get Form |  |
| PATCH | `/api/v1/legal/forms/{form_id}` | Update Form | Yes |
| GET | `/api/v1/legal/forms/{form_id}/download` | Get Forms  Form Id  Download | Yes |
| POST | `/api/v1/legal/forms/{form_id}/download` | Track Form Download |  |
| GET | `/api/v1/legal/packets` | List Packets |  |
| POST | `/api/v1/legal/packets` | Create Packet | Yes |
| GET | `/api/v1/legal/packets/slug/{slug}` | Get Packet By Slug |  |
| GET | `/api/v1/legal/packets/{packet_id}` | Get Packet |  |
| POST | `/api/v1/legal/wizard/start` | Start Wizard | Yes |
| POST | `/api/v1/legal/wizard/{session_token}/answer` | Submit Wizard Answer |  |
| POST | `/api/v1/legal/wizard/{session_token}/complete` | Complete Wizard |  |
| POST | `/api/v1/legal/wizard/{session_token}/help` | Request Wizard Help |  |
| GET | `/api/v1/legal/wizard/{session_token}/progress` | Get Wizard Progress | Yes |

### legal-reporting

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/legal/reporting/alerts` | List Alerts | Yes |
| POST | `/api/v1/legal/reporting/alerts` | Create Alert | Yes |
| PUT | `/api/v1/legal/reporting/alerts/{alert_id}/acknowledge` | Acknowledge Alert | Yes |
| PUT | `/api/v1/legal/reporting/alerts/{alert_id}/resolve` | Resolve Alert | Yes |
| GET | `/api/v1/legal/reporting/compliance-summary` | Get Compliance Summary | Yes |
| GET | `/api/v1/legal/reporting/dashboard` | Get Dashboard Metrics | Yes |
| GET | `/api/v1/legal/reporting/enforcement-tracking` | List Enforcement Tracking | Yes |
| GET | `/api/v1/legal/reporting/regulatory-changes` | List Regulatory Changes | Yes |
| POST | `/api/v1/legal/reporting/regulatory-changes` | Create Regulatory Change | Yes |

### legal-resources

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/legal/clinics` | List Clinics |  |
| POST | `/api/v1/legal/clinics` | Create Clinic | Yes |
| DELETE | `/api/v1/legal/clinics/registrations/{registration_id}` | Cancel Registration |  |
| GET | `/api/v1/legal/clinics/registrations/{registration_id}` | Get Clinic Registration | Yes |
| GET | `/api/v1/legal/clinics/upcoming` | Get Upcoming Clinics |  |
| GET | `/api/v1/legal/clinics/{clinic_id}` | Get Clinic |  |
| GET | `/api/v1/legal/clinics/{clinic_id}/register` | Get Clinic Registration Info | Yes |
| POST | `/api/v1/legal/clinics/{clinic_id}/register` | Register For Clinic | Yes |
| GET | `/api/v1/legal/disclaimer` | Get Disclaimer |  |
| GET | `/api/v1/legal/emergency` | List Emergency Resources |  |
| GET | `/api/v1/legal/feedback` | List Feedback | Yes |
| POST | `/api/v1/legal/feedback` | Submit Feedback |  |
| GET | `/api/v1/legal/guides` | List Guides |  |
| POST | `/api/v1/legal/guides` | Create Guide | Yes |
| GET | `/api/v1/legal/guides/slug/{slug}` | Get Guide By Slug |  |
| GET | `/api/v1/legal/guides/{guide_id}` | Get Guide |  |
| PATCH | `/api/v1/legal/guides/{guide_id}` | Update Guide | Yes |
| GET | `/api/v1/legal/guides/{guide_id}/helpful` | Get Guide Helpful Stats | Yes |
| POST | `/api/v1/legal/guides/{guide_id}/helpful` | Record Guide Feedback |  |
| GET | `/api/v1/legal/guides/{guide_id}/publish` | Get Guide Publish Status | Yes |
| POST | `/api/v1/legal/guides/{guide_id}/publish` | Publish Guide | Yes |
| GET | `/api/v1/legal/know-your-rights` | List Know Your Rights Guides |  |
| GET | `/api/v1/legal/know-your-rights/{slug}` | Get Know Your Rights Guide |  |
| GET | `/api/v1/legal/providers` | List Providers |  |
| POST | `/api/v1/legal/providers` | Create Provider | Yes |
| POST | `/api/v1/legal/providers/search` | Search Providers |  |
| GET | `/api/v1/legal/providers/{provider_id}` | Get Provider |  |
| GET | `/api/v1/legal/staff/guidelines` | List Staff Guidelines | Yes |
| GET | `/api/v1/legal/staff/guidelines/{slug}` | Get Staff Guideline | Yes |
| GET | `/api/v1/legal/topics` | List Topics |  |
| POST | `/api/v1/legal/topics` | Create Topic | Yes |
| GET | `/api/v1/legal/topics/slug/{slug}` | Get Topic By Slug |  |
| GET | `/api/v1/legal/topics/tree` | Get Topic Tree |  |
| GET | `/api/v1/legal/topics/{topic_id}` | Get Topic |  |
| PATCH | `/api/v1/legal/topics/{topic_id}` | Update Topic | Yes |

### legal-reviews

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/legal/reviews/audit-log` | Get Audit Log | Yes |
| GET | `/api/v1/legal/reviews/cycles` | List Review Cycles | Yes |
| POST | `/api/v1/legal/reviews/cycles` | Create Review Cycle | Yes |
| GET | `/api/v1/legal/reviews/cycles/{cycle_id}` | Get Review Cycle | Yes |
| POST | `/api/v1/legal/reviews/cycles/{cycle_id}/complete` | Complete Review Cycle | Yes |
| POST | `/api/v1/legal/reviews/cycles/{cycle_id}/reviews` | Add Review To Cycle | Yes |
| POST | `/api/v1/legal/reviews/cycles/{cycle_id}/start` | Start Review Cycle | Yes |
| GET | `/api/v1/legal/reviews/dashboard` | Get Reviews Dashboard | Yes |

---

## Genealogy

### genealogy

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/genealogy/archives/public` | List Public Archives |  |
| GET | `/api/v1/genealogy/archives/submissions` | List Archive Submissions | Yes |
| POST | `/api/v1/genealogy/archives/submit` | Submit Archive Item | Yes |
| GET | `/api/v1/genealogy/archives/{submission_id}` | Get Archive Submission | Yes |
| PUT | `/api/v1/genealogy/archives/{submission_id}` | Update Archive Submission | Yes |
| GET | `/api/v1/genealogy/courses` | List Genealogy Courses |  |
| POST | `/api/v1/genealogy/courses` | Create Genealogy Course | Yes |
| GET | `/api/v1/genealogy/courses/{course_id}` | Get Genealogy Course |  |
| PUT | `/api/v1/genealogy/courses/{course_id}` | Update Genealogy Course | Yes |
| GET | `/api/v1/genealogy/dashboard` | Get Genealogy Dashboard |  |
| POST | `/api/v1/genealogy/enrollment` | Enroll In Course | Yes |
| GET | `/api/v1/genealogy/inquiries` | List Genealogy Inquiries | Yes |
| POST | `/api/v1/genealogy/inquiries` | Create Genealogy Inquiry | Yes |
| GET | `/api/v1/genealogy/inquiries/{inquiry_id}` | Get Genealogy Inquiry | Yes |
| PUT | `/api/v1/genealogy/inquiries/{inquiry_id}` | Update Genealogy Inquiry | Yes |
| GET | `/api/v1/genealogy/my-enrollments` | Get My Course Enrollments | Yes |

### genealogy-research

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/genealogy/research/projects` | List My Projects | Yes |
| POST | `/api/v1/genealogy/research/projects` | Create Research Project | Yes |
| GET | `/api/v1/genealogy/research/projects/public` | List Public Projects |  |
| DELETE | `/api/v1/genealogy/research/projects/{project_id}` | Delete Research Project | Yes |
| GET | `/api/v1/genealogy/research/projects/{project_id}` | Get Research Project | Yes |
| PUT | `/api/v1/genealogy/research/projects/{project_id}` | Update Research Project | Yes |
| GET | `/api/v1/genealogy/research/projects/{project_id}/collaborators` | List Collaborators | Yes |
| POST | `/api/v1/genealogy/research/projects/{project_id}/collaborators` | Invite Collaborator | Yes |
| DELETE | `/api/v1/genealogy/research/projects/{project_id}/collaborators/{user_id}` | Remove Collaborator | Yes |
| PUT | `/api/v1/genealogy/research/projects/{project_id}/collaborators/{user_id}` | Update Collaborator Role | Yes |
| GET | `/api/v1/genealogy/research/projects/{project_id}/dashboard` | Get Project Dashboard | Yes |
| POST | `/api/v1/genealogy/research/projects/{project_id}/dna-matches` | Create Dna Match | Yes |
| GET | `/api/v1/genealogy/research/projects/{project_id}/dna-profiles` | List Dna Profiles | Yes |
| POST | `/api/v1/genealogy/research/projects/{project_id}/dna-profiles` | Create Dna Profile | Yes |
| GET | `/api/v1/genealogy/research/projects/{project_id}/dna-profiles/{profile_id}/matches` | Get Dna Matches | Yes |
| POST | `/api/v1/genealogy/research/projects/{project_id}/document-links` | Link Person To Document | Yes |
| GET | `/api/v1/genealogy/research/projects/{project_id}/documents` | List Documents | Yes |
| POST | `/api/v1/genealogy/research/projects/{project_id}/documents` | Create Document | Yes |
| GET | `/api/v1/genealogy/research/projects/{project_id}/documents/{document_id}` | Get Document | Yes |
| PUT | `/api/v1/genealogy/research/projects/{project_id}/documents/{document_id}` | Update Document | Yes |
| POST | `/api/v1/genealogy/research/projects/{project_id}/documents/{document_id}/ocr` | Process Document Ocr | Yes |
| POST | `/api/v1/genealogy/research/projects/{project_id}/external-references` | Create External Reference | Yes |
| GET | `/api/v1/genealogy/research/projects/{project_id}/family-timeline` | Get Family Timeline | Yes |
| GET | `/api/v1/genealogy/research/projects/{project_id}/guidance` | List Research Guidance | Yes |
| POST | `/api/v1/genealogy/research/projects/{project_id}/guidance/generate` | Generate Research Guidance | Yes |
| PUT | `/api/v1/genealogy/research/projects/{project_id}/guidance/{suggestion_id}/complete` | Complete Guidance | Yes |
| PUT | `/api/v1/genealogy/research/projects/{project_id}/guidance/{suggestion_id}/dismiss` | Dismiss Guidance | Yes |
| GET | `/api/v1/genealogy/research/projects/{project_id}/notes` | List Research Notes | Yes |
| POST | `/api/v1/genealogy/research/projects/{project_id}/notes` | Create Research Note | Yes |
| PUT | `/api/v1/genealogy/research/projects/{project_id}/notes/{note_id}` | Update Research Note | Yes |
| GET | `/api/v1/genealogy/research/projects/{project_id}/persons` | List Persons | Yes |
| POST | `/api/v1/genealogy/research/projects/{project_id}/persons` | Create Person | Yes |
| DELETE | `/api/v1/genealogy/research/projects/{project_id}/persons/{person_id}` | Delete Person | Yes |
| GET | `/api/v1/genealogy/research/projects/{project_id}/persons/{person_id}` | Get Person | Yes |
| PUT | `/api/v1/genealogy/research/projects/{project_id}/persons/{person_id}` | Update Person | Yes |
| GET | `/api/v1/genealogy/research/projects/{project_id}/persons/{person_id}/external-references` | Get Person External References | Yes |
| GET | `/api/v1/genealogy/research/projects/{project_id}/persons/{person_id}/relationships` | Get Person Relationships | Yes |
| GET | `/api/v1/genealogy/research/projects/{project_id}/persons/{person_id}/timeline` | Get Person Timeline | Yes |
| GET | `/api/v1/genealogy/research/projects/{project_id}/record-links` | List Record Links | Yes |
| POST | `/api/v1/genealogy/research/projects/{project_id}/record-links/analyze` | Analyze Record Links | Yes |
| PUT | `/api/v1/genealogy/research/projects/{project_id}/record-links/{link_id}` | Review Record Link | Yes |
| POST | `/api/v1/genealogy/research/projects/{project_id}/relationships` | Create Relationship | Yes |
| DELETE | `/api/v1/genealogy/research/projects/{project_id}/relationships/{relationship_id}` | Delete Relationship | Yes |
| POST | `/api/v1/genealogy/research/projects/{project_id}/search` | Search Project | Yes |
| POST | `/api/v1/genealogy/research/projects/{project_id}/timeline-events` | Create Timeline Event | Yes |
| DELETE | `/api/v1/genealogy/research/projects/{project_id}/timeline-events/{event_id}` | Delete Timeline Event | Yes |
| PUT | `/api/v1/genealogy/research/projects/{project_id}/timeline-events/{event_id}` | Update Timeline Event | Yes |
| GET | `/api/v1/genealogy/research/projects/{project_id}/tree` | Get Family Tree | Yes |

---

## Privacy & Compliance

### cipa-compliance

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/cipa/bypass` | List Filter Bypasses | Yes |
| POST | `/api/v1/cipa/bypass` | Create Filter Bypass | Yes |
| GET | `/api/v1/cipa/bypass/{bypass_id}/revoke` | Get Bypass  Bypass Id  Revoke Status | Yes |
| POST | `/api/v1/cipa/bypass/{bypass_id}/revoke` | Revoke Filter Bypass | Yes |
| GET | `/api/v1/cipa/dashboard` | Get Cipa Dashboard | Yes |
| POST | `/api/v1/cipa/policy/accept` | Accept Internet Policy | Yes |
| GET | `/api/v1/cipa/policy/check` | Check Policy Acceptance | Yes |
| GET | `/api/v1/cipa/policy/current` | Get Current Policy |  |
| POST | `/api/v1/cipa/report/generate` | Generate Cipa Report | Yes |
| POST | `/api/v1/cipa/session/start` | Start Computer Session | Yes |
| POST | `/api/v1/cipa/session/{session_id}/end` | End Computer Session | Yes |
| GET | `/api/v1/cipa/sessions/active` | Get Active Sessions | Yes |

### compliance

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/compliance/ada` | Get Ada Compliance | Yes |
| PUT | `/api/v1/compliance/ada` | Update Ada Compliance | Yes |
| GET | `/api/v1/compliance/alerts` | Get Compliance Alerts | Yes |
| POST | `/api/v1/compliance/audit` | Create Audit Checklist | Yes |
| GET | `/api/v1/compliance/audit/{audit_type}` | Get Audit Checklist | Yes |
| PUT | `/api/v1/compliance/audit/{checklist_id}/item/{item_id}` | Update Audit Item | Yes |
| GET | `/api/v1/compliance/certifications` | List Staff Certifications | Yes |
| POST | `/api/v1/compliance/certifications` | Create Staff Certification | Yes |
| GET | `/api/v1/compliance/certifications/expiring-soon` | Get Expiring Certifications | Yes |
| GET | `/api/v1/compliance/cipa` | Get Cipa Compliance | Yes |
| PUT | `/api/v1/compliance/cipa` | Update Cipa Compliance | Yes |
| GET | `/api/v1/compliance/coppa` | Get Coppa Compliance | Yes |
| PUT | `/api/v1/compliance/coppa` | Update Coppa Compliance | Yes |
| GET | `/api/v1/compliance/dashboard` | Get Compliance Dashboard | Yes |
| GET | `/api/v1/compliance/incidents` | List Incidents | Yes |
| POST | `/api/v1/compliance/incidents` | Create Liability Incident | Yes |
| GET | `/api/v1/compliance/inspections` | List Safety Inspections | Yes |
| POST | `/api/v1/compliance/inspections` | Create Safety Inspection | Yes |
| GET | `/api/v1/compliance/insurance` | List Insurance Policies | Yes |
| POST | `/api/v1/compliance/insurance` | Create Insurance Policy | Yes |
| GET | `/api/v1/compliance/insurance/{policy_id}` | Get Insurance Policy | Yes |
| PUT | `/api/v1/compliance/insurance/{policy_id}` | Update Insurance Policy | Yes |
| GET | `/api/v1/compliance/pci` | Get Pci Compliance | Yes |
| PUT | `/api/v1/compliance/pci` | Update Pci Compliance | Yes |
| GET | `/api/v1/compliance/policies` | List Policy Reviews | Yes |
| POST | `/api/v1/compliance/policies` | Create Policy Review | Yes |

### intellectual-freedom

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/intellectual-freedom-resources` | List Resources |  |
| POST | `/api/v1/intellectual-freedom-resources` | Create Resource | Yes |
| DELETE | `/api/v1/intellectual-freedom-resources/{resource_id}` | Delete Resource | Yes |
| GET | `/api/v1/intellectual-freedom-resources/{resource_id}` | Get Resource |  |
| PUT | `/api/v1/intellectual-freedom-resources/{resource_id}` | Update Resource | Yes |

### law-enforcement

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/law-enforcement/reports/transparency` | Generate transparency report | Yes |
| GET | `/api/v1/law-enforcement/reports/transparency/{year}` | Get transparency report for year | Yes |
| GET | `/api/v1/law-enforcement/requests` | List law enforcement requests | Yes |
| POST | `/api/v1/law-enforcement/requests` | Create a new law enforcement request | Yes |
| GET | `/api/v1/law-enforcement/requests/{request_id}` | Get a law enforcement request | Yes |
| PATCH | `/api/v1/law-enforcement/requests/{request_id}` | Update a law enforcement request | Yes |
| GET | `/api/v1/law-enforcement/requests/{request_id}/audit-log` | Get audit log | Yes |
| GET | `/api/v1/law-enforcement/requests/{request_id}/checklist` | Get workflow checklist | Yes |
| PATCH | `/api/v1/law-enforcement/requests/{request_id}/checklist/{item_type}` | Update checklist item | Yes |
| POST | `/api/v1/law-enforcement/requests/{request_id}/export-patron-data` | Export patron data for compliance | Yes |
| POST | `/api/v1/law-enforcement/requests/{request_id}/legal-review` | Update legal review status | Yes |
| POST | `/api/v1/law-enforcement/requests/{request_id}/notes` | Add note to request | Yes |
| POST | `/api/v1/law-enforcement/requests/{request_id}/patron-notification` | Record patron notification | Yes |
| POST | `/api/v1/law-enforcement/requests/{request_id}/response` | Record response sent | Yes |
| POST | `/api/v1/law-enforcement/requests/{request_id}/workflow-status` | Update workflow status | Yes |
| GET | `/api/v1/law-enforcement/stats` | Get law enforcement request statistics | Yes |
| GET | `/api/v1/law-enforcement/templates` | List response templates | Yes |
| POST | `/api/v1/law-enforcement/templates` | Create response template | Yes |
| GET | `/api/v1/law-enforcement/templates/{template_id}/render/{request_id}` | Render template for request | Yes |

### privacy

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| DELETE | `/api/v1/privacy/account` | Delete My Account | Yes |
| GET | `/api/v1/privacy/account` | Get Account Status | Yes |
| GET | `/api/v1/privacy/account/cancel-deletion` | Check Deletion Cancellation Status | Yes |
| POST | `/api/v1/privacy/account/cancel-deletion` | Cancel Account Deletion | Yes |
| GET | `/api/v1/privacy/account/deletion-eligibility` | Check My Deletion Eligibility | Yes |
| GET | `/api/v1/privacy/account/request-deletion` | Check Deletion Request Status | Yes |
| POST | `/api/v1/privacy/account/request-deletion` | Request Account Deletion | Yes |
| GET | `/api/v1/privacy/child/consent` | Get Child Consent | Yes |
| POST | `/api/v1/privacy/child/consent` | Grant Parental Consent |  |
| GET | `/api/v1/privacy/child/register` | Get Child Register | Yes |
| POST | `/api/v1/privacy/child/register` | Register Child Account |  |
| GET | `/api/v1/privacy/child/resend-consent` | Get Child Resend Consent | Yes |
| POST | `/api/v1/privacy/child/resend-consent` | Resend Parental Consent |  |
| GET | `/api/v1/privacy/children` | Get My Children | Yes |
| GET | `/api/v1/privacy/consent-records` | Get My Consent Records | Yes |
| POST | `/api/v1/privacy/consent-records/withdraw` | Withdraw Consent | Yes |
| POST | `/api/v1/privacy/correct` | Request Data Correction | Yes |
| GET | `/api/v1/privacy/corrections` | Get My Corrections | Yes |
| GET | `/api/v1/privacy/data-sharing` | Get My Data Sharing Log | Yes |
| GET | `/api/v1/privacy/deletion-verification` | Get Deletion Verification | Yes |
| GET | `/api/v1/privacy/export` | Export My Data | Yes |
| GET | `/api/v1/privacy/export/complete` | Export Complete Data | Yes |
| GET | `/api/v1/privacy/settings` | Get Privacy Settings | Yes |
| PUT | `/api/v1/privacy/settings` | Update Privacy Settings | Yes |
| POST | `/api/v1/privacy/staff/corrections/{correction_id}/approve` | Staff Approve Correction | Yes |
| POST | `/api/v1/privacy/staff/corrections/{correction_id}/reject` | Staff Reject Correction | Yes |
| POST | `/api/v1/privacy/staff/data-sharing` | Staff Record Data Sharing | Yes |
| POST | `/api/v1/privacy/staff/initiate-deletion` | Staff Initiate Deletion | Yes |
| POST | `/api/v1/privacy/staff/patron/{patron_id}/cancel-deletion` | Staff Cancel Patron Deletion | Yes |
| GET | `/api/v1/privacy/staff/patron/{patron_id}/deletion-eligibility` | Staff Check Patron Deletion Eligibility | Yes |

### public-records

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/public-records` | List Requests | Yes |
| POST | `/api/v1/public-records` | Create Request | Yes |
| GET | `/api/v1/public-records/disclosure-log/{year}` | Get Disclosure Log | Yes |
| GET | `/api/v1/public-records/overdue` | Get Overdue Requests | Yes |
| GET | `/api/v1/public-records/statistics/{year}` | Get Statistics | Yes |
| GET | `/api/v1/public-records/{request_id}` | Get Request | Yes |
| POST | `/api/v1/public-records/{request_id}/acknowledge` | Acknowledge Request | Yes |
| POST | `/api/v1/public-records/{request_id}/appeal` | Record Appeal | Yes |
| POST | `/api/v1/public-records/{request_id}/appeal-decision` | Record Appeal Decision | Yes |
| POST | `/api/v1/public-records/{request_id}/assign` | Assign Request | Yes |
| GET | `/api/v1/public-records/{request_id}/audit-log` | Get Audit Log | Yes |
| POST | `/api/v1/public-records/{request_id}/deny` | Deny Request | Yes |
| POST | `/api/v1/public-records/{request_id}/estimate-fees` | Estimate Fees | Yes |
| POST | `/api/v1/public-records/{request_id}/extend` | Grant Extension | Yes |
| POST | `/api/v1/public-records/{request_id}/notes` | Add Note | Yes |
| POST | `/api/v1/public-records/{request_id}/record-payment` | Record Fee Payment | Yes |
| GET | `/api/v1/public-records/{request_id}/redactions` | Get Redactions | Yes |
| POST | `/api/v1/public-records/{request_id}/redactions` | Add Redaction | Yes |
| POST | `/api/v1/public-records/{request_id}/respond` | Record Response | Yes |
| POST | `/api/v1/public-records/{request_id}/status` | Update Status | Yes |
| POST | `/api/v1/public-records/{request_id}/waive-fees` | Waive Fees | Yes |

### state-compliance

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/state-compliance/alerts` | List Unresolved Alerts | Yes |
| POST | `/api/v1/state-compliance/alerts/{alert_id}/resolve` | Resolve Regulation Alert | Yes |
| GET | `/api/v1/state-compliance/dashboard` | Get Compliance Dashboard | Yes |
| GET | `/api/v1/state-compliance/dashboard/config` | Get Dashboard Config | Yes |
| PUT | `/api/v1/state-compliance/dashboard/config` | Update Dashboard Config | Yes |
| GET | `/api/v1/state-compliance/deadlines` | Get Upcoming Report Deadlines | Yes |
| GET | `/api/v1/state-compliance/effective/{state_code}` | Get Effective Compliance | Yes |
| POST | `/api/v1/state-compliance/initialize-defaults` | Initialize Default Configurations | Yes |
| GET | `/api/v1/state-compliance/local/{state_code}` | List Local Configs For State | Yes |
| GET | `/api/v1/state-compliance/regulations` | List Regulations | Yes |
| GET | `/api/v1/state-compliance/regulations/deadlines` | Get Regulation Deadlines | Yes |
| GET | `/api/v1/state-compliance/regulations/requiring-action` | List Regulations Requiring Action | Yes |
| GET | `/api/v1/state-compliance/states` | List Configured States | Yes |
| GET | `/api/v1/state-compliance/states/{state_code}` | Get State Compliance Summary | Yes |
| GET | `/api/v1/state-compliance/states/{state_code}/accessibility` | Get Accessibility Requirements | Yes |
| GET | `/api/v1/state-compliance/states/{state_code}/id-verification` | Get Id Verification Requirements | Yes |
| GET | `/api/v1/state-compliance/states/{state_code}/law-enforcement` | Get Law Enforcement Requirements | Yes |
| GET | `/api/v1/state-compliance/states/{state_code}/notification` | Get Patron Notification Requirements | Yes |
| GET | `/api/v1/state-compliance/states/{state_code}/reporting` | Get Reporting Requirements | Yes |
| GET | `/api/v1/state-compliance/states/{state_code}/retention` | Get Retention Periods | Yes |
| POST | `/api/v1/state-compliance/validate-disclosure` | Validate Disclosure Request | Yes |
| POST | `/api/v1/state-compliance/validate-registration` | Validate Registration Documents | Yes |
| POST | `/api/v1/state-compliance/vpat` | Create Vpat Report | Yes |
| PUT | `/api/v1/state-compliance/vpat/criteria/{criterion_id}` | Update Vpat Criterion | Yes |
| GET | `/api/v1/state-compliance/vpat/current` | Get Current Vpat | Yes |
| GET | `/api/v1/state-compliance/vpat/{vpat_id}/criteria` | Get Vpat Criteria | Yes |
| GET | `/api/v1/state-compliance/vpat/{vpat_id}/document` | Get Vpat Document | Yes |

### transparency

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/material-costs` | Get material cost comparison data |  |
| GET | `/api/v1/material-costs/summary` | Get simplified cost summary |  |

### unified-compliance-audit

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/unified-compliance/audit-trail` | Query Audit Trail | Yes |
| GET | `/api/v1/unified-compliance/audit-trail/verify-integrity` | Verify Audit Integrity | Yes |
| GET | `/api/v1/unified-compliance/dashboard` | Get Compliance Officer Dashboard | Yes |
| GET | `/api/v1/unified-compliance/incidents` | List Incidents | Yes |
| POST | `/api/v1/unified-compliance/incidents` | Create Incident | Yes |
| PUT | `/api/v1/unified-compliance/incidents/{incident_id}/status` | Update Incident Status | Yes |
| GET | `/api/v1/unified-compliance/reports` | List Reports | Yes |
| POST | `/api/v1/unified-compliance/reports/generate` | Generate Report | Yes |
| GET | `/api/v1/unified-compliance/reports/{report_id}` | Get Report Detail | Yes |
| GET | `/api/v1/unified-compliance/requirements` | List Requirements | Yes |
| POST | `/api/v1/unified-compliance/requirements` | Create Requirement | Yes |
| PUT | `/api/v1/unified-compliance/requirements/{requirement_id}` | Update Requirement | Yes |
| POST | `/api/v1/unified-compliance/requirements/{requirement_id}/verify` | Verify Requirement | Yes |
| GET | `/api/v1/unified-compliance/retention-rules` | List Retention Rules | Yes |
| POST | `/api/v1/unified-compliance/retention-rules` | Create Retention Rule | Yes |
| POST | `/api/v1/unified-compliance/retention-rules/enforce` | Enforce Retention Policies | Yes |
| POST | `/api/v1/unified-compliance/scan` | Run Compliance Scan | Yes |
| GET | `/api/v1/unified-compliance/staff-access` | Query Staff Access Logs | Yes |
| GET | `/api/v1/unified-compliance/staff-access/summary` | Get Staff Access Summary | Yes |
| GET | `/api/v1/unified-compliance/violations` | List Violations | Yes |
| PUT | `/api/v1/unified-compliance/violations/{violation_id}` | Update Violation | Yes |

---

## Safety & Emergency

### ban-tracker

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/ban-tracker/alerts` | Get My Alerts | Yes |
| GET | `/api/v1/ban-tracker/alerts/count` | Get Alert Count | Yes |
| POST | `/api/v1/ban-tracker/alerts/mark-all-seen` | Mark All Alerts Seen | Yes |
| POST | `/api/v1/ban-tracker/alerts/{alert_id}/seen` | Mark Alert Seen | Yes |
| GET | `/api/v1/ban-tracker/public/catalog-matches` | List Public Catalog Matches |  |
| GET | `/api/v1/ban-tracker/public/most-banned` | Get Most Banned |  |
| GET | `/api/v1/ban-tracker/public/reports` | List Public Reports |  |
| GET | `/api/v1/ban-tracker/public/stats` | Get Public Stats |  |
| GET | `/api/v1/ban-tracker/reports` | List Reports | Yes |
| POST | `/api/v1/ban-tracker/reports` | Create Report | Yes |
| GET | `/api/v1/ban-tracker/reports/matches` | List Catalog Matched Reports | Yes |
| GET | `/api/v1/ban-tracker/reports/stats` | Get Report Stats | Yes |
| DELETE | `/api/v1/ban-tracker/reports/{report_id}` | Delete Report | Yes |
| GET | `/api/v1/ban-tracker/reports/{report_id}` | Get Report | Yes |
| PUT | `/api/v1/ban-tracker/reports/{report_id}` | Update Report | Yes |
| POST | `/api/v1/ban-tracker/sync` | Trigger Sync | Yes |
| POST | `/api/v1/ban-tracker/sync/csv` | Upload Csv Sync | Yes |
| GET | `/api/v1/ban-tracker/sync/status` | Get Sync Status | Yes |

### emergency-operations

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/emergency-operations/cascades` | Get Active Cascades | Yes |
| POST | `/api/v1/emergency-operations/cascades` | Create Cascade | Yes |
| POST | `/api/v1/emergency-operations/cascades/{cascade_id}/contacts` | Add Cascade Contact | Yes |
| POST | `/api/v1/emergency-operations/cascades/{cascade_id}/execute` | Execute Cascade | Yes |
| POST | `/api/v1/emergency-operations/closures` | Create Closure | Yes |
| GET | `/api/v1/emergency-operations/closures/active` | Get Active Closures | Yes |
| POST | `/api/v1/emergency-operations/closures/{closure_id}/notify` | Notify About Closure | Yes |
| POST | `/api/v1/emergency-operations/community-hubs` | Create Hub | Yes |
| GET | `/api/v1/emergency-operations/community-hubs/active` | Get Active Hubs | Yes |
| POST | `/api/v1/emergency-operations/community-hubs/{hub_id}/activate` | Activate Hub | Yes |
| POST | `/api/v1/emergency-operations/community-hubs/{hub_id}/deactivate` | Deactivate Hub | Yes |
| POST | `/api/v1/emergency-operations/offline-mode/activate` | Activate Offline Mode | Yes |
| GET | `/api/v1/emergency-operations/offline-mode/status` | Get Offline Status | Yes |
| POST | `/api/v1/emergency-operations/offline-mode/{mode_id}/deactivate` | Deactivate Offline Mode | Yes |
| POST | `/api/v1/emergency-operations/paper-forms` | Create Paper Form | Yes |
| POST | `/api/v1/emergency-operations/paper-submissions` | Submit Paper Form | Yes |
| GET | `/api/v1/emergency-operations/paper-submissions/pending` | Get Pending Submissions | Yes |
| POST | `/api/v1/emergency-operations/recovery-projects` | Create Recovery Project | Yes |
| POST | `/api/v1/emergency-operations/recovery-projects/{project_id}/damaged-items` | Add Damaged Item | Yes |
| GET | `/api/v1/emergency-operations/recovery-projects/{project_id}/statistics` | Get Recovery Statistics | Yes |
| POST | `/api/v1/emergency-operations/service-priorities` | Create Service Priority | Yes |
| GET | `/api/v1/emergency-operations/service-priorities/{priority}` | Get Services By Priority | Yes |
| POST | `/api/v1/emergency-operations/sync-queue` | Queue Sync Item | Yes |
| GET | `/api/v1/emergency-operations/sync-queue/pending` | Get Pending Sync Items | Yes |
| POST | `/api/v1/emergency-operations/sync-queue/{item_id}/complete` | Mark Sync Complete | Yes |
| GET | `/api/v1/emergency-operations/sync-statistics` | Get Sync Statistics | Yes |

### emergency-routing

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/api/v1/emergency/building-status` | Get current building status | Yes |
| POST | `/api/v1/api/v1/emergency/building-status` | Update building status | Yes |
| GET | `/api/v1/api/v1/emergency/dashboard` | Emergency routing dashboard | Yes |
| GET | `/api/v1/api/v1/emergency/emergency-contacts` | List emergency contacts | Yes |
| POST | `/api/v1/api/v1/emergency/emergency-contacts` | Create emergency contact | Yes |
| GET | `/api/v1/api/v1/emergency/followups` | List follow-up tasks | Yes |
| POST | `/api/v1/api/v1/emergency/followups` | Create follow-up task | Yes |
| PATCH | `/api/v1/api/v1/emergency/followups/{followup_id}` | Update follow-up task | Yes |
| GET | `/api/v1/api/v1/emergency/incidents` | List emergency incidents | Yes |
| POST | `/api/v1/api/v1/emergency/incidents` | Report emergency incident | Yes |
| GET | `/api/v1/api/v1/emergency/incidents/{incident_id}` | Get incident details | Yes |
| PATCH | `/api/v1/api/v1/emergency/incidents/{incident_id}` | Update incident | Yes |
| POST | `/api/v1/api/v1/emergency/incidents/{incident_id}/resolve` | Resolve incident | Yes |
| GET | `/api/v1/api/v1/emergency/oncall-manager` | Get current on-call manager | Yes |
| POST | `/api/v1/api/v1/emergency/oncall-schedules` | Create on-call schedule | Yes |
| POST | `/api/v1/api/v1/emergency/security-check` | Create security check | Yes |
| GET | `/api/v1/api/v1/emergency/security-check/latest` | Get latest security check | Yes |

### panic-alerts

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/panic-alerts` | List Active Panic Alerts | Yes |
| POST | `/api/v1/panic-alerts` | Trigger Panic Alert | Yes |
| POST | `/api/v1/panic-alerts/bulk/acknowledge` | Bulk Acknowledge Panic Alerts | Yes |
| GET | `/api/v1/panic-alerts/preferences/me` | Get My Notification Preferences | Yes |
| POST | `/api/v1/panic-alerts/preferences/me` | Set My Notification Preferences | Yes |
| GET | `/api/v1/panic-alerts/stats/overview` | Get Panic Alert Statistics | Yes |
| GET | `/api/v1/panic-alerts/user/recent` | Get User Recent Alerts | Yes |
| GET | `/api/v1/panic-alerts/{alert_id}` | Get Panic Alert | Yes |
| PATCH | `/api/v1/panic-alerts/{alert_id}/acknowledge` | Acknowledge Panic Alert | Yes |
| PATCH | `/api/v1/panic-alerts/{alert_id}/resolve` | Resolve Panic Alert | Yes |
| GET | `/api/v1/panic-alerts/{alert_id}/timeline` | Get Panic Alert Timeline | Yes |

### threat-response

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/threat-response/alerts` | Initiate Threat Alert | Yes |
| POST | `/api/v1/threat-response/alerts/{alert_id}/all-clear` | Issue All Clear | Yes |
| POST | `/api/v1/threat-response/alerts/{alert_id}/evacuate` | Initiate Evacuation | Yes |
| POST | `/api/v1/threat-response/alerts/{alert_id}/lockdown` | Initiate Lockdown | Yes |
| POST | `/api/v1/threat-response/alerts/{alert_id}/media-statement` | Issue Media Statement | Yes |
| POST | `/api/v1/threat-response/alerts/{alert_id}/notify-parents` | Notify Parents | Yes |
| POST | `/api/v1/threat-response/alerts/{alert_id}/reunify` | Reunify Child | Yes |
| POST | `/api/v1/threat-response/alerts/{alert_id}/staff-checkin` | Staff Check In | Yes |
| GET | `/api/v1/threat-response/alerts/{alert_id}/status` | Get Threat Status | Yes |
| GET | `/api/v1/threat-response/branches/{branch_id}/evacuation-routes` | Get Evacuation Routes | Yes |
| GET | `/api/v1/threat-response/branches/{branch_id}/rally-points` | Get Rally Points | Yes |

---

## AI & Knowledge Tools

### Library Agents

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/library-agents/` | Get Available Agents |  |
| POST | `/api/v1/library-agents/` | Create Agent | Yes |
| GET | `/api/v1/library-agents/chat-sessions` | Get Active Chat Sessions | Yes |
| GET | `/api/v1/library-agents/chat-sessions/{session_id}/messages` | Get Session Messages | Yes |
| POST | `/api/v1/library-agents/chat-sessions/{session_id}/staff-reply` | Staff Reply To Session | Yes |
| POST | `/api/v1/library-agents/feedback` | Submit Feedback |  |
| POST | `/api/v1/library-agents/knowledge` | Add Knowledge | Yes |
| GET | `/api/v1/library-agents/knowledge/search` | Search Knowledge Base |  |
| GET | `/api/v1/library-agents/name/{agent_name}` | Get Agent By Name |  |
| GET | `/api/v1/library-agents/{agent_id}` | Get Agent |  |
| PUT | `/api/v1/library-agents/{agent_id}` | Update Agent | Yes |
| POST | `/api/v1/library-agents/{agent_id}/chat` | Chat With Agent | Yes |

### ai-tools

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/ai-tools` | List Ai Tools | Yes |
| POST | `/api/v1/ai-tools/admin/tools` | Create Ai Tool | Yes |
| GET | `/api/v1/ai-tools/admin/tools/stats/summary` | Get Tools Stats | Yes |
| DELETE | `/api/v1/ai-tools/admin/tools/{tool_id}` | Delete Ai Tool | Yes |
| GET | `/api/v1/ai-tools/admin/tools/{tool_id}` | Get Ai Tool | Yes |
| PUT | `/api/v1/ai-tools/admin/tools/{tool_id}` | Update Ai Tool | Yes |
| GET | `/api/v1/ai-tools/{tool_id}` | Get Ai Tool | Yes |
| POST | `/api/v1/ai-tools/{tool_id}/chat` | Chat With Ai Tool | Yes |

### faq-chatbot

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/faq-chatbot/analytics/top-questions` | Get Top Questions | Yes |
| POST | `/api/v1/faq-chatbot/chat` | Chat With Faq | Yes |
| POST | `/api/v1/faq-chatbot/chat/{conversation_id}/feedback` | Submit Feedback | Yes |
| GET | `/api/v1/faq-chatbot/patron-context/{patron_id}` | Get Patron Context | Yes |
| POST | `/api/v1/faq-chatbot/patterns` | Create Faq Pattern | Yes |
| GET | `/api/v1/faq-chatbot/patterns/{faq_id}` | Get Faq Patterns |  |
| GET | `/api/v1/faq-chatbot/seasonal` | Get Seasonal Faqs |  |
| GET | `/api/v1/faq-chatbot/signage-suggestions` | Get Signage Suggestions | Yes |
| GET | `/api/v1/faq-chatbot/trending` | Get Trending Questions |  |

### knowledge-base

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/knowledge` | Search Knowledge Base |  |
| POST | `/api/v1/knowledge/admin/entries` | Create Knowledge Entry | Yes |
| GET | `/api/v1/knowledge/admin/entries/stats/summary` | Get Knowledge Stats | Yes |
| DELETE | `/api/v1/knowledge/admin/entries/{entry_id}` | Delete Knowledge Entry | Yes |
| GET | `/api/v1/knowledge/admin/entries/{entry_id}` | Get Admin Knowledge Entry | Yes |
| PUT | `/api/v1/knowledge/admin/entries/{entry_id}` | Update Knowledge Entry | Yes |
| GET | `/api/v1/knowledge/faqs` | Get Faqs |  |
| GET | `/api/v1/knowledge/read-alikes` | Get Read Alikes |  |
| GET | `/api/v1/knowledge/{entry_id}` | Get Knowledge Entry |  |
| POST | `/api/v1/knowledge/{entry_id}/helpful` | Mark Entry Helpful |  |

### knowledge-pipeline

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/v1/knowledge-pipeline/admin/purge` | Admin Purge | Yes |
| GET | `/api/v1/knowledge-pipeline/admin/retention-stats` | Retention Stats | Yes |
| POST | `/api/v1/knowledge-pipeline/admin/run-retention` | Run Retention | Yes |
| GET | `/api/v1/knowledge-pipeline/conflicts` | Scan Conflicts | Yes |
| PUT | `/api/v1/knowledge-pipeline/entries/{entry_id}` | Update Entry | Yes |
| GET | `/api/v1/knowledge-pipeline/entries/{entry_id}/history` | Get Entry History | Yes |
| POST | `/api/v1/knowledge-pipeline/generate-synthetic` | Generate Synthetic | Yes |
| POST | `/api/v1/knowledge-pipeline/ingest/document` | Ingest Document | Yes |
| POST | `/api/v1/knowledge-pipeline/ingest/manual` | Ingest Manual | Yes |
| POST | `/api/v1/knowledge-pipeline/patron-opt-in` | Patron Opt In | Yes |
| POST | `/api/v1/knowledge-pipeline/patron-opt-out` | Patron Opt Out | Yes |
| GET | `/api/v1/knowledge-pipeline/patron-opt-out/status` | Patron Opt Out Status | Yes |
| GET | `/api/v1/knowledge-pipeline/stats` | Get Stats | Yes |
| GET | `/api/v1/knowledge-pipeline/training/export` | Export Training Data | Yes |
| POST | `/api/v1/knowledge-pipeline/training/process-batch` | Process Training Batch | Yes |
| GET | `/api/v1/knowledge-pipeline/training/readiness/{persona_domain}` | Training Readiness | Yes |
| GET | `/api/v1/knowledge-pipeline/training/review-queue` | Training Review Queue | Yes |
| GET | `/api/v1/knowledge-pipeline/training/stats` | Training Stats | Yes |
| POST | `/api/v1/knowledge-pipeline/training/{example_id}/approve` | Approve Training Example | Yes |
| POST | `/api/v1/knowledge-pipeline/training/{example_id}/override` | Override Training Example | Yes |
| POST | `/api/v1/knowledge-pipeline/training/{example_id}/reject` | Reject Training Example | Yes |

---

## Marketing

### marketing

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/marketing/admin/interests` | Get Admin Interests | Yes |
| POST | `/api/v1/marketing/admin/interests` | Create Interest Category | Yes |
| GET | `/api/v1/marketing/alerts` | List My Alerts | Yes |
| POST | `/api/v1/marketing/alerts` | Create Arrival Alert | Yes |
| DELETE | `/api/v1/marketing/alerts/{alert_id}` | Delete Arrival Alert | Yes |
| GET | `/api/v1/marketing/alerts/{alert_id}` | Get Arrival Alert | Yes |
| GET | `/api/v1/marketing/interests` | List Interest Categories |  |
| GET | `/api/v1/marketing/interests/mine` | Get My Interests | Yes |
| PUT | `/api/v1/marketing/interests/mine` | Update My Interests | Yes |
| POST | `/api/v1/marketing/newsletter/confirm` | Confirm Newsletter Subscription |  |
| GET | `/api/v1/marketing/newsletter/status` | Get Newsletter Status | Yes |
| POST | `/api/v1/marketing/newsletter/subscribe` | Subscribe To Newsletter | Yes |
| DELETE | `/api/v1/marketing/newsletter/unsubscribe` | Unsubscribe From Newsletter | Yes |
| GET | `/api/v1/marketing/preferences` | Get Preferences By Token |  |
| PUT | `/api/v1/marketing/preferences` | Update Preferences By Token |  |
| GET | `/api/v1/marketing/unsubscribe` | One Click Unsubscribe |  |
| POST | `/api/v1/marketing/unsubscribe` | Process Unsubscribe |  |

### marketing-hub

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/marketing-hub/ai-status` | Check Ai Status | Yes |
| GET | `/api/v1/marketing-hub/events` | List Events For Context | Yes |
| POST | `/api/v1/marketing-hub/generate` | Generate Content | Yes |
| GET | `/api/v1/marketing-hub/history` | List Saved Content | Yes |
| DELETE | `/api/v1/marketing-hub/history/{content_id}` | Delete Saved Content | Yes |
| PUT | `/api/v1/marketing-hub/history/{content_id}/favorite` | Toggle Favorite | Yes |
| GET | `/api/v1/marketing-hub/programs` | List Programs For Context | Yes |
| POST | `/api/v1/marketing-hub/save` | Save Content | Yes |

---

## Announcements & Communication

### announcements

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/announcements` | List Announcements | Yes |
| POST | `/api/v1/announcements` | Create Announcement | Yes |
| GET | `/api/v1/announcements/admin/announcements/stats/summary` | Get Announcement Stats | Yes |
| PATCH | `/api/v1/announcements/admin/announcements/{announcement_id}/toggle` | Toggle Announcement | Yes |
| DELETE | `/api/v1/announcements/{announcement_id}` | Delete Announcement | Yes |
| GET | `/api/v1/announcements/{announcement_id}` | Get Announcement |  |
| PATCH | `/api/v1/announcements/{announcement_id}` | Patch Announcement | Yes |
| PUT | `/api/v1/announcements/{announcement_id}` | Update Announcement | Yes |

### library-documents

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/library-documents` | List Documents | Yes |
| GET | `/api/v1/library-documents/stats` | Document Stats | Yes |
| POST | `/api/v1/library-documents/upload/pdf` | Upload Pdf Document | Yes |
| POST | `/api/v1/library-documents/upload/text` | Upload Text Document | Yes |
| DELETE | `/api/v1/library-documents/{document_id}` | Delete Document | Yes |
| GET | `/api/v1/library-documents/{document_id}` | Get Document | Yes |

---

## Branch & Hours

### branches

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/branches` | List Branches |  |
| POST | `/api/v1/branches` | Create Branch | Yes |
| POST | `/api/v1/branches/regions` | Create Region | Yes |
| GET | `/api/v1/branches/regions/{region_id}` | Get Region |  |
| PATCH | `/api/v1/branches/regions/{region_id}` | Update Region | Yes |
| GET | `/api/v1/branches/systems` | List Library Systems |  |
| POST | `/api/v1/branches/systems` | Create Library System | Yes |
| GET | `/api/v1/branches/systems/{system_id}` | Get Library System |  |
| PATCH | `/api/v1/branches/systems/{system_id}` | Update Library System | Yes |
| GET | `/api/v1/branches/systems/{system_id}/circulation-trend` | Get Circulation Trend |  |
| GET | `/api/v1/branches/systems/{system_id}/comparison` | Get Branch Comparison |  |
| GET | `/api/v1/branches/systems/{system_id}/regions` | List Regions |  |
| GET | `/api/v1/branches/systems/{system_id}/settings` | Get System Settings |  |
| PATCH | `/api/v1/branches/systems/{system_id}/settings` | Update System Settings | Yes |
| GET | `/api/v1/branches/systems/{system_id}/statistics` | Get System Statistics |  |
| GET | `/api/v1/branches/transit/requests` | List Transit Requests |  |
| POST | `/api/v1/branches/transit/requests` | Create Transit Request | Yes |
| GET | `/api/v1/branches/transit/requests/{request_id}` | Get Transit Request |  |
| POST | `/api/v1/branches/transit/requests/{request_id}/approve` | Approve Transit Request | Yes |
| POST | `/api/v1/branches/transit/requests/{request_id}/cancel` | Cancel Transit Request | Yes |
| POST | `/api/v1/branches/transit/requests/{request_id}/pickup` | Mark Item Picked Up | Yes |
| POST | `/api/v1/branches/transit/requests/{request_id}/receive` | Receive Transit Item | Yes |
| GET | `/api/v1/branches/transit/shipments` | List Shipments |  |
| POST | `/api/v1/branches/transit/shipments` | Create Shipment | Yes |
| GET | `/api/v1/branches/transit/shipments/{shipment_id}` | Get Shipment |  |
| POST | `/api/v1/branches/transit/shipments/{shipment_id}/items` | Add Item To Shipment | Yes |
| POST | `/api/v1/branches/transit/shipments/{shipment_id}/receive` | Receive Shipment | Yes |
| POST | `/api/v1/branches/transit/shipments/{shipment_id}/ship` | Ship Shipment | Yes |
| GET | `/api/v1/branches/transit/statistics` | Get Transit Statistics |  |
| GET | `/api/v1/branches/{branch_id}` | Get Branch |  |
| PATCH | `/api/v1/branches/{branch_id}` | Update Branch | Yes |
| GET | `/api/v1/branches/{branch_id}/circulation-trend` | Get Branch Circulation Trend |  |
| GET | `/api/v1/branches/{branch_id}/closures` | List Closures |  |
| POST | `/api/v1/branches/{branch_id}/closures` | Create Closure | Yes |
| GET | `/api/v1/branches/{branch_id}/closures/active` | Get Active Closures |  |
| POST | `/api/v1/branches/{branch_id}/closures/close-today` | Close Today | Yes |
| GET | `/api/v1/branches/{branch_id}/closures/{closure_id}/affected-events` | Get Affected Events |  |
| GET | `/api/v1/branches/{branch_id}/closures/{closure_id}/affected-patrons` | Get Patrons With Holds |  |
| GET | `/api/v1/branches/{branch_id}/closures/{closure_id}/completion` | Get Closure Completion |  |
| PATCH | `/api/v1/branches/{branch_id}/closures/{closure_id}/external-services` | Update External Services | Yes |
| POST | `/api/v1/branches/{branch_id}/closures/{closure_id}/notify-partners` | Notify Partners | Yes |
| POST | `/api/v1/branches/{branch_id}/closures/{closure_id}/schedule-reopening` | Schedule Reopening | Yes |
| GET | `/api/v1/branches/{branch_id}/closures/{closure_id}/staff-notifications` | Get Staff Notification List |  |
| GET | `/api/v1/branches/{branch_id}/closures/{closure_id}/status` | Get Closure Status |  |
| GET | `/api/v1/branches/{branch_id}/hours` | Get Branch Hours |  |
| PUT | `/api/v1/branches/{branch_id}/hours/{day_of_week}` | Set Branch Hours | Yes |
| GET | `/api/v1/branches/{branch_id}/inventory` | Get Branch Inventory |  |
| GET | `/api/v1/branches/{branch_id}/is-open` | Check Branch Open |  |
| POST | `/api/v1/branches/{branch_id}/items` | Assign Item To Branch | Yes |
| GET | `/api/v1/branches/{branch_id}/items-away` | Get Items Away From Home |  |
| GET | `/api/v1/branches/{branch_id}/settings` | Get Branch Settings |  |
| PATCH | `/api/v1/branches/{branch_id}/settings` | Update Branch Settings | Yes |
| GET | `/api/v1/branches/{branch_id}/statistics` | Get Branch Statistics |  |

### library-hours

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/library-hours/` | Get Library Hours |  |
| GET | `/api/v1/library-hours/is-open` | Check Is Open |  |
| GET | `/api/v1/library-hours/overrides` | List Overrides | Yes |
| POST | `/api/v1/library-hours/overrides` | Create Override | Yes |
| DELETE | `/api/v1/library-hours/overrides/{override_id}` | Delete Override | Yes |
| PUT | `/api/v1/library-hours/overrides/{override_id}` | Update Override | Yes |
| PUT | `/api/v1/library-hours/weekly` | Update Weekly Hours | Yes |

---

## Navigation & UI

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/homepage/quick-links/` | Get Active Quick Links |  |
| POST | `/api/v1/homepage/quick-links/` | Create Quick Link | Yes |
| GET | `/api/v1/homepage/quick-links/all` | Get All Quick Links | Yes |
| PUT | `/api/v1/homepage/quick-links/reorder` | Reorder Quick Links | Yes |
| DELETE | `/api/v1/homepage/quick-links/{link_id}` | Delete Quick Link | Yes |
| PUT | `/api/v1/homepage/quick-links/{link_id}` | Update Quick Link | Yes |

---

## Consortiums & ILL

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/consortiums` | List Consortiums |  |
| POST | `/api/v1/consortiums` | Create Consortium | Yes |
| GET | `/api/v1/consortiums/billing/create-invoice` | Get Create Invoice Info | Yes |
| POST | `/api/v1/consortiums/billing/create-invoice` | Create Invoice | Yes |
| POST | `/api/v1/consortiums/billing/export/bulk-pdf` | Export Invoices Bulk Pdf | Yes |
| GET | `/api/v1/consortiums/billing/{billing_id}` | Get Billing Record |  |
| GET | `/api/v1/consortiums/billing/{billing_id}/dispute` | Get Dispute Info | Yes |
| POST | `/api/v1/consortiums/billing/{billing_id}/dispute` | Dispute Billing | Yes |
| GET | `/api/v1/consortiums/billing/{billing_id}/export/csv` | Export Invoice Csv |  |
| GET | `/api/v1/consortiums/billing/{billing_id}/export/pdf` | Export Invoice Pdf |  |
| GET | `/api/v1/consortiums/billing/{billing_id}/pay` | Get Payment Info | Yes |
| POST | `/api/v1/consortiums/billing/{billing_id}/pay` | Record Payment | Yes |
| GET | `/api/v1/consortiums/members/{member_id}` | Get Member |  |
| PATCH | `/api/v1/consortiums/members/{member_id}` | Update Member | Yes |
| POST | `/api/v1/consortiums/members/{member_id}/activate` | Activate Member | Yes |
| GET | `/api/v1/consortiums/members/{member_id}/can-borrow` | Check Can Borrow |  |
| GET | `/api/v1/consortiums/members/{member_id}/reciprocal-settings` | Get Reciprocal Settings |  |
| PATCH | `/api/v1/consortiums/members/{member_id}/reciprocal-settings` | Update Reciprocal Settings | Yes |
| POST | `/api/v1/consortiums/members/{member_id}/suspend` | Suspend Member | Yes |
| GET | `/api/v1/consortiums/members/{member_id}/white-label` | Get White Label |  |
| PUT | `/api/v1/consortiums/members/{member_id}/white-label` | Update White Label | Yes |
| GET | `/api/v1/consortiums/patron-links` | List Patron Links |  |
| POST | `/api/v1/consortiums/patron-links` | Create Patron Link | Yes |
| GET | `/api/v1/consortiums/patron-links/{link_id}` | Get Patron Link |  |
| POST | `/api/v1/consortiums/patron-links/{user_id}/{member_id}/block` | Block Patron At Member | Yes |
| GET | `/api/v1/consortiums/white-label/by-domain` | Get White Label By Domain |  |
| GET | `/api/v1/consortiums/{consortium_id}` | Get Consortium |  |
| PATCH | `/api/v1/consortiums/{consortium_id}` | Update Consortium | Yes |
| GET | `/api/v1/consortiums/{consortium_id}/billing` | List Billing Records |  |
| POST | `/api/v1/consortiums/{consortium_id}/billing/export/csv-summary` | Export Consortium Billing Csv | Yes |
| POST | `/api/v1/consortiums/{consortium_id}/billing/generate` | Generate Billing | Yes |
| GET | `/api/v1/consortiums/{consortium_id}/financial-summary` | Get Financial Summary |  |
| GET | `/api/v1/consortiums/{consortium_id}/members` | List Members |  |
| POST | `/api/v1/consortiums/{consortium_id}/members` | Add Member | Yes |
| GET | `/api/v1/consortiums/{consortium_id}/members/{member_id}/balance` | Get Member Balance |  |
| GET | `/api/v1/consortiums/{consortium_id}/searchable-systems` | Get Searchable Systems |  |
| GET | `/api/v1/consortiums/{consortium_id}/settings` | Get Consortium Settings |  |
| PATCH | `/api/v1/consortiums/{consortium_id}/settings` | Update Consortium Settings | Yes |

---

## Other

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/v1/boundaries/my-boundaries` | Get My Boundaries | Yes |
| GET | `/api/v1/bulk/mark-lost` | Get Bulk Mark Lost Info | Yes |
| POST | `/api/v1/bulk/mark-lost` | Bulk Mark Items Lost | Yes |
| GET | `/api/v1/bulk/mending-assign` | Get Bulk Mending Assign Info | Yes |
| POST | `/api/v1/bulk/mending-assign` | Bulk Assign Mending | Yes |
| GET | `/api/v1/bulk/mending-priority` | Get Bulk Mending Priority Info | Yes |
| POST | `/api/v1/bulk/mending-priority` | Bulk Update Mending Priority | Yes |
| GET | `/api/v1/bulk/write-off` | Get Bulk Write Off Info | Yes |
| POST | `/api/v1/bulk/write-off` | Bulk Write Off Lost Items | Yes |
| GET | `/api/v1/claims-returned` | List Claims | Yes |
| GET | `/api/v1/claims-returned/file` | Get Claims Returned File Info | Yes |
| POST | `/api/v1/claims-returned/file` | File Claims Returned Claim | Yes |
| GET | `/api/v1/claims-returned/overdue` | Get Overdue Disputes | Yes |
| GET | `/api/v1/claims-returned/patron/{patron_id}/history` | Get Patron Claims History | Yes |
| GET | `/api/v1/claims-returned/resolve` | Get Claims Returned Resolve Info | Yes |
| GET | `/api/v1/claims-returned/start-review` | Get Claims Returned Start Review Info | Yes |
| GET | `/api/v1/claims-returned/start-search` | Get Claims Returned Start Search Info | Yes |
| POST | `/api/v1/claims-returned/{dispute_id}/resolve` | Resolve Claim | Yes |
| POST | `/api/v1/claims-returned/{dispute_id}/start-review` | Start Review | Yes |
| POST | `/api/v1/claims-returned/{dispute_id}/start-search` | Start Search | Yes |
| GET | `/api/v1/config/loss-classifications` | Get Loss Classifications | Yes |
| GET | `/api/v1/damaged-items` | List Damaged Items | Yes |
| GET | `/api/v1/damaged-items/assess` | Get Damaged Items Assess Info | Yes |
| GET | `/api/v1/damaged-items/mending` | Get Damaged Items Mending Info | Yes |
| GET | `/api/v1/damaged-items/repair-complete` | Get Damaged Items Repair Complete Info | Yes |
| GET | `/api/v1/damaged-items/report` | Get Damaged Items Report Info | Yes |
| GET | `/api/v1/damaged-items/withdraw` | Get Damaged Items Withdraw Info | Yes |
| POST | `/api/v1/damaged/assess` | Complete Assessment | Yes |
| POST | `/api/v1/damaged/report` | Report Damage | Yes |
| POST | `/api/v1/damaged/{damage_record_id}/send-to-mending` | Send To Mending | Yes |
| POST | `/api/v1/damaged/{damage_record_id}/withdraw` | Withdraw Damaged Item | Yes |
| POST | `/api/v1/damaged/{mending_entry_id}/repair-complete` | Complete Repair | Yes |
| GET | `/api/v1/focus-time/status/{user_id}` | Get User Focus Status | Yes |
| GET | `/api/v1/health` | Api Health |  |
| GET | `/api/v1/health/cache/warm` | Check Health Cache Warm | Yes |
| GET | `/api/v1/item-issues` | List Unified Item Issues | Yes |
| POST | `/api/v1/item-issues/bulk-update-status` | Bulk Update Issue Statuses | Yes |
| GET | `/api/v1/item-issues/stats/summary` | Get Item Issues Summary | Yes |
| POST | `/api/v1/item-issues/{issue_id}/contact-patron` | Contact Patron About Issue | Yes |
| PATCH | `/api/v1/item-issues/{issue_id}/status` | Update Item Issue Status | Yes |
| GET | `/api/v1/lost-items` | List Lost Items | Yes |
| GET | `/api/v1/lost-items/auto-convert` | Get Lost Items Auto Convert Info | Yes |
| GET | `/api/v1/lost-items/found` | Get Lost Items Found Info | Yes |
| GET | `/api/v1/lost-items/mark` | Get Lost Items Mark Info | Yes |
| GET | `/api/v1/lost-items/{record_id}/write-off` | Get Lost Items Write Off Info | Yes |
| POST | `/api/v1/lost/auto-convert` | Auto Convert Overdue To Lost | Yes |
| POST | `/api/v1/lost/{checkout_id}/mark-lost` | Mark Item Lost | Yes |
| POST | `/api/v1/lost/{lost_record_id}/mark-found` | Process Found Item | Yes |
| POST | `/api/v1/lost/{record_id}/write-off` | Write Off Lost Item | Yes |
| GET | `/api/v1/mending-queue` | List Mending Queue | Yes |
| GET | `/api/v1/reports/charges-by-type` | Get Charges By Type | Yes |
| GET | `/api/v1/reports/financial-summary` | Get Financial Summary | Yes |
| GET | `/api/v1/reports/inventory-summary` | Get Inventory Summary | Yes |
| GET | `/api/v1/reports/lost-by-category` | Get Lost By Category | Yes |
| GET | `/api/v1/reports/lost-by-location` | Get Lost By Location | Yes |
| GET | `/api/v1/reports/monthly-trend` | Get Monthly Trend | Yes |
| GET | `/api/v1/reports/patron-risk` | Get Patron Risk Report | Yes |
| POST | `/api/v1/staff/batch-sessions` | Create Batch Session | Yes |
| GET | `/api/v1/staff/batch-sessions/{session_id}` | Get Batch Session | Yes |
| POST | `/api/v1/staff/batch-sessions/{session_id}/complete` | Complete Batch Session | Yes |
| GET | `/api/v1/staff/batch-suggestions` | Get Batch Suggestions | Yes |
| POST | `/api/v1/staff/batch-suggestions/refresh` | Refresh Batch Suggestions | Yes |
| POST | `/api/v1/staff/batch-suggestions/{suggestion_id}/accept` | Accept Batch Suggestion | Yes |
| POST | `/api/v1/staff/batch-suggestions/{suggestion_id}/dismiss` | Dismiss Batch Suggestion | Yes |
| PATCH | `/api/v1/staff/batch-suggestions/{suggestion_id}/manager-priority` | Set Manager Priority | Yes |
| GET | `/api/v1/staff/bright-spots` | Get Bright Spots | Yes |
| POST | `/api/v1/staff/bright-spots` | Log Bright Spot | Yes |
| PATCH | `/api/v1/staff/checklist-items/{item_id}` | Update Checklist Item | Yes |
| POST | `/api/v1/staff/community-love-letters` | Archive Community Love Letter | Yes |
| GET | `/api/v1/staff/daily-wins` | Get Daily Wins | Yes |
| POST | `/api/v1/staff/daily-wins` | Log Daily Win | Yes |
| GET | `/api/v1/staff/end-of-year-joy-review` | Get End Of Year Joy Review | Yes |
| GET | `/api/v1/staff/favorite-moment-anniversaries` | Get Favorite Moment Anniversaries | Yes |
| GET | `/api/v1/staff/focus-time/analytics` | Get Analytics | Yes |
| GET | `/api/v1/staff/focus-time/approvals/pending` | Get Pending Approvals | Yes |
| POST | `/api/v1/staff/focus-time/approvals/{approval_id}/approve` | Approve Focus Time | Yes |
| POST | `/api/v1/staff/focus-time/approvals/{approval_id}/reject` | Reject Focus Time | Yes |
| GET | `/api/v1/staff/focus-time/blocks` | List Focus Blocks | Yes |
| POST | `/api/v1/staff/focus-time/blocks` | Create Focus Block | Yes |
| GET | `/api/v1/staff/focus-time/blocks/{block_id}` | Get Focus Block | Yes |
| PATCH | `/api/v1/staff/focus-time/blocks/{block_id}/cancel` | Cancel Focus Block | Yes |
| POST | `/api/v1/staff/focus-time/overrides` | Create Override | Yes |
| PATCH | `/api/v1/staff/focus-time/overrides/{override_id}/resolve` | Resolve Override | Yes |
| GET | `/api/v1/staff/focus-time/settings` | Get Settings | Yes |
| POST | `/api/v1/staff/funny-moments` | Share Funny Moment | Yes |
| POST | `/api/v1/staff/joy-jar` | Add Joy Jar Entry | Yes |
| POST | `/api/v1/staff/kid-drawings` | Save Kid Drawing | Yes |
| POST | `/api/v1/staff/memory-book` | Add Memory Book Entry | Yes |
| GET | `/api/v1/staff/my-batch-sessions` | Get My Batch Sessions | Yes |
| POST | `/api/v1/staff/out-of-scope-requests` | Log Out Of Scope Request | Yes |
| GET | `/api/v1/staff/patron-boundaries` | List Patron Boundaries | Yes |
| POST | `/api/v1/staff/patron-boundaries` | Create Patron Boundary | Yes |
| GET | `/api/v1/staff/patron-boundaries/analytics` | Get Boundary Analytics | Yes |
| POST | `/api/v1/staff/patron-boundaries/{boundary_id}/escalate` | Escalate Boundary | Yes |
| POST | `/api/v1/staff/patron-thank-yous` | Log Thank You | Yes |
| GET | `/api/v1/staff/priorities/today` | Get Today Priorities | Yes |
| POST | `/api/v1/staff/shift-sessions` | Create Shift Session | Yes |
| GET | `/api/v1/staff/shift-sessions/current` | Get Current Shift Session | Yes |
| POST | `/api/v1/staff/shift-sessions/{session_id}/complete` | Complete Shift Session | Yes |
| POST | `/api/v1/staff/unreasonable-demands` | Log Unreasonable Demand | Yes |
| GET | `/health` | Health Check |  |
| GET | `/uploads/{file_path}` | Serve Upload |  |

---

## Unmapped Tags Reference

The following tags from the OpenAPI spec were not mapped to a domain and are grouped under 'Other':

- `Untagged` (0 endpoints)
