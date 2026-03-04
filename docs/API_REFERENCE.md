# LSC API Reference

*Auto-generated static API reference from source code analysis.*

---

## Overview

### Interactive Documentation

When the LSC backend server is running, interactive API documentation is available at:

| URL | Description |
|-----|-------------|
| `/docs` | Swagger UI -- interactive API explorer with "Try it out" functionality |
| `/redoc` | ReDoc -- clean, readable API documentation |
| `/openapi.json` | Raw OpenAPI 3.0 specification (JSON) |

### Base URL

All API endpoints are prefixed with `/api/v1`. The full base URL format is:

```
http://<host>:<port>/api/v1
```

For local development, this is typically `http://localhost:8000/api/v1`.

### Authentication

Most endpoints require authentication via **JWT Bearer tokens**. Include the token in the `Authorization` header:

```
Authorization: Bearer <your-jwt-token>
```

Obtain a token by calling the login endpoint (`POST /api/v1/auth/login`). Some endpoints (health checks, public catalogs, public stats) are accessible without authentication.

### Feature Guards

Several endpoint groups are protected by feature flags. If a feature is disabled for the organization, its endpoints will return `403 Forbidden`. Feature-guarded groups include: Events, Outreach, Learning Platform, Board Features, Acquisition, Makerspace, Meeting Rooms, AI Tools, Indie Platform, Home Delivery, Genealogy, Free Ebooks, ILL, and Training Modules.

---

## Table of Contents

1. [Auth & Navigation](#auth-navigation)
2. [Public Stats](#public-stats)
3. [Catalog](#catalog)
4. [Circulation](#circulation)
5. [Admin & Users](#admin-users)
6. [Households](#households)
7. [Events & Core Content](#events-core-content)
8. [Learning Platform](#learning-platform)
9. [Staff Operations](#staff-operations)
10. [Tech Booking](#tech-booking)
11. [Strategic & Board](#strategic-board)
12. [Acquisition](#acquisition)
13. [External Integrations](#external-integrations)
14. [Extended Catalog](#extended-catalog)
15. [Facilities & Spaces](#facilities-spaces)
16. [Computer Management](#computer-management)
17. [User Content](#user-content)
18. [Advanced Analytics & AI](#advanced-analytics-ai)
19. [Indie Author Platform](#indie-author-platform)
20. [Patron Services](#patron-services)
21. [Patron Account](#patron-account)
22. [Additional Staff](#additional-staff)
23. [Reading Extended](#reading-extended)
24. [Extended Integrations](#extended-integrations)
25. [Home Delivery](#home-delivery)
26. [Community](#community)
27. [Legal Resources](#legal-resources)
28. [AI Agents](#ai-agents)
29. [Book Challenges](#book-challenges)
30. [Wellness](#wellness)
31. [PTO & Time Off](#pto-time-off)
32. [Shift Swap](#shift-swap)
33. [Undo Operations](#undo-operations)
34. [Privacy](#privacy)
35. [Marketing Hub](#marketing-hub)
36. [Attendance](#attendance)
37. [Interlibrary Loan](#interlibrary-loan)
38. [Program Planning](#program-planning)
39. [Weeding](#weeding)
40. [Patron Segmentation](#patron-segmentation)
41. [Shelf Reading](#shelf-reading)
42. [Inventory](#inventory)
43. [Circulation Operations](#circulation-operations)
44. [Patron Extended](#patron-extended)
45. [Cataloging & Metadata](#cataloging-metadata)
46. [Free Ebooks](#free-ebooks)
47. [Compliance & Security](#compliance-security)
48. [Operational Tools](#operational-tools)
49. [Community Outreach](#community-outreach)
50. [Staff Extended](#staff-extended)
51. [Print Management](#print-management)
52. [Ban Tracker](#ban-tracker)
53. [Public Positivity](#public-positivity)
54. [Event Marketing](#event-marketing)
55. [Cannabis Education](#cannabis-education)
56. [Beta Program](#beta-program)

---

## Auth & Navigation

*Authentication, authorization, and navigation endpoints*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/auth/register` | `register` | Register a new patron account. |
| **POST** | `/api/v1/auth/login` | `login` | Login |
| **POST** | `/api/v1/auth/logout` | `logout` | Logout |
| **POST** | `/api/v1/auth/refresh` | `refresh_token` | Refresh token |
| **POST** | `/api/v1/auth/forgot-password` | `forgot_password` | Forgot password |
| **POST** | `/api/v1/auth/reset-password` | `reset_password` | Reset password using token from email. |
| **POST** | `/api/v1/auth/magic-link` | `request_magic_link` | Request magic link |
| **POST** | `/api/v1/auth/magic-link/verify` | `verify_magic_link` | Verify magic link |
| **POST** | `/api/v1/auth/verify-email` | `verify_email` | Verify email address using token. |
| **POST** | `/api/v1/auth/resend-verification` | `resend_verification` | Resend verification |
| **GET** | `/api/v1/auth/sessions` | `list_sessions` | List sessions |
| **DELETE** | `/api/v1/auth/sessions/{session_id}` | `revoke_session` | Revoke session |
| **POST** | `/api/v1/auth/sessions/revoke-all-others` | `revoke_all_other_sessions` | Revoke all other sessions |
| **POST** | `/api/v1/auth/check-duplicate` | `check_duplicate` | Check duplicate |
| **GET** | `/api/v1/auth/address-suggestions` | `get_address_suggestions` | Get address suggestions based on partial input for autocomplete. |
| **POST** | `/api/v1/auth/registration-preferences` | `save_registration_preferences` | Save registration preferences |
| **POST** | `/api/v1/auth/change-password` | `change_password` | Change password |
| **GET** | `/api/v1/auth/me` | `get_me` | Get current user profile. |
| **PUT** | `/api/v1/auth/me` | `update_me` | Update me |
| **PATCH** | `/api/v1/auth/me/ui-mode` | `update_ui_mode` | Update ui mode |
| **GET** | `/api/v1/auth/change-password` | `get_change_password` | Get change password |
| **GET** | `/api/v1/auth/forgot-password` | `get_forgot_password` | Legacy GET compatibility endpoint for forgot-password. |
| **GET** | `/api/v1/auth/login` | `get_login` | Legacy GET compatibility endpoint for login. |
| **GET** | `/api/v1/auth/logout` | `get_logout` | Legacy GET compatibility endpoint for logout. |
| **GET** | `/api/v1/navigation` | `` |  |
| **GET** | `/api/v1/navigation/check-access/{path:path}` | `` |  |

*26 endpoint(s)*

---

## Public Stats

*Public statistics and community pulse*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/stats/community-pulse` | `get_community_pulse` | Return aggregate live stats for the Community Pulse homepage widget. |

*1 endpoint(s)*

---

## Catalog

*Catalog search, bibliographic data, and database subscriptions*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/catalog/check-duplicates` | `check_catalog_duplicates` | Check catalog duplicates |
| **POST** | `/api/v1/catalog/bulk-update` | `bulk_update_catalog_items` | Bulk update catalog items |
| **GET** | `/api/v1/catalog` | `list_catalog_root` | List catalog root |
| **GET** | `/api/v1/catalog/items` | `list_catalog_items` | List catalog items |
| **GET** | `/api/v1/catalog/books` | `list_books` | List books |
| **GET** | `/api/v1/catalog/materials` | `list_materials` | List materials |
| **GET** | `/api/v1/catalog/search` | `search_catalog` | Search catalog |
| **GET** | `/api/v1/catalog/suggest` | `suggest_catalog` | Suggest catalog |
| **GET** | `/api/v1/catalog/barcode/{barcode}` | `get_catalog_item_by_barcode` | Get catalog item by barcode |
| **GET** | `/api/v1/catalog/items/{item_id}` | `get_catalog_item_by_id` | Get catalog item by id |
| **GET** | `/api/v1/catalog/{item_id}` | `get_catalog_item` | Get catalog item |
| **POST** | `/api/v1/catalog` | `create_catalog_item` | Create catalog item |
| **PATCH** | `/api/v1/catalog/{item_id}` | `update_catalog_item` | Update catalog item |
| **DELETE** | `/api/v1/catalog/{item_id}` | `delete_catalog_item` | Delete catalog item |
| **GET** | `/api/v1/catalog/advanced-search` | `get_advanced_search_options` | Get advanced search options |
| **POST** | `/api/v1/catalog/advanced-search` | `advanced_catalog_search` | Advanced catalog search |
| **GET** | `/api/v1/catalog/search/advanced` | `simple_advanced_search` | Simple advanced search |
| **POST** | `/api/v1/catalog/search/advanced` | `simple_advanced_search` | Simple advanced search |
| **GET** | `/api/v1/catalog/special/new-arrivals` | `get_new_arrivals` | Get new arrivals |
| **GET** | `/api/v1/catalog/{item_id}/marc` | `export_item_marc` | Export item marc |
| **GET** | `/api/v1/catalog/export/marc` | `export_catalog_marc_batch` | Export catalog marc batch |
| **GET** | `/api/v1/catalog/{item_id}/fetch-cover` | `fetch_cover_for_item` | Fetch cover for item |
| **POST** | `/api/v1/catalog/{item_id}/fetch-cover` | `fetch_cover_for_item` | Fetch cover for item |
| **POST** | `/api/v1/catalog/covers/populate` | `populate_covers_batch` | Populate covers batch |
| **GET** | `/api/v1/catalog/covers/stats` | `get_cover_stats` | Get cover stats |
| **GET** | `/api/v1/catalog/bulk-update` | `get_bulk_update_status` | Get status of /bulk-update operation. |
| **GET** | `/api/v1/catalog/{item_id}/images` | `list_catalog_images` | List catalog images |
| **POST** | `/api/v1/catalog/{item_id}/images` | `upload_catalog_image` | Upload catalog image |
| **PATCH** | `/api/v1/catalog/{item_id}/images/{image_id}` | `update_catalog_image` | Update catalog image |
| **PUT** | `/api/v1/catalog/{item_id}/images/reorder` | `reorder_catalog_images` | Reorder catalog images |
| **DELETE** | `/api/v1/catalog/{item_id}/images/{image_id}` | `delete_catalog_image` | Delete catalog image |
| **GET** | `/api/v1/databases/proxy-configs` | `list_proxy_configs` | List all proxy configurations (staff only). |
| **POST** | `/api/v1/databases/proxy-configs` | `create_proxy_config` | Create proxy config |
| **PUT** | `/api/v1/databases/proxy-configs/{config_id}` | `update_proxy_config` | Update proxy config |
| **GET** | `/api/v1/databases/proxy-configs/{config_id}` | `delete_proxy_config` | Delete proxy config |
| **DELETE** | `/api/v1/databases/proxy-configs/{config_id}` | `delete_proxy_config` | Delete proxy config |
| **GET** | `/api/v1/databases/vendors` | `list_vendors` | List all database vendors (staff only). |
| **POST** | `/api/v1/databases/vendors` | `create_vendor` | Create vendor |
| **PUT** | `/api/v1/databases/vendors/{vendor_id}` | `update_vendor` | Update vendor |
| **DELETE** | `/api/v1/databases/vendors/{vendor_id}` | `delete_vendor` | Delete vendor |
| **GET** | `/api/v1/databases/subscriptions` | `list_subscriptions` | List subscriptions |
| **GET** | `/api/v1/databases/subscriptions/{subscription_id}` | `get_subscription` | Get subscription |
| **POST** | `/api/v1/databases/subscriptions` | `create_subscription` | Create subscription |
| **PUT** | `/api/v1/databases/subscriptions/{subscription_id}` | `update_subscription` | Update subscription |
| **DELETE** | `/api/v1/databases/subscriptions/{subscription_id}` | `delete_subscription` | Delete subscription |
| **GET** | `/api/v1/databases/public/list` | `get_public_database_list` | Get public database list |
| **GET** | `/api/v1/databases/public/{database_id}` | `get_public_database` | Get public database |
| **GET** | `/api/v1/databases/access/{database_id}` | `check_database_access` | Check database access |
| **POST** | `/api/v1/databases/access/{database_id}` | `log_database_access` | Log database access |
| **GET** | `/api/v1/databases/subscriptions/{subscription_id}/usage` | `get_subscription_usage` | Get subscription usage |
| **POST** | `/api/v1/databases/subscriptions/{subscription_id}/usage` | `add_usage_stats` | Add usage stats |
| **GET** | `/api/v1/databases/dashboard` | `get_subscription_dashboard` | Get subscription management dashboard (staff only). |
| **GET** | `/api/v1/databases/subscriptions/{subscription_id}/notifications` | `get_renewal_notifications` | Get renewal notifications |
| **POST** | `/api/v1/databases/generate-proxy-url` | `generate_proxy_url` | Generate proxy url |

*54 endpoint(s)*

---

## Circulation

*Checkout, returns, holds, and circulation management*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/circulation/holds/process-expired` | `process_expired_holds_endpoint` | Process expired holds endpoint |
| **POST** | `/api/v1/circulation/checkout` | `checkout_item` | Checkout item |
| **POST** | `/api/v1/circulation/checkin` | `checkin_item` | Checkin item |
| **GET** | `/api/v1/circulation/return/{checkout_id}` | `return_item` | Return item |
| **POST** | `/api/v1/circulation/return/{checkout_id}` | `return_item` | Return item |
| **GET** | `/api/v1/circulation/checkouts/active` | `get_active_checkouts` | Get active checkouts |
| **GET** | `/api/v1/circulation/checkouts` | `get_user_checkouts` | Get user checkouts |
| **GET** | `/api/v1/circulation/history` | `get_checkout_history` | Get checkout history |
| **GET** | `/api/v1/circulation/fines` | `get_user_fines` | Get user fines |
| **GET** | `/api/v1/circulation/fines/summary` | `get_fines_summary` | Get summary of user's fines. |
| **GET** | `/api/v1/circulation/holds/active` | `get_active_holds` | Get active holds |
| **POST** | `/api/v1/circulation/holds` | `place_hold` | Place hold |
| **GET** | `/api/v1/circulation/holds` | `get_user_holds` | Get user holds |
| **DELETE** | `/api/v1/circulation/holds/{hold_id}` | `cancel_hold` | Cancel hold |
| **GET** | `/api/v1/circulation/holds/aging-report` | `get_hold_aging_report` | Get hold aging report |
| **GET** | `/api/v1/circulation/renew/{checkout_id}` | `renew_item` | Renew item |
| **POST** | `/api/v1/circulation/renew/{checkout_id}` | `renew_item` | Renew item |
| **GET** | `/api/v1/circulation/holds/pull-list` | `get_holds_pull_list` | Get holds pull list |
| **GET** | `/api/v1/circulation/holds/shelf-capacity/{branch_id}` | `get_hold_shelf_capacity` | Get hold shelf capacity |
| **POST** | `/api/v1/circulation/jobs/process-expired-holds` | `job_process_expired_holds` | Background job endpoint to process all expired holds system-wide. |
| **POST** | `/api/v1/circulation/jobs/process-overdue-fines` | `job_process_overdue_fines` | Background job endpoint to update fines for all overdue checkouts. |
| **POST** | `/api/v1/circulation/resolve-problem` | `resolve_checkout_problem` | Resolve checkout problem |
| **POST** | `/api/v1/circulation/holds/{hold_id}/assign-shelf-slot` | `assign_hold_shelf_slot` | Assign hold shelf slot |
| **GET** | `/api/v1/circulation/holds/expiring` | `get_expiring_holds` | Get expiring holds |
| **POST** | `/api/v1/circulation/holds/{hold_id}/patron-on-way` | `patron_on_way` | Patron on way |
| **POST** | `/api/v1/circulation/patron-on-way` | `signal_patron_on_way` | Signal patron on way |
| **GET** | `/api/v1/circulation/patron-on-way/status` | `get_patron_on_way_status` | Get real-time shelf readiness status for all patron's on-way holds. |
| **POST** | `/api/v1/circulation/patron-on-way/{hold_id}/cancel` | `cancel_patron_on_way` | Cancel patron on way |
| **POST** | `/api/v1/circulation/holds/{hold_id}/requeue` | `requeue_hold` | Requeue hold |
| **POST** | `/api/v1/circulation/holds/{hold_id}/mark-not-picked-up` | `mark_hold_not_picked_up` | Mark hold not picked up |
| **GET** | `/api/v1/circulation/holds/{hold_id}/no-show-stats` | `get_hold_no_show_stats` | Get hold no show stats |
| **POST** | `/api/v1/circulation/holds/qr-pickup` | `qr_code_pickup` | Validate a QR code for patron self-pickup. |
| **GET** | `/api/v1/circulation/holds/{hold_id}/slip` | `get_hold_shelf_slip` | Get hold shelf slip |
| **GET** | `/api/v1/circulation/holds/shelf-capacity-alert/{branch_id}` | `get_shelf_capacity_alert` | Get shelf capacity alert |
| **POST** | `/api/v1/circulation/holds/batch-assign-slots` | `batch_assign_shelf_slots` | Batch assign shelf slots |
| **GET** | `/api/v1/equipment` | `list_equipment` | List equipment |
| **GET** | `/api/v1/equipment/available` | `list_available_equipment` | List available equipment |
| **GET** | `/api/v1/equipment/{equipment_id}` | `get_equipment` | Get equipment |
| **GET** | `/api/v1/equipment/barcode/{barcode}` | `get_equipment_by_barcode` | Get equipment by barcode |
| **POST** | `/api/v1/equipment` | `create_equipment` | Create equipment |
| **PATCH** | `/api/v1/equipment/{equipment_id}` | `update_equipment` | Update equipment |
| **GET** | `/api/v1/equipment/{equipment_id}/retire` | `retire_equipment` | Retire equipment |
| **POST** | `/api/v1/equipment/{equipment_id}/retire` | `retire_equipment` | Retire equipment |
| **GET** | `/api/v1/equipment/{equipment_id}/availability` | `check_equipment_availability` | Check equipment availability |
| **POST** | `/api/v1/equipment/checkout` | `checkout_equipment` | Checkout equipment |
| **GET** | `/api/v1/equipment/return/{checkout_id}` | `return_equipment` | Return equipment |
| **POST** | `/api/v1/equipment/return/{checkout_id}` | `return_equipment` | Return equipment |
| **GET** | `/api/v1/equipment/return/barcode/{barcode}` | `return_equipment_by_barcode` | Return equipment by barcode |
| **POST** | `/api/v1/equipment/return/barcode/{barcode}` | `return_equipment_by_barcode` | Return equipment by barcode |
| **GET** | `/api/v1/equipment/renew/{checkout_id}` | `renew_equipment_checkout` | Renew equipment checkout |
| **POST** | `/api/v1/equipment/renew/{checkout_id}` | `renew_equipment_checkout` | Renew equipment checkout |
| **GET** | `/api/v1/equipment/checkouts/my` | `get_my_equipment_checkouts` | Get my equipment checkouts |
| **GET** | `/api/v1/equipment/checkouts/patron/{patron_id}` | `get_patron_equipment_checkouts` | Get patron equipment checkouts |
| **GET** | `/api/v1/equipment/agreements/my` | `get_my_agreement_status` | Get my agreement status |
| **GET** | `/api/v1/equipment/agreements` | `get_my_agreements` | Get current user's equipment agreements. |
| **POST** | `/api/v1/equipment/agreements` | `create_agreement` | Create agreement |
| **GET** | `/api/v1/equipment/agreements/{agreement_id}/sign` | `check_agreement_signable` | Check agreement signable |
| **POST** | `/api/v1/equipment/agreements/{agreement_id}/sign` | `sign_agreement` | Sign agreement |
| **GET** | `/api/v1/equipment/agreements/{agreement_id}/revoke` | `check_agreement_revocable` | Check agreement revocable |
| **POST** | `/api/v1/equipment/agreements/{agreement_id}/revoke` | `revoke_agreement` | Revoke agreement |
| **GET** | `/api/v1/equipment/agreements/patron/{patron_id}` | `get_patron_agreement_status` | Get patron agreement status |
| **POST** | `/api/v1/equipment/reservations` | `create_reservation` | Create reservation |
| **DELETE** | `/api/v1/equipment/reservations/{reservation_id}` | `cancel_reservation` | Cancel reservation |
| **GET** | `/api/v1/equipment/reservations/my` | `get_my_reservations` | Get my reservations |
| **GET** | `/api/v1/equipment/{equipment_id}/reservations` | `get_equipment_reservations` | Get equipment reservations |
| **POST** | `/api/v1/equipment/maintenance` | `schedule_maintenance` | Schedule maintenance |
| **POST** | `/api/v1/equipment/maintenance/{maintenance_id}/start` | `start_maintenance` | Start maintenance |
| **POST** | `/api/v1/equipment/maintenance/{maintenance_id}/complete` | `complete_maintenance` | Complete maintenance |
| **GET** | `/api/v1/equipment/{equipment_id}/maintenance` | `get_equipment_maintenance_history` | Get equipment maintenance history |
| **GET** | `/api/v1/equipment/maintenance/due` | `get_equipment_due_for_maintenance` | Get equipment that needs maintenance. Staff only. |
| **GET** | `/api/v1/equipment/alerts` | `get_active_alerts` | Get active alerts |
| **GET** | `/api/v1/equipment/alerts/{alert_id}/acknowledge` | `check_alert_acknowledgeable` | Check alert acknowledgeable |
| **POST** | `/api/v1/equipment/alerts/{alert_id}/acknowledge` | `acknowledge_alert` | Acknowledge alert |
| **GET** | `/api/v1/equipment/alerts/{alert_id}/resolve` | `check_alert_resolvable` | Check alert resolvable |
| **POST** | `/api/v1/equipment/alerts/{alert_id}/resolve` | `resolve_alert` | Resolve alert |
| **GET** | `/api/v1/equipment/alerts/process-overdue` | `check_overdue_processing_status` | Check the status of overdue alert processing. |
| **POST** | `/api/v1/equipment/alerts/process-overdue` | `process_overdue_alerts` | Create/update alerts for overdue equipment. Staff only. |
| **GET** | `/api/v1/equipment/reports/summary` | `get_equipment_summary_report` | Get equipment summary statistics. Staff only. |
| **GET** | `/api/v1/equipment/reports/utilization` | `get_utilization_report` | Get utilization report |
| **GET** | `/api/v1/equipment/reports/popular` | `get_popular_equipment_report` | Get popular equipment report |
| **GET** | `/api/v1/equipment/reports/demand-analytics` | `get_demand_analytics_report` | Get demand analytics report |
| **GET** | `/api/v1/equipment/reports/condition-trends` | `get_condition_trends_report` | Get condition trends report |
| **GET** | `/api/v1/equipment/reports/by-type` | `get_equipment_by_type_report` | Get equipment statistics by type. Staff only. |
| **GET** | `/api/v1/equipment/reports/overdue` | `get_overdue_equipment_report` | Get overdue equipment report. Staff only. |
| **GET** | `/api/v1/equipment/reports/maintenance` | `get_maintenance_report` | Get maintenance report |
| **GET** | `/api/v1/equipment/reports/patron/{patron_id}` | `get_patron_equipment_report` | Get patron equipment report |
| **GET** | `/api/v1/equipment/reports/dashboard` | `get_equipment_dashboard` | Get equipment dashboard metrics. Staff only. |
| **GET** | `/api/v1/equipment/maintenance/{maintenance_id}/complete` | `get_maintenance__maintenance_id__complete` | Get maintenance  maintenance id  complete |
| **GET** | `/api/v1/equipment/maintenance/{maintenance_id}/start` | `get_maintenance__maintenance_id__start_status` | Get maintenance  maintenance id  start status |
| **GET** | `/api/v1/equipment/catalog` | `list_equipment_catalog` | List equipment catalog |
| **POST** | `/api/v1/equipment/checkouts` | `patron_checkout_equipment` | Patron checkout equipment |
| **GET** | `/api/v1/equipment/checkouts/mine` | `patron_get_my_loans` | Patron get my loans |
| **POST** | `/api/v1/equipment/checkouts/{checkout_id}/return` | `patron_return_equipment` | Patron return equipment |

*93 endpoint(s)*

---

## Admin & Users

*Administrative, user management, roles, permissions, and system settings*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/admin/endpoint-stats` | `get_endpoint_stats` | Get comprehensive endpoint usage statistics. |
| **GET** | `/api/v1/admin/endpoint-stats/summary` | `get_endpoint_stats_summary` | Get a summary of endpoint usage statistics. |
| **GET** | `/api/v1/admin/endpoint-stats/endpoint/{method}/{path:path}` | `get_single_endpoint_stats` | Get single endpoint stats |
| **POST** | `/api/v1/admin/endpoint-stats/clear` | `clear_endpoint_stats` | Clear all collected endpoint statistics. |
| **GET** | `/api/v1/admin/ai/configs` | `get_all_configs` | Get all AI configurations (admin only). |
| **GET** | `/api/v1/admin/ai/configs/{config_key}` | `get_config` | Get config |
| **PUT** | `/api/v1/admin/ai/configs/{config_key}` | `update_config` | Update config |
| **GET** | `/api/v1/admin/ai/ollama/status` | `get_ollama_status` | Check Ollama server status and available models (admin only). |
| **GET** | `/api/v1/admin/ai/test-generation` | `test_generation` | Test generation |
| **POST** | `/api/v1/admin/ai/test-generation` | `test_generation` | Test generation |
| **GET** | `/api/v1/admin/ai/ollama/pull-model` | `pull_ollama_model` | Pull ollama model |
| **POST** | `/api/v1/admin/ai/ollama/pull-model` | `pull_ollama_model` | Pull ollama model |
| **GET** | `/api/v1/admin/ai/stats` | `get_ai_stats` | Get AI usage statistics (admin only). |
| **GET** | `/api/v1/audiobooks/stats` | `get_audiobooks_stats` | Get audiobook statistics for admin dashboard. |
| **GET** | `/api/v1/audiobooks/` | `list_audiobooks` | List audiobooks |
| **GET** | `/api/v1/audiobooks/{audiobook_id}` | `get_audiobook` | Get detailed information about a specific audiobook. |
| **POST** | `/api/v1/audiobooks/` | `create_audiobook` | Create a new audiobook. |
| **PUT** | `/api/v1/audiobooks/{audiobook_id}` | `update_audiobook` | Update audiobook |
| **DELETE** | `/api/v1/audiobooks/{audiobook_id}` | `delete_audiobook` | Delete an audiobook. |
| **GET** | `/api/v1/admin/cache/stats` | `cache_stats` | Return cache hit/miss rates, top key prefixes, and memory usage. |
| **GET** | `/api/v1/admin/cache/keys` | `cache_keys` | Cache keys |
| **POST** | `/api/v1/admin/cache/evict` | `cache_evict` | Manually evict a cache key or keys matching a glob pattern. |
| **GET** | `/api/v1/cash-drawers` | `list_drawers` | List drawers |
| **POST** | `/api/v1/cash-drawers` | `create_drawer` | Create drawer |
| **PATCH** | `/api/v1/cash-drawers/{drawer_id}` | `update_drawer` | Update drawer |
| **DELETE** | `/api/v1/cash-drawers/{drawer_id}` | `delete_drawer` | Delete drawer |
| **POST** | `/api/v1/cash-drawers/{drawer_id}/open` | `open_session` | Open session |
| **GET** | `/api/v1/cash-drawers/{drawer_id}/current-session` | `get_current_session` | Get current session |
| **POST** | `/api/v1/cash-drawers/{drawer_id}/close` | `close_session` | Close session |
| **POST** | `/api/v1/cash-drawers/sessions/{session_id}/approve` | `approve_session` | Approve session |
| **POST** | `/api/v1/cash-drawers/sessions/{session_id}/transactions` | `create_transaction` | Create transaction |
| **GET** | `/api/v1/cash-drawers/sessions/{session_id}/transactions` | `list_transactions` | List transactions |
| **DELETE** | `/api/v1/cash-drawers/sessions/{session_id}/transactions/{txn_id}` | `void_transaction` | Void transaction |
| **GET** | `/api/v1/cash-drawers/{drawer_id}/history` | `get_session_history` | Get session history |
| **GET** | `/api/v1/cash-drawers/sessions/{session_id}/reconciliation-report` | `get_reconciliation_report` | Get reconciliation report |
| **GET** | `/api/v1/cash-drawers/sessions/{session_id}/deposit-slip` | `get_deposit_slip` | Get deposit slip |
| **GET** | `/api/v1/admin/content-flags/` | `get_flagged_content` | Get flagged content |
| **GET** | `/api/v1/admin/content-flags/{flag_id}` | `get_flag_details` | Get flag details |
| **GET** | `/api/v1/admin/content-flags/{flag_id}/resolve` | `resolve_flag` | Resolve flag |
| **PATCH** | `/api/v1/admin/content-flags/{flag_id}/resolve` | `resolve_flag` | Resolve flag |
| **GET** | `/api/v1/admin/content-flags/{flag_id}/feedback` | `submit_flag_feedback` | Submit flag feedback |
| **POST** | `/api/v1/admin/content-flags/{flag_id}/feedback` | `submit_flag_feedback` | Submit flag feedback |
| **GET** | `/api/v1/admin/content-flags/statistics/summary` | `get_flag_statistics` | Get flag statistics |
| **GET** | `/api/v1/admin/content-flags/statistics/by-type` | `get_statistics_by_type` | Get statistics by type |
| **GET** | `/api/v1/admin/content-flags/statistics/by-review-type` | `get_statistics_by_review_type` | Get statistics by review type |
| **GET** | `/api/v1/admin/ollama/guardrails` | `list_guardrails` | List all AI content guardrails. |
| **POST** | `/api/v1/admin/ollama/guardrails` | `create_guardrail` | Create guardrail |
| **GET** | `/api/v1/admin/ollama/guardrails/{guardrail_id}` | `get_guardrail` | Get guardrail |
| **PUT** | `/api/v1/admin/ollama/guardrails/{guardrail_id}` | `update_guardrail` | Update guardrail |
| **DELETE** | `/api/v1/admin/ollama/guardrails/{guardrail_id}` | `delete_guardrail` | Delete guardrail |
| **GET** | `/api/v1/admin/ollama/models/allowlist` | `list_allowed_models` | List all models in the allowlist. |
| **POST** | `/api/v1/admin/ollama/models/allowlist` | `add_model_to_allowlist` | Add model to allowlist |
| **PUT** | `/api/v1/admin/ollama/models/allowlist/{model_id}` | `update_allowed_model` | Update allowed model |
| **DELETE** | `/api/v1/admin/ollama/models/allowlist/{model_id}` | `remove_model_from_allowlist` | Remove model from allowlist |
| **GET** | `/api/v1/admin/ollama/usage-limits` | `list_usage_limits` | List all usage limits by role. |
| **POST** | `/api/v1/admin/ollama/usage-limits` | `create_usage_limit` | Create usage limit |
| **PUT** | `/api/v1/admin/ollama/usage-limits/{limit_id}` | `update_usage_limit` | Update usage limit |
| **DELETE** | `/api/v1/admin/ollama/usage-limits/{limit_id}` | `delete_usage_limit` | Delete usage limit |
| **GET** | `/api/v1/admin/ollama/usage-logs` | `list_usage_logs` | List usage logs |
| **GET** | `/api/v1/admin/ollama/usage-logs/summary` | `usage_logs_summary` | Usage logs summary |
| **GET** | `/api/v1/admin/ollama/tools` | `list_all_tools` | List all AI tools with full admin details. |
| **PUT** | `/api/v1/admin/ollama/tools/{tool_id}/prompt` | `update_tool_prompt` | Update tool prompt |
| **PUT** | `/api/v1/admin/ollama/tools/{tool_id}/toggle` | `toggle_tool` | Toggle tool |
| **GET** | `/api/v1/admin/operations-audit/events` | `query_operations_audit` | Query operations audit |
| **GET** | `/api/v1/admin/operations-audit/patron/{patron_id}/history` | `get_patron_history` | Get patron history |
| **GET** | `/api/v1/admin/operations-audit/fine-waivers/by-staff` | `get_fine_waivers_by_staff` | Get fine waivers by staff |
| **GET** | `/api/v1/admin/operations-audit/circulation-trends` | `get_circulation_trends` | Get circulation trends |
| **GET** | `/api/v1/admin/operations-audit/policy-changes` | `get_policy_changes` | Get policy changes |
| **GET** | `/api/v1/admin/operations-audit/items/{item_id}/history` | `get_item_history` | Get item history |
| **GET** | `/api/v1/permissions` | `list_permissions` | List all available permissions. |
| **GET** | `/api/v1/permissions/{permission_id}` | `get_permission` | Get permission |
| **GET** | `/api/v1/roles` | `list_roles` | List all available roles with their permissions. |
| **GET** | `/api/v1/roles/{role_id}` | `get_role` | Get role |
| **POST** | `/api/v1/roles` | `create_role` | Create role |
| **PUT** | `/api/v1/roles/{role_id}` | `update_role` | Update role |
| **DELETE** | `/api/v1/roles/{role_id}` | `delete_role` | Delete role |
| **GET** | `/api/v1/roles/{role_id}/permissions/{permission_id}` | `add_permission_to_role` | Add permission to role |
| **POST** | `/api/v1/roles/{role_id}/permissions/{permission_id}` | `add_permission_to_role` | Add permission to role |
| **DELETE** | `/api/v1/roles/{role_id}/permissions/{permission_id}` | `remove_permission_from_role` | Remove permission from role |
| **GET** | `/api/v1/staff/fines` | `list_fines` | List fines |
| **POST** | `/api/v1/staff/fines` | `create_fine` | Create fine |
| **POST** | `/api/v1/staff/fines/{fine_id}/waive` | `waive_fine` | Waive fine |
| **POST** | `/api/v1/staff/fines/{fine_id}/pay` | `record_payment` | Record payment |
| **GET** | `/api/v1/staff/patrons/{patron_id}/fines/history` | `get_patron_fine_history` | Get patron fine history |
| **POST** | `/api/v1/staff/fines/{fine_id}/partial-payment` | `make_partial_payment` | Make partial payment |
| **POST** | `/api/v1/staff/patrons/{patron_id}/payment-plan` | `create_payment_plan` | Create payment plan |
| **GET** | `/api/v1/staff/patrons/{patron_id}/payment-plan` | `get_payment_plan` | Get payment plan |
| **PUT** | `/api/v1/staff/patrons/{patron_id}/payment-plan` | `update_payment_plan` | Update payment plan |
| **POST** | `/api/v1/staff/patrons/{patron_id}/payment-plan/payment` | `record_payment_plan_payment` | Record payment plan payment |
| **GET** | `/api/v1/staff/fines/{fine_id}/receipt` | `get_receipt` | Get receipt |
| **GET** | `/api/v1/staff/patrons/{patron_id}/fines/analytics` | `get_patron_fine_analytics` | Get patron fine analytics |
| **GET** | `/api/v1/staff/patrons/{patron_id}/payments` | `get_patron_payments` | Get patron payments |
| **POST** | `/api/v1/staff/payments/{payment_id}/check-bounced` | `mark_check_bounced` | Mark check bounced |
| **POST** | `/api/v1/staff/payments/{payment_id}/check-cleared` | `mark_check_cleared` | Mark check cleared |
| **GET** | `/api/v1/staff/payments/pending-checks` | `list_pending_checks` | List all check payments awaiting clearance. |
| **GET** | `/api/v1/usage-statistics/dashboard` | `get_statistics_dashboard` | Get statistics dashboard |
| **GET** | `/api/v1/usage-statistics/circulation/summary` | `get_circulation_summary` | Get circulation summary |
| **POST** | `/api/v1/usage-statistics/circulation` | `create_circulation_statistics` | Create circulation statistics |
| **GET** | `/api/v1/usage-statistics/circulation/history` | `get_circulation_history` | Get circulation history |
| **GET** | `/api/v1/usage-statistics/collection/summary` | `get_collection_summary` | Get collection summary |
| **POST** | `/api/v1/usage-statistics/collection` | `create_collection_statistics` | Create collection statistics |
| **GET** | `/api/v1/usage-statistics/patron/summary` | `get_patron_summary` | Get patron summary |
| **GET** | `/api/v1/usage-statistics/patron` | `create_patron_statistics` | Create patron statistics |
| **POST** | `/api/v1/usage-statistics/patron` | `create_patron_statistics` | Create patron statistics |
| **GET** | `/api/v1/usage-statistics/program/summary` | `get_program_summary` | Get program summary |
| **GET** | `/api/v1/usage-statistics/program` | `create_program_statistics` | Create program statistics |
| **POST** | `/api/v1/usage-statistics/program` | `create_program_statistics` | Create program statistics |
| **GET** | `/api/v1/usage-statistics/computer/summary` | `get_computer_usage_summary` | Get computer usage summary |
| **POST** | `/api/v1/usage-statistics/computer` | `create_computer_usage_statistics` | Create computer usage statistics |
| **GET** | `/api/v1/usage-statistics/reference/summary` | `get_reference_summary` | Get reference summary |
| **POST** | `/api/v1/usage-statistics/reference/questions` | `log_reference_question` | Log reference question |
| **GET** | `/api/v1/usage-statistics/reference/questions` | `list_reference_questions` | List reference questions |
| **GET** | `/api/v1/usage-statistics/visits/summary` | `get_visit_summary` | Get visit summary |
| **GET** | `/api/v1/usage-statistics/visits/count` | `record_visit_count` | Record visit count |
| **POST** | `/api/v1/usage-statistics/visits/count` | `record_visit_count` | Record visit count |
| **GET** | `/api/v1/usage-statistics/visits/count/{count_date}` | `update_visit_count` | Update visit count |
| **PATCH** | `/api/v1/usage-statistics/visits/count/{count_date}` | `update_visit_count` | Update visit count |
| **GET** | `/api/v1/usage-statistics/visits/counts` | `list_visit_counts` | List visit counts |
| **GET** | `/api/v1/usage-statistics/trends/month-over-month` | `get_month_over_month_trends` | Get month over month trends |
| **GET** | `/api/v1/usage-statistics/trends/year-over-year` | `get_year_over_year_trends` | Get year over year trends |
| **GET** | `/api/v1/usage-statistics/peers` | `list_peer_libraries` | List peer libraries |
| **POST** | `/api/v1/usage-statistics/peers` | `create_peer_library` | Create peer library |
| **PATCH** | `/api/v1/usage-statistics/peers/{peer_id}` | `update_peer_library` | Update peer library |
| **GET** | `/api/v1/usage-statistics/peers/{peer_id}` | `delete_peer_library` | Delete peer library |
| **DELETE** | `/api/v1/usage-statistics/peers/{peer_id}` | `delete_peer_library` | Delete peer library |
| **GET** | `/api/v1/usage-statistics/peers/{peer_id}/data` | `add_peer_comparison_data` | Add peer comparison data |
| **POST** | `/api/v1/usage-statistics/peers/{peer_id}/data` | `add_peer_comparison_data` | Add peer comparison data |
| **GET** | `/api/v1/usage-statistics/peers/comparison/{data_year}` | `get_peer_comparison` | Get peer comparison |
| **POST** | `/api/v1/usage-statistics/export` | `export_statistics` | Export statistics |
| **GET** | `/api/v1/usage-statistics/reports` | `list_reports` | List reports |
| **GET** | `/api/v1/usage-statistics/reports/{report_id}` | `get_report` | Get report |
| **GET** | `/api/v1/usage-statistics/reports/{report_id}/download` | `download_report` | Download report |
| **POST** | `/api/v1/usage-statistics/imls-survey/{fiscal_year}` | `generate_imls_survey` | Generate imls survey |
| **GET** | `/api/v1/usage-statistics/imls-survey/{fiscal_year}/data` | `get_imls_survey_data` | Get imls survey data |
| **GET** | `/api/v1/usage-statistics/settings` | `list_settings` | List settings |
| **POST** | `/api/v1/usage-statistics/settings` | `create_settings` | Create settings |
| **GET** | `/api/v1/usage-statistics/settings/{settings_id}` | `update_settings` | Update settings |
| **PATCH** | `/api/v1/usage-statistics/settings/{settings_id}` | `update_settings` | Update settings |
| **GET** | `/api/v1/usage-statistics/circulation` | `get_circulation` | Get circulation |
| **GET** | `/api/v1/usage-statistics/collection` | `get_collection` | Get collection |
| **GET** | `/api/v1/usage-statistics/computer` | `get_computer` | Get computer |
| **GET** | `/api/v1/usage-statistics/imls-survey/{fiscal_year}` | `get_imls_survey__fiscal_year_` | Get imls survey  fiscal year  |
| **GET** | `/api/v1/users/me` | `get_current_user_profile` | Get current authenticated user profile. |
| **GET** | `/api/v1/users/stats` | `get_user_stats` | Get user statistics for admin dashboard. |
| **GET** | `/api/v1/users/export` | `export_users_csv` | Export users csv |
| **GET** | `/api/v1/users` | `list_users` | List users |
| **POST** | `/api/v1/users` | `create_user` | Create user |
| **GET** | `/api/v1/users/{user_id}` | `get_user` | Get user |
| **PUT** | `/api/v1/users/{user_id}` | `update_user` | Update user |
| **DELETE** | `/api/v1/users/{user_id}` | `deactivate_user` | Deactivate user |
| **GET** | `/api/v1/users/{user_id}/lock` | `lock_user` | Lock user |
| **POST** | `/api/v1/users/{user_id}/lock` | `lock_user` | Lock user |
| **GET** | `/api/v1/users/{user_id}/unlock` | `unlock_user` | Unlock user |
| **POST** | `/api/v1/users/{user_id}/unlock` | `unlock_user` | Unlock user |
| **GET** | `/api/v1/users/{user_id}/reset-password` | `admin_reset_password` | Admin reset password |
| **POST** | `/api/v1/users/{user_id}/reset-password` | `admin_reset_password` | Admin reset password |
| **POST** | `/api/v1/users/bulk-lock` | `bulk_lock_users` | Bulk lock users |
| **POST** | `/api/v1/users/bulk-unlock` | `bulk_unlock_users` | Bulk unlock users |
| **POST** | `/api/v1/users/bulk-activate` | `bulk_activate_users` | Bulk activate users |
| **POST** | `/api/v1/users/bulk-deactivate` | `bulk_deactivate_users` | Bulk deactivate users |
| **POST** | `/api/v1/users/bulk-delete` | `bulk_delete_users` | Bulk delete users |
| **GET** | `/api/v1/users/bulk-activate` | `get_bulk_activate_status` | Get status of /bulk-activate operation. |
| **GET** | `/api/v1/users/bulk-deactivate` | `get_bulk_deactivate_status` | Get status of /bulk-deactivate operation. |
| **GET** | `/api/v1/users/bulk-delete` | `get_bulk_delete_status` | Get status of /bulk-delete operation. |
| **GET** | `/api/v1/users/bulk-lock` | `get_bulk_lock_status` | Get status of /bulk-lock operation. |
| **GET** | `/api/v1/users/bulk-unlock` | `get_bulk_unlock_status` | Get status of /bulk-unlock operation. |

*166 endpoint(s)*

---

## Households

*Family account and household management*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/households/link-request` | `create_link_request` | Create link request |
| **PATCH** | `/api/v1/households/{link_id}/approve-link` | `approve_link` | Approve link |
| **GET** | `/api/v1/households/me` | `get_household_overview` | Get household overview |
| **GET** | `/api/v1/households/pending-requests` | `get_pending_requests` | Get pending requests |
| **DELETE** | `/api/v1/households/{link_id}` | `delete_household_link` | Delete household link |

*5 endpoint(s)*

---

## Events & Core Content

*Events, reports, health checks, system status, and organization features*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/api-status/endpoints` | `get_api_endpoints_status` | Get api endpoints status |
| **GET** | `/api/v1/api-status/dashboard` | `get_status_dashboard_html` | Get status dashboard html |
| **GET** | `/api/v1/api-status/summary` | `get_status_summary` | Get status summary |
| **GET** | `/api/v1/events/tags` | `list_event_tags` | Get all unique tags used across published events. |
| **GET** | `/api/v1/events/categories` | `list_event_categories` | Get all unique categories used across published events. |
| **GET** | `/api/v1/events/audiences` | `list_event_audiences` | Get all unique audiences used across published events. |
| **GET** | `/api/v1/events` | `list_events` | List events |
| **GET** | `/api/v1/events/{event_id}` | `get_event` | Get event |
| **GET** | `/api/v1/events/{event_id}/related` | `get_related_events` | Get related events |
| **POST** | `/api/v1/events` | `create_event` | Create event |
| **PUT** | `/api/v1/events/{event_id}` | `update_event` | Update event |
| **DELETE** | `/api/v1/events/{event_id}` | `delete_event` | Delete event |
| **GET** | `/api/v1/events/{event_id}/register` | `register_for_event` | Register for event |
| **POST** | `/api/v1/events/{event_id}/register` | `register_for_event` | Register for event |
| **GET** | `/api/v1/events/{event_id}/registrations` | `get_event_registrations` | Get event registrations |
| **GET** | `/api/v1/events/{event_id}/register/{registration_id}` | `cancel_registration` | Cancel registration |
| **DELETE** | `/api/v1/events/{event_id}/register/{registration_id}` | `cancel_registration` | Cancel registration |
| **GET** | `/api/v1/events/{event_id}/registrations/{registration_id}/admin` | `staff_cancel_registration` | Staff cancel registration |
| **DELETE** | `/api/v1/events/{event_id}/registrations/{registration_id}/admin` | `staff_cancel_registration` | Staff cancel registration |
| **POST** | `/api/v1/events/{event_id}/reviews` | `submit_event_review` | Submit event review |
| **GET** | `/api/v1/events/{event_id}/reviews` | `get_event_reviews` | Get event reviews |
| **GET** | `/api/v1/events/{event_id}/reviews/summary` | `get_event_review_summary` | Get event review summary |
| **GET** | `/api/v1/events/moderation/queue` | `get_moderation_queue` | Get moderation queue |
| **GET** | `/api/v1/events/reviews/{review_id}/moderate` | `moderate_review` | Moderate review |
| **POST** | `/api/v1/events/reviews/{review_id}/moderate` | `moderate_review` | Moderate review |
| **GET** | `/api/v1/events/reviews/{review_id}/edit` | `edit_review_by_staff` | Edit review by staff |
| **PATCH** | `/api/v1/events/reviews/{review_id}/edit` | `edit_review_by_staff` | Edit review by staff |
| **GET** | `/api/v1/events/reviews/{review_id}` | `delete_review_by_staff` | Delete review by staff |
| **DELETE** | `/api/v1/events/reviews/{review_id}` | `delete_review_by_staff` | Delete review by staff |
| **GET** | `/api/v1/events/reviews/stats` | `get_moderation_stats` | Get moderation stats |
| **GET** | `/api/v1/health` | `health_check` | Health check |
| **GET** | `/api/v1/health/live` | `liveness_check` | Liveness check |
| **GET** | `/api/v1/health/ready` | `readiness_check` | Readiness check |
| **GET** | `/api/v1/health/startup` | `startup_check` | Startup check |
| **GET** | `/api/v1/health/detailed` | `detailed_health_check` | Detailed health check |
| **GET** | `/api/v1/health/dashboard` | `health_dashboard` | Health dashboard |
| **GET** | `/api/v1/health/cache` | `cache_health_check` | Cache warming status endpoint. |
| **POST** | `/api/v1/health/cache/warm` | `trigger_cache_warming` | Manually trigger cache warming. |
| **GET** | `/api/v1/health/cache/warm` | `check_health_cache_warm` | Check status for /health/cache/warm. |
| **GET** | `/api/v1/organization-features` | `get_organization_features` | Get organization features |
| **PUT** | `/api/v1/organization-features` | `update_organization_features` | Update organization features |
| **PATCH** | `/api/v1/organization-features` | `patch_organization_features` | Patch organization features |
| **POST** | `/api/v1/organization-features/presets/{preset_name}` | `apply_feature_preset` | Apply feature preset |
| **GET** | `/api/v1/organization-features/check/{feature_name}` | `check_feature_enabled` | Check feature enabled |
| **POST** | `/api/v1/outreach/partners` | `create_partner` | Create partner |
| **GET** | `/api/v1/outreach/partners` | `list_partners` | List partners |
| **GET** | `/api/v1/outreach/partners/{partner_id}` | `get_partner` | Get partner |
| **PATCH** | `/api/v1/outreach/partners/{partner_id}` | `update_partner` | Update partner |
| **DELETE** | `/api/v1/outreach/partners/{partner_id}` | `delete_partner` | Delete partner |
| **POST** | `/api/v1/outreach/partners/{partner_id}/contacts` | `add_partner_contact` | Add partner contact |
| **GET** | `/api/v1/outreach/partners/{partner_id}/contacts` | `list_partner_contacts` | List partner contacts |
| **POST** | `/api/v1/outreach/deposits` | `collect_deposit` | Collect deposit |
| **GET** | `/api/v1/outreach/deposits` | `list_deposits` | List deposits |
| **POST** | `/api/v1/outreach/deposits/{deposit_id}/refund` | `refund_deposit` | Refund deposit |
| **POST** | `/api/v1/outreach/deposits/{deposit_id}/apply` | `apply_deposit` | Apply deposit |
| **POST** | `/api/v1/outreach/visits` | `schedule_visit` | Schedule visit |
| **GET** | `/api/v1/outreach/visits` | `list_visits` | List visits |
| **GET** | `/api/v1/outreach/visits/{visit_id}` | `get_visit` | Get visit |
| **PATCH** | `/api/v1/outreach/visits/{visit_id}` | `update_visit` | Update visit |
| **GET** | `/api/v1/outreach/visits/{visit_id}/complete` | `complete_visit` | Complete visit |
| **POST** | `/api/v1/outreach/visits/{visit_id}/complete` | `complete_visit` | Complete visit |
| **GET** | `/api/v1/outreach/visits/{visit_id}/cancel` | `cancel_visit` | Cancel visit |
| **POST** | `/api/v1/outreach/visits/{visit_id}/cancel` | `cancel_visit` | Cancel visit |
| **POST** | `/api/v1/outreach/institutional-cards` | `create_institutional_card` | Create institutional card |
| **GET** | `/api/v1/outreach/institutional-cards` | `list_institutional_cards` | List institutional cards |
| **GET** | `/api/v1/outreach/institutional-cards/{card_id}` | `get_institutional_card` | Get institutional card |
| **PATCH** | `/api/v1/outreach/institutional-cards/{card_id}` | `update_institutional_card` | Update institutional card |
| **POST** | `/api/v1/outreach/institutional-cards/{card_id}/checkout` | `institutional_checkout` | Institutional checkout |
| **GET** | `/api/v1/outreach/institutional-cards/{card_id}/checkouts` | `list_institutional_checkouts` | List institutional checkouts |
| **POST** | `/api/v1/outreach/bulk-checkouts` | `create_bulk_checkout` | Create bulk checkout |
| **GET** | `/api/v1/outreach/bulk-checkouts` | `list_bulk_checkouts` | List bulk checkouts |
| **GET** | `/api/v1/outreach/bulk-checkouts/{checkout_id}` | `get_bulk_checkout` | Get bulk checkout |
| **POST** | `/api/v1/outreach/bulk-checkouts/{checkout_id}/items` | `add_items_to_bulk_checkout` | Add items to bulk checkout |
| **POST** | `/api/v1/outreach/bulk-checkouts/{checkout_id}/return` | `return_bulk_checkout_item` | Return bulk checkout item |
| **POST** | `/api/v1/outreach/bulk-checkouts/{checkout_id}/return-all` | `return_all_bulk_checkout_items` | Return all bulk checkout items |
| **GET** | `/api/v1/outreach/dashboard` | `get_outreach_dashboard` | Get outreach program dashboard with summary statistics. |
| **GET** | `/api/v1/outreach/statistics` | `get_outreach_statistics` | Get detailed outreach statistics including visits, cards issued, and checkouts. |
| **POST** | `/api/v1/outreach/reports` | `create_outreach_report` | Create outreach report |
| **GET** | `/api/v1/outreach/reports/generate` | `generate_outreach_report` | Generate outreach report |
| **POST** | `/api/v1/outreach/reports/generate` | `generate_outreach_report` | Generate outreach report |
| **GET** | `/api/v1/outreach/statistics/monthly` | `get_monthly_statistics` | Get monthly statistics |
| **POST** | `/api/v1/panic-alerts` | `trigger_panic_alert` | Trigger panic alert |
| **GET** | `/api/v1/panic-alerts/{alert_id}` | `get_panic_alert` | Get panic alert |
| **GET** | `/api/v1/panic-alerts` | `list_active_panic_alerts` | List active panic alerts |
| **GET** | `/api/v1/panic-alerts/user/recent` | `get_user_recent_alerts` | Get user recent alerts |
| **PATCH** | `/api/v1/panic-alerts/{alert_id}/acknowledge` | `acknowledge_panic_alert` | Acknowledge panic alert |
| **PATCH** | `/api/v1/panic-alerts/{alert_id}/resolve` | `resolve_panic_alert` | Resolve panic alert |
| **GET** | `/api/v1/panic-alerts/preferences/me` | `get_my_notification_preferences` | Get my notification preferences |
| **POST** | `/api/v1/panic-alerts/preferences/me` | `set_my_notification_preferences` | Set my notification preferences |
| **GET** | `/api/v1/panic-alerts/{alert_id}/timeline` | `get_panic_alert_timeline` | Get panic alert timeline |
| **GET** | `/api/v1/panic-alerts/stats/overview` | `get_panic_alert_statistics` | Get panic alert statistics |
| **POST** | `/api/v1/panic-alerts/bulk/acknowledge` | `bulk_acknowledge_panic_alerts` | Bulk acknowledge panic alerts |
| **GET** | `/api/v1/reports/export/{report_type}` | `export_report` | Export report |
| **GET** | `/api/v1/reports/export` | `list_available_exports` | List available exports |
| **GET** | `/api/v1/reports/circulation/daily` | `get_daily_stats` | Get daily stats |
| **GET** | `/api/v1/reports/circulation/overdue` | `get_overdue_items` | Get overdue items |
| **GET** | `/api/v1/reports/circulation/popular` | `get_popular_items` | Get popular items |
| **GET** | `/api/v1/reports/circulation/holds` | `get_hold_stats` | Get hold stats |
| **GET** | `/api/v1/reports/circulation/fines` | `get_fine_stats` | Get fine stats |
| **GET** | `/api/v1/reports/circulation/trends` | `get_circulation_trends` | Get circulation trends |
| **GET** | `/api/v1/reports/inventory/summary` | `get_inventory_summary` | Get inventory summary |
| **GET** | `/api/v1/reports/analytics/popular-items` | `get_popular_items` | Get popular items |
| **GET** | `/api/v1/reports/analytics/circulation-trends` | `get_circulation_trends` | Get circulation trends |
| **GET** | `/api/v1/reports/analytics/top-readers` | `get_top_readers` | Get top readers |
| **GET** | `/api/v1/reports/analytics/drifting-items` | `get_drifting_items` | Get drifting items |
| **GET** | `/api/v1/analytics/circulation/trends` | `get_circulation_trends` | Get circulation trends |
| **GET** | `/api/v1/analytics/popular-items` | `get_popular_items` | Get popular items |
| **GET** | `/api/v1/analytics/fines/summary` | `get_fines_summary` | Get fines summary |
| **GET** | `/api/v1/analytics/fines/aging` | `get_fine_aging` | Get outstanding fines grouped by age bracket. |
| **GET** | `/api/v1/analytics/fines/payment-methods` | `get_payment_methods` | Get payment methods |
| **GET** | `/api/v1/analytics/fines/waived` | `get_waived_fines` | Get waived fines |
| **GET** | `/api/v1/analytics/patrons/stats` | `get_patron_stats` | Get patron stats |
| **GET** | `/api/v1/analytics/collection/usage` | `get_collection_usage` | Get collection usage |
| **GET** | `/api/v1/system-status` | `get_current_status` | Get current status |
| **GET** | `/api/v1/system-status/status-page` | `get_status_page` | Get status page |
| **GET** | `/api/v1/system-status/recent-recoveries` | `get_recent_recoveries` | Get recent recoveries |
| **POST** | `/api/v1/system-status/issues` | `report_issue` | Report issue |
| **PUT** | `/api/v1/system-status/issues/{issue_id}` | `update_issue` | Update issue |
| **POST** | `/api/v1/system-status/issues/{issue_id}/resolve` | `resolve_issue` | Resolve issue |
| **GET** | `/api/v1/system-status/staff-notifications` | `get_staff_notifications` | Get staff notifications |
| **POST** | `/api/v1/system-status/staff-notifications/{notification_id}/acknowledge` | `acknowledge_notification` | Acknowledge notification |
| **GET** | `/api/v1/system-status/health-metrics` | `get_health_metrics` | Get health metrics |
| **GET** | `/api/v1/system-status/health-summary` | `get_health_summary` | Get health summary |
| **GET** | `/api/v1/system-status/paper-backups` | `get_paper_backups` | Get paper backups |
| **POST** | `/api/v1/system-status/paper-backups` | `create_paper_backup` | Create paper backup |
| **GET** | `/api/v1/system-status/paper-backups/{procedure_id}/print` | `get_printable_form` | Get printable form |
| **POST** | `/api/v1/system-status/offline-mode/start` | `start_offline_mode` | Start offline mode |
| **POST** | `/api/v1/system-status/offline-mode/{session_id}/end` | `end_offline_mode` | End offline mode |
| **GET** | `/api/v1/system-status/offline-mode/active` | `get_active_offline_session` | Check if offline mode is currently active (public). |
| **POST** | `/api/v1/system-status/auto-save` | `auto_save` | Auto save |
| **GET** | `/api/v1/system-status/auto-save/recover` | `recover_auto_saves` | Recover auto saves |
| **POST** | `/api/v1/system-status/auto-save/{entry_id}/mark-recovered` | `mark_auto_save_recovered` | Mark auto save recovered |
| **GET** | `/api/v1/system-status/degradation-info` | `get_degradation_info` | Get degradation info |

*133 endpoint(s)*

---

## Learning Platform

*Learning modules, paths, lessons, certificates, gamification, quizzes, and feedback*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/learning/courses` | `list_courses` | List published courses. Public endpoint - anonymous users see patron-level courses. |
| **GET** | `/api/v1/learning/courses/{course_id}` | `get_course` | Get course |
| **GET** | `/api/v1/learning/courses/{course_id}/prerequisites` | `get_course_prerequisites` | Get course prerequisites |
| **POST** | `/api/v1/learning/courses` | `create_course` | Create course |
| **PUT** | `/api/v1/learning/courses/{course_id}` | `update_course` | Update course |
| **DELETE** | `/api/v1/learning/courses/{course_id}` | `delete_course` | Delete course |
| **GET** | `/api/v1/learning/admin/courses` | `list_all_courses_admin` | List all courses including unpublished (staff/admin only). |
| **POST** | `/api/v1/learning/courses/{course_id}/modules` | `create_module` | Create module |
| **PUT** | `/api/v1/learning/modules/{module_id}` | `update_module` | Update module |
| **GET** | `/api/v1/learning/modules/{module_id}` | `delete_module` | Delete module |
| **DELETE** | `/api/v1/learning/modules/{module_id}` | `delete_module` | Delete module |
| **GET** | `/api/v1/learning/modules/{module_id}/lessons` | `create_lesson` | Create lesson |
| **POST** | `/api/v1/learning/modules/{module_id}/lessons` | `create_lesson` | Create lesson |
| **PUT** | `/api/v1/learning/lessons/{lesson_id}` | `update_lesson` | Update lesson |
| **DELETE** | `/api/v1/learning/lessons/{lesson_id}` | `delete_lesson` | Delete lesson |
| **POST** | `/api/v1/learning/courses/{course_id}/enroll` | `enroll_in_course` | Enroll in course |
| **GET** | `/api/v1/learning/my-courses` | `list_my_courses` | List courses the current user is enrolled in with progress. |
| **GET** | `/api/v1/learning/progress/{course_id}` | `get_course_progress` | Get course progress |
| **GET** | `/api/v1/learning/external-resources` | `list_external_resources` | List external resources |
| **GET** | `/api/v1/learning/external-resources/{resource_id}` | `get_external_resource` | Get external resource |
| **POST** | `/api/v1/learning/external-resources` | `create_external_resource` | Create external resource |
| **PATCH** | `/api/v1/learning/external-resources/{resource_id}` | `update_external_resource` | Update external resource |
| **DELETE** | `/api/v1/learning/external-resources/{resource_id}` | `delete_external_resource` | Delete external resource |
| **POST** | `/api/v1/learning/external-resources/{resource_id}/click` | `track_external_resource_click` | Track external resource click |
| **POST** | `/api/v1/learning/external-resources/{resource_id}/complete` | `mark_external_resource_complete` | Mark external resource complete |
| **POST** | `/api/v1/learning/external-resources/{resource_id}/rate` | `rate_external_resource` | Rate external resource |
| **GET** | `/api/v1/learning/external-resources/user/enrollments` | `get_user_external_resource_enrollments` | Get all external resource enrollments for the current user. |
| **GET** | `/api/v1/learning/courses/{course_id}/enroll` | `get_courses__course_id__enroll` | Get courses  course id  enroll |
| **GET** | `/api/v1/learning/courses/{course_id}/modules` | `get_courses__course_id__modules` | Get courses  course id  modules |
| **GET** | `/api/v1/learning/external-resources/{resource_id}/click` | `get_external_resources__resource_id__click` | Get external resources  resource id  click |
| **GET** | `/api/v1/learning/external-resources/{resource_id}/complete` | `get_external_resources__resource_id__complete` | Get external resources  resource id  complete |
| **GET** | `/api/v1/learning/external-resources/{resource_id}/rate` | `get_external_resources__resource_id__rate` | Get external resources  resource id  rate |
| **POST** | `/api/v1/learning/courses/{course_id}/certificate` | `generate_certificate` | Generate certificate |
| **GET** | `/api/v1/learning/certificates` | `list_certificates` | List user's certificates. |
| **GET** | `/api/v1/learning/certificates/{cert_number}/verify` | `verify_certificate` | Verify a certificate (public endpoint). |
| **GET** | `/api/v1/learning/certificates/{course_id}/download` | `download_certificate_pdf` | Download certificate pdf |
| **GET** | `/api/v1/learning/courses/{course_id}/certificate` | `get_courses__course_id__certificate` | Get courses  course id  certificate |
| **POST** | `/api/v1/learning/feedback` | `submit_feedback` | Submit feedback |
| **GET** | `/api/v1/learning/admin/feedback` | `list_feedback` | List feedback |
| **PATCH** | `/api/v1/learning/admin/feedback/{feedback_id}` | `update_feedback` | Update feedback |
| **DELETE** | `/api/v1/learning/admin/feedback/{feedback_id}` | `delete_feedback` | Delete feedback |
| **GET** | `/api/v1/learning/gamification/stats` | `get_my_stats` | Get current user's XP, level, streaks, and completion stats. |
| **GET** | `/api/v1/learning/gamification/my-achievements` | `get_my_achievements` | Get current user's earned achievements. |
| **GET** | `/api/v1/learning/gamification/achievements` | `get_all_achievements` | Get all available achievements (non-secret ones). |
| **GET** | `/api/v1/learning/gamification/weekly-activity` | `get_weekly_activity` | Get weekly activity |
| **GET** | `/api/v1/learning/gamification/analytics` | `get_comprehensive_analytics` | Get comprehensive analytics |
| **GET** | `/api/v1/learning/lessons/{lesson_id}` | `get_lesson` | Get lesson |
| **POST** | `/api/v1/learning/lessons/{lesson_id}/complete` | `complete_lesson` | Complete lesson |
| **GET** | `/api/v1/learning/preferences` | `get_preferences` | Get current user's accessibility preferences. |
| **PUT** | `/api/v1/learning/preferences` | `update_preferences` | Update preferences |
| **GET** | `/api/v1/learning/lessons/{lesson_id}/complete` | `get_lesson_completion_status` | Get lesson completion status |
| **GET** | `/api/v1/learning-paths` | `list_learning_paths` | List learning paths |
| **GET** | `/api/v1/learning-paths/{path_id}` | `get_learning_path_detail` | Get learning path detail |
| **GET** | `/api/v1/learning-paths/{path_id}/enroll` | `enroll_in_path` | Enroll in path |
| **POST** | `/api/v1/learning-paths/{path_id}/enroll` | `enroll_in_path` | Enroll in path |
| **GET** | `/api/v1/learning-paths/enrollments/my` | `get_my_enrollments` | Get my enrollments |
| **GET** | `/api/v1/learning-paths/{path_id}/progress` | `update_course_progress` | Update course progress |
| **POST** | `/api/v1/learning-paths/{path_id}/progress` | `update_course_progress` | Update course progress |
| **POST** | `/api/v1/learning-paths` | `create_learning_path` | Create learning path |
| **PUT** | `/api/v1/learning-paths/{path_id}` | `update_learning_path` | Update learning path |
| **DELETE** | `/api/v1/learning-paths/{path_id}` | `delete_learning_path` | Delete learning path |
| **POST** | `/api/v1/learning-paths/{path_id}/courses` | `add_course_to_path` | Add course to path |
| **PUT** | `/api/v1/learning-paths/courses/{path_course_id}` | `update_path_course` | Update path course |
| **DELETE** | `/api/v1/learning-paths/courses/{path_course_id}` | `remove_course_from_path` | Remove course from path |
| **GET** | `/api/v1/learning-paths/courses/{path_course_id}` | `get_courses__path_course_id_` | Get courses  path course id  |
| **GET** | `/api/v1/learning-platform/milestones` | `get_available_milestones` | Get available milestones |
| **GET** | `/api/v1/learning-platform/milestones/{milestone_id}` | `get_milestone_detail` | Get milestone detail |
| **POST** | `/api/v1/learning-platform/objectives` | `create_learning_objective` | Create learning objective |
| **GET** | `/api/v1/learning-platform/objectives` | `get_learning_objectives` | Get learning objectives |
| **PATCH** | `/api/v1/learning-platform/objectives/{objective_id}` | `update_learning_objective` | Update learning objective |
| **GET** | `/api/v1/learning-platform/streak` | `get_learning_streak` | Get user's learning streak |
| **POST** | `/api/v1/learning-platform/streak/freeze` | `use_streak_freeze` | Use a streak freeze to protect against losing streak |
| **POST** | `/api/v1/learning-platform/sessions/start` | `start_study_session` | Start study session |
| **POST** | `/api/v1/learning-platform/sessions/{session_id}/end` | `end_study_session` | End study session |
| **GET** | `/api/v1/learning-platform/sessions/history` | `get_study_sessions` | Get study sessions |
| **POST** | `/api/v1/learning-platform/checkpoints/{checkpoint_id}/submit` | `submit_checkpoint` | Submit checkpoint |
| **POST** | `/api/v1/learning-platform/assessments` | `create_assessment` | Create assessment |
| **GET** | `/api/v1/learning-platform/assessments` | `get_available_assessments` | Get available assessments |
| **POST** | `/api/v1/learning-platform/assessments/{assessment_id}/start` | `start_assessment_attempt` | Start assessment attempt |
| **POST** | `/api/v1/learning-platform/assessments/attempts/{attempt_id}/submit` | `submit_assessment_attempt` | Submit assessment attempt |
| **GET** | `/api/v1/learning-platform/badges` | `get_available_badges` | Get all available badges with earned status |
| **GET** | `/api/v1/learning-platform/badges/earned` | `get_earned_badges` | Get earned badges |
| **POST** | `/api/v1/learning-platform/badges/{badge_id}/showcase` | `toggle_badge_showcase` | Toggle badge showcase |
| **GET** | `/api/v1/learning-platform/recommendations/courses` | `get_course_recommendations` | Get course recommendations |
| **GET** | `/api/v1/learning-platform/recommendations/paths` | `get_path_recommendations` | Get path recommendations |
| **POST** | `/api/v1/learning-platform/recommendations/{recommendation_id}/dismiss` | `dismiss_recommendation` | Dismiss recommendation |
| **POST** | `/api/v1/learning-platform/interests` | `add_user_interest` | Add user interest |
| **GET** | `/api/v1/learning-platform/interests` | `get_user_interests` | Get user interests |
| **GET** | `/api/v1/learning-platform/analytics/summary` | `get_platform_analytics` | Get platform analytics |
| **GET** | `/api/v1/learning-platform/analytics/courses/{course_id}` | `get_course_analytics` | Get course analytics |
| **GET** | `/api/v1/learning-platform/reports/my-learning` | `get_my_learning_reports` | Get my learning reports |
| **GET** | `/api/v1/learning-platform/reports/latest` | `get_latest_report` | Get user's latest learning report |
| **POST** | `/api/v1/learning-platform/events/track` | `track_engagement_event` | Track engagement event |
| **GET** | `/api/v1/learning-platform/dashboard` | `get_learning_dashboard` | Get comprehensive learning dashboard data |
| **POST** | `/api/v1/learning/lessons/{lesson_id}/quiz/submit` | `submit_quiz` | Submit quiz |
| **POST** | `/api/v1/learning/lessons/{lesson_id}/quiz/start` | `start_quiz_attempt` | Start quiz attempt |
| **GET** | `/api/v1/learning/lessons/{lesson_id}/quiz/start` | `get_lessons__lesson_id__quiz_start_status` | Get lessons  lesson id  quiz start status |
| **GET** | `/api/v1/learning/lessons/{lesson_id}/quiz/submit` | `get_lessons__lesson_id__quiz_submit` | Get lessons  lesson id  quiz submit |
| **GET** | `/api/v1/reading-lists/public` | `browse_public_reading_lists` | Browse public reading lists |
| **GET** | `/api/v1/reading-lists/public/search/creators` | `search_creators` | Search creators |
| **GET** | `/api/v1/reading-lists/public/{list_id}/preview` | `get_public_list_preview` | Get public list preview |
| **GET** | `/api/v1/reading-lists/public/stats/trending` | `get_trending_lists` | Get trending lists |
| **GET** | `/api/v1/reading-programs` | `list_reading_programs_root` | List reading programs root |
| **POST** | `/api/v1/reading-programs/programs` | `create_reading_program` | Create reading program |
| **POST** | `/api/v1/reading-programs/programs/{program_id}/launch-summer` | `launch_summer_reading_automation` | Launch summer reading automation |
| **GET** | `/api/v1/reading-programs/programs` | `list_reading_programs` | List reading programs |
| **GET** | `/api/v1/reading-programs/programs/{program_id}` | `get_reading_program` | Get reading program |
| **PUT** | `/api/v1/reading-programs/programs/{program_id}` | `update_reading_program` | Update reading program |
| **DELETE** | `/api/v1/reading-programs/programs/{program_id}` | `delete_reading_program` | Delete reading program |
| **GET** | `/api/v1/reading-programs/registrations` | `list_registrations` | List registrations |
| **POST** | `/api/v1/reading-programs/registrations` | `register_for_program` | Register for program |
| **GET** | `/api/v1/reading-programs/registrations/my` | `get_my_registrations` | Get current user's program registrations. |
| **POST** | `/api/v1/reading-programs/log-entries` | `create_log_entry` | Create log entry |
| **GET** | `/api/v1/reading-programs/log-entries/my` | `get_my_log_entries` | Get my log entries |
| **GET** | `/api/v1/reading-programs/progress/{registration_id}` | `get_program_progress` | Get program progress |
| **GET** | `/api/v1/reading-programs/programs/{program_id}/leaderboard` | `get_program_leaderboard` | Get program leaderboard |
| **GET** | `/api/v1/reading-programs/registrations/{registration_id}/streak` | `get_registration_streak` | Get registration streak |
| **GET** | `/api/v1/reading-programs/registrations/{registration_id}/badges` | `get_badge_progress` | Get badge progress |
| **POST** | `/api/v1/reading-programs/log-entries-with-achievements` | `create_log_entry_with_achievements` | Create log entry with achievements |
| **POST** | `/api/v1/reading-programs/join` | `join_reading_program` | Join reading program |
| **GET** | `/api/v1/reading-programs/my-programs` | `get_my_programs` | Get my programs |
| **GET** | `/api/v1/reading-programs/progress` | `get_reading_progress` | Get reading progress |
| **POST** | `/api/v1/reading-programs/log-reading` | `log_reading` | Log reading |
| **GET** | `/api/v1/reading-programs/join` | `get_join` | Get a join dashboard of active programs and user registration state. |
| **GET** | `/api/v1/reading-programs/log-entries` | `get_log_entries` | Get the current user's recent reading log entries across registrations. |
| **GET** | `/api/v1/reading-programs/log-entries-with-achievements` | `get_log_entries_with_achievements` | Get recent log entries with achievement summary for the current user. |
| **GET** | `/api/v1/reading-programs/log-reading` | `get_log_reading` | Get metadata for logging reading activity. |

*127 endpoint(s)*

---

## Staff Operations

*Staff management, catalog operations, dashboard, lost/damaged, makerspace, and tech booking*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/staff/makerspace/resources` | `list_all_resources` | List all resources |
| **POST** | `/api/v1/staff/makerspace/resources` | `create_resource` | Create resource |
| **PUT** | `/api/v1/staff/makerspace/resources/{resource_id}` | `update_resource` | Update resource |
| **GET** | `/api/v1/staff/makerspace/resources/{resource_id}/status` | `update_resource_status` | Update resource status |
| **PATCH** | `/api/v1/staff/makerspace/resources/{resource_id}/status` | `update_resource_status` | Update resource status |
| **POST** | `/api/v1/staff/makerspace/certification-types` | `create_certification_type` | Create certification type |
| **PUT** | `/api/v1/staff/makerspace/certification-types/{type_id}` | `update_certification_type` | Update certification type |
| **GET** | `/api/v1/staff/makerspace/certifications` | `list_certifications` | List certifications |
| **POST** | `/api/v1/staff/makerspace/certifications/{user_id}/certify` | `certify_user` | Certify user |
| **POST** | `/api/v1/staff/makerspace/certifications/{certification_id}/suspend` | `suspend_certification` | Suspend certification |
| **POST** | `/api/v1/staff/makerspace/certifications/{certification_id}/reinstate` | `reinstate_certification` | Reinstate certification |
| **GET** | `/api/v1/staff/makerspace/certifications/expiring` | `get_expiring_certifications` | Get expiring certifications |
| **GET** | `/api/v1/staff/makerspace/reservations` | `list_reservations` | List reservations |
| **GET** | `/api/v1/staff/makerspace/reservations/{reservation_id}/approve` | `approve_reservation` | Approve reservation |
| **POST** | `/api/v1/staff/makerspace/reservations/{reservation_id}/approve` | `approve_reservation` | Approve reservation |
| **GET** | `/api/v1/staff/makerspace/reservations/{reservation_id}/check-in` | `check_in_reservation` | Check in reservation |
| **POST** | `/api/v1/staff/makerspace/reservations/{reservation_id}/check-in` | `check_in_reservation` | Check in reservation |
| **GET** | `/api/v1/staff/makerspace/reservations/{reservation_id}/check-out` | `check_out_reservation` | Check out reservation |
| **POST** | `/api/v1/staff/makerspace/reservations/{reservation_id}/check-out` | `check_out_reservation` | Check out reservation |
| **GET** | `/api/v1/staff/makerspace/reservations/{reservation_id}/no-show` | `mark_no_show` | Mark no show |
| **POST** | `/api/v1/staff/makerspace/reservations/{reservation_id}/no-show` | `mark_no_show` | Mark no show |
| **GET** | `/api/v1/staff/makerspace/jobs` | `list_jobs` | List jobs |
| **GET** | `/api/v1/staff/makerspace/jobs/queue` | `get_job_queue` | Get job queue |
| **POST** | `/api/v1/staff/makerspace/jobs/{job_id}/review` | `review_job` | Review job |
| **POST** | `/api/v1/staff/makerspace/jobs/{job_id}/start` | `start_job` | Start job |
| **POST** | `/api/v1/staff/makerspace/jobs/{job_id}/complete` | `complete_job` | Complete job |
| **POST** | `/api/v1/staff/makerspace/jobs/{job_id}/ready-pickup` | `mark_ready_pickup` | Mark ready pickup |
| **POST** | `/api/v1/staff/makerspace/jobs/{job_id}/pickup` | `mark_picked_up` | Mark picked up |
| **POST** | `/api/v1/staff/makerspace/jobs/{job_id}/fail` | `fail_job` | Fail job |
| **POST** | `/api/v1/staff/makerspace/jobs/reorder` | `reorder_queue` | Reorder queue |
| **GET** | `/api/v1/staff/makerspace/consumables` | `list_consumables` | List consumables |
| **GET** | `/api/v1/staff/makerspace/consumables/low-stock` | `get_low_stock` | Get low stock |
| **POST** | `/api/v1/staff/makerspace/consumables` | `create_consumable` | Create consumable |
| **PUT** | `/api/v1/staff/makerspace/consumables/{consumable_id}` | `update_consumable` | Update consumable |
| **POST** | `/api/v1/staff/makerspace/consumables/{consumable_id}/adjust-stock` | `adjust_consumable_stock` | Adjust consumable stock |
| **GET** | `/api/v1/staff/makerspace/incidents` | `list_incidents` | List incidents |
| **POST** | `/api/v1/staff/makerspace/incidents` | `create_incident` | Create incident |
| **PUT** | `/api/v1/staff/makerspace/incidents/{incident_id}` | `update_incident` | Update incident |
| **POST** | `/api/v1/staff/makerspace/incidents/{incident_id}/resolve` | `resolve_incident` | Resolve incident |
| **GET** | `/api/v1/staff/makerspace/maintenance` | `list_maintenance` | List maintenance |
| **GET** | `/api/v1/staff/makerspace/maintenance/overdue` | `get_overdue_maintenance` | Get overdue maintenance |
| **GET** | `/api/v1/staff/makerspace/maintenance/upcoming` | `get_upcoming_maintenance` | Get upcoming maintenance |
| **POST** | `/api/v1/staff/makerspace/maintenance` | `schedule_maintenance` | Schedule maintenance |
| **POST** | `/api/v1/staff/makerspace/maintenance/{maintenance_id}/start` | `start_maintenance` | Start maintenance |
| **POST** | `/api/v1/staff/makerspace/maintenance/{maintenance_id}/complete` | `complete_maintenance` | Complete maintenance |
| **GET** | `/api/v1/staff/makerspace/payments` | `create_payment` | Create payment |
| **POST** | `/api/v1/staff/makerspace/payments` | `create_payment` | Create payment |
| **GET** | `/api/v1/staff/makerspace/payments/{payment_id}/refund` | `refund_payment` | Refund payment |
| **POST** | `/api/v1/staff/makerspace/payments/{payment_id}/refund` | `refund_payment` | Refund payment |
| **GET** | `/api/v1/staff/makerspace/reports/utilization` | `get_utilization_report` | Get utilization report |
| **GET** | `/api/v1/staff/makerspace/reports/revenue` | `get_revenue_report` | Get revenue report |
| **GET** | `/api/v1/staff/makerspace/reports/popular-equipment` | `get_popular_equipment_report` | Get popular equipment report |
| **GET** | `/api/v1/staff/makerspace/reports/incidents` | `get_incident_report` | Get incident report |
| **POST** | `/api/v1/staff/positivity` | `create_positivity_entry` | Create positivity entry |
| **GET** | `/api/v1/staff/positivity` | `list_positivity_entries` | List positivity entries |
| **GET** | `/api/v1/staff/positivity/digest` | `get_positivity_digest` | Get positivity digest |
| **PATCH** | `/api/v1/staff/positivity/{entry_id}/flag` | `toggle_advocacy_flag` | Toggle advocacy flag |
| **GET** | `/api/v1/staff/positivity/advocacy` | `get_advocacy_entries` | Get advocacy entries |
| **GET** | `/api/v1/staff/positivity/moderation` | `get_moderation_queue` | Get moderation queue |
| **PATCH** | `/api/v1/staff/positivity/{entry_id}/moderate` | `moderate_entry` | Moderate entry |
| **GET** | `/api/v1/staff/positivity/{entry_id}` | `get_positivity_entry` | Get positivity entry |
| **DELETE** | `/api/v1/staff/positivity/{entry_id}` | `delete_positivity_entry` | Delete positivity entry |
| **POST** | `/api/v1/staff/tech-booking/staff` | `register_staff_expertise` | Register staff expertise |
| **GET** | `/api/v1/staff/tech-booking/staff/me` | `get_my_expertise` | Get my expertise |
| **PATCH** | `/api/v1/staff/tech-booking/staff/{staff_id}` | `update_staff_expertise` | Update staff expertise |
| **GET** | `/api/v1/staff/tech-booking/bookings` | `list_all_bookings` | List all bookings |
| **GET** | `/api/v1/staff/tech-booking/my-bookings` | `list_my_assigned_bookings` | List my assigned bookings |
| **PATCH** | `/api/v1/staff/tech-booking/bookings/{booking_id}` | `assign_staff_to_booking` | Assign staff to booking |
| **POST** | `/api/v1/staff/tech-booking/bookings/{booking_id}/resources` | `add_resource_handout` | Add resource handout |
| **POST** | `/api/v1/staff/tech-booking/bookings/{booking_id}/send-resources` | `send_resources_to_patron` | Send resources to patron |
| **POST** | `/api/v1/staff/tech-booking/volunteer-tutors` | `register_volunteer_tutor` | Register volunteer tutor |
| **GET** | `/api/v1/staff/tech-booking/volunteer-tutors` | `list_volunteer_tutors` | List volunteer tutors |
| **PATCH** | `/api/v1/staff/tech-booking/volunteer-tutors/{tutor_id}` | `update_volunteer_tutor` | Update volunteer tutor |
| **POST** | `/api/v1/staff/tech-booking/volunteer-tutors/{tutor_id}/approve` | `approve_volunteer_tutor` | Approve volunteer tutor |
| **POST** | `/api/v1/staff/tech-booking/bookings/{booking_id}/complete` | `complete_session` | Complete session |
| **POST** | `/api/v1/staff/tech-booking/bookings/{booking_id}/follow-up` | `create_follow_up` | Create follow up |
| **GET** | `/api/v1/staff/tech-booking/patron/{patron_id}/impact` | `get_patron_impact` | Get patron impact |
| **GET** | `/api/v1/staff/tech-booking/patron/{patron_id}/history` | `get_patron_history` | Get patron history |
| **POST** | `/api/v1/staff/tech-booking/admin/mark-no-shows` | `trigger_no_show_detection` | Trigger no show detection |
| **POST** | `/api/v1/staff/tech-booking/admin/send-reminders` | `trigger_reminders` | Trigger reminders |
| **GET** | `/api/v1/staff/tech-booking/stats/staff-workload` | `get_staff_workload` | Get staff workload |
| **GET** | `/api/v1/staff/dashboard/metrics` | `get_complete_metrics` | Get complete dashboard metrics in nested format for the frontend. |
| **GET** | `/api/v1/staff/dashboard/circulation` | `get_circulation_snapshot` | Get current circulation snapshot. |
| **GET** | `/api/v1/staff/dashboard/overdue` | `get_overdue_items` | Get overdue items |
| **GET** | `/api/v1/staff/dashboard/popular-items` | `get_popular_items` | Get popular items |
| **GET** | `/api/v1/staff/dashboard/theme-velocity` | `get_theme_velocity` | Get theme velocity |
| **GET** | `/api/v1/staff/dashboard/holds-queue` | `get_holds_queue_status` | Get hold queue analytics. |
| **GET** | `/api/v1/staff/dashboard/alerts` | `get_system_alerts` | Get system operational alerts. |
| **GET** | `/api/v1/staff/dashboard/collection-health` | `get_collection_health` | Get collection health score and breakdown. |
| **POST** | `/api/v1/staff/dashboard/quick-actions` | `execute_quick_action` | Execute quick action |
| **GET** | `/api/v1/staff/dashboard/stats` | `get_dashboard_stats` | Get aggregate operational statistics for the staff dashboard. |
| **GET** | `/api/v1/staff/dashboard/stats/enhanced` | `get_enhanced_dashboard_stats` | Get enhanced dashboard stats combining core stats with comparison and trending data. |
| **GET** | `/api/v1/staff/dashboard/activity` | `get_dashboard_activity` | Get dashboard activity |
| **GET** | `/api/v1/staff/dashboard/outreach` | `get_outreach_stats` | Get outreach program statistics for the staff dashboard. |
| **GET** | `/api/v1/staff/dashboard/comparison` | `get_comparison_stats` | Get today's stats compared to last week and last year. |
| **GET** | `/api/v1/staff/dashboard/trending` | `get_trending_items` | Get trending items |
| **GET** | `/api/v1/staff/dashboard/busiest-hour` | `get_busiest_hour` | Get prediction for busiest hour of the day based on patterns. |
| **GET** | `/api/v1/staff/dashboard/active-patrons` | `get_active_patrons` | Get active patrons currently using the library. |
| **GET** | `/api/v1/staff/patrons/statistics` | `get_patron_statistics` | Get patron statistics |
| **GET** | `/api/v1/staff/patrons` | `list_patrons` | List patrons |
| **GET** | `/api/v1/staff/patrons/{patron_id}` | `get_patron_detail` | Get patron detail |
| **PUT** | `/api/v1/staff/patrons/{patron_id}` | `update_patron` | Update patron |
| **GET** | `/api/v1/staff/patrons/{patron_id}/block` | `block_unblock_patron` | Block unblock patron |
| **POST** | `/api/v1/staff/patrons/{patron_id}/block` | `block_unblock_patron` | Block unblock patron |
| **GET** | `/api/v1/staff/patrons/{patron_id}/status` | `update_patron_status` | Update patron status |
| **POST** | `/api/v1/staff/patrons/{patron_id}/status` | `update_patron_status` | Update patron status |
| **GET** | `/api/v1/staff` | `list_staff` | List staff |
| **GET** | `/api/v1/staff/{staff_id}` | `get_staff_member` | Get staff member |
| **GET** | `/api/v1/staff/patrons/bulk-block` | `bulk_block_patrons` | Bulk block patrons |
| **POST** | `/api/v1/staff/patrons/bulk-block` | `bulk_block_patrons` | Bulk block patrons |
| **GET** | `/api/v1/staff/patrons/bulk-waive-fines` | `bulk_waive_fines` | Bulk waive fines |
| **POST** | `/api/v1/staff/patrons/bulk-waive-fines` | `bulk_waive_fines` | Bulk waive fines |
| **GET** | `/api/v1/staff/patrons/bulk-notify` | `bulk_send_notification` | Bulk send notification |
| **POST** | `/api/v1/staff/patrons/bulk-notify` | `bulk_send_notification` | Bulk send notification |
| **GET** | `/api/v1/staff/patrons/export` | `export_patrons` | Export patrons |
| **GET** | `/api/v1/staff/patrons/{patron_id}/activity` | `get_patron_activity` | Get patron activity |
| **GET** | `/api/v1/staff/patrons/{patron_id}/photo` | `upload_patron_photo` | Upload patron photo |
| **POST** | `/api/v1/staff/patrons/{patron_id}/photo` | `upload_patron_photo` | Upload patron photo |
| **DELETE** | `/api/v1/staff/patrons/{patron_id}/photo` | `delete_patron_photo` | Delete patron photo |
| **GET** | `/api/v1/staff/patrons/{patron_id}/quick-checkout` | `quick_checkout_for_patron` | Quick checkout for patron |
| **POST** | `/api/v1/staff/patrons/{patron_id}/quick-checkout` | `quick_checkout_for_patron` | Quick checkout for patron |
| **GET** | `/api/v1/staff/patrons/{patron_id}/renew-all` | `renew_all_eligible_for_patron` | Renew all eligible for patron |
| **POST** | `/api/v1/staff/patrons/{patron_id}/renew-all` | `renew_all_eligible_for_patron` | Renew all eligible for patron |
| **GET** | `/api/v1/staff/patrons/{patron_id}/return-all` | `return_all_for_patron` | Return all for patron |
| **POST** | `/api/v1/staff/patrons/{patron_id}/return-all` | `return_all_for_patron` | Return all for patron |
| **GET** | `/api/v1/staff/patrons/{patron_id}/place-hold` | `place_hold_for_patron` | Place hold for patron |
| **POST** | `/api/v1/staff/patrons/{patron_id}/place-hold` | `place_hold_for_patron` | Place hold for patron |
| **GET** | `/api/v1/staff/patrons/{patron_id}/checkouts` | `get_patron_checkouts` | Get patron checkouts |
| **GET** | `/api/v1/staff/patrons/{patron_id}/holds` | `get_patron_holds` | Get patron holds |
| **GET** | `/api/v1/staff/patrons/{patron_id}/family` | `get_patron_family` | Get patron family |
| **GET** | `/api/v1/staff/search/unified` | `unified_search` | Unified search |
| **GET** | `/api/v1/staff/search/recent` | `get_recent_search_list` | Get recent search list |

*132 endpoint(s)*

---

## Tech Booking

*Patron-facing technology assistance booking*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/tech-booking/topics` | `list_tech_topics` | Get all available technology topics. |
| **GET** | `/api/v1/tech-booking/skill-levels` | `list_skill_levels` | Get available skill level options. |
| **GET** | `/api/v1/tech-booking/volunteer-tutors` | `list_volunteer_tutors` | List volunteer tutors |
| **POST** | `/api/v1/tech-booking` | `create_booking` | Create booking |
| **GET** | `/api/v1/tech-booking` | `list_my_bookings` | List my bookings |
| **GET** | `/api/v1/tech-booking/{booking_id}` | `get_booking_details` | Get booking details |
| **PATCH** | `/api/v1/tech-booking/{booking_id}` | `update_booking` | Update booking |
| **POST** | `/api/v1/tech-booking/{booking_id}/check-in` | `check_in` | Check in |
| **POST** | `/api/v1/tech-booking/{booking_id}/session-notes` | `add_session_notes` | Add session notes |
| **POST** | `/api/v1/tech-booking/{booking_id}/impact-tracking` | `record_impact` | Record impact |
| **GET** | `/api/v1/tech-booking/availability` | `get_availability` | Get availability |
| **POST** | `/api/v1/tech-booking/{booking_id}/cancel` | `cancel_booking` | Cancel booking |
| **GET** | `/api/v1/tech-booking/history` | `get_booking_history` | Get booking history |
| **GET** | `/api/v1/tech-booking/impact-summary` | `get_my_impact_summary` | Get my impact summary |
| **POST** | `/api/v1/tech-booking/{booking_id}/follow-up/{follow_up_id}/accept` | `accept_follow_up` | Accept follow up |
| **POST** | `/api/v1/tech-booking/{booking_id}/follow-up/{follow_up_id}/decline` | `decline_follow_up` | Decline follow up |

*16 endpoint(s)*

---

## Strategic & Board

*Strategic planning, board management, annual reports, audit logs, and compliance*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/annual-reports/generate` | `generate_annual_report` | Generate annual report |
| **GET** | `/api/v1/annual-reports/{report_id}` | `get_annual_report` | Get annual report |
| **GET** | `/api/v1/annual-reports` | `list_annual_reports` | List annual reports |
| **POST** | `/api/v1/annual-reports/{report_id}/validate` | `validate_annual_report` | Validate annual report |
| **GET** | `/api/v1/annual-reports/{report_id}/export/excel` | `export_annual_report_excel` | Export annual report excel |
| **GET** | `/api/v1/annual-reports/{report_id}/export/pdf` | `export_annual_report_pdf` | Export annual report pdf |
| **GET** | `/api/v1/annual-reports/{report_id}/export/xml` | `export_annual_report_xml` | Export annual report xml |
| **GET** | `/api/v1/annual-reports/{report_id}/comparison` | `get_yoy_comparison` | Get yoy comparison |
| **GET** | `/api/v1/admin/audit/privacy-changes` | `get_privacy_audit_logs` | Get privacy audit logs |
| **GET** | `/api/v1/admin/audit/privacy-changes/user/{user_id}` | `get_user_privacy_changes` | Get user privacy changes |
| **GET** | `/api/v1/admin/audit/privacy-changes/by-type/{resource_type}` | `get_privacy_changes_by_type` | Get privacy changes by type |
| **GET** | `/api/v1/admin/audit/staff-activity` | `get_staff_activity_audit_logs` | Get staff activity audit logs |
| **GET** | `/api/v1/board/meetings/{meeting_id}/prep` | `get_meeting_prep` | Get compiled meeting prep packet. |
| **GET** | `/api/v1/cipa/policy/accept` | `accept_internet_policy` | Accept internet policy |
| **POST** | `/api/v1/cipa/policy/accept` | `accept_internet_policy` | Accept internet policy |
| **GET** | `/api/v1/cipa/policy/check` | `check_policy_acceptance` | Check policy acceptance |
| **GET** | `/api/v1/cipa/policy/current` | `get_current_policy` | Get current policy |
| **POST** | `/api/v1/cipa/bypass` | `create_filter_bypass` | Create filter bypass |
| **GET** | `/api/v1/cipa/bypass` | `list_filter_bypasses` | List filter bypasses |
| **POST** | `/api/v1/cipa/bypass/{bypass_id}/revoke` | `revoke_filter_bypass` | Revoke filter bypass |
| **GET** | `/api/v1/cipa/session/start` | `start_computer_session` | Start computer session |
| **POST** | `/api/v1/cipa/session/start` | `start_computer_session` | Start computer session |
| **GET** | `/api/v1/cipa/session/{session_id}/end` | `end_computer_session` | End computer session |
| **POST** | `/api/v1/cipa/session/{session_id}/end` | `end_computer_session` | End computer session |
| **GET** | `/api/v1/cipa/sessions/active` | `get_active_sessions` | Get active sessions |
| **GET** | `/api/v1/cipa/dashboard` | `get_cipa_dashboard` | Get cipa dashboard |
| **GET** | `/api/v1/cipa/report/generate` | `generate_cipa_report` | Generate cipa report |
| **POST** | `/api/v1/cipa/report/generate` | `generate_cipa_report` | Generate cipa report |
| **GET** | `/api/v1/cipa/bypass/{bypass_id}/revoke` | `get_bypass__bypass_id__revoke_status` | Get bypass  bypass id  revoke status |
| **GET** | `/api/v1/financial/reports/revenue-summary` | `get_revenue_summary` | Get revenue summary |
| **GET** | `/api/v1/financial/reports/fine-trends` | `get_fine_trends` | Get fine trends |
| **GET** | `/api/v1/financial/reports/payment-methods` | `get_payment_methods` | Get payment methods |
| **GET** | `/api/v1/financial/reports/waived-fines` | `get_waived_fines` | Get waived fines |
| **GET** | `/api/v1/financial/reports/outstanding-balances` | `get_outstanding_balances` | Get outstanding balances |
| **GET** | `/api/v1/financial/reports/budget-vs-actual` | `get_budget_vs_actual` | Get budget vs actual |
| **GET** | `/api/v1/financial/reports/export/{report_type}` | `export_report` | Export report |
| **POST** | `/api/v1/financial/cache/clear` | `clear_cache` | Clear cache |
| **GET** | `/api/v1/financial/board/dashboard-summary` | `get_board_dashboard_summary` | Get board dashboard summary |
| **GET** | `/api/v1/financial/board/funds` | `get_board_funds` | Get board funds |
| **GET** | `/api/v1/financial/board/acquisition-spending` | `get_acquisition_spending` | Get acquisition spending |
| **GET** | `/api/v1/financial/board/financial-health` | `get_financial_health` | Get financial health |
| **POST** | `/api/v1/financial/board/reports/monthly/generate` | `generate_monthly_report` | Generate monthly report |
| **GET** | `/api/v1/financial/board/reports/monthly` | `list_monthly_reports` | List monthly reports |
| **GET** | `/api/v1/financial/board/reports/monthly/{report_id}/download` | `download_monthly_report` | Download monthly report |
| **GET** | `/api/v1/state-compliance/states` | `list_configured_states` | List configured states |
| **GET** | `/api/v1/state-compliance/states/{state_code}` | `get_state_compliance_summary` | Get state compliance summary |
| **GET** | `/api/v1/state-compliance/validate-disclosure` | `validate_disclosure_request` | Validate disclosure request |
| **POST** | `/api/v1/state-compliance/validate-disclosure` | `validate_disclosure_request` | Validate disclosure request |
| **GET** | `/api/v1/state-compliance/states/{state_code}/retention` | `get_retention_periods` | Get retention periods |
| **GET** | `/api/v1/state-compliance/states/{state_code}/law-enforcement` | `get_law_enforcement_requirements` | Get law enforcement requirements |
| **GET** | `/api/v1/state-compliance/states/{state_code}/notification` | `get_patron_notification_requirements` | Get patron notification requirements |
| **GET** | `/api/v1/state-compliance/states/{state_code}/reporting` | `get_reporting_requirements` | Get reporting requirements |
| **GET** | `/api/v1/state-compliance/deadlines` | `get_upcoming_report_deadlines` | Get upcoming report deadlines |
| **GET** | `/api/v1/state-compliance/states/{state_code}/id-verification` | `get_id_verification_requirements` | Get id verification requirements |
| **GET** | `/api/v1/state-compliance/validate-registration` | `validate_registration_documents` | Validate registration documents |
| **POST** | `/api/v1/state-compliance/validate-registration` | `validate_registration_documents` | Validate registration documents |
| **GET** | `/api/v1/state-compliance/states/{state_code}/accessibility` | `get_accessibility_requirements` | Get accessibility requirements |
| **POST** | `/api/v1/state-compliance/initialize-defaults` | `initialize_default_configurations` | Initialize default configurations |
| **GET** | `/api/v1/state-compliance/local/{state_code}` | `list_local_configs_for_state` | List local configs for state |
| **GET** | `/api/v1/state-compliance/effective/{state_code}` | `get_effective_compliance` | Get effective compliance |
| **GET** | `/api/v1/state-compliance/regulations` | `list_regulations` | List regulations |
| **GET** | `/api/v1/state-compliance/regulations/requiring-action` | `list_regulations_requiring_action` | List regulations requiring action |
| **GET** | `/api/v1/state-compliance/regulations/deadlines` | `get_regulation_deadlines` | Get regulation deadlines |
| **GET** | `/api/v1/state-compliance/alerts` | `list_unresolved_alerts` | List unresolved alerts |
| **POST** | `/api/v1/state-compliance/alerts/{alert_id}/resolve` | `resolve_regulation_alert` | Resolve regulation alert |
| **GET** | `/api/v1/state-compliance/dashboard` | `get_compliance_dashboard` | Get compliance dashboard |
| **PUT** | `/api/v1/state-compliance/dashboard/config` | `update_dashboard_config` | Update dashboard config |
| **GET** | `/api/v1/state-compliance/vpat/current` | `get_current_vpat` | Get current vpat |
| **GET** | `/api/v1/state-compliance/vpat/{vpat_id}/document` | `get_vpat_document` | Get vpat document |
| **GET** | `/api/v1/state-compliance/vpat` | `create_vpat_report` | Create vpat report |
| **POST** | `/api/v1/state-compliance/vpat` | `create_vpat_report` | Create vpat report |
| **GET** | `/api/v1/state-compliance/vpat/{vpat_id}/criteria` | `get_vpat_criteria` | Get vpat criteria |
| **GET** | `/api/v1/state-compliance/vpat/criteria/{criterion_id}` | `update_vpat_criterion` | Update vpat criterion |
| **PUT** | `/api/v1/state-compliance/vpat/criteria/{criterion_id}` | `update_vpat_criterion` | Update vpat criterion |
| **GET** | `/api/v1/state-compliance/dashboard/config` | `get_dashboard_config` | Get the current user's compliance dashboard configuration. |
| **GET** | `/api/v1/unified-compliance/dashboard` | `get_compliance_officer_dashboard` | Get compliance officer dashboard |
| **GET** | `/api/v1/unified-compliance/requirements` | `list_requirements` | List requirements |
| **POST** | `/api/v1/unified-compliance/requirements` | `create_requirement` | Create requirement |
| **PUT** | `/api/v1/unified-compliance/requirements/{requirement_id}` | `update_requirement` | Update requirement |
| **POST** | `/api/v1/unified-compliance/requirements/{requirement_id}/verify` | `verify_requirement` | Verify requirement |
| **GET** | `/api/v1/unified-compliance/audit-trail` | `query_audit_trail` | Query audit trail |
| **GET** | `/api/v1/unified-compliance/audit-trail/verify-integrity` | `verify_audit_integrity` | Verify audit integrity |
| **POST** | `/api/v1/unified-compliance/scan` | `run_compliance_scan` | Run compliance scan |
| **GET** | `/api/v1/unified-compliance/violations` | `list_violations` | List violations |
| **PUT** | `/api/v1/unified-compliance/violations/{violation_id}` | `update_violation` | Update violation |
| **GET** | `/api/v1/unified-compliance/retention-rules` | `list_retention_rules` | List retention rules |
| **POST** | `/api/v1/unified-compliance/retention-rules` | `create_retention_rule` | Create retention rule |
| **POST** | `/api/v1/unified-compliance/retention-rules/enforce` | `enforce_retention_policies` | Execute all due retention policies. |
| **GET** | `/api/v1/unified-compliance/staff-access` | `query_staff_access_logs` | Query staff access logs |
| **GET** | `/api/v1/unified-compliance/staff-access/summary` | `get_staff_access_summary` | Get staff access summary |
| **GET** | `/api/v1/unified-compliance/incidents` | `list_incidents` | List incidents |
| **POST** | `/api/v1/unified-compliance/incidents` | `create_incident` | Create incident |
| **PUT** | `/api/v1/unified-compliance/incidents/{incident_id}/status` | `update_incident_status` | Update incident status |
| **GET** | `/api/v1/unified-compliance/reports` | `list_reports` | List reports |
| **POST** | `/api/v1/unified-compliance/reports/generate` | `generate_report` | Generate report |
| **GET** | `/api/v1/unified-compliance/reports/{report_id}` | `get_report_detail` | Get report detail |
| **GET** | `/api/v1/board/committees` | `get_committees` | Get committees |
| **GET** | `/api/v1/board/committees/{committee_id}` | `get_committee` | Get a specific committee. |
| **GET** | `/api/v1/board/committees/{committee_id}/members` | `get_committee_members` | Get committee members |
| **POST** | `/api/v1/board/committees` | `create_committee` | Create committee |
| **PUT** | `/api/v1/board/committees/{committee_id}` | `update_committee` | Update committee |
| **GET** | `/api/v1/board/committees/{committee_id}/dissolve` | `dissolve_committee` | Dissolve committee |
| **POST** | `/api/v1/board/committees/{committee_id}/dissolve` | `dissolve_committee` | Dissolve committee |
| **DELETE** | `/api/v1/board/committees/{committee_id}` | `delete_committee` | Delete committee |
| **POST** | `/api/v1/board/committees/{committee_id}/members` | `add_committee_member` | Add committee member |
| **GET** | `/api/v1/board/committees/{committee_id}/members/{member_id}` | `update_committee_member` | Update committee member |
| **PUT** | `/api/v1/board/committees/{committee_id}/members/{member_id}` | `update_committee_member` | Update committee member |
| **GET** | `/api/v1/board/committees/{committee_id}/members/{member_id}/remove` | `remove_committee_member` | Remove committee member |
| **POST** | `/api/v1/board/committees/{committee_id}/members/{member_id}/remove` | `remove_committee_member` | Remove committee member |
| **GET** | `/api/v1/board/committees/{committee_id}/meetings` | `get_committee_meetings` | Get committee meetings |
| **GET** | `/api/v1/board/committees/{committee_id}/documents` | `get_committee_documents` | Get committee documents |
| **GET** | `/api/v1/board/documents` | `get_public_documents` | Get public documents |
| **GET** | `/api/v1/board/documents/{document_id}` | `get_document` | Get a board document by ID. Public documents available to all, private to authorized users. |
| **GET** | `/api/v1/board/documents/{document_id}/publish` | `publish_document` | Publish document |
| **POST** | `/api/v1/board/documents/{document_id}/publish` | `publish_document` | Publish document |
| **GET** | `/api/v1/board/documents/{document_id}/archive` | `archive_document` | Archive document |
| **POST** | `/api/v1/board/documents/{document_id}/archive` | `archive_document` | Archive document |
| **POST** | `/api/v1/board/documents` | `upload_document` | Upload document |
| **PUT** | `/api/v1/board/documents/{document_id}` | `update_document` | Update document |
| **DELETE** | `/api/v1/board/documents/{document_id}` | `delete_document` | Delete document |
| **GET** | `/api/v1/board/documents/{document_id}/versions` | `list_document_versions` | List all versions for a document. |
| **POST** | `/api/v1/board/documents/{document_id}/versions` | `create_document_version` | Create document version |
| **GET** | `/api/v1/board/documents/{document_id}/versions/{version_number}` | `get_document_version` | Get document version |
| **GET** | `/api/v1/board/minutes` | `get_approved_minutes` | Get approved meeting minutes (public). |
| **GET** | `/api/v1/board/members` | `get_board_members` | Get board members |
| **GET** | `/api/v1/board/members/{member_id}` | `get_board_member` | Get a specific board member. |
| **POST** | `/api/v1/board/members` | `create_board_member_endpoint` | Create board member endpoint |
| **PUT** | `/api/v1/board/members/{member_id}` | `update_board_member_endpoint` | Update board member endpoint |
| **DELETE** | `/api/v1/board/members/{member_id}` | `delete_board_member_endpoint` | Delete board member endpoint |
| **POST** | `/api/v1/board/meetings/{meeting_id}/minutes` | `create_minutes` | Create minutes |
| **GET** | `/api/v1/board/meetings/{meeting_id}/minutes` | `get_meeting_minutes` | Get meeting minutes |
| **GET** | `/api/v1/board/meetings/{meeting_id}/minutes/approve` | `approve_minutes` | Approve minutes |
| **POST** | `/api/v1/board/meetings/{meeting_id}/minutes/approve` | `approve_minutes` | Approve minutes |
| **GET** | `/api/v1/board/meetings/{meeting_id}/motions` | `get_meeting_motions` | Get meeting motions |
| **POST** | `/api/v1/board/meetings/{meeting_id}/motions` | `create_motion` | Create motion |
| **GET** | `/api/v1/board/motions/{motion_id}/second` | `second_motion` | Second motion |
| **POST** | `/api/v1/board/motions/{motion_id}/second` | `second_motion` | Second motion |
| **GET** | `/api/v1/board/motions/{motion_id}/open-discussion` | `open_motion_discussion` | Open motion discussion |
| **POST** | `/api/v1/board/motions/{motion_id}/open-discussion` | `open_motion_discussion` | Open motion discussion |
| **GET** | `/api/v1/board/motions/{motion_id}/close-discussion` | `close_motion_discussion` | Close motion discussion |
| **POST** | `/api/v1/board/motions/{motion_id}/close-discussion` | `close_motion_discussion` | Close motion discussion |
| **GET** | `/api/v1/board/motions/{motion_id}/record-outcome` | `record_motion_outcome` | Record motion outcome |
| **POST** | `/api/v1/board/motions/{motion_id}/record-outcome` | `record_motion_outcome` | Record motion outcome |
| **GET** | `/api/v1/board/motions/{motion_id}/table` | `table_motion` | Table motion |
| **POST** | `/api/v1/board/motions/{motion_id}/table` | `table_motion` | Table motion |
| **GET** | `/api/v1/board/motions/{motion_id}/refer` | `refer_motion` | Refer motion |
| **POST** | `/api/v1/board/motions/{motion_id}/refer` | `refer_motion` | Refer motion |
| **GET** | `/api/v1/board/motions/{motion_id}/withdraw` | `withdraw_motion` | Withdraw motion |
| **POST** | `/api/v1/board/motions/{motion_id}/withdraw` | `withdraw_motion` | Withdraw motion |
| **PUT** | `/api/v1/board/motions/{motion_id}` | `update_motion` | Update motion |
| **GET** | `/api/v1/board/motions/{motion_id}` | `delete_motion` | Delete motion |
| **DELETE** | `/api/v1/board/motions/{motion_id}` | `delete_motion` | Delete motion |
| **GET** | `/api/v1/board/resolutions` | `get_resolutions` | Get resolutions |
| **GET** | `/api/v1/board/resolutions/{resolution_id}` | `get_resolution` | Get a specific resolution. |
| **POST** | `/api/v1/board/resolutions` | `create_resolution` | Create resolution |
| **PUT** | `/api/v1/board/resolutions/{resolution_id}` | `update_resolution` | Update resolution |
| **GET** | `/api/v1/board/resolutions/{resolution_id}/propose` | `propose_resolution` | Propose resolution |
| **POST** | `/api/v1/board/resolutions/{resolution_id}/propose` | `propose_resolution` | Propose resolution |
| **GET** | `/api/v1/board/resolutions/{resolution_id}/adopt` | `adopt_resolution` | Adopt resolution |
| **POST** | `/api/v1/board/resolutions/{resolution_id}/adopt` | `adopt_resolution` | Adopt resolution |
| **GET** | `/api/v1/board/resolutions/{resolution_id}/publish` | `publish_resolution` | Publish resolution |
| **POST** | `/api/v1/board/resolutions/{resolution_id}/publish` | `publish_resolution` | Publish resolution |
| **GET** | `/api/v1/board/resolutions/{resolution_id}/supersede` | `supersede_resolution` | Supersede resolution |
| **POST** | `/api/v1/board/resolutions/{resolution_id}/supersede` | `supersede_resolution` | Supersede resolution |
| **GET** | `/api/v1/board/resolutions/{resolution_id}/rescind` | `rescind_resolution` | Rescind resolution |
| **POST** | `/api/v1/board/resolutions/{resolution_id}/rescind` | `rescind_resolution` | Rescind resolution |
| **DELETE** | `/api/v1/board/resolutions/{resolution_id}` | `delete_resolution` | Delete resolution |

*167 endpoint(s)*

---

## Acquisition

*Acquisition, purchase orders, vendors, selection lists, and external catalog search*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/acquisition/external-search` | `search_external_catalogs` | Search external catalogs |
| **GET** | `/api/v1/acquisition/isbn-lookup/{isbn}` | `lookup_isbn` | Lookup isbn |
| **POST** | `/api/v1/acquisition/isbn-lookup/bulk` | `bulk_lookup_isbns` | Bulk lookup isbns |
| **GET** | `/api/v1/acquisition/isbn-validate/{isbn}` | `validate_isbn` | Validate isbn |
| **GET** | `/api/v1/acquisition/check-catalog/{isbn}` | `check_isbn_in_catalog` | Check isbn in catalog |
| **GET** | `/api/v1/acquisition/isbn-lookup/bulk` | `get_isbn_lookup_bulk_status` | Get status of /isbn-lookup/bulk operation. |
| **GET** | `/api/v1/acquisition/selection-list` | `list_selection_items` | List selection items |
| **POST** | `/api/v1/acquisition/selection-list` | `add_selection_item` | Add selection item |
| **GET** | `/api/v1/acquisition/selection-list/{item_id}` | `remove_selection_item` | Remove selection item |
| **DELETE** | `/api/v1/acquisition/selection-list/{item_id}` | `remove_selection_item` | Remove selection item |
| **GET** | `/api/v1/acquisition/selection-list/convert-to-po` | `convert_to_purchase_order` | Convert to purchase order |
| **POST** | `/api/v1/acquisition/selection-list/convert-to-po` | `convert_to_purchase_order` | Convert to purchase order |
| **GET** | `/api/v1/acquisition/vendors` | `list_vendors` | List vendors |
| **POST** | `/api/v1/acquisition/vendors` | `create_vendor` | Create vendor |
| **GET** | `/api/v1/acquisition/vendors/{vendor_id}` | `get_vendor` | Get vendor |
| **PATCH** | `/api/v1/acquisition/vendors/{vendor_id}` | `update_vendor` | Update vendor |
| **POST** | `/api/v1/purchase-requests` | `submit_purchase_request` | Submit purchase request |
| **GET** | `/api/v1/purchase-requests/mine` | `list_my_requests` | List my requests |
| **GET** | `/api/v1/purchase-requests/mine/{request_id}` | `get_my_request` | Get my request |
| **POST** | `/api/v1/purchase-requests/mine/{request_id}/cancel` | `cancel_my_request` | Cancel my request |
| **GET** | `/api/v1/purchase-requests/check-duplicate` | `check_duplicate_endpoint` | Check duplicate endpoint |
| **GET** | `/api/v1/purchase-requests/queue` | `staff_review_queue` | Staff review queue |
| **GET** | `/api/v1/purchase-requests/queue/{request_id}` | `staff_get_request` | Staff get request |
| **POST** | `/api/v1/purchase-requests/queue/{request_id}/approve` | `staff_approve_request` | Staff approve request |
| **POST** | `/api/v1/purchase-requests/queue/{request_id}/decline` | `staff_decline_request` | Staff decline request |
| **POST** | `/api/v1/purchase-requests/queue/bulk-approve` | `staff_bulk_approve` | Staff bulk approve |
| **POST** | `/api/v1/purchase-requests/queue/bulk-decline` | `staff_bulk_decline` | Staff bulk decline |
| **POST** | `/api/v1/purchase-requests/queue/{request_id}/link-order` | `staff_link_to_order` | Staff link to order |
| **POST** | `/api/v1/purchase-requests/queue/{request_id}/mark-received` | `staff_mark_received` | Staff mark received |
| **GET** | `/api/v1/purchase-requests/stats` | `staff_fulfillment_stats` | Get purchase request fulfillment statistics. |
| **GET** | `/api/v1/purchase-requests/decline-templates` | `list_decline_templates` | List all active decline reason templates. |
| **POST** | `/api/v1/purchase-requests/decline-templates` | `create_decline_template` | Create decline template |
| **PUT** | `/api/v1/purchase-requests/decline-templates/{template_id}` | `update_decline_template` | Update decline template |
| **DELETE** | `/api/v1/purchase-requests/decline-templates/{template_id}` | `delete_decline_template` | Delete decline template |
| **GET** | `/api/v1/releases/authors/search` | `search_authors` | Search authors |
| **GET** | `/api/v1/releases/authors` | `list_followed_authors` | List authors the current user follows |
| **POST** | `/api/v1/releases/authors/{author_id}/follow` | `follow_author` | Follow author |
| **DELETE** | `/api/v1/releases/authors/{author_id}/follow` | `unfollow_author` | Unfollow author |
| **GET** | `/api/v1/releases/authors/create-and-follow` | `get_create_follow_info` | Get information about creating and following authors. |
| **POST** | `/api/v1/releases/authors/create-and-follow` | `create_and_follow_author` | Create and follow author |
| **GET** | `/api/v1/releases/my-releases` | `get_my_releases` | Get my releases |
| **GET** | `/api/v1/releases/librarian/releases` | `get_librarian_releases` | Get librarian releases |
| **POST** | `/api/v1/releases/librarian/create-po` | `create_po_from_releases` | Create po from releases |
| **POST** | `/api/v1/releases/librarian/refresh-author/{author_id}` | `refresh_author` | Refresh author |
| **POST** | `/api/v1/releases/librarian/refresh-all` | `refresh_all_authors` | Refresh all authors |
| **POST** | `/api/v1/releases/staff/authors` | `create_author` | Create author |
| **GET** | `/api/v1/releases/staff/authors` | `list_all_authors` | List all authors |
| **GET** | `/api/v1/releases/librarian/create-po` | `get_librarian_create_po` | Get librarian create po |
| **GET** | `/api/v1/releases/librarian/refresh-all` | `get_librarian_refresh_all` | Get librarian refresh all |
| **GET** | `/api/v1/releases/librarian/refresh-author/{author_id}` | `get_librarian_refresh_author_info` | Get librarian refresh author info |
| **GET** | `/api/v1/acquisition/external-search` | `search_external_catalogs` | Search external catalogs |
| **GET** | `/api/v1/acquisition/isbn-lookup/{isbn}` | `lookup_isbn` | Lookup isbn |
| **POST** | `/api/v1/acquisition/isbn-lookup/bulk` | `bulk_lookup_isbns` | Bulk lookup isbns |
| **GET** | `/api/v1/acquisition/isbn-validate/{isbn}` | `validate_isbn` | Validate isbn |
| **GET** | `/api/v1/acquisition/check-catalog/{isbn}` | `check_isbn_in_catalog` | Check isbn in catalog |
| **GET** | `/api/v1/acquisition/isbn-lookup/bulk` | `get_isbn_lookup_bulk_status` | Get status of /isbn-lookup/bulk operation. |
| **GET** | `/api/v1/acquisition/funds` | `list_funds` | List funds |
| **POST** | `/api/v1/acquisition/funds` | `create_fund` | Create fund |
| **GET** | `/api/v1/acquisition/funds/{fund_id}` | `get_fund` | Get fund |
| **PATCH** | `/api/v1/acquisition/funds/{fund_id}` | `update_fund` | Update fund |
| **POST** | `/api/v1/acquisition/funds/rollover` | `rollover_funds` | Rollover funds |
| **GET** | `/api/v1/acquisition/purchase-orders` | `list_purchase_orders` | List purchase orders |
| **POST** | `/api/v1/acquisition/purchase-orders` | `create_purchase_order` | Create purchase order |
| **GET** | `/api/v1/acquisition/purchase-orders/{po_id}` | `get_purchase_order` | Get purchase order |
| **PATCH** | `/api/v1/acquisition/purchase-orders/{po_id}` | `update_purchase_order` | Update purchase order |
| **DELETE** | `/api/v1/acquisition/purchase-orders/{po_id}` | `delete_purchase_order` | Delete purchase order |
| **POST** | `/api/v1/acquisition/purchase-orders/{po_id}/items` | `add_po_item` | Add po item |
| **DELETE** | `/api/v1/acquisition/purchase-orders/{po_id}/items/{item_id}` | `delete_purchase_order_item` | Delete purchase order item |
| **PATCH** | `/api/v1/acquisition/purchase-orders/{po_id}/items/{item_id}` | `update_purchase_order_item` | Update purchase order item |
| **GET** | `/api/v1/acquisition/purchase-orders/{po_id}/budget-validation` | `validate_po_budget` | Validate po budget |
| **GET** | `/api/v1/acquisition/funds/{fund_id}/budget-check` | `check_fund_budget` | Check fund budget |
| **PATCH** | `/api/v1/acquisition/purchase-orders/{po_id}/submit-for-approval` | `submit_for_approval` | Submit for approval |
| **GET** | `/api/v1/acquisition/purchase-orders/{po_id}/approve` | `approve_purchase_order` | Approve purchase order |
| **PATCH** | `/api/v1/acquisition/purchase-orders/{po_id}/approve` | `approve_purchase_order` | Approve purchase order |
| **GET** | `/api/v1/acquisition/purchase-orders/{po_id}/reject` | `reject_purchase_order` | Reject purchase order |
| **PATCH** | `/api/v1/acquisition/purchase-orders/{po_id}/reject` | `reject_purchase_order` | Reject purchase order |
| **GET** | `/api/v1/acquisition/purchase-orders/{po_id}/submit` | `submit_to_vendor` | Submit to vendor |
| **PATCH** | `/api/v1/acquisition/purchase-orders/{po_id}/submit` | `submit_to_vendor` | Submit to vendor |
| **GET** | `/api/v1/acquisition/purchase-orders/{po_id}/receive` | `receive_order` | Receive order |
| **PATCH** | `/api/v1/acquisition/purchase-orders/{po_id}/receive` | `receive_order` | Receive order |
| **GET** | `/api/v1/acquisition/purchase-orders/{po_id}/pdf` | `download_purchase_order_pdf` | Download purchase order pdf |
| **GET** | `/api/v1/acquisition/purchase-orders/{po_id}/email-vendor` | `email_purchase_order_to_vendor` | Email purchase order to vendor |
| **POST** | `/api/v1/acquisition/purchase-orders/{po_id}/email-vendor` | `email_purchase_order_to_vendor` | Email purchase order to vendor |
| **GET** | `/api/v1/acquisition/collection-intelligence/report` | `collection_intelligence_report` | Build collection development intelligence report for staff. |
| **POST** | `/api/v1/acquisition/collection-intelligence/add-to-selection` | `add_insight_to_selection` | Add insight to selection |
| **GET** | `/api/v1/acquisition/selection-list` | `list_selection_items` | List selection items |
| **POST** | `/api/v1/acquisition/selection-list` | `add_selection_item` | Add selection item |
| **DELETE** | `/api/v1/acquisition/selection-list/{item_id}` | `remove_selection_item` | Remove selection item |
| **POST** | `/api/v1/acquisition/selection-list/convert-to-po` | `convert_to_purchase_order` | Convert to purchase order |
| **GET** | `/api/v1/acquisition/vendors` | `list_vendors` | List vendors |
| **POST** | `/api/v1/acquisition/vendors` | `create_vendor` | Create vendor |
| **GET** | `/api/v1/acquisition/vendors/{vendor_id}` | `get_vendor` | Get vendor |
| **PATCH** | `/api/v1/acquisition/vendors/{vendor_id}` | `update_vendor` | Update vendor |

*93 endpoint(s)*

---

## External Integrations

*OverDrive, RFID, and streaming service integrations*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/overdrive/status` | `get_integration_status` | Get integration status |
| **GET** | `/api/v1/overdrive/auth` | `get_auth_info` | Get auth info |
| **POST** | `/api/v1/overdrive/auth` | `authenticate_patron` | Authenticate patron |
| **GET** | `/api/v1/overdrive/auth/status` | `check_auth_status` | Check if patron has valid OverDrive authentication. |
| **GET** | `/api/v1/overdrive/search` | `search_catalog` | Search catalog |
| **GET** | `/api/v1/overdrive/availability/{overdrive_id}` | `get_availability` | Get availability |
| **GET** | `/api/v1/overdrive/checkouts` | `get_checkouts` | Get checkouts |
| **POST** | `/api/v1/overdrive/checkouts` | `checkout_title` | Checkout title |
| **POST** | `/api/v1/overdrive/checkouts/{checkout_id}/return` | `return_title` | Return title |
| **GET** | `/api/v1/overdrive/checkouts/{checkout_id}/download` | `get_download_link` | Get download link |
| **GET** | `/api/v1/overdrive/holds` | `get_holds` | Get holds |
| **POST** | `/api/v1/overdrive/holds` | `place_hold` | Place hold |
| **DELETE** | `/api/v1/overdrive/holds/{hold_id}` | `cancel_hold` | Cancel hold |
| **GET** | `/api/v1/overdrive/account/checkouts` | `get_unified_checkouts` | Get unified checkouts |
| **GET** | `/api/v1/overdrive/account/holds` | `get_unified_holds` | Get unified holds |
| **GET** | `/api/v1/overdrive/account/summary` | `get_account_summary` | Get summary of patron's unified account. |
| **GET** | `/api/v1/rfid/readers` | `list_readers` | List readers |
| **POST** | `/api/v1/rfid/readers` | `create_reader` | Create reader |
| **GET** | `/api/v1/rfid/readers/{reader_id}` | `get_reader` | Get reader |
| **PATCH** | `/api/v1/rfid/readers/{reader_id}` | `update_reader` | Update reader |
| **GET** | `/api/v1/rfid/readers/{reader_id}/heartbeat` | `reader_heartbeat` | Reader heartbeat |
| **POST** | `/api/v1/rfid/readers/{reader_id}/heartbeat` | `reader_heartbeat` | Reader heartbeat |
| **DELETE** | `/api/v1/rfid/readers/{reader_id}` | `delete_reader` | Delete reader |
| **GET** | `/api/v1/rfid/tags` | `list_tags` | List tags |
| **GET** | `/api/v1/rfid/tags/{tag_id}` | `get_tag` | Get tag |
| **GET** | `/api/v1/rfid/tags/program` | `program_tag` | Program tag |
| **POST** | `/api/v1/rfid/tags/program` | `program_tag` | Program tag |
| **PATCH** | `/api/v1/rfid/tags/{tag_id}` | `update_tag` | Update tag |
| **GET** | `/api/v1/rfid/tags/{tag_id}/security` | `set_tag_security` | Set tag security |
| **POST** | `/api/v1/rfid/tags/{tag_id}/security` | `set_tag_security` | Set tag security |
| **GET** | `/api/v1/rfid/tags/lookup/{barcode}` | `lookup_tag_by_barcode` | Lookup tag by barcode |
| **POST** | `/api/v1/rfid/sessions` | `create_session` | Create session |
| **GET** | `/api/v1/rfid/sessions/{session_id}` | `get_session` | Get session |
| **GET** | `/api/v1/rfid/sessions/{session_id}/end` | `end_session` | End session |
| **POST** | `/api/v1/rfid/sessions/{session_id}/end` | `end_session` | End session |
| **GET** | `/api/v1/rfid/sessions/{session_id}/scans` | `get_session_scans` | Get session scans |
| **GET** | `/api/v1/rfid/sessions/{session_id}/scan` | `record_scan` | Record scan |
| **POST** | `/api/v1/rfid/sessions/{session_id}/scan` | `record_scan` | Record scan |
| **GET** | `/api/v1/rfid/batch-checkout` | `get_batch_checkout_info` | Get information about batch checkout operation. |
| **POST** | `/api/v1/rfid/batch-checkout` | `batch_checkout` | Batch checkout |
| **GET** | `/api/v1/rfid/batch-checkin` | `get_batch_checkin_info` | Get information about batch checkin operation. |
| **POST** | `/api/v1/rfid/batch-checkin` | `batch_checkin` | Batch checkin |
| **GET** | `/api/v1/rfid/security/alerts` | `list_security_alerts` | List security alerts |
| **POST** | `/api/v1/rfid/security/alerts` | `create_security_alert` | Create security alert |
| **GET** | `/api/v1/rfid/security/alerts/{alert_id}/resolve` | `resolve_security_alert` | Resolve security alert |
| **POST** | `/api/v1/rfid/security/alerts/{alert_id}/resolve` | `resolve_security_alert` | Resolve security alert |
| **POST** | `/api/v1/rfid/inventory/start` | `start_inventory_session` | Start inventory session |
| **POST** | `/api/v1/rfid/inventory/scan/{session_id}` | `process_inventory_scan` | Process inventory scan |
| **GET** | `/api/v1/rfid/shelf-read/start` | `start_shelf_read` | Start shelf read |
| **POST** | `/api/v1/rfid/shelf-read/start` | `start_shelf_read` | Start shelf read |
| **GET** | `/api/v1/rfid/shelf-read/{session_id}/results` | `get_shelf_read_results` | Get shelf read results |
| **GET** | `/api/v1/rfid/missing-items` | `find_missing_items` | Find missing items |
| **POST** | `/api/v1/rfid/missing-items` | `find_missing_items` | Find missing items |
| **GET** | `/api/v1/rfid/dashboard` | `get_dashboard` | Get RFID system dashboard statistics. |
| **GET** | `/api/v1/rfid/ws/session/{session_id}` | `get_websocket_session_info` | Get information about a specific WebSocket session (admin only). |
| **DELETE** | `/api/v1/rfid/ws/session/{session_id}` | `terminate_websocket_session` | Terminate a WebSocket session (admin only). |
| **GET** | `/api/v1/rfid/ws/stats` | `websocket_stats` | Get WebSocket connection statistics (admin only). |
| **GET** | `/api/v1/streaming/config` | `get_service_configs` | Get service configs |
| **POST** | `/api/v1/streaming/config` | `create_service_config` | Create service config |
| **PATCH** | `/api/v1/streaming/config/{config_id}` | `update_service_config` | Update service config |
| **GET** | `/api/v1/streaming/budgets` | `get_budgets` | Get budgets |
| **POST** | `/api/v1/streaming/budgets` | `create_budget` | Create budget |
| **GET** | `/api/v1/streaming/limits/defaults` | `get_default_limits` | Get default limits |
| **POST** | `/api/v1/streaming/limits/defaults` | `set_default_limit` | Set default limit |
| **GET** | `/api/v1/streaming/limits/patron/{patron_id}` | `get_patron_limits` | Get patron limits |
| **PATCH** | `/api/v1/streaming/limits/patron/{user_id}/{service_config_id}` | `update_patron_limit` | Update patron limit |
| **POST** | `/api/v1/streaming/search` | `unified_search` | Unified search |
| **GET** | `/api/v1/streaming/search` | `search_streaming` | Search streaming |
| **POST** | `/api/v1/streaming/checkouts` | `checkout_streaming_content` | Checkout streaming content |
| **GET** | `/api/v1/streaming/return/{checkout_id}` | `return_streaming_content` | Return streaming content |
| **POST** | `/api/v1/streaming/return/{checkout_id}` | `return_streaming_content` | Return streaming content |
| **GET** | `/api/v1/streaming/checkouts` | `get_my_checkouts` | Get my checkouts |
| **GET** | `/api/v1/streaming/checkouts/patron/{patron_id}` | `get_user_checkouts` | Get user checkouts |
| **GET** | `/api/v1/streaming/checkouts/user/{patron_id}` | `get_user_checkouts` | Get user checkouts |
| **GET** | `/api/v1/streaming/dashboard` | `get_patron_dashboard` | Get patron dashboard |
| **GET** | `/api/v1/streaming/availability/{catalog_item_id}` | `get_streaming_availability` | Get streaming availability |
| **GET** | `/api/v1/streaming/availability/bulk` | `get_bulk_availability_info` | Get information about bulk availability checking. |
| **POST** | `/api/v1/streaming/availability/bulk` | `get_bulk_streaming_availability` | Get bulk streaming availability |
| **POST** | `/api/v1/streaming/link/{streaming_item_id}/catalog/{catalog_item_id}` | `link_streaming_to_catalog` | Link streaming to catalog |
| **GET** | `/api/v1/streaming/deeplink/{streaming_item_id}` | `get_deep_link` | Get deep link |
| **GET** | `/api/v1/streaming/dashboard/stats` | `get_dashboard_stats` | Get dashboard stats |
| **GET** | `/api/v1/streaming/reports/collection-development` | `get_collection_development_report` | Get collection development report |
| **POST** | `/api/v1/streaming/jobs/expire-checkouts` | `job_expire_checkouts` | Job expire checkouts |
| **POST** | `/api/v1/streaming/jobs/aggregate-stats` | `job_aggregate_stats` | Job aggregate stats |
| **POST** | `/api/v1/streaming/jobs/reset-monthly-limits` | `job_reset_monthly_limits` | Job reset monthly limits |

*85 endpoint(s)*

---

## Extended Catalog

*BIBFRAME, comic cataloging, genealogy, search, series management, and Z39.50*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/bibframe-catalog/search` | `search_bibframe_catalog` | Search bibframe catalog |
| **GET** | `/api/v1/bibframe-catalog/` | `list_bibframe_works` | List bibframe works |
| **GET** | `/api/v1/bibframe-catalog/{work_id}` | `get_bibframe_work` | Get a single work with all its instances and items |
| **GET** | `/api/v1/comic-cataloging/series` | `list_comic_series` | List comic series |
| **GET** | `/api/v1/comic-cataloging/series/{series_id}` | `get_comic_series` | Get a specific comic series with issue and story arc counts |
| **POST** | `/api/v1/comic-cataloging/series` | `create_comic_series` | Create comic series |
| **PUT** | `/api/v1/comic-cataloging/series/{series_id}` | `update_comic_series` | Update comic series |
| **GET** | `/api/v1/comic-cataloging/issues` | `list_comic_issues` | List comic issues |
| **GET** | `/api/v1/comic-cataloging/issues/{issue_id}` | `get_comic_issue` | Get a specific comic issue with all related data |
| **POST** | `/api/v1/comic-cataloging/issues` | `create_comic_issue` | Create comic issue |
| **POST** | `/api/v1/comic-cataloging/issues/quick-add` | `quick_add_comic_issue` | Quick add comic issue |
| **PUT** | `/api/v1/comic-cataloging/issues/{issue_id}` | `update_comic_issue` | Update comic issue |
| **GET** | `/api/v1/comic-cataloging/issues/{issue_id}/variants` | `list_variant_covers` | List all variant covers for an issue |
| **POST** | `/api/v1/comic-cataloging/issues/{issue_id}/variants` | `create_variant_cover` | Create variant cover |
| **GET** | `/api/v1/comic-cataloging/issues/{issue_id}/creators` | `list_issue_creators` | List all creators for an issue |
| **POST** | `/api/v1/comic-cataloging/issues/{issue_id}/creators` | `add_issue_creator` | Add issue creator |
| **GET** | `/api/v1/comic-cataloging/series/{series_id}/story-arcs` | `list_story_arcs` | List story arcs |
| **POST** | `/api/v1/comic-cataloging/story-arcs` | `create_story_arc` | Create story arc |
| **PUT** | `/api/v1/comic-cataloging/story-arcs/{arc_id}` | `update_story_arc` | Update story arc |
| **GET** | `/api/v1/comic-cataloging/issues/{issue_id}/advisories` | `list_content_advisories` | List content advisories for an issue |
| **POST** | `/api/v1/comic-cataloging/issues/{issue_id}/advisories` | `create_content_advisory` | Create content advisory |
| **GET** | `/api/v1/comic-cataloging/reading-order-events` | `list_reading_order_events` | List reading order events |
| **POST** | `/api/v1/comic-cataloging/reading-order-events` | `create_reading_order_event` | Create reading order event |
| **POST** | `/api/v1/genealogy/inquiries` | `create_genealogy_inquiry` | Create genealogy inquiry |
| **GET** | `/api/v1/genealogy/inquiries` | `list_genealogy_inquiries` | List genealogy inquiries |
| **GET** | `/api/v1/genealogy/inquiries/{inquiry_id}` | `get_genealogy_inquiry` | Get genealogy inquiry |
| **PUT** | `/api/v1/genealogy/inquiries/{inquiry_id}` | `update_genealogy_inquiry` | Update genealogy inquiry |
| **GET** | `/api/v1/genealogy/courses` | `list_genealogy_courses` | List available genealogy training courses (public). |
| **GET** | `/api/v1/genealogy/courses/{course_id}` | `get_genealogy_course` | Get genealogy course details. |
| **POST** | `/api/v1/genealogy/courses` | `create_genealogy_course` | Create genealogy course |
| **PUT** | `/api/v1/genealogy/courses/{course_id}` | `update_genealogy_course` | Update genealogy course |
| **POST** | `/api/v1/genealogy/enrollment` | `enroll_in_course` | Enroll in course |
| **GET** | `/api/v1/genealogy/my-enrollments` | `get_my_course_enrollments` | Get user's course enrollments. |
| **POST** | `/api/v1/genealogy/archives/submit` | `submit_archive_item` | Submit archive item |
| **GET** | `/api/v1/genealogy/archives/public` | `list_public_archives` | List public archives |
| **GET** | `/api/v1/genealogy/archives/submissions` | `list_archive_submissions` | List archive submissions |
| **GET** | `/api/v1/genealogy/archives/{submission_id}` | `get_archive_submission` | Get archive submission |
| **PUT** | `/api/v1/genealogy/archives/{submission_id}` | `update_archive_submission` | Update archive submission |
| **GET** | `/api/v1/genealogy/dashboard` | `get_genealogy_dashboard` | Get genealogy resources dashboard (public). |
| **POST** | `/api/v1/library-documents/upload/pdf` | `upload_pdf_document` | Upload pdf document |
| **POST** | `/api/v1/library-documents/upload/text` | `upload_text_document` | Upload text document |
| **GET** | `/api/v1/library-documents` | `list_documents` | List documents |
| **GET** | `/api/v1/library-documents/stats` | `document_stats` | Get statistics about ingested library documents. |
| **GET** | `/api/v1/library-documents/{document_id}` | `get_document` | Get document |
| **DELETE** | `/api/v1/library-documents/{document_id}` | `delete_document` | Delete document |
| **GET** | `/api/v1/search/pg` | `postgres_search` | Postgres search |
| **GET** | `/api/v1/search/pg/suggestions` | `search_suggestions` | Search suggestions |
| **GET** | `/api/v1/search/pg/health` | `postgres_search_health` | Postgres search health |
| **GET** | `/api/v1/search/semantic` | `semantic_search` | Semantic search |
| **GET** | `/api/v1/search/hybrid` | `hybrid_search` | Hybrid search |
| **GET** | `/api/v1/search/cross-collection` | `cross_collection_search` | Cross collection search |
| **GET** | `/api/v1/search/autocomplete` | `autocomplete` | Autocomplete |
| **GET** | `/api/v1/search/semantic/suggestions` | `semantic_suggestions` | Semantic suggestions |
| **GET** | `/api/v1/search/similar/{source}/{source_id}` | `find_similar_items` | Find similar items |
| **GET** | `/api/v1/search/hidden-gems` | `get_hidden_gems` | Get hidden gems |
| **POST** | `/api/v1/search/hidden-gems/recalculate` | `recalculate_gem_scores` | Recalculate gem scores |
| **GET** | `/api/v1/search/similar-authors` | `find_similar_authors` | Find similar authors |
| **POST** | `/api/v1/search/author-embeddings/rebuild` | `rebuild_author_embeddings` | Rebuild author embeddings |
| **POST** | `/api/v1/search/embeddings/generate` | `generate_embeddings` | Generate embeddings |
| **GET** | `/api/v1/search/embeddings/progress/{entity_type}` | `embedding_progress` | Embedding progress |
| **GET** | `/api/v1/search/embeddings/stats` | `embedding_stats` | Get overall embedding statistics across all entity types. |
| **GET** | `/api/v1/search/embeddings/health` | `embedding_health` | Health check for semantic search system. |
| **GET** | `/api/v1/series/reading-order/{series_title}` | `get_series_reading_order` | Get series reading order |
| **GET** | `/api/v1/series/{series_title}/info` | `get_series_info` | Get series info |
| **POST** | `/api/v1/series/reading-order` | `add_book_to_series` | Add book to series |
| **POST** | `/api/v1/series/reading-history` | `log_book_read` | Log book read |
| **GET** | `/api/v1/series/reading-history` | `get_reading_history` | Get reading history |
| **GET** | `/api/v1/series/reading-history/{series_title}` | `get_reading_history_for_series` | Get reading history for series |
| **POST** | `/api/v1/series/reading-history/{work_id}/favorite` | `mark_as_favorite` | Mark as favorite |
| **GET** | `/api/v1/series/completion/{series_title}` | `get_series_completion` | Get series completion |
| **GET** | `/api/v1/series/completion` | `get_all_series_progress` | Get current user's progress in all series they're following. |
| **PATCH** | `/api/v1/series/completion/{series_title}` | `update_series_completion` | Update series completion |
| **POST** | `/api/v1/series/waitlist` | `add_to_waitlist` | Add to waitlist |
| **GET** | `/api/v1/series/waitlist` | `get_my_waitlist` | Get current user's series waitlist. |
| **DELETE** | `/api/v1/series/waitlist/{waitlist_id}` | `remove_from_waitlist` | Remove from waitlist |
| **GET** | `/api/v1/series/recommendations` | `get_my_recommendations` | Get my recommendations |
| **POST** | `/api/v1/series/recommendations/{rec_id}/view` | `track_recommendation_view` | Track recommendation view |
| **POST** | `/api/v1/series/recommendations/{rec_id}/click` | `track_recommendation_click` | Track recommendation click |
| **POST** | `/api/v1/series/notifications/rules` | `create_notification_rule` | Create notification rule |
| **GET** | `/api/v1/series/notifications/rules` | `get_my_notification_rules` | Get current user's notification rules. |
| **PATCH** | `/api/v1/series/notifications/rules/{rule_id}` | `update_notification_rule` | Update notification rule |
| **DELETE** | `/api/v1/series/notifications/rules/{rule_id}` | `delete_notification_rule` | Delete notification rule |
| **GET** | `/api/v1/series/suggestions/next-books` | `get_next_book_suggestions` | Get suggestions for next books in series patron is reading. |
| **GET** | `/api/v1/series/available-next-books` | `get_available_next_books` | Get next books available for patron in series they're reading. |
| **GET** | `/api/v1/series/popularity/{series_title}` | `get_series_popularity` | Get popularity metrics for a series. |
| **GET** | `/api/v1/series/trending` | `get_trending_series` | Get trending series. |
| **GET** | `/api/v1/series/popular` | `get_popular_series` | Get most popular series. |
| **GET** | `/api/v1/series/analytics` | `get_series_analytics` | Get series reading analytics for current user. |
| **GET** | `/api/v1/search/site` | `site_search` | Site search |
| **GET** | `/api/v1/search/unified` | `unified_search` | Unified search |
| **GET** | `/api/v1/search/unified/sources` | `get_available_sources` | Get available sources |
| **GET** | `/api/v1/search/unified/quick` | `quick_search` | Quick search |
| **GET** | `/api/v1/search/unified/item/{source}/{source_id}` | `get_unified_item_details` | Get unified item details |
| **POST** | `/api/v1/cataloging/z3950/search` | `search_z3950` | Search z3950 |
| **GET** | `/api/v1/cataloging/z3950/sources` | `get_z3950_sources` | Get z3950 sources |
| **GET** | `/api/v1/cataloging/z3950/record/{control_number}` | `get_z3950_record` | Get z3950 record |

*96 endpoint(s)*

---

## Facilities & Spaces

*Branches, makerspace, meeting rooms, and walk-in rooms*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/branches/systems` | `create_library_system` | Create library system |
| **GET** | `/api/v1/branches/systems` | `list_library_systems` | List all library systems. |
| **GET** | `/api/v1/branches/systems/{system_id}` | `get_library_system` | Get a library system by ID. |
| **PATCH** | `/api/v1/branches/systems/{system_id}` | `update_library_system` | Update library system |
| **GET** | `/api/v1/branches/systems/{system_id}/settings` | `get_system_settings` | Get system settings. |
| **PATCH** | `/api/v1/branches/systems/{system_id}/settings` | `update_system_settings` | Update system settings |
| **GET** | `/api/v1/branches/regions` | `create_region` | Create region |
| **POST** | `/api/v1/branches/regions` | `create_region` | Create region |
| **GET** | `/api/v1/branches/systems/{system_id}/regions` | `list_regions` | List regions |
| **GET** | `/api/v1/branches/regions/{region_id}` | `get_region` | Get a region by ID. |
| **PATCH** | `/api/v1/branches/regions/{region_id}` | `update_region` | Update region |
| **POST** | `/api/v1/branches` | `create_branch` | Create branch |
| **GET** | `/api/v1/branches` | `list_branches` | List branches |
| **GET** | `/api/v1/branches/{branch_id}` | `get_branch` | Get a branch by ID with hours and settings. |
| **PATCH** | `/api/v1/branches/{branch_id}` | `update_branch` | Update branch |
| **GET** | `/api/v1/branches/{branch_id}/is-open` | `check_branch_open` | Check branch open |
| **GET** | `/api/v1/branches/{branch_id}/hours` | `get_branch_hours` | Get branch hours |
| **GET** | `/api/v1/branches/{branch_id}/hours/{day_of_week}` | `set_branch_hours` | Set branch hours |
| **PUT** | `/api/v1/branches/{branch_id}/hours/{day_of_week}` | `set_branch_hours` | Set branch hours |
| **POST** | `/api/v1/branches/{branch_id}/closures` | `create_closure` | Create closure |
| **GET** | `/api/v1/branches/{branch_id}/closures` | `list_closures` | List closures |
| **GET** | `/api/v1/branches/{branch_id}/settings` | `get_branch_settings` | Get branch settings. |
| **PATCH** | `/api/v1/branches/{branch_id}/settings` | `update_branch_settings` | Update branch settings |
| **POST** | `/api/v1/branches/transit/requests` | `create_transit_request` | Create transit request |
| **GET** | `/api/v1/branches/transit/requests` | `list_transit_requests` | List transit requests |
| **GET** | `/api/v1/branches/transit/requests/{request_id}` | `get_transit_request` | Get a transit request by ID. |
| **GET** | `/api/v1/branches/transit/requests/{request_id}/approve` | `approve_transit_request` | Approve transit request |
| **POST** | `/api/v1/branches/transit/requests/{request_id}/approve` | `approve_transit_request` | Approve transit request |
| **GET** | `/api/v1/branches/transit/requests/{request_id}/pickup` | `mark_item_picked_up` | Mark item picked up |
| **POST** | `/api/v1/branches/transit/requests/{request_id}/pickup` | `mark_item_picked_up` | Mark item picked up |
| **GET** | `/api/v1/branches/transit/requests/{request_id}/receive` | `receive_transit_item` | Receive transit item |
| **POST** | `/api/v1/branches/transit/requests/{request_id}/receive` | `receive_transit_item` | Receive transit item |
| **GET** | `/api/v1/branches/transit/requests/{request_id}/cancel` | `cancel_transit_request` | Cancel transit request |
| **POST** | `/api/v1/branches/transit/requests/{request_id}/cancel` | `cancel_transit_request` | Cancel transit request |
| **POST** | `/api/v1/branches/transit/shipments` | `create_shipment` | Create shipment |
| **GET** | `/api/v1/branches/transit/shipments` | `list_shipments` | List shipments |
| **GET** | `/api/v1/branches/transit/shipments/{shipment_id}` | `get_shipment` | Get a shipment by ID. |
| **GET** | `/api/v1/branches/transit/shipments/{shipment_id}/items` | `add_item_to_shipment` | Add item to shipment |
| **POST** | `/api/v1/branches/transit/shipments/{shipment_id}/items` | `add_item_to_shipment` | Add item to shipment |
| **GET** | `/api/v1/branches/transit/shipments/{shipment_id}/ship` | `ship_shipment` | Ship shipment |
| **POST** | `/api/v1/branches/transit/shipments/{shipment_id}/ship` | `ship_shipment` | Ship shipment |
| **GET** | `/api/v1/branches/transit/shipments/{shipment_id}/receive` | `receive_shipment` | Receive shipment |
| **POST** | `/api/v1/branches/transit/shipments/{shipment_id}/receive` | `receive_shipment` | Receive shipment |
| **GET** | `/api/v1/branches/transit/statistics` | `get_transit_statistics` | Get transit statistics |
| **GET** | `/api/v1/branches/{branch_id}/statistics` | `get_branch_statistics` | Get branch statistics |
| **GET** | `/api/v1/branches/systems/{system_id}/statistics` | `get_system_statistics` | Get system statistics |
| **GET** | `/api/v1/branches/systems/{system_id}/comparison` | `get_branch_comparison` | Get branch comparison |
| **GET** | `/api/v1/branches/systems/{system_id}/circulation-trend` | `get_circulation_trend` | Get circulation trend |
| **GET** | `/api/v1/branches/{branch_id}/circulation-trend` | `get_branch_circulation_trend` | Get branch circulation trend |
| **GET** | `/api/v1/branches/{branch_id}/items` | `assign_item_to_branch` | Assign item to branch |
| **POST** | `/api/v1/branches/{branch_id}/items` | `assign_item_to_branch` | Assign item to branch |
| **GET** | `/api/v1/branches/{branch_id}/inventory` | `get_branch_inventory` | Get all items currently at a branch. |
| **GET** | `/api/v1/branches/{branch_id}/items-away` | `get_items_away_from_home` | Get items belonging to this branch but currently elsewhere. |
| **POST** | `/api/v1/branches/{branch_id}/closures/close-today` | `close_today` | Close today |
| **GET** | `/api/v1/branches/{branch_id}/closures/{closure_id}/status` | `get_closure_status` | Get closure status |
| **GET** | `/api/v1/branches/{branch_id}/closures/{closure_id}/completion` | `get_closure_completion` | Get closure completion |
| **GET** | `/api/v1/branches/{branch_id}/closures/{closure_id}/affected-patrons` | `get_patrons_with_holds` | Get patrons with holds |
| **GET** | `/api/v1/branches/{branch_id}/closures/{closure_id}/affected-events` | `get_affected_events` | Get affected events |
| **GET** | `/api/v1/branches/{branch_id}/closures/{closure_id}/staff-notifications` | `get_staff_notification_list` | Get staff notification list |
| **PATCH** | `/api/v1/branches/{branch_id}/closures/{closure_id}/external-services` | `update_external_services` | Update external services |
| **POST** | `/api/v1/branches/{branch_id}/closures/{closure_id}/notify-partners` | `notify_partners` | Notify partners |
| **POST** | `/api/v1/branches/{branch_id}/closures/{closure_id}/schedule-reopening` | `schedule_reopening` | Schedule reopening |
| **GET** | `/api/v1/branches/{branch_id}/closures/active` | `get_active_closures` | Get all currently active closures for a branch. |
| **GET** | `/api/v1/makerspace/resources` | `list_resources` | List resources |
| **GET** | `/api/v1/makerspace/resources/{resource_id}` | `get_resource` | Get resource |
| **GET** | `/api/v1/makerspace/resources/{resource_id}/availability` | `get_resource_availability` | Get resource availability |
| **GET** | `/api/v1/makerspace/resource-types` | `list_resource_types` | Get all available resource types. |
| **GET** | `/api/v1/makerspace/certifications/types` | `list_certification_types` | List all available certification types. |
| **GET** | `/api/v1/makerspace/certifications/types/{type_id}` | `get_certification_type` | Get certification type |
| **GET** | `/api/v1/makerspace/my/certifications` | `get_my_certifications` | Get my certifications |
| **POST** | `/api/v1/makerspace/certifications/enroll/{type_id}` | `enroll_in_certification` | Enroll in certification |
| **POST** | `/api/v1/makerspace/certifications/{certification_id}/complete-training` | `complete_training` | Complete training |
| **POST** | `/api/v1/makerspace/certifications/{certification_id}/submit-quiz` | `submit_quiz` | Submit quiz |
| **GET** | `/api/v1/makerspace/my/reservations` | `get_my_reservations` | Get my reservations |
| **POST** | `/api/v1/makerspace/reservations` | `create_reservation` | Create reservation |
| **GET** | `/api/v1/makerspace/reservations/{reservation_id}` | `get_reservation` | Get reservation |
| **DELETE** | `/api/v1/makerspace/reservations/{reservation_id}` | `cancel_reservation` | Cancel reservation |
| **GET** | `/api/v1/makerspace/my/jobs` | `get_my_jobs` | Get my jobs |
| **POST** | `/api/v1/makerspace/jobs` | `submit_job` | Submit job |
| **POST** | `/api/v1/makerspace/jobs/upload` | `upload_job_file` | Upload job file |
| **GET** | `/api/v1/makerspace/jobs/{job_id}` | `get_job` | Get job |
| **GET** | `/api/v1/makerspace/jobs/number/{job_number}` | `get_job_by_number` | Get job by number |
| **DELETE** | `/api/v1/makerspace/jobs/{job_id}` | `cancel_job` | Cancel job |
| **POST** | `/api/v1/makerspace/calculate-cost` | `calculate_cost` | Calculate cost |
| **GET** | `/api/v1/makerspace/queue` | `get_queue_status` | Get queue status |
| **GET** | `/api/v1/makerspace/resources/{resource_id}/operating-hours` | `get_resource_operating_hours` | Get resource operating hours |
| **GET** | `/api/v1/makerspace/resources/{resource_id}/dynamic-availability` | `get_dynamic_availability` | Get dynamic availability |
| **GET** | `/api/v1/makerspace/my/waitlist` | `get_my_waitlist_entries` | Get my waitlist entries |
| **GET** | `/api/v1/makerspace/waitlist` | `join_waitlist` | Join waitlist |
| **POST** | `/api/v1/makerspace/waitlist` | `join_waitlist` | Join waitlist |
| **GET** | `/api/v1/makerspace/waitlist/{waitlist_id}/position` | `get_waitlist_position` | Get waitlist position |
| **GET** | `/api/v1/makerspace/waitlist/{waitlist_id}` | `leave_waitlist` | Leave waitlist |
| **DELETE** | `/api/v1/makerspace/waitlist/{waitlist_id}` | `leave_waitlist` | Leave waitlist |
| **GET** | `/api/v1/makerspace/workshops` | `list_workshops` | List workshops |
| **GET** | `/api/v1/makerspace/workshops/{workshop_id}` | `get_workshop` | Get workshop |
| **GET** | `/api/v1/makerspace/workshops/{workshop_id}/register` | `register_for_workshop` | Register for workshop |
| **POST** | `/api/v1/makerspace/workshops/{workshop_id}/register` | `register_for_workshop` | Register for workshop |
| **GET** | `/api/v1/makerspace/my/workshops` | `get_my_workshop_registrations` | Get my workshop registrations |
| **GET** | `/api/v1/makerspace/workshops/{workshop_id}/registration` | `cancel_workshop_registration` | Cancel workshop registration |
| **DELETE** | `/api/v1/makerspace/workshops/{workshop_id}/registration` | `cancel_workshop_registration` | Cancel workshop registration |
| **POST** | `/api/v1/makerspace/calculate-cost` | `calculate_cost` | Calculate cost |
| **POST** | `/api/v1/makerspace/certifications/enroll/{type_id}` | `enroll_certification` | Enroll certification |
| **POST** | `/api/v1/makerspace/certifications/{certification_id}/complete-training` | `complete_training` | Complete training |
| **POST** | `/api/v1/makerspace/certifications/{certification_id}/submit-quiz` | `submit_quiz` | Submit quiz |
| **GET** | `/api/v1/rooms` | `list_rooms` | List rooms |
| **GET** | `/api/v1/rooms/room-types` | `list_room_types` | Get all available room types with descriptions. |
| **GET** | `/api/v1/rooms/equipment` | `list_equipment` | Get all available equipment add-ons. |
| **GET** | `/api/v1/rooms/amenities` | `list_amenities` | Get all unique amenities across active rooms. |
| **GET** | `/api/v1/rooms/{room_id}` | `get_room` | Get room |
| **GET** | `/api/v1/rooms/{room_id}/availability` | `get_room_availability` | Get room availability |
| **GET** | `/api/v1/rooms/{room_id}/availability/week` | `get_room_availability_week` | Get room availability week |
| **GET** | `/api/v1/rooms/availability/multi` | `get_multi_room_availability` | Get multi room availability |
| **GET** | `/api/v1/rooms/{room_id}/reservations` | `create_reservation` | Create reservation |
| **POST** | `/api/v1/rooms/{room_id}/reservations` | `create_reservation` | Create reservation |
| **GET** | `/api/v1/rooms/my/reservations` | `get_my_reservations` | Get my reservations |
| **GET** | `/api/v1/rooms/my/reservations/{reservation_id}` | `get_my_reservation` | Get my reservation |
| **PUT** | `/api/v1/rooms/my/reservations/{reservation_id}` | `update_my_reservation` | Update my reservation |
| **DELETE** | `/api/v1/rooms/my/reservations/{reservation_id}` | `cancel_my_reservation` | Cancel my reservation |
| **GET** | `/api/v1/rooms/my/reservations/{reservation_id}/check-in` | `check_in_to_reservation` | Check in to reservation |
| **POST** | `/api/v1/rooms/my/reservations/{reservation_id}/check-in` | `check_in_to_reservation` | Check in to reservation |
| **POST** | `/api/v1/rooms/waitlist` | `join_waitlist` | Join waitlist |
| **GET** | `/api/v1/rooms/my/waitlist` | `get_my_waitlist` | Get my waitlist |
| **DELETE** | `/api/v1/rooms/my/waitlist/{waitlist_id}` | `remove_from_waitlist` | Remove from waitlist |
| **GET** | `/api/v1/rooms/{room_id}/availability/range` | `get_room_availability_range` | Get room availability range |
| **GET** | `/api/v1/walk-in/rooms/available` | `get_available_walkin_rooms_endpoint` | Get all rooms currently available for walk-in booking. |
| **POST** | `/api/v1/walk-in/reservations` | `create_walkin_reservation_endpoint` | Create walkin reservation endpoint |
| **POST** | `/api/v1/walk-in/reservations/{reservation_id}/release-early` | `release_room_early_endpoint` | Release room early endpoint |
| **POST** | `/api/v1/walk-in/reservations/{reservation_id}/extend` | `extend_reservation_endpoint` | Extend reservation endpoint |
| **POST** | `/api/v1/walk-in/rooms/{room_id}/auto-release` | `auto_release_rooms_endpoint` | Auto release rooms endpoint |
| **POST** | `/api/v1/walk-in/sensor-reading` | `record_sensor_reading_endpoint` | Record an occupancy sensor reading for a room. |
| **GET** | `/api/v1/walk-in/queue-display/{room_id}` | `get_queue_display_endpoint` | Get queue display info for a specific room. |
| **GET** | `/api/v1/walk-in/entrance-display` | `get_entrance_display_endpoint` | Get entrance display endpoint |

*132 endpoint(s)*

---

## Computer Management

*Public computer session management*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/computers` | `list_computers` | List computers |
| **GET** | `/api/v1/computers/available` | `get_available_computers` | Get available computers |
| **POST** | `/api/v1/computers/reservations` | `create_reservation` | Create reservation |
| **POST** | `/api/v1/computers/reservations/book` | `book_reservation` | Book reservation |
| **GET** | `/api/v1/computers/reservations/mine` | `list_my_reservations` | List my reservations |
| **GET** | `/api/v1/computers/reservations/{reservation_id}` | `get_reservation` | Get reservation |
| **POST** | `/api/v1/computers/reservations/{reservation_id}/check-in` | `check_in` | Check in |
| **POST** | `/api/v1/computers/reservations/{reservation_id}/cancel` | `cancel_reservation` | Cancel reservation |
| **POST** | `/api/v1/computers/sessions/start` | `start_walk_in_session` | Start walk in session |
| **GET** | `/api/v1/computers/sessions/current` | `get_current_session` | Get the current patron's active computer session. |
| **POST** | `/api/v1/computers/sessions/extend` | `extend_current_session` | Extend current session |
| **POST** | `/api/v1/computers/sessions/end` | `end_current_session` | End the current patron's active session (logout). |
| **GET** | `/api/v1/computers/sessions/{session_id}` | `get_session` | Get details for an active session. |
| **POST** | `/api/v1/computers/sessions/{session_id}/end` | `end_session` | End session |
| **POST** | `/api/v1/computers/sessions/{session_id}/extend` | `request_extension` | Request extension |
| **POST** | `/api/v1/computers/extensions/{extension_id}/approve` | `approve_extension` | Approve extension |
| **POST** | `/api/v1/computers/guest-passes` | `create_guest_pass` | Create guest pass |
| **GET** | `/api/v1/computers/guest-passes/{pass_code}` | `validate_guest_pass` | Validate a guest pass code. |
| **POST** | `/api/v1/computers/waitlist` | `join_waitlist` | Join waitlist |
| **GET** | `/api/v1/computers/computers/{computer_id}/waitlist` | `get_waitlist` | Get the waitlist queue for a computer. |
| **GET** | `/api/v1/computers/computers/{computer_id}/stats` | `get_computer_stats` | Get computer stats |
| **GET** | `/api/v1/computers/stats/system` | `get_system_stats` | Get system stats |
| **GET** | `/api/v1/computers/stations` | `list_stations` | List stations |
| **GET** | `/api/v1/computers/availability` | `get_availability_slots` | Get availability slots |
| **DELETE** | `/api/v1/computers/reservations/{reservation_id}` | `delete_reservation` | Delete reservation |
| **POST** | `/api/v1/computers/reservations/{reservation_id}/check-in/walk-in` | `check_in_reservation` | Check in reservation |
| **POST** | `/api/v1/computers/waitlist/join` | `join_computer_waitlist` | Join computer waitlist |
| **GET** | `/api/v1/computers/waitlist/position` | `get_waitlist_position` | Get waitlist position |
| **GET** | `/api/v1/computers/{computer_id}` | `get_computer` | Get details for a specific computer. |
| **GET** | `/api/v1/computers/{computer_id}/availability` | `check_computer_availability` | Check computer availability |

*30 endpoint(s)*

---

## User Content

*Announcements, book clubs, favorites, reading, reviews, social sharing, and storytime*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/announcements` | `list_announcements` | List announcements |
| **GET** | `/api/v1/announcements/{announcement_id}` | `get_announcement` | Get a single announcement by ID |
| **POST** | `/api/v1/announcements/admin/announcements` | `create_announcement` | Create announcement |
| **PUT** | `/api/v1/announcements/admin/announcements/{announcement_id}` | `update_announcement` | Update announcement |
| **DELETE** | `/api/v1/announcements/admin/announcements/{announcement_id}` | `delete_announcement` | Delete announcement |
| **PATCH** | `/api/v1/announcements/admin/announcements/{announcement_id}/toggle` | `toggle_announcement` | Toggle announcement |
| **GET** | `/api/v1/announcements/admin/announcements/stats/summary` | `get_announcement_stats` | Get announcement statistics (admin only) |
| **POST** | `/api/v1/book-clubs/` | `create_book_club` | Create book club |
| **GET** | `/api/v1/book-clubs/` | `list_book_clubs` | List book clubs |
| **GET** | `/api/v1/book-clubs/{club_id}` | `get_book_club` | Get book club details. |
| **PATCH** | `/api/v1/book-clubs/{club_id}` | `update_book_club` | Update book club |
| **POST** | `/api/v1/book-clubs/{club_id}/members` | `add_club_member` | Add club member |
| **GET** | `/api/v1/book-clubs/{club_id}/members` | `list_club_members` | List club members. |
| **POST** | `/api/v1/book-clubs/{club_id}/kits` | `create_kit` | Create kit |
| **GET** | `/api/v1/book-clubs/{club_id}/kits` | `list_club_kits` | List kits for a club. |
| **GET** | `/api/v1/book-clubs/kits/{kit_id}/availability` | `get_kit_availability` | Get kit availability. |
| **GET** | `/api/v1/book-clubs/kits/{kit_id}/calendar` | `get_kit_calendar` | Get kit calendar |
| **POST** | `/api/v1/book-clubs/kits/{kit_id}/checkout` | `checkout_kit` | Checkout kit |
| **POST** | `/api/v1/book-clubs/checkouts/{checkout_id}/return` | `return_kit` | Return a kit. |
| **POST** | `/api/v1/book-clubs/guides` | `create_discussion_guide` | Create discussion guide |
| **GET** | `/api/v1/book-clubs/guides/{guide_id}` | `get_discussion_guide` | Get discussion guide. |
| **POST** | `/api/v1/book-clubs/kits/{kit_id}/holds` | `place_group_hold` | Place group hold |
| **GET** | `/api/v1/book-clubs/kits/{kit_id}/holds` | `get_kit_hold_queue` | Get hold queue for a kit. |
| **GET** | `/api/v1/book-clubs/popular-picks` | `get_popular_picks` | Get popular picks |
| **GET** | `/api/v1/book-clubs` | `list_book_clubs` | List book clubs |
| **GET** | `/api/v1/book-clubs/{club_id}` | `get_book_club` | Get book club details. |
| **POST** | `/api/v1/book-clubs/{club_id}/join` | `join_book_club` | Join a book club. |
| **DELETE** | `/api/v1/book-clubs/{club_id}/leave` | `leave_book_club` | Leave a book club. |
| **GET** | `/api/v1/book-clubs/{club_id}/meetings/{meeting_id}/discussions` | `list_discussions` | List discussion threads for a meeting. |
| **POST** | `/api/v1/book-clubs/{club_id}/meetings/{meeting_id}/discussions` | `create_discussion` | Create discussion |
| **GET** | `/api/v1/book-clubs/{club_id}/discussions/{discussion_id}/replies` | `list_replies` | List replies for a discussion. |
| **POST** | `/api/v1/book-clubs/{club_id}/discussions/{discussion_id}/replies` | `create_reply` | Create reply |
| **GET** | `/api/v1/favorites` | `get_my_favorites` | Get my favorites |
| **POST** | `/api/v1/favorites` | `add_favorite` | Add favorite |
| **DELETE** | `/api/v1/favorites/{catalog_item_id}` | `remove_favorite` | Remove favorite |
| **GET** | `/api/v1/lists` | `get_my_lists` | Get current user's reading lists with item counts. |
| **POST** | `/api/v1/lists` | `create_list` | Create list |
| **GET** | `/api/v1/lists/{list_id}` | `get_list` | Get list |
| **PATCH** | `/api/v1/lists/{list_id}` | `update_list` | Update list |
| **DELETE** | `/api/v1/lists/{list_id}` | `delete_list` | Delete list |
| **POST** | `/api/v1/lists/{list_id}/share/generate-token` | `generate_share_token_endpoint` | Generate share token endpoint |
| **GET** | `/api/v1/reading-lists/share/{token}` | `get_shared_reading_list` | Get a publicly shared reading list by token (no authentication required). |
| **POST** | `/api/v1/lists/{list_id}/items` | `add_to_list` | Add to list |
| **DELETE** | `/api/v1/lists/{list_id}/items/{catalog_item_id}` | `remove_from_list` | Remove from list |
| **GET** | `/api/v1/reading/balance` | `get_reading_balance` | Get current user's reading minutes balance. |
| **POST** | `/api/v1/reading/log` | `submit_reading_log` | Submit reading log |
| **GET** | `/api/v1/reading/logs` | `get_my_reading_logs` | Get my reading logs |
| **GET** | `/api/v1/reading/my-stats` | `get_my_reading_stats` | Get current user's gamification stats. |
| **GET** | `/api/v1/reading/achievements` | `get_achievements` | Get all reading badges with earned status. |
| **GET** | `/api/v1/reading/community` | `get_community_stats` | Get collective reading stats (non-competitive). |
| **GET** | `/api/v1/reading/leaderboard` | `get_reading_leaderboard` | Get reading leaderboard |
| **POST** | `/api/v1/reading/export` | `create_reading_export` | Create reading export |
| **GET** | `/api/v1/reading/verify/{code}` | `verify_reading_report` | Public endpoint for teachers to verify a reading report. |
| **GET** | `/api/v1/reading/pending` | `get_pending_logs` | Get pending logs |
| **GET** | `/api/v1/reading/{log_id}/review` | `review_reading_log` | Review reading log |
| **POST** | `/api/v1/reading/{log_id}/review` | `review_reading_log` | Review reading log |
| **GET** | `/api/v1/reading/stats` | `get_program_stats` | Get Read to Reduce program statistics for staff. |
| **GET** | `/api/v1/reading/log` | `get_log` | Get /log information. |
| **POST** | `/api/v1/review-responses/event/{review_id}` | `create_event_review_response` | Create event review response |
| **GET** | `/api/v1/review-responses/event/{review_id}` | `get_event_review_responses` | Get event review responses |
| **PUT** | `/api/v1/review-responses/event-response/{response_id}` | `update_event_review_response` | Update event review response |
| **DELETE** | `/api/v1/review-responses/event-response/{response_id}` | `delete_event_review_response` | Delete event review response |
| **POST** | `/api/v1/review-responses/event-response/{response_id}/approve` | `approve_event_review_response` | Approve event review response |
| **POST** | `/api/v1/review-responses/strain/{review_id}` | `create_strain_review_response` | Create strain review response |
| **GET** | `/api/v1/review-responses/strain/{review_id}` | `get_strain_review_responses` | Get strain review responses |
| **PUT** | `/api/v1/review-responses/strain-response/{response_id}` | `update_strain_review_response` | Update strain review response |
| **GET** | `/api/v1/review-responses/strain-response/{response_id}` | `delete_strain_review_response` | Delete strain review response |
| **DELETE** | `/api/v1/review-responses/strain-response/{response_id}` | `delete_strain_review_response` | Delete strain review response |
| **GET** | `/api/v1/review-responses/strain-response/{response_id}/approve` | `approve_strain_review_response` | Approve strain review response |
| **POST** | `/api/v1/review-responses/strain-response/{response_id}/approve` | `approve_strain_review_response` | Approve strain review response |
| **POST** | `/api/v1/review-responses/indie-ebook/{borrow_id}` | `create_indie_ebook_review_response` | Create indie ebook review response |
| **GET** | `/api/v1/review-responses/indie-ebook/{borrow_id}` | `get_indie_ebook_review_responses` | Get indie ebook review responses |
| **PUT** | `/api/v1/review-responses/indie-ebook-response/{response_id}` | `update_indie_ebook_review_response` | Update indie ebook review response |
| **DELETE** | `/api/v1/review-responses/indie-ebook-response/{response_id}` | `delete_indie_ebook_review_response` | Delete indie ebook review response |
| **POST** | `/api/v1/review-responses/indie-ebook-response/{response_id}/approve` | `approve_indie_ebook_review_response` | Approve indie ebook review response |
| **GET** | `/api/v1/sharing/config` | `get_sharing_config` | Get sharing config |
| **PUT** | `/api/v1/sharing/config` | `update_sharing_config` | Update sharing config |
| **GET** | `/api/v1/sharing/track` | `track_share` | Track share |
| **POST** | `/api/v1/sharing/track` | `track_share` | Track share |
| **GET** | `/api/v1/sharing/stats/{resource_type}/{resource_id}` | `get_share_stats` | Get share stats |
| **GET** | `/api/v1/sharing/stats` | `get_aggregate_share_stats` | Get aggregate share stats |
| **GET** | `/api/v1/sharing/analytics/top-shared` | `get_top_shared_resources` | Get top shared resources |
| **GET** | `/api/v1/sharing/analytics/platform-breakdown` | `get_platform_breakdown` | Get platform breakdown |
| **GET** | `/api/v1/sharing/user/share-history` | `get_user_share_history` | Get user share history |
| **POST** | `/api/v1/storytime/series` | `create_storytime_series` | Create storytime series |
| **GET** | `/api/v1/storytime/series` | `list_storytime_series` | List storytime series |
| **GET** | `/api/v1/storytime/series/{series_id}` | `get_storytime_series` | Get storytime series |
| **PATCH** | `/api/v1/storytime/series/{series_id}` | `update_storytime_series` | Update storytime series |
| **DELETE** | `/api/v1/storytime/series/{series_id}` | `delete_storytime_series` | Delete storytime series |
| **POST** | `/api/v1/storytime/sessions` | `create_storytime_session` | Create storytime session |
| **GET** | `/api/v1/storytime/sessions` | `list_storytime_sessions` | List storytime sessions |
| **GET** | `/api/v1/storytime/sessions/{session_id}` | `get_storytime_session` | Get storytime session |
| **PATCH** | `/api/v1/storytime/sessions/{session_id}` | `update_storytime_session` | Update storytime session |
| **POST** | `/api/v1/storytime/attendance` | `record_attendance` | Record attendance |
| **GET** | `/api/v1/storytime/attendance/{session_id}` | `get_session_attendance` | Get session attendance |
| **GET** | `/api/v1/storytime/repeat-attendees` | `list_repeat_attendees` | List repeat attendees |
| **POST** | `/api/v1/storytime/themes` | `create_theme` | Create theme |
| **GET** | `/api/v1/storytime/themes` | `list_themes` | List themes |
| **GET** | `/api/v1/storytime/themes/{theme_id}` | `get_theme` | Get theme |
| **PATCH** | `/api/v1/storytime/themes/{theme_id}` | `update_theme` | Update theme |
| **POST** | `/api/v1/storytime/books` | `create_book` | Create book |
| **GET** | `/api/v1/storytime/books` | `list_books` | List books |
| **GET** | `/api/v1/storytime/books/{book_id}` | `get_book` | Get book |
| **POST** | `/api/v1/storytime/songs` | `create_song` | Create song |
| **GET** | `/api/v1/storytime/songs` | `list_songs` | List songs |
| **POST** | `/api/v1/storytime/rhymes` | `create_rhyme` | Create rhyme |
| **GET** | `/api/v1/storytime/rhymes` | `list_rhymes` | List rhymes |
| **POST** | `/api/v1/storytime/crafts` | `create_craft` | Create craft |
| **GET** | `/api/v1/storytime/crafts` | `list_crafts` | List crafts |
| **POST** | `/api/v1/storytime/craft-supplies` | `create_craft_supply` | Create craft supply |
| **GET** | `/api/v1/storytime/craft-supplies` | `list_craft_supplies` | List craft supplies |
| **GET** | `/api/v1/storytime/craft-supplies/low-stock` | `get_low_stock_supplies` | Get craft supplies that are low in stock. |
| **POST** | `/api/v1/storytime/caregiver-contacts` | `create_caregiver_contact` | Create caregiver contact |
| **GET** | `/api/v1/storytime/caregiver-contacts` | `list_caregiver_contacts` | List caregiver contacts |
| **PATCH** | `/api/v1/storytime/caregiver-contacts/{contact_id}` | `update_caregiver_contact` | Update caregiver contact |
| **POST** | `/api/v1/storytime/caregiver-communications` | `create_communication` | Create communication |
| **GET** | `/api/v1/storytime/caregiver-communications` | `list_communications` | List communications |
| **POST** | `/api/v1/storytime/sub-leaders` | `create_sub_leader` | Create sub leader |
| **GET** | `/api/v1/storytime/sub-leaders` | `list_sub_leaders` | List sub leaders |
| **PATCH** | `/api/v1/storytime/sub-leaders/{leader_id}` | `update_sub_leader` | Update sub leader |
| **POST** | `/api/v1/storytime/sub-leader-assignments` | `create_assignment` | Create assignment |
| **GET** | `/api/v1/storytime/sub-leader-assignments/{session_id}` | `get_session_assignments` | Get session assignments |
| **POST** | `/api/v1/storytime/annual-plans` | `create_annual_plan` | Create annual plan |
| **GET** | `/api/v1/storytime/annual-plans/{year}` | `get_annual_plan` | Get annual plan |
| **POST** | `/api/v1/storytime/monthly-plans` | `create_monthly_plan` | Create monthly plan |
| **GET** | `/api/v1/storytime/monthly-plans` | `list_monthly_plans` | List monthly plans |
| **POST** | `/api/v1/storytime/weather-alerts` | `create_weather_alert` | Create weather alert |
| **GET** | `/api/v1/storytime/weather-alerts` | `list_weather_alerts` | List weather alerts |
| **POST** | `/api/v1/storytime/weather-alerts/{alert_id}/apply-cancellations` | `apply_weather_cancellations` | Apply weather cancellations |
| **GET** | `/api/v1/storytime/dashboard/summary` | `get_storytime_dashboard` | Get storytime program dashboard summary. |

*130 endpoint(s)*

---

## Advanced Analytics & AI

*Admin analytics and AI tools*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/admin/analytics/sharing-dashboard` | `get_sharing_dashboard` | Get sharing dashboard |
| **GET** | `/api/v1/ai-tools` | `list_ai_tools` | List ai tools |
| **GET** | `/api/v1/ai-tools/{tool_id}` | `get_ai_tool` | Get ai tool |
| **GET** | `/api/v1/ai-tools/{tool_id}/chat` | `chat_with_ai_tool` | Chat with ai tool |
| **POST** | `/api/v1/ai-tools/{tool_id}/chat` | `chat_with_ai_tool` | Chat with ai tool |
| **POST** | `/api/v1/ai-tools/admin/tools` | `create_ai_tool` | Create ai tool |
| **GET** | `/api/v1/ai-tools/admin/tools/{tool_id}` | `get_ai_tool` | Get ai tool |
| **PUT** | `/api/v1/ai-tools/admin/tools/{tool_id}` | `update_ai_tool` | Update ai tool |
| **DELETE** | `/api/v1/ai-tools/admin/tools/{tool_id}` | `delete_ai_tool` | Delete ai tool |
| **GET** | `/api/v1/ai-tools/admin/tools/stats/summary` | `get_tools_stats` | Get AI tools usage statistics (admin only) |

*10 endpoint(s)*

---

## Indie Author Platform

*Indie author dashboard, catalog, discovery, analytics, and reading lists*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/indie/author/dashboard` | `get_author_dashboard` | Get author dashboard |
| **GET** | `/api/v1/indie/author/settings` | `get_payout_settings` | Get author's payout settings and preferences. |
| **POST** | `/api/v1/indie/author/settings` | `update_payout_settings` | Update payout settings |
| **GET** | `/api/v1/indie/author/payouts` | `get_payout_history` | Get payout history |
| **GET** | `/api/v1/indie/author/payouts/{payout_id}` | `get_payout_detail` | Get payout detail |
| **GET** | `/api/v1/indie/author/earnings/monthly` | `get_monthly_earnings_report` | Get monthly earnings report |
| **GET** | `/api/v1/indie/authors/register` | `get_registration_info` | Get registration info |
| **POST** | `/api/v1/indie/authors/register` | `register_as_author` | Register as author |
| **GET** | `/api/v1/indie/authors/me` | `get_my_author_profile` | Get current user's author profile. |
| **PATCH** | `/api/v1/indie/authors/me` | `update_my_author_profile` | Update my author profile |
| **GET** | `/api/v1/indie/authors/me/dashboard` | `get_author_dashboard` | Get dashboard statistics for the author. |
| **GET** | `/api/v1/indie/catalog` | `browse_indie_catalog` | Browse indie catalog |
| **GET** | `/api/v1/indie/catalog/{ebook_id}` | `get_catalog_ebook` | Get details of a specific ebook in the catalog. |
| **GET** | `/api/v1/indie/authors/{author_id}` | `get_author_public_profile` | Get public profile of an author. |
| **GET** | `/api/v1/indie/catalog/{ebook_id}/recommendations` | `get_ebook_recommendations` | Get ebook recommendations |
| **GET** | `/api/v1/indie/trending` | `get_trending_ebooks` | Get trending ebooks |
| **GET** | `/api/v1/indie/cache/metrics` | `get_cache_metrics` | Get cache metrics |
| **GET** | `/api/v1/indie/public/book/{slug}` | `get_book_detail` | Get book detail |
| **GET** | `/api/v1/indie/public/book/{slug}/recommendations` | `get_book_recommendations` | Get book recommendations |
| **GET** | `/api/v1/indie/public/author/{slug}` | `get_author_profile` | Get author profile |
| **GET** | `/api/v1/indie/public/author/{slug}/books` | `get_author_books` | Get author books |
| **GET** | `/api/v1/indie/public/discover` | `get_discovery_page` | Get discovery page |
| **GET** | `/api/v1/indie/public/genre/{genre}` | `get_genre_page` | Get genre page |
| **GET** | `/api/v1/indie/public/genres` | `list_genres` | List all genres with book counts |
| **GET** | `/api/v1/indie/public/collections` | `list_collections` | List public curated collections |
| **GET** | `/api/v1/indie/public/collection/{slug}` | `get_collection` | Get collection |
| **GET** | `/api/v1/indie/public/feed` | `get_discovery_feed` | Get discovery feed |
| **GET** | `/api/v1/indie/public/feed.rss` | `get_rss_feed` | Get rss feed |
| **GET** | `/api/v1/indie/public/feed.atom` | `get_atom_feed` | Get atom feed |
| **GET** | `/api/v1/indie/public/embed/book/{book_id}` | `get_book_embed_widget` | Get book embed widget |
| **GET** | `/api/v1/indie/public/embed/author/{author_id}` | `get_author_embed_widget` | Get author embed widget |
| **GET** | `/api/v1/indie/public/sitemap.xml` | `get_sitemap` | Get sitemap |
| **GET** | `/api/v1/indie/public/collections` | `list_collections` | List public curated collections |
| **GET** | `/api/v1/indie/public/collection/{slug}` | `get_collection` | Get collection |
| **GET** | `/api/v1/indie/public/feed` | `get_discovery_feed` | Get discovery feed |
| **GET** | `/api/v1/indie/public/feed.rss` | `get_rss_feed` | Get rss feed |
| **GET** | `/api/v1/indie/public/feed.atom` | `get_atom_feed` | Get atom feed |
| **GET** | `/api/v1/indie/public/embed/book/{book_id}` | `get_book_embed_widget` | Get book embed widget |
| **GET** | `/api/v1/indie/public/embed/author/{author_id}` | `get_author_embed_widget` | Get author embed widget |
| **GET** | `/api/v1/indie/public/book/{slug}` | `get_book_detail` | Get full book details for SEO-friendly public page. |
| **GET** | `/api/v1/indie/public/book/{slug}/reviews` | `get_book_reviews` | Get book reviews |
| **GET** | `/api/v1/indie/public/book/{slug}/recommendations` | `get_book_recommendations` | Get book recommendations |
| **GET** | `/api/v1/indie/public/author/{slug}` | `get_author_profile` | Get full author profile for SEO-friendly public page. |
| **GET** | `/api/v1/indie/public/author/{slug}/books` | `get_author_books` | Get author books |
| **GET** | `/api/v1/indie/public/discover` | `get_discovery_page` | Get discovery landing page data with featured, trending, and new arrivals. |
| **GET** | `/api/v1/indie/public/genre/{genre}` | `get_genre_page` | Get genre page |
| **GET** | `/api/v1/indie/public/genres` | `list_genres` | List all genres with book counts |
| **GET** | `/api/v1/indie/public/sitemap.xml` | `get_sitemap` | Generate sitemap for all public indie pages. |
| **GET** | `/api/v1/indie-lists` | `get_my_indie_lists` | Get current user's indie reading lists with item counts and privacy status. |
| **POST** | `/api/v1/indie-lists` | `create_indie_list` | Create indie list |
| **GET** | `/api/v1/indie-lists/{list_id}` | `get_indie_list` | Get indie list |
| **PATCH** | `/api/v1/indie-lists/{list_id}` | `update_indie_list` | Update indie list |
| **DELETE** | `/api/v1/indie-lists/{list_id}` | `delete_indie_list` | Delete indie list |
| **POST** | `/api/v1/indie-lists/{list_id}/items` | `add_to_indie_list` | Add to indie list |
| **DELETE** | `/api/v1/indie-lists/{list_id}/items/{ebook_id}` | `remove_from_indie_list` | Remove from indie list |
| **POST** | `/api/v1/indie/tax/verify-tax-id` | `verify_tax_id` | Verify tax id |
| **POST** | `/api/v1/indie/tax/sign-w9` | `sign_w9_form` | Sign w9 form |
| **GET** | `/api/v1/indie/tax/compliance-status` | `get_compliance_status` | Get compliance status |
| **GET** | `/api/v1/indie/tax/1099-status` | `get_1099_status` | Get 1099 status |
| **GET** | `/api/v1/indie/admin/1099-report` | `generate_1099_report` | Generate 1099 report |
| **POST** | `/api/v1/indie/admin/backup-withholding/enable` | `enable_backup_withholding` | Enable backup withholding |
| **POST** | `/api/v1/indie/admin/backup-withholding/disable` | `disable_backup_withholding` | Disable backup withholding |
| **GET** | `/api/v1/indie/analytics/dashboard` | `get_author_dashboard` | Get author dashboard |
| **PUT** | `/api/v1/indie/analytics/dashboard/config` | `update_dashboard_config` | Update dashboard config |
| **GET** | `/api/v1/indie/analytics/metrics` | `get_author_metrics` | Get author metrics |
| **GET** | `/api/v1/indie/analytics/books/{ebook_id}/analytics` | `get_book_analytics` | Get book analytics |
| **GET** | `/api/v1/indie/analytics/books/compare` | `compare_books_performance` | Compare books performance |
| **GET** | `/api/v1/indie/analytics/performance/{ebook_id}` | `get_content_performance` | Get content performance |
| **GET** | `/api/v1/indie/analytics/audience/demographics` | `get_audience_demographics` | Get audience demographics |
| **GET** | `/api/v1/indie/analytics/genre/analysis` | `get_genre_analysis` | Get genre analysis |
| **GET** | `/api/v1/indie/analytics/insights/retention` | `get_retention_insights` | Get retention insights |
| **GET** | `/api/v1/indie/analytics/insights/trending` | `get_trending_insights` | Get trending insights |
| **POST** | `/api/v1/indie/analytics/reports` | `create_analytics_report` | Create analytics report |
| **GET** | `/api/v1/indie/analytics/reports` | `list_analytics_reports` | List analytics reports |
| **GET** | `/api/v1/indie/analytics/reports/{report_id}` | `get_report_status` | Get report status |
| **GET** | `/api/v1/indie/analytics/reports/{report_id}/download` | `download_report` | Download report |
| **GET** | `/api/v1/indie/analytics/recommendations` | `get_recommendations` | Get recommendations |
| **POST** | `/api/v1/indie/analytics/recommendations/generate` | `generate_recommendations` | Generate recommendations |
| **PUT** | `/api/v1/indie/analytics/recommendations/{recommendation_id}/feedback` | `submit_recommendation_feedback` | Submit recommendation feedback |
| **DELETE** | `/api/v1/indie/analytics/recommendations/{recommendation_id}` | `dismiss_recommendation` | Dismiss recommendation |
| **GET** | `/api/v1/indie/analytics/export/data` | `export_raw_data` | Export raw data |

*81 endpoint(s)*

---

## Patron Services

*Patron communication, onboarding, notifications, reading insights, and meeting rooms*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/rooms` | `list_rooms` | List rooms |
| **GET** | `/api/v1/rooms/{room_id}/availability` | `get_room_availability` | Get room availability |
| **POST** | `/api/v1/rooms/bookings` | `create_booking` | Create booking |
| **GET** | `/api/v1/rooms/bookings` | `list_bookings` | List bookings |
| **DELETE** | `/api/v1/rooms/bookings/{booking_id}` | `cancel_booking` | Cancel booking |
| **GET** | `/api/v1/staff/rooms/bookings/pending` | `list_pending_bookings` | List pending bookings |
| **POST** | `/api/v1/staff/rooms/bookings/{booking_id}/approve` | `approve_booking` | Approve booking |
| **POST** | `/api/v1/staff/rooms/bookings/{booking_id}/deny` | `deny_booking` | Deny booking |
| **GET** | `/api/v1/notifications/preferences` | `get_notification_settings` | Get complete notification settings including preferences, digest, and quiet hours. |
| **PUT** | `/api/v1/notifications/preferences` | `update_notification_preferences` | Update notification preferences |
| **GET** | `/api/v1/notifications/digest-config` | `get_digest_config` | Get digest configuration. |
| **PUT** | `/api/v1/notifications/digest-config` | `update_digest_config` | Update digest config |
| **GET** | `/api/v1/notifications/quiet-hours` | `get_quiet_hours` | Get quiet hours configuration. |
| **PUT** | `/api/v1/notifications/quiet-hours` | `update_quiet_hours` | Update quiet hours |
| **GET** | `/api/v1/staff/patrons/{patron_id}/notes` | `get_patron_notes` | Get patron notes |
| **POST** | `/api/v1/staff/patrons/{patron_id}/notes` | `create_patron_note` | Create patron note |
| **PUT** | `/api/v1/staff/patrons/{patron_id}/notes/{note_id}` | `update_patron_note` | Update patron note |
| **DELETE** | `/api/v1/staff/patrons/{patron_id}/notes/{note_id}` | `delete_patron_note` | Delete patron note |
| **GET** | `/api/v1/staff/patrons/{patron_id}/notes/{note_id}/audit` | `get_note_audit_trail` | Get note audit trail |
| **GET** | `/api/v1/staff/patrons/{patron_id}/preferences` | `get_patron_preferences` | Get patron preferences |
| **PUT** | `/api/v1/staff/patrons/{patron_id}/preferences` | `update_patron_preferences` | Update patron preferences |
| **GET** | `/api/v1/staff/patrons/{patron_id}/messages` | `get_patron_messages` | Get patron messages |
| **POST** | `/api/v1/staff/patrons/{patron_id}/messages` | `send_patron_message` | Send patron message |
| **GET** | `/api/v1/patrons/me/onboarding-status` | `get_onboarding_status` | Get current patron's onboarding status and progress. |
| **PATCH** | `/api/v1/patrons/me/preferences` | `update_preferences` | Update preferences |
| **PATCH** | `/api/v1/patrons/me/home-branch` | `update_home_branch` | Update home branch |
| **POST** | `/api/v1/patrons/me/onboarding/step` | `complete_step` | Complete step |
| **POST** | `/api/v1/patrons/me/onboarding/skip` | `skip_onboarding` | Skip onboarding |
| **POST** | `/api/v1/patrons/me/onboarding/reset` | `reset_onboarding` | Reset onboarding so patron can redo the setup wizard. |
| **POST** | `/api/v1/patrons/me/onboarding/analytics` | `log_analytics_event` | Log analytics event |
| **GET** | `/api/v1/admin/onboarding/analytics` | `get_onboarding_analytics` | Get onboarding analytics summary (admin only). |
| **GET** | `/api/v1/reading/insights/summary` | `get_reading_summary` | Get reading summary statistics for the current patron. |
| **GET** | `/api/v1/reading/insights/genre-breakdown` | `get_genre_breakdown` | Get genre breakdown from checkout history. |
| **GET** | `/api/v1/reading/insights/velocity` | `get_reading_velocity` | Get monthly reading velocity. |
| **GET** | `/api/v1/reading/insights/heatmap` | `get_activity_heatmap` | Get daily activity heatmap for the specified year. |
| **GET** | `/api/v1/reading/insights/year-in-review` | `get_year_in_review` | Get compiled year-in-review data. |

*36 endpoint(s)*

---

## Patron Account

*Patron account, profile, preferences, and billing*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/patron/account` | `get_account_balance` | Get current patron's account balance and info. |
| **GET** | `/api/v1/patron/account/transactions` | `get_transactions` | Get transactions |
| **POST** | `/api/v1/patron/account/deposit` | `deposit_funds` | Deposit funds |
| **POST** | `/api/v1/staff/patron/{patron_id}/deposit` | `staff_deposit` | Staff deposit |
| **POST** | `/api/v1/staff/patron/{patron_id}/refund` | `staff_refund` | Staff refund |
| **GET** | `/api/v1/patron/preferences` | `get_my_preferences` | Get the current patron's accessibility preferences. |
| **PUT** | `/api/v1/patron/preferences` | `update_my_preferences` | Update my preferences |
| **GET** | `/api/v1/patron/preferences/{patron_id}` | `get_patron_preferences_staff` | Get patron preferences staff |
| **GET** | `/api/v1/patron/profile` | `get_my_profile` | Get the current patron's profile information. |
| **PUT** | `/api/v1/patron/profile` | `update_my_profile` | Update my profile |
| **POST** | `/api/v1/patron/profile/change-email` | `request_email_change` | Request email change |
| **GET** | `/api/v1/patron/profile/fines` | `get_my_fines` | Get my fines |
| **GET** | `/api/v1/patron/profile/fines/{fine_id}/payments` | `get_my_fine_payments` | Get my fine payments |

*13 endpoint(s)*

---

## Additional Staff

*Staff patron management, reports, rooms, training, genealogy research, and focus time*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/staff/focus-time/blocks` | `create_focus_block` | Create focus block |
| **GET** | `/api/v1/staff/focus-time/blocks` | `list_focus_blocks` | List focus blocks |
| **GET** | `/api/v1/staff/focus-time/blocks/{block_id}` | `get_focus_block` | Get focus block |
| **PATCH** | `/api/v1/staff/focus-time/blocks/{block_id}/cancel` | `cancel_focus_block` | Cancel focus block |
| **GET** | `/api/v1/staff/focus-time/approvals/pending` | `get_pending_approvals` | Get pending approvals |
| **POST** | `/api/v1/staff/focus-time/approvals/{approval_id}/approve` | `approve_focus_time` | Approve focus time |
| **POST** | `/api/v1/staff/focus-time/approvals/{approval_id}/reject` | `reject_focus_time` | Reject focus time |
| **POST** | `/api/v1/staff/focus-time/overrides` | `create_override` | Create override |
| **PATCH** | `/api/v1/staff/focus-time/overrides/{override_id}/resolve` | `resolve_override` | Resolve override |
| **GET** | `/api/v1/staff/focus-time/analytics` | `get_analytics` | Get analytics |
| **GET** | `/api/v1/staff/focus-time/settings` | `get_settings` | Get focus time settings for the organization |
| **GET** | `/api/v1/focus-time/status/{user_id}` | `get_user_focus_status` | Get user focus status |
| **POST** | `/api/v1/genealogy/research/projects` | `create_research_project` | Create research project |
| **GET** | `/api/v1/genealogy/research/projects` | `list_my_projects` | List my projects |
| **GET** | `/api/v1/genealogy/research/projects/public` | `list_public_projects` | List public projects |
| **GET** | `/api/v1/genealogy/research/projects/{project_id}` | `get_research_project` | Get research project |
| **PUT** | `/api/v1/genealogy/research/projects/{project_id}` | `update_research_project` | Update research project |
| **DELETE** | `/api/v1/genealogy/research/projects/{project_id}` | `delete_research_project` | Delete research project |
| **POST** | `/api/v1/genealogy/research/projects/{project_id}/collaborators` | `invite_collaborator` | Invite collaborator |
| **GET** | `/api/v1/genealogy/research/projects/{project_id}/collaborators` | `list_collaborators` | List collaborators |
| **PUT** | `/api/v1/genealogy/research/projects/{project_id}/collaborators/{user_id}` | `update_collaborator_role` | Update collaborator role |
| **DELETE** | `/api/v1/genealogy/research/projects/{project_id}/collaborators/{user_id}` | `remove_collaborator` | Remove collaborator |
| **POST** | `/api/v1/genealogy/research/projects/{project_id}/persons` | `create_person` | Create person |
| **GET** | `/api/v1/genealogy/research/projects/{project_id}/persons` | `list_persons` | List persons |
| **GET** | `/api/v1/genealogy/research/projects/{project_id}/persons/{person_id}` | `get_person` | Get person |
| **PUT** | `/api/v1/genealogy/research/projects/{project_id}/persons/{person_id}` | `update_person` | Update person |
| **DELETE** | `/api/v1/genealogy/research/projects/{project_id}/persons/{person_id}` | `delete_person` | Delete person |
| **POST** | `/api/v1/genealogy/research/projects/{project_id}/relationships` | `create_relationship` | Create relationship |
| **GET** | `/api/v1/genealogy/research/projects/{project_id}/persons/{person_id}/relationships` | `get_person_relationships` | Get person relationships |
| **DELETE** | `/api/v1/genealogy/research/projects/{project_id}/relationships/{relationship_id}` | `delete_relationship` | Delete relationship |
| **GET** | `/api/v1/genealogy/research/projects/{project_id}/tree` | `get_family_tree` | Get family tree |
| **POST** | `/api/v1/genealogy/research/projects/{project_id}/documents` | `create_document` | Create document |
| **GET** | `/api/v1/genealogy/research/projects/{project_id}/documents` | `list_documents` | List documents |
| **GET** | `/api/v1/genealogy/research/projects/{project_id}/documents/{document_id}` | `get_document` | Get document |
| **PUT** | `/api/v1/genealogy/research/projects/{project_id}/documents/{document_id}` | `update_document` | Update document |
| **POST** | `/api/v1/genealogy/research/projects/{project_id}/documents/{document_id}/ocr` | `process_document_ocr` | Process document ocr |
| **POST** | `/api/v1/genealogy/research/projects/{project_id}/document-links` | `link_person_to_document` | Link person to document |
| **POST** | `/api/v1/genealogy/research/projects/{project_id}/timeline-events` | `create_timeline_event` | Create timeline event |
| **GET** | `/api/v1/genealogy/research/projects/{project_id}/persons/{person_id}/timeline` | `get_person_timeline` | Get person timeline |
| **GET** | `/api/v1/genealogy/research/projects/{project_id}/family-timeline` | `get_family_timeline` | Get family timeline |
| **PUT** | `/api/v1/genealogy/research/projects/{project_id}/timeline-events/{event_id}` | `update_timeline_event` | Update timeline event |
| **DELETE** | `/api/v1/genealogy/research/projects/{project_id}/timeline-events/{event_id}` | `delete_timeline_event` | Delete timeline event |
| **POST** | `/api/v1/genealogy/research/projects/{project_id}/notes` | `create_research_note` | Create research note |
| **GET** | `/api/v1/genealogy/research/projects/{project_id}/notes` | `list_research_notes` | List research notes |
| **PUT** | `/api/v1/genealogy/research/projects/{project_id}/notes/{note_id}` | `update_research_note` | Update research note |
| **POST** | `/api/v1/genealogy/research/projects/{project_id}/record-links/analyze` | `analyze_record_links` | Analyze record links |
| **GET** | `/api/v1/genealogy/research/projects/{project_id}/record-links` | `list_record_links` | List record links |
| **PUT** | `/api/v1/genealogy/research/projects/{project_id}/record-links/{link_id}` | `review_record_link` | Review record link |
| **POST** | `/api/v1/genealogy/research/projects/{project_id}/dna-profiles` | `create_dna_profile` | Create dna profile |
| **GET** | `/api/v1/genealogy/research/projects/{project_id}/dna-profiles` | `list_dna_profiles` | List dna profiles |
| **POST** | `/api/v1/genealogy/research/projects/{project_id}/dna-matches` | `create_dna_match` | Create dna match |
| **GET** | `/api/v1/genealogy/research/projects/{project_id}/dna-profiles/{profile_id}/matches` | `get_dna_matches` | Get dna matches |
| **POST** | `/api/v1/genealogy/research/projects/{project_id}/guidance/generate` | `generate_research_guidance` | Generate research guidance |
| **GET** | `/api/v1/genealogy/research/projects/{project_id}/guidance` | `list_research_guidance` | List research guidance |
| **PUT** | `/api/v1/genealogy/research/projects/{project_id}/guidance/{suggestion_id}/dismiss` | `dismiss_guidance` | Dismiss guidance |
| **PUT** | `/api/v1/genealogy/research/projects/{project_id}/guidance/{suggestion_id}/complete` | `complete_guidance` | Complete guidance |
| **POST** | `/api/v1/genealogy/research/projects/{project_id}/external-references` | `create_external_reference` | Create external reference |
| **GET** | `/api/v1/genealogy/research/projects/{project_id}/persons/{person_id}/external-references` | `get_person_external_references` | Get person external references |
| **POST** | `/api/v1/genealogy/research/projects/{project_id}/search` | `search_project` | Search project |
| **GET** | `/api/v1/genealogy/research/projects/{project_id}/dashboard` | `get_project_dashboard` | Get project dashboard |
| **POST** | `/api/v1/onboarding` | `create_onboarding` | Create onboarding |
| **GET** | `/api/v1/onboarding/me` | `get_my_onboarding` | Get current user's onboarding record with all details. |
| **GET** | `/api/v1/onboarding/{onboarding_id}` | `get_onboarding` | Get onboarding |
| **PATCH** | `/api/v1/onboarding/{onboarding_id}` | `update_onboarding` | Update onboarding |
| **GET** | `/api/v1/onboarding` | `list_onboardings` | List onboardings |
| **GET** | `/api/v1/onboarding/progress/summary` | `get_progress_summary` | Get onboarding progress summary (staff only). |
| **POST** | `/api/v1/onboarding/{onboarding_id}/pre-arrival-checklist` | `create_checklist_item` | Create checklist item |
| **PATCH** | `/api/v1/onboarding/{onboarding_id}/pre-arrival-checklist/{item_id}` | `update_checklist_item` | Update checklist item |
| **POST** | `/api/v1/onboarding/{onboarding_id}/orientation` | `create_orientation_item` | Create orientation item |
| **PATCH** | `/api/v1/onboarding/{onboarding_id}/orientation/{item_id}` | `update_orientation_item` | Update orientation item |
| **POST** | `/api/v1/onboarding/training-modules` | `create_training_module` | Create training module |
| **POST** | `/api/v1/onboarding/{onboarding_id}/training-assignments` | `assign_training_module` | Assign training module |
| **PATCH** | `/api/v1/onboarding/{onboarding_id}/training-assignments/{assignment_id}` | `update_training_assignment` | Update training assignment |
| **POST** | `/api/v1/onboarding/policies` | `create_policy` | Create policy |
| **GET** | `/api/v1/onboarding/policies` | `list_policies` | List policies |
| **POST** | `/api/v1/onboarding/{onboarding_id}/acknowledge-policy` | `acknowledge_policy` | Acknowledge policy |
| **POST** | `/api/v1/onboarding/systems` | `create_system_access` | Create system access |
| **GET** | `/api/v1/onboarding/systems` | `list_systems` | List systems |
| **POST** | `/api/v1/onboarding/{onboarding_id}/request-access` | `request_system_access` | Request system access |
| **PATCH** | `/api/v1/onboarding/{onboarding_id}/system-access/{provisioning_id}` | `update_system_access` | Update system access |
| **POST** | `/api/v1/onboarding/{onboarding_id}/check-in-meetings` | `schedule_check_in_meeting` | Schedule check in meeting |
| **PATCH** | `/api/v1/onboarding/{onboarding_id}/check-in-meetings/{meeting_id}` | `complete_check_in_meeting` | Complete check in meeting |
| **POST** | `/api/v1/onboarding/{onboarding_id}/introduction-announcements` | `create_introduction_announcement` | Create introduction announcement |
| **GET** | `/api/v1/onboarding/{onboarding_id}/introduction-announcements` | `list_introduction_announcements` | List introduction announcements |
| **PATCH** | `/api/v1/onboarding/{onboarding_id}/introduction-announcements/{announcement_id}` | `update_introduction_announcement` | Update introduction announcement |
| **POST** | `/api/v1/onboarding/{onboarding_id}/feedback` | `create_feedback` | Create feedback |
| **GET** | `/api/v1/onboarding/config/periods` | `get_checkin_periods` | Get all available check-in meeting periods for form population. |
| **GET** | `/api/v1/onboarding/config/feedback-types` | `get_feedback_types` | Get all available feedback types for form population. |
| **GET** | `/api/v1/onboarding/config/checklist-categories` | `get_checklist_categories` | Get all available pre-arrival checklist categories for form population. |
| **GET** | `/api/v1/onboarding/config/follow-up-periods` | `get_follow_up_periods` | Get available follow-up period options for check-in meetings. |
| **GET** | `/api/v1/staff/command-search` | `command_search` | Unified search for the command palette. Searches patrons, catalog items, and pages. |
| **PUT** | `/api/v1/staff/patrons/{patron_id}/profile` | `staff_edit_patron_profile` | Staff edit patron profile |
| **GET** | `/api/v1/staff/patrons/{patron_id}/reading-minutes` | `staff_get_reading_minutes` | Staff get reading minutes |
| **POST** | `/api/v1/staff/patrons/{patron_id}/reading-minutes/add` | `staff_add_reading_minutes_owed` | Staff add reading minutes owed |
| **POST** | `/api/v1/staff/patrons/{patron_id}/reading-minutes/log` | `staff_log_reading_minutes` | Staff log reading minutes |
| **GET** | `/api/v1/staff/patrons/{patron_id}/reset-password` | `reset_patron_password` | Reset patron password |
| **POST** | `/api/v1/staff/patrons/{patron_id}/reset-password` | `reset_patron_password` | Reset patron password |
| **GET** | `/api/v1/staff/patrons/{patron_id}/password-info` | `get_patron_password_info` | Get patron password info |
| **GET** | `/api/v1/staff/patrons/{patron_id}/duplicates` | `find_duplicate_patrons` | Find duplicate patrons |
| **GET** | `/api/v1/staff/patrons/merge/preview` | `preview_patron_merge` | Preview patron merge |
| **POST** | `/api/v1/staff/patrons/merge/preview` | `preview_patron_merge` | Preview patron merge |
| **GET** | `/api/v1/staff/patrons/merge` | `merge_patron_records` | Merge patron records |
| **POST** | `/api/v1/staff/patrons/merge` | `merge_patron_records` | Merge patron records |
| **GET** | `/api/v1/staff/patrons/{patron_id}/merge-history` | `get_patron_merge_history` | Get patron merge history |
| **GET** | `/api/v1/staff/patrons/merge-audit/{audit_id}` | `get_merge_audit_details` | Get merge audit details |
| **GET** | `/api/v1/staff/patrons/{patron_id}/card` | `get_library_card_data` | Get library card data |
| **GET** | `/api/v1/staff/patrons/{patron_id}/card-printed` | `log_card_printed` | Log card printed |
| **POST** | `/api/v1/staff/patrons/{patron_id}/card-printed` | `log_card_printed` | Log card printed |
| **GET** | `/api/v1/staff/patrons/{patron_id}/settings` | `get_patron_account_settings` | Get patron account settings |
| **PUT** | `/api/v1/staff/patrons/{patron_id}/settings` | `update_patron_account_settings` | Update patron account settings |
| **GET** | `/api/v1/staff/patrons/{patron_id}/mark-deceased` | `mark_patron_deceased` | Mark patron deceased |
| **POST** | `/api/v1/staff/patrons/{patron_id}/mark-deceased` | `mark_patron_deceased` | Mark patron deceased |
| **GET** | `/api/v1/staff/patrons/{patron_id}/estate-outstanding` | `get_estate_outstanding_items` | Get estate outstanding items |
| **GET** | `/api/v1/staff/patrons/{patron_id}/estate-contact` | `update_estate_contact` | Update estate contact |
| **PUT** | `/api/v1/staff/patrons/{patron_id}/estate-contact` | `update_estate_contact` | Update estate contact |
| **GET** | `/api/v1/staff/patrons/{patron_id}/estate-resolved` | `mark_estate_resolved` | Mark estate resolved |
| **POST** | `/api/v1/staff/patrons/{patron_id}/estate-resolved` | `mark_estate_resolved` | Mark estate resolved |
| **GET** | `/api/v1/staff/training/modules` | `get_training_modules` | Get training modules |
| **GET** | `/api/v1/staff/training/config/rating-scales` | `get_rating_scales` | Get available training quality rating scales. |
| **GET** | `/api/v1/staff/training/config/lesson-types` | `get_lesson_types` | Get available lesson delivery type options. |

*120 endpoint(s)*

---

## Reading Extended

*Reading minutes, prizes, certificates, leaderboards, and school partnerships*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/reading/certificates/registrations/{registration_id}/certificate/generate` | `generate_certificate` | Generate certificate |
| **GET** | `/api/v1/reading/certificates/{certificate_code}` | `verify_certificate` | Verify certificate |
| **GET** | `/api/v1/reading/certificates/{certificate_code}/download` | `download_certificate_pdf` | Download certificate pdf |
| **GET** | `/api/v1/reading/certificates/my/certificates` | `get_user_certificates` | Get user certificates |
| **POST** | `/api/v1/reading/certificates/{id}/email` | `send_certificate_email` | Send certificate email |
| **GET** | `/api/v1/reading/certificates/admin/certificates` | `list_all_certificates` | List all certificates |
| **PUT** | `/api/v1/reading/certificates/admin/certificates/{id}/verify` | `verify_certificate_admin` | Verify certificate admin |
| **GET** | `/api/v1/reading/leaderboards/` | `list_active_leaderboards` | List active leaderboards |
| **GET** | `/api/v1/reading/leaderboards/{leaderboard_id}` | `get_leaderboard_entries` | Get leaderboard entries |
| **GET** | `/api/v1/reading/leaderboards/{leaderboard_id}/my-rank` | `get_user_rank` | Get user rank |
| **GET** | `/api/v1/reading/leaderboards/{leaderboard_id}/top` | `get_top_entries` | Get top entries |
| **GET** | `/api/v1/reading/leaderboards/programs/{program_id}/leaderboards` | `get_program_leaderboards` | Get program leaderboards |
| **POST** | `/api/v1/reading/leaderboards/admin/create` | `create_leaderboard` | Create leaderboard |
| **PUT** | `/api/v1/reading/leaderboards/admin/{id}` | `update_leaderboard` | Update leaderboard |
| **POST** | `/api/v1/reading/leaderboards/admin/{id}/recalculate` | `recalculate_rankings` | Recalculate rankings |
| **GET** | `/api/v1/reading-minutes/status` | `get_reading_minutes_status` | Get current reading minutes status. |
| **POST** | `/api/v1/reading-minutes/log` | `log_reading_time` | Log reading time |
| **GET** | `/api/v1/reading-minutes/leaderboard` | `get_reading_leaderboard` | Get top readers leaderboard. |
| **GET** | `/api/v1/reading/prizes/programs/{program_id}/prizes` | `list_prizes_for_program` | List prizes for program |
| **GET** | `/api/v1/reading/prizes/prizes/{prize_id}` | `get_prize_details` | Get prize details |
| **POST** | `/api/v1/reading/prizes/prizes/{prize_id}/redeem` | `redeem_prize` | Redeem prize |
| **GET** | `/api/v1/reading/prizes/my/redemptions` | `get_user_redemptions` | Get user redemptions |
| **GET** | `/api/v1/reading/prizes/admin/redemptions` | `list_all_redemptions` | List all redemptions |
| **PUT** | `/api/v1/reading/prizes/admin/redemptions/{id}/approve` | `approve_redemption` | Approve redemption |
| **PUT** | `/api/v1/reading/prizes/admin/redemptions/{id}/deliver` | `mark_redemption_delivered` | Mark redemption delivered |
| **PUT** | `/api/v1/reading/prizes/admin/redemptions/{id}/cancel` | `cancel_redemption` | Cancel redemption |
| **POST** | `/api/v1/school-partnerships/schools/{school_id}/reading-lists` | `create_shared_reading_list` | Create shared reading list |
| **GET** | `/api/v1/school-partnerships/schools/{school_id}/reading-lists` | `list_school_reading_lists` | List school reading lists |
| **GET** | `/api/v1/school-partnerships/reading-lists/{list_id}` | `get_reading_list` | Get reading list |
| **POST** | `/api/v1/school-partnerships/reading-lists/{list_id}/items` | `add_item_to_reading_list` | Add item to reading list |
| **DELETE** | `/api/v1/school-partnerships/reading-lists/{list_id}/items/{item_id}` | `remove_item_from_reading_list` | Remove item from reading list |
| **POST** | `/api/v1/school-partnerships/schools/{school_id}/badges` | `create_school_badge` | Create school badge |
| **GET** | `/api/v1/school-partnerships/schools/{school_id}/badges` | `list_school_badges` | List school badges |
| **GET** | `/api/v1/school-partnerships/teacher-dashboard/{school_id}` | `get_teacher_dashboard` | Get teacher dashboard |
| **POST** | `/api/v1/school-partnerships/schools/{school_id}/programs` | `create_school_reading_program` | Create school reading program |
| **GET** | `/api/v1/school-partnerships/schools/{school_id}/programs` | `list_school_programs` | List school programs |
| **GET** | `/api/v1/school-partnerships/reports/school-program-impact/{school_id}` | `get_school_program_impact_report` | Get school program impact report |
| **GET** | `/api/v1/school-partnerships/reports/school-comparison` | `get_school_comparison_report` | Get school comparison report |
| **POST** | `/api/v1/school-partnerships/schools/{school_id}/bulk-checkout-request` | `create_bulk_checkout_request_for_reading_program` | Create bulk checkout request for reading program |
| **GET** | `/api/v1/school-partnerships/schools/{school_id}/bulk-checkouts` | `list_school_bulk_checkouts` | List school bulk checkouts |
| **GET** | `/api/v1/school-partnerships/bulk-checkout/{checkout_id}/program-recommendations` | `get_program_book_recommendations` | Get program book recommendations |
| **GET** | `/api/v1/school-partnerships/partnership-tiers` | `get_all_partnership_tiers` | Get all available partnership tiers and their benefits. |
| **GET** | `/api/v1/school-partnerships/schools/{school_id}/partnership-tier` | `get_school_partnership_tier` | Get school partnership tier |
| **POST** | `/api/v1/school-partnerships/schools/{school_id}/upgrade-tier/{new_tier}` | `upgrade_partnership_tier` | Upgrade partnership tier |
| **GET** | `/api/v1/school-partnerships/schools/{school_id}/tier-benefits` | `get_school_tier_benefits` | Get school tier benefits |
| **POST** | `/api/v1/school-partnerships/family-challenges` | `create_family_reading_challenge` | Create family reading challenge |
| **GET** | `/api/v1/school-partnerships/family-challenges/{challenge_id}` | `get_family_challenge` | Get family challenge |
| **POST** | `/api/v1/school-partnerships/family-challenges/{challenge_id}/register` | `register_family_in_challenge` | Register family in challenge |
| **POST** | `/api/v1/school-partnerships/take-home-bundles` | `create_take_home_bundle` | Create take home bundle |
| **POST** | `/api/v1/school-partnerships/take-home-bundles/{bundle_id}/distribute` | `distribute_take_home_bundle` | Distribute take home bundle |
| **POST** | `/api/v1/school-partnerships/training-modules` | `create_training_module` | Create training module |
| **GET** | `/api/v1/school-partnerships/training-modules/{school_id}` | `list_training_modules` | List training modules |
| **POST** | `/api/v1/school-partnerships/training-modules/{module_id}/start` | `start_training_module` | Start training module |
| **POST** | `/api/v1/school-partnerships/ambassador-certifications` | `create_ambassador_certification` | Create ambassador certification |
| **GET** | `/api/v1/school-partnerships/consultation-slots/{school_id}` | `list_consultation_slots` | List consultation slots |
| **POST** | `/api/v1/school-partnerships/consultation-slots` | `create_consultation_slot` | Create consultation slot |
| **POST** | `/api/v1/school-partnerships/consultation-slots/{slot_id}/register` | `register_for_consultation` | Register for consultation |
| **GET** | `/api/v1/school-partnerships/schools` | `list_active_schools` | List all active school partners. Public endpoint. |
| **GET** | `/api/v1/school-partnerships/consultation-slots/{school_id}/my-registrations` | `get_user_consultation_registrations` | Get user consultation registrations |
| **DELETE** | `/api/v1/school-partnerships/consultation-slots/{slot_id}/unregister` | `unregister_from_consultation` | Unregister from consultation |

*60 endpoint(s)*

---

## Extended Integrations

*OverDrive staff tools, SIP2, RFID simulator, and emergency operations*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/emergency-operations/offline-mode/activate` | `activate_offline_mode` | Activate offline mode |
| **POST** | `/api/v1/emergency-operations/offline-mode/{mode_id}/deactivate` | `deactivate_offline_mode` | Deactivate offline mode |
| **GET** | `/api/v1/emergency-operations/offline-mode/status` | `get_offline_status` | Get current offline mode status |
| **POST** | `/api/v1/emergency-operations/paper-forms` | `create_paper_form` | Create paper form |
| **POST** | `/api/v1/emergency-operations/paper-submissions` | `submit_paper_form` | Submit paper form |
| **GET** | `/api/v1/emergency-operations/paper-submissions/pending` | `get_pending_submissions` | Get pending submissions |
| **POST** | `/api/v1/emergency-operations/sync-queue` | `queue_sync_item` | Queue sync item |
| **GET** | `/api/v1/emergency-operations/sync-queue/pending` | `get_pending_sync_items` | Get pending sync items |
| **POST** | `/api/v1/emergency-operations/sync-queue/{item_id}/complete` | `mark_sync_complete` | Mark sync complete |
| **GET** | `/api/v1/emergency-operations/sync-statistics` | `get_sync_statistics` | Get synchronization statistics |
| **POST** | `/api/v1/emergency-operations/cascades` | `create_cascade` | Create cascade |
| **POST** | `/api/v1/emergency-operations/cascades/{cascade_id}/contacts` | `add_cascade_contact` | Add cascade contact |
| **POST** | `/api/v1/emergency-operations/cascades/{cascade_id}/execute` | `execute_cascade` | Execute cascade |
| **GET** | `/api/v1/emergency-operations/cascades` | `get_active_cascades` | Get active emergency contact cascades |
| **POST** | `/api/v1/emergency-operations/closures` | `create_closure` | Create closure |
| **POST** | `/api/v1/emergency-operations/closures/{closure_id}/notify` | `notify_about_closure` | Notify about closure |
| **GET** | `/api/v1/emergency-operations/closures/active` | `get_active_closures` | Get active building closures |
| **POST** | `/api/v1/emergency-operations/service-priorities` | `create_service_priority` | Create service priority |
| **GET** | `/api/v1/emergency-operations/service-priorities/{priority}` | `get_services_by_priority` | Get services by priority |
| **POST** | `/api/v1/emergency-operations/recovery-projects` | `create_recovery_project` | Create recovery project |
| **POST** | `/api/v1/emergency-operations/recovery-projects/{project_id}/damaged-items` | `add_damaged_item` | Add damaged item |
| **GET** | `/api/v1/emergency-operations/recovery-projects/{project_id}/statistics` | `get_recovery_statistics` | Get recovery statistics |
| **POST** | `/api/v1/emergency-operations/community-hubs` | `create_hub` | Create hub |
| **POST** | `/api/v1/emergency-operations/community-hubs/{hub_id}/activate` | `activate_hub` | Activate hub |
| **POST** | `/api/v1/emergency-operations/community-hubs/{hub_id}/deactivate` | `deactivate_hub` | Deactivate hub |
| **GET** | `/api/v1/emergency-operations/community-hubs/active` | `get_active_hubs` | Get active community resource hubs |
| **GET** | `/api/v1/staff/overdrive/status` | `get_integration_status` | Get detailed OverDrive integration status for staff. |
| **GET** | `/api/v1/staff/overdrive/collection/stats` | `get_collection_stats` | Get collection stats |
| **GET** | `/api/v1/staff/overdrive/collection/browse` | `browse_collection` | Browse collection |
| **GET** | `/api/v1/staff/overdrive/collection/advantage` | `get_advantage_info` | Get advantage info |
| **GET** | `/api/v1/staff/overdrive/reports/circulation` | `get_circulation_report` | Get circulation report |
| **GET** | `/api/v1/staff/overdrive/reports/circulation/range` | `get_circulation_report_range` | Get circulation report range |
| **GET** | `/api/v1/staff/overdrive/reports/sync-from-overdrive` | `sync_circulation_stats_from_overdrive` | Sync circulation stats from overdrive |
| **POST** | `/api/v1/staff/overdrive/reports/sync-from-overdrive` | `sync_circulation_stats_from_overdrive` | Sync circulation stats from overdrive |
| **GET** | `/api/v1/staff/overdrive/sync/status` | `get_sync_status` | Get status of OverDrive data synchronization. |
| **GET** | `/api/v1/staff/overdrive/sync/catalog` | `sync_catalog_from_overdrive` | Sync catalog from overdrive |
| **POST** | `/api/v1/staff/overdrive/sync/catalog` | `sync_catalog_from_overdrive` | Sync catalog from overdrive |
| **GET** | `/api/v1/staff/overdrive/sync/link-to-local` | `link_overdrive_to_local_catalog` | Link overdrive to local catalog |
| **POST** | `/api/v1/staff/overdrive/sync/link-to-local` | `link_overdrive_to_local_catalog` | Link overdrive to local catalog |
| **GET** | `/api/v1/staff/overdrive/patrons/{patron_id}/checkouts` | `get_patron_checkouts` | Get patron checkouts |
| **GET** | `/api/v1/staff/overdrive/patrons/{patron_id}/holds` | `get_patron_holds` | Get patron holds |
| **POST** | `/api/v1/rfid/simulator/readers` | `create_simulated_reader` | Create simulated reader |
| **GET** | `/api/v1/rfid/simulator/scan` | `simulate_tag_read` | Simulate tag read |
| **POST** | `/api/v1/rfid/simulator/scan` | `simulate_tag_read` | Simulate tag read |
| **GET** | `/api/v1/rfid/simulator/batch-scan` | `get_batch_scan_info` | Get information about batch scan simulation. |
| **POST** | `/api/v1/rfid/simulator/batch-scan` | `simulate_batch_read` | Simulate batch read |
| **GET** | `/api/v1/rfid/simulator/security-alert` | `simulate_security_alert` | Simulate security alert |
| **POST** | `/api/v1/rfid/simulator/security-alert` | `simulate_security_alert` | Simulate security alert |
| **GET** | `/api/v1/rfid/simulator/reader-status` | `simulate_reader_status` | Simulate reader status |
| **POST** | `/api/v1/rfid/simulator/reader-status` | `simulate_reader_status` | Simulate reader status |
| **GET** | `/api/v1/rfid/simulator/auto-scan/start` | `get_auto_scan_start_info` | Get information about starting auto scan. |
| **POST** | `/api/v1/rfid/simulator/auto-scan/start` | `start_auto_scan` | Start auto scan |
| **GET** | `/api/v1/rfid/simulator/auto-scan/stop/{session_id}` | `get_stop_scan_info` | Get information about stopping auto scan for a session. |
| **POST** | `/api/v1/rfid/simulator/auto-scan/stop/{session_id}` | `stop_auto_scan` | Stop automatic scanning for a session. |
| **GET** | `/api/v1/rfid/simulator/auto-scan/stop-all` | `get_stop_all_info` | Get information about stopping all auto scans. |
| **POST** | `/api/v1/rfid/simulator/auto-scan/stop-all` | `stop_all_auto_scans` | Stop all automatic scanning tasks. |
| **GET** | `/api/v1/rfid/simulator/auto-scan/status` | `get_auto_scan_status` | Get status of all auto-scan tasks. |
| **GET** | `/api/v1/rfid/simulator/test-tags` | `create_test_tags` | Create test tags |
| **POST** | `/api/v1/rfid/simulator/test-tags` | `create_test_tags` | Create test tags |
| **GET** | `/api/v1/sip2/terminals` | `list_terminals` | List terminals |
| **POST** | `/api/v1/sip2/terminals` | `create_terminal` | Create terminal |
| **GET** | `/api/v1/sip2/terminals/{terminal_id}` | `get_terminal` | Get terminal |
| **PATCH** | `/api/v1/sip2/terminals/{terminal_id}` | `update_terminal` | Update terminal |
| **DELETE** | `/api/v1/sip2/terminals/{terminal_id}` | `delete_terminal` | Delete terminal |
| **GET** | `/api/v1/sip2/transactions` | `list_transactions` | List transactions |
| **GET** | `/api/v1/sip2/transactions/{transaction_id}` | `get_transaction` | Get transaction |
| **GET** | `/api/v1/sip2/stats/terminals` | `get_terminal_stats` | Get terminal stats |
| **GET** | `/api/v1/sip2/stats/transactions` | `get_transaction_stats` | Get transaction stats |

*68 endpoint(s)*

---

## Home Delivery

*Home delivery services for ADA compliance (applications, deliveries, volunteers, reports)*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/delivery-requests` | `create_delivery_request` | Create delivery request |
| **GET** | `/api/v1/delivery-requests/me` | `get_my_delivery_requests` | Get my delivery requests |
| **GET** | `/api/v1/delivery-requests/{request_id}` | `get_delivery_request` | Get delivery request |
| **PATCH** | `/api/v1/delivery-requests/{request_id}/cancel` | `cancel_delivery_request` | Cancel delivery request |
| **GET** | `/api/v1/delivery-requests` | `list_delivery_requests` | List delivery requests |
| **PATCH** | `/api/v1/delivery-requests/{request_id}/approve` | `approve_delivery_request` | Approve delivery request |
| **PATCH** | `/api/v1/delivery-requests/{request_id}/decline` | `decline_delivery_request` | Decline delivery request |
| **PATCH** | `/api/v1/delivery-requests/{request_id}/mark-in-delivery` | `mark_in_delivery` | Mark in delivery |
| **PATCH** | `/api/v1/delivery-requests/{request_id}/mark-delivered` | `mark_delivered` | Mark delivered |
| **GET** | `/api/v1/home-delivery/applications` | `list_applications` | List applications (returns current user's applications). |
| **POST** | `/api/v1/home-delivery/applications` | `create_application` | Create application |
| **GET** | `/api/v1/home-delivery/applications/my` | `get_my_applications` | Get current user's home delivery applications. |
| **GET** | `/api/v1/home-delivery/enrollment/my` | `get_my_enrollment` | Get current user's home delivery enrollment status. |
| **GET** | `/api/v1/home-delivery/staff/applications` | `list_applications` | List applications |
| **GET** | `/api/v1/home-delivery/staff/applications/{application_id}` | `get_application` | Get application |
| **GET** | `/api/v1/home-delivery/staff/applications/{application_id}/review` | `review_application` | Review application |
| **POST** | `/api/v1/home-delivery/staff/applications/{application_id}/review` | `review_application` | Review application |
| **POST** | `/api/v1/home-delivery/staff/enrollments` | `create_enrollment` | Create enrollment |
| **GET** | `/api/v1/home-delivery/staff/enrollments` | `list_enrollments` | List enrollments |
| **GET** | `/api/v1/home-delivery/staff/enrollments/{enrollment_id}` | `get_enrollment` | Get enrollment |
| **PATCH** | `/api/v1/home-delivery/staff/enrollments/{enrollment_id}` | `update_enrollment` | Update enrollment |
| **GET** | `/api/v1/home-delivery/staff/enrollments/{enrollment_id}/status` | `update_enrollment_status` | Update enrollment status |
| **POST** | `/api/v1/home-delivery/staff/enrollments/{enrollment_id}/status` | `update_enrollment_status` | Update enrollment status |
| **GET** | `/api/v1/home-delivery/staff/enrollments/{enrollment_id}/preferences` | `get_reading_preferences` | Get reading preferences |
| **PATCH** | `/api/v1/home-delivery/staff/enrollments/{enrollment_id}/preferences` | `update_reading_preferences` | Update reading preferences |
| **POST** | `/api/v1/home-delivery/item-requests` | `create_item_request` | Create item request |
| **GET** | `/api/v1/home-delivery/item-requests/my` | `get_my_item_requests` | Get my item requests |
| **GET** | `/api/v1/home-delivery/staff/enrollments/{enrollment_id}/item-requests` | `get_enrollment_item_requests` | Get enrollment item requests |
| **PATCH** | `/api/v1/home-delivery/enrollment/my/preferences` | `update_my_reading_preferences` | Update my reading preferences |
| **POST** | `/api/v1/home-delivery/enrollment/my/pause` | `pause_my_enrollment` | Pause my enrollment |
| **POST** | `/api/v1/home-delivery/enrollment/my/resume` | `resume_my_enrollment` | Resume paused home delivery enrollment (patron-facing). |
| **PATCH** | `/api/v1/home-delivery/enrollment/my` | `update_my_enrollment` | Update my enrollment |
| **GET** | `/api/v1/home-delivery/enrollment/my/pause` | `get_enrollment_my_pause` | Get enrollment my pause |
| **GET** | `/api/v1/home-delivery/enrollment/my/preferences` | `get_enrollment_my_preferences` | Get enrollment my preferences |
| **GET** | `/api/v1/home-delivery/enrollment/my/resume` | `get_enrollment_my_resume` | Get enrollment my resume |
| **GET** | `/api/v1/home-delivery/item-requests` | `get_item_requests` | Get item requests |
| **POST** | `/api/v1/home-delivery/staff/deliveries` | `create_delivery` | Create delivery |
| **GET** | `/api/v1/home-delivery/staff/deliveries` | `list_deliveries` | List deliveries |
| **GET** | `/api/v1/home-delivery/staff/deliveries/{delivery_id}` | `get_delivery` | Get delivery |
| **PATCH** | `/api/v1/home-delivery/staff/deliveries/{delivery_id}` | `update_delivery` | Update delivery |
| **GET** | `/api/v1/home-delivery/staff/deliveries/{delivery_id}/status` | `update_delivery_status` | Update delivery status |
| **POST** | `/api/v1/home-delivery/staff/deliveries/{delivery_id}/status` | `update_delivery_status` | Update delivery status |
| **POST** | `/api/v1/home-delivery/staff/deliveries/{delivery_id}/items` | `add_item_to_delivery` | Add item to delivery |
| **GET** | `/api/v1/home-delivery/staff/deliveries/{delivery_id}/items` | `get_delivery_items` | Get delivery items |
| **PATCH** | `/api/v1/home-delivery/staff/deliveries/{delivery_id}/items/{item_id}` | `update_delivery_item` | Update delivery item |
| **GET** | `/api/v1/home-delivery/staff/deliveries/{delivery_id}/items/{item_id}` | `remove_item_from_delivery` | Remove item from delivery |
| **DELETE** | `/api/v1/home-delivery/staff/deliveries/{delivery_id}/items/{item_id}` | `remove_item_from_delivery` | Remove item from delivery |
| **POST** | `/api/v1/home-delivery/staff/routes` | `create_route` | Create route |
| **GET** | `/api/v1/home-delivery/staff/routes` | `list_routes` | List routes |
| **GET** | `/api/v1/home-delivery/staff/routes/{route_id}` | `get_route` | Get route |
| **PATCH** | `/api/v1/home-delivery/staff/routes/{route_id}` | `update_route` | Update route |
| **GET** | `/api/v1/home-delivery/staff/routes/{route_id}/assign-deliveries` | `assign_deliveries_to_route` | Assign deliveries to route |
| **POST** | `/api/v1/home-delivery/staff/routes/{route_id}/assign-deliveries` | `assign_deliveries_to_route` | Assign deliveries to route |
| **GET** | `/api/v1/home-delivery/staff/routes/{route_id}/optimize` | `optimize_route` | Optimize route |
| **POST** | `/api/v1/home-delivery/staff/routes/{route_id}/optimize` | `optimize_route` | Optimize route |
| **GET** | `/api/v1/home-delivery/staff/routes/{route_id}/status` | `update_route_status` | Update route status |
| **POST** | `/api/v1/home-delivery/staff/routes/{route_id}/status` | `update_route_status` | Update route status |
| **GET** | `/api/v1/home-delivery/deliveries/my` | `get_my_deliveries` | Get my deliveries |
| **GET** | `/api/v1/home-delivery/deliveries/my/{delivery_id}` | `get_my_delivery` | Get my delivery |
| **POST** | `/api/v1/home-delivery/deliveries/my/{delivery_id}/reschedule` | `reschedule_my_delivery` | Reschedule my delivery |
| **GET** | `/api/v1/home-delivery/deliveries/my/tracking/{delivery_id}` | `track_my_delivery` | Track my delivery |
| **GET** | `/api/v1/home-delivery/deliveries/my/upcoming` | `get_my_upcoming_deliveries` | Get upcoming deliveries for mobile dashboard. |
| **POST** | `/api/v1/home-delivery/deliveries/{delivery_id}/feedback` | `submit_feedback` | Submit feedback |
| **GET** | `/api/v1/home-delivery/staff/feedback/requiring-followup` | `get_feedback_requiring_followup` | Get all feedback requiring follow-up. |
| **GET** | `/api/v1/home-delivery/staff/feedback/{feedback_id}/follow-up` | `complete_feedback_followup` | Complete feedback followup |
| **POST** | `/api/v1/home-delivery/staff/feedback/{feedback_id}/follow-up` | `complete_feedback_followup` | Complete feedback followup |
| **GET** | `/api/v1/home-delivery/reports/summary` | `get_summary_stats` | Get summary statistics for home delivery service. |
| **GET** | `/api/v1/home-delivery/reports/patrons` | `get_patron_reports` | Get patron reports |
| **GET** | `/api/v1/home-delivery/reports/volunteers` | `get_volunteer_reports` | Get volunteer reports |
| **GET** | `/api/v1/home-delivery/reports/deliveries` | `get_delivery_reports` | Get delivery reports |
| **GET** | `/api/v1/home-delivery/reports/full` | `get_full_report` | Get full report |
| **GET** | `/api/v1/home-delivery/reports/volunteer-recognition` | `get_volunteer_recognition` | Get volunteer recognition data (top volunteers, milestones, etc.). |
| **GET** | `/api/v1/home-delivery/reports/application-pipeline` | `get_application_pipeline` | Get application pipeline statistics. |
| **GET** | `/api/v1/home-delivery/reports/satisfaction-metrics` | `get_satisfaction_metrics` | Get patron satisfaction metrics. |
| **GET** | `/api/v1/home-delivery/reports/analytics/deliveries` | `get_delivery_analytics` | Get delivery analytics |
| **GET** | `/api/v1/home-delivery/reports/analytics/volunteers` | `get_volunteer_analytics` | Get volunteer analytics |
| **GET** | `/api/v1/home-delivery/reports/analytics/service` | `get_service_analytics` | Get service analytics |
| **GET** | `/api/v1/home-delivery/reports/route-suggestions` | `get_route_suggestions` | Get route suggestions |
| **POST** | `/api/v1/home-delivery/reports/export` | `request_export` | Request export |
| **GET** | `/api/v1/home-delivery/reports/export/{export_id}` | `get_export_status` | Check status of an export request. |
| **GET** | `/api/v1/home-delivery/reports/export/{export_id}/download` | `download_export` | Download export |
| **GET** | `/api/v1/home-delivery/volunteers/register` | `register_as_volunteer` | Register as volunteer |
| **POST** | `/api/v1/home-delivery/volunteers/register` | `register_as_volunteer` | Register as volunteer |
| **GET** | `/api/v1/home-delivery/volunteers/my-profile` | `get_my_volunteer_profile` | Get current user's volunteer profile. |
| **PATCH** | `/api/v1/home-delivery/volunteers/my-profile` | `update_my_volunteer_profile` | Update my volunteer profile |
| **GET** | `/api/v1/home-delivery/volunteers` | `list_volunteers` | List volunteers |
| **GET** | `/api/v1/home-delivery/volunteers/{volunteer_id}` | `get_volunteer` | Get volunteer |
| **PATCH** | `/api/v1/home-delivery/volunteers/{volunteer_id}` | `update_volunteer` | Update volunteer |
| **GET** | `/api/v1/home-delivery/volunteers/{volunteer_id}/status` | `update_volunteer_status` | Update volunteer status |
| **POST** | `/api/v1/home-delivery/volunteers/{volunteer_id}/status` | `update_volunteer_status` | Update volunteer status |
| **GET** | `/api/v1/home-delivery/volunteers/{volunteer_id}/schedule` | `get_volunteer_schedule` | Get volunteer schedule |
| **POST** | `/api/v1/home-delivery/volunteers/{volunteer_id}/schedule` | `create_schedule_entry` | Create schedule entry |
| **GET** | `/api/v1/home-delivery/volunteers/{volunteer_id}/schedule/{schedule_date}` | `delete_schedule_entry` | Delete schedule entry |
| **DELETE** | `/api/v1/home-delivery/volunteers/{volunteer_id}/schedule/{schedule_date}` | `delete_schedule_entry` | Delete schedule entry |
| **GET** | `/api/v1/home-delivery/volunteers/{volunteer_id}/hours` | `get_volunteer_hours` | Get volunteer hours |
| **POST** | `/api/v1/home-delivery/volunteers/{volunteer_id}/hours` | `log_volunteer_hours` | Log volunteer hours |
| **POST** | `/api/v1/home-delivery/volunteers/hours/{log_id}/verify` | `verify_volunteer_hours` | Verify volunteer hours |
| **GET** | `/api/v1/home-delivery/volunteers/my-hours` | `get_my_hours` | Get my hours |

*98 endpoint(s)*

---

## Community

*Volunteers and notifications*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/notifications/preferences` | `get_notification_preferences` | Get current user's notification preferences |
| **PUT** | `/api/v1/notifications/preferences` | `update_notification_preferences` | Update notification preferences |
| **GET** | `/api/v1/notifications/live` | `get_live_notifications` | Get live notifications |
| **GET** | `/api/v1/notifications/live/unread-count` | `get_unread_notification_count` | Get the count of unread notifications for the UI badge. |
| **POST** | `/api/v1/notifications/live/{notification_id}/read` | `mark_notification_as_read` | Mark notification as read |
| **POST** | `/api/v1/notifications/live/read-all` | `mark_all_notifications_as_read` | Mark all unread notifications as read. |
| **DELETE** | `/api/v1/notifications/live/{notification_id}` | `dismiss_notification` | Dismiss notification |
| **GET** | `/api/v1/notifications/templates` | `get_notification_templates` | Get all available notification templates for staff use. |
| **POST** | `/api/v1/volunteers/apply` | `apply_as_volunteer` | Apply as volunteer |
| **POST** | `/api/v1/volunteers/apply/submit/{application_id}` | `submit_application_for_review` | Submit application for review |
| **GET** | `/api/v1/volunteers/me` | `get_my_volunteer_profile` | Get current user's volunteer profile. |
| **GET** | `/api/v1/volunteers/applications` | `list_volunteer_applications` | List volunteer applications for staff review. |
| **POST** | `/api/v1/volunteers/applications/{app_id}/review` | `review_application` | Review application |
| **POST** | `/api/v1/volunteers/background-checks/{volunteer_id}` | `initiate_background_check` | Initiate background check |
| **GET** | `/api/v1/volunteers/{volunteer_id}/background-check` | `get_background_check` | Get background check status for volunteer. |
| **POST** | `/api/v1/volunteers/{volunteer_id}/training/{training_type_id}` | `assign_training` | Assign training |
| **POST** | `/api/v1/volunteers/{volunteer_id}/training/{training_id}/complete` | `mark_training_complete` | Mark training complete |
| **GET** | `/api/v1/volunteers/{volunteer_id}/training` | `get_volunteer_training` | Get volunteer's training records. |
| **POST** | `/api/v1/volunteers/{volunteer_id}/availability` | `set_availability` | Set availability |
| **POST** | `/api/v1/volunteers/shifts` | `create_shift` | Create shift |
| **GET** | `/api/v1/volunteers/shifts` | `list_available_shifts` | List available shifts |
| **POST** | `/api/v1/volunteers/shifts/{shift_id}/signup` | `signup_for_shift` | Signup for shift |
| **POST** | `/api/v1/volunteers/signups/{signup_id}/confirm` | `confirm_shift_signup` | Confirm a shift signup. |
| **POST** | `/api/v1/volunteers/{volunteer_id}/hours/log` | `log_volunteer_hours` | Log volunteer hours |
| **POST** | `/api/v1/volunteers/hour-logs/{log_id}/verify` | `verify_hours` | Verify hours |
| **GET** | `/api/v1/volunteers/{volunteer_id}/hours` | `get_volunteer_hours` | Get volunteer hour logs. |
| **POST** | `/api/v1/volunteers/{volunteer_id}/skills` | `add_volunteer_skill` | Add volunteer skill |
| **GET** | `/api/v1/volunteers/{volunteer_id}/skill-matches` | `get_skill_matches` | Get skill-matched opportunities for volunteer. |
| **GET** | `/api/v1/volunteers/{volunteer_id}/milestones` | `get_volunteer_milestones` | Get volunteer milestone achievements. |
| **POST** | `/api/v1/volunteers/{volunteer_id}/recognition` | `record_recognition` | Record recognition |
| **POST** | `/api/v1/volunteers/{volunteer_id}/communicate` | `send_volunteer_communication` | Send volunteer communication |
| **POST** | `/api/v1/volunteers/{volunteer_id}/reference-letter` | `generate_reference_letter` | Generate reference letter |
| **GET** | `/api/v1/volunteers/{volunteer_id}/reference-letters` | `get_volunteer_reference_letters` | Get volunteer's reference letters. |
| **POST** | `/api/v1/volunteers/{volunteer_id}/appreciation` | `record_appreciation` | Record appreciation |
| **GET** | `/api/v1/volunteers/{volunteer_id}/appreciation` | `get_volunteer_appreciation` | Get appreciation history for volunteer. |
| **GET** | `/api/v1/volunteers/config/roles` | `get_volunteer_roles` | Get list of available volunteer role options for form population. |
| **GET** | `/api/v1/volunteers/config/skill-levels` | `get_skill_levels` | Get list of available skill proficiency levels for form population. |

*37 endpoint(s)*

---

## Legal Resources

*Legal forms, guides, clinics, and court information*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/clinics` | `list_clinics` | List clinics |
| **GET** | `/api/v1/clinics/upcoming` | `get_upcoming_clinics` | Get upcoming clinics |
| **GET** | `/api/v1/clinics/registrations/{registration_id}` | `get_clinic_registration` | Get clinic registration |
| **GET** | `/api/v1/clinics/{clinic_id}` | `get_clinic` | Get detailed clinic information. |
| **POST** | `/api/v1/clinics/{clinic_id}/register` | `register_for_clinic` | Register for clinic |
| **GET** | `/api/v1/clinics/{clinic_id}/register` | `get_clinic_registration_info` | Get clinic registration info |
| **DELETE** | `/api/v1/clinics/registrations/{registration_id}` | `cancel_registration` | Cancel a clinic registration. |
| **POST** | `/api/v1/clinics` | `create_clinic` | Create clinic |
| **GET** | `/api/v1/courts` | `list_courts` | List courts |
| **GET** | `/api/v1/courts/{court_id}` | `get_court` | Get court |
| **POST** | `/api/v1/courts` | `create_court` | Create court |
| **GET** | `/api/v1/forms` | `list_forms` | List forms |
| **POST** | `/api/v1/forms/search` | `search_forms` | Search forms |
| **GET** | `/api/v1/forms/search` | `get_forms_search` | Get information about the forms search feature and how to use it. |
| **GET** | `/api/v1/forms/{form_id}` | `get_form` | Get form |
| **POST** | `/api/v1/forms/{form_id}/download` | `track_form_download` | Track a form download for analytics. |
| **GET** | `/api/v1/forms/{form_id}/download` | `get_forms__form_id__download` | Get forms  form id  download |
| **POST** | `/api/v1/forms` | `create_form` | Create form |
| **PATCH** | `/api/v1/forms/{form_id}` | `update_form` | Update form |
| **GET** | `/api/v1/disclaimer` | `get_disclaimer` | Get the standard legal disclaimer for all legal resource pages. |
| **GET** | `/api/v1/topics` | `list_topics` | List topics |
| **GET** | `/api/v1/topics/tree` | `get_topic_tree` | Get the complete hierarchical topic tree. |
| **GET** | `/api/v1/topics/{topic_id}` | `get_topic` | Get a specific legal topic by ID. |
| **GET** | `/api/v1/topics/slug/{slug}` | `get_topic_by_slug` | Get a specific legal topic by slug. |
| **POST** | `/api/v1/topics` | `create_topic` | Create topic |
| **PATCH** | `/api/v1/topics/{topic_id}` | `update_topic` | Update topic |
| **GET** | `/api/v1/guides` | `list_guides` | List guides |
| **GET** | `/api/v1/guides/{guide_id}` | `get_guide` | Get guide |
| **GET** | `/api/v1/guides/slug/{slug}` | `get_guide_by_slug` | Get a legal guide by its URL slug. |
| **POST** | `/api/v1/guides/{guide_id}/helpful` | `record_guide_feedback` | Record guide feedback |
| **GET** | `/api/v1/guides/{guide_id}/helpful` | `get_guide_helpful_stats` | Get guide helpful stats |
| **POST** | `/api/v1/guides` | `create_guide` | Create guide |
| **PATCH** | `/api/v1/guides/{guide_id}` | `update_guide` | Update guide |
| **POST** | `/api/v1/guides/{guide_id}/publish` | `publish_guide` | Publish guide |
| **GET** | `/api/v1/guides/{guide_id}/publish` | `get_guide_publish_status` | Get guide publish status |
| **GET** | `/api/v1/know-your-rights` | `list_know_your_rights_guides` | List know your rights guides |
| **GET** | `/api/v1/know-your-rights/{slug}` | `get_know_your_rights_guide` | Get know your rights guide |
| **POST** | `/api/v1/feedback` | `submit_feedback` | Submit feedback |
| **GET** | `/api/v1/feedback` | `list_feedback` | List feedback |
| **GET** | `/api/v1/staff/guidelines` | `list_staff_guidelines` | List staff guidelines |
| **GET** | `/api/v1/staff/guidelines/{slug}` | `get_staff_guideline` | Get staff guideline |
| **GET** | `/api/v1/providers` | `list_providers` | List providers |
| **GET** | `/api/v1/providers/search` | `search_providers` | Search providers |
| **POST** | `/api/v1/providers/search` | `search_providers` | Search providers |
| **GET** | `/api/v1/providers/{provider_id}` | `get_provider` | Get detailed provider information. |
| **POST** | `/api/v1/providers` | `create_provider` | Create provider |

*46 endpoint(s)*

---

## AI Agents

*Library AI agents*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/library-agents/` | `get_available_agents` | Get available agents |
| **GET** | `/api/v1/library-agents/{agent_id}` | `get_agent` | Get a specific agent by ID. |
| **GET** | `/api/v1/library-agents/name/{agent_name}` | `get_agent_by_name` | Get an agent by name (case-insensitive). |
| **POST** | `/api/v1/library-agents/{agent_id}/chat` | `chat_with_agent` | Chat with agent |
| **POST** | `/api/v1/library-agents/feedback` | `submit_feedback` | Submit feedback for an agent conversation. |
| **GET** | `/api/v1/library-agents/knowledge/search` | `search_knowledge_base` | Search knowledge base |
| **POST** | `/api/v1/library-agents/` | `create_agent` | Create agent |
| **PUT** | `/api/v1/library-agents/{agent_id}` | `update_agent` | Update agent |
| **POST** | `/api/v1/library-agents/knowledge` | `add_knowledge` | Add knowledge |

*9 endpoint(s)*

---

## Book Challenges

*Book challenge and intellectual freedom tracking*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/book-challenges/public` | `list_public_challenges` | List public challenges |
| **GET** | `/api/v1/book-challenges/public/stats` | `get_public_stats` | Get public stats |
| **POST** | `/api/v1/book-challenges/public/request` | `submit_reconsideration_request` | Submit reconsideration request |
| **GET** | `/api/v1/book-challenges` | `list_challenges` | List challenges |
| **POST** | `/api/v1/book-challenges` | `create_challenge` | Create challenge |
| **GET** | `/api/v1/book-challenges/stats` | `get_stats` | Get detailed statistics about book challenges (staff only). |
| **GET** | `/api/v1/book-challenges/export` | `export_challenges_csv` | Export challenges csv |
| **GET** | `/api/v1/book-challenges/{challenge_id}` | `get_challenge` | Get challenge |
| **PUT** | `/api/v1/book-challenges/{challenge_id}` | `update_challenge` | Update challenge |
| **DELETE** | `/api/v1/book-challenges/{challenge_id}` | `delete_challenge` | Delete challenge |
| **GET** | `/api/v1/book-challenges/{challenge_id}/notes` | `list_challenge_notes` | List challenge notes |
| **POST** | `/api/v1/book-challenges/{challenge_id}/notes` | `add_challenge_note` | Add challenge note |
| **GET** | `/api/v1/intellectual-freedom-resources` | `list_resources` | List resources |
| **POST** | `/api/v1/intellectual-freedom-resources` | `create_resource` | Create resource |
| **GET** | `/api/v1/intellectual-freedom-resources/{resource_id}` | `get_resource` | Get a specific intellectual freedom resource. |
| **PUT** | `/api/v1/intellectual-freedom-resources/{resource_id}` | `update_resource` | Update resource |
| **DELETE** | `/api/v1/intellectual-freedom-resources/{resource_id}` | `delete_resource` | Delete resource |

*17 endpoint(s)*

---

## Wellness

*Perfectionism antidotes and wellness resources*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/perfectionism-antidotes/antidotes` | `get_antidotes` | Get list of all available perfectionism antidotes |
| **GET** | `/api/v1/perfectionism-antidotes/antidotes/{antidote_type}` | `get_antidote` | Get specific antidote by type |
| **GET** | `/api/v1/perfectionism-antidotes/user/antidotes` | `get_user_antidotes` | Get user's personal progress with antidotes |
| **POST** | `/api/v1/perfectionism-antidotes/user/antidotes/{antidote_id}/track` | `track_antidote` | Track antidote |
| **POST** | `/api/v1/perfectionism-antidotes/user/antidotes/{antidote_id}/favorite` | `mark_favorite` | Mark favorite |
| **POST** | `/api/v1/perfectionism-antidotes/coaching-sessions` | `create_session` | Create session |
| **GET** | `/api/v1/perfectionism-antidotes/coaching-sessions` | `get_sessions` | Get sessions |
| **PUT** | `/api/v1/perfectionism-antidotes/coaching-sessions/{session_id}` | `update_session` | Update session |
| **POST** | `/api/v1/perfectionism-antidotes/milestones` | `create_milestone` | Create milestone |
| **GET** | `/api/v1/perfectionism-antidotes/milestones` | `get_milestones` | Get milestones |
| **POST** | `/api/v1/perfectionism-antidotes/milestones/{milestone_id}/celebrate` | `celebrate_milestone` | Celebrate milestone |
| **GET** | `/api/v1/perfectionism-antidotes/reminders/pending` | `get_pending_reminders` | Get unacknowledged reminders for user |
| **POST** | `/api/v1/perfectionism-antidotes/reminders/{reminder_id}/acknowledge` | `acknowledge_reminder` | Acknowledge reminder |
| **POST** | `/api/v1/perfectionism-antidotes/manager/balance-model` | `create_balance_model` | Create balance model |
| **GET** | `/api/v1/perfectionism-antidotes/manager/balance-model` | `get_balance_model` | Get manager's balance modeling profile |
| **PUT** | `/api/v1/perfectionism-antidotes/manager/balance-model` | `update_balance_model` | Update balance model |

*16 endpoint(s)*

---

## PTO & Time Off

*PTO management and time off promotion*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/pto/requests` | `create_pto_request` | Create pto request |
| **GET** | `/api/v1/pto/balance` | `get_pto_balance` | Get current PTO balance for user |
| **GET** | `/api/v1/pto/reminders` | `get_pto_reminders` | Get pto reminders |
| **GET** | `/api/v1/pto/requests` | `list_pto_requests` | List pto requests |
| **GET** | `/api/v1/pto/requests/{request_id}` | `get_pto_request` | Get pto request |
| **PUT** | `/api/v1/pto/requests/{request_id}` | `update_pto_request` | Update pto request |
| **POST** | `/api/v1/pto/requests/{request_id}/approve` | `approve_pto_request` | Approve pto request |
| **POST** | `/api/v1/pto/requests/{request_id}/deny` | `deny_pto_request` | Deny pto request |
| **GET** | `/api/v1/pto/upcoming` | `get_upcoming_pto` | Get upcoming pto |
| **POST** | `/api/v1/pto/requests/{request_id}/celebrate` | `celebrate_vacation` | Celebrate vacation |
| **GET** | `/api/v1/pto/requests/{request_id}/delegation` | `get_delegation_info` | Get delegation info |
| **GET** | `/api/v1/pto/requests/{request_id}/inbox-return` | `get_inbox_return_schedule` | Get inbox return schedule |
| **GET** | `/api/v1/pto/calendar` | `get_pto_calendar` | Get pto calendar |
| **GET** | `/api/v1/pto/conflicts` | `check_pto_conflicts` | Check pto conflicts |
| **GET** | `/api/v1/pto/team-coverage` | `get_team_coverage` | Get team coverage |
| **DELETE** | `/api/v1/pto/requests/{request_id}` | `cancel_pto_request` | Cancel pto request |
| **GET** | `/api/v1/pto-promotion/dashboard` | `get_promotion_dashboard` | Get PTO promotion dashboard for current user |
| **POST** | `/api/v1/pto-promotion/send-balance-reminder` | `send_balance_reminder` | Send balance reminder |
| **POST** | `/api/v1/pto-promotion/send-planning-encouragement` | `send_planning_encouragement` | Send planning encouragement |
| **POST** | `/api/v1/pto-promotion/send-coverage-manageable` | `send_coverage_manageable` | Send coverage manageable |
| **POST** | `/api/v1/pto-promotion/send-no-guilt` | `send_no_guilt_message` | Send no guilt message |
| **POST** | `/api/v1/pto-promotion/send-strength-message` | `send_strength_message` | Send strength message |
| **GET** | `/api/v1/pto-promotion/pre-vacation-triage/{request_id}` | `get_pre_vacation_triage` | Get pre vacation triage |
| **POST** | `/api/v1/pto-promotion/enable-auto-delegation/{request_id}` | `enable_auto_delegation` | Enable auto delegation |
| **GET** | `/api/v1/pto-promotion/gradual-return/{request_id}` | `get_gradual_return` | Get gradual return |
| **POST** | `/api/v1/pto-promotion/create-celebration/{request_id}` | `create_celebration` | Create celebration |
| **POST** | `/api/v1/pto-promotion/send-welcome-back/{request_id}` | `send_welcome_back` | Send welcome back |
| **POST** | `/api/v1/pto-promotion/batch-send-reminders` | `batch_send_reminders` | Batch send reminders |

*28 endpoint(s)*

---

## Shift Swap

*Staff shift swap board*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/shift-swap/listings` | `create_listing` | Create listing |
| **GET** | `/api/v1/shift-swap/listings` | `get_listings` | Get listings |
| **GET** | `/api/v1/shift-swap/listings/{listing_id}` | `get_listing` | Get listing |
| **PUT** | `/api/v1/shift-swap/listings/{listing_id}` | `update_listing` | Update listing |
| **POST** | `/api/v1/shift-swap/listings/{listing_id}/withdraw` | `withdraw_listing` | Withdraw listing |
| **POST** | `/api/v1/shift-swap/claims` | `claim_shift` | Claim shift |
| **GET** | `/api/v1/shift-swap/listings/{listing_id}/claims` | `get_listing_claims` | Get listing claims |
| **POST** | `/api/v1/shift-swap/claims/{claim_id}/approve` | `approve_claim` | Approve claim |
| **POST** | `/api/v1/shift-swap/claims/{claim_id}/reject` | `reject_claim` | Reject claim |
| **GET** | `/api/v1/shift-swap/preferences` | `get_preference_profile` | Get staff preference profile |
| **POST** | `/api/v1/shift-swap/preferences` | `create_preference_profile` | Create preference profile |
| **PUT** | `/api/v1/shift-swap/preferences` | `update_preference_profile` | Update preference profile |
| **GET** | `/api/v1/shift-swap/reliability/{user_id}` | `get_reliability_score` | Get reliability score |
| **GET** | `/api/v1/shift-swap/reliability` | `get_my_reliability_score` | Get your own reliability score |
| **GET** | `/api/v1/shift-swap/notifications` | `get_notifications` | Get notifications |
| **PUT** | `/api/v1/shift-swap/notifications/{notification_id}/read` | `mark_notification_read` | Mark notification read |
| **GET** | `/api/v1/shift-swap/matches` | `get_my_matches` | Get matches for the current user's listings |
| **POST** | `/api/v1/shift-swap/matches/{match_id}/accept` | `accept_match` | Accept match |
| **POST** | `/api/v1/shift-swap/matches/{match_id}/reject` | `reject_match` | Reject match |
| **POST** | `/api/v1/shift-swap/matches/run` | `run_matching` | Trigger on-demand match finding for all open listings |
| **GET** | `/api/v1/shift-swap/dashboard` | `get_dashboard` | Get shift swap dashboard with summary and recent activity |

*21 endpoint(s)*

---

## Undo Operations

*Undo operations, regret recovery, and version history*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/api/v1/undo/checkout/{checkout_id}` | `undo_recent_checkout` | Undo recent checkout |
| **POST** | `/api/v1/api/v1/undo/return/{checkout_id}` | `undo_return` | Undo return |
| **POST** | `/api/v1/api/v1/undo/renewal/{checkout_id}` | `undo_renewal` | Undo renewal |
| **POST** | `/api/v1/api/v1/undo/fine/{fine_id}/payment` | `undo_fine_payment` | Undo fine payment |
| **POST** | `/api/v1/api/v1/undo/patron/{user_id}/suspension` | `undo_patron_suspension` | Undo patron suspension |
| **POST** | `/api/v1/api/v1/undo/recover/{entity_type}/{entity_id}` | `recover_deleted_entity` | Recover deleted entity |
| **GET** | `/api/v1/api/v1/undo/history/{entity_type}/{entity_id}` | `get_version_history` | Get version history |
| **GET** | `/api/v1/api/v1/undo/deleted-entities` | `get_deleted_entities` | Get deleted entities |
| **GET** | `/api/v1/api/v1/undo/audit-trail/{user_id}` | `get_user_change_history` | Get user change history |
| **GET** | `/api/v1/api/v1/undo/recent-activity` | `get_recent_activity` | Get recent activity |
| **POST** | `/api/v1/api/v1/undo/action/{audit_log_id}` | `undo_any_recent_action` | Undo any recent action |
| **POST** | `/api/v1/api/v1/undo/patron/{user_id}/restore/{version_number}` | `restore_patron_version` | Restore patron version |
| **POST** | `/api/v1/api/v1/undo/settings/revert` | `revert_system_setting` | Revert system setting |
| **GET** | `/api/v1/api/v1/undo/can-undo/{action_type}/{action_id}` | `check_can_undo` | Check can undo |
| **GET** | `/api/v1/api/v1/undo/regret-timeline/{action_key}` | `get_regret_timeline` | Get regret timeline |
| **GET** | `/api/v1/api/v1/undo/regret-timeline` | `get_all_regret_timelines` | Get all regret timelines |
| **GET** | `/api/v1/api/v1/undo/confirm-before` | `get_confirmation_requirements` | Get confirmation requirements |

*17 endpoint(s)*

---

## Privacy

*Privacy, GDPR, CCPA, consent, data export, and deletion*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/privacy/child/register` | `register_child_account` | Register child account |
| **POST** | `/api/v1/privacy/child/consent` | `grant_parental_consent` | Grant parental consent |
| **POST** | `/api/v1/privacy/child/resend-consent` | `resend_parental_consent` | Resend parental consent email for a pending child account. |
| **GET** | `/api/v1/privacy/children` | `get_my_children` | Get list of child accounts linked to the current user (parent). |
| **GET** | `/api/v1/privacy/export` | `export_my_data` | Export my data |
| **GET** | `/api/v1/privacy/account/deletion-eligibility` | `check_my_deletion_eligibility` | Check my deletion eligibility |
| **GET** | `/api/v1/privacy/account` | `get_account_status` | Get account status |
| **DELETE** | `/api/v1/privacy/account` | `delete_my_account` | Delete my account |
| **GET** | `/api/v1/privacy/account/request-deletion` | `check_deletion_request_status` | Check deletion request status |
| **POST** | `/api/v1/privacy/account/request-deletion` | `request_account_deletion` | Request account deletion |
| **GET** | `/api/v1/privacy/account/cancel-deletion` | `check_deletion_cancellation_status` | Check deletion cancellation status |
| **POST** | `/api/v1/privacy/account/cancel-deletion` | `cancel_account_deletion` | Cancel account deletion |
| **GET** | `/api/v1/privacy/staff/initiate-deletion` | `staff_initiate_deletion` | Staff initiate deletion |
| **POST** | `/api/v1/privacy/staff/initiate-deletion` | `staff_initiate_deletion` | Staff initiate deletion |
| **GET** | `/api/v1/privacy/staff/patron/{patron_id}/deletion-eligibility` | `staff_check_patron_deletion_eligibility` | Staff check patron deletion eligibility |
| **GET** | `/api/v1/privacy/staff/patron/{patron_id}/cancel-deletion` | `staff_cancel_patron_deletion` | Staff cancel patron deletion |
| **POST** | `/api/v1/privacy/staff/patron/{patron_id}/cancel-deletion` | `staff_cancel_patron_deletion` | Staff cancel patron deletion |
| **GET** | `/api/v1/privacy/settings` | `get_privacy_settings` | Get current patron privacy settings. |
| **PUT** | `/api/v1/privacy/settings` | `update_privacy_settings` | Update privacy settings |
| **GET** | `/api/v1/privacy/consent-records` | `get_my_consent_records` | Get my consent records |
| **POST** | `/api/v1/privacy/consent-records/withdraw` | `withdraw_consent` | Withdraw consent |
| **GET** | `/api/v1/privacy/data-sharing` | `get_my_data_sharing_log` | Get my data sharing log |
| **POST** | `/api/v1/privacy/correct` | `request_data_correction` | Request data correction |
| **GET** | `/api/v1/privacy/corrections` | `get_my_corrections` | Get my corrections |
| **POST** | `/api/v1/privacy/staff/corrections/{correction_id}/approve` | `staff_approve_correction` | Staff approve correction |
| **POST** | `/api/v1/privacy/staff/corrections/{correction_id}/reject` | `staff_reject_correction` | Staff reject correction |
| **GET** | `/api/v1/privacy/deletion-verification` | `get_deletion_verification` | Get deletion verification |
| **GET** | `/api/v1/privacy/export/complete` | `export_complete_data` | Export complete data |
| **POST** | `/api/v1/privacy/staff/data-sharing` | `staff_record_data_sharing` | Staff record data sharing |
| **GET** | `/api/v1/privacy/child/consent` | `get_child_consent` | Get /child/consent information. |
| **GET** | `/api/v1/privacy/child/register` | `get_child_register` | Get /child/register information. |
| **GET** | `/api/v1/privacy/child/resend-consent` | `get_child_resend_consent` | Get /child/resend-consent information. |

*32 endpoint(s)*

---

## Marketing Hub

*AI-powered marketing content generation*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/marketing-hub/ai-status` | `check_ai_status` | Check if the AI service is available. |
| **POST** | `/api/v1/marketing-hub/generate` | `generate_content` | Generate content |
| **POST** | `/api/v1/marketing-hub/save` | `save_content` | Save content |
| **GET** | `/api/v1/marketing-hub/history` | `list_saved_content` | List saved content |
| **DELETE** | `/api/v1/marketing-hub/history/{content_id}` | `delete_saved_content` | Delete saved content |
| **PUT** | `/api/v1/marketing-hub/history/{content_id}/favorite` | `toggle_favorite` | Toggle favorite |
| **GET** | `/api/v1/marketing-hub/programs` | `list_programs_for_context` | List programs for context |
| **GET** | `/api/v1/marketing-hub/events` | `list_events_for_context` | List events for context |

*8 endpoint(s)*

---

## Attendance

*Event and program attendance tracking*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/attendance/sessions` | `create_session` | Create session |
| **GET** | `/api/v1/attendance/sessions` | `list_sessions` | List sessions |
| **GET** | `/api/v1/attendance/sessions/{session_id}` | `get_session` | Get session |
| **PUT** | `/api/v1/attendance/sessions/{session_id}` | `update_session` | Update session |
| **POST** | `/api/v1/attendance/sessions/{session_id}/close` | `close_session` | Close session |
| **POST** | `/api/v1/attendance/sessions/{session_id}/finalize` | `finalize_session` | Finalize session |
| **POST** | `/api/v1/attendance/check-in/qr` | `check_in_qr` | Check in qr |
| **POST** | `/api/v1/attendance/check-in/library-card` | `check_in_library_card` | Check in library card |
| **POST** | `/api/v1/attendance/check-in/walk-in` | `check_in_walk_in` | Check in walk in |
| **POST** | `/api/v1/attendance/check-in/head-count` | `update_head_count` | Update head count |
| **GET** | `/api/v1/attendance/sessions/{session_id}/check-ins` | `get_session_check_ins` | Get session check ins |
| **POST** | `/api/v1/attendance/sessions/{session_id}/send-surveys` | `send_surveys` | Send surveys |
| **GET** | `/api/v1/attendance/dashboard` | `get_dashboard` | Get dashboard |
| **GET** | `/api/v1/attendance/trends` | `get_trends` | Get trends |
| **GET** | `/api/v1/attendance/roi` | `get_roi_report` | Get roi report |

*15 endpoint(s)*

---

## Interlibrary Loan

*Interlibrary loan requests and management*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/ill/requests` | `create_ill_request` | Create ill request |
| **GET** | `/api/v1/ill/requests/my` | `get_my_ill_requests` | Get my ill requests |
| **GET** | `/api/v1/ill/requests/{request_id}/tracking` | `get_request_tracking` | Get request tracking |
| **POST** | `/api/v1/ill/requests/{request_id}/cancel` | `cancel_ill_request` | Cancel ill request |
| **GET** | `/api/v1/ill/search-partners` | `search_partner_catalogs` | Search partner catalogs |
| **POST** | `/api/v1/ill/staff/requests` | `staff_create_ill_request` | Staff create ill request |
| **GET** | `/api/v1/ill/staff/requests` | `staff_list_ill_requests` | Staff list ill requests |
| **GET** | `/api/v1/ill/staff/requests/{request_id}` | `staff_get_ill_request` | Staff get ill request |
| **PATCH** | `/api/v1/ill/staff/requests/{request_id}` | `staff_update_ill_request` | Staff update ill request |
| **POST** | `/api/v1/ill/staff/requests/{request_id}/auto-search` | `staff_auto_search_and_submit` | Staff auto search and submit |
| **POST** | `/api/v1/ill/staff/requests/{request_id}/renew` | `staff_renew_ill_request` | Staff renew ill request |
| **POST** | `/api/v1/ill/staff/requests/{request_id}/tracking` | `staff_add_tracking_update` | Staff add tracking update |
| **GET** | `/api/v1/ill/staff/requests/{request_id}/shipping-label` | `get_return_shipping_label` | Get return shipping label |
| **POST** | `/api/v1/ill/staff/requests/{request_id}/costs` | `add_cost_record` | Add cost record |
| **GET** | `/api/v1/ill/staff/requests/{request_id}/costs` | `get_cost_records` | Get cost records |
| **GET** | `/api/v1/ill/staff/due-reminders` | `get_due_date_reminders` | Get due date reminders |
| **GET** | `/api/v1/ill/staff/reports/fill-rate` | `get_fill_rate_report` | Get fill rate report |
| **GET** | `/api/v1/ill/staff/reports/costs` | `get_cost_summary_report` | Get cost summary report |
| **GET** | `/api/v1/ill/staff/reports/reciprocal-dashboard` | `get_reciprocal_lending_dashboard` | Get reciprocal lending dashboard |
| **POST** | `/api/v1/ill/staff/partners` | `create_partner_library` | Create partner library |
| **GET** | `/api/v1/ill/staff/partners` | `list_partner_libraries` | List partner libraries |
| **GET** | `/api/v1/ill/staff/partners/{partner_id}` | `get_partner_library` | Get partner library |
| **PATCH** | `/api/v1/ill/staff/partners/{partner_id}` | `update_partner_library` | Update partner library |

*23 endpoint(s)*

---

## Program Planning

*Program planning templates, budgets, supplies, and evaluations*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/program-planning/templates` | `list_templates` | List templates |
| **GET** | `/api/v1/program-planning/templates/{template_id}` | `get_template` | Get template |
| **POST** | `/api/v1/program-planning/templates` | `create_template` | Create template |
| **PATCH** | `/api/v1/program-planning/templates/{template_id}` | `update_template` | Update template |
| **DELETE** | `/api/v1/program-planning/templates/{template_id}` | `delete_template` | Delete template |
| **POST** | `/api/v1/program-planning/templates/from-program/{program_id}` | `create_template_from_program` | Create template from program |
| **POST** | `/api/v1/program-planning/plans` | `create_plan` | Create plan |
| **GET** | `/api/v1/program-planning/plans/{plan_id}` | `get_plan` | Get plan |
| **GET** | `/api/v1/program-planning/plans/by-program/{program_id}` | `get_plan_by_program` | Get plan by program |
| **PATCH** | `/api/v1/program-planning/plans/{plan_id}` | `update_plan` | Update plan |
| **POST** | `/api/v1/program-planning/copy-program` | `copy_program` | Copy program |
| **POST** | `/api/v1/program-planning/budget-items` | `add_budget_item` | Add budget item |
| **PATCH** | `/api/v1/program-planning/budget-items/{item_id}` | `update_budget_item` | Update budget item |
| **DELETE** | `/api/v1/program-planning/budget-items/{item_id}` | `delete_budget_item` | Delete budget item |
| **GET** | `/api/v1/program-planning/supply-items/{plan_id}` | `get_supply_checklist` | Get supply checklist |
| **POST** | `/api/v1/program-planning/supply-items` | `add_supply_item` | Add supply item |
| **PATCH** | `/api/v1/program-planning/supply-items/{item_id}` | `update_supply_item` | Update supply item |
| **DELETE** | `/api/v1/program-planning/supply-items/{item_id}` | `delete_supply_item` | Delete supply item |
| **POST** | `/api/v1/program-planning/room-bookings` | `create_room_booking` | Create room booking |
| **POST** | `/api/v1/program-planning/equipment-bookings` | `create_equipment_booking` | Create equipment booking |
| **PATCH** | `/api/v1/program-planning/equipment-bookings/{booking_id}` | `update_equipment_booking` | Update equipment booking |
| **POST** | `/api/v1/program-planning/marketing-milestones` | `add_marketing_milestone` | Add marketing milestone |
| **PATCH** | `/api/v1/program-planning/marketing-milestones/{milestone_id}` | `update_marketing_milestone` | Update marketing milestone |
| **GET** | `/api/v1/program-planning/marketing-reminders` | `get_marketing_reminders` | Get marketing reminders |
| **POST** | `/api/v1/program-planning/volunteer-assignments` | `assign_volunteer` | Assign volunteer |
| **PATCH** | `/api/v1/program-planning/volunteer-assignments/{assignment_id}` | `update_volunteer_assignment` | Update volunteer assignment |
| **DELETE** | `/api/v1/program-planning/volunteer-assignments/{assignment_id}` | `delete_volunteer_assignment` | Delete volunteer assignment |
| **POST** | `/api/v1/program-planning/evaluations` | `create_evaluation` | Create evaluation |
| **PATCH** | `/api/v1/program-planning/evaluations/{eval_id}` | `update_evaluation` | Update evaluation |
| **GET** | `/api/v1/program-planning/evaluations/by-plan/{plan_id}` | `get_evaluation` | Get evaluation |
| **GET** | `/api/v1/program-planning/success-metrics` | `compare_success_metrics` | Compare success metrics |

*31 endpoint(s)*

---

## Weeding

*Smart weeding recommendations for collection management*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/weeding/summary` | `weeding_summary` | Get dashboard summary of weeding recommendations and collection health. |
| **POST** | `/api/v1/weeding/analyze` | `run_analysis` | Run analysis |
| **GET** | `/api/v1/weeding/candidates` | `list_candidates` | List candidates |
| **GET** | `/api/v1/weeding/candidates/{candidate_id}` | `get_candidate` | Get candidate |
| **POST** | `/api/v1/weeding/candidates` | `create_candidate` | Create candidate |
| **POST** | `/api/v1/weeding/candidates/{candidate_id}/review` | `review_candidate` | Review candidate |
| **POST** | `/api/v1/weeding/candidates/{candidate_id}/withdraw` | `withdraw_candidate` | Withdraw candidate |
| **POST** | `/api/v1/weeding/candidates/batch-approve` | `batch_approve` | Batch approve |
| **POST** | `/api/v1/weeding/candidates/batch-withdraw` | `batch_withdraw` | Batch withdraw |
| **GET** | `/api/v1/weeding/section-pressure` | `section_pressure` | Section pressure |
| **GET** | `/api/v1/weeding/duplicates` | `duplicate_detection` | Detect items with excessive duplicate copies. |
| **GET** | `/api/v1/weeding/superseded` | `superseded_editions` | Find items that have been superseded by newer editions. |
| **GET** | `/api/v1/weeding/rules` | `list_rules` | List all configured weeding rules. |
| **POST** | `/api/v1/weeding/rules` | `create_rule` | Create rule |
| **DELETE** | `/api/v1/weeding/rules/{rule_id}` | `delete_rule` | Delete rule |

*15 endpoint(s)*

---

## Patron Segmentation

*Patron tags, groups, and bulk operations*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/staff/tags` | `list_tags` | List tags |
| **POST** | `/api/v1/staff/tags` | `create_tag` | Create tag |
| **PUT** | `/api/v1/staff/tags/{tag_id}` | `update_tag` | Update tag |
| **DELETE** | `/api/v1/staff/tags/{tag_id}` | `delete_tag` | Delete tag |
| **GET** | `/api/v1/staff/tags/seed` | `seed_system_tags` | Seed system tags if they don't exist (admin only). |
| **POST** | `/api/v1/staff/tags/seed` | `seed_system_tags` | Seed system tags if they don't exist (admin only). |
| **GET** | `/api/v1/staff/patrons/{patron_id}/tags` | `get_patron_tags` | Get patron tags |
| **POST** | `/api/v1/staff/patrons/{patron_id}/tags` | `assign_tag_to_patron` | Assign tag to patron |
| **DELETE** | `/api/v1/staff/patrons/{patron_id}/tags/{tag_id}` | `remove_tag_from_patron` | Remove tag from patron |
| **GET** | `/api/v1/staff/patrons/{patron_id}/tags/{tag_id}` | `remove_tag_from_patron` | Remove tag from patron |
| **POST** | `/api/v1/staff/tags/bulk-assign` | `bulk_assign_tag` | Bulk assign tag |
| **GET** | `/api/v1/staff/tags/bulk-assign` | `bulk_assign_tag` | Bulk assign tag |
| **GET** | `/api/v1/staff/patron-groups` | `list_groups` | List groups |
| **POST** | `/api/v1/staff/patron-groups` | `create_group` | Create group |
| **GET** | `/api/v1/staff/patron-groups/{group_id}` | `get_group_detail` | Get group detail |
| **PUT** | `/api/v1/staff/patron-groups/{group_id}` | `update_group` | Update group |
| **DELETE** | `/api/v1/staff/patron-groups/{group_id}` | `delete_group` | Delete group |
| **POST** | `/api/v1/staff/patron-groups/{group_id}/members` | `add_group_member` | Add group member |
| **GET** | `/api/v1/staff/patron-groups/{group_id}/members` | `add_group_member` | Add group member |
| **POST** | `/api/v1/staff/patron-groups/{group_id}/members/bulk` | `bulk_add_group_members` | Bulk add group members |
| **GET** | `/api/v1/staff/patron-groups/{group_id}/members/bulk` | `bulk_add_group_members` | Bulk add group members |
| **DELETE** | `/api/v1/staff/patron-groups/{group_id}/members/{patron_id}` | `remove_group_member` | Remove group member |
| **GET** | `/api/v1/staff/patron-groups/{group_id}/members/{patron_id}` | `remove_group_member` | Remove group member |
| **GET** | `/api/v1/staff/patron-groups/{group_id}/stats` | `get_group_stats` | Get group stats |
| **POST** | `/api/v1/staff/patron-groups/{group_id}/message` | `send_group_message` | Send group message |
| **GET** | `/api/v1/staff/patron-groups/{group_id}/message` | `send_group_message` | Send group message |
| **GET** | `/api/v1/staff/patron-groups/{group_id}/export` | `export_group_members` | Export group members |
| **GET** | `/api/v1/staff/patrons/by-tag/{tag_id}` | `get_patrons_by_tag` | Get patrons by tag |
| **GET** | `/api/v1/staff/patrons/by-group/{group_id}` | `get_patrons_by_group` | Get patrons by group |

*29 endpoint(s)*

---

## Shelf Reading

*Shelf order verification*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/shelf-reading/sessions` | `list_sessions` | List sessions |
| **POST** | `/api/v1/shelf-reading/sessions` | `create_session` | Create session |
| **GET** | `/api/v1/shelf-reading/sessions/{session_id}` | `get_session` | Get session |
| **GET** | `/api/v1/shelf-reading/sessions/{session_id}/progress` | `get_session_progress` | Get session progress |
| **POST** | `/api/v1/shelf-reading/sessions/{session_id}/complete` | `complete_session` | Complete session |
| **POST** | `/api/v1/shelf-reading/sessions/{session_id}/pause` | `pause_session` | Pause session |
| **POST** | `/api/v1/shelf-reading/sessions/{session_id}/resume` | `resume_session` | Resume session |
| **POST** | `/api/v1/shelf-reading/sessions/{session_id}/cancel` | `cancel_session` | Cancel session |
| **POST** | `/api/v1/shelf-reading/sessions/{session_id}/scan` | `scan_item` | Scan item |
| **GET** | `/api/v1/shelf-reading/sessions/{session_id}/scans` | `list_session_scans` | List session scans |
| **GET** | `/api/v1/shelf-reading/schedules` | `list_schedules` | List schedules |
| **POST** | `/api/v1/shelf-reading/schedules` | `create_schedule` | Create schedule |
| **GET** | `/api/v1/shelf-reading/schedules/{schedule_id}` | `get_schedule` | Get schedule |
| **PATCH** | `/api/v1/shelf-reading/schedules/{schedule_id}` | `update_schedule` | Update schedule |
| **DELETE** | `/api/v1/shelf-reading/schedules/{schedule_id}` | `delete_schedule` | Delete schedule |
| **GET** | `/api/v1/shelf-reading/schedules/due` | `list_due_schedules` | List due schedules |
| **GET** | `/api/v1/shelf-reading/reports/accuracy` | `get_accuracy_report` | Get accuracy report |
| **GET** | `/api/v1/shelf-reading/reports/branches` | `get_branch_summaries` | Get accuracy summaries for all branches. |
| **GET** | `/api/v1/shelf-reading/reports/history/{branch_id}` | `get_historical_accuracy` | Get historical accuracy |
| **GET** | `/api/v1/shelf-reading/leaderboard` | `get_leaderboard` | Get leaderboard |

*20 endpoint(s)*

---

## Inventory

*Inventory management (copies, audits, sections)*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/inventory/copies` | `list_copies` | List copies |
| **GET** | `/api/v1/inventory/copies/{copy_id}` | `get_copy` | Get copy |
| **POST** | `/api/v1/inventory/copies` | `create_copy` | Create copy |
| **PATCH** | `/api/v1/inventory/copies/{copy_id}` | `update_copy` | Update copy |
| **POST** | `/api/v1/inventory/copies/{copy_id}/withdraw` | `withdraw_copy` | Withdraw copy |
| **POST** | `/api/v1/inventory/copies/{copy_id}/repair` | `repair_copy` | Repair copy |
| **GET** | `/api/v1/inventory/copies/{copy_id}/condition-history` | `get_condition_history` | Get condition history |
| **POST** | `/api/v1/inventory/copies/{copy_id}/condition` | `log_condition_change` | Log condition change |
| **GET** | `/api/v1/inventory/audits` | `list_audits` | List audits |
| **POST** | `/api/v1/inventory/audits` | `create_audit` | Create audit |
| **GET** | `/api/v1/inventory/audits/{audit_id}` | `get_audit` | Get audit |
| **GET** | `/api/v1/inventory/audits/{audit_id}/scan` | `get_scan_status` | Get scan status |
| **POST** | `/api/v1/inventory/audits/{audit_id}/scan` | `scan_item` | Scan item |
| **GET** | `/api/v1/inventory/audits/{audit_id}/complete` | `get_completion_status` | Get completion status |
| **POST** | `/api/v1/inventory/audits/{audit_id}/complete` | `complete_audit` | Complete audit |
| **GET** | `/api/v1/inventory/lookup/{barcode}` | `lookup_barcode` | Lookup barcode |
| **GET** | `/api/v1/inventory/copies/{copy_id}/condition` | `get_copies_condition_info` | Get copies condition info |
| **GET** | `/api/v1/inventory/copies/{copy_id}/repair` | `get_copies_repair_info` | Get copies repair info |
| **GET** | `/api/v1/inventory/sections` | `list_sections` | List all inventory sections (distinct locations) with item counts. |
| **GET** | `/api/v1/inventory/sections/{location}/items` | `get_section_items` | Get section items |
| **POST** | `/api/v1/inventory/audits/{audit_id}/scan/batch` | `batch_scan_items` | Batch scan items |
| **GET** | `/api/v1/inventory/copies/{copy_id}/withdraw` | `get_copies_withdraw_info` | Get copies withdraw info |

*22 endpoint(s)*

---

## Circulation Operations

*Book drops, card applications, claims returned, end-of-day/shift, print notices*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/book-drop/locations` | `create_book_drop` | Create book drop |
| **GET** | `/api/v1/book-drop/locations` | `list_book_drops` | List book drops |
| **GET** | `/api/v1/book-drop/locations/{book_drop_id}` | `get_book_drop` | Get book drop |
| **PATCH** | `/api/v1/book-drop/locations/{book_drop_id}` | `update_book_drop` | Update book drop |
| **DELETE** | `/api/v1/book-drop/locations/{book_drop_id}` | `delete_book_drop` | Delete book drop |
| **POST** | `/api/v1/book-drop/sessions` | `start_checkin_session` | Start checkin session |
| **GET** | `/api/v1/book-drop/sessions` | `list_sessions` | List sessions |
| **GET** | `/api/v1/book-drop/sessions/active` | `list_active_sessions` | List active sessions |
| **GET** | `/api/v1/book-drop/sessions/{session_id}` | `get_session` | Get session |
| **GET** | `/api/v1/book-drop/sessions/{session_id}/summary` | `get_session_summary` | Get session summary |
| **GET** | `/api/v1/book-drop/sessions/{session_id}/end` | `end_session` | End session |
| **POST** | `/api/v1/book-drop/sessions/{session_id}/end` | `end_session` | End session |
| **GET** | `/api/v1/book-drop/sessions/{session_id}/checkin` | `checkin_single_item` | Checkin single item |
| **POST** | `/api/v1/book-drop/sessions/{session_id}/checkin` | `checkin_single_item` | Checkin single item |
| **GET** | `/api/v1/book-drop/sessions/{session_id}/batch` | `checkin_batch` | Checkin batch |
| **POST** | `/api/v1/book-drop/sessions/{session_id}/batch` | `checkin_batch` | Checkin batch |
| **GET** | `/api/v1/book-drop/process-book-drop` | `process_book_drop` | Process book drop |
| **POST** | `/api/v1/book-drop/process-book-drop` | `process_book_drop` | Process book drop |
| **GET** | `/api/v1/book-drop/sessions/{session_id}/results` | `get_session_results` | Get session results |
| **GET** | `/api/v1/book-drop/exceptions` | `list_exceptions` | List exceptions |
| **POST** | `/api/v1/book-drop/exceptions/{exception_id}/resolve` | `resolve_exception` | Resolve exception |
| **GET** | `/api/v1/book-drop/statistics` | `get_statistics` | Get statistics |
| **GET** | `/api/v1/book-drop/statistics/summary` | `get_statistics_summary` | Get statistics summary |
| **POST** | `/api/v1/book-drop/sip2-devices` | `create_sip2_device` | Create sip2 device |
| **GET** | `/api/v1/book-drop/sip2-devices` | `list_sip2_devices` | List all SIP2 devices. |
| **GET** | `/api/v1/book-drop/sip2-devices/{device_id}` | `get_sip2_device` | Get sip2 device |
| **PATCH** | `/api/v1/book-drop/sip2-devices/{device_id}` | `update_sip2_device` | Update sip2 device |
| **GET** | `/api/v1/book-drop/sip2-devices/{device_id}/test` | `test_sip2_device` | Test sip2 device |
| **POST** | `/api/v1/book-drop/sip2-devices/{device_id}/test` | `test_sip2_device` | Test sip2 device |
| **POST** | `/api/v1/book-drop/sessions/{session_id}/fast-scan` | `fast_processing_scan` | Fast processing scan |
| **GET** | `/api/v1/book-drop/sessions/{session_id}/destination-summary` | `get_destination_summary` | Get destination summary |
| **POST** | `/api/v1/book-drop/check-in-results/{result_id}/resolve-claims-returned` | `resolve_claims_returned` | Resolve claims returned |
| **GET** | `/api/v1/book-drop/check-in-results/{result_id}/damage-check-required` | `get_damage_check_requirement` | Get damage check requirement |
| **POST** | `/api/v1/card-applications` | `submit_application` | Submit application |
| **GET** | `/api/v1/card-applications/check/{email}` | `check_application_status` | Check application status |
| **GET** | `/api/v1/card-applications/my` | `get_my_applications` | Get all applications submitted by the current user. |
| **GET** | `/api/v1/card-applications/staff` | `list_applications` | List applications |
| **GET** | `/api/v1/card-applications/staff/stats` | `get_application_stats` | Get statistics about card applications. |
| **GET** | `/api/v1/card-applications/staff/{application_id}` | `get_application` | Get application |
| **POST** | `/api/v1/card-applications/staff/{application_id}/review` | `review_application` | Review application |
| **POST** | `/api/v1/end-of-day/sessions` | `create_closing_session` | Create closing session |
| **GET** | `/api/v1/end-of-day/sessions/{session_id}` | `get_session` | Get session |
| **GET** | `/api/v1/end-of-day/sessions` | `list_sessions` | List sessions |
| **POST** | `/api/v1/end-of-day/sessions/{session_id}/complete` | `complete_session` | Complete session |
| **POST** | `/api/v1/end-of-day/tasks/{task_id}/execute` | `execute_task` | Execute task |
| **GET** | `/api/v1/end-of-day/tasks/{task_id}` | `get_task` | Get task |
| **POST** | `/api/v1/end-of-day/tasks/{task_id}/skip` | `skip_task` | Skip task |
| **POST** | `/api/v1/end-of-day/tasks/{task_id}/retry` | `retry_task` | Retry task |
| **POST** | `/api/v1/end-of-day/sessions/{session_id}/schedule-logout` | `schedule_auto_logout` | Schedule auto logout |
| **GET** | `/api/v1/end-of-day/statistics/{date_str}/{branch_location}` | `get_statistics` | Get statistics |
| **GET** | `/api/v1/end-of-day/statistics` | `list_statistics` | List statistics |
| **POST** | `/api/v1/end-of-day/quick-close` | `quick_close` | Quick close |
| **POST** | `/api/v1/staff/shift-sessions` | `create_shift_session` | Create a new end-of-shift checklist session |
| **GET** | `/api/v1/staff/shift-sessions/current` | `get_current_shift_session` | Get the current shift's checklist session |
| **PATCH** | `/api/v1/staff/checklist-items/{item_id}` | `update_checklist_item` | Update checklist item |
| **POST** | `/api/v1/staff/daily-wins` | `log_daily_win` | Log daily win |
| **GET** | `/api/v1/staff/daily-wins` | `get_daily_wins` | Get daily wins |
| **POST** | `/api/v1/staff/shift-sessions/{session_id}/complete` | `complete_shift_session` | Complete shift session |
| **GET** | `/api/v1/patron/claims-returned/policy` | `get_claims_policy` | Get claims policy |
| **POST** | `/api/v1/patron/claims-returned/file` | `file_claim` | File claim |
| **GET** | `/api/v1/patron/claims-returned/` | `list_my_claims` | List my claims |
| **GET** | `/api/v1/patron/claims-returned/{claim_id}` | `get_claim_details` | Get claim details |
| **GET** | `/api/v1/patron/claims-returned/eligible-checkouts` | `get_eligible_checkouts` | Get eligible checkouts |
| **GET** | `/api/v1/staff/print-notices/validate-address` | `validate_patron_address` | Validate patron address |
| **POST** | `/api/v1/staff/print-notices/validate-address` | `validate_patron_address` | Validate patron address |
| **GET** | `/api/v1/staff/print-notices/patrons/{patron_id}/notice-preference` | `update_patron_notice_preference` | Update patron notice preference |
| **PUT** | `/api/v1/staff/print-notices/patrons/{patron_id}/notice-preference` | `update_patron_notice_preference` | Update patron notice preference |
| **GET** | `/api/v1/staff/print-notices/patrons/{patron_id}/address-status` | `update_patron_address_status` | Update patron address status |
| **PUT** | `/api/v1/staff/print-notices/patrons/{patron_id}/address-status` | `update_patron_address_status` | Update patron address status |
| **GET** | `/api/v1/staff/print-notices/notices/overdue` | `create_overdue_notice` | Create overdue notice |
| **POST** | `/api/v1/staff/print-notices/notices/overdue` | `create_overdue_notice` | Create overdue notice |
| **GET** | `/api/v1/staff/print-notices/notices/fine` | `create_fine_notice` | Create fine notice |
| **POST** | `/api/v1/staff/print-notices/notices/fine` | `create_fine_notice` | Create fine notice |
| **GET** | `/api/v1/staff/print-notices/notices/hold-ready` | `create_hold_ready_notice` | Create hold ready notice |
| **POST** | `/api/v1/staff/print-notices/notices/hold-ready` | `create_hold_ready_notice` | Create hold ready notice |
| **GET** | `/api/v1/staff/print-notices/notices/account-expiring` | `create_account_expiring_notice` | Create account expiring notice |
| **POST** | `/api/v1/staff/print-notices/notices/account-expiring` | `create_account_expiring_notice` | Create account expiring notice |
| **GET** | `/api/v1/staff/print-notices/notices` | `list_notices` | List notices |
| **GET** | `/api/v1/staff/print-notices/notices/{notice_id}` | `get_notice` | Get notice |
| **GET** | `/api/v1/staff/print-notices/notices/{notice_id}/pdf` | `get_notice_pdf` | Get notice pdf |
| **POST** | `/api/v1/staff/print-notices/batches` | `create_batch` | Create batch |
| **GET** | `/api/v1/staff/print-notices/batches` | `list_batches` | List batches |
| **GET** | `/api/v1/staff/print-notices/batches/{batch_id}` | `get_batch` | Get batch |
| **GET** | `/api/v1/staff/print-notices/batches/{batch_id}/add-notices` | `check_batch_can_add_notices` | Check batch can add notices |
| **POST** | `/api/v1/staff/print-notices/batches/{batch_id}/add-notices` | `add_notices_to_batch` | Add notices to batch |
| **GET** | `/api/v1/staff/print-notices/batches/{batch_id}/add-pending` | `check_pending_notices` | Check pending notices |
| **POST** | `/api/v1/staff/print-notices/batches/{batch_id}/add-pending` | `add_all_pending_to_batch` | Add all pending to batch |
| **GET** | `/api/v1/staff/print-notices/batches/{batch_id}/merge` | `check_batch_merge_status` | Check batch merge status |
| **POST** | `/api/v1/staff/print-notices/batches/{batch_id}/merge` | `merge_batch_notices` | Merge batch notices |
| **GET** | `/api/v1/staff/print-notices/batches/{batch_id}/close` | `check_batch_closeable` | Check batch closeable |
| **POST** | `/api/v1/staff/print-notices/batches/{batch_id}/close` | `close_batch` | Close batch |
| **GET** | `/api/v1/staff/print-notices/batches/{batch_id}/generate-pdfs` | `check_batch_pdf_status` | Check batch pdf status |
| **POST** | `/api/v1/staff/print-notices/batches/{batch_id}/generate-pdfs` | `generate_batch_pdfs` | Generate batch pdfs |
| **GET** | `/api/v1/staff/print-notices/batches/{batch_id}/manifest` | `get_batch_manifest` | Get batch manifest |
| **GET** | `/api/v1/staff/print-notices/batches/{batch_id}/mark-printed` | `check_batch_print_status` | Check batch print status |
| **POST** | `/api/v1/staff/print-notices/batches/{batch_id}/mark-printed` | `mark_batch_printed` | Mark batch printed |
| **GET** | `/api/v1/staff/print-notices/batches/{batch_id}/mark-mailed` | `check_batch_mail_status` | Check batch mail status |
| **POST** | `/api/v1/staff/print-notices/batches/{batch_id}/mark-mailed` | `mark_batch_mailed` | Mark batch mailed |
| **GET** | `/api/v1/staff/print-notices/notices/{notice_id}/returned` | `mark_notice_returned` | Mark notice returned |
| **POST** | `/api/v1/staff/print-notices/notices/{notice_id}/returned` | `mark_notice_returned` | Mark notice returned |
| **GET** | `/api/v1/staff/print-notices/notices/bulk-returned` | `mark_notices_bulk_returned` | Mark notices bulk returned |
| **POST** | `/api/v1/staff/print-notices/notices/bulk-returned` | `mark_notices_bulk_returned` | Mark notices bulk returned |
| **GET** | `/api/v1/staff/print-notices/cost-config` | `get_cost_config` | Get the current cost configuration. |
| **POST** | `/api/v1/staff/print-notices/cost-config` | `update_cost_config` | Update cost config |
| **GET** | `/api/v1/staff/print-notices/cost-summary` | `get_cost_summary` | Get cost summary |
| **GET** | `/api/v1/staff/print-notices/history` | `get_notice_history` | Get notice history |
| **GET** | `/api/v1/staff/print-notices/patrons-requiring-print` | `get_patrons_requiring_print_notices` | Get patrons requiring print notices |
| **GET** | `/api/v1/staff/print-notices/dashboard-stats` | `get_print_notice_dashboard_stats` | Get dashboard statistics for print notices. |

*108 endpoint(s)*

---

## Patron Extended

*SMS and patron engagement*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/patron-engagement/celebrate-100th-checkout/{user_id}` | `celebrate_100th_checkout` | Celebrate 100th checkout |
| **POST** | `/api/v1/patron-engagement/celebrate-card-anniversary/{user_id}` | `celebrate_card_anniversary` | Celebrate card anniversary |
| **POST** | `/api/v1/patron-engagement/send-event-thank-you/{user_id}` | `send_event_thank_you` | Send event thank you |
| **GET** | `/api/v1/sms/verify/initiate` | `initiate_phone_verification` | Initiate phone verification |
| **POST** | `/api/v1/sms/verify/initiate` | `initiate_phone_verification` | Initiate phone verification |
| **GET** | `/api/v1/sms/verify/confirm` | `confirm_phone_verification` | Confirm phone verification |
| **POST** | `/api/v1/sms/verify/confirm` | `confirm_phone_verification` | Confirm phone verification |
| **GET** | `/api/v1/sms/verify/resend` | `resend_verification_code` | Resend verification code |
| **POST** | `/api/v1/sms/verify/resend` | `resend_verification_code` | Resend verification code |
| **GET** | `/api/v1/sms/preferences` | `get_sms_preferences` | Get current user's SMS notification preferences. |
| **PUT** | `/api/v1/sms/preferences` | `update_sms_preferences` | Update sms preferences |
| **GET** | `/api/v1/sms/phone` | `remove_verified_phone` | Remove verified phone and disable SMS notifications. |
| **DELETE** | `/api/v1/sms/phone` | `remove_verified_phone` | Remove verified phone and disable SMS notifications. |
| **PUT** | `/api/v1/sms/dnd` | `update_dnd_hours` | Update dnd hours |
| **DELETE** | `/api/v1/sms/dnd` | `disable_dnd_hours` | Disable Do Not Disturb hours for the current user. |
| **GET** | `/api/v1/sms/webhook/status` | `twilio_status_callback` | Twilio status callback |
| **POST** | `/api/v1/sms/webhook/status` | `twilio_status_callback` | Twilio status callback |
| **GET** | `/api/v1/sms/webhook/incoming` | `twilio_incoming_message` | Twilio incoming message |
| **POST** | `/api/v1/sms/webhook/incoming` | `twilio_incoming_message` | Twilio incoming message |
| **GET** | `/api/v1/sms/staff/send` | `staff_send_sms` | Staff send sms |
| **POST** | `/api/v1/sms/staff/send` | `staff_send_sms` | Staff send sms |
| **GET** | `/api/v1/sms/staff/bulk` | `staff_bulk_sms` | Staff bulk sms |
| **POST** | `/api/v1/sms/staff/bulk` | `staff_bulk_sms` | Staff bulk sms |
| **GET** | `/api/v1/sms/staff/queue` | `get_sms_queue` | Get sms queue |
| **GET** | `/api/v1/sms/staff/stats` | `get_sms_stats` | Get sms stats |
| **GET** | `/api/v1/sms/staff/patron/{patron_id}/history` | `get_patron_sms_history` | Get patron sms history |
| **GET** | `/api/v1/sms/admin/dnd/global` | `get_global_dnd` | Get global Do Not Disturb configuration. |
| **PUT** | `/api/v1/sms/admin/dnd/global` | `set_global_dnd` | Set global dnd |
| **GET** | `/api/v1/sms/dnd` | `get_dnd` | Get /dnd information. |

*29 endpoint(s)*

---

## Cataloging & Metadata

*Linked data, SPARQL, Gutenberg, LCSH, and manga cataloging*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/gutenberg/search` | `search_books` | Search books |
| **POST** | `/api/v1/gutenberg/search` | `search_books_post` | Search books post |
| **GET** | `/api/v1/gutenberg/books/{book_id}` | `get_book` | Get book |
| **GET** | `/api/v1/gutenberg/books/gutenberg/{gutenberg_id}` | `get_book_by_gutenberg_id` | Get book by gutenberg id |
| **GET** | `/api/v1/gutenberg/popular` | `get_popular_books` | Get popular books |
| **POST** | `/api/v1/gutenberg/downloads` | `record_download` | Record download |
| **GET** | `/api/v1/gutenberg/downloads` | `get_my_downloads` | Get my downloads |
| **GET** | `/api/v1/gutenberg/downloads/user/{user_id}` | `get_user_downloads` | Get user downloads |
| **POST** | `/api/v1/gutenberg/favorites` | `add_favorite` | Add favorite |
| **DELETE** | `/api/v1/gutenberg/favorites/{book_id}` | `remove_favorite` | Remove favorite |
| **GET** | `/api/v1/gutenberg/favorites` | `get_my_favorites` | Get my favorites |
| **GET** | `/api/v1/gutenberg/dashboard` | `get_patron_dashboard` | Get patron's Gutenberg dashboard with downloads, favorites, and recommendations. |
| **GET** | `/api/v1/gutenberg/stats` | `get_statistics` | Get Gutenberg usage statistics. Staff and above. |
| **GET** | `/api/v1/gutenberg/sync/status` | `get_sync_status` | Get catalog sync status. Staff and above. |
| **GET** | `/api/v1/gutenberg/sync` | `trigger_sync` | Trigger sync |
| **POST** | `/api/v1/gutenberg/sync` | `trigger_sync` | Trigger sync |
| **GET** | `/api/v1/cataloging/subjects/autocomplete` | `autocomplete_subjects` | Autocomplete subjects |
| **GET** | `/api/v1/cataloging/subjects/validate` | `validate_subject` | Validate subject |
| **GET** | `/api/v1/cataloging/subjects/browse` | `browse_subjects` | Browse subjects |
| **GET** | `/api/v1/linked-data/works` | `list_works` | List works |
| **GET** | `/api/v1/linked-data/works/{work_id}` | `get_work` | Get work |
| **POST** | `/api/v1/linked-data/works` | `create_work` | Create work |
| **PATCH** | `/api/v1/linked-data/works/{work_id}` | `update_work` | Update work |
| **DELETE** | `/api/v1/linked-data/works/{work_id}` | `delete_work` | Delete work |
| **GET** | `/api/v1/linked-data/instances` | `list_instances` | List instances |
| **GET** | `/api/v1/linked-data/instances/{instance_id}` | `get_instance` | Get instance |
| **POST** | `/api/v1/linked-data/instances` | `create_instance` | Create instance |
| **GET** | `/api/v1/linked-data/items` | `list_items` | List items |
| **GET** | `/api/v1/linked-data/items/{item_id}` | `get_item` | Get item |
| **POST** | `/api/v1/linked-data/items` | `create_item` | Create item |
| **GET** | `/api/v1/linked-data/contributors/{contributor_id}` | `get_contributor` | Get contributor |
| **POST** | `/api/v1/linked-data/contributors` | `create_contributor` | Create contributor |
| **GET** | `/api/v1/linked-data/subjects/{subject_id}` | `get_subject` | Get subject |
| **GET** | `/api/v1/linked-data/subjects` | `create_subject` | Create subject |
| **POST** | `/api/v1/linked-data/subjects` | `create_subject` | Create subject |
| **POST** | `/api/v1/linked-data/convert/marc-to-bibframe` | `convert_marc_to_bibframe` | Convert marc to bibframe |
| **POST** | `/api/v1/linked-data/import/loc/search` | `search_loc_bibframe` | Search loc bibframe |
| **POST** | `/api/v1/linked-data/import/loc` | `import_from_loc` | Import from loc |
| **GET** | `/api/v1/linked-data/schema-org/work/{work_id}` | `get_work_schema_org` | Get work schema org |
| **GET** | `/api/v1/linked-data/schema-org/instance/{instance_id}` | `get_instance_schema_org` | Get instance schema org |
| **GET** | `/api/v1/linked-data/schema-org/catalog/{catalog_item_id}` | `get_catalog_item_schema_org` | Get catalog item schema org |
| **GET** | `/api/v1/linked-data/schema-org/library` | `get_library_schema_org` | Get Schema.org JSON-LD for the library organization. |
| **POST** | `/api/v1/linked-data/export/rdf` | `export_rdf` | Export rdf |
| **GET** | `/api/v1/linked-data/authority-links` | `list_authority_links` | List authority links |
| **POST** | `/api/v1/linked-data/authority-links` | `create_authority_link` | Create authority link |
| **GET** | `/api/v1/linked-data/authority-links/lookup/{source}/{authority_id}` | `lookup_authority` | Lookup authority |
| **GET** | `/api/v1/manga-cataloging/templates` | `list_manga_templates` | List all available manga cataloging templates |
| **GET** | `/api/v1/manga-cataloging/templates/{template_id}` | `get_manga_template` | Get manga template |
| **POST** | `/api/v1/manga-cataloging/templates` | `create_manga_template` | Create manga template |
| **PUT** | `/api/v1/manga-cataloging/templates/{template_id}` | `update_manga_template` | Update manga template |
| **DELETE** | `/api/v1/manga-cataloging/templates/{template_id}` | `delete_manga_template` | Delete manga template |
| **GET** | `/api/v1/manga-cataloging/volumes` | `list_manga_volumes` | List manga volumes |
| **GET** | `/api/v1/manga-cataloging/volumes/{volume_id}` | `get_manga_volume` | Get manga volume |
| **POST** | `/api/v1/manga-cataloging/volumes` | `create_manga_volume` | Create manga volume |
| **PUT** | `/api/v1/manga-cataloging/volumes/{volume_id}` | `update_manga_volume` | Update manga volume |
| **DELETE** | `/api/v1/manga-cataloging/volumes/{volume_id}` | `delete_manga_volume` | Delete manga volume |
| **POST** | `/api/v1/manga-cataloging/quick-add-volume` | `quick_add_manga_volume` | Quick add manga volume |
| **POST** | `/api/v1/manga-cataloging/copy-and-increment` | `copy_and_increment_volume` | Copy and increment volume |
| **POST** | `/api/v1/manga-cataloging/batch-create-volumes` | `batch_create_manga_volumes` | Batch create manga volumes |
| **GET** | `/api/v1/manga-cataloging/isbn/{isbn}/cover` | `fetch_cover_from_isbn` | Fetch cover from isbn |
| **GET** | `/api/v1/manga-cataloging/isbn/{isbn}/lookup` | `isbn_lookup_autofill` | Isbn lookup autofill |
| **GET** | `/api/v1/manga-cataloging/series/{series_title}/info` | `get_series_info` | Get series info |
| **GET** | `/api/v1/manga-cataloging/stats` | `get_manga_cataloging_stats` | Get statistics on manga cataloging usage |
| **GET** | `/api/v1/sparql/query` | `sparql_query_get` | Sparql query get |
| **POST** | `/api/v1/sparql/query` | `sparql_query_post` | Sparql query post |
| **GET** | `/api/v1/sparql` | `sparql_service_description` | Sparql service description |
| **GET** | `/api/v1/sparql/prefixes` | `get_prefixes` | Get prefixes |
| **GET** | `/api/v1/sparql/examples` | `get_example_queries` | Get example queries |

*68 endpoint(s)*

---

## Free Ebooks

*Open Library, Standard Ebooks, LibriVox, Feedbooks, and ManyBooks catalogs*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/feedbooks/search` | `search_books` | Search books |
| **GET** | `/api/v1/feedbooks/books/{book_id}` | `get_book` | Get book |
| **POST** | `/api/v1/feedbooks/downloads` | `record_download` | Record download |
| **POST** | `/api/v1/feedbooks/favorites` | `add_favorite` | Add favorite |
| **DELETE** | `/api/v1/feedbooks/favorites/{book_id}` | `remove_favorite` | Remove favorite |
| **GET** | `/api/v1/feedbooks/stats` | `get_statistics` | Get Feedbooks usage statistics. Staff and above. |
| **POST** | `/api/v1/feedbooks/sync` | `trigger_sync` | Trigger sync |
| **GET** | `/api/v1/free-ebooks/search` | `unified_search` | Unified search |
| **GET** | `/api/v1/free-ebooks/overview` | `get_overview` | Get an overview of all available free ebook sources and their catalog sizes. |
| **POST** | `/api/v1/free-ebooks/ingest` | `ingest_to_catalog` | Ingest to catalog |
| **GET** | `/api/v1/free-ebooks/ingestion-status` | `get_ingestion_status` | Get the ingestion status showing how many records from each source |
| **GET** | `/api/v1/librivox/search` | `search_audiobooks` | Search audiobooks |
| **GET** | `/api/v1/librivox/audiobooks/{book_id}` | `get_audiobook` | Get audiobook |
| **POST** | `/api/v1/librivox/listens` | `record_listen` | Record listen |
| **POST** | `/api/v1/librivox/favorites` | `add_favorite` | Add favorite |
| **DELETE** | `/api/v1/librivox/favorites/{audiobook_id}` | `remove_favorite` | Remove favorite |
| **GET** | `/api/v1/librivox/stats` | `get_statistics` | Get LibriVox usage statistics. Staff and above. |
| **POST** | `/api/v1/librivox/sync` | `trigger_sync` | Trigger sync |
| **GET** | `/api/v1/manybooks/search` | `search_books` | Search books |
| **GET** | `/api/v1/manybooks/books/{book_id}` | `get_book` | Get book |
| **POST** | `/api/v1/manybooks/downloads` | `record_download` | Record download |
| **POST** | `/api/v1/manybooks/favorites` | `add_favorite` | Add favorite |
| **DELETE** | `/api/v1/manybooks/favorites/{book_id}` | `remove_favorite` | Remove favorite |
| **GET** | `/api/v1/manybooks/stats` | `get_statistics` | Get ManyBooks usage statistics. Staff and above. |
| **POST** | `/api/v1/manybooks/sync` | `trigger_sync` | Trigger sync |
| **GET** | `/api/v1/open-library/search` | `search_books` | Search books |
| **GET** | `/api/v1/open-library/books/{book_id}` | `get_book` | Get book |
| **POST** | `/api/v1/open-library/downloads` | `record_download` | Record download |
| **POST** | `/api/v1/open-library/favorites` | `add_favorite` | Add favorite |
| **DELETE** | `/api/v1/open-library/favorites/{book_id}` | `remove_favorite` | Remove favorite |
| **GET** | `/api/v1/open-library/stats` | `get_statistics` | Get Open Library usage statistics. Staff and above. |
| **POST** | `/api/v1/open-library/sync` | `trigger_sync` | Trigger sync |
| **GET** | `/api/v1/open-library/sync/status` | `get_sync_status` | Get catalog sync status. Staff and above. |
| **GET** | `/api/v1/standard-ebooks/search` | `search_books` | Search books |
| **GET** | `/api/v1/standard-ebooks/books/{book_id}` | `get_book` | Get book |
| **POST** | `/api/v1/standard-ebooks/downloads` | `record_download` | Record download |
| **POST** | `/api/v1/standard-ebooks/favorites` | `add_favorite` | Add favorite |
| **DELETE** | `/api/v1/standard-ebooks/favorites/{book_id}` | `remove_favorite` | Remove favorite |
| **GET** | `/api/v1/standard-ebooks/stats` | `get_statistics` | Get Standard Ebooks usage statistics. Staff and above. |
| **POST** | `/api/v1/standard-ebooks/sync` | `trigger_sync` | Trigger sync |

*40 endpoint(s)*

---

## Compliance & Security

*Compliance, law enforcement, monitoring, and threat response*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/compliance/dashboard` | `get_compliance_dashboard` | Get compliance dashboard |
| **GET** | `/api/v1/compliance/alerts` | `get_compliance_alerts` | Get compliance alerts |
| **GET** | `/api/v1/compliance/ada` | `get_ada_compliance` | Get current ADA accessibility compliance status. |
| **PUT** | `/api/v1/compliance/ada` | `update_ada_compliance` | Update ada compliance |
| **GET** | `/api/v1/compliance/cipa` | `get_cipa_compliance` | Get current CIPA compliance status. |
| **PUT** | `/api/v1/compliance/cipa` | `update_cipa_compliance` | Update cipa compliance |
| **GET** | `/api/v1/compliance/coppa` | `get_coppa_compliance` | Get current COPPA compliance status. |
| **PUT** | `/api/v1/compliance/coppa` | `update_coppa_compliance` | Update coppa compliance |
| **GET** | `/api/v1/compliance/pci` | `get_pci_compliance` | Get current PCI DSS compliance status. |
| **PUT** | `/api/v1/compliance/pci` | `update_pci_compliance` | Update pci compliance |
| **GET** | `/api/v1/compliance/insurance` | `list_insurance_policies` | List insurance policies |
| **POST** | `/api/v1/compliance/insurance` | `create_insurance_policy` | Create insurance policy |
| **GET** | `/api/v1/compliance/insurance/{policy_id}` | `get_insurance_policy` | Get insurance policy |
| **PUT** | `/api/v1/compliance/insurance/{policy_id}` | `update_insurance_policy` | Update insurance policy |
| **GET** | `/api/v1/compliance/inspections` | `list_safety_inspections` | List safety inspections |
| **POST** | `/api/v1/compliance/inspections` | `create_safety_inspection` | Create safety inspection |
| **GET** | `/api/v1/compliance/certifications` | `list_staff_certifications` | List staff certifications |
| **POST** | `/api/v1/compliance/certifications` | `create_staff_certification` | Create staff certification |
| **GET** | `/api/v1/compliance/certifications/expiring-soon` | `get_expiring_certifications` | Get expiring certifications |
| **GET** | `/api/v1/compliance/policies` | `list_policy_reviews` | List policy reviews |
| **POST** | `/api/v1/compliance/policies` | `create_policy_review` | Create policy review |
| **GET** | `/api/v1/compliance/audit/{audit_type}` | `get_audit_checklist` | Get audit checklist |
| **POST** | `/api/v1/compliance/audit` | `create_audit_checklist` | Create audit checklist |
| **PUT** | `/api/v1/compliance/audit/{checklist_id}/item/{item_id}` | `update_audit_item` | Update audit item |
| **GET** | `/api/v1/compliance/incidents` | `list_incidents` | List incidents |
| **POST** | `/api/v1/compliance/incidents` | `create_liability_incident` | Create liability incident |
| **POST** | `/api/v1/law-enforcement/requests` | `create_request` | Create request |
| **GET** | `/api/v1/law-enforcement/requests` | `list_requests` | List requests |
| **GET** | `/api/v1/law-enforcement/requests/{request_id}` | `get_request` | Get request |
| **PATCH** | `/api/v1/law-enforcement/requests/{request_id}` | `update_request` | Update request |
| **POST** | `/api/v1/law-enforcement/requests/{request_id}/legal-review` | `update_legal_review` | Update legal review |
| **POST** | `/api/v1/law-enforcement/requests/{request_id}/workflow-status` | `update_workflow_status` | Update workflow status |
| **GET** | `/api/v1/law-enforcement/requests/{request_id}/checklist` | `get_checklist` | Get checklist |
| **PATCH** | `/api/v1/law-enforcement/requests/{request_id}/checklist/{item_type}` | `update_checklist_item` | Update checklist item |
| **POST** | `/api/v1/law-enforcement/requests/{request_id}/response` | `record_response` | Record response |
| **POST** | `/api/v1/law-enforcement/requests/{request_id}/patron-notification` | `record_patron_notification` | Record patron notification |
| **POST** | `/api/v1/law-enforcement/requests/{request_id}/export-patron-data` | `export_patron_data` | Export patron data |
| **GET** | `/api/v1/law-enforcement/requests/{request_id}/audit-log` | `get_audit_log` | Get audit log |
| **POST** | `/api/v1/law-enforcement/requests/{request_id}/notes` | `add_note` | Add note |
| **POST** | `/api/v1/law-enforcement/reports/transparency` | `generate_transparency_report` | Generate transparency report |
| **GET** | `/api/v1/law-enforcement/reports/transparency/{year}` | `get_transparency_report` | Get transparency report |
| **GET** | `/api/v1/law-enforcement/templates` | `list_templates` | List templates |
| **POST** | `/api/v1/law-enforcement/templates` | `create_template` | Create template |
| **GET** | `/api/v1/law-enforcement/templates/{template_id}/render/{request_id}` | `render_template` | Render template |
| **GET** | `/api/v1/law-enforcement/stats` | `get_statistics` | Get overall statistics for law enforcement requests. |
| **GET** | `/api/v1/admin/monitoring/privacy-alerts` | `get_privacy_alerts` | Get privacy alerts |
| **POST** | `/api/v1/admin/monitoring/privacy-alerts/{alert_id}/acknowledge` | `acknowledge_privacy_alert` | Acknowledge privacy alert |
| **GET** | `/api/v1/admin/monitoring/moderation-queue-status` | `get_moderation_queue_status` | Get comprehensive moderation queue status. |
| **POST** | `/api/v1/admin/monitoring/moderation-alerts/{alert_id}/resolve` | `resolve_moderation_alert` | Resolve moderation alert |
| **GET** | `/api/v1/admin/monitoring/system-health` | `get_system_health` | Get system health |
| **GET** | `/api/v1/admin/monitoring/memory-usage` | `get_memory_usage` | Get memory usage |
| **GET** | `/api/v1/admin/monitoring/http-405-metrics` | `get_http_405_metrics` | Get http 405 metrics |
| **GET** | `/api/v1/admin/monitoring/http-405-trend` | `get_http_405_trend` | Get http 405 trend |
| **GET** | `/api/v1/admin/monitoring/http-405-debug/{method}/{path:path}` | `get_http_405_debug` | Get http 405 debug |
| **GET** | `/api/v1/admin/monitoring/http-405-health` | `get_http_405_health` | Get health status of the 405 monitoring system. |
| **POST** | `/api/v1/admin/monitoring/http-405-test` | `test_http_405_monitoring` | Test http 405 monitoring |
| **POST** | `/api/v1/admin/monitoring/check-privacy-alerts` | `check_privacy_alerts` | Manually trigger privacy alert detection. |
| **POST** | `/api/v1/admin/monitoring/check-moderation-alerts` | `check_moderation_alerts` | Manually trigger moderation alert detection. |
| **POST** | `/api/v1/admin/monitoring/send-daily-digest` | `send_daily_digest` | Send daily digest of alerts to admin staff. |
| **GET** | `/api/v1/admin/monitoring/thresholds` | `get_thresholds` | Get thresholds |
| **PUT** | `/api/v1/admin/monitoring/thresholds/{threshold_id}` | `update_threshold` | Update threshold |
| **GET** | `/api/v1/admin/monitoring/app-metrics` | `get_app_metrics` | Get app metrics |
| **GET** | `/api/v1/admin/monitoring/notification-dlq-status` | `get_notification_dlq_status` | Get notification dlq status |
| **POST** | `/api/v1/threat-response/alerts` | `initiate_threat_alert` | Initiate threat alert |
| **POST** | `/api/v1/threat-response/alerts/{alert_id}/lockdown` | `initiate_lockdown` | Initiate lockdown |
| **POST** | `/api/v1/threat-response/alerts/{alert_id}/staff-checkin` | `staff_check_in` | Staff check in |
| **GET** | `/api/v1/threat-response/branches/{branch_id}/evacuation-routes` | `get_evacuation_routes` | Get evacuation routes |
| **GET** | `/api/v1/threat-response/branches/{branch_id}/rally-points` | `get_rally_points` | Get rally points |
| **POST** | `/api/v1/threat-response/alerts/{alert_id}/evacuate` | `initiate_evacuation` | Initiate evacuation |
| **POST** | `/api/v1/threat-response/alerts/{alert_id}/reunify` | `reunify_child` | Reunify child |
| **POST** | `/api/v1/threat-response/alerts/{alert_id}/notify-parents` | `notify_parents` | Notify parents |
| **POST** | `/api/v1/threat-response/alerts/{alert_id}/media-statement` | `issue_media_statement` | Issue media statement |
| **POST** | `/api/v1/threat-response/alerts/{alert_id}/all-clear` | `issue_all_clear` | Issue all clear |
| **GET** | `/api/v1/threat-response/alerts/{alert_id}/status` | `get_threat_status` | Get threat status |

*74 endpoint(s)*

---

## Operational Tools

*Workflows, knowledge base, support, lifecycle, training, material costs, and rubrics*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/knowledge` | `search_knowledge_base` | Search knowledge base |
| **GET** | `/api/v1/knowledge/read-alikes` | `get_read_alikes` | Get read alikes |
| **GET** | `/api/v1/knowledge/faqs` | `get_faqs` | Get faqs |
| **GET** | `/api/v1/knowledge/{entry_id}` | `get_knowledge_entry` | Get a single knowledge base entry by ID |
| **GET** | `/api/v1/knowledge/{entry_id}/helpful` | `mark_entry_helpful` | Mark a knowledge entry as helpful |
| **POST** | `/api/v1/knowledge/{entry_id}/helpful` | `mark_entry_helpful` | Mark a knowledge entry as helpful |
| **POST** | `/api/v1/knowledge/admin/entries` | `create_knowledge_entry` | Create knowledge entry |
| **GET** | `/api/v1/knowledge/admin/entries/{entry_id}` | `get_admin_knowledge_entry` | Get admin knowledge entry |
| **PUT** | `/api/v1/knowledge/admin/entries/{entry_id}` | `update_knowledge_entry` | Update knowledge entry |
| **DELETE** | `/api/v1/knowledge/admin/entries/{entry_id}` | `delete_knowledge_entry` | Delete knowledge entry |
| **GET** | `/api/v1/knowledge/admin/entries/stats/summary` | `get_knowledge_stats` | Get knowledge base statistics (staff/admin only) |
| **GET** | `/api/v1/lifecycle/item-copy/{copy_id}` | `get_item_copy_lifecycle` | Get item copy lifecycle |
| **GET** | `/api/v1/lifecycle/item/{item_id}` | `get_catalog_item_lifecycle` | Get catalog item lifecycle |
| **POST** | `/api/v1/lifecycle/events` | `create_manual_lifecycle_event` | Create manual lifecycle event |
| **GET** | `/api/v1/material-costs` | `get_material_costs` | Get material costs |
| **GET** | `/api/v1/material-costs/summary` | `get_cost_summary` | Get cost summary |
| **GET** | `/api/v1/rubrics` | `list_rubrics` | List rubrics |
| **GET** | `/api/v1/rubrics/categories` | `list_rubric_categories` | Get list of all unique rubric categories. |
| **GET** | `/api/v1/rubrics/{rubric_id}` | `get_rubric` | Get rubric |
| **POST** | `/api/v1/rubrics` | `create_rubric` | Create rubric |
| **PUT** | `/api/v1/rubrics/{rubric_id}` | `update_rubric` | Update rubric |
| **DELETE** | `/api/v1/rubrics/{rubric_id}` | `delete_rubric` | Delete rubric |
| **GET** | `/api/v1/rubrics/{rubric_id}/criteria` | `add_criterion` | Add criterion |
| **POST** | `/api/v1/rubrics/{rubric_id}/criteria` | `add_criterion` | Add criterion |
| **GET** | `/api/v1/rubrics/{rubric_id}/criteria/bulk` | `add_criteria_bulk` | Add criteria bulk |
| **POST** | `/api/v1/rubrics/{rubric_id}/criteria/bulk` | `add_criteria_bulk` | Add criteria bulk |
| **PUT** | `/api/v1/rubrics/{rubric_id}/criteria/{criterion_id}` | `update_criterion` | Update criterion |
| **GET** | `/api/v1/rubrics/{rubric_id}/criteria/{criterion_id}` | `delete_criterion` | Delete criterion |
| **DELETE** | `/api/v1/rubrics/{rubric_id}/criteria/{criterion_id}` | `delete_criterion` | Delete criterion |
| **POST** | `/api/v1/rubrics/{rubric_id}/assessments` | `create_assessment` | Create assessment |
| **GET** | `/api/v1/rubrics/{rubric_id}/assessments` | `list_my_assessments` | List my assessments |
| **GET** | `/api/v1/rubrics/{rubric_id}/assessments/{assessment_id}` | `get_assessment` | Get assessment |
| **PUT** | `/api/v1/rubrics/{rubric_id}/assessments/{assessment_id}` | `update_assessment` | Update assessment |
| **DELETE** | `/api/v1/rubrics/{rubric_id}/assessments/{assessment_id}` | `delete_assessment` | Delete assessment |
| **GET** | `/api/v1/rubrics/{rubric_id}/stats` | `get_rubric_stats` | Get rubric stats |
| **POST** | `/api/v1/support/tickets` | `create_support_ticket` | Create support ticket |
| **GET** | `/api/v1/support/tickets/user/me` | `get_user_support_tickets` | Get user support tickets |
| **GET** | `/api/v1/support/tickets/{ticket_id}` | `get_support_ticket` | Get support ticket |
| **PATCH** | `/api/v1/support/tickets/{ticket_id}` | `update_support_ticket` | Update support ticket |
| **POST** | `/api/v1/support/tickets/{ticket_id}/notes` | `add_support_ticket_note` | Add support ticket note |
| **POST** | `/api/v1/support/tickets/{ticket_id}/close` | `close_support_ticket` | Close support ticket |
| **GET** | `/api/v1/support/tickets` | `list_support_tickets` | List support tickets |
| **GET** | `/api/v1/training/skills` | `list_skills` | List skills |
| **GET** | `/api/v1/training/skills/{skill_id}` | `get_skill` | Get skill |
| **POST** | `/api/v1/training/skills` | `create_skill` | Create skill |
| **PUT** | `/api/v1/training/skills/{skill_id}` | `update_skill` | Update skill |
| **DELETE** | `/api/v1/training/skills/{skill_id}` | `delete_skill` | Delete skill |
| **GET** | `/api/v1/training/skills/gap-analysis` | `get_skill_gap_analysis` | Get skill gap analysis |
| **GET** | `/api/v1/training/skills/{skill_id}/questions` | `get_skill_questions` | Get skill questions |
| **POST** | `/api/v1/training/skills/{skill_id}/questions` | `add_skill_question` | Add skill question |
| **GET** | `/api/v1/training/skills/{skill_id}/questions/{question_id}` | `delete_skill_question` | Delete skill question |
| **DELETE** | `/api/v1/training/skills/{skill_id}/questions/{question_id}` | `delete_skill_question` | Delete skill question |
| **GET** | `/api/v1/training/skills/{skill_id}/questions/reorder` | `reorder_skill_questions` | Reorder skill questions |
| **POST** | `/api/v1/training/skills/{skill_id}/questions/reorder` | `reorder_skill_questions` | Reorder skill questions |
| **GET** | `/api/v1/training/skills/{skill_id}/users` | `get_skill_users` | Get skill users |
| **GET** | `/api/v1/staff/workflows` | `list_workflows` | List workflows |
| **GET** | `/api/v1/staff/workflows/{workflow_id}` | `get_workflow_detail` | Get workflow detail |
| **POST** | `/api/v1/staff/workflows` | `create_new_workflow` | Create new workflow |
| **PUT** | `/api/v1/staff/workflows/{workflow_id}` | `update_existing_workflow` | Update existing workflow |
| **DELETE** | `/api/v1/staff/workflows/{workflow_id}` | `delete_existing_workflow` | Delete existing workflow |
| **POST** | `/api/v1/staff/workflows/{workflow_id}/toggle` | `toggle_workflow_active` | Toggle workflow active |
| **POST** | `/api/v1/staff/workflows/{workflow_id}/run` | `execute_workflow` | Execute workflow |
| **GET** | `/api/v1/staff/workflows/{workflow_id}/executions` | `list_workflow_executions` | List workflow executions |
| **GET** | `/api/v1/staff/workflows/{workflow_id}/preview` | `preview_workflow` | Preview workflow |
| **GET** | `/api/v1/staff/workflows/executions/all` | `list_all_executions` | List all executions |
| **GET** | `/api/v1/staff/workflows/executions/{execution_id}` | `get_execution_detail` | Get execution detail |
| **POST** | `/api/v1/staff/workflows/executions/{execution_id}/cancel` | `cancel_workflow_execution` | Cancel workflow execution |

*67 endpoint(s)*

---

## Community Outreach

*Community programs, consortiums, EDI, marketing, signage, reports, and scheduling*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/community/staff` | `list_staff_bios` | List staff bios |
| **GET** | `/api/v1/community/staff/{staff_id}` | `get_staff_bio` | Get a single staff bio |
| **POST** | `/api/v1/community/admin/staff` | `create_staff_bio` | Create staff bio |
| **GET** | `/api/v1/community/admin/staff/{staff_id}` | `get_staff_bio` | Get staff bio |
| **PUT** | `/api/v1/community/admin/staff/{staff_id}` | `update_staff_bio` | Update staff bio |
| **DELETE** | `/api/v1/community/admin/staff/{staff_id}` | `delete_staff_bio` | Delete staff bio |
| **GET** | `/api/v1/community/ernie` | `get_latest_ernie_sighting` | Get latest ernie sighting |
| **GET** | `/api/v1/community/ernie/history` | `get_ernie_history` | Get recent Ernie sightings |
| **POST** | `/api/v1/community/admin/ernie` | `report_ernie_sighting` | Report ernie sighting |
| **GET** | `/api/v1/community/cookie` | `get_cookie_of_week` | Get cookie of week |
| **GET** | `/api/v1/community/cookie/history` | `get_cookie_history` | Get past cookies of the week |
| **POST** | `/api/v1/community/admin/cookie` | `set_cookie_of_week` | Set cookie of week |
| **POST** | `/api/v1/consortiums` | `create_consortium` | Create consortium |
| **GET** | `/api/v1/consortiums` | `list_consortiums` | List all consortiums. |
| **GET** | `/api/v1/consortiums/{consortium_id}` | `get_consortium` | Get a consortium by ID with members and settings. |
| **PATCH** | `/api/v1/consortiums/{consortium_id}` | `update_consortium` | Update consortium |
| **GET** | `/api/v1/consortiums/{consortium_id}/settings` | `get_consortium_settings` | Get consortium settings. |
| **PATCH** | `/api/v1/consortiums/{consortium_id}/settings` | `update_consortium_settings` | Update consortium settings |
| **POST** | `/api/v1/consortiums/{consortium_id}/members` | `add_member` | Add member |
| **GET** | `/api/v1/consortiums/{consortium_id}/members` | `list_members` | List members |
| **GET** | `/api/v1/consortiums/members/{member_id}` | `get_member` | Get a consortium member by ID. |
| **PATCH** | `/api/v1/consortiums/members/{member_id}` | `update_member` | Update member |
| **GET** | `/api/v1/consortiums/members/{member_id}/suspend` | `suspend_member` | Suspend member |
| **POST** | `/api/v1/consortiums/members/{member_id}/suspend` | `suspend_member` | Suspend member |
| **GET** | `/api/v1/consortiums/members/{member_id}/activate` | `activate_member` | Activate member |
| **POST** | `/api/v1/consortiums/members/{member_id}/activate` | `activate_member` | Activate member |
| **GET** | `/api/v1/consortiums/members/{member_id}/reciprocal-settings` | `get_reciprocal_settings` | Get reciprocal borrowing settings for a member. |
| **PATCH** | `/api/v1/consortiums/members/{member_id}/reciprocal-settings` | `update_reciprocal_settings` | Update reciprocal settings |
| **GET** | `/api/v1/consortiums/members/{member_id}/can-borrow` | `check_can_borrow` | Check can borrow |
| **POST** | `/api/v1/consortiums/patron-links` | `create_patron_link` | Create patron link |
| **GET** | `/api/v1/consortiums/patron-links` | `list_patron_links` | List patron links |
| **GET** | `/api/v1/consortiums/patron-links/{link_id}` | `get_patron_link` | Get a patron link by ID. |
| **GET** | `/api/v1/consortiums/patron-links/{user_id}/{member_id}/block` | `block_patron_at_member` | Block patron at member |
| **POST** | `/api/v1/consortiums/patron-links/{user_id}/{member_id}/block` | `block_patron_at_member` | Block patron at member |
| **GET** | `/api/v1/consortiums/{consortium_id}/billing/generate` | `generate_billing` | Generate billing |
| **POST** | `/api/v1/consortiums/{consortium_id}/billing/generate` | `generate_billing` | Generate billing |
| **GET** | `/api/v1/consortiums/{consortium_id}/billing` | `list_billing_records` | List billing records |
| **GET** | `/api/v1/consortiums/billing/{billing_id}` | `get_billing_record` | Get a billing record by ID. |
| **GET** | `/api/v1/consortiums/billing/create-invoice` | `get_create_invoice_info` | Get information about creating invoices. |
| **POST** | `/api/v1/consortiums/billing/create-invoice` | `create_invoice` | Create invoice |
| **GET** | `/api/v1/consortiums/billing/{billing_id}/pay` | `get_payment_info` | Get payment info |
| **POST** | `/api/v1/consortiums/billing/{billing_id}/pay` | `record_payment` | Record payment |
| **GET** | `/api/v1/consortiums/billing/{billing_id}/dispute` | `get_dispute_info` | Get dispute info |
| **POST** | `/api/v1/consortiums/billing/{billing_id}/dispute` | `dispute_billing` | Dispute billing |
| **GET** | `/api/v1/consortiums/{consortium_id}/members/{member_id}/balance` | `get_member_balance` | Get member balance |
| **GET** | `/api/v1/consortiums/{consortium_id}/financial-summary` | `get_financial_summary` | Get financial summary |
| **GET** | `/api/v1/consortiums/members/{member_id}/white-label` | `get_white_label` | Get white label configuration for a member. |
| **PUT** | `/api/v1/consortiums/members/{member_id}/white-label` | `update_white_label` | Update white label |
| **GET** | `/api/v1/consortiums/white-label/by-domain` | `get_white_label_by_domain` | Get white label configuration by domain (for frontend routing). |
| **GET** | `/api/v1/consortiums/{consortium_id}/searchable-systems` | `get_searchable_systems` | Get searchable systems |
| **GET** | `/api/v1/consortiums/billing/{billing_id}/export/pdf` | `export_invoice_pdf` | Export invoice pdf |
| **GET** | `/api/v1/consortiums/billing/{billing_id}/export/csv` | `export_invoice_csv` | Export invoice csv |
| **POST** | `/api/v1/consortiums/billing/export/bulk-pdf` | `export_invoices_bulk_pdf` | Export invoices bulk pdf |
| **POST** | `/api/v1/consortiums/{consortium_id}/billing/export/csv-summary` | `export_consortium_billing_csv` | Export consortium billing csv |
| **GET** | `/api/v1/edi/profiles` | `list_edi_profiles` | List edi profiles |
| **GET** | `/api/v1/edi/profiles/{profile_id}` | `get_edi_profile` | Get edi profile |
| **GET** | `/api/v1/edi/profiles/vendor/{vendor_id}` | `get_vendor_edi_profile` | Get vendor edi profile |
| **POST** | `/api/v1/edi/profiles` | `create_edi_profile` | Create edi profile |
| **PATCH** | `/api/v1/edi/profiles/{profile_id}` | `update_edi_profile` | Update edi profile |
| **DELETE** | `/api/v1/edi/profiles/{profile_id}` | `delete_edi_profile` | Delete edi profile |
| **GET** | `/api/v1/edi/test-connection` | `test_connection` | Test connection |
| **POST** | `/api/v1/edi/test-connection` | `test_connection` | Test connection |
| **GET** | `/api/v1/edi/send-order` | `send_edi_order` | Send edi order |
| **POST** | `/api/v1/edi/send-order` | `send_edi_order` | Send edi order |
| **GET** | `/api/v1/edi/transactions` | `list_transactions` | List transactions |
| **GET** | `/api/v1/edi/transactions/{transaction_id}` | `get_transaction` | Get transaction |
| **GET** | `/api/v1/edi/transactions/{transaction_id}/retry` | `retry_transaction` | Retry transaction |
| **POST** | `/api/v1/edi/transactions/{transaction_id}/retry` | `retry_transaction` | Retry transaction |
| **GET** | `/api/v1/edi/process-inbound` | `process_inbound_messages` | Process inbound messages |
| **POST** | `/api/v1/edi/process-inbound` | `process_inbound_messages` | Process inbound messages |
| **GET** | `/api/v1/edi/invoices` | `list_invoices` | List invoices |
| **GET** | `/api/v1/edi/invoices/{invoice_id}` | `get_invoice` | Get invoice |
| **POST** | `/api/v1/edi/invoices/{invoice_id}/reconcile` | `reconcile_invoice` | Reconcile invoice |
| **POST** | `/api/v1/edi/invoices/batch-reconcile` | `batch_reconcile` | Batch reconcile |
| **POST** | `/api/v1/edi/invoices/{invoice_id}/approve` | `approve_invoice` | Approve invoice |
| **POST** | `/api/v1/edi/invoices/{invoice_id}/dispute` | `dispute_invoice` | Dispute invoice |
| **POST** | `/api/v1/edi/invoices/auto-approve` | `auto_approve_invoices` | Auto approve invoices |
| **GET** | `/api/v1/edi/order-responses` | `list_order_responses` | List order responses |
| **GET** | `/api/v1/edi/shipment-notices` | `list_shipment_notices` | List shipment notices |
| **GET** | `/api/v1/edi/statistics` | `get_statistics` | Get statistics |
| **GET** | `/api/v1/edi/invoices/batch-reconcile` | `get_invoices_batch_reconcile_status` | Get status of /invoices/batch-reconcile operation. |
| **POST** | `/api/v1/fair-scheduling/generate` | `generate_schedule` | Generate schedule |
| **GET** | `/api/v1/fair-scheduling/generations` | `list_generations` | List generations |
| **GET** | `/api/v1/fair-scheduling/generations/{generation_id}` | `get_generation` | Get generation |
| **POST** | `/api/v1/fair-scheduling/generations/{generation_id}/publish` | `publish_schedule` | Publish schedule |
| **GET** | `/api/v1/fair-scheduling/explanations/{generation_id}` | `get_schedule_explanations` | Get schedule explanations |
| **GET** | `/api/v1/fair-scheduling/explanations/staff/{staff_id}` | `get_staff_schedule_explanation` | Get staff schedule explanation |
| **POST** | `/api/v1/fair-scheduling/preferences/learn` | `learn_staff_preferences` | Learn staff preferences |
| **GET** | `/api/v1/fair-scheduling/preferences/learned/{staff_id}` | `get_learned_preferences` | Get learned preferences |
| **POST** | `/api/v1/fair-scheduling/preferences/{preference_id}/confirm` | `confirm_learned_preference` | Confirm learned preference |
| **POST** | `/api/v1/fair-scheduling/callout` | `create_callout` | Create callout |
| **GET** | `/api/v1/fair-scheduling/callout/open` | `get_open_callouts` | Get open callouts |
| **GET** | `/api/v1/fair-scheduling/callout/{request_id}/candidates` | `get_coverage_candidates` | Get coverage candidates |
| **POST** | `/api/v1/fair-scheduling/callout/{request_id}/assign` | `assign_callout_coverage` | Assign callout coverage |
| **POST** | `/api/v1/fair-scheduling/callout/{request_id}/respond` | `respond_to_callout` | Respond to callout |
| **GET** | `/api/v1/fair-scheduling/fatigue/{staff_id}` | `get_staff_fatigue` | Get staff fatigue |
| **GET** | `/api/v1/fair-scheduling/fatigue/{staff_id}/history` | `get_fatigue_history` | Get fatigue history |
| **GET** | `/api/v1/fair-scheduling/fatigue/team/{branch_id}` | `get_team_fatigue` | Get team fatigue |
| **POST** | `/api/v1/fair-scheduling/payroll/generate` | `generate_payroll` | Generate payroll |
| **POST** | `/api/v1/fair-scheduling/payroll/export` | `export_payroll` | Export payroll |
| **GET** | `/api/v1/fair-scheduling/payroll/summary` | `get_payroll_summary` | Get payroll summary |
| **POST** | `/api/v1/fair-scheduling/payroll/approve` | `approve_payroll` | Approve payroll |
| **POST** | `/api/v1/fair-scheduling/profiles` | `create_scheduling_profile` | Create scheduling profile |
| **GET** | `/api/v1/fair-scheduling/profiles/{staff_id}` | `get_scheduling_profile` | Get scheduling profile |
| **PUT** | `/api/v1/fair-scheduling/profiles/{staff_id}` | `update_scheduling_profile` | Update scheduling profile |
| **GET** | `/api/v1/fair-scheduling/dashboard` | `get_fair_scheduling_dashboard` | Get fair scheduling dashboard |
| **GET** | `/api/v1/analytics/journeys` | `get_journey_dashboard` | Get journey dashboard |
| **GET** | `/api/v1/analytics/journeys/{journey_id}/funnel` | `get_journey_funnel` | Get journey funnel |
| **GET** | `/api/v1/analytics/journeys/{journey_id}/dropoffs` | `get_journey_dropoffs` | Get journey dropoffs |
| **GET** | `/api/v1/analytics/journeys/{journey_id}/segments` | `get_journey_segments` | Get journey segments |
| **GET** | `/api/v1/analytics/journeys/alerts/active` | `get_active_alerts` | Get active alerts |
| **POST** | `/api/v1/analytics/journeys/alerts/{alert_id}/resolve` | `resolve_alert` | Resolve alert |
| **GET** | `/api/v1/analytics/journeys/health` | `health_check` | Health check |
| **GET** | `/api/v1/marketing/newsletter/subscribe` | `subscribe_to_newsletter` | Subscribe to newsletter |
| **POST** | `/api/v1/marketing/newsletter/subscribe` | `subscribe_to_newsletter` | Subscribe to newsletter |
| **GET** | `/api/v1/marketing/newsletter/confirm` | `confirm_newsletter_subscription` | Confirm newsletter subscription |
| **POST** | `/api/v1/marketing/newsletter/confirm` | `confirm_newsletter_subscription` | Confirm newsletter subscription |
| **GET** | `/api/v1/marketing/newsletter/status` | `get_newsletter_status` | Get current user's newsletter subscription status. |
| **GET** | `/api/v1/marketing/newsletter/unsubscribe` | `unsubscribe_from_newsletter` | Unsubscribe current user from newsletter. |
| **DELETE** | `/api/v1/marketing/newsletter/unsubscribe` | `unsubscribe_from_newsletter` | Unsubscribe current user from newsletter. |
| **GET** | `/api/v1/marketing/interests` | `list_interest_categories` | List all available interest categories. |
| **GET** | `/api/v1/marketing/interests/mine` | `get_my_interests` | Get current user's subscribed interests. |
| **PUT** | `/api/v1/marketing/interests/mine` | `update_my_interests` | Update my interests |
| **GET** | `/api/v1/marketing/alerts` | `list_my_alerts` | List current user's new arrival alerts. |
| **POST** | `/api/v1/marketing/alerts` | `create_arrival_alert` | Create arrival alert |
| **GET** | `/api/v1/marketing/alerts/{alert_id}` | `get_arrival_alert` | Get arrival alert |
| **DELETE** | `/api/v1/marketing/alerts/{alert_id}` | `delete_arrival_alert` | Delete arrival alert |
| **POST** | `/api/v1/marketing/unsubscribe` | `process_unsubscribe` | Process unsubscribe |
| **GET** | `/api/v1/marketing/unsubscribe` | `one_click_unsubscribe` | One click unsubscribe |
| **GET** | `/api/v1/marketing/preferences` | `get_preferences_by_token` | Get preferences by token |
| **PUT** | `/api/v1/marketing/preferences` | `update_preferences_by_token` | Update preferences by token |
| **GET** | `/api/v1/marketing/admin/interests` | `get_admin_interests` | List all interest categories (admin only). |
| **POST** | `/api/v1/marketing/admin/interests` | `create_interest_category` | Create interest category |
| **POST** | `/api/v1/signage/displays` | `create_signage_display` | Create signage display |
| **GET** | `/api/v1/signage/displays/{display_id}` | `get_display` | Get display |
| **GET** | `/api/v1/signage/displays` | `list_displays` | List displays |
| **PUT** | `/api/v1/signage/displays/{display_id}` | `update_display` | Update display |
| **DELETE** | `/api/v1/signage/displays/{display_id}` | `delete_display` | Delete display |
| **POST** | `/api/v1/signage/displays/{display_id}/heartbeat` | `record_heartbeat` | Record a heartbeat from a display device. |
| **POST** | `/api/v1/signage/content` | `create_content` | Create content |
| **GET** | `/api/v1/signage/content/{content_id}` | `get_content` | Get content |
| **GET** | `/api/v1/signage/content` | `list_content` | List content |
| **PUT** | `/api/v1/signage/content/{content_id}` | `update_content` | Update content |
| **POST** | `/api/v1/signage/content/{content_id}/submit-for-approval` | `submit_for_approval` | Submit for approval |
| **POST** | `/api/v1/signage/content/{content_id}/approve` | `approve_content` | Approve content |
| **POST** | `/api/v1/signage/content/{content_id}/reject` | `reject_content` | Reject content |
| **DELETE** | `/api/v1/signage/content/{content_id}` | `delete_content` | Delete content |
| **POST** | `/api/v1/signage/templates` | `create_template` | Create template |
| **GET** | `/api/v1/signage/templates/{template_id}` | `get_template` | Get template |
| **GET** | `/api/v1/signage/templates` | `list_templates` | List templates |
| **DELETE** | `/api/v1/signage/templates/{template_id}` | `delete_template` | Delete template |
| **POST** | `/api/v1/signage/schedules` | `schedule_content` | Schedule content |
| **GET** | `/api/v1/signage/schedules/{display_id}` | `get_display_schedule` | Get display schedule |
| **GET** | `/api/v1/signage/displays/{display_id}/current-content` | `get_current_content` | Get the currently active content for a display. |
| **PUT** | `/api/v1/signage/schedules/{schedule_id}` | `update_schedule` | Update schedule |
| **DELETE** | `/api/v1/signage/schedules/{schedule_id}` | `delete_schedule` | Delete schedule |
| **POST** | `/api/v1/signage/emergency-messages` | `create_emergency_message` | Create emergency message |
| **GET** | `/api/v1/signage/emergency-messages` | `get_active_emergency_messages` | Get active emergency messages |
| **POST** | `/api/v1/signage/emergency-messages/{message_id}/deactivate` | `deactivate_emergency_message` | Deactivate emergency message |
| **POST** | `/api/v1/signage/analytics/event` | `record_analytics_event` | Record analytics event |
| **GET** | `/api/v1/signage/analytics/display/{display_id}` | `get_display_analytics` | Get display analytics |
| **GET** | `/api/v1/signage/analytics/content/{content_id}` | `get_content_analytics` | Get content analytics |
| **POST** | `/api/v1/signage/wayfinding/nodes` | `create_wayfinding_node` | Create wayfinding node |
| **GET** | `/api/v1/signage/wayfinding/nodes` | `list_wayfinding_nodes` | List wayfinding nodes |
| **GET** | `/api/v1/signage/wayfinding/nodes/{node_id}` | `get_wayfinding_node` | Get wayfinding node |
| **GET** | `/api/v1/signage/status` | `signage_system_status` | Get overall signage system status. |
| **POST** | `/api/v1/signage/event-promotions` | `create_event_promotion` | Create event promotion |
| **GET** | `/api/v1/signage/event-promotions/{promotion_id}` | `get_event_promotion` | Get event promotion |
| **GET** | `/api/v1/signage/event-promotions` | `list_event_promotions` | List event promotions |
| **GET** | `/api/v1/signage/events/{event_id}/promotions` | `get_promotions_for_event` | Get promotions for event |
| **PUT** | `/api/v1/signage/event-promotions/{promotion_id}` | `update_event_promotion` | Update event promotion |
| **POST** | `/api/v1/signage/event-promotions/{promotion_id}/deactivate` | `deactivate_event_promotion` | Deactivate event promotion |
| **DELETE** | `/api/v1/signage/event-promotions/{promotion_id}` | `delete_event_promotion` | Delete event promotion |
| **POST** | `/api/v1/signage/branch-content` | `create_branch_content` | Create branch content |
| **GET** | `/api/v1/signage/branch-content/{branch_content_id}` | `get_branch_content` | Get branch content |
| **GET** | `/api/v1/signage/branch-content` | `list_branch_content` | List branch content |
| **GET** | `/api/v1/signage/branches/{branch_id}/content` | `get_content_for_branch` | Get content for branch |
| **PUT** | `/api/v1/signage/branch-content/{branch_content_id}` | `update_branch_content` | Update branch content |
| **DELETE** | `/api/v1/signage/branch-content/{branch_content_id}` | `delete_branch_content` | Delete branch content |
| **GET** | `/api/v1/unified-reports/types` | `list_report_types` | List all available report types and output formats. |
| **GET** | `/api/v1/unified-reports/generate/{report_type}` | `generate_report` | Generate report |
| **POST** | `/api/v1/unified-reports/generate-async/{report_type}` | `generate_report_async` | Generate report async |
| **GET** | `/api/v1/unified-reports/progress/{report_id}` | `get_report_progress` | Get report progress |
| **GET** | `/api/v1/unified-reports/result/{report_id}` | `get_report_result` | Get report result |
| **POST** | `/api/v1/unified-reports/cache/invalidate` | `invalidate_report_cache` | Invalidate report cache |

*185 endpoint(s)*

---

## Staff Extended

*Staff collection alerts, medical emergency alerts, and message board*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/staff/message-board/categories` | `list_categories` | List all available post categories. |
| **GET** | `/api/v1/staff/message-board` | `list_posts` | List posts |
| **POST** | `/api/v1/staff/message-board` | `create_post` | Create post |
| **GET** | `/api/v1/staff/message-board/{post_id}` | `get_post` | Get post |
| **PUT** | `/api/v1/staff/message-board/{post_id}` | `update_post` | Update post |
| **DELETE** | `/api/v1/staff/message-board/{post_id}` | `delete_post` | Delete post |
| **POST** | `/api/v1/staff/message-board/{post_id}/replies` | `create_reply` | Create reply |
| **PUT** | `/api/v1/staff/message-board/{post_id}/replies/{reply_id}` | `update_reply` | Update reply |
| **DELETE** | `/api/v1/staff/message-board/{post_id}/replies/{reply_id}` | `delete_reply` | Delete reply |
| **GET** | `/api/v1/staff/collection-alerts` | `get_collection_alerts` | Get collection alerts |
| **GET** | `/api/v1/staff/collection-alerts/{alert_id}` | `get_collection_alert` | Get collection alert |
| **POST** | `/api/v1/staff/collection-alerts/{alert_id}/dismiss` | `dismiss_collection_alert` | Dismiss collection alert |
| **POST** | `/api/v1/staff/collection-alerts/{alert_id}/resolve` | `resolve_collection_alert` | Resolve collection alert |
| **GET** | `/api/v1/staff/collection-alerts/summary` | `get_collection_alerts_summary` | Get summary counts of collection alerts |
| **POST** | `/api/v1/staff/medical-emergency` | `trigger_medical_emergency` | Trigger medical emergency |
| **POST** | `/api/v1/staff/medical-emergency/{alert_id}/call-911` | `call_911_for_emergency` | Call 911 for emergency |
| **GET** | `/api/v1/staff/medical-emergency/{alert_id}/response-package` | `get_emergency_response_package` | Get emergency response package |
| **GET** | `/api/v1/staff/medical-emergency/active` | `get_active_emergencies` | Get active emergencies |
| **POST** | `/api/v1/staff/medical-emergency/{alert_id}/resolve` | `resolve_emergency` | Resolve emergency |
| **POST** | `/api/v1/staff/medical-emergency/{alert_id}/record-aed-usage` | `record_aed_deployed` | Record aed deployed |
| **GET** | `/api/v1/staff/medical-training/staff` | `get_trained_staff` | Get trained staff |
| **GET** | `/api/v1/staff/aed-locations` | `get_aed_locations_endpoint` | Get aed locations endpoint |
| **GET** | `/api/v1/staff/first-aid-kit-locations` | `get_first_aid_kit_locations_endpoint` | Get first aid kit locations endpoint |

*23 endpoint(s)*

---

## Ban Tracker

*Book ban tracker and advocacy hub*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/ban-tracker/public/reports` | `list_public_reports` | List public reports |
| **GET** | `/api/v1/ban-tracker/public/stats` | `get_public_stats` | Get public aggregate statistics for ban reports. |
| **GET** | `/api/v1/ban-tracker/reports/stats` | `get_report_stats` | Detailed ban report stats (staff only). |
| **GET** | `/api/v1/ban-tracker/reports/matches` | `list_catalog_matched_reports` | List catalog matched reports |
| **GET** | `/api/v1/ban-tracker/reports` | `list_reports` | List reports |
| **POST** | `/api/v1/ban-tracker/reports` | `create_report` | Create report |
| **GET** | `/api/v1/ban-tracker/reports/{report_id}` | `get_report` | Get report |
| **PUT** | `/api/v1/ban-tracker/reports/{report_id}` | `update_report` | Update report |
| **DELETE** | `/api/v1/ban-tracker/reports/{report_id}` | `delete_report` | Delete report |
| **GET** | `/api/v1/ban-tracker/alerts` | `get_my_alerts` | Get unseen ban alerts for the current user. |
| **GET** | `/api/v1/ban-tracker/alerts/count` | `get_alert_count` | Get count of unseen ban alerts for the current user. |
| **POST** | `/api/v1/ban-tracker/alerts/{alert_id}/seen` | `mark_alert_seen` | Mark alert seen |
| **POST** | `/api/v1/ban-tracker/alerts/mark-all-seen` | `mark_all_alerts_seen` | Mark all unseen alerts as seen for the current user. |
| **POST** | `/api/v1/ban-tracker/sync` | `trigger_sync` | Trigger a manual PEN America data sync (admin only). |
| **GET** | `/api/v1/ban-tracker/sync/status` | `get_sync_status` | Get status of the last PEN America sync (admin only). |
| **GET** | `/api/v1/advocacy/reps` | `lookup_reps` | Look up elected representatives by address. |
| **GET** | `/api/v1/advocacy/letter-templates` | `list_letter_templates` | List all active advocacy letter templates (public). |
| **GET** | `/api/v1/advocacy/letter-templates/{template_id}` | `get_letter_template` | Get a single advocacy letter template. |
| **POST** | `/api/v1/advocacy/letter-templates` | `create_letter_template` | Create letter template |
| **PUT** | `/api/v1/advocacy/letter-templates/{template_id}` | `update_letter_template` | Update letter template |
| **DELETE** | `/api/v1/advocacy/letter-templates/{template_id}` | `delete_letter_template` | Delete letter template |

*21 endpoint(s)*

---

## Public Positivity

*Public positivity submissions (patron-facing)*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/public/positivity` | `submit_patron_positivity` | Submit a positive library experience (no auth required). Goes to moderation queue. |

*1 endpoint(s)*

---

## Event Marketing

*Event marketing automation for multi-channel distribution*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/event-marketing/campaigns` | `create_campaign` | Create campaign |
| **GET** | `/api/v1/event-marketing/campaigns` | `list_campaigns` | List campaigns |
| **GET** | `/api/v1/event-marketing/campaigns/{campaign_id}` | `get_campaign` | Get campaign |
| **PUT** | `/api/v1/event-marketing/campaigns/{campaign_id}` | `update_campaign` | Update campaign |
| **POST** | `/api/v1/event-marketing/campaigns/{campaign_id}/distribute` | `distribute_campaign` | Distribute campaign |
| **GET** | `/api/v1/event-marketing/campaigns/{campaign_id}/distributions` | `get_distributions` | Get distributions |
| **POST** | `/api/v1/event-marketing/campaigns/{campaign_id}/calendars` | `submit_to_calendar` | Submit to calendar |
| **POST** | `/api/v1/event-marketing/campaigns/{campaign_id}/flyers` | `generate_flyer` | Generate flyer |
| **GET** | `/api/v1/event-marketing/campaigns/{campaign_id}/flyers` | `list_flyers` | List flyers |
| **POST** | `/api/v1/event-marketing/campaigns/{campaign_id}/graphics` | `generate_graphic` | Generate graphic |
| **POST** | `/api/v1/event-marketing/campaigns/{campaign_id}/graphics/generate-all` | `generate_all_graphics` | Generate all graphics |
| **GET** | `/api/v1/event-marketing/campaigns/{campaign_id}/graphics` | `list_graphics` | List graphics |
| **POST** | `/api/v1/event-marketing/campaigns/{campaign_id}/send-email` | `send_event_email` | Send event email |
| **POST** | `/api/v1/event-marketing/campaigns/{campaign_id}/tracking-links` | `create_tracking_link` | Create tracking link |
| **GET** | `/api/v1/event-marketing/campaigns/{campaign_id}/analytics` | `get_campaign_analytics` | Get campaign analytics |
| **POST** | `/api/v1/event-marketing/campaigns/{campaign_id}/archive` | `archive_campaign` | Archive campaign |
| **POST** | `/api/v1/event-marketing/campaigns/{campaign_id}/feedback` | `submit_feedback` | Submit feedback |
| **GET** | `/api/v1/event-marketing/campaigns/{campaign_id}/feedback/summary` | `get_feedback_summary` | Get feedback summary |
| **GET** | `/api/v1/event-marketing/social-media-config/{platform}` | `get_social_media_config` | Get social media config |
| **PUT** | `/api/v1/event-marketing/social-media-config/{platform}` | `update_social_media_config` | Update social media config |

*20 endpoint(s)*

---

## Cannabis Education

*Cannabis strain education resource*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/cannabis/disclaimers` | `get_legal_disclaimers` | Get legal disclaimers |
| **GET** | `/api/v1/cannabis/age-verification/status` | `check_age_verification_status` | Check if the current user has verified their age. |
| **GET** | `/api/v1/cannabis/age-verification` | `get_age_verification` | Get age verification |
| **POST** | `/api/v1/cannabis/age-verification` | `verify_age` | Verify age |
| **DELETE** | `/api/v1/cannabis/age-verification` | `revoke_age_verification` | Revoke age verification |
| **GET** | `/api/v1/cannabis/strains` | `list_strains` | List strains |
| **GET** | `/api/v1/cannabis/strains/popular` | `get_popular_strains_public` | Get popular strains public |
| **GET** | `/api/v1/cannabis/strains/{strain_id}` | `get_strain` | Get strain |
| **GET** | `/api/v1/cannabis/strains/slug/{slug}` | `get_strain_by_slug` | Get strain by slug |
| **GET** | `/api/v1/cannabis/strains/{strain_id}/similar` | `get_similar_strains` | Get similar strains |
| **GET** | `/api/v1/cannabis/strains/{strain_id}/lineage` | `get_strain_lineage` | Get strain lineage |
| **GET** | `/api/v1/cannabis/strains/{strain_id}/dispensaries` | `get_strain_dispensary_links` | Get strain dispensary links |
| **POST** | `/api/v1/cannabis/strains` | `create_strain` | Create strain |
| **PUT** | `/api/v1/cannabis/strains/{strain_id}` | `update_strain` | Update strain |
| **GET** | `/api/v1/cannabis/strains/{strain_id}/verify` | `verify_strain` | Verify strain |
| **POST** | `/api/v1/cannabis/strains/{strain_id}/verify` | `verify_strain` | Verify strain |
| **DELETE** | `/api/v1/cannabis/strains/{strain_id}` | `delete_strain` | Delete strain |
| **GET** | `/api/v1/cannabis/strains/{strain_id}/terpenes` | `add_terpene_to_strain` | Add terpene to strain |
| **POST** | `/api/v1/cannabis/strains/{strain_id}/terpenes` | `add_terpene_to_strain` | Add terpene to strain |
| **GET** | `/api/v1/cannabis/terpenes` | `list_terpenes` | List terpenes |
| **GET** | `/api/v1/cannabis/terpenes/{terpene_name}/strains` | `get_strains_by_terpene` | Get strains by terpene |
| **POST** | `/api/v1/cannabis/strains/{strain_id}/reviews` | `create_review` | Create review |
| **GET** | `/api/v1/cannabis/strains/{strain_id}/reviews` | `get_strain_reviews` | Get strain reviews |
| **GET** | `/api/v1/cannabis/reviews/my` | `get_my_reviews` | Get my reviews |
| **PUT** | `/api/v1/cannabis/reviews/{review_id}` | `update_review` | Update review |
| **GET** | `/api/v1/cannabis/reviews/{review_id}` | `delete_review` | Delete review |
| **DELETE** | `/api/v1/cannabis/reviews/{review_id}` | `delete_review` | Delete review |
| **GET** | `/api/v1/cannabis/reviews/{review_id}/helpful` | `vote_review_helpful` | Vote review helpful |
| **POST** | `/api/v1/cannabis/reviews/{review_id}/helpful` | `vote_review_helpful` | Vote review helpful |
| **POST** | `/api/v1/cannabis/journal` | `create_journal_entry` | Create journal entry |
| **GET** | `/api/v1/cannabis/journal` | `get_journal_entries` | Get journal entries |
| **PUT** | `/api/v1/cannabis/journal/{entry_id}` | `update_journal_entry` | Update journal entry |
| **DELETE** | `/api/v1/cannabis/journal/{entry_id}` | `delete_journal_entry` | Delete journal entry |
| **POST** | `/api/v1/cannabis/consumption-log` | `log_consumption` | Log consumption |
| **GET** | `/api/v1/cannabis/consumption-log` | `get_consumption_logs` | Get consumption logs |
| **DELETE** | `/api/v1/cannabis/consumption-log/all` | `delete_all_consumption_logs` | Delete all consumption logs (privacy feature). |
| **POST** | `/api/v1/cannabis/lists` | `create_strain_list` | Create strain list |
| **GET** | `/api/v1/cannabis/lists` | `get_my_strain_lists` | Get your strain lists. |
| **GET** | `/api/v1/cannabis/lists/{list_id}` | `get_strain_list` | Get strain list |
| **PATCH** | `/api/v1/cannabis/lists/{list_id}` | `update_strain_list` | Update strain list |
| **POST** | `/api/v1/cannabis/lists/{list_id}/strains` | `add_strain_to_list` | Add strain to list |
| **DELETE** | `/api/v1/cannabis/lists/{list_id}/strains/{strain_id}` | `remove_strain_from_list` | Remove strain from list |
| **GET** | `/api/v1/cannabis/preferences` | `get_preferences` | Get your tolerance and preference settings. |
| **PUT** | `/api/v1/cannabis/preferences` | `update_preferences` | Update preferences |
| **GET** | `/api/v1/cannabis/education` | `list_education_resources` | List education resources |
| **GET** | `/api/v1/cannabis/education/{resource_id}` | `get_education_resource` | Get education resource |
| **POST** | `/api/v1/cannabis/education` | `create_education_resource` | Create education resource |
| **GET** | `/api/v1/cannabis/conditions` | `list_medical_conditions` | List medical conditions |
| **GET** | `/api/v1/cannabis/conditions/{condition_id}` | `get_medical_condition` | Get medical condition |
| **GET** | `/api/v1/cannabis/conditions/{condition_id}/strains` | `get_strains_for_condition` | Get strains for condition |
| **GET** | `/api/v1/cannabis/discussions` | `list_discussions` | List discussions |
| **POST** | `/api/v1/cannabis/discussions` | `create_discussion` | Create discussion |
| **GET** | `/api/v1/cannabis/discussions/{thread_id}` | `get_discussion` | Get discussion |
| **POST** | `/api/v1/cannabis/discussions/{thread_id}/replies` | `create_reply` | Create reply |
| **GET** | `/api/v1/cannabis/questions` | `submit_question` | Submit question |
| **POST** | `/api/v1/cannabis/questions` | `submit_question` | Submit question |
| **GET** | `/api/v1/cannabis/questions/faq` | `get_faq` | Get faq |
| **GET** | `/api/v1/cannabis/questions/{question_id}/answer` | `answer_question` | Answer question |
| **POST** | `/api/v1/cannabis/questions/{question_id}/answer` | `answer_question` | Answer question |
| **GET** | `/api/v1/cannabis/events` | `list_upcoming_events` | List upcoming events |
| **POST** | `/api/v1/cannabis/events/{event_id}/register` | `register_for_event` | Register for event |
| **POST** | `/api/v1/cannabis/events` | `create_event` | Create event |
| **GET** | `/api/v1/cannabis/report` | `report_content` | Report content |
| **POST** | `/api/v1/cannabis/report` | `report_content` | Report content |
| **GET** | `/api/v1/cannabis/moderation/queue` | `get_moderation_queue` | Get moderation queue |
| **GET** | `/api/v1/cannabis/moderation/reviews/{review_id}` | `moderate_review` | Moderate review |
| **POST** | `/api/v1/cannabis/moderation/reviews/{review_id}` | `moderate_review` | Moderate review |
| **GET** | `/api/v1/cannabis/analytics/popular-strains` | `get_popular_strains` | Get popular strains |
| **GET** | `/api/v1/cannabis/partners` | `list_partner_resources` | List partner resources |
| **GET** | `/api/v1/cannabis/research` | `list_research_references` | List research references |
| **GET** | `/api/v1/cannabis/staff/training` | `get_staff_training_resources` | Get staff training resources |
| **GET** | `/api/v1/cannabis/drug-interactions` | `get_drug_interactions` | Get drug interactions |
| **GET** | `/api/v1/cannabis/consumption-log/all` | `get_consumption_log_all` | Get consumption log all |
| **GET** | `/api/v1/cannabis/discussions/{thread_id}/replies` | `get_discussions__thread_id__replies` | Get discussions  thread id  replies |
| **GET** | `/api/v1/cannabis/events/{event_id}/register` | `get_events__event_id__register` | Get events  event id  register |
| **GET** | `/api/v1/cannabis/journal/{entry_id}` | `get_journal__entry_id_` | Get journal  entry id  |
| **GET** | `/api/v1/cannabis/lists/{list_id}/strains` | `get_lists__list_id__strains` | Get lists  list id  strains |
| **GET** | `/api/v1/cannabis/lists/{list_id}/strains/{strain_id}` | `get_lists__list_id__strains__strain_id_` | Get lists  list id  strains  strain id  |

*78 endpoint(s)*

---

## Beta Program

*Beta invites and feedback*

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/beta-feedback/` | `submit_feedback` | Submit feedback |
| **GET** | `/api/v1/beta-feedback/` | `list_feedback` | List feedback |
| **GET** | `/api/v1/beta-feedback/stats` | `feedback_stats` | Feedback stats |
| **PATCH** | `/api/v1/beta-feedback/{feedback_id}` | `update_feedback` | Update feedback |
| **GET** | `/api/v1/beta-invites/validate/{code}` | `validate_invite` | Validate invite |
| **POST** | `/api/v1/beta-invites/redeem/{code}` | `redeem_invite` | Redeem invite |
| **POST** | `/api/v1/beta-invites/generate` | `generate_invite` | Generate invite |
| **POST** | `/api/v1/beta-invites/generate-batch` | `generate_batch` | Generate batch |
| **GET** | `/api/v1/beta-invites/` | `list_invites` | List invites |
| **DELETE** | `/api/v1/beta-invites/{invite_id}` | `revoke_invite` | Revoke invite |

*10 endpoint(s)*

---

## Other Endpoints

*Additional endpoints from modules not in the primary registry groups.*

### audit_reversal

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/admin/audit/reversible-actions` | `get_reversible_action_types` | Get reversible action types |
| **GET** | `/api/v1/admin/audit/{audit_log_id}/reversible` | `check_if_reversible` | Check if reversible |
| **GET** | `/api/v1/admin/audit/{audit_log_id}/can-revert` | `check_can_revert` | Check can revert |
| **GET** | `/api/v1/admin/audit/{audit_log_id}/revert` | `revert_audit_action` | Revert audit action |
| **POST** | `/api/v1/admin/audit/{audit_log_id}/revert` | `revert_audit_action` | Revert audit action |
| **GET** | `/api/v1/admin/audit/{audit_log_id}/reversal-preview` | `preview_reversal` | Preview reversal |

### board.action_items

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/board/meetings/{meeting_id}/action-items` | `get_meeting_action_items` | Get meeting action items |
| **POST** | `/api/v1/board/meetings/{meeting_id}/action-items` | `create_action_item` | Create action item |
| **GET** | `/api/v1/board/action-items` | `get_all_action_items` | Get all action items |
| **GET** | `/api/v1/board/action-items/{action_item_id}` | `get_action_item` | Get action item |
| **PUT** | `/api/v1/board/action-items/{action_item_id}` | `update_action_item` | Update action item |
| **GET** | `/api/v1/board/action-items/{action_item_id}/status` | `get_action_item_status` | Get action item status |
| **POST** | `/api/v1/board/action-items/{action_item_id}/status` | `update_action_item_status` | Update action item status |
| **DELETE** | `/api/v1/board/action-items/{action_item_id}` | `delete_action_item` | Delete action item |

### board.attendance

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/board/meetings/{meeting_id}/attendance/mark-absent` | `mark_absent_endpoint` | Mark absent endpoint |
| **POST** | `/api/v1/board/meetings/{meeting_id}/attendance/checkin` | `checkin_endpoint` | Checkin endpoint |
| **POST** | `/api/v1/board/meetings/{meeting_id}/attendance/checkout` | `checkout_endpoint` | Checkout endpoint |

### board.meetings

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/board/meetings/search` | `search_meetings` | Search meetings |
| **GET** | `/api/v1/board/meetings` | `get_public_meetings` | Get public meetings |
| **GET** | `/api/v1/board/meetings/{meeting_id}` | `get_public_meeting` | Get a specific meeting. |
| **GET** | `/api/v1/board/meetings/{meeting_id}/agenda` | `get_meeting_agenda` | Get agenda items for a meeting. |
| **POST** | `/api/v1/board/meetings` | `create_meeting_endpoint` | Create meeting endpoint |
| **PUT** | `/api/v1/board/meetings/{meeting_id}` | `update_meeting` | Update meeting |
| **GET** | `/api/v1/board/meetings/{meeting_id}/cancel` | `cancel_meeting` | Cancel meeting |
| **POST** | `/api/v1/board/meetings/{meeting_id}/cancel` | `cancel_meeting` | Cancel meeting |
| **DELETE** | `/api/v1/board/meetings/{meeting_id}` | `delete_meeting` | Delete meeting |
| **POST** | `/api/v1/board/meetings/{meeting_id}/agenda` | `add_agenda_item` | Add agenda item |
| **POST** | `/api/v1/board/meetings/{meeting_id}/brief` | `generate_meeting_brief` | Generate meeting brief |
| **GET** | `/api/v1/board/meetings/{meeting_id}/brief` | `get_meeting_brief` | Get meeting brief |
| **GET** | `/api/v1/board/meetings/{meeting_id}/checklist` | `get_meeting_checklist` | Get meeting checklist |
| **DELETE** | `/api/v1/board/meetings/{meeting_id}/brief` | `delete_meeting_brief` | Delete meeting brief |
| **GET** | `/api/v1/board/meetings/{meeting_id}/attendance` | `get_meeting_attendance` | Get meeting attendance |
| **POST** | `/api/v1/board/meetings/{meeting_id}/attendance` | `add_attendance_record` | Add attendance record |
| **GET** | `/api/v1/board/meetings/{meeting_id}/attendance/{attendance_id}/checkin` | `check_in_attendee` | Check in attendee |
| **POST** | `/api/v1/board/meetings/{meeting_id}/attendance/{attendance_id}/checkin` | `check_in_attendee` | Check in attendee |
| **GET** | `/api/v1/board/meetings/{meeting_id}/attendance/{attendance_id}/checkout` | `check_out_attendee` | Check out attendee |
| **POST** | `/api/v1/board/meetings/{meeting_id}/attendance/{attendance_id}/checkout` | `check_out_attendee` | Check out attendee |
| **GET** | `/api/v1/board/meetings/{meeting_id}/attendance/{attendance_id}/absent` | `mark_absent` | Mark absent |
| **POST** | `/api/v1/board/meetings/{meeting_id}/attendance/{attendance_id}/absent` | `mark_absent` | Mark absent |
| **GET** | `/api/v1/board/meetings/{meeting_id}/quorum` | `check_meeting_quorum` | Check meeting quorum |

### board.notices

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/board/meetings/{meeting_id}/notice/generate` | `generate_meeting_notice` | Generate meeting notice |
| **POST** | `/api/v1/board/meetings/{meeting_id}/notice/generate` | `generate_meeting_notice` | Generate meeting notice |
| **GET** | `/api/v1/board/meetings/{meeting_id}/notice/post` | `post_meeting_notice` | Post meeting notice |
| **POST** | `/api/v1/board/meetings/{meeting_id}/notice/post` | `post_meeting_notice` | Post meeting notice |
| **GET** | `/api/v1/board/meetings/{meeting_id}/notice/compliance` | `check_notice_compliance` | Check notice compliance |
| **GET** | `/api/v1/board/notices/compliance-report` | `get_compliance_report` | Get compliance report |
| **GET** | `/api/v1/board/meetings/{meeting_id}/notice/publish` | `publish_meeting_notice` | Publish meeting notice |
| **POST** | `/api/v1/board/meetings/{meeting_id}/notice/publish` | `publish_meeting_notice` | Publish meeting notice |
| **GET** | `/api/v1/board/meetings/{meeting_id}/notice/posting/{location}` | `remove_posting_location` | Remove posting location |
| **DELETE** | `/api/v1/board/meetings/{meeting_id}/notice/posting/{location}` | `remove_posting_location` | Remove posting location |

### board.pdf_exports

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/board/meetings/{meeting_id}/agenda/pdf` | `export_meeting_agenda_pdf` | Export meeting agenda pdf |
| **GET** | `/api/v1/board/meetings/{meeting_id}/minutes/pdf` | `export_meeting_minutes_pdf` | Export meeting minutes pdf |
| **GET** | `/api/v1/board/meetings/{meeting_id}/notice/pdf` | `export_public_notice_pdf` | Export public notice pdf |
| **GET** | `/api/v1/board/votes/{vote_id}/pdf` | `export_vote_record_pdf` | Export vote record pdf |
| **GET** | `/api/v1/board/meetings/{meeting_id}/packet/pdf` | `export_board_packet_pdf` | Export board packet pdf |

### board.reports

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/board/reports/generate` | `generate_board_report` | Generate board report |
| **GET** | `/api/v1/board/reports/{report_id}` | `get_board_report` | Get board report |
| **GET** | `/api/v1/board/reports` | `list_board_reports` | List board reports |
| **GET** | `/api/v1/board/reports/{report_id}/powerpoint` | `download_powerpoint` | Download powerpoint |
| **GET** | `/api/v1/board/reports/{report_id}/pdf` | `download_pdf` | Download pdf |
| **POST** | `/api/v1/board/reports/templates` | `create_template` | Create template |
| **GET** | `/api/v1/board/reports/templates` | `list_templates` | List available report templates. |
| **POST** | `/api/v1/board/reports/schedules` | `create_schedule` | Create schedule |
| **GET** | `/api/v1/board/reports/schedules` | `list_schedules` | List schedules |
| **GET** | `/api/v1/board/reports/schedules/{schedule_id}` | `get_schedule` | Get schedule |
| **PUT** | `/api/v1/board/reports/schedules/{schedule_id}` | `update_schedule` | Update schedule |
| **DELETE** | `/api/v1/board/reports/schedules/{schedule_id}` | `delete_schedule` | Delete schedule |
| **GET** | `/api/v1/board/reports/quick/monthly-report` | `get_monthly_report` | Get monthly report |
| **POST** | `/api/v1/board/reports/{report_id}/send-email` | `send_report_email` | Send report email |
| **GET** | `/api/v1/board/reports/{report_id}/stats` | `get_report_stats` | Get report stats |

### board.voting

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/board/votes` | `create_vote` | Create vote |
| **GET** | `/api/v1/board/votes` | `get_votes` | Get votes |
| **GET** | `/api/v1/board/votes/{vote_id}/cast` | `cast_vote` | Cast vote |
| **POST** | `/api/v1/board/votes/{vote_id}/cast` | `cast_vote` | Cast vote |
| **GET** | `/api/v1/board/votes/{vote_id}/open` | `open_vote` | Open vote |
| **POST** | `/api/v1/board/votes/{vote_id}/open` | `open_vote` | Open vote |
| **GET** | `/api/v1/board/votes/{vote_id}/close` | `close_vote` | Close vote |
| **POST** | `/api/v1/board/votes/{vote_id}/close` | `close_vote` | Close vote |
| **GET** | `/api/v1/board/votes/{vote_id}` | `delete_vote` | Delete vote |
| **DELETE** | `/api/v1/board/votes/{vote_id}` | `delete_vote` | Delete vote |

### board_committees

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/board/committees` | `get_committees` | Get committees |
| **GET** | `/api/v1/board/committees/{committee_id}` | `get_committee` | Get a specific committee. |
| **GET** | `/api/v1/board/committees/{committee_id}/members` | `get_committee_members` | Get committee members |
| **POST** | `/api/v1/board/committees` | `create_committee` | Create committee |
| **PUT** | `/api/v1/board/committees/{committee_id}` | `update_committee` | Update committee |
| **GET** | `/api/v1/board/committees/{committee_id}/dissolve` | `dissolve_committee` | Dissolve committee |
| **POST** | `/api/v1/board/committees/{committee_id}/dissolve` | `dissolve_committee` | Dissolve committee |
| **DELETE** | `/api/v1/board/committees/{committee_id}` | `delete_committee` | Delete committee |
| **POST** | `/api/v1/board/committees/{committee_id}/members` | `add_committee_member` | Add committee member |
| **GET** | `/api/v1/board/committees/{committee_id}/members/{member_id}` | `update_committee_member` | Update committee member |
| **PUT** | `/api/v1/board/committees/{committee_id}/members/{member_id}` | `update_committee_member` | Update committee member |
| **GET** | `/api/v1/board/committees/{committee_id}/members/{member_id}/remove` | `remove_committee_member` | Remove committee member |
| **POST** | `/api/v1/board/committees/{committee_id}/members/{member_id}/remove` | `remove_committee_member` | Remove committee member |
| **GET** | `/api/v1/board/committees/{committee_id}/meetings` | `get_committee_meetings` | Get committee meetings |
| **GET** | `/api/v1/board/committees/{committee_id}/documents` | `get_committee_documents` | Get committee documents |

### board_motions

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/board/meetings/{meeting_id}/motions` | `get_meeting_motions` | Get meeting motions |
| **POST** | `/api/v1/board/meetings/{meeting_id}/motions` | `create_motion` | Create motion |
| **GET** | `/api/v1/board/motions/{motion_id}/second` | `second_motion` | Second motion |
| **POST** | `/api/v1/board/motions/{motion_id}/second` | `second_motion` | Second motion |
| **GET** | `/api/v1/board/motions/{motion_id}/open-discussion` | `open_motion_discussion` | Open motion discussion |
| **POST** | `/api/v1/board/motions/{motion_id}/open-discussion` | `open_motion_discussion` | Open motion discussion |
| **GET** | `/api/v1/board/motions/{motion_id}/close-discussion` | `close_motion_discussion` | Close motion discussion |
| **POST** | `/api/v1/board/motions/{motion_id}/close-discussion` | `close_motion_discussion` | Close motion discussion |
| **GET** | `/api/v1/board/motions/{motion_id}/record-outcome` | `record_motion_outcome` | Record motion outcome |
| **POST** | `/api/v1/board/motions/{motion_id}/record-outcome` | `record_motion_outcome` | Record motion outcome |
| **GET** | `/api/v1/board/motions/{motion_id}/table` | `table_motion` | Table motion |
| **POST** | `/api/v1/board/motions/{motion_id}/table` | `table_motion` | Table motion |
| **GET** | `/api/v1/board/motions/{motion_id}/refer` | `refer_motion` | Refer motion |
| **POST** | `/api/v1/board/motions/{motion_id}/refer` | `refer_motion` | Refer motion |
| **GET** | `/api/v1/board/motions/{motion_id}/withdraw` | `withdraw_motion` | Withdraw motion |
| **POST** | `/api/v1/board/motions/{motion_id}/withdraw` | `withdraw_motion` | Withdraw motion |
| **PUT** | `/api/v1/board/motions/{motion_id}` | `update_motion` | Update motion |
| **GET** | `/api/v1/board/motions/{motion_id}` | `delete_motion` | Delete motion |
| **DELETE** | `/api/v1/board/motions/{motion_id}` | `delete_motion` | Delete motion |
| **GET** | `/api/v1/board/resolutions` | `get_resolutions` | Get resolutions |
| **GET** | `/api/v1/board/resolutions/{resolution_id}` | `get_resolution` | Get a specific resolution. |
| **POST** | `/api/v1/board/resolutions` | `create_resolution` | Create resolution |
| **PUT** | `/api/v1/board/resolutions/{resolution_id}` | `update_resolution` | Update resolution |
| **GET** | `/api/v1/board/resolutions/{resolution_id}/propose` | `propose_resolution` | Propose resolution |
| **POST** | `/api/v1/board/resolutions/{resolution_id}/propose` | `propose_resolution` | Propose resolution |
| **GET** | `/api/v1/board/resolutions/{resolution_id}/adopt` | `adopt_resolution` | Adopt resolution |
| **POST** | `/api/v1/board/resolutions/{resolution_id}/adopt` | `adopt_resolution` | Adopt resolution |
| **GET** | `/api/v1/board/resolutions/{resolution_id}/publish` | `publish_resolution` | Publish resolution |
| **POST** | `/api/v1/board/resolutions/{resolution_id}/publish` | `publish_resolution` | Publish resolution |
| **GET** | `/api/v1/board/resolutions/{resolution_id}/supersede` | `supersede_resolution` | Supersede resolution |
| **POST** | `/api/v1/board/resolutions/{resolution_id}/supersede` | `supersede_resolution` | Supersede resolution |
| **GET** | `/api/v1/board/resolutions/{resolution_id}/rescind` | `rescind_resolution` | Rescind resolution |
| **POST** | `/api/v1/board/resolutions/{resolution_id}/rescind` | `rescind_resolution` | Rescind resolution |
| **DELETE** | `/api/v1/board/resolutions/{resolution_id}` | `delete_resolution` | Delete resolution |

### circulation_unified_router

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/circulation/checkout` | `checkout_item_endpoint` | Checkout item endpoint |
| **GET** | `/api/v1/circulation/staff/checkout` | `staff_checkout_endpoint` | Staff checkout endpoint |
| **POST** | `/api/v1/circulation/staff/checkout` | `staff_checkout_endpoint` | Staff checkout endpoint |
| **GET** | `/api/v1/circulation/return/{checkout_id}` | `checkin_endpoint` | Checkin endpoint |
| **POST** | `/api/v1/circulation/return/{checkout_id}` | `checkin_endpoint` | Checkin endpoint |
| **GET** | `/api/v1/circulation/staff/checkin/{checkout_id}` | `staff_checkin_endpoint` | Staff checkin endpoint |
| **POST** | `/api/v1/circulation/staff/checkin/{checkout_id}` | `staff_checkin_endpoint` | Staff checkin endpoint |
| **GET** | `/api/v1/circulation/staff/checkin-barcode` | `staff_checkin_barcode_endpoint` | Staff checkin barcode endpoint |
| **POST** | `/api/v1/circulation/staff/checkin-barcode` | `staff_checkin_barcode_endpoint` | Staff checkin barcode endpoint |
| **GET** | `/api/v1/circulation/renew/{checkout_id}` | `renew_endpoint` | Renew endpoint |
| **POST** | `/api/v1/circulation/renew/{checkout_id}` | `renew_endpoint` | Renew endpoint |
| **GET** | `/api/v1/circulation/staff/override-renew/{checkout_id}` | `staff_override_renew_endpoint` | Staff override renew endpoint |
| **POST** | `/api/v1/circulation/staff/override-renew/{checkout_id}` | `staff_override_renew_endpoint` | Staff override renew endpoint |

### cohorts

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/cohorts` | `list_cohorts` | List cohorts |
| **POST** | `/api/v1/cohorts` | `create_cohort` | Create cohort |
| **GET** | `/api/v1/cohorts/{cohort_id}` | `get_cohort` | Get cohort |
| **PUT** | `/api/v1/cohorts/{cohort_id}` | `update_cohort` | Update cohort |
| **DELETE** | `/api/v1/cohorts/{cohort_id}` | `delete_cohort` | Delete cohort |
| **POST** | `/api/v1/cohorts/{cohort_id}/members` | `add_member` | Add member |
| **GET** | `/api/v1/cohorts/{cohort_id}/members/{user_id}` | `remove_member` | Remove member |
| **DELETE** | `/api/v1/cohorts/{cohort_id}/members/{user_id}` | `remove_member` | Remove member |
| **POST** | `/api/v1/cohorts/{cohort_id}/trainings` | `add_training` | Add training |
| **DELETE** | `/api/v1/cohorts/{cohort_id}/trainings/{training_id}` | `remove_training` | Remove training |

### emergency_routing

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/api/v1/emergency/building-status` | `get_building_status` | Get current building operational status. |
| **POST** | `/api/v1/api/v1/emergency/building-status` | `update_building_status` | Update building status |
| **POST** | `/api/v1/api/v1/emergency/incidents` | `create_emergency_incident` | Create emergency incident |
| **GET** | `/api/v1/api/v1/emergency/incidents` | `list_incidents` | List incidents |
| **GET** | `/api/v1/api/v1/emergency/incidents/{incident_id}` | `get_incident` | Get incident |
| **PATCH** | `/api/v1/api/v1/emergency/incidents/{incident_id}` | `update_incident` | Update incident |
| **POST** | `/api/v1/api/v1/emergency/incidents/{incident_id}/resolve` | `resolve_incident` | Resolve incident |
| **POST** | `/api/v1/api/v1/emergency/emergency-contacts` | `create_emergency_contact` | Create emergency contact |
| **GET** | `/api/v1/api/v1/emergency/emergency-contacts` | `list_emergency_contacts` | List emergency contacts |
| **GET** | `/api/v1/api/v1/emergency/oncall-manager` | `get_oncall_manager` | Get current on-call manager. |
| **POST** | `/api/v1/api/v1/emergency/oncall-schedules` | `create_oncall_schedule` | Create oncall schedule |
| **POST** | `/api/v1/api/v1/emergency/followups` | `create_followup` | Create followup |
| **GET** | `/api/v1/api/v1/emergency/followups` | `list_followups` | List followups |
| **PATCH** | `/api/v1/api/v1/emergency/followups/{followup_id}` | `update_followup` | Update followup |
| **POST** | `/api/v1/api/v1/emergency/security-check` | `create_security_check` | Create security check |
| **GET** | `/api/v1/api/v1/emergency/security-check/latest` | `get_latest_security_check` | Get latest security check |
| **GET** | `/api/v1/api/v1/emergency/dashboard` | `get_emergency_dashboard` | Get emergency routing dashboard. |

### faq_chatbot

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/faq-chatbot/chat` | `chat_with_faq` | Chat with faq |
| **POST** | `/api/v1/faq-chatbot/chat/{conversation_id}/feedback` | `submit_feedback` | Submit feedback |
| **GET** | `/api/v1/faq-chatbot/trending` | `get_trending_questions` | Get trending questions |
| **GET** | `/api/v1/faq-chatbot/signage-suggestions` | `get_signage_suggestions` | Get signage suggestions |
| **GET** | `/api/v1/faq-chatbot/patron-context/{patron_id}` | `get_patron_context` | Get patron context |
| **GET** | `/api/v1/faq-chatbot/seasonal` | `get_seasonal_faqs` | Get seasonal faqs |
| **POST** | `/api/v1/faq-chatbot/patterns` | `create_faq_pattern` | Create faq pattern |
| **GET** | `/api/v1/faq-chatbot/patterns/{faq_id}` | `get_faq_patterns` | Get all patterns for a specific FAQ. |
| **GET** | `/api/v1/faq-chatbot/analytics/top-questions` | `get_top_questions` | Get top questions |

### found_items

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/found-items/storage-locations` | `create_storage_location` | Create storage location |
| **GET** | `/api/v1/found-items/storage-locations` | `list_storage_locations` | List storage locations |
| **PUT** | `/api/v1/found-items/storage-locations/{location_id}` | `update_storage_location` | Update storage location |
| **POST** | `/api/v1/found-items` | `log_found_item` | Log found item |
| **GET** | `/api/v1/found-items/{found_item_id}` | `get_found_item` | Get found item |
| **PUT** | `/api/v1/found-items/{found_item_id}` | `update_found_item` | Update found item |
| **GET** | `/api/v1/found-items` | `list_found_items` | List found items |
| **POST** | `/api/v1/found-items/search` | `search_found_items` | Search found items |
| **POST** | `/api/v1/found-items/{found_item_id}/move-storage` | `move_to_storage` | Move to storage |
| **POST** | `/api/v1/found-items/{found_item_id}/photos` | `upload_photo` | Upload photo |
| **POST** | `/api/v1/found-items/{found_item_id}/auto-match` | `auto_match_item` | Auto match item |
| **PUT** | `/api/v1/found-items/matches/{match_id}` | `confirm_match` | Confirm match |
| **POST** | `/api/v1/found-items/{found_item_id}/claim` | `file_claim` | File claim |
| **POST** | `/api/v1/found-items/claims/{claim_id}/verify-identity` | `verify_identity` | Verify identity |
| **POST** | `/api/v1/found-items/claims/{claim_id}/review` | `review_claim` | Review claim |
| **POST** | `/api/v1/found-items/claims/{claim_id}/mark-pickup` | `mark_pickup` | Mark pickup |
| **POST** | `/api/v1/found-items/{found_item_id}/dispose` | `dispose_found_item` | Dispose found item |
| **GET** | `/api/v1/found-items/checkin/retention` | `get_retention_checkin_items` | Get found items approaching or past retention end date. |

### immigrant_services

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/immigrant-services/citizenship-resources` | `create_citizenship_resource` | Create citizenship resource |
| **GET** | `/api/v1/immigrant-services/citizenship-resources` | `list_citizenship_resources` | List citizenship resources |
| **GET** | `/api/v1/immigrant-services/citizenship-resources/{resource_id}` | `get_citizenship_resource` | Get a specific citizenship resource. |
| **PATCH** | `/api/v1/immigrant-services/citizenship-resources/{resource_id}` | `update_citizenship_resource` | Update citizenship resource |
| **DELETE** | `/api/v1/immigrant-services/citizenship-resources/{resource_id}` | `delete_citizenship_resource` | Delete citizenship resource |
| **POST** | `/api/v1/immigrant-services/esl-classes` | `create_esl_class` | Create esl class |
| **GET** | `/api/v1/immigrant-services/esl-classes` | `list_esl_classes` | List esl classes |
| **GET** | `/api/v1/immigrant-services/esl-classes/{class_id}` | `get_esl_class` | Get a specific ESL class. |
| **PATCH** | `/api/v1/immigrant-services/esl-classes/{class_id}` | `update_esl_class` | Update esl class |
| **DELETE** | `/api/v1/immigrant-services/esl-classes/{class_id}` | `delete_esl_class` | Delete esl class |
| **POST** | `/api/v1/immigrant-services/esl-enrollments` | `create_esl_enrollment` | Create esl enrollment |
| **PATCH** | `/api/v1/immigrant-services/esl-enrollments/{enrollment_id}` | `update_esl_enrollment` | Update esl enrollment |
| **POST** | `/api/v1/immigrant-services/conversation-circles` | `create_conversation_circle` | Create conversation circle |
| **GET** | `/api/v1/immigrant-services/conversation-circles` | `list_conversation_circles` | List conversation circles |
| **GET** | `/api/v1/immigrant-services/conversation-circles/{circle_id}` | `get_conversation_circle` | Get a specific conversation circle. |
| **PATCH** | `/api/v1/immigrant-services/conversation-circles/{circle_id}` | `update_conversation_circle` | Update conversation circle |
| **POST** | `/api/v1/immigrant-services/cultural-programs` | `create_cultural_program` | Create cultural program |
| **GET** | `/api/v1/immigrant-services/cultural-programs` | `list_cultural_programs` | List cultural programs |
| **GET** | `/api/v1/immigrant-services/cultural-programs/{program_id}` | `get_cultural_program` | Get a specific cultural program. |
| **PATCH** | `/api/v1/immigrant-services/cultural-programs/{program_id}` | `update_cultural_program` | Update cultural program |
| **POST** | `/api/v1/immigrant-services/translation-services` | `create_translation_service` | Create translation service |
| **GET** | `/api/v1/immigrant-services/translation-services` | `list_translation_services` | List translation services |
| **GET** | `/api/v1/immigrant-services/translation-services/{service_id}` | `get_translation_service` | Get a specific translation service. |
| **PATCH** | `/api/v1/immigrant-services/translation-services/{service_id}` | `update_translation_service` | Update translation service |
| **POST** | `/api/v1/immigrant-services/translation-requests` | `create_translation_request` | Create translation request |
| **GET** | `/api/v1/immigrant-services/translation-requests` | `list_translation_requests` | List translation requests |
| **PATCH** | `/api/v1/immigrant-services/translation-requests/{request_id}` | `update_translation_request` | Update translation request |
| **POST** | `/api/v1/immigrant-services/community-liaison-contacts` | `create_community_liaison_contact` | Create community liaison contact |
| **GET** | `/api/v1/immigrant-services/community-liaison-contacts` | `list_community_liaison_contacts` | List community liaison contacts |
| **GET** | `/api/v1/immigrant-services/community-liaison-contacts/{contact_id}` | `get_community_liaison_contact` | Get a specific community liaison contact. |
| **PATCH** | `/api/v1/immigrant-services/community-liaison-contacts/{contact_id}` | `update_community_liaison_contact` | Update community liaison contact |
| **POST** | `/api/v1/immigrant-services/multilingual-resources` | `create_multilingual_resource` | Create multilingual resource |
| **GET** | `/api/v1/immigrant-services/multilingual-resources` | `list_multilingual_resources` | List multilingual resources |
| **GET** | `/api/v1/immigrant-services/multilingual-resources/{resource_id}` | `get_multilingual_resource` | Get a specific multilingual resource. |
| **PATCH** | `/api/v1/immigrant-services/multilingual-resources/{resource_id}` | `update_multilingual_resource` | Update multilingual resource |
| **POST** | `/api/v1/immigrant-services/welcome-packets` | `create_welcome_packet` | Create welcome packet |
| **GET** | `/api/v1/immigrant-services/welcome-packets` | `list_welcome_packets` | List welcome packets |
| **GET** | `/api/v1/immigrant-services/welcome-packets/{packet_id}` | `get_welcome_packet` | Get a specific welcome packet. |
| **PATCH** | `/api/v1/immigrant-services/welcome-packets/{packet_id}` | `update_welcome_packet` | Update welcome packet |
| **POST** | `/api/v1/immigrant-services/partner-organizations` | `create_partner_organization` | Create partner organization |
| **GET** | `/api/v1/immigrant-services/partner-organizations` | `list_partner_organizations` | List partner organizations |
| **GET** | `/api/v1/immigrant-services/partner-organizations/{org_id}` | `get_partner_organization` | Get a specific partner organization. |
| **PATCH** | `/api/v1/immigrant-services/partner-organizations/{org_id}` | `update_partner_organization` | Update partner organization |
| **POST** | `/api/v1/immigrant-services/impact-stories` | `create_impact_story` | Create impact story |
| **GET** | `/api/v1/immigrant-services/impact-stories` | `list_impact_stories` | List impact stories |
| **GET** | `/api/v1/immigrant-services/impact-stories/{story_id}` | `get_impact_story` | Get a specific impact story. |
| **PATCH** | `/api/v1/immigrant-services/impact-stories/{story_id}` | `update_impact_story` | Update impact story |

### import_routes

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/import/upload` | `upload_import_file` | Upload import file |
| **GET** | `/api/v1/import/{job_id}/status` | `get_import_status` | Get import status |
| **GET** | `/api/v1/import/{job_id}/preview` | `get_import_preview` | Get import preview |
| **POST** | `/api/v1/import/{job_id}/column-mapping` | `set_column_mapping` | Set column mapping |
| **POST** | `/api/v1/import/{job_id}/dry-run` | `run_dry_run` | Run dry run |
| **POST** | `/api/v1/import/{job_id}/execute` | `execute_import` | Execute import |
| **POST** | `/api/v1/import/{job_id}/rollback` | `rollback_import` | Rollback import |
| **GET** | `/api/v1/import/history` | `get_import_history` | Get import history |
| **GET** | `/api/v1/import/templates` | `list_templates` | List available CSV import templates. |

### indie.authors

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/indie/authors/register` | `get_registration_info` | Get registration info |
| **POST** | `/api/v1/indie/authors/register` | `register_as_author` | Register as author |
| **GET** | `/api/v1/indie/authors/me` | `get_my_author_profile` | Get current user's author profile. |
| **PATCH** | `/api/v1/indie/authors/me` | `update_my_author_profile` | Update my author profile |
| **GET** | `/api/v1/indie/authors/me/dashboard` | `get_author_dashboard` | Get dashboard statistics for the author. |

### indie.catalog

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/indie/catalog` | `browse_indie_catalog` | Browse indie catalog |
| **GET** | `/api/v1/indie/catalog/{ebook_id}` | `get_catalog_ebook` | Get details of a specific ebook in the catalog. |
| **GET** | `/api/v1/indie/authors/{author_id}` | `get_author_public_profile` | Get public profile of an author. |
| **GET** | `/api/v1/indie/catalog/{ebook_id}/recommendations` | `get_ebook_recommendations` | Get ebook recommendations |
| **GET** | `/api/v1/indie/trending` | `get_trending_ebooks` | Get trending ebooks |
| **GET** | `/api/v1/indie/cache/metrics` | `get_cache_metrics` | Get cache metrics |

### indie.content

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/indie/authors/register` | `register_as_author` | Register as author |
| **GET** | `/api/v1/indie/authors/me` | `get_my_author_profile` | Get current user's author profile. |
| **PATCH** | `/api/v1/indie/authors/me` | `update_my_author_profile` | Update my author profile |
| **GET** | `/api/v1/indie/authors/me/dashboard` | `get_author_dashboard` | Get dashboard statistics for the author. |
| **POST** | `/api/v1/indie/ebooks` | `create_ebook` | Create ebook |
| **GET** | `/api/v1/indie/ebooks/mine` | `list_my_ebooks` | List my ebooks |
| **GET** | `/api/v1/indie/ebooks/mine/{ebook_id}` | `get_my_ebook` | Get my ebook |
| **PATCH** | `/api/v1/indie/ebooks/mine/{ebook_id}` | `update_my_ebook` | Update my ebook |
| **POST** | `/api/v1/indie/ebooks/mine/{ebook_id}/upload` | `upload_ebook_file` | Upload ebook file |
| **POST** | `/api/v1/indie/ebooks/mine/{ebook_id}/submit` | `submit_ebook_for_review` | Submit ebook for review |
| **PATCH** | `/api/v1/indie/ebooks/mine/{ebook_id}/lending` | `update_ebook_lending_config` | Update ebook lending config |
| **POST** | `/api/v1/indie/ebooks/mine/{ebook_id}/unpublish` | `unpublish_ebook` | Unpublish ebook |
| **GET** | `/api/v1/indie/ebooks/mine/{ebook_id}/versions` | `get_ebook_versions` | Get ebook versions |
| **GET** | `/api/v1/indie/ebooks/mine/{ebook_id}/versions/{version_id}` | `get_ebook_version` | Get ebook version |
| **POST** | `/api/v1/indie/ebooks/mine/{ebook_id}/versions/revert` | `revert_ebook_to_version` | Revert ebook to version |
| **DELETE** | `/api/v1/indie/ebooks/mine/{ebook_id}` | `delete_my_ebook` | Delete my ebook |

### indie.discovery

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/indie/public/book/{slug}` | `get_book_detail` | Get book detail |
| **GET** | `/api/v1/indie/public/book/{slug}/recommendations` | `get_book_recommendations` | Get book recommendations |
| **GET** | `/api/v1/indie/public/author/{slug}` | `get_author_profile` | Get author profile |
| **GET** | `/api/v1/indie/public/author/{slug}/books` | `get_author_books` | Get author books |
| **GET** | `/api/v1/indie/public/discover` | `get_discovery_page` | Get discovery page |
| **GET** | `/api/v1/indie/public/genre/{genre}` | `get_genre_page` | Get genre page |
| **GET** | `/api/v1/indie/public/genres` | `list_genres` | List all genres with book counts |
| **GET** | `/api/v1/indie/public/collections` | `list_collections` | List public curated collections |
| **GET** | `/api/v1/indie/public/collection/{slug}` | `get_collection` | Get collection |
| **GET** | `/api/v1/indie/public/feed` | `get_discovery_feed` | Get discovery feed |
| **GET** | `/api/v1/indie/public/feed.rss` | `get_rss_feed` | Get rss feed |
| **GET** | `/api/v1/indie/public/feed.atom` | `get_atom_feed` | Get atom feed |
| **GET** | `/api/v1/indie/public/embed/book/{book_id}` | `get_book_embed_widget` | Get book embed widget |
| **GET** | `/api/v1/indie/public/embed/author/{author_id}` | `get_author_embed_widget` | Get author embed widget |
| **GET** | `/api/v1/indie/public/sitemap.xml` | `get_sitemap` | Get sitemap |

### indie.discovery_collections

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/indie/public/collections` | `list_collections` | List public curated collections |
| **GET** | `/api/v1/indie/public/collection/{slug}` | `get_collection` | Get collection |
| **GET** | `/api/v1/indie/public/feed` | `get_discovery_feed` | Get discovery feed |
| **GET** | `/api/v1/indie/public/feed.rss` | `get_rss_feed` | Get rss feed |
| **GET** | `/api/v1/indie/public/feed.atom` | `get_atom_feed` | Get atom feed |
| **GET** | `/api/v1/indie/public/embed/book/{book_id}` | `get_book_embed_widget` | Get book embed widget |
| **GET** | `/api/v1/indie/public/embed/author/{author_id}` | `get_author_embed_widget` | Get author embed widget |

### indie.discovery_search

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/indie/public/book/{slug}` | `get_book_detail` | Get full book details for SEO-friendly public page. |
| **GET** | `/api/v1/indie/public/book/{slug}/reviews` | `get_book_reviews` | Get book reviews |
| **GET** | `/api/v1/indie/public/book/{slug}/recommendations` | `get_book_recommendations` | Get book recommendations |
| **GET** | `/api/v1/indie/public/author/{slug}` | `get_author_profile` | Get full author profile for SEO-friendly public page. |
| **GET** | `/api/v1/indie/public/author/{slug}/books` | `get_author_books` | Get author books |
| **GET** | `/api/v1/indie/public/discover` | `get_discovery_page` | Get discovery landing page data with featured, trending, and new arrivals. |
| **GET** | `/api/v1/indie/public/genre/{genre}` | `get_genre_page` | Get genre page |
| **GET** | `/api/v1/indie/public/genres` | `list_genres` | List all genres with book counts |
| **GET** | `/api/v1/indie/public/sitemap.xml` | `get_sitemap` | Generate sitemap for all public indie pages. |

### indie.engagement

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/api/v1/indie/authors/{author_id}/follow` | `get_follow_status` | Get follow status |
| **POST** | `/api/v1/api/v1/indie/authors/{author_id}/follow` | `follow_author` | Follow author |
| **DELETE** | `/api/v1/api/v1/indie/authors/{author_id}/follow` | `unfollow_author` | Unfollow author |
| **GET** | `/api/v1/api/v1/indie/authors/followed` | `get_followed_authors` | Get followed authors |
| **GET** | `/api/v1/api/v1/indie/authors/{author_id}` | `get_author_profile` | Get author profile |
| **GET** | `/api/v1/api/v1/indie/books/{ebook_id}/rate` | `get_rating_info` | Get rating info |
| **POST** | `/api/v1/api/v1/indie/books/{ebook_id}/rate` | `rate_book` | Rate book |
| **GET** | `/api/v1/api/v1/indie/books/{ebook_id}/reviews` | `get_book_reviews` | Get book reviews |

### indie.lending

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/indie/borrow` | `get_borrow_info` | Get information about borrowing ebooks from the indie catalog. |
| **POST** | `/api/v1/indie/borrow` | `borrow_ebook` | Borrow ebook |
| **GET** | `/api/v1/indie/borrows/active` | `get_active_borrows` | Get user's active ebook borrows. |
| **POST** | `/api/v1/indie/borrows/{borrow_id}/return` | `return_ebook` | Return ebook |
| **GET** | `/api/v1/indie/waitlist/{ebook_id}` | `join_waitlist` | Join waitlist |
| **POST** | `/api/v1/indie/waitlist/{ebook_id}` | `join_waitlist` | Join waitlist |
| **GET** | `/api/v1/indie/download/{access_token}` | `download_ebook` | Download ebook |
| **DELETE** | `/api/v1/indie/borrows/{borrow_id}/review` | `delete_review` | Delete review |
| **POST** | `/api/v1/indie/borrows/{borrow_id}/review/restore` | `restore_review` | Restore review |

### indie.marc

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/indie/staff/ebooks/{ebook_id}/marc` | `get_ebook_marc_data` | Get ebook marc data |
| **PATCH** | `/api/v1/indie/staff/ebooks/{ebook_id}/marc` | `update_ebook_marc_data` | Update ebook marc data |
| **GET** | `/api/v1/indie/staff/ebooks/{ebook_id}/marc/export` | `export_single_marc_record` | Export single marc record |
| **GET** | `/api/v1/indie/staff/marc/export-batch` | `export_batch_marc_records` | Export batch marc records |
| **POST** | `/api/v1/indie/staff/marc/export-batch` | `export_batch_marc_records` | Export batch marc records |
| **GET** | `/api/v1/indie/staff/marc/pending-cataloging` | `get_pending_cataloging` | Get pending cataloging |

### indie.reading_lists

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/indie-lists` | `get_my_indie_lists` | Get current user's indie reading lists with item counts and privacy status. |
| **POST** | `/api/v1/indie-lists` | `create_indie_list` | Create indie list |
| **GET** | `/api/v1/indie-lists/{list_id}` | `get_indie_list` | Get indie list |
| **PATCH** | `/api/v1/indie-lists/{list_id}` | `update_indie_list` | Update indie list |
| **DELETE** | `/api/v1/indie-lists/{list_id}` | `delete_indie_list` | Delete indie list |
| **POST** | `/api/v1/indie-lists/{list_id}/items` | `add_to_indie_list` | Add to indie list |
| **DELETE** | `/api/v1/indie-lists/{list_id}/items/{ebook_id}` | `remove_from_indie_list` | Remove from indie list |

### indie.recommendations

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/api/v1/indie/recommendations` | `get_personalized_recommendations` | Get personalized recommendations |
| **GET** | `/api/v1/api/v1/indie/trending` | `get_trending_indie_books` | Get trending indie books |
| **GET** | `/api/v1/api/v1/indie/top-rated` | `get_top_rated_indie_books` | Get top rated indie books |
| **GET** | `/api/v1/api/v1/indie/by-genre/{genre}` | `get_indie_books_by_genre` | Get indie books by genre |
| **GET** | `/api/v1/api/v1/indie/similar-to/{ebook_id}` | `get_similar_books` | Get similar books |

### indie.review

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/indie/staff/review-queue` | `get_staff_review_queue` | Get staff review queue |
| **GET** | `/api/v1/indie/staff/ebooks/{ebook_id}` | `get_ebook_for_review` | Get ebook for review |
| **GET** | `/api/v1/indie/staff/ebooks/{ebook_id}/review` | `submit_staff_review` | Submit staff review |
| **POST** | `/api/v1/indie/staff/ebooks/{ebook_id}/review` | `submit_staff_review` | Submit staff review |
| **GET** | `/api/v1/indie/staff/authors/pending` | `get_pending_author_verifications` | Get list of authors pending verification. |
| **GET** | `/api/v1/indie/staff/authors/{author_id}/verify` | `verify_author` | Verify author |
| **POST** | `/api/v1/indie/staff/authors/{author_id}/verify` | `verify_author` | Verify author |

### indie_admin_advanced

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/indie/admin/payouts/schedule/weekly` | `process_weekly_payouts` | Process weekly payouts |
| **POST** | `/api/v1/indie/admin/payouts/schedule/biweekly` | `process_biweekly_payouts` | Process biweekly scheduled payouts. Should run every other Sunday. |
| **POST** | `/api/v1/indie/admin/payouts/schedule/monthly` | `process_monthly_payouts` | Process monthly scheduled payouts. Should run on last day of month. |
| **POST** | `/api/v1/indie/admin/payouts/schedule/quarterly` | `process_quarterly_payouts` | Process quarterly scheduled payouts. Should run on last day of Q1/Q2/Q3/Q4. |
| **GET** | `/api/v1/indie/admin/payouts/schedule/next-dates` | `get_next_payout_dates` | Get the next scheduled payout dates for each frequency. |
| **GET** | `/api/v1/indie/admin/tax-reporting/annual-summary/{year}` | `get_annual_tax_summary` | Get annual tax summary |
| **GET** | `/api/v1/indie/admin/tax-reporting/1099-data/{author_id}/{year}` | `get_1099_nec_data` | Get 1099 nec data |
| **GET** | `/api/v1/indie/admin/tax-reporting/export-csv/{year}` | `export_1099_csv` | Export 1099 csv |
| **GET** | `/api/v1/indie/admin/analytics/author/{author_id}/trending-books` | `get_trending_books` | Get trending books |
| **GET** | `/api/v1/indie/admin/analytics/author/{author_id}/earnings-projection` | `get_earnings_projection` | Get earnings projection |
| **GET** | `/api/v1/indie/admin/analytics/benchmarks` | `get_program_benchmarks` | Get program benchmarks |
| **GET** | `/api/v1/indie/admin/reports/all-authors-earnings/{year}` | `export_all_authors_earnings` | Export all authors earnings |

### indie_content

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/indie/authors/register` | `register_as_author` | Register as author |
| **GET** | `/api/v1/indie/authors/me` | `get_my_author_profile` | Get current user's author profile. |
| **PATCH** | `/api/v1/indie/authors/me` | `update_my_author_profile` | Update my author profile |
| **GET** | `/api/v1/indie/authors/me/dashboard` | `get_author_dashboard` | Get dashboard statistics for the author. |
| **POST** | `/api/v1/indie/ebooks` | `create_ebook` | Create ebook |
| **GET** | `/api/v1/indie/ebooks/mine` | `list_my_ebooks` | List my ebooks |
| **GET** | `/api/v1/indie/ebooks/mine/{ebook_id}` | `get_my_ebook` | Get my ebook |
| **PATCH** | `/api/v1/indie/ebooks/mine/{ebook_id}` | `update_my_ebook` | Update my ebook |
| **POST** | `/api/v1/indie/ebooks/mine/{ebook_id}/upload` | `upload_ebook_file` | Upload ebook file |
| **POST** | `/api/v1/indie/ebooks/mine/{ebook_id}/submit` | `submit_ebook_for_review` | Submit ebook for review |
| **PATCH** | `/api/v1/indie/ebooks/mine/{ebook_id}/lending` | `update_ebook_lending_config` | Update ebook lending config |
| **POST** | `/api/v1/indie/ebooks/mine/{ebook_id}/unpublish` | `unpublish_ebook` | Unpublish ebook |
| **GET** | `/api/v1/indie/ebooks/mine/{ebook_id}/versions` | `get_ebook_versions` | Get ebook versions |
| **GET** | `/api/v1/indie/ebooks/mine/{ebook_id}/versions/{version_id}` | `get_ebook_version` | Get ebook version |
| **POST** | `/api/v1/indie/ebooks/mine/{ebook_id}/versions/revert` | `revert_ebook_to_version` | Revert ebook to version |
| **DELETE** | `/api/v1/indie/ebooks/mine/{ebook_id}` | `delete_my_ebook` | Delete my ebook |
| **GET** | `/api/v1/indie/ebooks` | `get_public_ebooks` | Get public ebooks |
| **GET** | `/api/v1/indie/ebooks/mine/{ebook_id}/lending` | `get_ebook_lending_config` | Get ebook lending config |
| **GET** | `/api/v1/indie/ebooks/mine/{ebook_id}/submit` | `get_ebook_submission_status` | Get ebook submission status |
| **GET** | `/api/v1/indie/ebooks/mine/{ebook_id}/unpublish` | `get_ebook_unpublish_status` | Get ebook unpublish status |
| **GET** | `/api/v1/indie/ebooks/mine/{ebook_id}/upload` | `get_ebook_upload_status` | Get ebook upload status |
| **GET** | `/api/v1/indie/ebooks/mine/{ebook_id}/versions/revert` | `get_revertible_versions` | Get revertible versions |

### indie_engagement

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/api/v1/indie/authors/{author_id}/follow` | `get_follow_status` | Get follow status |
| **POST** | `/api/v1/api/v1/indie/authors/{author_id}/follow` | `follow_author` | Follow author |
| **DELETE** | `/api/v1/api/v1/indie/authors/{author_id}/follow` | `unfollow_author` | Unfollow author |
| **GET** | `/api/v1/api/v1/indie/authors/followed` | `get_followed_authors` | Get followed authors |
| **GET** | `/api/v1/api/v1/indie/authors/{author_id}` | `get_author_profile` | Get author profile |
| **GET** | `/api/v1/api/v1/indie/books/{ebook_id}/rate` | `get_rating_info` | Get rating info |
| **POST** | `/api/v1/api/v1/indie/books/{ebook_id}/rate` | `rate_book` | Rate book |
| **GET** | `/api/v1/api/v1/indie/books/{ebook_id}/reviews` | `get_book_reviews` | Get book reviews |

### indie_lending

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/indie/borrow` | `get_borrow_info` | Get information about borrowing ebooks from the indie catalog. |
| **POST** | `/api/v1/indie/borrow` | `borrow_ebook` | Borrow ebook |
| **GET** | `/api/v1/indie/borrows/active` | `get_active_borrows` | Get user's active ebook borrows. |
| **POST** | `/api/v1/indie/borrows/{borrow_id}/return` | `return_ebook` | Return ebook |
| **GET** | `/api/v1/indie/waitlist/{ebook_id}` | `join_waitlist` | Join waitlist |
| **POST** | `/api/v1/indie/waitlist/{ebook_id}` | `join_waitlist` | Join waitlist |
| **GET** | `/api/v1/indie/download/{access_token}` | `download_ebook` | Download ebook |
| **DELETE** | `/api/v1/indie/borrows/{borrow_id}/review` | `delete_review` | Delete review |
| **POST** | `/api/v1/indie/borrows/{borrow_id}/review/restore` | `restore_review` | Restore review |
| **GET** | `/api/v1/indie/borrows/{borrow_id}/return` | `get_borrows__borrow_id__return_status` | Get borrows  borrow id  return status |
| **GET** | `/api/v1/indie/borrows/{borrow_id}/review` | `get_borrows__borrow_id__review_status` | Get borrows  borrow id  review status |
| **GET** | `/api/v1/indie/borrows/{borrow_id}/review/restore` | `get_borrows__borrow_id__review_restore_status` | Get borrows  borrow id  review restore status |

### indie_marc

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/indie/staff/ebooks/{ebook_id}/marc` | `get_ebook_marc_data` | Get ebook marc data |
| **PATCH** | `/api/v1/indie/staff/ebooks/{ebook_id}/marc` | `update_ebook_marc_data` | Update ebook marc data |
| **GET** | `/api/v1/indie/staff/ebooks/{ebook_id}/marc/export` | `export_single_marc_record` | Export single marc record |
| **GET** | `/api/v1/indie/staff/marc/export-batch` | `export_batch_marc_records` | Export batch marc records |
| **POST** | `/api/v1/indie/staff/marc/export-batch` | `export_batch_marc_records` | Export batch marc records |
| **GET** | `/api/v1/indie/staff/marc/pending-cataloging` | `get_pending_cataloging` | Get pending cataloging |
| **POST** | `/api/v1/indie/staff/marc/batch-field-update` | `batch_update_marc_fields` | Batch update marc fields |
| **POST** | `/api/v1/indie/staff/marc/batch-update` | `batch_update_records_with_field` | Batch update records with field |

### indie_recommendations

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/api/v1/indie/recommendations` | `get_personalized_recommendations` | Get personalized recommendations |
| **GET** | `/api/v1/api/v1/indie/trending` | `get_trending_indie_books` | Get trending indie books |
| **GET** | `/api/v1/api/v1/indie/top-rated` | `get_top_rated_indie_books` | Get top rated indie books |
| **GET** | `/api/v1/api/v1/indie/by-genre/{genre}` | `get_indie_books_by_genre` | Get indie books by genre |
| **GET** | `/api/v1/api/v1/indie/similar-to/{ebook_id}` | `get_similar_books` | Get similar books |

### indie_review

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/indie/staff/review-queue` | `get_staff_review_queue` | Get staff review queue |
| **GET** | `/api/v1/indie/staff/ebooks/{ebook_id}` | `get_ebook_for_review` | Get ebook for review |
| **GET** | `/api/v1/indie/staff/ebooks/{ebook_id}/review` | `submit_staff_review` | Submit staff review |
| **POST** | `/api/v1/indie/staff/ebooks/{ebook_id}/review` | `submit_staff_review` | Submit staff review |
| **GET** | `/api/v1/indie/staff/authors/pending` | `get_pending_author_verifications` | Get list of authors pending verification. |
| **GET** | `/api/v1/indie/staff/authors/{author_id}/verify` | `verify_author` | Verify author |
| **POST** | `/api/v1/indie/staff/authors/{author_id}/verify` | `verify_author` | Verify author |

### indie_royalties

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/indie/author/earnings` | `get_author_earnings` | Get author earnings |
| **GET** | `/api/v1/indie/author/earnings/by-ebook` | `get_earnings_by_ebook` | Get earnings by ebook |
| **GET** | `/api/v1/indie/author/earnings/transactions` | `get_author_transactions` | Get author transactions |
| **GET** | `/api/v1/indie/admin/royalties/pending` | `get_pending_royalties` | Get pending royalties |
| **POST** | `/api/v1/indie/admin/royalties/confirm` | `confirm_pending_royalties` | Confirm pending royalties |
| **POST** | `/api/v1/indie/admin/royalties/statistics` | `get_royalty_statistics` | Get royalty statistics |

### indie_stripe_connect

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/indie/stripe/connect` | `initiate_stripe_connect` | Initiate stripe connect |
| **GET** | `/api/v1/indie/stripe/callback` | `stripe_oauth_callback` | Stripe oauth callback |
| **GET** | `/api/v1/indie/stripe/account/status` | `get_stripe_account_status` | Get stripe account status |
| **POST** | `/api/v1/indie/stripe/disconnect` | `disconnect_stripe_account` | Disconnect stripe account |
| **POST** | `/api/v1/indie/admin/stripe/batch-payout` | `batch_process_payouts` | Batch process payouts |
| **GET** | `/api/v1/indie/admin/stripe/payout-status` | `get_payout_status` | Get payout status |

### intelligent_scheduling

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/scheduling/intelligent` | `intelligent_schedule` | Intelligent schedule |

### joy_capture

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/staff/bright-spots` | `log_bright_spot` | Log bright spot |
| **POST** | `/api/v1/staff/patron-thank-yous` | `log_thank_you` | Log thank you |
| **POST** | `/api/v1/staff/joy-jar` | `add_joy_jar_entry` | Add joy jar entry |
| **POST** | `/api/v1/staff/funny-moments` | `share_funny_moment` | Share funny moment |
| **POST** | `/api/v1/staff/kid-drawings` | `save_kid_drawing` | Save kid drawing |
| **POST** | `/api/v1/staff/community-love-letters` | `archive_community_love_letter` | Archive community love letter |
| **POST** | `/api/v1/staff/memory-book` | `add_memory_book_entry` | Add memory book entry |
| **GET** | `/api/v1/staff/bright-spots` | `get_bright_spots` | Get bright spots |
| **GET** | `/api/v1/staff/favorite-moment-anniversaries` | `get_favorite_moment_anniversaries` | Get favorite moment anniversaries |
| **GET** | `/api/v1/staff/end-of-year-joy-review` | `get_end_of_year_joy_review` | Get end of year joy review |

### legal.calculators

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/deadlines/rules` | `list_deadline_rules` | List deadline rules |
| **POST** | `/api/v1/deadlines/calculate` | `calculate_deadline` | Calculate deadline |
| **GET** | `/api/v1/deadlines/calculate` | `get_deadlines_calculate` | Get available deadline calculation rules and documentation. |
| **POST** | `/api/v1/fee-waiver/check` | `check_fee_waiver_eligibility` | Check fee waiver eligibility |
| **GET** | `/api/v1/fee-waiver/check` | `get_fee_waiver_check` | Get fee waiver eligibility check documentation and requirements. |
| **POST** | `/api/v1/expungement/check` | `check_expungement_eligibility` | Check expungement eligibility |
| **GET** | `/api/v1/expungement/check` | `check_expungement_check` | Check status for /expungement/check. |

### legal.collections

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/collections` | `list_collections` | List collections |
| **GET** | `/api/v1/collections/{collection_id}` | `get_collection` | Get a specific legal collection by ID. |
| **GET** | `/api/v1/collections/slug/{slug}` | `get_collection_by_slug` | Get a specific legal collection by slug. |
| **POST** | `/api/v1/collections` | `create_collection` | Create collection |
| **PATCH** | `/api/v1/collections/{collection_id}` | `update_collection` | Update collection |
| **POST** | `/api/v1/collections/{collection_id}/helpful` | `record_collection_helpful` | Record collection helpful |
| **GET** | `/api/v1/collections/{collection_id}/related` | `get_related_collections` | Get related collections |
| **GET** | `/api/v1/collections/{collection_id}/analytics` | `get_collection_analytics` | Get collection analytics |

### legal.compliance

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/legal/compliance/requirements` | `list_requirements` | List requirements |
| **GET** | `/api/v1/legal/compliance/requirements/{requirement_id}` | `get_requirement` | Get requirement |
| **POST** | `/api/v1/legal/compliance/requirements` | `create_requirement` | Create requirement |
| **PUT** | `/api/v1/legal/compliance/requirements/{requirement_id}/status` | `update_requirement_status` | Update requirement status |
| **POST** | `/api/v1/legal/compliance/requirements/{requirement_id}/documents` | `link_document_to_requirement` | Link document to requirement |
| **GET** | `/api/v1/legal/compliance/requirements/{requirement_id}/checklist` | `get_requirement_checklist` | Get requirement checklist |
| **POST** | `/api/v1/legal/compliance/requirements/{requirement_id}/checklist` | `add_checklist_item` | Add checklist item |
| **PUT** | `/api/v1/legal/compliance/checklist-items/{item_id}/complete` | `complete_checklist_item` | Complete checklist item |

### legal.documents

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/legal/documents` | `list_documents` | List documents |
| **GET** | `/api/v1/legal/documents/{document_id}` | `get_document` | Get document |
| **POST** | `/api/v1/legal/documents` | `create_document` | Create document |
| **PUT** | `/api/v1/legal/documents/{document_id}` | `update_document` | Update document |
| **POST** | `/api/v1/legal/documents/{document_id}/versions` | `create_document_version` | Create document version |
| **GET** | `/api/v1/legal/documents/{document_id}/versions` | `list_document_versions` | List document versions |
| **POST** | `/api/v1/legal/documents/{document_id}/approve` | `approve_document` | Approve document |
| **GET** | `/api/v1/legal/documents/{document_id}/audit-log` | `get_document_audit_log` | Get document audit log |

### legal.emergency

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/emergency` | `list_emergency_resources` | List emergency resources |

### legal.glossary

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/glossary` | `list_glossary_terms` | List glossary terms |
| **GET** | `/api/v1/glossary/{slug}` | `get_glossary_term` | Get glossary term |
| **POST** | `/api/v1/glossary` | `create_glossary_term` | Create glossary term |

### legal.packets

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/packets` | `list_packets` | List packets |
| **GET** | `/api/v1/packets/{packet_id}` | `get_packet` | Get packet |
| **GET** | `/api/v1/packets/slug/{slug}` | `get_packet_by_slug` | Get a form packet by its URL slug. |
| **POST** | `/api/v1/packets` | `create_packet` | Create packet |

### legal.reporting

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/legal/reporting/dashboard` | `get_dashboard_metrics` | Get dashboard metrics |
| **GET** | `/api/v1/legal/reporting/alerts` | `list_alerts` | List alerts |
| **POST** | `/api/v1/legal/reporting/alerts` | `create_alert` | Create alert |
| **PUT** | `/api/v1/legal/reporting/alerts/{alert_id}/acknowledge` | `acknowledge_alert` | Acknowledge alert |
| **PUT** | `/api/v1/legal/reporting/alerts/{alert_id}/resolve` | `resolve_alert` | Resolve alert |
| **GET** | `/api/v1/legal/reporting/regulatory-changes` | `list_regulatory_changes` | List regulatory changes |
| **POST** | `/api/v1/legal/reporting/regulatory-changes` | `create_regulatory_change` | Create regulatory change |
| **GET** | `/api/v1/legal/reporting/enforcement-tracking` | `list_enforcement_tracking` | List enforcement tracking |
| **GET** | `/api/v1/legal/reporting/compliance-summary` | `get_compliance_summary` | Get a summary of compliance status. |

### legal.reviews

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/legal/reviews/cycles` | `list_review_cycles` | List review cycles |
| **GET** | `/api/v1/legal/reviews/cycles/{cycle_id}` | `get_review_cycle` | Get review cycle |
| **POST** | `/api/v1/legal/reviews/cycles` | `create_review_cycle` | Create review cycle |
| **POST** | `/api/v1/legal/reviews/cycles/{cycle_id}/start` | `start_review_cycle` | Start review cycle |
| **POST** | `/api/v1/legal/reviews/cycles/{cycle_id}/reviews` | `add_review_to_cycle` | Add review to cycle |
| **POST** | `/api/v1/legal/reviews/cycles/{cycle_id}/complete` | `complete_review_cycle` | Complete review cycle |
| **GET** | `/api/v1/legal/reviews/dashboard` | `get_reviews_dashboard` | Get reviews dashboard |
| **GET** | `/api/v1/legal/reviews/audit-log` | `get_audit_log` | Get audit log |

### legal.wizard

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/wizard/start` | `start_wizard` | Start wizard |
| **POST** | `/api/v1/wizard/start` | `start_wizard` | Start wizard |
| **GET** | `/api/v1/wizard/{session_token}/answer` | `submit_wizard_answer` | Submit wizard answer |
| **POST** | `/api/v1/wizard/{session_token}/answer` | `submit_wizard_answer` | Submit wizard answer |
| **GET** | `/api/v1/wizard/{session_token}/complete` | `complete_wizard` | Complete wizard |
| **POST** | `/api/v1/wizard/{session_token}/complete` | `complete_wizard` | Complete wizard |
| **GET** | `/api/v1/wizard/{session_token}/progress` | `get_wizard_progress` | Get wizard progress |
| **GET** | `/api/v1/wizard/{session_token}/help` | `request_wizard_help` | Request wizard help |
| **POST** | `/api/v1/wizard/{session_token}/help` | `request_wizard_help` | Request wizard help |

### link_health

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/link-health/stats` | `get_health_stats` | Get overall link health statistics. |
| **GET** | `/api/v1/link-health/broken` | `get_broken_links` | Get broken links |
| **GET** | `/api/v1/link-health/degraded` | `get_degraded_links` | Get degraded links |
| **POST** | `/api/v1/link-health/check` | `check_single_url` | Check single url |
| **GET** | `/api/v1/link-health/history` | `get_url_history` | Get url history |
| **POST** | `/api/v1/link-health/check/external-resources` | `check_all_external_resources` | Check all external resources |
| **POST** | `/api/v1/link-health/check/lesson-resources` | `check_all_lesson_resources` | Check all lesson resource URLs. |
| **POST** | `/api/v1/link-health/check/platforms` | `check_digital_platforms` | Check digital platforms |
| **GET** | `/api/v1/link-health/alerts` | `get_open_alerts` | Get open alerts |
| **POST** | `/api/v1/link-health/alerts/{alert_id}/acknowledge` | `acknowledge_alert` | Acknowledge alert |
| **POST** | `/api/v1/link-health/alerts/{alert_id}/resolve` | `resolve_alert` | Resolve alert |
| **GET** | `/api/v1/link-health/config` | `get_config` | Get link health monitoring configuration. |
| **PATCH** | `/api/v1/link-health/config` | `update_config` | Update config |
| **POST** | `/api/v1/link-health/cleanup` | `cleanup_old_data` | Cleanup old data |
| **GET** | `/api/v1/link-health/check` | `check_check` | Check status for /check. |
| **GET** | `/api/v1/link-health/check/external-resources` | `check_check_external_resources` | Check status for /check/external-resources. |
| **GET** | `/api/v1/link-health/check/lesson-resources` | `check_check_lesson_resources` | Check status for /check/lesson-resources. |
| **GET** | `/api/v1/link-health/check/platforms` | `check_check_platforms` | Check status for /check/platforms. |
| **GET** | `/api/v1/link-health/cleanup` | `get_cleanup` | Get /cleanup information. |

### literacy_learners

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/literacy/learners` | `create_learner` | Create learner |
| **GET** | `/api/v1/literacy/learners/{learner_id}` | `get_learner` | Get learner details. |
| **GET** | `/api/v1/literacy/learners` | `list_learners` | List learners |
| **POST** | `/api/v1/literacy/learners/{learner_id}/assessments` | `create_assessment` | Create assessment |
| **GET** | `/api/v1/literacy/learners/{learner_id}/progress` | `get_progress` | Get learner progress summary. |
| **PUT** | `/api/v1/literacy/learners/{learner_id}` | `update_learner` | Update learner |
| **POST** | `/api/v1/literacy/learners/{learner_id}/goals` | `create_goal` | Create goal |
| **GET** | `/api/v1/literacy/learners/{learner_id}/goals` | `list_learner_goals` | Get all goals for a learner. |

### literacy_matching

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/literacy/matches` | `create_match` | Create match |
| **GET** | `/api/v1/literacy/matches/{match_id}` | `get_match` | Get match details. |
| **POST** | `/api/v1/literacy/matches/{match_id}/activate` | `activate_match` | Activate a proposed match. |
| **POST** | `/api/v1/literacy/matches/{match_id}/end` | `end_match` | End match |
| **POST** | `/api/v1/literacy/sessions/schedule` | `schedule_session` | Schedule session |
| **GET** | `/api/v1/literacy/sessions/{session_id}` | `get_session` | Get session details. |
| **PUT** | `/api/v1/literacy/sessions/{session_id}` | `update_session` | Update session |
| **POST** | `/api/v1/literacy/sessions/{session_id}/log` | `log_session` | Log session |
| **POST** | `/api/v1/literacy/sessions/{session_id}/notes` | `add_session_notes` | Add session notes |
| **GET** | `/api/v1/literacy/sessions` | `list_sessions` | List sessions |
| **POST** | `/api/v1/literacy/learner-matching` | `find_tutors_for_learner` | Find tutors for learner |

### literacy_outcomes

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/literacy/outcomes/{learner_id}/record` | `record_outcome` | Record outcome |
| **GET** | `/api/v1/literacy/outcomes` | `list_outcomes` | List outcomes |
| **GET** | `/api/v1/literacy/outcomes/ged-completions` | `get_ged_completions` | Get ged completions |
| **GET** | `/api/v1/literacy/reports/impact` | `get_impact_metrics` | Get impact metrics |
| **POST** | `/api/v1/literacy/cohorts` | `create_cohort` | Create a new learner cohort for grouped analysis. |
| **GET** | `/api/v1/literacy/cohorts/{cohort_id}` | `get_cohort_analysis` | Get detailed analysis for a specific cohort. |
| **POST** | `/api/v1/literacy/cohorts/{cohort_id}/add-learner` | `add_learner_to_cohort` | Add learner to cohort |
| **GET** | `/api/v1/literacy/reports/outcomes` | `get_outcome_statistics` | Get outcome statistics |

### literacy_tutors

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/literacy/tutors/register` | `register_tutor` | Register tutor |
| **GET** | `/api/v1/literacy/tutors/{tutor_id}` | `get_tutor` | Get tutor profile details. |
| **PUT** | `/api/v1/literacy/tutors/{tutor_id}` | `update_tutor` | Update tutor |
| **POST** | `/api/v1/literacy/tutors/{tutor_id}/qualifications` | `add_qualification` | Add qualification |
| **GET** | `/api/v1/literacy/tutors/{tutor_id}/availability` | `get_availability` | Get tutor's availability schedule. |
| **PUT** | `/api/v1/literacy/tutors/{tutor_id}/availability` | `set_availability` | Set availability |
| **POST** | `/api/v1/literacy/tutors/{tutor_id}/training` | `record_training` | Record training |
| **GET** | `/api/v1/literacy/tutors/{tutor_id}/training-history` | `get_training_history` | Get tutor's training and professional development history. |
| **GET** | `/api/v1/literacy/tutors/search` | `search_tutors` | Search tutors |

### meta_tags

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/meta-tags` | `get_meta_tags` | Get meta tags |
| **GET** | `/api/v1/meta-tags/preview` | `get_meta_tags_preview` | Get meta tags preview |

### overdrive_webhooks

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/webhooks/overdrive/notify` | `handle_webhook` | Handle webhook |
| **POST** | `/api/v1/webhooks/overdrive/notify` | `handle_webhook` | Handle webhook |
| **GET** | `/api/v1/webhooks/overdrive/health` | `webhook_health` | Health check endpoint for webhook configuration and heartbeat. |

### partner_collaboration

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/partner-collaboration/events` | `create_shared_event` | Create shared event |
| **GET** | `/api/v1/partner-collaboration/events/partner/{partner_id}` | `get_partner_events` | Get partner events |
| **PUT** | `/api/v1/partner-collaboration/events/{event_id}` | `update_shared_event` | Update shared event |
| **POST** | `/api/v1/partner-collaboration/resource-requests` | `create_resource_request` | Create resource request |
| **GET** | `/api/v1/partner-collaboration/resource-requests/partner/{partner_id}` | `get_partner_resource_requests` | Get partner resource requests |
| **PUT** | `/api/v1/partner-collaboration/resource-requests/{request_id}` | `update_resource_request` | Update resource request |
| **POST** | `/api/v1/partner-collaboration/resource-requests/{request_id}/approve` | `approve_resource_request` | Approve resource request |
| **POST** | `/api/v1/partner-collaboration/programs` | `create_program` | Create program |
| **GET** | `/api/v1/partner-collaboration/programs/partner/{partner_id}` | `get_partner_programs` | Get partner programs |
| **POST** | `/api/v1/partner-collaboration/programs/{program_id}/sessions` | `add_program_session` | Add program session |
| **POST** | `/api/v1/partner-collaboration/contacts` | `add_partner_contact` | Add partner contact |
| **GET** | `/api/v1/partner-collaboration/contacts/partner/{partner_id}` | `get_partner_contacts` | Get partner contacts |
| **PUT** | `/api/v1/partner-collaboration/contacts/{contact_id}` | `update_partner_contact` | Update partner contact |
| **POST** | `/api/v1/partner-collaboration/meetings` | `create_meeting` | Create meeting |
| **GET** | `/api/v1/partner-collaboration/meetings/partner/{partner_id}` | `get_partner_meetings` | Get partner meetings |
| **POST** | `/api/v1/partner-collaboration/agreements` | `create_agreement` | Create agreement |
| **GET** | `/api/v1/partner-collaboration/agreements/partner/{partner_id}` | `get_partner_agreements` | Get partner agreements |
| **POST** | `/api/v1/partner-collaboration/agreements/{agreement_id}/sign` | `sign_agreement` | Sign agreement |
| **POST** | `/api/v1/partner-collaboration/grants` | `create_grant_opportunity` | Create grant opportunity |
| **GET** | `/api/v1/partner-collaboration/grants` | `list_grant_opportunities` | List active grant opportunities. |
| **POST** | `/api/v1/partner-collaboration/impact-reports` | `create_impact_report` | Create impact report |
| **GET** | `/api/v1/partner-collaboration/impact-reports/partner/{partner_id}` | `get_partner_impact_reports` | Get partner impact reports |
| **POST** | `/api/v1/partner-collaboration/recognition` | `create_recognition` | Create recognition |
| **GET** | `/api/v1/partner-collaboration/recognition/partner/{partner_id}` | `get_partner_recognition` | Get partner recognition |
| **POST** | `/api/v1/partner-collaboration/thank-you` | `send_thank_you` | Send thank you |
| **GET** | `/api/v1/partner-collaboration/thank-you/partner/{partner_id}` | `get_thank_you_messages` | Get thank you messages |

### patron_boundaries

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/boundaries/my-boundaries` | `get_my_boundaries` | Get active boundaries for the current patron |
| **POST** | `/api/v1/staff/patron-boundaries` | `create_patron_boundary` | Create patron boundary |
| **GET** | `/api/v1/staff/patron-boundaries` | `list_patron_boundaries` | List patron boundaries |
| **POST** | `/api/v1/staff/out-of-scope-requests` | `log_out_of_scope_request` | Log out of scope request |
| **POST** | `/api/v1/staff/unreasonable-demands` | `log_unreasonable_demand` | Log unreasonable demand |
| **POST** | `/api/v1/staff/patron-boundaries/{boundary_id}/escalate` | `escalate_boundary` | Escalate boundary |
| **GET** | `/api/v1/staff/patron-boundaries/analytics` | `get_boundary_analytics` | Get boundary analytics |

### patron_ws

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/ws/patron/health` | `websocket_health` | Websocket health |

### print

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/print/submit` | `submit_print_job` | Submit print job |
| **GET** | `/api/v1/print/jobs/{job_id}` | `get_print_job` | Get print job |
| **GET** | `/api/v1/print/my-jobs` | `get_my_print_jobs` | Get my print jobs |
| **GET** | `/api/v1/print/queue` | `get_print_queue` | Get print queue |
| **POST** | `/api/v1/print/release` | `release_print_job` | Release print job |
| **GET** | `/api/v1/print/release-station/{station_id}` | `get_release_station` | Get release station information (public endpoint) |
| **POST** | `/api/v1/print/release-station/{station_id}/heartbeat` | `release_station_heartbeat` | Record heartbeat from a release station |
| **POST** | `/api/v1/print/pay` | `process_print_payment` | Process print payment |
| **GET** | `/api/v1/print/quota` | `get_print_quota` | Get current user's print quota |
| **POST** | `/api/v1/print/quota/reset` | `reset_monthly_quotas` | Reset all monthly print quotas (admin only) |
| **POST** | `/api/v1/print/refund` | `request_print_refund` | Request print refund |
| **GET** | `/api/v1/print/printers` | `list_printers` | List all available printers |
| **POST** | `/api/v1/print/printers` | `register_printer` | Register printer |
| **GET** | `/api/v1/print/printers/{printer_id}/stats` | `get_printer_statistics` | Get printer statistics |
| **GET** | `/api/v1/print/alerts` | `get_printer_alerts` | Get all unresolved printer alerts (staff only) |
| **POST** | `/api/v1/print/alerts/{alert_id}/resolve` | `resolve_printer_alert` | Resolve printer alert |
| **POST** | `/api/v1/print/jobs` | `create_print_job` | Create print job |
| **GET** | `/api/v1/print/jobs` | `list_print_jobs` | List print jobs |
| **DELETE** | `/api/v1/print/jobs/{job_id}` | `cancel_print_job` | Cancel print job |
| **PATCH** | `/api/v1/print/jobs/{job_id}` | `update_print_job` | Update print job |
| **GET** | `/api/v1/print/jobs/{job_id}/preview` | `get_print_job_preview` | Get print job preview |
| **POST** | `/api/v1/print/release/{job_id}` | `release_job_to_printer` | Release job to printer |
| **POST** | `/api/v1/print/cost-estimate` | `estimate_print_cost` | Estimate print cost |

### professional_judgment

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/professional-judgment/overrides` | `create_policy_override` | Create policy override |
| **GET** | `/api/v1/professional-judgment/overrides` | `list_policy_overrides` | List policy overrides |
| **GET** | `/api/v1/professional-judgment/overrides/{override_id}` | `get_policy_override` | Get policy override |
| **PATCH** | `/api/v1/professional-judgment/overrides/{override_id}` | `update_policy_override` | Update policy override |
| **POST** | `/api/v1/professional-judgment/committees` | `create_committee` | Create committee |
| **GET** | `/api/v1/professional-judgment/committees` | `list_committees` | List committees |
| **GET** | `/api/v1/professional-judgment/committees/{committee_id}` | `get_committee` | Get committee |
| **PATCH** | `/api/v1/professional-judgment/committees/{committee_id}` | `update_committee` | Update committee |
| **POST** | `/api/v1/professional-judgment/committees/{committee_id}/join` | `join_committee` | Join committee |
| **POST** | `/api/v1/professional-judgment/committees/{committee_id}/leave` | `leave_committee` | Leave committee |
| **GET** | `/api/v1/professional-judgment/committees/{committee_id}/members` | `list_committee_members` | List committee members |
| **POST** | `/api/v1/professional-judgment/projects` | `propose_project` | Propose project |
| **GET** | `/api/v1/professional-judgment/projects` | `list_projects` | List projects |
| **GET** | `/api/v1/professional-judgment/projects/{project_id}` | `get_project` | Get project |
| **PATCH** | `/api/v1/professional-judgment/projects/{project_id}` | `update_project` | Update project |
| **POST** | `/api/v1/professional-judgment/projects/{project_id}/approve` | `approve_project` | Approve project |
| **POST** | `/api/v1/professional-judgment/feedback` | `submit_policy_feedback` | Submit policy feedback |
| **GET** | `/api/v1/professional-judgment/feedback` | `list_policy_feedback` | List policy feedback |
| **GET** | `/api/v1/professional-judgment/feedback/{feedback_id}` | `get_policy_feedback` | Get policy feedback |
| **POST** | `/api/v1/professional-judgment/feedback/{feedback_id}/review` | `review_policy_feedback` | Review policy feedback |
| **POST** | `/api/v1/professional-judgment/expertise` | `register_expertise` | Register expertise |
| **GET** | `/api/v1/professional-judgment/expertise` | `search_expertise` | Search expertise |
| **GET** | `/api/v1/professional-judgment/expertise/me` | `get_my_expertise` | Get current user's registered expertise areas. |
| **PATCH** | `/api/v1/professional-judgment/expertise/{expertise_id}` | `update_expertise` | Update expertise |
| **POST** | `/api/v1/professional-judgment/recognitions` | `recognize_expertise` | Recognize expertise |
| **GET** | `/api/v1/professional-judgment/recognitions/{staff_id}` | `get_staff_recognitions` | Get staff recognitions |
| **POST** | `/api/v1/professional-judgment/development/plans` | `create_development_plan` | Create development plan |
| **GET** | `/api/v1/professional-judgment/development/plans/me` | `get_my_development_plans` | Get current user's professional development plans. |
| **GET** | `/api/v1/professional-judgment/development/plans/{plan_id}` | `get_development_plan` | Get development plan |
| **PATCH** | `/api/v1/professional-judgment/development/plans/{plan_id}` | `update_development_plan` | Update development plan |
| **POST** | `/api/v1/professional-judgment/development/activities` | `record_development_activity` | Record development activity |
| **PATCH** | `/api/v1/professional-judgment/development/activities/{activity_id}` | `update_development_activity` | Update development activity |
| **GET** | `/api/v1/professional-judgment/development/activities` | `list_my_activities` | List my activities |

### public_records

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/public-records` | `create_request` | Create request |
| **GET** | `/api/v1/public-records` | `list_requests` | List requests |
| **GET** | `/api/v1/public-records/overdue` | `get_overdue_requests` | Get overdue requests |
| **GET** | `/api/v1/public-records/statistics/{year}` | `get_statistics` | Get statistics |
| **GET** | `/api/v1/public-records/disclosure-log/{year}` | `get_disclosure_log` | Get disclosure log |
| **GET** | `/api/v1/public-records/{request_id}` | `get_request` | Get request |
| **GET** | `/api/v1/public-records/{request_id}/acknowledge` | `acknowledge_request` | Acknowledge request |
| **POST** | `/api/v1/public-records/{request_id}/acknowledge` | `acknowledge_request` | Acknowledge request |
| **GET** | `/api/v1/public-records/{request_id}/status` | `update_status` | Update status |
| **POST** | `/api/v1/public-records/{request_id}/status` | `update_status` | Update status |
| **GET** | `/api/v1/public-records/{request_id}/assign` | `assign_request` | Assign request |
| **POST** | `/api/v1/public-records/{request_id}/assign` | `assign_request` | Assign request |
| **GET** | `/api/v1/public-records/{request_id}/extend` | `grant_extension` | Grant extension |
| **POST** | `/api/v1/public-records/{request_id}/extend` | `grant_extension` | Grant extension |
| **GET** | `/api/v1/public-records/{request_id}/estimate-fees` | `estimate_fees` | Estimate fees |
| **POST** | `/api/v1/public-records/{request_id}/estimate-fees` | `estimate_fees` | Estimate fees |
| **GET** | `/api/v1/public-records/{request_id}/waive-fees` | `waive_fees` | Waive fees |
| **POST** | `/api/v1/public-records/{request_id}/waive-fees` | `waive_fees` | Waive fees |
| **GET** | `/api/v1/public-records/{request_id}/record-payment` | `record_fee_payment` | Record fee payment |
| **POST** | `/api/v1/public-records/{request_id}/record-payment` | `record_fee_payment` | Record fee payment |
| **POST** | `/api/v1/public-records/{request_id}/redactions` | `add_redaction` | Add redaction |
| **GET** | `/api/v1/public-records/{request_id}/redactions` | `get_redactions` | Get redactions |
| **GET** | `/api/v1/public-records/{request_id}/respond` | `record_response` | Record response |
| **POST** | `/api/v1/public-records/{request_id}/respond` | `record_response` | Record response |
| **GET** | `/api/v1/public-records/{request_id}/deny` | `deny_request` | Deny request |
| **POST** | `/api/v1/public-records/{request_id}/deny` | `deny_request` | Deny request |
| **GET** | `/api/v1/public-records/{request_id}/appeal` | `record_appeal` | Record appeal |
| **POST** | `/api/v1/public-records/{request_id}/appeal` | `record_appeal` | Record appeal |
| **GET** | `/api/v1/public-records/{request_id}/appeal-decision` | `record_appeal_decision` | Record appeal decision |
| **POST** | `/api/v1/public-records/{request_id}/appeal-decision` | `record_appeal_decision` | Record appeal decision |
| **GET** | `/api/v1/public-records/{request_id}/audit-log` | `get_audit_log` | Get audit log |
| **GET** | `/api/v1/public-records/{request_id}/notes` | `add_note` | Add note |
| **POST** | `/api/v1/public-records/{request_id}/notes` | `add_note` | Add note |

### publishers

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/publishers` | `list_publishers` | List publishers |
| **GET** | `/api/v1/publishers/{publisher_id}` | `get_publisher` | Get publisher |
| **POST** | `/api/v1/publishers` | `create_publisher` | Create publisher |
| **PATCH** | `/api/v1/publishers/{publisher_id}` | `update_publisher` | Update publisher |
| **GET** | `/api/v1/publishers/magazines` | `list_magazines` | List magazines |
| **POST** | `/api/v1/publishers/magazines` | `create_magazine` | Create magazine |
| **POST** | `/api/v1/publishers/serializations` | `create_serialization` | Create serialization |
| **GET** | `/api/v1/publishers/works/{work_id}/serializations` | `get_work_serializations` | Get work serializations |
| **GET** | `/api/v1/publishers/series` | `list_publisher_series` | List publisher series |
| **POST** | `/api/v1/publishers/series` | `create_publisher_series` | Create publisher series |
| **POST** | `/api/v1/publishers/metadata` | `create_manga_metadata` | Create manga metadata |
| **GET** | `/api/v1/publishers/metadata/{work_id}` | `get_manga_metadata` | Get manga metadata |
| **GET** | `/api/v1/publishers/collection-development/{publisher_id}` | `get_collection_development_info` | Get collection development info |
| **GET** | `/api/v1/publishers/new-releases/{publisher_id}` | `get_publisher_new_releases` | Get publisher new releases |

### staff.catalog

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/staff/catalog/items` | `staff_list_catalog_items` | Staff list catalog items |
| **GET** | `/api/v1/staff/catalog` | `staff_search_catalog` | Staff search catalog |
| **POST** | `/api/v1/staff/catalog` | `staff_create_catalog_item` | Staff create catalog item |
| **GET** | `/api/v1/staff/catalog/{item_id}` | `staff_get_catalog_item` | Staff get catalog item |
| **PUT** | `/api/v1/staff/catalog/{item_id}` | `staff_update_catalog_item` | Staff update catalog item |
| **DELETE** | `/api/v1/staff/catalog/{item_id}` | `staff_delete_catalog_item` | Staff delete catalog item |
| **POST** | `/api/v1/staff/catalog/{item_id}/enhance-from-google-books` | `enhance_catalog_item_from_google_books` | Enhance catalog item from google books |
| **GET** | `/api/v1/staff/catalog/{item_id}/google-books-preview` | `preview_google_books_enhancement` | Preview google books enhancement |
| **POST** | `/api/v1/staff/catalog/bulk-enhance-from-google-books` | `bulk_enhance_catalog_from_google_books` | Bulk enhance catalog from google books |
| **POST** | `/api/v1/staff/catalog/{item_id}/ai-generate-description` | `ai_generate_description` | Ai generate description |
| **POST** | `/api/v1/staff/catalog/{item_id}/ai-generate-subjects` | `ai_generate_subjects` | Ai generate subjects |
| **POST** | `/api/v1/staff/catalog/{item_id}/ai-apply-enrichment` | `ai_apply_enrichment` | Ai apply enrichment |
| **POST** | `/api/v1/staff/catalog/bulk-ai-enrich` | `bulk_ai_enrich` | Bulk ai enrich |

### staff.directory

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/staff/directory` | `list_staff_directory` | List staff directory |
| **GET** | `/api/v1/staff/directory/{staff_id}` | `get_staff_member` | Get staff member |

### staff.error_recovery

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/staff/error-recovery/confirm-action` | `confirm_destructive_action` | Confirm destructive action |
| **POST** | `/api/v1/staff/error-recovery/checkout/undo` | `undo_accidental_checkout` | Undo accidental checkout |
| **POST** | `/api/v1/staff/error-recovery/checkout/reverse-return` | `reverse_mistaken_return` | Reverse mistaken return |
| **POST** | `/api/v1/staff/error-recovery/item/revert-status` | `revert_item_status_change_endpoint` | Revert item status change endpoint |
| **POST** | `/api/v1/staff/error-recovery/fine/undo-waiver` | `undo_fine_waiver_endpoint` | Undo fine waiver endpoint |
| **POST** | `/api/v1/staff/error-recovery/patron/restore` | `restore_patron_endpoint` | Restore patron endpoint |
| **POST** | `/api/v1/staff/error-recovery/patron/unblock` | `unblock_patron_endpoint` | Unblock patron endpoint |
| **POST** | `/api/v1/staff/error-recovery/patron/unsuspend` | `unsuspend_patron_endpoint` | Unsuspend patron endpoint |
| **GET** | `/api/v1/staff/error-recovery/patrons/recoverable` | `list_recoverable_patrons_endpoint` | List recoverable patrons endpoint |

### staff.knowledge

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/staff-knowledge/articles` | `create_knowledge_article` | Create knowledge article |
| **GET** | `/api/v1/staff-knowledge/articles` | `get_knowledge_articles` | Get knowledge articles |
| **GET** | `/api/v1/staff-knowledge/articles/search` | `search_articles` | Search articles |
| **GET** | `/api/v1/staff-knowledge/articles/{article_id}` | `get_article` | Get a specific article with version history |
| **PUT** | `/api/v1/staff-knowledge/articles/{article_id}` | `update_article` | Update article |
| **DELETE** | `/api/v1/staff-knowledge/articles/{article_id}` | `delete_article` | Delete article |
| **POST** | `/api/v1/staff-knowledge/articles/{article_id}/helpful` | `mark_helpful` | Mark helpful |
| **POST** | `/api/v1/staff-knowledge/decision-trees` | `create_decision_tree` | Create decision tree |
| **GET** | `/api/v1/staff-knowledge/decision-trees` | `get_decision_trees` | Get decision trees |
| **GET** | `/api/v1/staff-knowledge/decision-trees/{tree_id}` | `get_decision_tree` | Get a specific decision tree |
| **PUT** | `/api/v1/staff-knowledge/decision-trees/{tree_id}` | `update_decision_tree` | Update decision tree |
| **POST** | `/api/v1/staff-knowledge/video-tutorials` | `create_video_tutorial` | Create video tutorial |
| **GET** | `/api/v1/staff-knowledge/video-tutorials` | `get_video_tutorials` | Get video tutorials |
| **GET** | `/api/v1/staff-knowledge/video-tutorials/{video_id}` | `get_video_tutorial` | Get a specific video tutorial |
| **PUT** | `/api/v1/staff-knowledge/video-tutorials/{video_id}` | `update_video_tutorial` | Update video tutorial |
| **POST** | `/api/v1/staff-knowledge/onboarding-checklists` | `create_onboarding_checklist` | Create onboarding checklist |
| **GET** | `/api/v1/staff-knowledge/onboarding-checklists/user/{user_id}` | `get_user_onboarding_checklists` | Get user onboarding checklists |
| **PUT** | `/api/v1/staff-knowledge/onboarding-checklists/{checklist_id}` | `update_onboarding_checklist` | Update onboarding checklist |
| **POST** | `/api/v1/staff-knowledge/qa` | `create_qa_question` | Create qa question |
| **GET** | `/api/v1/staff-knowledge/qa` | `get_qa_questions` | Get qa questions |
| **POST** | `/api/v1/staff-knowledge/qa/{qa_id}/answer` | `answer_qa_question` | Answer qa question |
| **POST** | `/api/v1/staff-knowledge/qa/{qa_id}/upvote` | `upvote_qa_answer` | Upvote qa answer |
| **POST** | `/api/v1/staff-knowledge/bookmarks` | `bookmark_article` | Bookmark article |
| **GET** | `/api/v1/staff-knowledge/bookmarks` | `get_user_bookmarks` | Get user bookmarks |
| **DELETE** | `/api/v1/staff-knowledge/bookmarks/{article_id}` | `remove_bookmark` | Remove bookmark |
| **POST** | `/api/v1/staff-knowledge/flags` | `flag_content` | Flag content |
| **GET** | `/api/v1/staff-knowledge/flags` | `get_content_flags` | Get content flags |
| **PUT** | `/api/v1/staff-knowledge/flags/{flag_id}` | `resolve_content_flag` | Resolve content flag |

### staff.outreach

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/staff/outreach/partners/bulk-status-update` | `bulk_update_partner_status` | Bulk update partner status |
| **POST** | `/api/v1/staff/outreach/partners/bulk-status-update` | `bulk_update_partner_status` | Bulk update partner status |
| **GET** | `/api/v1/staff/outreach/visits/bulk-cancel` | `bulk_cancel_visits` | Bulk cancel visits |
| **POST** | `/api/v1/staff/outreach/visits/bulk-cancel` | `bulk_cancel_visits` | Bulk cancel visits |
| **POST** | `/api/v1/staff/outreach/bulk-checkouts/bulk-extend` | `bulk_extend_due_dates` | Bulk extend due dates |
| **POST** | `/api/v1/staff/outreach/deposits/bulk-forfeit` | `bulk_forfeit_deposits` | Bulk forfeit deposits |
| **GET** | `/api/v1/staff/outreach/export/partners` | `export_partners_csv` | Export partners csv |
| **GET** | `/api/v1/staff/outreach/export/visits` | `export_visits_csv` | Export visits csv |
| **GET** | `/api/v1/staff/outreach/export/bulk-checkouts` | `export_bulk_checkouts_csv` | Export bulk checkouts csv |
| **GET** | `/api/v1/staff/outreach/export/deposits` | `export_deposits_csv` | Export deposits csv |
| **GET** | `/api/v1/staff/outreach/export/institutional-cards` | `export_institutional_cards_csv` | Export institutional cards csv |
| **GET** | `/api/v1/staff/outreach/statistics/regenerate` | `regenerate_statistics` | Regenerate statistics |
| **POST** | `/api/v1/staff/outreach/statistics/regenerate` | `regenerate_statistics` | Regenerate statistics |
| **GET** | `/api/v1/staff/outreach/reports/partner-activity` | `get_partner_activity_report` | Get partner activity report |
| **GET** | `/api/v1/staff/outreach/reports/overdue-summary` | `get_overdue_summary` | Get summary of all overdue bulk checkouts. |
| **GET** | `/api/v1/staff/outreach/reports/deposit-summary` | `get_deposit_summary` | Get summary of all held deposits. |
| **GET** | `/api/v1/staff/outreach/audit/visit-completion-rate` | `get_visit_completion_audit` | Get visit completion audit |
| **GET** | `/api/v1/staff/outreach/audit/partner-engagement` | `get_partner_engagement_audit` | Get partner engagement audit |
| **GET** | `/api/v1/staff/outreach/notification-templates` | `list_notification_templates` | List notification templates |
| **POST** | `/api/v1/staff/outreach/notification-templates` | `create_notification_template` | Create notification template |
| **GET** | `/api/v1/staff/outreach/notification-templates/preview` | `preview_notification` | Preview notification |
| **POST** | `/api/v1/staff/outreach/notification-templates/preview` | `preview_notification` | Preview notification |
| **GET** | `/api/v1/staff/outreach/notification-logs` | `list_notification_logs` | List notification logs |
| **GET** | `/api/v1/staff/outreach/notification-logs/stats` | `get_notification_stats` | Get notification stats |
| **GET** | `/api/v1/staff/outreach/bulk-checkouts/bulk-extend` | `get_bulk_checkouts_bulk_extend_status` | Get status of /bulk-checkouts/bulk-extend operation. |
| **GET** | `/api/v1/staff/outreach/deposits/bulk-forfeit` | `get_deposits_bulk_forfeit_status` | Get status of /deposits/bulk-forfeit operation. |

### staff.patron_operations

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/staff/patrons/statistics` | `get_patron_statistics` | Get patron statistics |
| **GET** | `/api/v1/staff/patrons` | `list_patrons` | List patrons |
| **GET** | `/api/v1/staff/patrons/{patron_id}` | `get_patron_detail` | Get patron detail |
| **GET** | `/api/v1/staff/patrons/{patron_id}/context-card` | `get_patron_context_card` | Get patron context card |
| **GET** | `/api/v1/staff/patrons/status-filters` | `get_patron_status_filters` | Get all available patron status filter options for search forms. |
| **GET** | `/api/v1/staff/patrons/config/approval-statuses` | `get_approval_statuses` | Get available approval status options for patron requests. |
| **PUT** | `/api/v1/staff/patrons/{patron_id}` | `update_patron` | Update patron |
| **POST** | `/api/v1/staff/patrons/{patron_id}/report-stolen-card` | `report_stolen_card` | Report stolen card |
| **GET** | `/api/v1/staff/patrons/{patron_id}/fraud-alerts` | `get_patron_fraud_alerts` | Get patron fraud alerts |

### staff.reports

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/staff/reports/circulation` | `get_circulation_report` | Get circulation report |
| **GET** | `/api/v1/staff/reports/popular` | `get_popular_items` | Get popular items |

### staff.rooms

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/staff/rooms` | `list_all_rooms` | List all rooms |
| **POST** | `/api/v1/staff/rooms` | `create_room` | Create room |
| **GET** | `/api/v1/staff/rooms/{room_id:int}` | `get_room_details` | Get room details |
| **PUT** | `/api/v1/staff/rooms/{room_id:int}` | `update_room` | Update room |
| **DELETE** | `/api/v1/staff/rooms/{room_id:int}` | `deactivate_room` | Deactivate room |
| **GET** | `/api/v1/staff/rooms/{room_id:int}/activate` | `activate_room` | Activate room |
| **POST** | `/api/v1/staff/rooms/{room_id:int}/activate` | `activate_room` | Activate room |
| **GET** | `/api/v1/staff/rooms/reservations/pending` | `list_pending_reservations` | List pending reservations |
| **GET** | `/api/v1/staff/rooms/reservations/all` | `list_all_reservations` | List all reservations |
| **GET** | `/api/v1/staff/rooms/reservations/{reservation_id:int}` | `get_reservation_details` | Get reservation details |
| **GET** | `/api/v1/staff/rooms/reservations/{reservation_id:int}/approve` | `approve_reservation` | Approve reservation |
| **POST** | `/api/v1/staff/rooms/reservations/{reservation_id:int}/approve` | `approve_reservation` | Approve reservation |
| **GET** | `/api/v1/staff/rooms/reservations/{reservation_id:int}/cancel` | `staff_cancel_reservation` | Staff cancel reservation |
| **POST** | `/api/v1/staff/rooms/reservations/{reservation_id:int}/cancel` | `staff_cancel_reservation` | Staff cancel reservation |
| **GET** | `/api/v1/staff/rooms/reservations/override` | `create_override_booking` | Create override booking |
| **POST** | `/api/v1/staff/rooms/reservations/override` | `create_override_booking` | Create override booking |
| **GET** | `/api/v1/staff/rooms/reservations/{reservation_id:int}/check-in` | `staff_check_in_patron` | Staff check in patron |
| **POST** | `/api/v1/staff/rooms/reservations/{reservation_id:int}/check-in` | `staff_check_in_patron` | Staff check in patron |
| **GET** | `/api/v1/staff/rooms/equipment` | `list_all_equipment` | List all equipment |
| **POST** | `/api/v1/staff/rooms/equipment` | `create_equipment` | Create equipment |
| **PUT** | `/api/v1/staff/rooms/equipment/{equipment_id:int}` | `update_equipment` | Update equipment |
| **GET** | `/api/v1/staff/rooms/reports/utilization` | `get_utilization_report` | Get utilization report |
| **GET** | `/api/v1/staff/rooms/reports/popular-times` | `get_popular_times_report` | Get popular times report |
| **GET** | `/api/v1/staff/rooms/reports/no-shows` | `get_no_show_report` | Get no show report |
| **GET** | `/api/v1/staff/rooms/equipment/{equipment_id:int}` | `get_equipment__equipment_id_` | Get equipment  equipment id  |

### staff.safety

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/staff/panic-alert` | `activate_panic_alert` | Activate panic alert |
| **GET** | `/api/v1/staff/panic-alerts` | `get_panic_alerts` | Get panic alerts |
| **POST** | `/api/v1/staff/incident-report` | `file_incident_report` | File incident report |
| **GET** | `/api/v1/staff/incident-reports` | `get_incident_reports` | Get incident reports |
| **GET** | `/api/v1/staff/incident-reports/{report_id}` | `get_incident_report` | Get incident report |
| **GET** | `/api/v1/staff/support-resources` | `get_support_resources` | Get support resources |
| **GET** | `/api/v1/staff/policies/no-retaliation` | `get_retaliation_policies` | Get retaliation policies |
| **GET** | `/api/v1/staff/incident-patterns` | `get_incident_patterns` | Get incident patterns |
| **GET** | `/api/v1/staff/safety-system/status` | `safety_system_status` | Safety system status |

### staff_lost_damaged.claims_returned

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/claims-returned/file` | `file_claims_returned_claim` | File claims returned claim |
| **POST** | `/api/v1/claims-returned/{dispute_id}/start-review` | `start_review` | Start review |
| **POST** | `/api/v1/claims-returned/{dispute_id}/start-search` | `start_search` | Start search |
| **POST** | `/api/v1/claims-returned/{dispute_id}/resolve` | `resolve_claim` | Resolve claim |
| **GET** | `/api/v1/claims-returned` | `list_claims` | List claims |
| **GET** | `/api/v1/claims-returned/patron/{patron_id}/history` | `get_patron_claims_history` | Get patron claims history |
| **GET** | `/api/v1/claims-returned/overdue` | `get_overdue_disputes` | Get disputes that have exceeded the review period. |
| **GET** | `/api/v1/claims-returned/file` | `get_claims_returned_file_info` | Get claims returned file info |
| **GET** | `/api/v1/claims-returned/resolve` | `get_claims_returned_resolve_info` | Get claims returned resolve info |
| **GET** | `/api/v1/claims-returned/start-review` | `get_claims_returned_start_review_info` | Get claims returned start review info |
| **GET** | `/api/v1/claims-returned/start-search` | `get_claims_returned_start_search_info` | Get claims returned start search info |

### staff_lost_damaged.damaged_items

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/damaged/report` | `report_damage` | Report damage |
| **POST** | `/api/v1/damaged/assess` | `complete_assessment` | Complete assessment |
| **POST** | `/api/v1/damaged/{damage_record_id}/send-to-mending` | `send_to_mending` | Send to mending |
| **POST** | `/api/v1/damaged/{mending_entry_id}/repair-complete` | `complete_repair` | Complete repair |
| **POST** | `/api/v1/damaged/{damage_record_id}/withdraw` | `withdraw_damaged_item` | Withdraw damaged item |
| **GET** | `/api/v1/damaged-items` | `list_damaged_items` | List damaged items |
| **GET** | `/api/v1/mending-queue` | `list_mending_queue` | List mending queue |
| **POST** | `/api/v1/bulk/mending-assign` | `bulk_assign_mending` | Bulk assign mending |
| **POST** | `/api/v1/bulk/mending-priority` | `bulk_update_mending_priority` | Bulk update mending priority |
| **GET** | `/api/v1/bulk/mending-assign` | `get_bulk_mending_assign_info` | Get bulk mending assign info |
| **GET** | `/api/v1/bulk/mending-priority` | `get_bulk_mending_priority_info` | Get bulk mending priority info |
| **GET** | `/api/v1/damaged-items/assess` | `get_damaged_items_assess_info` | Get damaged items assess info |
| **GET** | `/api/v1/damaged-items/mending` | `get_damaged_items_mending_info` | Get damaged items mending info |
| **GET** | `/api/v1/damaged-items/repair-complete` | `get_damaged_items_repair_complete_info` | Get damaged items repair complete info |
| **GET** | `/api/v1/damaged-items/report` | `get_damaged_items_report_info` | Get damaged items report info |
| **GET** | `/api/v1/damaged-items/withdraw` | `get_damaged_items_withdraw_info` | Get damaged items withdraw info |

### staff_lost_damaged.item_issues_unified

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/item-issues` | `list_unified_item_issues` | List unified item issues |
| **PATCH** | `/api/v1/item-issues/{issue_id}/status` | `update_item_issue_status` | Update item issue status |
| **POST** | `/api/v1/item-issues/bulk-update-status` | `bulk_update_issue_statuses` | Bulk update issue statuses |
| **POST** | `/api/v1/item-issues/{issue_id}/contact-patron` | `contact_patron_about_issue` | Contact patron about issue |
| **GET** | `/api/v1/item-issues/stats/summary` | `get_item_issues_summary` | Get item issues summary |

### staff_lost_damaged.lost_items

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/lost/{checkout_id}/mark-lost` | `mark_item_lost` | Mark item lost |
| **POST** | `/api/v1/lost/{lost_record_id}/mark-found` | `process_found_item` | Process found item |
| **POST** | `/api/v1/lost/{record_id}/write-off` | `write_off_lost_item` | Write off lost item |
| **GET** | `/api/v1/lost-items` | `list_lost_items` | List lost items |
| **POST** | `/api/v1/lost/auto-convert` | `auto_convert_overdue_to_lost` | Auto convert overdue to lost |
| **POST** | `/api/v1/bulk/write-off` | `bulk_write_off_lost_items` | Bulk write off lost items |
| **POST** | `/api/v1/bulk/mark-lost` | `bulk_mark_items_lost` | Bulk mark items lost |
| **GET** | `/api/v1/bulk/mark-lost` | `get_bulk_mark_lost_info` | Get bulk mark lost info |
| **GET** | `/api/v1/bulk/write-off` | `get_bulk_write_off_info` | Get bulk write off info |
| **GET** | `/api/v1/lost-items/auto-convert` | `get_lost_items_auto_convert_info` | Get lost items auto convert info |
| **GET** | `/api/v1/lost-items/found` | `get_lost_items_found_info` | Get lost items found info |
| **GET** | `/api/v1/lost-items/mark` | `get_lost_items_mark_info` | Get lost items mark info |
| **GET** | `/api/v1/lost-items/{record_id}/write-off` | `get_lost_items_write_off_info` | Get lost items write off info |
| **GET** | `/api/v1/config/loss-classifications` | `get_loss_classifications` | Get all available lost item classifications for form population. |

### staff_lost_damaged.reports

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/reports/financial-summary` | `get_financial_summary` | Get financial summary |
| **GET** | `/api/v1/reports/charges-by-type` | `get_charges_by_type` | Get charges by type |
| **GET** | `/api/v1/reports/inventory-summary` | `get_inventory_summary` | Get inventory summary |
| **GET** | `/api/v1/reports/lost-by-category` | `get_lost_by_category` | Get lost by category |
| **GET** | `/api/v1/reports/lost-by-location` | `get_lost_by_location` | Get lost by location |
| **GET** | `/api/v1/reports/monthly-trend` | `get_monthly_trend` | Get monthly trend |
| **GET** | `/api/v1/reports/patron-risk` | `get_patron_risk_report` | Get patron risk report |

### staff_panic_alerts

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/staff/panic-alerts` | `trigger_panic_alert` | Trigger panic alert |
| **GET** | `/api/v1/staff/panic-alerts` | `list_panic_alerts` | List panic alerts |
| **GET** | `/api/v1/staff/panic-alerts/active` | `list_active_alerts` | List active alerts |
| **GET** | `/api/v1/staff/panic-alerts/{alert_id}` | `get_panic_alert` | Get panic alert |
| **PATCH** | `/api/v1/staff/panic-alerts/{alert_id}` | `update_panic_alert` | Update panic alert |
| **POST** | `/api/v1/staff/panic-alerts/{alert_id}/acknowledge` | `acknowledge_alert` | Acknowledge alert |
| **POST** | `/api/v1/staff/panic-alerts/{alert_id}/resolve` | `resolve_alert` | Resolve alert |
| **POST** | `/api/v1/staff/panic-alerts/{alert_id}/responders` | `assign_responder` | Assign responder |
| **GET** | `/api/v1/staff/panic-alerts/{alert_id}/responders` | `get_alert_responders` | Get alert responders |
| **PATCH** | `/api/v1/staff/panic-alerts/{alert_id}/responders/{responder_id}/status` | `update_responder_status` | Update responder status |
| **GET** | `/api/v1/staff/panic-alerts/{alert_id}/camera-feeds` | `get_camera_feeds` | Get camera feeds |
| **GET** | `/api/v1/staff/panic-alerts/{alert_id}/notifications` | `get_alert_notifications` | Get alert notifications |
| **POST** | `/api/v1/staff/panic-alerts/{alert_id}/send-911` | `send_911_notification` | Send 911 notification |
| **GET** | `/api/v1/staff/panic-alerts/stats/daily` | `get_daily_alert_stats` | Get daily alert stats |

### strategic.analytics

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/dashboard` | `get_strategic_dashboard` | Get strategic planning dashboard summary. |
| **GET** | `/api/v1/our-story` | `get_our_story` | Get public-facing strategic plan content for 'Our Story' page. |
| **GET** | `/api/v1/analytics` | `get_analytics` | Get comprehensive strategic planning analytics (staff/admin). |
| **GET** | `/api/v1/plans/{plan_id}/board-report` | `get_board_report` | Get board report |

### strategic.attachments

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/goals/{goal_id}/attachments` | `upload_attachment` | Upload attachment |
| **GET** | `/api/v1/goals/{goal_id}/attachments` | `list_attachments` | List attachments for a goal. |
| **GET** | `/api/v1/attachments/{attachment_id}` | `get_attachment` | Get attachment |
| **DELETE** | `/api/v1/attachments/{attachment_id}` | `delete_attachment` | Delete attachment |

### strategic.collaboration

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/goals/{goal_id}/comments` | `create_comment` | Create comment |
| **GET** | `/api/v1/goals/{goal_id}/comments` | `list_comments` | List comments for a goal with nested replies. |
| **GET** | `/api/v1/comments/{comment_id}` | `get_comment` | Get comment |
| **PUT** | `/api/v1/comments/{comment_id}` | `update_comment` | Update comment |
| **DELETE** | `/api/v1/comments/{comment_id}` | `delete_comment` | Delete comment |
| **GET** | `/api/v1/notifications` | `list_notifications` | List notifications |
| **GET** | `/api/v1/notifications/{notification_id}/read` | `mark_notification_read` | Mark notification read |
| **PUT** | `/api/v1/notifications/{notification_id}/read` | `mark_notification_read` | Mark notification read |
| **GET** | `/api/v1/notifications/mark-all-read` | `mark_all_notifications_read` | Mark all user's notifications as read. |
| **POST** | `/api/v1/notifications/mark-all-read` | `mark_all_notifications_read` | Mark all user's notifications as read. |
| **GET** | `/api/v1/notifications/unread-count` | `get_unread_notification_count` | Get count of unread notifications. |

### strategic.goals

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/plans/{plan_id}/goals` | `create_goal` | Create goal |
| **GET** | `/api/v1/plans/{plan_id}/goals` | `list_goals` | List goals |
| **GET** | `/api/v1/goals/{goal_id}` | `get_goal` | Get goal |
| **PUT** | `/api/v1/goals/{goal_id}` | `update_goal` | Update goal |
| **POST** | `/api/v1/goals/{goal_id}/progress` | `update_goal_progress_endpoint` | Update goal progress endpoint |
| **GET** | `/api/v1/goals/{goal_id}/progress` | `get_goal_progress` | Get goal progress |
| **DELETE** | `/api/v1/goals/{goal_id}` | `delete_goal` | Delete goal |
| **GET** | `/api/v1/plans/{plan_id}/goals/reorder` | `reorder_goals` | Reorder goals |
| **PUT** | `/api/v1/plans/{plan_id}/goals/reorder` | `reorder_goals` | Reorder goals |
| **GET** | `/api/v1/staff/my-goals` | `get_staff_goals` | Get goals relevant to the current staff member's department. |

### strategic.milestones

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/plans/{plan_id}/milestones` | `list_milestones` | List milestones |
| **POST** | `/api/v1/plans/{plan_id}/milestones` | `create_milestone` | Create milestone |
| **PUT** | `/api/v1/milestones/{milestone_id}` | `update_milestone` | Update milestone |
| **GET** | `/api/v1/milestones/{milestone_id}` | `delete_milestone` | Delete milestone |
| **DELETE** | `/api/v1/milestones/{milestone_id}` | `delete_milestone` | Delete milestone |

### strategic.plans

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/plans/active` | `get_active_plan` | Get the current active strategic plan (public). |
| **GET** | `/api/v1/plans` | `list_plans` | List plans |
| **GET** | `/api/v1/plans/{plan_id}` | `get_plan` | Get a specific strategic plan with its goals. |
| **POST** | `/api/v1/plans` | `create_plan_endpoint` | Create plan endpoint |
| **PUT** | `/api/v1/plans/{plan_id}` | `update_plan_endpoint` | Update plan endpoint |
| **GET** | `/api/v1/plans/{plan_id}/activate` | `activate_plan` | Activate plan |
| **POST** | `/api/v1/plans/{plan_id}/activate` | `activate_plan` | Activate plan |
| **DELETE** | `/api/v1/plans/{plan_id}` | `delete_plan` | Delete plan |
| **GET** | `/api/v1/plans/{plan_id}/export` | `export_plan` | Export plan |
| **GET** | `/api/v1/import` | `get_import` | Get information about available data for import. |
| **POST** | `/api/v1/import` | `import_plan` | Import plan |

### strategic.templates

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/templates` | `list_templates` | List templates |
| **GET** | `/api/v1/templates/{template_id}` | `get_template` | Get a specific goal template. |
| **POST** | `/api/v1/templates` | `create_template` | Create template |
| **PUT** | `/api/v1/templates/{template_id}` | `update_template` | Update template |
| **DELETE** | `/api/v1/templates/{template_id}` | `delete_template` | Delete template |
| **GET** | `/api/v1/templates/seed` | `seed_default_templates` | Seed default goal templates (admin only). |
| **POST** | `/api/v1/templates/seed` | `seed_default_templates` | Seed default goal templates (admin only). |

### strategic_admin

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/strategic/templates` | `list_templates` | List templates |
| **GET** | `/api/v1/strategic/templates/{template_id}` | `get_template` | Get a specific goal template. |
| **POST** | `/api/v1/strategic/templates` | `create_template` | Create template |
| **PUT** | `/api/v1/strategic/templates/{template_id}` | `update_template` | Update template |
| **DELETE** | `/api/v1/strategic/templates/{template_id}` | `delete_template` | Delete template |
| **GET** | `/api/v1/strategic/templates/seed` | `seed_default_templates` | Seed default goal templates (admin only). |
| **POST** | `/api/v1/strategic/templates/seed` | `seed_default_templates` | Seed default goal templates (admin only). |
| **GET** | `/api/v1/strategic/our-story` | `get_our_story` | Get public-facing strategic plan content for 'Our Story' page. |
| **GET** | `/api/v1/strategic/plans/{plan_id}/export` | `export_plan` | Export plan |
| **POST** | `/api/v1/strategic/import` | `import_plan` | Import plan |
| **GET** | `/api/v1/strategic/staff/my-goals` | `get_staff_goals` | Get goals relevant to the current staff member's department. |
| **GET** | `/api/v1/strategic/import` | `get_import` | Get /import information. |

### strategic_board

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/strategic/dashboard` | `get_strategic_dashboard` | Get strategic planning dashboard summary. |
| **GET** | `/api/v1/strategic/analytics` | `get_analytics` | Get comprehensive strategic planning analytics (staff/admin). |
| **GET** | `/api/v1/strategic/plans/{plan_id}/board-report` | `get_board_report` | Get board report |

### strategic_goals

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/strategic/plans/{plan_id}/goals` | `create_goal` | Create goal |
| **GET** | `/api/v1/strategic/plans/{plan_id}/goals` | `list_goals` | List goals |
| **PUT** | `/api/v1/strategic/goals/{goal_id}` | `update_goal` | Update goal |
| **POST** | `/api/v1/strategic/goals/{goal_id}/progress` | `update_goal_progress_endpoint` | Update goal progress endpoint |
| **DELETE** | `/api/v1/strategic/goals/{goal_id}` | `delete_goal` | Delete goal |
| **GET** | `/api/v1/strategic/plans/{plan_id}/goals/reorder` | `reorder_goals` | Reorder goals |
| **PUT** | `/api/v1/strategic/plans/{plan_id}/goals/reorder` | `reorder_goals` | Reorder goals |
| **GET** | `/api/v1/strategic/goals/{goal_id}` | `get_goals__goal_id_` | Get goals  goal id  |
| **GET** | `/api/v1/strategic/goals/{goal_id}/progress` | `get_goals__goal_id__progress` | Get goals  goal id  progress |

### strategic_milestones

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/strategic/plans/{plan_id}/milestones` | `list_milestones` | List milestones |
| **POST** | `/api/v1/strategic/plans/{plan_id}/milestones` | `create_milestone` | Create milestone |
| **PUT** | `/api/v1/strategic/milestones/{milestone_id}` | `update_milestone` | Update milestone |
| **GET** | `/api/v1/strategic/milestones/{milestone_id}` | `delete_milestone` | Delete milestone |
| **DELETE** | `/api/v1/strategic/milestones/{milestone_id}` | `delete_milestone` | Delete milestone |

### strategic_plans

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/strategic/plans/active` | `get_active_plan` | Get the current active strategic plan (public). |
| **GET** | `/api/v1/strategic/plans` | `list_plans` | List plans |
| **GET** | `/api/v1/strategic/plans/{plan_id}` | `get_plan` | Get a specific strategic plan with its goals. |
| **POST** | `/api/v1/strategic/plans` | `create_plan_endpoint` | Create plan endpoint |
| **PUT** | `/api/v1/strategic/plans/{plan_id}` | `update_plan_endpoint` | Update plan endpoint |
| **GET** | `/api/v1/strategic/plans/{plan_id}/activate` | `activate_plan` | Activate plan |
| **POST** | `/api/v1/strategic/plans/{plan_id}/activate` | `activate_plan` | Activate plan |
| **DELETE** | `/api/v1/strategic/plans/{plan_id}` | `delete_plan` | Delete plan |

### task_batching

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **GET** | `/api/v1/staff/batch-suggestions` | `get_batch_suggestions` | Get batch suggestions |
| **POST** | `/api/v1/staff/batch-suggestions/refresh` | `refresh_batch_suggestions` | Refresh batch suggestions |
| **GET** | `/api/v1/staff/priorities/today` | `get_today_priorities` | Get today priorities |
| **POST** | `/api/v1/staff/batch-suggestions/{suggestion_id}/accept` | `accept_batch_suggestion` | Accept batch suggestion |
| **POST** | `/api/v1/staff/batch-suggestions/{suggestion_id}/dismiss` | `dismiss_batch_suggestion` | Dismiss batch suggestion |
| **PATCH** | `/api/v1/staff/batch-suggestions/{suggestion_id}/manager-priority` | `set_manager_priority` | Set manager priority |
| **POST** | `/api/v1/staff/batch-sessions` | `create_batch_session` | Create batch session |
| **POST** | `/api/v1/staff/batch-sessions/{session_id}/complete` | `complete_batch_session` | Complete batch session |
| **GET** | `/api/v1/staff/batch-sessions/{session_id}` | `get_batch_session` | Get batch session |
| **GET** | `/api/v1/staff/my-batch-sessions` | `get_my_batch_sessions` | Get my batch sessions |

### teen_volunteer

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/teen-volunteer/register` | `register_teen_volunteer` | Register a new teen volunteer. |
| **GET** | `/api/v1/teen-volunteer/me/profile` | `get_my_profile` | Get current user's teen volunteer profile. |
| **GET** | `/api/v1/teen-volunteer/{volunteer_id}` | `get_teen_volunteer` | Get teen volunteer |
| **PUT** | `/api/v1/teen-volunteer/me/profile` | `update_my_profile` | Update my profile |
| **GET** | `/api/v1/teen-volunteer` | `list_teen_volunteers` | List teen volunteers |
| **POST** | `/api/v1/teen-volunteer/me/parent-consent` | `create_parent_consent` | Create parent consent |
| **GET** | `/api/v1/teen-volunteer/me/parent-consent` | `get_parent_consent` | Get parent guardian consent status. |
| **POST** | `/api/v1/teen-volunteer/me/hours` | `log_service_hours` | Log service hours |
| **GET** | `/api/v1/teen-volunteer/me/hours` | `get_my_hours` | Get my hours |
| **POST** | `/api/v1/teen-volunteer/hours/{hour_log_id}/verify` | `verify_hours` | Verify hours |
| **POST** | `/api/v1/teen-volunteer/me/tasks` | `assign_task_to_me` | Assign task to me |
| **GET** | `/api/v1/teen-volunteer/me/tasks` | `get_my_tasks` | Get my tasks |
| **PUT** | `/api/v1/teen-volunteer/tasks/{task_id}/complete` | `complete_task` | Complete task |
| **POST** | `/api/v1/teen-volunteer/me/verification-letters` | `request_verification_letter` | Request verification letter |
| **GET** | `/api/v1/teen-volunteer/me/verification-letters` | `get_my_verification_letters` | Get verification letters for current user. |
| **POST** | `/api/v1/teen-volunteer/mentorship-pairings` | `create_mentorship_pairing` | Create mentorship pairing |
| **GET** | `/api/v1/teen-volunteer/me/mentorship` | `get_my_mentorship` | Get current user's mentorship pairings. |
| **PUT** | `/api/v1/teen-volunteer/mentorship-pairings/{pairing_id}` | `update_mentorship_pairing` | Update mentorship pairing |
| **GET** | `/api/v1/teen-volunteer/me/college-support` | `get_college_support` | Get college application support. |
| **PUT** | `/api/v1/teen-volunteer/me/college-support` | `update_college_support` | Update college support |
| **GET** | `/api/v1/teen-volunteer/me/achievements` | `get_my_achievements` | Get current user's achievements. |
| **GET** | `/api/v1/teen-volunteer/me/stats` | `get_my_stats` | Get teen volunteer statistics. |
| **GET** | `/api/v1/teen-volunteer/board-members` | `list_board_members` | List teen advisory board members. |
| **POST** | `/api/v1/teen-volunteer/board-members` | `add_board_member` | Add board member |
| **POST** | `/api/v1/teen-volunteer/summer-reading-assignment` | `create_summer_assignment` | Create summer assignment |
| **GET** | `/api/v1/teen-volunteer/me/summer-reading-assignments` | `get_my_summer_assignments` | Get current user's summer reading assignments. |

### work_relationships

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| **POST** | `/api/v1/work-relationships/` | `create_relationship` | Create relationship |
| **GET** | `/api/v1/work-relationships/{relationship_id}` | `get_relationship` | Get relationship |
| **GET** | `/api/v1/work-relationships/work/{work_id}/related` | `get_related_works` | Get related works |
| **GET** | `/api/v1/work-relationships/work/{work_id}/all-formats` | `get_all_formats` | Get all formats |
| **POST** | `/api/v1/work-relationships/suggestions` | `create_suggestion` | Create suggestion |
| **GET** | `/api/v1/work-relationships/work/{work_id}/suggestions` | `get_suggestions` | Get suggestions |
| **GET** | `/api/v1/work-relationships/discovery/{series_name}` | `search_discovery` | Search discovery |
| **PUT** | `/api/v1/work-relationships/{relationship_id}` | `update_relationship` | Update relationship |
| **DELETE** | `/api/v1/work-relationships/{relationship_id}` | `delete_relationship` | Delete relationship |

---

## Summary

**Total documented endpoints: 4117**

**Organized into 55 domain categories**

*This document was auto-generated by parsing FastAPI route decorators from source files.*