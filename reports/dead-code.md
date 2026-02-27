# Dead Code Analysis Report — LSC

*Generated: 2026-02-27 10:01*

---

## Summary

| Metric | Count |
|--------|-------|
| Backend Python files scanned | 1137 |
| Frontend TypeScript files scanned | 1347 |
| Total Python functions found | 10122 |
| Total TS exports found | 6680 |
| Total model columns found | 14347 |
| **Total dead code items** | **5137** |

| Category | Items |
|----------|-------|
| Uncalled Python functions | 1544 |
| Unused TS exports | 2249 |
| Potentially unused DB columns | 1170 |
| Orphan Python modules (never imported) | 174 |

---

## 1. Call Graph & Entry Points

**3684 entry points** detected across the backend:

### Routes (3682)

- `health_check` — `backend/app/main.py:387`
- `status_redirect` — `backend/app/main.py:403`
- `api_health` — `backend/app/main.py:409`
- `database_health` — `backend/app/main.py:462`
- `search_external_catalogs` — `backend/app/api/v1/acquisition_external.py:189`
- `lookup_isbn` — `backend/app/api/v1/acquisition_external.py:601`
- `bulk_lookup_isbns` — `backend/app/api/v1/acquisition_external.py:637`
- `validate_isbn` — `backend/app/api/v1/acquisition_external.py:725`
- `check_isbn_in_catalog` — `backend/app/api/v1/acquisition_external.py:762`
- `get_isbn_lookup_bulk_status` — `backend/app/api/v1/acquisition_external.py:786`
- `list_selection_items` — `backend/app/api/v1/acquisition_selection.py:42`
- `add_selection_item` — `backend/app/api/v1/acquisition_selection.py:91`
- `remove_selection_item` — `backend/app/api/v1/acquisition_selection.py:147`
- `convert_to_purchase_order` — `backend/app/api/v1/acquisition_selection.py:164`
- `list_vendors` — `backend/app/api/v1/acquisition_vendors.py:29`
- `create_vendor` — `backend/app/api/v1/acquisition_vendors.py:74`
- `get_vendor` — `backend/app/api/v1/acquisition_vendors.py:90`
- `update_vendor` — `backend/app/api/v1/acquisition_vendors.py:103`
- `get_endpoint_stats` — `backend/app/api/v1/admin.py:98`
- `get_endpoint_stats_summary` — `backend/app/api/v1/admin.py:188`
- `get_single_endpoint_stats` — `backend/app/api/v1/admin.py:249`
- `clear_endpoint_stats` — `backend/app/api/v1/admin.py:287`
- `get_sharing_dashboard` — `backend/app/api/v1/admin_analytics.py:34`
- `get_all_configs` — `backend/app/api/v1/ai_settings.py:80`
- `get_config` — `backend/app/api/v1/ai_settings.py:94`
- `update_config` — `backend/app/api/v1/ai_settings.py:110`
- `get_ollama_status` — `backend/app/api/v1/ai_settings.py:134`
- `test_generation` — `backend/app/api/v1/ai_settings.py:182`
- `pull_ollama_model` — `backend/app/api/v1/ai_settings.py:254`
- `get_ai_stats` — `backend/app/api/v1/ai_settings.py:295`
- *...and 3652 more*

### Event Handlers (2)

- `startup_event` — `backend/app/main.py:238`
- `shutdown_event` — `backend/app/main.py:351`

---

## 2. Unreachable / Uncalled Code

### 2a. Uncalled Python Functions

**1544 functions** are never called from analyzed code.

> **Note:** Some may be called dynamically, via decorators, or from test files.
> Review before deleting. Functions marked with `*` are private (`_`-prefixed).

#### `backend/app/api/v1/` (79 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_author_by_id` | `backend/app/api/v1/_core/indie_common.py` | 52 |  |
| `apply_catalog_filters` | `backend/app/api/v1/_core/indie_common.py` | 182 |  |
| `paginate_query` | `backend/app/api/v1/_core/indie_common.py` | 228 |  |
| `ebook_to_catalog_card` | `backend/app/api/v1/_core/indie_common.py` | 283 |  |
| `ebook_to_full_response` | `backend/app/api/v1/_core/indie_common.py` | 306 |  |
| `get_user_active_borrow` | `backend/app/api/v1/_core/indie_common.py` | 338 |  |
| `format_pagination_meta` | `backend/app/api/v1/_core/indie_common.py` | 374 |  |
| `_extract_routes_from_app` | `backend/app/api/v1/admin.py` | 31 | yes |
| `_verify_admin_access` | `backend/app/api/v1/admin.py` | 58 | yes |
| `require_staff_role` | `backend/app/api/v1/attendance.py` | 46 |  |
| `verify_staff_access` | `backend/app/api/v1/audit_logs.py` | 93 |  |
| `require_admin_for_reversal` | `backend/app/api/v1/audit_reversal.py` | 63 |  |
| `get_current_user` | `backend/app/api/v1/auth.py` | 133 |  |
| `get_optional_user` | `backend/app/api/v1/auth.py` | 169 |  |
| `require_board_features_enabled` | `backend/app/api/v1/board/main.py` | 49 |  |
| `get_branch_service` | `backend/app/api/v1/branches.py` | 93 |  |
| `get_transit_service` | `backend/app/api/v1/branches.py` | 98 |  |
| `get_reporting_service` | `backend/app/api/v1/branches.py` | 103 |  |
| `get_closure_management_service` | `backend/app/api/v1/branches.py` | 108 |  |
| `require_seed_library_enabled` | `backend/app/api/v1/cannabis_strains.py` | 93 |  |
| `require_staff_role` | `backend/app/api/v1/catalog.py` | 258 |  |
| `require_admin_for_jobs` | `backend/app/api/v1/circulation.py` | 95 |  |
| `require_community_features_enabled` | `backend/app/api/v1/community.py` | 18 |  |
| `require_ernie_sightings_enabled` | `backend/app/api/v1/community.py` | 28 |  |
| `require_cookie_of_week_enabled` | `backend/app/api/v1/community.py` | 38 |  |
| `get_consortium_service` | `backend/app/api/v1/consortiums.py` | 68 |  |
| `get_billing_service` | `backend/app/api/v1/consortiums.py` | 73 |  |
| `get_invoice_export_service` | `backend/app/api/v1/consortiums.py` | 78 |  |
| `require_authenticated` | `backend/app/api/v1/dependencies.py` | 40 |  |
| `require_patron` | `backend/app/api/v1/dependencies.py` | 50 |  |
| `require_super_admin` | `backend/app/api/v1/dependencies.py` | 131 |  |
| `get_age_verified_user` | `backend/app/api/v1/dependencies.py` | 198 |  |
| `require_staff_role` | `backend/app/api/v1/event_marketing.py` | 51 |  |
| `require_staff_role` | `backend/app/api/v1/events.py` | 40 |  |
| `get_approved_household_links` | `backend/app/api/v1/households.py` | 37 |  |
| `get_child_accounts` | `backend/app/api/v1/households.py` | 67 |  |
| `require_verified_author` | `backend/app/api/v1/indie/content.py` | 60 |  |
| `run_ai_review` | `backend/app/api/v1/indie/review.py` | 278 |  |
| `require_verified_author` | `backend/app/api/v1/indie_content.py` | 60 |  |
| `run_ai_review` | `backend/app/api/v1/indie_review.py` | 278 |  |
| `_require_staff_or_admin` | `backend/app/api/v1/interlibrary_loan.py` | 63 | yes |
| `require_law_enforcement_access` | `backend/app/api/v1/law_enforcement.py` | 81 |  |
| `require_staff_role` | `backend/app/api/v1/lcsh.py` | 18 |  |
| `require_gamification_enabled` | `backend/app/api/v1/learning_gamification.py` | 34 |  |
| `_court_to_summary` | `backend/app/api/v1/legal/courts.py` | 97 | yes |
| `_glossary_to_summary` | `backend/app/api/v1/legal/glossary.py` | 88 | yes |
| `_kyr_to_summary` | `backend/app/api/v1/legal/guides.py` | 538 | yes |
| `_provider_to_summary` | `backend/app/api/v1/legal/providers.py` | 118 | yes |
| `_verify_admin_access` | `backend/app/api/v1/monitoring.py` | 273 | yes |
| `require_overdrive_enabled` | `backend/app/api/v1/overdrive.py` | 83 |  |
| `require_overdrive_enabled` | `backend/app/api/v1/overdrive_staff.py` | 68 |  |
| `get_user_by_overdrive_patron_id` | `backend/app/api/v1/overdrive_webhooks.py` | 165 |  |
| `require_staff_or_self` | `backend/app/api/v1/patron_engagement.py` | 24 |  |
| `get_current_user` | `backend/app/api/v1/patron_onboarding.py` | 44 |  |
| `require_staff_role` | `backend/app/api/v1/program_planning.py` | 51 |  |
| `get_service` | `backend/app/api/v1/program_planning.py` | 61 |  |
| `require_gamification_enabled` | `backend/app/api/v1/reading.py` | 31 |  |
| `require_gamification_enabled` | `backend/app/api/v1/reading_leaderboards.py` | 164 |  |
| `require_reading_programs_enabled` | `backend/app/api/v1/reading_prizes.py` | 157 |  |
| `require_reading_programs_enabled` | `backend/app/api/v1/reading_programs.py` | 33 |  |
| `register_computer_management_routers` | `backend/app/api/v1/registry.py` | 245 |  |
| `callback` | `backend/app/api/v1/rfid.py` | 543 |  |
| `get_series_service` | `backend/app/api/v1/series_management.py` | 50 |  |
| `validate_phone` | `backend/app/api/v1/sms.py` | 65 |  |
| `check_staff_access_permission` | `backend/app/api/v1/staff/patrons_account_helpers.py` | 10 |  |
| `example_search_endpoint` | `backend/app/api/v1/staff/patrons_search_optimized.py` | 183 |  |
| `require_staff_role` | `backend/app/api/v1/staff/rooms.py` | 34 |  |
| `require_training_modules_enabled` | `backend/app/api/v1/staff/training.py` | 19 |  |
| `require_staff_role` | `backend/app/api/v1/staff_makerspace.py` | 65 |  |
| `require_staff_role` | `backend/app/api/v1/staff_panic_alerts.py` | 42 |  |
| `require_admin_role` | `backend/app/api/v1/staff_panic_alerts.py` | 52 |  |
| `require_staff_or_higher` | `backend/app/api/v1/state_compliance.py` | 135 |  |
| `require_director_or_higher` | `backend/app/api/v1/state_compliance.py` | 145 |  |
| `require_streaming_enabled` | `backend/app/api/v1/streaming.py` | 57 |  |
| `get_streaming_manager` | `backend/app/api/v1/streaming.py` | 85 |  |
| `validate_user_ids` | `backend/app/api/v1/users.py` | 73 |  |
| `get_available_templates` | `backend/app/api/v1/workflows.py` | 283 |  |
| `instantiate_workflow_template` | `backend/app/api/v1/workflows.py` | 291 |  |
| `require_staff_role` | `backend/app/api/v1/z3950_cataloging.py` | 18 |  |

#### `backend/app/app_logging/panic_alert_logger.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `log_with_context` | `backend/app/app_logging/panic_alert_logger.py` | 389 |  |

#### `backend/app/clients/gutenberg_client.py/` (10 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `cover_url` | `backend/app/clients/gutenberg_client.py` | 66 |  |
| `epub_url` | `backend/app/clients/gutenberg_client.py` | 75 |  |
| `kindle_url` | `backend/app/clients/gutenberg_client.py` | 83 |  |
| `html_url` | `backend/app/clients/gutenberg_client.py` | 91 |  |
| `text_url` | `backend/app/clients/gutenberg_client.py` | 99 |  |
| `primary_author` | `backend/app/clients/gutenberg_client.py` | 107 |  |
| `primary_language` | `backend/app/clients/gutenberg_client.py` | 114 |  |
| `get_books_by_author` | `backend/app/clients/gutenberg_client.py` | 355 |  |
| `get_books_by_subject` | `backend/app/clients/gutenberg_client.py` | 372 |  |
| `get_books_by_ids` | `backend/app/clients/gutenberg_client.py` | 391 |  |

#### `backend/app/clients/hoopla_client.py/` (4 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `service` | `backend/app/clients/hoopla_client.py` | 51 |  |
| `service_name` | `backend/app/clients/hoopla_client.py` | 55 |  |
| `get_patron_info` | `backend/app/clients/hoopla_client.py` | 225 |  |
| `get_featured_content` | `backend/app/clients/hoopla_client.py` | 323 |  |

#### `backend/app/clients/kanopy_client.py/` (8 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `service` | `backend/app/clients/kanopy_client.py` | 45 |  |
| `service_name` | `backend/app/clients/kanopy_client.py` | 49 |  |
| `get_patron_info` | `backend/app/clients/kanopy_client.py` | 212 |  |
| `get_curated_lists` | `backend/app/clients/kanopy_client.py` | 322 |  |
| `get_collection_films` | `backend/app/clients/kanopy_client.py` | 337 |  |
| `get_subjects` | `backend/app/clients/kanopy_client.py` | 380 |  |
| `get_films_by_subject` | `backend/app/clients/kanopy_client.py` | 395 |  |
| `get_library_stats` | `backend/app/clients/kanopy_client.py` | 435 |  |

#### `backend/app/clients/streaming_base.py/` (3 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `service` | `backend/app/clients/streaming_base.py` | 103 |  |
| `service_name` | `backend/app/clients/streaming_base.py` | 109 |  |
| `get_patron_info` | `backend/app/clients/streaming_base.py` | 296 |  |

#### `backend/app/core/authorization.py/` (13 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_permission_cache_metrics` | `backend/app/core/authorization.py` | 59 |  |
| `reset_permission_cache_metrics` | `backend/app/core/authorization.py` | 72 |  |
| `clear_permissions_cache` | `backend/app/core/authorization.py` | 80 |  |
| `require_permission` | `backend/app/core/authorization.py` | 176 |  |
| `permission_dependency` | `backend/app/core/authorization.py` | 186 |  |
| `require_any_permission` | `backend/app/core/authorization.py` | 200 |  |
| `permission_dependency` | `backend/app/core/authorization.py` | 205 |  |
| `require_all_permissions` | `backend/app/core/authorization.py` | 220 |  |
| `permission_dependency` | `backend/app/core/authorization.py` | 225 |  |
| `role_dependency` | `backend/app/core/authorization.py` | 250 |  |
| `can_checkout` | `backend/app/core/authorization.py` | 312 |  |
| `can_access_adult_content` | `backend/app/core/authorization.py` | 317 |  |
| `check_consortium_patron_expiration` | `backend/app/core/authorization.py` | 511 |  |

#### `backend/app/core/batch_commit.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `mark_processed` | `backend/app/core/batch_commit.py` | 55 |  |
| `finalize` | `backend/app/core/batch_commit.py` | 92 |  |

#### `backend/app/core/cache.py/` (9 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_cache_metrics_collector` | `backend/app/core/cache.py` | 181 |  |
| `usage_percent` | `backend/app/core/cache.py` | 213 |  |
| `is_warning` | `backend/app/core/cache.py` | 220 |  |
| `is_critical` | `backend/app/core/cache.py` | 227 |  |
| `available_memory` | `backend/app/core/cache.py` | 234 |  |
| `_json_serializer` | `backend/app/core/cache.py` | 324 | yes |
| `get_lock_metrics` | `backend/app/core/cache.py` | 490 |  |
| `check_memory_pressure` | `backend/app/core/cache.py` | 816 |  |
| `verify_eviction_policy` | `backend/app/core/cache.py` | 868 |  |

#### `backend/app/core/cache_strategies.py/` (33 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `patron_activity` | `backend/app/core/cache_strategies.py` | 83 |  |
| `patron_reading_history` | `backend/app/core/cache_strategies.py` | 87 |  |
| `catalog_browse` | `backend/app/core/cache_strategies.py` | 100 |  |
| `catalog_new_arrivals` | `backend/app/core/cache_strategies.py` | 108 |  |
| `overdue_count` | `backend/app/core/cache_strategies.py` | 118 |  |
| `branch_hours` | `backend/app/core/cache_strategies.py` | 128 |  |
| `indie_ebook` | `backend/app/core/cache_strategies.py` | 151 |  |
| `staff_schedule` | `backend/app/core/cache_strategies.py` | 164 |  |
| `reading_program` | `backend/app/core/cache_strategies.py` | 169 |  |
| `get_patron_profile` | `backend/app/core/cache_strategies.py` | 197 |  |
| `get_patron_fines` | `backend/app/core/cache_strategies.py` | 204 |  |
| `invalidate_patron` | `backend/app/core/cache_strategies.py` | 225 |  |
| `get_catalog_item` | `backend/app/core/cache_strategies.py` | 231 |  |
| `get_catalog_search` | `backend/app/core/cache_strategies.py` | 238 |  |
| `get_catalog_availability` | `backend/app/core/cache_strategies.py` | 245 |  |
| `invalidate_catalog_item` | `backend/app/core/cache_strategies.py` | 252 |  |
| `invalidate_all_catalog` | `backend/app/core/cache_strategies.py` | 262 |  |
| `get_hold_queue` | `backend/app/core/cache_strategies.py` | 268 |  |
| `invalidate_circulation` | `backend/app/core/cache_strategies.py` | 275 |  |
| `get_branch_info` | `backend/app/core/cache_strategies.py` | 295 |  |
| `get_branch_list` | `backend/app/core/cache_strategies.py` | 302 |  |
| `get_fine_policies` | `backend/app/core/cache_strategies.py` | 307 |  |
| `invalidate_branch` | `backend/app/core/cache_strategies.py` | 312 |  |
| `get_daily_stats` | `backend/app/core/cache_strategies.py` | 329 |  |
| `invalidate_reports` | `backend/app/core/cache_strategies.py` | 336 |  |
| `get_indie_discovery` | `backend/app/core/cache_strategies.py` | 342 |  |
| `get_indie_recommendations` | `backend/app/core/cache_strategies.py` | 349 |  |
| `invalidate_indie` | `backend/app/core/cache_strategies.py` | 356 |  |
| `get_reading_leaderboard` | `backend/app/core/cache_strategies.py` | 367 |  |
| `invalidate_reading_program` | `backend/app/core/cache_strategies.py` | 374 |  |
| `handle_mutation_invalidation` | `backend/app/core/cache_strategies.py` | 434 |  |
| `get_cascade_dependencies` | `backend/app/core/cache_strategies.py` | 648 |  |
| `get_cache_strategy` | `backend/app/core/cache_strategies.py` | 657 |  |

#### `backend/app/core/config.py/` (4 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `is_production` | `backend/app/core/config.py` | 47 |  |
| `validate_production_security` | `backend/app/core/config.py` | 344 |  |
| `cors_origins_list` | `backend/app/core/config.py` | 363 |  |
| `normalized_public_api_base_url` | `backend/app/core/config.py` | 425 |  |

#### `backend/app/core/dashboard_cache.py/` (3 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `init_redis` | `backend/app/core/dashboard_cache.py` | 27 |  |
| `close_redis` | `backend/app/core/dashboard_cache.py` | 38 |  |
| `clear_all_dashboard_cache` | `backend/app/core/dashboard_cache.py` | 144 |  |

#### `backend/app/core/dashboard_integration.py/` (4 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `on_checkout_created` | `backend/app/core/dashboard_integration.py` | 11 |  |
| `on_item_returned` | `backend/app/core/dashboard_integration.py` | 28 |  |
| `on_hold_created` | `backend/app/core/dashboard_integration.py` | 45 |  |
| `on_fine_created` | `backend/app/core/dashboard_integration.py` | 62 |  |

#### `backend/app/core/database.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_db` | `backend/app/core/database.py` | 65 |  |

#### `backend/app/core/datetime_utils.py/` (14 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `datetime_to_iso` | `backend/app/core/datetime_utils.py` | 57 |  |
| `iso_to_datetime` | `backend/app/core/datetime_utils.py` | 75 |  |
| `utc_timestamp` | `backend/app/core/datetime_utils.py` | 101 |  |
| `utc_from_timestamp` | `backend/app/core/datetime_utils.py` | 111 |  |
| `time_from_now_utc` | `backend/app/core/datetime_utils.py` | 143 |  |
| `is_timezone_aware` | `backend/app/core/datetime_utils.py` | 162 |  |
| `datetime_age_days` | `backend/app/core/datetime_utils.py` | 193 |  |
| `is_recent` | `backend/app/core/datetime_utils.py` | 206 |  |
| `format_time_ago` | `backend/app/core/datetime_utils.py` | 242 |  |
| `validate_datetime_range` | `backend/app/core/datetime_utils.py` | 270 |  |
| `get_time_window_utc` | `backend/app/core/datetime_utils.py` | 297 |  |
| `utc_filter_recent` | `backend/app/core/datetime_utils.py` | 318 |  |
| `utc_filter_older_than` | `backend/app/core/datetime_utils.py` | 333 |  |
| `utc_filter_between` | `backend/app/core/datetime_utils.py` | 348 |  |

#### `backend/app/core/email.py/` (5 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `send_indie_author_verification_notification` | `backend/app/core/email.py` | 763 |  |
| `send_newsletter_email` | `backend/app/core/email.py` | 994 |  |
| `handle_sendgrid_event` | `backend/app/core/email.py` | 1102 |  |
| `verify_delivery` | `backend/app/core/email.py` | 1144 |  |
| `handle_bounce` | `backend/app/core/email.py` | 1158 |  |

#### `backend/app/core/encryption.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `generate_encryption_key` | `backend/app/core/encryption.py` | 202 |  |

#### `backend/app/core/error_responses.py/` (12 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `validation_error` | `backend/app/core/error_responses.py` | 71 |  |
| `auth_error` | `backend/app/core/error_responses.py` | 96 |  |
| `forbidden_error` | `backend/app/core/error_responses.py` | 120 |  |
| `not_found_error` | `backend/app/core/error_responses.py` | 143 |  |
| `conflict_error` | `backend/app/core/error_responses.py` | 173 |  |
| `gone_error` | `backend/app/core/error_responses.py` | 196 |  |
| `unprocessable_entity_error` | `backend/app/core/error_responses.py` | 221 |  |
| `rate_limit_error` | `backend/app/core/error_responses.py` | 246 |  |
| `server_error` | `backend/app/core/error_responses.py` | 272 |  |
| `service_unavailable_error` | `backend/app/core/error_responses.py` | 295 |  |
| `batch_error` | `backend/app/core/error_responses.py` | 321 |  |
| `to_exception` | `backend/app/core/error_responses.py` | 413 |  |

#### `backend/app/core/exception_handlers.py/` (4 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `api_error_handler` | `backend/app/core/exception_handlers.py` | 15 |  |
| `http_exception_handler` | `backend/app/core/exception_handlers.py` | 39 |  |
| `validation_exception_handler` | `backend/app/core/exception_handlers.py` | 55 |  |
| `unhandled_exception_handler` | `backend/app/core/exception_handlers.py` | 82 |  |

#### `backend/app/core/financial_config.py/` (4 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_fine_tier_for_days_overdue` | `backend/app/core/financial_config.py` | 229 |  |
| `calculate_fine_for_days` | `backend/app/core/financial_config.py` | 254 |  |
| `get_damage_charge_amount` | `backend/app/core/financial_config.py` | 317 |  |
| `get_config_summary` | `backend/app/core/financial_config.py` | 354 |  |

#### `backend/app/core/fine_policy.py/` (4 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_grace_period_timedelta` | `backend/app/core/fine_policy.py` | 117 |  |
| `get_item_multiplier` | `backend/app/core/fine_policy.py` | 123 |  |
| `get_default_fine_policy` | `backend/app/core/fine_policy.py` | 204 |  |
| `create_tiered_fine_policy` | `backend/app/core/fine_policy.py` | 213 |  |

#### `backend/app/core/input_validation.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `validate_challenge_input` | `backend/app/core/input_validation.py` | 154 |  |
| `validate_ai_response` | `backend/app/core/input_validation.py` | 265 |  |

#### `backend/app/core/logging.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `setup_logging` | `backend/app/core/logging.py` | 21 |  |

#### `backend/app/core/memory_utils.py/` (9 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `detach_from_session` | `backend/app/core/memory_utils.py` | 19 |  |
| `clear_relationship_cache` | `backend/app/core/memory_utils.py` | 34 |  |
| `expire_relationships` | `backend/app/core/memory_utils.py` | 54 |  |
| `make_weak_reference` | `backend/app/core/memory_utils.py` | 70 |  |
| `collect_garbage` | `backend/app/core/memory_utils.py` | 87 |  |
| `get_descendants` | `backend/app/core/memory_utils.py` | 189 |  |
| `get_root` | `backend/app/core/memory_utils.py` | 219 |  |
| `get_depth` | `backend/app/core/memory_utils.py` | 229 |  |
| `cleanup_session_objects` | `backend/app/core/memory_utils.py` | 239 |  |

#### `backend/app/core/metrics.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_counter` | `backend/app/core/metrics.py` | 30 |  |
| `get_gauge` | `backend/app/core/metrics.py` | 35 |  |

#### `backend/app/core/middleware_config.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `configure_middleware` | `backend/app/core/middleware_config.py` | 17 |  |

#### `backend/app/core/monitoring.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `setup_sentry` | `backend/app/core/monitoring.py` | 12 |  |
| `_before_send_sentry` | `backend/app/core/monitoring.py` | 49 | yes |

#### `backend/app/core/notification_tracker.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_metrics_snapshot` | `backend/app/core/notification_tracker.py` | 35 |  |

#### `backend/app/core/optimized_queries.py/` (4 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_patron_active_checkouts` | `backend/app/core/optimized_queries.py` | 240 |  |
| `get_overdue_items_report` | `backend/app/core/optimized_queries.py` | 273 |  |
| `get_patron_fine_balance` | `backend/app/core/optimized_queries.py` | 342 |  |
| `get_daily_circulation_stats` | `backend/app/core/optimized_queries.py` | 381 |  |

#### `backend/app/core/pagination.py/` (3 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `validate_page` | `backend/app/core/pagination.py` | 68 |  |
| `validate_page_size` | `backend/app/core/pagination.py` | 76 |  |
| `calculate_pagination` | `backend/app/core/pagination.py` | 107 |  |

#### `backend/app/core/performance_monitoring.py/` (11 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `avg_duration_ms` | `backend/app/core/performance_monitoring.py` | 62 |  |
| `p95_duration_ms` | `backend/app/core/performance_monitoring.py` | 67 |  |
| `p99_duration_ms` | `backend/app/core/performance_monitoring.py` | 78 |  |
| `error_rate` | `backend/app/core/performance_monitoring.py` | 89 |  |
| `avg_delta_bytes` | `backend/app/core/performance_monitoring.py` | 124 |  |
| `p95_delta_bytes` | `backend/app/core/performance_monitoring.py` | 129 |  |
| `p99_delta_bytes` | `backend/app/core/performance_monitoring.py` | 140 |  |
| `get_performance_report` | `backend/app/core/performance_monitoring.py` | 507 |  |
| `export_prometheus_metrics` | `backend/app/core/performance_monitoring.py` | 550 |  |
| `clear_metrics` | `backend/app/core/performance_monitoring.py` | 581 |  |
| `reset_monitor` | `backend/app/core/performance_monitoring.py` | 645 |  |

#### `backend/app/core/pii_scope.py/` (3 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_field_sensitivity` | `backend/app/core/pii_scope.py` | 121 |  |
| `mask_email` | `backend/app/core/pii_scope.py` | 130 |  |
| `mask_phone` | `backend/app/core/pii_scope.py` | 149 |  |

#### `backend/app/core/query_analyzer.py/` (4 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `analyze_query` | `backend/app/core/query_analyzer.py` | 180 |  |
| `get_slow_query_report` | `backend/app/core/query_analyzer.py` | 479 |  |
| `get_performance_baseline` | `backend/app/core/query_analyzer.py` | 522 |  |
| `get_analyzer` | `backend/app/core/query_analyzer.py` | 618 |  |

#### `backend/app/core/query_debugger.py/` (9 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `_before_execute` | `backend/app/core/query_debugger.py` | 56 | yes |
| `_after_execute` | `backend/app/core/query_debugger.py` | 89 | yes |
| `print_last_query` | `backend/app/core/query_debugger.py` | 179 |  |
| `print_all_queries` | `backend/app/core/query_debugger.py` | 200 |  |
| `export_queries_sql` | `backend/app/core/query_debugger.py` | 216 |  |
| `setup_query_debugging` | `backend/app/core/query_debugger.py` | 245 |  |
| `test_full_query` | `backend/app/core/query_debugger.py` | 277 |  |
| `test_without_where_clauses` | `backend/app/core/query_debugger.py` | 308 |  |
| `print_comparison` | `backend/app/core/query_debugger.py` | 342 |  |

#### `backend/app/core/query_profiler.py/` (8 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `_before_cursor_execute` | `backend/app/core/query_profiler.py` | 70 | yes |
| `_after_cursor_execute` | `backend/app/core/query_profiler.py` | 91 | yes |
| `_on_connect` | `backend/app/core/query_profiler.py` | 122 | yes |
| `_on_checkout` | `backend/app/core/query_profiler.py` | 126 | yes |
| `_on_checkin` | `backend/app/core/query_profiler.py` | 130 | yes |
| `profile_query` | `backend/app/core/query_profiler.py` | 165 |  |
| `get_profiler` | `backend/app/core/query_profiler.py` | 199 |  |
| `setup_query_profiling` | `backend/app/core/query_profiler.py` | 209 |  |

#### `backend/app/core/read_replica.py/` (6 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_replica_db` | `backend/app/core/read_replica.py` | 131 |  |
| `get_primary_db` | `backend/app/core/read_replica.py` | 168 |  |
| `execute_read` | `backend/app/core/read_replica.py` | 217 |  |
| `execute_write` | `backend/app/core/read_replica.py` | 221 |  |
| `check_replica_lag` | `backend/app/core/read_replica.py` | 277 |  |
| `dispose_replica_engine` | `backend/app/core/read_replica.py` | 329 |  |

#### `backend/app/core/resource_limits_config.py/` (12 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_all_limits` | `backend/app/core/resource_limits_config.py` | 676 |  |
| `format_chunk_size` | `backend/app/core/resource_limits_config.py` | 762 |  |
| `format_memory_threshold_warning` | `backend/app/core/resource_limits_config.py` | 776 |  |
| `format_memory_threshold_critical` | `backend/app/core/resource_limits_config.py` | 785 |  |
| `get_database_limits` | `backend/app/core/resource_limits_config.py` | 794 |  |
| `get_security_limits` | `backend/app/core/resource_limits_config.py` | 798 |  |
| `get_sms_limits` | `backend/app/core/resource_limits_config.py` | 802 |  |
| `get_cache_settings` | `backend/app/core/resource_limits_config.py` | 806 |  |
| `get_message_segment_limit` | `backend/app/core/resource_limits_config.py` | 810 |  |
| `get_message_concat_limit` | `backend/app/core/resource_limits_config.py` | 824 |  |
| `get_resource_limits_config` | `backend/app/core/resource_limits_config.py` | 854 |  |
| `reset_resource_limits_config` | `backend/app/core/resource_limits_config.py` | 879 |  |

#### `backend/app/core/response_utils.py/` (18 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `generate_request_id` | `backend/app/core/response_utils.py` | 49 |  |
| `cursor_paginated_response` | `backend/app/core/response_utils.py` | 113 |  |
| `success_response` | `backend/app/core/response_utils.py` | 150 |  |
| `message_response` | `backend/app/core/response_utils.py` | 177 |  |
| `bulk_operation_response` | `backend/app/core/response_utils.py` | 205 |  |
| `job_response` | `backend/app/core/response_utils.py` | 248 |  |
| `validation_error_response` | `backend/app/core/response_utils.py` | 338 |  |
| `not_found_error_response` | `backend/app/core/response_utils.py` | 382 |  |
| `unauthorized_error_response` | `backend/app/core/response_utils.py` | 408 |  |
| `forbidden_error_response` | `backend/app/core/response_utils.py` | 434 |  |
| `conflict_error_response` | `backend/app/core/response_utils.py` | 460 |  |
| `server_error_response` | `backend/app/core/response_utils.py` | 488 |  |
| `raise_not_found` | `backend/app/core/response_utils.py` | 519 |  |
| `raise_unauthorized` | `backend/app/core/response_utils.py` | 539 |  |
| `raise_forbidden` | `backend/app/core/response_utils.py` | 559 |  |
| `raise_conflict` | `backend/app/core/response_utils.py` | 599 |  |
| `validate_pagination_params` | `backend/app/core/response_utils.py` | 624 |  |
| `offset_from_pagination` | `backend/app/core/response_utils.py` | 658 |  |

#### `backend/app/core/security.py/` (4 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_token_cache_status` | `backend/app/core/security.py` | 270 |  |
| `verify_reset_token` | `backend/app/core/security.py` | 457 |  |
| `decode_token` | `backend/app/core/security.py` | 479 |  |
| `verify_magic_link_token` | `backend/app/core/security.py` | 616 |  |

#### `backend/app/core/service_error_handler.py/` (3 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `decorator` | `backend/app/core/service_error_handler.py` | 74 |  |
| `async_wrapper` | `backend/app/core/service_error_handler.py` | 81 |  |
| `sync_wrapper` | `backend/app/core/service_error_handler.py` | 110 |  |

#### `backend/app/core/shortcuts.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_or_404_sync` | `backend/app/core/shortcuts.py` | 41 |  |

#### `backend/app/core/sms.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `parse_twilio_webhook` | `backend/app/core/sms.py` | 515 |  |
| `parse_incoming_sms` | `backend/app/core/sms.py` | 536 |  |

#### `backend/app/core/time_config.py/` (8 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_all_timings` | `backend/app/core/time_config.py` | 351 |  |
| `is_during_sms_quiet_hours` | `backend/app/core/time_config.py` | 368 |  |
| `get_sms_quiet_hours_window` | `backend/app/core/time_config.py` | 414 |  |
| `convert_time` | `backend/app/core/time_config.py` | 423 |  |
| `get_access_token_expiry_in_hours` | `backend/app/core/time_config.py` | 445 |  |
| `get_refresh_token_expiry_in_hours` | `backend/app/core/time_config.py` | 452 |  |
| `get_loan_period_in_hours` | `backend/app/core/time_config.py` | 459 |  |
| `validate_timing_constraints` | `backend/app/core/time_config.py` | 466 |  |

#### `backend/app/core/timezone_utils.py/` (7 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_available_timezones` | `backend/app/core/timezone_utils.py` | 16 |  |
| `validate_timezone` | `backend/app/core/timezone_utils.py` | 21 |  |
| `local_to_utc` | `backend/app/core/timezone_utils.py` | 57 |  |
| `format_datetime_local` | `backend/app/core/timezone_utils.py` | 85 |  |
| `get_timezone_offset` | `backend/app/core/timezone_utils.py` | 106 |  |
| `get_branch_timezone` | `backend/app/core/timezone_utils.py` | 125 |  |
| `get_common_timezones` | `backend/app/core/timezone_utils.py` | 159 |  |

#### `backend/app/core/tracing.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `setup_tracing` | `backend/app/core/tracing.py` | 32 |  |
| `start_span` | `backend/app/core/tracing.py` | 296 |  |

#### `backend/app/core/urls_config.py/` (4 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_urls_by_pattern` | `backend/app/core/urls_config.py` | 498 |  |
| `build_url` | `backend/app/core/urls_config.py` | 519 |  |
| `print_config` | `backend/app/core/urls_config.py` | 536 |  |
| `init_url_config` | `backend/app/core/urls_config.py` | 585 |  |

#### `backend/app/core/websocket.py/` (3 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `broadcast` | `backend/app/core/websocket.py` | 281 |  |
| `active_connections` | `backend/app/core/websocket.py` | 348 |  |
| `unique_users` | `backend/app/core/websocket.py` | 352 |  |

#### `backend/app/domain/cataloging/` (24 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `update_record` | `backend/app/domain/cataloging/aggregates/bibliographic_record.py` | 145 |  |
| `available_copies` | `backend/app/domain/cataloging/aggregates/bibliographic_record.py` | 255 |  |
| `total_copies` | `backend/app/domain/cataloging/aggregates/bibliographic_record.py` | 263 |  |
| `aggregate_type` | `backend/app/domain/cataloging/events/cataloging_events.py` | 37 |  |
| `aggregate_id` | `backend/app/domain/cataloging/events/cataloging_events.py` | 41 |  |
| `aggregate_type` | `backend/app/domain/cataloging/events/cataloging_events.py` | 62 |  |
| `aggregate_id` | `backend/app/domain/cataloging/events/cataloging_events.py` | 66 |  |
| `aggregate_type` | `backend/app/domain/cataloging/events/cataloging_events.py` | 86 |  |
| `aggregate_id` | `backend/app/domain/cataloging/events/cataloging_events.py` | 90 |  |
| `aggregate_type` | `backend/app/domain/cataloging/events/cataloging_events.py` | 107 |  |
| `aggregate_id` | `backend/app/domain/cataloging/events/cataloging_events.py` | 111 |  |
| `aggregate_type` | `backend/app/domain/cataloging/events/cataloging_events.py` | 127 |  |
| `aggregate_id` | `backend/app/domain/cataloging/events/cataloging_events.py` | 131 |  |
| `find_by_title` | `backend/app/domain/cataloging/repositories/catalog_repository.py` | 29 |  |
| `find_by_author` | `backend/app/domain/cataloging/repositories/catalog_repository.py` | 34 |  |
| `find_by_subject` | `backend/app/domain/cataloging/repositories/catalog_repository.py` | 39 |  |
| `find_by_item_type` | `backend/app/domain/cataloging/repositories/catalog_repository.py` | 44 |  |
| `find_with_available_copies` | `backend/app/domain/cataloging/repositories/catalog_repository.py` | 51 |  |
| `find_by_copy_id` | `backend/app/domain/cataloging/repositories/catalog_repository.py` | 58 |  |
| `catalogue_new_item` | `backend/app/domain/cataloging/services/cataloging_domain_service.py` | 37 |  |
| `add_copy_to_record` | `backend/app/domain/cataloging/services/cataloging_domain_service.py` | 75 |  |
| `allocate_copy_for_hold` | `backend/app/domain/cataloging/services/cataloging_domain_service.py` | 109 |  |
| `release_copy_from_hold` | `backend/app/domain/cataloging/services/cataloging_domain_service.py` | 154 |  |
| `collect_events` | `backend/app/domain/cataloging/services/cataloging_domain_service.py` | 210 |  |

#### `backend/app/domain/circulation/` (48 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `mark_ready` | `backend/app/domain/circulation/aggregates/hold_request.py` | 76 |  |
| `mark_lost` | `backend/app/domain/circulation/aggregates/loan.py` | 165 |  |
| `mark_damaged` | `backend/app/domain/circulation/aggregates/loan.py` | 189 |  |
| `claims_returned` | `backend/app/domain/circulation/aggregates/loan.py` | 208 |  |
| `aggregate_type` | `backend/app/domain/circulation/events/circulation_events.py` | 35 |  |
| `aggregate_id` | `backend/app/domain/circulation/events/circulation_events.py` | 39 |  |
| `aggregate_type` | `backend/app/domain/circulation/events/circulation_events.py` | 58 |  |
| `aggregate_id` | `backend/app/domain/circulation/events/circulation_events.py` | 62 |  |
| `aggregate_type` | `backend/app/domain/circulation/events/circulation_events.py` | 79 |  |
| `aggregate_id` | `backend/app/domain/circulation/events/circulation_events.py` | 83 |  |
| `aggregate_type` | `backend/app/domain/circulation/events/circulation_events.py` | 100 |  |
| `aggregate_id` | `backend/app/domain/circulation/events/circulation_events.py` | 104 |  |
| `aggregate_type` | `backend/app/domain/circulation/events/circulation_events.py` | 122 |  |
| `aggregate_id` | `backend/app/domain/circulation/events/circulation_events.py` | 126 |  |
| `aggregate_type` | `backend/app/domain/circulation/events/circulation_events.py` | 142 |  |
| `aggregate_id` | `backend/app/domain/circulation/events/circulation_events.py` | 146 |  |
| `aggregate_type` | `backend/app/domain/circulation/events/circulation_events.py` | 162 |  |
| `aggregate_id` | `backend/app/domain/circulation/events/circulation_events.py` | 166 |  |
| `aggregate_type` | `backend/app/domain/circulation/events/circulation_events.py` | 186 |  |
| `aggregate_id` | `backend/app/domain/circulation/events/circulation_events.py` | 190 |  |
| `aggregate_type` | `backend/app/domain/circulation/events/circulation_events.py` | 208 |  |
| `aggregate_id` | `backend/app/domain/circulation/events/circulation_events.py` | 212 |  |
| `aggregate_type` | `backend/app/domain/circulation/events/circulation_events.py` | 227 |  |
| `aggregate_id` | `backend/app/domain/circulation/events/circulation_events.py` | 231 |  |
| `aggregate_type` | `backend/app/domain/circulation/events/circulation_events.py` | 247 |  |
| `aggregate_id` | `backend/app/domain/circulation/events/circulation_events.py` | 251 |  |
| `aggregate_type` | `backend/app/domain/circulation/events/circulation_events.py` | 267 |  |
| `aggregate_id` | `backend/app/domain/circulation/events/circulation_events.py` | 271 |  |
| `handle_hold_ready_notification` | `backend/app/domain/circulation/handlers/patron_notification_handlers.py` | 41 |  |
| `handle_hold_expired_notification` | `backend/app/domain/circulation/handlers/patron_notification_handlers.py` | 74 |  |
| `handle_overdue_notification` | `backend/app/domain/circulation/handlers/patron_notification_handlers.py` | 102 |  |
| `handle_fine_assessed_notification` | `backend/app/domain/circulation/handlers/patron_notification_handlers.py` | 133 |  |
| `handle_checkout_notification` | `backend/app/domain/circulation/handlers/patron_notification_handlers.py` | 168 |  |
| `handle_account_blocked_notification` | `backend/app/domain/circulation/handlers/patron_notification_handlers.py` | 195 |  |
| `handle_account_unblocked_notification` | `backend/app/domain/circulation/handlers/patron_notification_handlers.py` | 223 |  |
| `find_active_by_patron` | `backend/app/domain/circulation/repositories/hold_repository.py` | 18 |  |
| `find_active_by_patron` | `backend/app/domain/circulation/repositories/loan_repository.py` | 25 |  |
| `find_overdue` | `backend/app/domain/circulation/repositories/loan_repository.py` | 30 |  |
| `_record_checkout` | `backend/app/domain/circulation/sagas/loan_lifecycle_saga.py` | 92 | yes |
| `_cancel_checkout` | `backend/app/domain/circulation/sagas/loan_lifecycle_saga.py` | 101 | yes |
| `_update_catalog_checked_out` | `backend/app/domain/circulation/sagas/loan_lifecycle_saga.py` | 106 | yes |
| `_restore_catalog_availability` | `backend/app/domain/circulation/sagas/loan_lifecycle_saga.py` | 110 | yes |
| `_send_checkout_receipt` | `backend/app/domain/circulation/sagas/loan_lifecycle_saga.py` | 116 | yes |
| `is_terminal` | `backend/app/domain/circulation/sagas/loan_lifecycle_saga.py` | 210 |  |
| `get_required_actions` | `backend/app/domain/circulation/sagas/loan_lifecycle_saga.py` | 214 |  |
| `renew_loan` | `backend/app/domain/circulation/services/circulation_domain_service.py` | 119 |  |
| `collect_events` | `backend/app/domain/circulation/services/circulation_domain_service.py` | 188 |  |
| `duration` | `backend/app/domain/circulation/value_objects/circulation_types.py` | 44 |  |

#### `backend/app/domain/context_map.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_upstream_contexts` | `backend/app/domain/context_map.py` | 223 |  |
| `get_downstream_contexts` | `backend/app/domain/context_map.py` | 228 |  |

#### `backend/app/domain/event_wiring.py/` (11 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `wire_domain_events` | `backend/app/domain/event_wiring.py` | 51 |  |
| `_handle_overdue_for_finance` | `backend/app/domain/event_wiring.py` | 117 | yes |
| `_handle_lost_for_finance` | `backend/app/domain/event_wiring.py` | 126 | yes |
| `_handle_damaged_for_finance` | `backend/app/domain/event_wiring.py` | 135 | yes |
| `_handle_return_for_finance` | `backend/app/domain/event_wiring.py` | 143 | yes |
| `_handle_checkout_for_catalog` | `backend/app/domain/event_wiring.py` | 152 | yes |
| `_handle_return_for_catalog` | `backend/app/domain/event_wiring.py` | 161 | yes |
| `_handle_hold_expired_for_catalog` | `backend/app/domain/event_wiring.py` | 170 | yes |
| `_handle_account_blocked` | `backend/app/domain/event_wiring.py` | 179 | yes |
| `_handle_account_unblocked` | `backend/app/domain/event_wiring.py` | 188 | yes |
| `_handle_ebook_published_for_catalog` | `backend/app/domain/event_wiring.py` | 197 | yes |

#### `backend/app/domain/finance/` (27 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `can_checkout` | `backend/app/domain/finance/aggregates/patron_account.py` | 247 |  |
| `outstanding_balance` | `backend/app/domain/finance/aggregates/patron_account.py` | 252 |  |
| `aggregate_type` | `backend/app/domain/finance/events/finance_events.py` | 28 |  |
| `aggregate_id` | `backend/app/domain/finance/events/finance_events.py` | 32 |  |
| `aggregate_type` | `backend/app/domain/finance/events/finance_events.py` | 48 |  |
| `aggregate_id` | `backend/app/domain/finance/events/finance_events.py` | 52 |  |
| `aggregate_type` | `backend/app/domain/finance/events/finance_events.py` | 69 |  |
| `aggregate_id` | `backend/app/domain/finance/events/finance_events.py` | 73 |  |
| `aggregate_type` | `backend/app/domain/finance/events/finance_events.py` | 87 |  |
| `aggregate_id` | `backend/app/domain/finance/events/finance_events.py` | 91 |  |
| `aggregate_type` | `backend/app/domain/finance/events/finance_events.py` | 108 |  |
| `aggregate_id` | `backend/app/domain/finance/events/finance_events.py` | 112 |  |
| `aggregate_type` | `backend/app/domain/finance/events/finance_events.py` | 129 |  |
| `aggregate_id` | `backend/app/domain/finance/events/finance_events.py` | 133 |  |
| `aggregate_type` | `backend/app/domain/finance/events/finance_events.py` | 148 |  |
| `aggregate_id` | `backend/app/domain/finance/events/finance_events.py` | 152 |  |
| `aggregate_type` | `backend/app/domain/finance/events/finance_events.py` | 165 |  |
| `aggregate_id` | `backend/app/domain/finance/events/finance_events.py` | 169 |  |
| `aggregate_type` | `backend/app/domain/finance/events/finance_events.py` | 186 |  |
| `aggregate_id` | `backend/app/domain/finance/events/finance_events.py` | 190 |  |
| `aggregate_type` | `backend/app/domain/finance/events/finance_events.py` | 204 |  |
| `aggregate_id` | `backend/app/domain/finance/events/finance_events.py` | 208 |  |
| `find_blocked_accounts` | `backend/app/domain/finance/repositories/patron_account_repository.py` | 17 |  |
| `find_accounts_with_outstanding_fines` | `backend/app/domain/finance/repositories/patron_account_repository.py` | 22 |  |
| `assess_overdue_fine` | `backend/app/domain/finance/services/finance_domain_service.py` | 34 |  |
| `charge_lost_item` | `backend/app/domain/finance/services/finance_domain_service.py` | 67 |  |
| `check_can_checkout` | `backend/app/domain/finance/services/finance_domain_service.py` | 147 |  |

#### `backend/app/domain/governance/` (29 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `add_agenda_item` | `backend/app/domain/governance/aggregates/board_meeting.py` | 119 |  |
| `aggregate_type` | `backend/app/domain/governance/events/governance_events.py` | 30 |  |
| `aggregate_id` | `backend/app/domain/governance/events/governance_events.py` | 34 |  |
| `aggregate_type` | `backend/app/domain/governance/events/governance_events.py` | 48 |  |
| `aggregate_id` | `backend/app/domain/governance/events/governance_events.py` | 52 |  |
| `aggregate_type` | `backend/app/domain/governance/events/governance_events.py` | 65 |  |
| `aggregate_id` | `backend/app/domain/governance/events/governance_events.py` | 69 |  |
| `aggregate_type` | `backend/app/domain/governance/events/governance_events.py` | 87 |  |
| `aggregate_id` | `backend/app/domain/governance/events/governance_events.py` | 91 |  |
| `aggregate_type` | `backend/app/domain/governance/events/governance_events.py` | 104 |  |
| `aggregate_id` | `backend/app/domain/governance/events/governance_events.py` | 108 |  |
| `aggregate_type` | `backend/app/domain/governance/events/governance_events.py` | 124 |  |
| `aggregate_id` | `backend/app/domain/governance/events/governance_events.py` | 128 |  |
| `aggregate_type` | `backend/app/domain/governance/events/governance_events.py` | 141 |  |
| `aggregate_id` | `backend/app/domain/governance/events/governance_events.py` | 145 |  |
| `aggregate_type` | `backend/app/domain/governance/events/governance_events.py` | 158 |  |
| `aggregate_id` | `backend/app/domain/governance/events/governance_events.py` | 162 |  |
| `find_by_status` | `backend/app/domain/governance/repositories/governance_repository.py` | 24 |  |
| `find_upcoming` | `backend/app/domain/governance/repositories/governance_repository.py` | 29 |  |
| `find_by_date_range` | `backend/app/domain/governance/repositories/governance_repository.py` | 34 |  |
| `find_by_meeting` | `backend/app/domain/governance/repositories/governance_repository.py` | 49 |  |
| `find_by_status` | `backend/app/domain/governance/repositories/governance_repository.py` | 54 |  |
| `find_by_proposer` | `backend/app/domain/governance/repositories/governance_repository.py` | 59 |  |
| `convene_meeting` | `backend/app/domain/governance/services/governance_domain_service.py` | 66 |  |
| `adjourn_meeting` | `backend/app/domain/governance/services/governance_domain_service.py` | 88 |  |
| `propose_motion` | `backend/app/domain/governance/services/governance_domain_service.py` | 102 |  |
| `second_motion` | `backend/app/domain/governance/services/governance_domain_service.py` | 142 |  |
| `conduct_vote` | `backend/app/domain/governance/services/governance_domain_service.py` | 157 |  |
| `collect_events` | `backend/app/domain/governance/services/governance_domain_service.py` | 204 |  |

#### `backend/app/domain/makerspaces/` (22 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `confirm` | `backend/app/domain/makerspaces/aggregates/equipment_booking.py` | 89 |  |
| `aggregate_type` | `backend/app/domain/makerspaces/events/makerspace_events.py` | 33 |  |
| `aggregate_id` | `backend/app/domain/makerspaces/events/makerspace_events.py` | 37 |  |
| `aggregate_type` | `backend/app/domain/makerspaces/events/makerspace_events.py` | 49 |  |
| `aggregate_id` | `backend/app/domain/makerspaces/events/makerspace_events.py` | 53 |  |
| `aggregate_type` | `backend/app/domain/makerspaces/events/makerspace_events.py` | 66 |  |
| `aggregate_id` | `backend/app/domain/makerspaces/events/makerspace_events.py` | 70 |  |
| `aggregate_type` | `backend/app/domain/makerspaces/events/makerspace_events.py` | 82 |  |
| `aggregate_id` | `backend/app/domain/makerspaces/events/makerspace_events.py` | 86 |  |
| `aggregate_type` | `backend/app/domain/makerspaces/events/makerspace_events.py` | 104 |  |
| `aggregate_id` | `backend/app/domain/makerspaces/events/makerspace_events.py` | 108 |  |
| `aggregate_type` | `backend/app/domain/makerspaces/events/makerspace_events.py` | 122 |  |
| `aggregate_id` | `backend/app/domain/makerspaces/events/makerspace_events.py` | 126 |  |
| `aggregate_type` | `backend/app/domain/makerspaces/events/makerspace_events.py` | 143 |  |
| `aggregate_id` | `backend/app/domain/makerspaces/events/makerspace_events.py` | 147 |  |
| `find_by_equipment` | `backend/app/domain/makerspaces/repositories/booking_repository.py` | 24 |  |
| `find_by_patron` | `backend/app/domain/makerspaces/repositories/booking_repository.py` | 33 |  |
| `book_equipment` | `backend/app/domain/makerspaces/services/makerspace_domain_service.py` | 37 |  |
| `verify_certification` | `backend/app/domain/makerspaces/services/makerspace_domain_service.py` | 81 |  |
| `collect_events` | `backend/app/domain/makerspaces/services/makerspace_domain_service.py` | 94 |  |
| `duration_minutes` | `backend/app/domain/makerspaces/value_objects/makerspace_types.py` | 70 |  |
| `overlaps` | `backend/app/domain/makerspaces/value_objects/makerspace_types.py` | 75 |  |

#### `backend/app/domain/publishing/` (25 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `withdraw` | `backend/app/domain/publishing/aggregates/ebook_submission.py` | 148 |  |
| `aggregate_type` | `backend/app/domain/publishing/events/publishing_events.py` | 31 |  |
| `aggregate_id` | `backend/app/domain/publishing/events/publishing_events.py` | 35 |  |
| `aggregate_type` | `backend/app/domain/publishing/events/publishing_events.py` | 50 |  |
| `aggregate_id` | `backend/app/domain/publishing/events/publishing_events.py` | 54 |  |
| `aggregate_type` | `backend/app/domain/publishing/events/publishing_events.py` | 68 |  |
| `aggregate_id` | `backend/app/domain/publishing/events/publishing_events.py` | 72 |  |
| `aggregate_type` | `backend/app/domain/publishing/events/publishing_events.py` | 85 |  |
| `aggregate_id` | `backend/app/domain/publishing/events/publishing_events.py` | 89 |  |
| `aggregate_type` | `backend/app/domain/publishing/events/publishing_events.py` | 107 |  |
| `aggregate_id` | `backend/app/domain/publishing/events/publishing_events.py` | 111 |  |
| `aggregate_type` | `backend/app/domain/publishing/events/publishing_events.py` | 126 |  |
| `aggregate_id` | `backend/app/domain/publishing/events/publishing_events.py` | 130 |  |
| `aggregate_type` | `backend/app/domain/publishing/events/publishing_events.py` | 146 |  |
| `aggregate_id` | `backend/app/domain/publishing/events/publishing_events.py` | 150 |  |
| `find_by_author` | `backend/app/domain/publishing/repositories/publishing_repository.py` | 22 |  |
| `find_by_status` | `backend/app/domain/publishing/repositories/publishing_repository.py` | 27 |  |
| `find_published_by_author` | `backend/app/domain/publishing/repositories/publishing_repository.py` | 34 |  |
| `find_by_verification_status` | `backend/app/domain/publishing/repositories/publishing_repository.py` | 58 |  |
| `find_with_pending_payouts` | `backend/app/domain/publishing/repositories/publishing_repository.py` | 65 |  |
| `submit_ebook` | `backend/app/domain/publishing/services/publishing_domain_service.py` | 43 |  |
| `review_submission` | `backend/app/domain/publishing/services/publishing_domain_service.py` | 74 |  |
| `publish_ebook` | `backend/app/domain/publishing/services/publishing_domain_service.py` | 108 |  |
| `calculate_royalty` | `backend/app/domain/publishing/services/publishing_domain_service.py` | 133 |  |
| `collect_events` | `backend/app/domain/publishing/services/publishing_domain_service.py` | 172 |  |

#### `backend/app/domain/shared/` (17 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `event_type` | `backend/app/domain/shared/events/base.py` | 42 |  |
| `event_id` | `backend/app/domain/shared/events/base.py` | 46 |  |
| `aggregate_type` | `backend/app/domain/shared/events/base.py` | 54 |  |
| `aggregate_id` | `backend/app/domain/shared/events/base.py` | 59 |  |
| `all_types` | `backend/app/domain/shared/events/registry.py` | 31 |  |
| `version` | `backend/app/domain/shared/interfaces/aggregate.py` | 47 |  |
| `uncommitted_events` | `backend/app/domain/shared/interfaces/aggregate.py` | 51 |  |
| `from_events` | `backend/app/domain/shared/interfaces/aggregate.py` | 76 |  |
| `get_events` | `backend/app/domain/shared/interfaces/repository.py` | 44 |  |
| `append_events` | `backend/app/domain/shared/interfaces/repository.py` | 49 |  |
| `from_string` | `backend/app/domain/shared/value_objects/base.py` | 35 |  |
| `from_int` | `backend/app/domain/shared/value_objects/base.py` | 39 |  |
| `subtract` | `backend/app/domain/shared/value_objects/base.py` | 78 |  |
| `multiply` | `backend/app/domain/shared/value_objects/base.py` | 82 |  |
| `is_positive` | `backend/app/domain/shared/value_objects/base.py` | 85 |  |
| `days` | `backend/app/domain/shared/value_objects/base.py` | 113 |  |
| `overlaps` | `backend/app/domain/shared/value_objects/base.py` | 119 |  |

#### `backend/app/infrastructure/anti_corruption/` (11 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `export_record` | `backend/app/infrastructure/anti_corruption/marc/marc_acl.py` | 156 |  |
| `translate_z3950_result` | `backend/app/infrastructure/anti_corruption/marc/marc_acl.py` | 245 |  |
| `parse_checkout_request` | `backend/app/infrastructure/anti_corruption/sip2/sip2_acl.py` | 126 |  |
| `parse_checkin_request` | `backend/app/infrastructure/anti_corruption/sip2/sip2_acl.py` | 167 |  |
| `build_checkin_response` | `backend/app/infrastructure/anti_corruption/sip2/sip2_acl.py` | 178 |  |
| `build_patron_info_response` | `backend/app/infrastructure/anti_corruption/sip2/sip2_acl.py` | 199 |  |
| `complete_oauth` | `backend/app/infrastructure/anti_corruption/stripe/stripe_acl.py` | 146 |  |
| `translate_webhook_event` | `backend/app/infrastructure/anti_corruption/stripe/stripe_acl.py` | 170 |  |
| `_translate_transfer_created` | `backend/app/infrastructure/anti_corruption/stripe/stripe_acl.py` | 189 | yes |
| `_translate_transfer_failed` | `backend/app/infrastructure/anti_corruption/stripe/stripe_acl.py` | 197 | yes |
| `_translate_account_updated` | `backend/app/infrastructure/anti_corruption/stripe/stripe_acl.py` | 205 | yes |

#### `backend/app/infrastructure/event_store/` (19 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `aggregate_type` | `backend/app/infrastructure/event_store/notification_events.py` | 35 |  |
| `aggregate_id` | `backend/app/infrastructure/event_store/notification_events.py` | 39 |  |
| `aggregate_type` | `backend/app/infrastructure/event_store/notification_events.py` | 59 |  |
| `aggregate_id` | `backend/app/infrastructure/event_store/notification_events.py` | 63 |  |
| `aggregate_type` | `backend/app/infrastructure/event_store/notification_events.py` | 80 |  |
| `aggregate_id` | `backend/app/infrastructure/event_store/notification_events.py` | 84 |  |
| `aggregate_type` | `backend/app/infrastructure/event_store/notification_events.py` | 104 |  |
| `aggregate_id` | `backend/app/infrastructure/event_store/notification_events.py` | 108 |  |
| `aggregate_type` | `backend/app/infrastructure/event_store/notification_events.py` | 124 |  |
| `aggregate_id` | `backend/app/infrastructure/event_store/notification_events.py` | 128 |  |
| `aggregate_type` | `backend/app/infrastructure/event_store/notification_events.py` | 148 |  |
| `aggregate_id` | `backend/app/infrastructure/event_store/notification_events.py` | 152 |  |
| `aggregate_type` | `backend/app/infrastructure/event_store/notification_events.py` | 172 |  |
| `aggregate_id` | `backend/app/infrastructure/event_store/notification_events.py` | 176 |  |
| `_forward_to_websocket` | `backend/app/infrastructure/event_store/notification_subscriber.py` | 22 | yes |
| `load_events` | `backend/app/infrastructure/event_store/store.py` | 113 |  |
| `load_events_by_type` | `backend/app/infrastructure/event_store/store.py` | 132 |  |
| `load_all_events_for_aggregate_type` | `backend/app/infrastructure/event_store/store.py` | 149 |  |
| `subscribe_all` | `backend/app/infrastructure/event_store/store.py` | 186 |  |

#### `backend/app/infrastructure/message_bus/` (6 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `register_command_handler` | `backend/app/infrastructure/message_bus/bus.py` | 48 |  |
| `handle_command` | `backend/app/infrastructure/message_bus/bus.py` | 71 |  |
| `publish_events` | `backend/app/infrastructure/message_bus/bus.py` | 118 |  |
| `get_registered_commands` | `backend/app/infrastructure/message_bus/bus.py` | 123 |  |
| `get_registered_events` | `backend/app/infrastructure/message_bus/bus.py` | 127 |  |
| `command_type` | `backend/app/infrastructure/message_bus/commands.py` | 32 |  |

#### `backend/app/infrastructure/migration/` (7 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_events` | `backend/app/infrastructure/migration/bridge_repository.py` | 107 |  |
| `append_events` | `backend/app/infrastructure/migration/bridge_repository.py` | 111 |  |
| `find_active_by_patron` | `backend/app/infrastructure/migration/bridge_repository.py` | 117 |  |
| `find_overdue` | `backend/app/infrastructure/migration/bridge_repository.py` | 128 |  |
| `get_events` | `backend/app/infrastructure/migration/bridge_repository.py` | 241 |  |
| `append_events` | `backend/app/infrastructure/migration/bridge_repository.py` | 244 |  |
| `find_active_by_patron` | `backend/app/infrastructure/migration/bridge_repository.py` | 249 |  |

#### `backend/app/main.py/` (4 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `api_error_handler` | `backend/app/main.py` | 63 |  |
| `http_exception_handler` | `backend/app/main.py` | 88 |  |
| `validation_exception_handler` | `backend/app/main.py` | 105 |  |
| `unhandled_exception_handler` | `backend/app/main.py` | 133 |  |

#### `backend/app/middleware/caching_headers.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `dispatch` | `backend/app/middleware/caching_headers.py` | 126 |  |

#### `backend/app/middleware/endpoint_tracker.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_orphaned_endpoints` | `backend/app/middleware/endpoint_tracker.py` | 173 |  |
| `dispatch` | `backend/app/middleware/endpoint_tracker.py` | 251 |  |

#### `backend/app/middleware/logging_middleware.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `dispatch` | `backend/app/middleware/logging_middleware.py` | 281 |  |
| `receive` | `backend/app/middleware/logging_middleware.py` | 335 |  |

#### `backend/app/middleware/memory_profiler.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `dispatch` | `backend/app/middleware/memory_profiler.py` | 39 |  |

#### `backend/app/middleware/performance_middleware.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `dispatch` | `backend/app/middleware/performance_middleware.py` | 36 |  |

#### `backend/app/middleware/pii_filter.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `pii_filtered` | `backend/app/middleware/pii_filter.py` | 52 |  |
| `wrapper` | `backend/app/middleware/pii_filter.py` | 60 |  |

#### `backend/app/middleware/query_counter.py/` (4 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_query_count` | `backend/app/middleware/query_counter.py` | 42 |  |
| `install_query_counter_hook` | `backend/app/middleware/query_counter.py` | 47 |  |
| `_on_execute` | `backend/app/middleware/query_counter.py` | 61 | yes |
| `dispatch` | `backend/app/middleware/query_counter.py` | 83 |  |

#### `backend/app/middleware/rate_limit_middleware.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `dispatch` | `backend/app/middleware/rate_limit_middleware.py` | 94 |  |

#### `backend/app/middleware/security_headers.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `dispatch` | `backend/app/middleware/security_headers.py` | 79 |  |

#### `backend/app/middleware/tracing_middleware.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `dispatch` | `backend/app/middleware/tracing_middleware.py` | 22 |  |

#### `backend/app/models/acquisition.py/` (9 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `validate_status_transition` | `backend/app/models/acquisition.py` | 77 |  |
| `validate_encumbered_amount` | `backend/app/models/acquisition.py` | 88 |  |
| `validate_spent_amount` | `backend/app/models/acquisition.py` | 98 |  |
| `available_amount` | `backend/app/models/acquisition.py` | 108 |  |
| `vendor_name` | `backend/app/models/acquisition.py` | 227 |  |
| `fund_name` | `backend/app/models/acquisition.py` | 231 |  |
| `total_items` | `backend/app/models/acquisition.py` | 235 |  |
| `line_total` | `backend/app/models/acquisition.py` | 273 |  |
| `is_fully_received` | `backend/app/models/acquisition.py` | 277 |  |

#### `backend/app/models/announcements.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `is_currently_active` | `backend/app/models/announcements.py` | 79 |  |

#### `backend/app/models/bibframe.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `full_uri` | `backend/app/models/bibframe.py` | 692 |  |

#### `backend/app/models/card_application.py/` (4 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `full_name` | `backend/app/models/card_application.py` | 90 |  |
| `is_pending` | `backend/app/models/card_application.py` | 95 |  |
| `is_approved` | `backend/app/models/card_application.py` | 100 |  |
| `is_denied` | `backend/app/models/card_application.py` | 105 |  |

#### `backend/app/models/cipa_compliance.py/` (3 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `duration_minutes` | `backend/app/models/cipa_compliance.py` | 198 |  |
| `duration_minutes` | `backend/app/models/cipa_compliance.py` | 293 |  |
| `is_overtime` | `backend/app/models/cipa_compliance.py` | 302 |  |

#### `backend/app/models/database_subscription.py/` (3 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `is_expiring_soon` | `backend/app/models/database_subscription.py` | 298 |  |
| `days_until_expiry` | `backend/app/models/database_subscription.py` | 306 |  |
| `cost_per_use` | `backend/app/models/database_subscription.py` | 385 |  |

#### `backend/app/models/embeddings.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `progress_percent` | `backend/app/models/embeddings.py` | 279 |  |

#### `backend/app/models/equipment.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `needs_maintenance` | `backend/app/models/equipment.py` | 220 |  |
| `total_cost` | `backend/app/models/equipment.py` | 465 |  |

#### `backend/app/models/fine.py/` (3 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `balance` | `backend/app/models/fine.py` | 77 |  |
| `remaining_balance` | `backend/app/models/fine.py` | 206 |  |
| `progress_percentage` | `backend/app/models/fine.py` | 210 |  |

#### `backend/app/models/import_job.py/` (3 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `progress_percent` | `backend/app/models/import_job.py` | 134 |  |
| `error_percent` | `backend/app/models/import_job.py` | 140 |  |
| `is_complete` | `backend/app/models/import_job.py` | 146 |  |

#### `backend/app/models/indie_author.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `available_copies` | `backend/app/models/indie_author.py` | 299 |  |
| `can_delete_review` | `backend/app/models/indie_author.py` | 407 |  |

#### `backend/app/models/marketing.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `is_confirmed` | `backend/app/models/marketing.py` | 187 |  |

#### `backend/app/models/mixins.py/` (12 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `created_at` | `backend/app/models/mixins.py` | 11 |  |
| `updated_at` | `backend/app/models/mixins.py` | 15 |  |
| `_touch_updated_at` | `backend/app/models/mixins.py` | 29 | yes |
| `created_by_id` | `backend/app/models/mixins.py` | 37 |  |
| `created_by` | `backend/app/models/mixins.py` | 41 |  |
| `is_deleted` | `backend/app/models/mixins.py` | 49 |  |
| `deleted_at` | `backend/app/models/mixins.py` | 53 |  |
| `deleted_by_user_id` | `backend/app/models/mixins.py` | 57 |  |
| `deletion_reason` | `backend/app/models/mixins.py` | 65 |  |
| `soft_delete` | `backend/app/models/mixins.py` | 68 |  |
| `restore` | `backend/app/models/mixins.py` | 75 |  |
| `is_soft_deleted` | `backend/app/models/mixins.py` | 82 |  |

#### `backend/app/models/multi_branch.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `full_address` | `backend/app/models/multi_branch.py` | 397 |  |

#### `backend/app/models/patron_merge_audit.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `total_items_transferred` | `backend/app/models/patron_merge_audit.py` | 120 |  |

#### `backend/app/models/print.py/` (6 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `total_pages` | `backend/app/models/print.py` | 192 |  |
| `is_held` | `backend/app/models/print.py` | 197 |  |
| `ready_for_release` | `backend/app/models/print.py` | 202 |  |
| `needs_maintenance_alert` | `backend/app/models/print.py` | 270 |  |
| `pages_remaining` | `backend/app/models/print.py` | 391 |  |
| `budget_remaining` | `backend/app/models/print.py` | 395 |  |

#### `backend/app/models/print_notice.py/` (3 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `total_cost` | `backend/app/models/print_notice.py` | 164 |  |
| `full_address` | `backend/app/models/print_notice.py` | 169 |  |
| `total_cost` | `backend/app/models/print_notice.py` | 249 |  |

#### `backend/app/models/pto.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `number_of_days` | `backend/app/models/pto.py` | 101 |  |

#### `backend/app/models/public_records_request.py/` (3 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `is_overdue` | `backend/app/models/public_records_request.py` | 272 |  |
| `days_until_deadline` | `backend/app/models/public_records_request.py` | 284 |  |
| `effective_deadline` | `backend/app/models/public_records_request.py` | 290 |  |

#### `backend/app/models/purchase_request.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `patron_name` | `backend/app/models/purchase_request.py` | 107 |  |
| `reviewer_name` | `backend/app/models/purchase_request.py` | 111 |  |

#### `backend/app/models/reading.py/` (4 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `level` | `backend/app/models/reading.py` | 92 |  |
| `xp_to_next_level` | `backend/app/models/reading.py` | 97 |  |
| `remaining_quantity` | `backend/app/models/reading.py` | 786 |  |
| `is_available_now` | `backend/app/models/reading.py` | 793 |  |

#### `backend/app/models/release_tracker.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `follower_count` | `backend/app/models/release_tracker.py` | 77 |  |
| `author_name` | `backend/app/models/release_tracker.py` | 146 |  |

#### `backend/app/models/streaming.py/` (3 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `remaining_amount` | `backend/app/models/streaming.py` | 110 |  |
| `remaining_checkouts` | `backend/app/models/streaming.py` | 115 |  |
| `remaining_checkouts` | `backend/app/models/streaming.py` | 150 |  |

#### `backend/app/models/user.py/` (10 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `full_name` | `backend/app/models/user.py` | 367 |  |
| `reading_minutes_balance` | `backend/app/models/user.py` | 371 |  |
| `age` | `backend/app/models/user.py` | 376 |  |
| `is_minor` | `backend/app/models/user.py` | 387 |  |
| `requires_parental_consent` | `backend/app/models/user.py` | 395 |  |
| `is_deceased` | `backend/app/models/user.py` | 434 |  |
| `is_suspended` | `backend/app/models/user.py` | 439 |  |
| `is_blocked` | `backend/app/models/user.py` | 444 |  |
| `can_access_account` | `backend/app/models/user.py` | 465 |  |
| `can_circulate` | `backend/app/models/user.py` | 478 |  |

#### `backend/app/schemas/attendance.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `validate_age_range` | `backend/app/schemas/attendance.py` | 128 |  |
| `validate_age_range` | `backend/app/schemas/attendance.py` | 152 |  |

#### `backend/app/schemas/bibframe.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `validate_isbn_13` | `backend/app/schemas/bibframe.py` | 336 |  |

#### `backend/app/schemas/book_challenge.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `validate_reason` | `backend/app/schemas/book_challenge.py` | 52 |  |

#### `backend/app/schemas/book_drop.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `validate_days` | `backend/app/schemas/book_drop.py` | 53 |  |

#### `backend/app/schemas/cannabis_strain.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `must_be_true` | `backend/app/schemas/cannabis_strain.py` | 52 |  |

#### `backend/app/schemas/card_application.py/` (3 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `validate_id_last4` | `backend/app/schemas/card_application.py` | 37 |  |
| `validate_status` | `backend/app/schemas/card_application.py` | 51 |  |
| `validate_denial_reason` | `backend/app/schemas/card_application.py` | 58 |  |

#### `backend/app/schemas/database_subscription.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `end_after_start` | `backend/app/schemas/database_subscription.py` | 261 |  |

#### `backend/app/schemas/emergency_routing.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `end_after_start` | `backend/app/schemas/emergency_routing.py` | 145 |  |

#### `backend/app/schemas/equipment.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `validate_signature` | `backend/app/schemas/equipment.py` | 233 |  |
| `validate_dates` | `backend/app/schemas/equipment.py` | 385 |  |

#### `backend/app/schemas/event.py/` (6 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `validate_start_time_tz` | `backend/app/schemas/event.py` | 39 |  |
| `validate_end_time_tz` | `backend/app/schemas/event.py` | 44 |  |
| `validate_times` | `backend/app/schemas/event.py` | 50 |  |
| `validate_start_time_tz` | `backend/app/schemas/event.py` | 90 |  |
| `validate_end_time_tz` | `backend/app/schemas/event.py` | 97 |  |
| `validate_times` | `backend/app/schemas/event.py` | 103 |  |

#### `backend/app/schemas/event_marketing.py/` (3 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `validate_channels` | `backend/app/schemas/event_marketing.py` | 30 |  |
| `validate_size` | `backend/app/schemas/event_marketing.py` | 136 |  |
| `validate_format` | `backend/app/schemas/event_marketing.py` | 180 |  |

#### `backend/app/schemas/event_registration.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `validate_phone` | `backend/app/schemas/event_registration.py` | 14 |  |

#### `backend/app/schemas/event_review.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `validate_comment` | `backend/app/schemas/event_review.py` | 23 |  |

#### `backend/app/schemas/gamification.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `xp_for_next_level` | `backend/app/schemas/gamification.py` | 226 |  |

#### `backend/app/schemas/home_delivery.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `validate_status` | `backend/app/schemas/home_delivery.py` | 43 |  |

#### `backend/app/schemas/household.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `validate_decline_reason` | `backend/app/schemas/household.py` | 40 |  |

#### `backend/app/schemas/indie_author.py/` (10 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `calculate_issn_check_digit` | `backend/app/schemas/indie_author.py` | 182 |  |
| `validate_issn` | `backend/app/schemas/indie_author.py` | 212 |  |
| `format_issn` | `backend/app/schemas/indie_author.py` | 272 |  |
| `issn_to_ean` | `backend/app/schemas/indie_author.py` | 288 |  |
| `must_accept_agreement` | `backend/app/schemas/indie_author.py` | 344 |  |
| `valid_decision` | `backend/app/schemas/indie_author.py` | 403 |  |
| `validate_isbn_field` | `backend/app/schemas/indie_author.py` | 427 |  |
| `validate_isbn_field` | `backend/app/schemas/indie_author.py` | 452 |  |
| `rejection_needs_reason` | `backend/app/schemas/indie_author.py` | 544 |  |
| `must_confirm` | `backend/app/schemas/indie_author.py` | 908 |  |

#### `backend/app/schemas/law_enforcement_request.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `validate_request_type` | `backend/app/schemas/law_enforcement_request.py` | 58 |  |

#### `backend/app/schemas/learning.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `coerce_prerequisite_ids` | `backend/app/schemas/learning.py` | 169 |  |

#### `backend/app/schemas/legal.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `validate_contact` | `backend/app/schemas/legal.py` | 711 |  |

#### `backend/app/schemas/makerspace.py/` (5 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `validate_days` | `backend/app/schemas/makerspace.py` | 66 |  |
| `validate_times` | `backend/app/schemas/makerspace.py` | 262 |  |
| `validate_times` | `backend/app/schemas/makerspace.py` | 285 |  |
| `validate_incident_date` | `backend/app/schemas/makerspace.py` | 621 |  |
| `validate_times` | `backend/app/schemas/makerspace.py` | 1166 |  |

#### `backend/app/schemas/outreach.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `validate_refund_amount` | `backend/app/schemas/outreach.py` | 246 |  |
| `validate_has_entries` | `backend/app/schemas/outreach.py` | 689 |  |

#### `backend/app/schemas/overdrive.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `computed_status` | `backend/app/schemas/overdrive.py` | 120 |  |

#### `backend/app/schemas/reading_programs.py/` (3 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `validate_dates` | `backend/app/schemas/reading_programs.py` | 143 |  |
| `validate_period_dates` | `backend/app/schemas/reading_programs.py` | 438 |  |
| `validate_limit` | `backend/app/schemas/reading_programs.py` | 547 |  |

#### `backend/app/schemas/rfid.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `validate_tag_id` | `backend/app/schemas/rfid.py` | 96 |  |

#### `backend/app/schemas/room.py/` (4 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `validate_room_type` | `backend/app/schemas/room.py` | 99 |  |
| `validate_duration_range` | `backend/app/schemas/room.py` | 106 |  |
| `validate_room_type` | `backend/app/schemas/room.py` | 140 |  |
| `validate_recurring` | `backend/app/schemas/room.py` | 231 |  |

#### `backend/app/schemas/tech_booking.py/` (3 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `validate_topic` | `backend/app/schemas/tech_booking.py` | 88 |  |
| `validate_skill_level` | `backend/app/schemas/tech_booking.py` | 102 |  |
| `validate_end_time` | `backend/app/schemas/tech_booking.py` | 110 |  |

#### `backend/app/schemas/teen_volunteer.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `validate_age` | `backend/app/schemas/teen_volunteer.py` | 93 |  |

#### `backend/app/schemas/user.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `validate_email_allow_test` | `backend/app/schemas/user.py` | 20 |  |
| `validate_email_or_username` | `backend/app/schemas/user.py` | 103 |  |

#### `backend/app/services/account_jobs.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `process_child_to_adult_transitions` | `backend/app/services/account_jobs.py` | 26 |  |
| `process_expired_suspensions` | `backend/app/services/account_jobs.py` | 381 |  |

#### `backend/app/services/address_service.py/` (4 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `format_for_mail` | `backend/app/services/address_service.py` | 112 |  |
| `format_single_line` | `backend/app/services/address_service.py` | 121 |  |
| `format_for_envelope` | `backend/app/services/address_service.py` | 328 |  |
| `parse_single_line_address` | `backend/app/services/address_service.py` | 367 |  |

#### `backend/app/services/autocomplete_service_cached.py/` (3 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `suggest_titles` | `backend/app/services/autocomplete_service_cached.py` | 134 |  |
| `suggest_with_authors` | `backend/app/services/autocomplete_service_cached.py` | 161 |  |
| `get_cached_autocomplete_service` | `backend/app/services/autocomplete_service_cached.py` | 210 |  |

#### `backend/app/services/autocomplete_service_optimized.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_optimized_autocomplete_service` | `backend/app/services/autocomplete_service_optimized.py` | 253 |  |

#### `backend/app/services/barcode_service.py/` (8 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `validate_codabar` | `backend/app/services/barcode_service.py` | 71 |  |
| `validate_code_39` | `backend/app/services/barcode_service.py` | 191 |  |
| `validate_code_128` | `backend/app/services/barcode_service.py` | 290 |  |
| `validate_interleaved_2_of_5` | `backend/app/services/barcode_service.py` | 341 |  |
| `generate_check_digit_codabar` | `backend/app/services/barcode_service.py` | 520 |  |
| `generate_check_digit_code_39` | `backend/app/services/barcode_service.py` | 543 |  |
| `generate_check_digit_mod_10` | `backend/app/services/barcode_service.py` | 561 |  |
| `validate_barcode` | `backend/app/services/barcode_service.py` | 584 |  |

#### `backend/app/services/batch_checkin_service.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `process_with_sorting` | `backend/app/services/batch_checkin_service.py` | 210 |  |

#### `backend/app/services/bibframe_rdf_service.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `stream_jsonld_export` | `backend/app/services/bibframe_rdf_service.py` | 1027 |  |
| `stream_turtle_export` | `backend/app/services/bibframe_rdf_service.py` | 1096 |  |

#### `backend/app/services/board_audit_service.py/` (16 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `log_meeting_created` | `backend/app/services/board_audit_service.py` | 67 |  |
| `log_meeting_updated` | `backend/app/services/board_audit_service.py` | 89 |  |
| `log_meeting_cancelled` | `backend/app/services/board_audit_service.py` | 116 |  |
| `log_minutes_approved` | `backend/app/services/board_audit_service.py` | 138 |  |
| `log_vote_created` | `backend/app/services/board_audit_service.py` | 161 |  |
| `log_vote_opened` | `backend/app/services/board_audit_service.py` | 184 |  |
| `log_vote_closed` | `backend/app/services/board_audit_service.py` | 206 |  |
| `log_vote_cast` | `backend/app/services/board_audit_service.py` | 237 |  |
| `log_motion_created` | `backend/app/services/board_audit_service.py` | 261 |  |
| `log_motion_seconded` | `backend/app/services/board_audit_service.py` | 285 |  |
| `log_document_published` | `backend/app/services/board_audit_service.py` | 308 |  |
| `log_action_item_created` | `backend/app/services/board_audit_service.py` | 331 |  |
| `log_action_item_status_changed` | `backend/app/services/board_audit_service.py` | 355 |  |
| `log_board_member_created` | `backend/app/services/board_audit_service.py` | 379 |  |
| `log_committee_created` | `backend/app/services/board_audit_service.py` | 401 |  |
| `log_strategic_goal_created` | `backend/app/services/board_audit_service.py` | 423 |  |

#### `backend/app/services/board_report_email_service.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `send_scheduled_report` | `backend/app/services/board_report_email_service.py` | 167 |  |

#### `backend/app/services/board_report_scheduler.py/` (5 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `_execute_report_generation` | `backend/app/services/board_report_scheduler.py` | 130 | yes |
| `add_schedule` | `backend/app/services/board_report_scheduler.py` | 253 |  |
| `remove_schedule` | `backend/app/services/board_report_scheduler.py` | 261 |  |
| `register_with_unified_scheduler` | `backend/app/services/board_report_scheduler.py` | 270 |  |
| `get_board_report_scheduler` | `backend/app/services/board_report_scheduler.py` | 289 |  |

#### `backend/app/services/board_report_service.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_schedule_next_run` | `backend/app/services/board_report_service.py` | 474 |  |

#### `backend/app/services/board_service.py/` (6 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `update_meeting` | `backend/app/services/board_service.py` | 98 |  |
| `cancel_meeting` | `backend/app/services/board_service.py` | 130 |  |
| `add_agenda_item` | `backend/app/services/board_service.py` | 160 |  |
| `create_minutes` | `backend/app/services/board_service.py` | 202 |  |
| `approve_minutes` | `backend/app/services/board_service.py` | 261 |  |
| `create_action_item` | `backend/app/services/board_service.py` | 331 |  |

#### `backend/app/services/book_club_patron_service.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `list_chat_messages` | `backend/app/services/book_club_patron_service.py` | 103 |  |

#### `backend/app/services/book_club_service.py/` (3 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `remove_book_club_member` | `backend/app/services/book_club_service.py` | 134 |  |
| `cancel_group_hold` | `backend/app/services/book_club_service.py` | 447 |  |
| `track_book_club_pick` | `backend/app/services/book_club_service.py` | 635 |  |

#### `backend/app/services/book_drop_service.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_book_drop_by_code` | `backend/app/services/book_drop_service.py` | 95 |  |

#### `backend/app/services/branch_reporting_service.py/` (4 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_region_statistics` | `backend/app/services/branch_reporting_service.py` | 565 |  |
| `get_item_availability_by_branch` | `backend/app/services/branch_reporting_service.py` | 687 |  |
| `get_branch_statistics` | `backend/app/services/branch_reporting_service.py` | 734 |  |
| `list_branch_statistics` | `backend/app/services/branch_reporting_service.py` | 752 |  |

#### `backend/app/services/branch_service.py/` (7 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_effective_setting` | `backend/app/services/branch_service.py` | 554 |  |
| `set_setting_override` | `backend/app/services/branch_service.py` | 629 |  |
| `update_item_location` | `backend/app/services/branch_service.py` | 763 |  |
| `assign_staff_to_branch` | `backend/app/services/branch_service.py` | 832 |  |
| `get_branch_staff` | `backend/app/services/branch_service.py` | 851 |  |
| `set_patron_home_branch` | `backend/app/services/branch_service.py` | 865 |  |
| `get_branch_patrons` | `backend/app/services/branch_service.py` | 890 |  |

#### `backend/app/services/bulk_operations_service.py/` (3 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `bulk_block_patrons` | `backend/app/services/bulk_operations_service.py` | 59 |  |
| `bulk_waive_fines` | `backend/app/services/bulk_operations_service.py` | 101 |  |
| `bulk_send_notification` | `backend/app/services/bulk_operations_service.py` | 160 |  |

#### `backend/app/services/cache_warming_service.py/` (5 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `unregister` | `backend/app/services/cache_warming_service.py` | 154 |  |
| `list_tasks` | `backend/app/services/cache_warming_service.py` | 168 |  |
| `get_cache_status` | `backend/app/services/cache_warming_service.py` | 724 |  |
| `refresh_caches` | `backend/app/services/cache_warming_service.py` | 729 |  |
| `is_cache_warm` | `backend/app/services/cache_warming_service.py` | 743 |  |

#### `backend/app/services/call_number_service.py/` (11 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `normalize_lc_call_number` | `backend/app/services/call_number_service.py` | 527 |  |
| `normalize_dewey_call_number` | `backend/app/services/call_number_service.py` | 583 |  |
| `normalize_manga_call_number` | `backend/app/services/call_number_service.py` | 626 |  |
| `format_manga_spine_label` | `backend/app/services/call_number_service.py` | 657 |  |
| `generate_manga_call_number` | `backend/app/services/call_number_service.py` | 685 |  |
| `get_manga_shelving_location` | `backend/app/services/call_number_service.py` | 717 |  |
| `get_browse_shelf_neighbors` | `backend/app/services/call_number_service.py` | 734 |  |
| `get_shelf_location_range` | `backend/app/services/call_number_service.py` | 753 |  |
| `lc_sort_key` | `backend/app/services/call_number_service.py` | 827 |  |
| `dewey_sort_key` | `backend/app/services/call_number_service.py` | 836 |  |
| `call_number_sort_key` | `backend/app/services/call_number_service.py` | 845 |  |

#### `backend/app/services/catalog_search_service.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `advanced_search` | `backend/app/services/catalog_search_service.py` | 44 |  |

#### `backend/app/services/certificate_monitor_service.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `is_expiring_soon` | `backend/app/services/certificate_monitor_service.py` | 52 |  |
| `is_critical` | `backend/app/services/certificate_monitor_service.py` | 59 |  |

#### `backend/app/services/certificate_service.py/` (13 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_or_create_certificate` | `backend/app/services/certificate_service.py` | 51 |  |
| `get_user_certificates` | `backend/app/services/certificate_service.py` | 106 |  |
| `verify_certificate` | `backend/app/services/certificate_service.py` | 122 |  |
| `generate_pdf_certificate` | `backend/app/services/certificate_service.py` | 147 |  |
| `delete_certificate` | `backend/app/services/certificate_service.py` | 335 |  |
| `generate_certificate` | `backend/app/services/certificate_service.py` | 364 |  |
| `verify_certificate` | `backend/app/services/certificate_service.py` | 462 |  |
| `email_certificate` | `backend/app/services/certificate_service.py` | 502 |  |
| `get_user_certificates` | `backend/app/services/certificate_service.py` | 527 |  |
| `get_program_certificates` | `backend/app/services/certificate_service.py` | 559 |  |
| `get_program_templates` | `backend/app/services/certificate_service.py` | 630 |  |
| `update_certificate_pdf_url` | `backend/app/services/certificate_service.py` | 719 |  |
| `update_certificate_badge_url` | `backend/app/services/certificate_service.py` | 742 |  |

#### `backend/app/services/checkout_facade_service.py/` (5 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `staff_checkout` | `backend/app/services/checkout_facade_service.py` | 68 |  |
| `staff_checkin` | `backend/app/services/checkout_facade_service.py` | 154 |  |
| `staff_checkin_barcode` | `backend/app/services/checkout_facade_service.py` | 256 |  |
| `list_checkouts` | `backend/app/services/checkout_facade_service.py` | 360 |  |
| `staff_override_renew` | `backend/app/services/checkout_facade_service.py` | 440 |  |

#### `backend/app/services/checkout_resolution_service.py/` (10 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `override_fine_block` | `backend/app/services/checkout_resolution_service.py` | 42 |  |
| `override_card_expiration` | `backend/app/services/checkout_resolution_service.py` | 69 |  |
| `override_checkout_limit` | `backend/app/services/checkout_resolution_service.py` | 94 |  |
| `override_item_hold` | `backend/app/services/checkout_resolution_service.py` | 119 |  |
| `override_item_status` | `backend/app/services/checkout_resolution_service.py` | 146 |  |
| `waive_fines` | `backend/app/services/checkout_resolution_service.py` | 179 |  |
| `record_fine_payment` | `backend/app/services/checkout_resolution_service.py` | 226 |  |
| `swap_items` | `backend/app/services/checkout_resolution_service.py` | 291 |  |
| `clear_patron_suspension` | `backend/app/services/checkout_resolution_service.py` | 396 |  |
| `renew_patron_card` | `backend/app/services/checkout_resolution_service.py` | 424 |  |

#### `backend/app/services/circulation_service.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `advance_hold_queue` | `backend/app/services/circulation_service.py` | 333 |  |
| `process_overdue_fines_batch` | `backend/app/services/circulation_service.py` | 371 |  |

#### `backend/app/services/closure_management_service.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `update_closure` | `backend/app/services/closure_management_service.py` | 128 |  |

#### `backend/app/services/collection_alert_service.py/` (3 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `check_non_circulating_alert` | `backend/app/services/collection_alert_service.py` | 279 |  |
| `get_active_alerts_for_item` | `backend/app/services/collection_alert_service.py` | 363 |  |
| `get_all_active_alerts` | `backend/app/services/collection_alert_service.py` | 377 |  |

#### `backend/app/services/compliance_deadline_scheduler.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `initialize_compliance_deadline_jobs` | `backend/app/services/compliance_deadline_scheduler.py` | 233 |  |

#### `backend/app/services/compliance_service.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_insurance_expiring_soon` | `backend/app/services/compliance_service.py` | 620 |  |

#### `backend/app/services/computer_jobs.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `run_all_jobs` | `backend/app/services/computer_jobs.py` | 278 |  |

#### `backend/app/services/consortium_billing_scheduler.py/` (6 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `initialize` | `backend/app/services/consortium_billing_scheduler.py` | 44 |  |
| `generate_monthly_billing` | `backend/app/services/consortium_billing_scheduler.py` | 107 |  |
| `generate_quarterly_billing` | `backend/app/services/consortium_billing_scheduler.py` | 135 |  |
| `mark_overdue_invoices` | `backend/app/services/consortium_billing_scheduler.py` | 212 |  |
| `send_payment_reminders` | `backend/app/services/consortium_billing_scheduler.py` | 227 |  |
| `get_all_jobs` | `backend/app/services/consortium_billing_scheduler.py` | 318 |  |

#### `backend/app/services/consortium_billing_service.py/` (8 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `record_ill_transaction` | `backend/app/services/consortium_billing_service.py` | 44 |  |
| `record_reciprocal_checkout` | `backend/app/services/consortium_billing_service.py` | 69 |  |
| `record_transit_transaction` | `backend/app/services/consortium_billing_service.py` | 91 |  |
| `record_lost_item_reimbursement` | `backend/app/services/consortium_billing_service.py` | 114 |  |
| `create_membership_fee_billing` | `backend/app/services/consortium_billing_service.py` | 316 |  |
| `record_invoice_payment` | `backend/app/services/consortium_billing_service.py` | 457 |  |
| `resolve_dispute` | `backend/app/services/consortium_billing_service.py` | 526 |  |
| `get_member_transaction_summary` | `backend/app/services/consortium_billing_service.py` | 666 |  |

#### `backend/app/services/consortium_invoice_export_service.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `generate_member_invoice_summary_csv` | `backend/app/services/consortium_invoice_export_service.py` | 277 |  |

#### `backend/app/services/consortium_service.py/` (6 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `update_patron_link` | `backend/app/services/consortium_service.py` | 454 |  |
| `record_patron_activity` | `backend/app/services/consortium_service.py` | 491 |  |
| `record_transaction` | `backend/app/services/consortium_service.py` | 593 |  |
| `get_unbilled_transactions` | `backend/app/services/consortium_service.py` | 624 |  |
| `validate_sso_token` | `backend/app/services/consortium_service.py` | 660 |  |
| `get_patron_home_member` | `backend/app/services/consortium_service.py` | 686 |  |

#### `backend/app/services/content_flagging_service.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_pending_flags` | `backend/app/services/content_flagging_service.py` | 499 |  |
| `get_false_positive_rate` | `backend/app/services/content_flagging_service.py` | 579 |  |

#### `backend/app/services/cover_service.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `batch_fetch_covers` | `backend/app/services/cover_service.py` | 193 |  |
| `get_multimedia_cover_url` | `backend/app/services/cover_service.py` | 538 |  |

#### `backend/app/services/dashboard_service.py/` (8 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `_compute` | `backend/app/services/dashboard_service.py` | 59 | yes |
| `_compute` | `backend/app/services/dashboard_service.py` | 84 | yes |
| `_compute` | `backend/app/services/dashboard_service.py` | 143 | yes |
| `_compute` | `backend/app/services/dashboard_service.py` | 220 | yes |
| `_compute` | `backend/app/services/dashboard_service.py` | 276 | yes |
| `_compute` | `backend/app/services/dashboard_service.py` | 334 | yes |
| `_compute` | `backend/app/services/dashboard_service.py` | 399 | yes |
| `_compute` | `backend/app/services/dashboard_service.py` | 490 | yes |

#### `backend/app/services/dashboard_websocket.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `register_user` | `backend/app/services/dashboard_websocket.py` | 45 |  |
| `broadcast_to_user` | `backend/app/services/dashboard_websocket.py` | 94 |  |

#### `backend/app/services/discovery_facade_service.py/` (10 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_book_detail` | `backend/app/services/discovery_facade_service.py` | 220 |  |
| `get_book_recommendations` | `backend/app/services/discovery_facade_service.py` | 270 |  |
| `get_discovery_page` | `backend/app/services/discovery_facade_service.py` | 373 |  |
| `get_genre_page` | `backend/app/services/discovery_facade_service.py` | 452 |  |
| `list_genres` | `backend/app/services/discovery_facade_service.py` | 486 |  |
| `get_collection` | `backend/app/services/discovery_facade_service.py` | 597 |  |
| `get_atom_feed_data` | `backend/app/services/discovery_facade_service.py` | 764 |  |
| `get_book_embed_widget_data` | `backend/app/services/discovery_facade_service.py` | 785 |  |
| `get_author_embed_widget_data` | `backend/app/services/discovery_facade_service.py` | 815 |  |
| `get_sitemap_data` | `backend/app/services/discovery_facade_service.py` | 847 |  |

#### `backend/app/services/discovery_service.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `recalculate_gem_scores` | `backend/app/services/discovery_service.py` | 110 |  |
| `rebuild_author_embeddings` | `backend/app/services/discovery_service.py` | 341 |  |

#### `backend/app/services/edi/` (15 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `_format_date` | `backend/app/services/edi/edi_generator.py` | 98 | yes |
| `process_pending_retries` | `backend/app/services/edi/edi_processor.py` | 604 |  |
| `_connect` | `backend/app/services/edi/edi_transport.py` | 113 | yes |
| `_connect` | `backend/app/services/edi/edi_transport.py` | 169 | yes |
| `_upload` | `backend/app/services/edi/edi_transport.py` | 259 | yes |
| `_upload` | `backend/app/services/edi/edi_transport.py` | 322 | yes |
| `_download` | `backend/app/services/edi/edi_transport.py` | 413 | yes |
| `_download` | `backend/app/services/edi/edi_transport.py` | 458 | yes |
| `_list` | `backend/app/services/edi/edi_transport.py` | 534 | yes |
| `_list` | `backend/app/services/edi/edi_transport.py` | 588 | yes |
| `delete_file` | `backend/app/services/edi/edi_transport.py` | 642 |  |
| `_delete` | `backend/app/services/edi/edi_transport.py` | 682 | yes |
| `_delete` | `backend/app/services/edi/edi_transport.py` | 718 | yes |
| `_move` | `backend/app/services/edi/edi_transport.py` | 788 | yes |
| `_move` | `backend/app/services/edi/edi_transport.py` | 834 | yes |

#### `backend/app/services/emergency_operations_service.py/` (7 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `mark_submission_synced` | `backend/app/services/emergency_operations_service.py` | 220 |  |
| `mark_sync_failed` | `backend/app/services/emergency_operations_service.py` | 318 |  |
| `close_building` | `backend/app/services/emergency_operations_service.py` | 551 |  |
| `reopen_building` | `backend/app/services/emergency_operations_service.py` | 573 |  |
| `get_services_requiring_recovery` | `backend/app/services/emergency_operations_service.py` | 650 |  |
| `assess_damaged_item` | `backend/app/services/emergency_operations_service.py` | 728 |  |
| `update_hub_visitor_count` | `backend/app/services/emergency_operations_service.py` | 917 |  |

#### `backend/app/services/emergency_routing_service.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `update_followup_status` | `backend/app/services/emergency_routing_service.py` | 467 |  |

#### `backend/app/services/end_of_day_service.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `create_daily_statistics` | `backend/app/services/end_of_day_service.py` | 642 |  |

#### `backend/app/services/event_marketing_service.py/` (4 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_campaign_by_event` | `backend/app/services/event_marketing_service.py` | 126 |  |
| `record_click` | `backend/app/services/event_marketing_service.py` | 792 |  |
| `record_conversion` | `backend/app/services/event_marketing_service.py` | 815 |  |
| `auto_archive_past_events` | `backend/app/services/event_marketing_service.py` | 977 |  |

#### `backend/app/services/faq_chatbot_service.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_top_questions_for_signage` | `backend/app/services/faq_chatbot_service.py` | 347 |  |

#### `backend/app/services/federated_search/` (15 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `_execute_request` | `backend/app/services/federated_search/base_client.py` | 257 | yes |
| `load_from_environment` | `backend/app/services/federated_search/config_manager.py` | 196 |  |
| `load_from_file` | `backend/app/services/federated_search/config_manager.py` | 234 |  |
| `unregister_server` | `backend/app/services/federated_search/config_manager.py` | 345 |  |
| `enable_server` | `backend/app/services/federated_search/config_manager.py` | 392 |  |
| `disable_server` | `backend/app/services/federated_search/config_manager.py` | 408 |  |
| `get_servers_by_type` | `backend/app/services/federated_search/config_manager.py` | 440 |  |
| `validate_config` | `backend/app/services/federated_search/config_manager.py` | 460 |  |
| `export_all_configs` | `backend/app/services/federated_search/config_manager.py` | 525 |  |
| `deduplicate_and_merge` | `backend/app/services/federated_search/deduplication.py` | 227 |  |
| `estimate_deduplication_rate` | `backend/app/services/federated_search/deduplication.py` | 528 |  |
| `build_cql_query` | `backend/app/services/federated_search/sru_client.py` | 43 |  |
| `build_type1_query` | `backend/app/services/federated_search/sru_client.py` | 98 |  |
| `_execute_search` | `backend/app/services/federated_search/sru_client.py` | 279 | yes |
| `_execute_request` | `backend/app/services/federated_search/sru_client.py` | 435 | yes |

#### `backend/app/services/field_protection_service.py/` (4 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `initialize_field_metadata` | `backend/app/services/field_protection_service.py` | 43 |  |
| `mark_field_as_imported` | `backend/app/services/field_protection_service.py` | 110 |  |
| `get_field_origin` | `backend/app/services/field_protection_service.py` | 161 |  |
| `merge_field_metadata` | `backend/app/services/field_protection_service.py` | 176 |  |

#### `backend/app/services/financial_reports_service.py/` (4 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `compute_summary` | `backend/app/services/financial_reports_service.py` | 184 |  |
| `compute_trends` | `backend/app/services/financial_reports_service.py` | 274 |  |
| `compute_payment_methods` | `backend/app/services/financial_reports_service.py` | 361 |  |
| `compute_budget_vs_actual` | `backend/app/services/financial_reports_service.py` | 620 |  |

#### `backend/app/services/fine_jobs.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `send_overdue_notifications` | `backend/app/services/fine_jobs.py` | 155 |  |
| `process_outreach_overdue_checkouts` | `backend/app/services/fine_jobs.py` | 338 |  |

#### `backend/app/services/fine_policy_service.py/` (3 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_active_fine_policies` | `backend/app/services/fine_policy_service.py` | 47 |  |
| `create_or_update_fine_policy` | `backend/app/services/fine_policy_service.py` | 468 |  |
| `get_user_overdue_checkouts` | `backend/app/services/fine_policy_service.py` | 555 |  |

#### `backend/app/services/fine_service.py/` (6 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `cents_to_dollars` | `backend/app/services/fine_service.py` | 41 |  |
| `dollars_to_cents` | `backend/app/services/fine_service.py` | 46 |  |
| `record_fine_payment` | `backend/app/services/fine_service.py` | 265 |  |
| `get_user_fines` | `backend/app/services/fine_service.py` | 386 |  |
| `get_overdue_fines_requiring_action` | `backend/app/services/fine_service.py` | 416 |  |
| `get_long_overdue_items` | `backend/app/services/fine_service.py` | 480 |  |

#### `backend/app/services/focus_time_notifications.py/` (8 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `notify_focus_time_approved` | `backend/app/services/focus_time_notifications.py` | 33 |  |
| `notify_focus_time_rejected` | `backend/app/services/focus_time_notifications.py` | 77 |  |
| `notify_focus_time_pending_approval` | `backend/app/services/focus_time_notifications.py` | 115 |  |
| `notify_focus_time_upcoming` | `backend/app/services/focus_time_notifications.py` | 151 |  |
| `notify_focus_time_override` | `backend/app/services/focus_time_notifications.py` | 186 |  |
| `notify_manager_of_override` | `backend/app/services/focus_time_notifications.py` | 227 |  |
| `notify_route_query_to_backup` | `backend/app/services/focus_time_notifications.py` | 273 |  |
| `batch_notification_summary` | `backend/app/services/focus_time_notifications.py` | 311 |  |

#### `backend/app/services/fund_service.py/` (4 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `validate_fiscal_year_match` | `backend/app/services/fund_service.py` | 73 |  |
| `validate_fund_not_closed` | `backend/app/services/fund_service.py` | 97 |  |
| `validate_available_budget` | `backend/app/services/fund_service.py` | 113 |  |
| `prepare_fund_rollover` | `backend/app/services/fund_service.py` | 134 |  |

#### `backend/app/services/genealogy_research_service.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `update_document_ocr` | `backend/app/services/genealogy_research_service.py` | 482 |  |
| `get_pending_record_links` | `backend/app/services/genealogy_research_service.py` | 833 |  |

#### `backend/app/services/geocoding_service.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `extract_zip_code` | `backend/app/services/geocoding_service.py` | 110 |  |
| `calculate_route_distance` | `backend/app/services/geocoding_service.py` | 207 |  |

#### `backend/app/services/google_books_fetcher.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `fetch_upcoming_releases` | `backend/app/services/google_books_fetcher.py` | 156 |  |
| `search_books` | `backend/app/services/google_books_fetcher.py` | 178 |  |

#### `backend/app/services/hold_jobs.py/` (4 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `send_hold_expiration_reminders` | `backend/app/services/hold_jobs.py` | 417 |  |
| `auto_requeue_expired_ready_holds` | `backend/app/services/hold_jobs.py` | 603 |  |
| `send_daily_expiring_holds_report` | `backend/app/services/hold_jobs.py` | 676 |  |
| `check_shelf_capacity_alerts` | `backend/app/services/hold_jobs.py` | 755 |  |

#### `backend/app/services/hold_service.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `promote_next_hold` | `backend/app/services/hold_service.py` | 238 |  |
| `get_next_hold_position` | `backend/app/services/hold_service.py` | 279 |  |

#### `backend/app/services/home_delivery_service.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_available_volunteers` | `backend/app/services/home_delivery_service.py` | 374 |  |

#### `backend/app/services/indie_analytics_service.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `generate_recommendations` | `backend/app/services/indie_analytics_service.py` | 541 |  |

#### `backend/app/services/indie_audiobook_service.py/` (10 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `_sync_extract` | `backend/app/services/indie_audiobook_service.py` | 221 | yes |
| `_sync_ffprobe` | `backend/app/services/indie_audiobook_service.py` | 275 | yes |
| `validate_and_save_audiobook_file` | `backend/app/services/indie_audiobook_service.py` | 352 |  |
| `cleanup_audiobook_files` | `backend/app/services/indie_audiobook_service.py` | 457 |  |
| `borrow_audiobook` | `backend/app/services/indie_audiobook_service.py` | 511 |  |
| `return_audiobook` | `backend/app/services/indie_audiobook_service.py` | 599 |  |
| `update_playback_position` | `backend/app/services/indie_audiobook_service.py` | 650 |  |
| `expire_overdue_borrows` | `backend/app/services/indie_audiobook_service.py` | 751 |  |
| `get_audiobook_file_service` | `backend/app/services/indie_audiobook_service.py` | 794 |  |
| `get_audiobook_lending_service` | `backend/app/services/indie_audiobook_service.py` | 802 |  |

#### `backend/app/services/indie_ebook_borrowing_service.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `expire_overdue_borrows` | `backend/app/services/indie_ebook_borrowing_service.py` | 170 |  |

#### `backend/app/services/indie_ebook_service.py/` (9 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `compute_file_hash` | `backend/app/services/indie_ebook_service.py` | 117 |  |
| `check_public_domain_hash` | `backend/app/services/indie_ebook_service.py` | 131 |  |
| `save_file_to_storage` | `backend/app/services/indie_ebook_service.py` | 202 |  |
| `delete_file` | `backend/app/services/indie_ebook_service.py` | 264 |  |
| `empty_trash_older_than` | `backend/app/services/indie_ebook_service.py` | 542 |  |
| `_sync_extract_pdf` | `backend/app/services/indie_ebook_service.py` | 642 | yes |
| `_sync_extract_epub` | `backend/app/services/indie_ebook_service.py` | 677 | yes |
| `_sync_estimate_pdf` | `backend/app/services/indie_ebook_service.py` | 720 | yes |
| `expire_overdue_borrows` | `backend/app/services/indie_ebook_service.py` | 1101 |  |

#### `backend/app/services/indie_royalty_service_enhanced.py/` (3 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `create_royalty_transaction_with_tax_compliance` | `backend/app/services/indie_royalty_service_enhanced.py` | 96 |  |
| `get_author_earnings_with_tax_summary` | `backend/app/services/indie_royalty_service_enhanced.py` | 246 |  |
| `reconcile_precision_errors` | `backend/app/services/indie_royalty_service_enhanced.py` | 351 |  |

#### `backend/app/services/japanese_name_service.py/` (7 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `create_japanese_contributor` | `backend/app/services/japanese_name_service.py` | 35 |  |
| `update_japanese_name` | `backend/app/services/japanese_name_service.py` | 161 |  |
| `search_by_japanese_name` | `backend/app/services/japanese_name_service.py` | 227 |  |
| `add_authority_link` | `backend/app/services/japanese_name_service.py` | 318 |  |
| `get_japanese_name_display` | `backend/app/services/japanese_name_service.py` | 362 |  |
| `get_name_variations` | `backend/app/services/japanese_name_service.py` | 395 |  |
| `add_pseudonym` | `backend/app/services/japanese_name_service.py` | 430 |  |

#### `backend/app/services/job_executor.py/` (19 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `send_overdue_notifications` | `backend/app/services/job_executor.py` | 331 |  |
| `send_hold_expiration_reminders` | `backend/app/services/job_executor.py` | 640 |  |
| `run_data_retention_jobs` | `backend/app/services/job_executor.py` | 826 |  |
| `process_room_no_shows` | `backend/app/services/job_executor.py` | 956 |  |
| `complete_room_reservations` | `backend/app/services/job_executor.py` | 982 |  |
| `send_room_reservation_reminders` | `backend/app/services/job_executor.py` | 1007 |  |
| `renew_annual_closures` | `backend/app/services/job_executor.py` | 1071 |  |
| `process_expired_suspensions` | `backend/app/services/job_executor.py` | 1201 |  |
| `send_home_delivery_reminders` | `backend/app/services/job_executor.py` | 1232 |  |
| `send_home_delivery_feedback_requests` | `backend/app/services/job_executor.py` | 1296 |  |
| `process_child_to_adult_transitions` | `backend/app/services/job_executor.py` | 1360 |  |
| `process_outreach_overdue_checkouts` | `backend/app/services/job_executor.py` | 1741 |  |
| `send_outreach_visit_reminders` | `backend/app/services/job_executor.py` | 1766 |  |
| `send_outreach_deposit_warnings` | `backend/app/services/job_executor.py` | 1789 |  |
| `aggregate_outreach_statistics` | `backend/app/services/job_executor.py` | 1812 |  |
| `process_expired_institutional_cards_job` | `backend/app/services/job_executor.py` | 1861 |  |
| `process_failed_job_retries` | `backend/app/services/job_executor.py` | 1884 |  |
| `cleanup_job_logs` | `backend/app/services/job_executor.py` | 1910 |  |
| `refresh_caches` | `backend/app/services/job_executor.py` | 1932 |  |

#### `backend/app/services/job_failure_service.py/` (4 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `with_retry` | `backend/app/services/job_failure_service.py` | 154 |  |
| `decorator` | `backend/app/services/job_failure_service.py` | 163 |  |
| `wrapper` | `backend/app/services/job_failure_service.py` | 165 |  |
| `get_job_health_summary` | `backend/app/services/job_failure_service.py` | 690 |  |

#### `backend/app/services/job_manager.py/` (5 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `init_scheduler` | `backend/app/services/job_manager.py` | 52 |  |
| `shutdown_scheduler` | `backend/app/services/job_manager.py` | 375 |  |
| `send_database_renewal_notifications` | `backend/app/services/job_manager.py` | 390 |  |
| `check_certificate_expiration` | `backend/app/services/job_manager.py` | 655 |  |
| `update_database_subscription_statuses` | `backend/app/services/job_manager.py` | 691 |  |

#### `backend/app/services/job_registry.py/` (4 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_instance` | `backend/app/services/job_registry.py` | 232 |  |
| `list_by_category` | `backend/app/services/job_registry.py` | 243 |  |
| `list_enabled` | `backend/app/services/job_registry.py` | 254 |  |
| `get_job_registry` | `backend/app/services/job_registry.py` | 274 |  |

#### `backend/app/services/job_retry_handler.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `process_failed_job_retries` | `backend/app/services/job_retry_handler.py` | 16 |  |
| `cleanup_job_logs` | `backend/app/services/job_retry_handler.py` | 42 |  |

#### `backend/app/services/law_enforcement_service.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_request_by_tracking` | `backend/app/services/law_enforcement_service.py` | 176 |  |

#### `backend/app/services/leaderboard_service.py/` (6 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `create_leaderboard` | `backend/app/services/leaderboard_service.py` | 34 |  |
| `calculate_rankings` | `backend/app/services/leaderboard_service.py` | 159 |  |
| `update_entry` | `backend/app/services/leaderboard_service.py` | 293 |  |
| `get_leaderboards_for_program` | `backend/app/services/leaderboard_service.py` | 331 |  |
| `archive_history` | `backend/app/services/leaderboard_service.py` | 352 |  |
| `get_history_for_user` | `backend/app/services/leaderboard_service.py` | 393 |  |

#### `backend/app/services/learning_path_service.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_user_enrollments` | `backend/app/services/learning_path_service.py` | 227 |  |
| `get_next_course` | `backend/app/services/learning_path_service.py` | 364 |  |

#### `backend/app/services/learning_platform_service.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `generate_user_report` | `backend/app/services/learning_platform_service.py` | 873 |  |

#### `backend/app/services/learning_service.py/` (5 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `enroll_user_in_course` | `backend/app/services/learning_service.py` | 27 |  |
| `check_user_enrollment` | `backend/app/services/learning_service.py` | 64 |  |
| `check_prerequisites_met` | `backend/app/services/learning_service.py` | 82 |  |
| `complete_course` | `backend/app/services/learning_service.py` | 120 |  |
| `get_user_enrollments` | `backend/app/services/learning_service.py` | 143 |  |

#### `backend/app/services/legal/` (13 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_resource_statistics` | `backend/app/services/legal/_utils.py` | 55 |  |
| `get_top_searches` | `backend/app/services/legal/_utils.py` | 77 |  |
| `get_zero_result_searches` | `backend/app/services/legal/_utils.py` | 102 |  |
| `update_court` | `backend/app/services/legal/compliance_service.py` | 236 |  |
| `update_provider` | `backend/app/services/legal/compliance_service.py` | 337 |  |
| `check_form_links` | `backend/app/services/legal/compliance_service.py` | 608 |  |
| `update_clinic` | `backend/app/services/legal/contract_service.py` | 136 |  |
| `start_form_session` | `backend/app/services/legal/contract_service.py` | 387 |  |
| `complete_form_session` | `backend/app/services/legal/contract_service.py` | 411 |  |
| `update_packet` | `backend/app/services/legal/document_service.py` | 317 |  |
| `add_form_to_packet` | `backend/app/services/legal/document_service.py` | 339 |  |
| `remove_form_from_packet` | `backend/app/services/legal/document_service.py` | 359 |  |
| `record_collection_click` | `backend/app/services/legal/policy_service.py` | 493 |  |

#### `backend/app/services/legal_compliance_service.py/` (3 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `run_alert_generation` | `backend/app/services/legal_compliance_service.py` | 338 |  |
| `get_compliance_trends` | `backend/app/services/legal_compliance_service.py` | 376 |  |
| `get_document_health_score` | `backend/app/services/legal_compliance_service.py` | 416 |  |

#### `backend/app/services/literacy_learner_service.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_learner_level` | `backend/app/services/literacy_learner_service.py` | 151 |  |

#### `backend/app/services/literacy_progress_service.py/` (3 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_level_readiness` | `backend/app/services/literacy_progress_service.py` | 126 |  |
| `identify_improvement_areas` | `backend/app/services/literacy_progress_service.py` | 181 |  |
| `generate_recommendations` | `backend/app/services/literacy_progress_service.py` | 223 |  |

#### `backend/app/services/literacy_resource_service.py/` (4 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `recommend_resources` | `backend/app/services/literacy_resource_service.py` | 31 |  |
| `get_resources_by_level` | `backend/app/services/literacy_resource_service.py` | 90 |  |
| `get_collection` | `backend/app/services/literacy_resource_service.py` | 159 |  |
| `rank_resources` | `backend/app/services/literacy_resource_service.py` | 197 |  |

#### `backend/app/services/loc_bibframe_service.py/` (5 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `search_works` | `backend/app/services/loc_bibframe_service.py` | 199 |  |
| `fetch_instance` | `backend/app/services/loc_bibframe_service.py` | 385 |  |
| `fetch_authority` | `backend/app/services/loc_bibframe_service.py` | 397 |  |
| `import_by_isbn` | `backend/app/services/loc_bibframe_service.py` | 563 |  |
| `import_by_lccn` | `backend/app/services/loc_bibframe_service.py` | 595 |  |

#### `backend/app/services/lost_damaged_reports_service.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_financial_details` | `backend/app/services/lost_damaged_reports_service.py` | 254 |  |

#### `backend/app/services/lost_item_service.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `process_lost_items` | `backend/app/services/lost_item_service.py` | 266 |  |
| `get_lost_item_candidates_count` | `backend/app/services/lost_item_service.py` | 359 |  |

#### `backend/app/services/mailchimp_service.py/` (7 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `is_configured` | `backend/app/services/mailchimp_service.py` | 50 |  |
| `remove_subscriber` | `backend/app/services/mailchimp_service.py` | 173 |  |
| `sync_all_pending` | `backend/app/services/mailchimp_service.py` | 200 |  |
| `get_audience_info` | `backend/app/services/mailchimp_service.py` | 237 |  |
| `sync_interest_categories` | `backend/app/services/mailchimp_service.py` | 258 |  |
| `process_webhook` | `backend/app/services/mailchimp_service.py` | 336 |  |
| `send_campaign` | `backend/app/services/mailchimp_service.py` | 432 |  |

#### `backend/app/services/makerspace/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_all_paginated` | `backend/app/services/makerspace/base_service.py` | 31 |  |

#### `backend/app/services/marc_to_bibframe_service.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `convert_marc21_binary` | `backend/app/services/marc_to_bibframe_service.py` | 261 |  |

#### `backend/app/services/navigation_service.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `check_route_access` | `backend/app/services/navigation_service.py` | 284 |  |

#### `backend/app/services/ncip/` (13 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `lookup_item` | `backend/app/services/ncip/client.py` | 157 |  |
| `lookup_user` | `backend/app/services/ncip/client.py` | 199 |  |
| `request_item` | `backend/app/services/ncip/client.py` | 241 |  |
| `cancel_request_item` | `backend/app/services/ncip/client.py` | 308 |  |
| `accept_item` | `backend/app/services/ncip/client.py` | 441 |  |
| `process_message` | `backend/app/services/ncip/service.py` | 80 |  |
| `handle_lookup_item` | `backend/app/services/ncip/service.py` | 141 |  |
| `handle_lookup_user` | `backend/app/services/ncip/service.py` | 218 |  |
| `handle_request_item` | `backend/app/services/ncip/service.py` | 273 |  |
| `handle_checkout_item` | `backend/app/services/ncip/service.py` | 340 |  |
| `handle_checkin_item` | `backend/app/services/ncip/service.py` | 386 |  |
| `handle_accept_item` | `backend/app/services/ncip/service.py` | 419 |  |
| `handle_cancel_request` | `backend/app/services/ncip/service.py` | 442 |  |

#### `backend/app/services/new_arrivals_service.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `process_all_alerts` | `backend/app/services/new_arrivals_service.py` | 279 |  |
| `get_items_by_category` | `backend/app/services/new_arrivals_service.py` | 318 |  |

#### `backend/app/services/notifications/` (16 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_unified_service` | `backend/app/services/notifications/__init__.py` | 290 |  |
| `send_patron_notification` | `backend/app/services/notifications/__init__.py` | 294 |  |
| `send_makerspace_notification` | `backend/app/services/notifications/__init__.py` | 307 |  |
| `send_delivery_notification` | `backend/app/services/notifications/__init__.py` | 316 |  |
| `send_emergency_notification` | `backend/app/services/notifications/__init__.py` | 337 |  |
| `send_queued_notifications` | `backend/app/services/notifications/base.py` | 168 |  |
| `send_queued_notifications` | `backend/app/services/notifications/batching.py` | 62 |  |
| `build_balance_reminder_content` | `backend/app/services/notifications/pto.py` | 180 |  |
| `build_planning_encouragement_content` | `backend/app/services/notifications/pto.py` | 208 |  |
| `build_coverage_manageable_content` | `backend/app/services/notifications/pto.py` | 232 |  |
| `build_no_guilt_content` | `backend/app/services/notifications/pto.py` | 256 |  |
| `build_time_off_strength_content` | `backend/app/services/notifications/pto.py` | 280 |  |
| `build_approved_celebration_content` | `backend/app/services/notifications/pto.py` | 304 |  |
| `build_welcome_back_content` | `backend/app/services/notifications/pto.py` | 333 |  |
| `build_expiry_warning_content` | `backend/app/services/notifications/pto.py` | 357 |  |
| `send_push_notification` | `backend/app/services/notifications/push_sender.py` | 26 |  |

#### `backend/app/services/onboarding_service.py/` (4 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `update_onboarding_status` | `backend/app/services/onboarding_service.py` | 202 |  |
| `get_overdue_probations` | `backend/app/services/onboarding_service.py` | 730 |  |
| `mark_probation_passed` | `backend/app/services/onboarding_service.py` | 746 |  |
| `mark_probation_failed` | `backend/app/services/onboarding_service.py` | 764 |  |

#### `backend/app/services/operations_audit_service.py/` (11 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `_new_correlation_id` | `backend/app/services/operations_audit_service.py` | 68 | yes |
| `log_hold_placed` | `backend/app/services/operations_audit_service.py` | 193 |  |
| `log_hold_cancelled` | `backend/app/services/operations_audit_service.py` | 221 |  |
| `log_fine_paid` | `backend/app/services/operations_audit_service.py` | 321 |  |
| `log_patron_created` | `backend/app/services/operations_audit_service.py` | 359 |  |
| `log_patron_status_change` | `backend/app/services/operations_audit_service.py` | 383 |  |
| `log_patron_updated` | `backend/app/services/operations_audit_service.py` | 409 |  |
| `log_item_status_changed` | `backend/app/services/operations_audit_service.py` | 437 |  |
| `log_item_created` | `backend/app/services/operations_audit_service.py` | 472 |  |
| `log_policy_change` | `backend/app/services/operations_audit_service.py` | 500 |  |
| `log_system_operation` | `backend/app/services/operations_audit_service.py` | 547 |  |

#### `backend/app/services/outreach_jobs.py/` (5 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `process_outreach_overdue_checkouts` | `backend/app/services/outreach_jobs.py` | 19 |  |
| `send_outreach_visit_reminders` | `backend/app/services/outreach_jobs.py` | 44 |  |
| `send_outreach_deposit_warnings` | `backend/app/services/outreach_jobs.py` | 67 |  |
| `aggregate_outreach_statistics` | `backend/app/services/outreach_jobs.py` | 90 |  |
| `process_expired_institutional_cards_job` | `backend/app/services/outreach_jobs.py` | 139 |  |

#### `backend/app/services/overdrive_service.py/` (5 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `is_configured` | `backend/app/services/overdrive_service.py` | 91 |  |
| `get_bulk_availability` | `backend/app/services/overdrive_service.py` | 409 |  |
| `suspend_hold` | `backend/app/services/overdrive_service.py` | 648 |  |
| `get_patron_info` | `backend/app/services/overdrive_service.py` | 683 |  |
| `validate_patron` | `backend/app/services/overdrive_service.py` | 704 |  |

#### `backend/app/services/overdrive_sync_service.py/` (8 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `sync_all_patron_overdrive_data` | `backend/app/services/overdrive_sync_service.py` | 165 |  |
| `expire_overdrive_checkouts` | `backend/app/services/overdrive_sync_service.py` | 221 |  |
| `expire_overdrive_holds` | `backend/app/services/overdrive_sync_service.py` | 260 |  |
| `cleanup_availability_cache` | `backend/app/services/overdrive_sync_service.py` | 300 |  |
| `collect_daily_circulation_stats` | `backend/app/services/overdrive_sync_service.py` | 335 |  |
| `reconcile_patron_checkouts` | `backend/app/services/overdrive_sync_service.py` | 472 |  |
| `reconcile_patron_holds` | `backend/app/services/overdrive_sync_service.py` | 534 |  |
| `cleanup_expired_patron_tokens` | `backend/app/services/overdrive_sync_service.py` | 613 |  |

#### `backend/app/services/overdrive_token_service.py/` (7 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `store_token` | `backend/app/services/overdrive_token_service.py` | 38 |  |
| `is_token_valid` | `backend/app/services/overdrive_token_service.py` | 141 |  |
| `get_token_expiry` | `backend/app/services/overdrive_token_service.py` | 159 |  |
| `cleanup_expired_tokens` | `backend/app/services/overdrive_token_service.py` | 195 |  |
| `get_all_valid_tokens_count` | `backend/app/services/overdrive_token_service.py` | 217 |  |
| `revalidate_token` | `backend/app/services/overdrive_token_service.py` | 236 |  |
| `get_overdrive_token_service` | `backend/app/services/overdrive_token_service.py` | 282 |  |

#### `backend/app/services/panic_alert_escalation_service.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `check_and_escalate_alerts` | `backend/app/services/panic_alert_escalation_service.py` | 43 |  |
| `add_history_entry` | `backend/app/services/panic_alert_escalation_service.py` | 277 |  |

#### `backend/app/services/patron_onboarding_service.py/` (3 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `auto_enroll_summer_reading` | `backend/app/services/patron_onboarding_service.py` | 47 |  |
| `validate_and_normalize_address` | `backend/app/services/patron_onboarding_service.py` | 73 |  |
| `calculate_patron_type` | `backend/app/services/patron_onboarding_service.py` | 193 |  |

#### `backend/app/services/perfectionism_antidotes_service.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `create_antidote` | `backend/app/services/perfectionism_antidotes_service.py` | 49 |  |
| `send_daily_reminder` | `backend/app/services/perfectionism_antidotes_service.py` | 285 |  |

#### `backend/app/services/po_facade_service.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `batch_approve_purchase_orders` | `backend/app/services/po_facade_service.py` | 928 |  |
| `receive_all_items` | `backend/app/services/po_facade_service.py` | 1026 |  |

#### `backend/app/services/po_pdf.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `generate_po_pdf` | `backend/app/services/po_pdf.py` | 18 |  |

#### `backend/app/services/print_notice_pdf.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `draw` | `backend/app/services/print_notice_pdf.py` | 64 |  |
| `generate_merged_notices_pdf` | `backend/app/services/print_notice_pdf.py` | 803 |  |

#### `backend/app/services/print_service.py/` (9 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `assign_printer` | `backend/app/services/print_service.py` | 149 |  |
| `send_to_printer` | `backend/app/services/print_service.py` | 167 |  |
| `mark_job_completed` | `backend/app/services/print_service.py` | 180 |  |
| `mark_job_failed` | `backend/app/services/print_service.py` | 209 |  |
| `create_scan_to_email` | `backend/app/services/print_service.py` | 467 |  |
| `mark_scan_sent` | `backend/app/services/print_service.py` | 500 |  |
| `mark_scan_failed` | `backend/app/services/print_service.py` | 521 |  |
| `generate_print_preview` | `backend/app/services/print_service.py` | 541 |  |
| `get_print_job_preview` | `backend/app/services/print_service.py` | 556 |  |

#### `backend/app/services/printer_management_service.py/` (9 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_printers_by_location` | `backend/app/services/printer_management_service.py` | 77 |  |
| `update_printer_status` | `backend/app/services/printer_management_service.py` | 89 |  |
| `update_supply_levels` | `backend/app/services/printer_management_service.py` | 105 |  |
| `disable_printer` | `backend/app/services/printer_management_service.py` | 135 |  |
| `enable_printer` | `backend/app/services/printer_management_service.py` | 147 |  |
| `register_release_station` | `backend/app/services/printer_management_service.py` | 163 |  |
| `get_all_release_stations` | `backend/app/services/printer_management_service.py` | 201 |  |
| `record_maintenance` | `backend/app/services/printer_management_service.py` | 365 |  |
| `get_maintenance_due_printers` | `backend/app/services/printer_management_service.py` | 381 |  |

#### `backend/app/services/privacy_audit.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `log_favorites_privacy_change` | `backend/app/services/privacy_audit.py` | 130 |  |
| `log_generic_privacy_change` | `backend/app/services/privacy_audit.py` | 153 |  |

#### `backend/app/services/prize_service.py/` (7 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_available_prizes` | `backend/app/services/prize_service.py` | 37 |  |
| `redeem_prize` | `backend/app/services/prize_service.py` | 148 |  |
| `approve_redemption` | `backend/app/services/prize_service.py` | 208 |  |
| `deliver_redemption` | `backend/app/services/prize_service.py` | 255 |  |
| `cancel_redemption` | `backend/app/services/prize_service.py` | 308 |  |
| `get_user_redemptions` | `backend/app/services/prize_service.py` | 352 |  |
| `expire_old_redemptions` | `backend/app/services/prize_service.py` | 495 |  |

#### `backend/app/services/pto_service.py/` (7 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `initialize_pto_balance` | `backend/app/services/pto_service.py` | 161 |  |
| `generate_pto_reminder` | `backend/app/services/pto_service.py` | 195 |  |
| `get_pending_approvals` | `backend/app/services/pto_service.py` | 264 |  |
| `check_conflicts` | `backend/app/services/pto_service.py` | 354 |  |
| `calculate_accrual` | `backend/app/services/pto_service.py` | 381 |  |
| `monthly_accrual_job` | `backend/app/services/pto_service.py` | 404 |  |
| `year_end_carryover_job` | `backend/app/services/pto_service.py` | 430 |  |

#### `backend/app/services/public_records_service.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_request_by_tracking` | `backend/app/services/public_records_service.py` | 168 |  |

#### `backend/app/services/quiz_service.py/` (8 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_lesson_quiz_questions` | `backend/app/services/quiz_service.py` | 28 |  |
| `grade_quiz_answers` | `backend/app/services/quiz_service.py` | 41 |  |
| `create_quiz_attempt` | `backend/app/services/quiz_service.py` | 116 |  |
| `update_or_create_lesson_progress` | `backend/app/services/quiz_service.py` | 166 |  |
| `get_best_attempt` | `backend/app/services/quiz_service.py` | 215 |  |
| `get_lesson_with_quiz` | `backend/app/services/quiz_service.py` | 235 |  |
| `get_lesson_passing_score` | `backend/app/services/quiz_service.py` | 250 |  |
| `get_attempt_history` | `backend/app/services/quiz_service.py` | 265 |  |

#### `backend/app/services/reading_achievement_service.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_available_badges` | `backend/app/services/reading_achievement_service.py` | 315 |  |

#### `backend/app/services/recommendation_service.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `reset_cache_metrics` | `backend/app/services/recommendation_service.py` | 131 |  |
| `get_personalized_recommendations` | `backend/app/services/recommendation_service.py` | 400 |  |

#### `backend/app/services/regret_recovery_service.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `_register` | `backend/app/services/regret_recovery_service.py` | 94 | yes |

#### `backend/app/services/release_ingestion.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `process_new_releases` | `backend/app/services/release_ingestion.py` | 315 |  |

#### `backend/app/services/reports/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `cache_key_fragment` | `backend/app/services/reports/base.py` | 61 |  |
| `percent_complete` | `backend/app/services/reports/base.py` | 138 |  |

#### `backend/app/services/repositories/` (4 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_author_by_id` | `backend/app/services/repositories/book_repository.py` | 80 |  |
| `get_verified_authors_count` | `backend/app/services/repositories/book_repository.py` | 472 |  |
| `get_approved_ebooks_count` | `backend/app/services/repositories/book_repository.py` | 482 |  |
| `get_collection_ebooks` | `backend/app/services/repositories/book_repository.py` | 507 |  |

#### `backend/app/services/rfid_service.py/` (6 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `_build_message` | `backend/app/services/rfid_service.py` | 108 | yes |
| `get_item_info` | `backend/app/services/rfid_service.py` | 223 |  |
| `get_client` | `backend/app/services/rfid_service.py` | 255 |  |
| `disconnect_reader` | `backend/app/services/rfid_service.py` | 279 |  |
| `disconnect_all` | `backend/app/services/rfid_service.py` | 286 |  |
| `deactivate_tag` | `backend/app/services/rfid_service.py` | 428 |  |

#### `backend/app/services/rfid_websocket.py/` (6 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `broadcast_session_status` | `backend/app/services/rfid_websocket.py` | 531 |  |
| `active_connections` | `backend/app/services/rfid_websocket.py` | 556 |  |
| `total_sessions` | `backend/app/services/rfid_websocket.py` | 561 |  |
| `disconnected_sessions` | `backend/app/services/rfid_websocket.py` | 566 |  |
| `total_queued_messages` | `backend/app/services/rfid_websocket.py` | 571 |  |
| `create_session_status_event` | `backend/app/services/rfid_websocket.py` | 686 |  |

#### `backend/app/services/room_jobs.py/` (4 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `process_room_no_shows` | `backend/app/services/room_jobs.py` | 22 |  |
| `complete_room_reservations` | `backend/app/services/room_jobs.py` | 48 |  |
| `send_room_reservation_reminders` | `backend/app/services/room_jobs.py` | 73 |  |
| `cleanup_expired_waitlist` | `backend/app/services/room_jobs.py` | 136 |  |

#### `backend/app/services/room_seed_data.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `seed_rooms` | `backend/app/services/room_seed_data.py` | 10 |  |
| `seed_equipment` | `backend/app/services/room_seed_data.py` | 243 |  |

#### `backend/app/services/route_optimization_service.py/` (3 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `address_sort_key` | `backend/app/services/route_optimization_service.py` | 259 |  |
| `get_distance_matrix` | `backend/app/services/route_optimization_service.py` | 586 |  |
| `estimate_arrival_times` | `backend/app/services/route_optimization_service.py` | 614 |  |

#### `backend/app/services/schedulers/` (34 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `mark_overdue_consortium_invoices` | `backend/app/services/schedulers/billing_jobs.py` | 179 |  |
| `send_consortium_payment_reminders` | `backend/app/services/schedulers/billing_jobs.py` | 206 |  |
| `send_overdue_notifications` | `backend/app/services/schedulers/circulation_jobs.py` | 345 |  |
| `check_job_heartbeats` | `backend/app/services/schedulers/job_heartbeat.py` | 44 |  |
| `init_scheduler` | `backend/app/services/schedulers/main.py` | 94 |  |
| `shutdown_scheduler` | `backend/app/services/schedulers/main.py` | 574 |  |
| `process_failed_job_retries` | `backend/app/services/schedulers/maintenance_jobs.py` | 47 |  |
| `cleanup_job_logs` | `backend/app/services/schedulers/maintenance_jobs.py` | 73 |  |
| `refresh_caches` | `backend/app/services/schedulers/maintenance_jobs.py` | 97 |  |
| `renew_annual_closures` | `backend/app/services/schedulers/misc_jobs.py` | 46 |  |
| `send_daily_operational_alerts` | `backend/app/services/schedulers/misc_jobs.py` | 171 |  |
| `process_eod_auto_logouts` | `backend/app/services/schedulers/misc_jobs.py` | 330 |  |
| `init_scheduler` | `backend/app/services/schedulers/misc_jobs.py` | 392 |  |
| `shutdown_scheduler` | `backend/app/services/schedulers/misc_jobs.py` | 865 |  |
| `process_eod_auto_logouts` | `backend/app/services/schedulers/misc_jobs.py` | 880 |  |
| `check_certificate_expiration` | `backend/app/services/schedulers/misc_jobs.py` | 943 |  |
| `update_database_subscription_statuses` | `backend/app/services/schedulers/misc_jobs.py` | 979 |  |
| `send_hold_expiration_reminders` | `backend/app/services/schedulers/notification_jobs.py` | 263 |  |
| `send_smart_automated_communications` | `backend/app/services/schedulers/notification_jobs.py` | 383 |  |
| `process_failed_notification_retries` | `backend/app/services/schedulers/notification_retry_job.py` | 27 |  |
| `process_outreach_overdue_checkouts` | `backend/app/services/schedulers/outreach_jobs.py` | 47 |  |
| `send_outreach_visit_reminders` | `backend/app/services/schedulers/outreach_jobs.py` | 72 |  |
| `send_outreach_deposit_warnings` | `backend/app/services/schedulers/outreach_jobs.py` | 95 |  |
| `aggregate_outreach_statistics` | `backend/app/services/schedulers/outreach_jobs.py` | 118 |  |
| `process_expired_suspensions` | `backend/app/services/schedulers/patron_lifecycle_jobs.py` | 47 |  |
| `send_home_delivery_reminders` | `backend/app/services/schedulers/patron_lifecycle_jobs.py` | 78 |  |
| `send_home_delivery_feedback_requests` | `backend/app/services/schedulers/patron_lifecycle_jobs.py` | 142 |  |
| `process_child_to_adult_transitions` | `backend/app/services/schedulers/patron_lifecycle_jobs.py` | 206 |  |
| `process_expired_institutional_cards_job` | `backend/app/services/schedulers/patron_lifecycle_jobs.py` | 573 |  |
| `send_database_renewal_notifications` | `backend/app/services/schedulers/patron_lifecycle_jobs.py` | 771 |  |
| `run_data_retention_jobs` | `backend/app/services/schedulers/retention_jobs.py` | 47 |  |
| `process_room_no_shows` | `backend/app/services/schedulers/room_jobs.py` | 48 |  |
| `complete_room_reservations` | `backend/app/services/schedulers/room_jobs.py` | 75 |  |
| `send_room_reservation_reminders` | `backend/app/services/schedulers/room_jobs.py` | 101 |  |

#### `backend/app/services/scheduling_strategies.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `description` | `backend/app/services/scheduling_strategies.py` | 43 |  |
| `get_strategy` | `backend/app/services/scheduling_strategies.py` | 362 |  |

#### `backend/app/services/schema_org_service.py/` (4 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `item_to_schema_org` | `backend/app/services/schema_org_service.py` | 375 |  |
| `to_html_script_tag` | `backend/app/services/schema_org_service.py` | 698 |  |
| `generate_breadcrumb_schema` | `backend/app/services/schema_org_service.py` | 711 |  |
| `generate_search_action_schema` | `backend/app/services/schema_org_service.py` | 739 |  |

#### `backend/app/services/search/` (6 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `init_search_cache` | `backend/app/services/search/cache.py` | 278 |  |
| `get_cache_key` | `backend/app/services/search/cache_key_normalizer.py` | 107 |  |
| `get_patron_search_key` | `backend/app/services/search/cache_key_normalizer.py` | 127 |  |
| `are_queries_equivalent` | `backend/app/services/search/cache_key_normalizer.py` | 148 |  |
| `get_normalization_ratio` | `backend/app/services/search/cache_key_normalizer.py` | 163 |  |
| `get_cached_search_service` | `backend/app/services/search/search_service_cached.py` | 155 |  |

#### `backend/app/services/security_integration_service.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `broadcast_emergency_announcement` | `backend/app/services/security_integration_service.py` | 346 |  |

#### `backend/app/services/semantic_search_service.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `generate_embeddings_batch` | `backend/app/services/semantic_search_service.py` | 387 |  |

#### `backend/app/services/series_management_service.py/` (5 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_next_book_in_series` | `backend/app/services/series_management_service.py` | 52 |  |
| `fulfill_waitlist_entry` | `backend/app/services/series_management_service.py` | 302 |  |
| `get_series_waitlist_patrons` | `backend/app/services/series_management_service.py` | 317 |  |
| `get_notification_rules_for_trigger` | `backend/app/services/series_management_service.py` | 486 |  |
| `disable_notification_rule` | `backend/app/services/series_management_service.py` | 498 |  |

#### `backend/app/services/settings_reversion_service.py/` (3 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `record_setting_change` | `backend/app/services/settings_reversion_service.py` | 57 |  |
| `get_setting_history` | `backend/app/services/settings_reversion_service.py` | 210 |  |
| `batch_revert_settings` | `backend/app/services/settings_reversion_service.py` | 245 |  |

#### `backend/app/services/shift_swap_jobs.py/` (7 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `find_and_notify_matches` | `backend/app/services/shift_swap_jobs.py` | 32 |  |
| `expire_old_listings` | `backend/app/services/shift_swap_jobs.py` | 58 |  |
| `expire_soon_notifications` | `backend/app/services/shift_swap_jobs.py` | 90 |  |
| `clean_old_notifications` | `backend/app/services/shift_swap_jobs.py` | 136 |  |
| `calculate_reliability_scores` | `backend/app/services/shift_swap_jobs.py` | 167 |  |
| `process_pending_matches` | `backend/app/services/shift_swap_jobs.py` | 197 |  |
| `register_shift_swap_jobs` | `backend/app/services/shift_swap_jobs.py` | 284 |  |

#### `backend/app/services/shift_swap_service.py/` (3 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `mark_swap_completed` | `backend/app/services/shift_swap_service.py` | 564 |  |
| `mark_swap_cancelled` | `backend/app/services/shift_swap_service.py` | 597 |  |
| `detect_gaming_and_penalize` | `backend/app/services/shift_swap_service.py` | 628 |  |

#### `backend/app/services/shift_swap_validation.py/` (3 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `validate_user_id` | `backend/app/services/shift_swap_validation.py` | 227 |  |
| `validate_create_listing` | `backend/app/services/shift_swap_validation.py` | 277 |  |
| `validate_claim_listing` | `backend/app/services/shift_swap_validation.py` | 308 |  |

#### `backend/app/services/signage_advanced_service.py/` (3 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `check_weather_triggers` | `backend/app/services/signage_advanced_service.py` | 142 |  |
| `check_occupancy_triggers` | `backend/app/services/signage_advanced_service.py` | 260 |  |
| `analyze_content_performance` | `backend/app/services/signage_advanced_service.py` | 327 |  |

#### `backend/app/services/signage_service.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `update_display_status` | `backend/app/services/signage_service.py` | 96 |  |
| `deactivate_expired_schedules` | `backend/app/services/signage_service.py` | 545 |  |

#### `backend/app/services/sip2/` (22 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `parse_sip2_date` | `backend/app/services/sip2/messages.py` | 216 |  |
| `_parse_login_request` | `backend/app/services/sip2/messages.py` | 331 | yes |
| `_parse_sc_status_request` | `backend/app/services/sip2/messages.py` | 352 | yes |
| `_parse_patron_status_request` | `backend/app/services/sip2/messages.py` | 371 | yes |
| `_parse_patron_info_request` | `backend/app/services/sip2/messages.py` | 392 | yes |
| `_parse_checkout_request` | `backend/app/services/sip2/messages.py` | 414 | yes |
| `_parse_checkin_request` | `backend/app/services/sip2/messages.py` | 437 | yes |
| `_parse_item_info_request` | `backend/app/services/sip2/messages.py` | 459 | yes |
| `_parse_renew_request` | `backend/app/services/sip2/messages.py` | 479 | yes |
| `_handle_client` | `backend/app/services/sip2/server.py` | 170 | yes |
| `is_running` | `backend/app/services/sip2/server.py` | 363 |  |
| `connection_count` | `backend/app/services/sip2/server.py` | 368 |  |
| `get_sip2_server` | `backend/app/services/sip2/server.py` | 378 |  |
| `init_sip2_server` | `backend/app/services/sip2/server.py` | 383 |  |
| `shutdown_sip2_server` | `backend/app/services/sip2/server.py` | 431 |  |
| `_handle_login` | `backend/app/services/sip2/service.py` | 320 | yes |
| `_handle_sc_status` | `backend/app/services/sip2/service.py` | 371 | yes |
| `_handle_patron_info` | `backend/app/services/sip2/service.py` | 478 | yes |
| `_handle_checkout` | `backend/app/services/sip2/service.py` | 495 | yes |
| `_handle_checkin` | `backend/app/services/sip2/service.py` | 601 | yes |
| `_handle_item_info` | `backend/app/services/sip2/service.py` | 721 | yes |
| `_handle_renew` | `backend/app/services/sip2/service.py` | 808 | yes |

#### `backend/app/services/sip2_service.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_device_by_code` | `backend/app/services/sip2_service.py` | 212 |  |
| `get_online_devices` | `backend/app/services/sip2_service.py` | 490 |  |

#### `backend/app/services/sms_service.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `send_pending_sms` | `backend/app/services/sms_service.py` | 880 |  |

#### `backend/app/services/staff_safety_service.py/` (8 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `acknowledge_panic_alert` | `backend/app/services/staff_safety_service.py` | 80 |  |
| `resolve_panic_alert` | `backend/app/services/staff_safety_service.py` | 93 |  |
| `create_anonymous_pattern` | `backend/app/services/staff_safety_service.py` | 243 |  |
| `create_retaliation_policy` | `backend/app/services/staff_safety_service.py` | 304 |  |
| `create_protection_measure` | `backend/app/services/staff_safety_service.py` | 331 |  |
| `get_staff_protection_measures` | `backend/app/services/staff_safety_service.py` | 354 |  |
| `create_support_resource` | `backend/app/services/staff_safety_service.py` | 381 |  |
| `enforce_data_retention` | `backend/app/services/staff_safety_service.py` | 411 |  |

#### `backend/app/services/staff_schedule_fairness_service.py/` (3 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `validate_schedule` | `backend/app/services/staff_schedule_fairness_service.py` | 613 |  |
| `log_violations` | `backend/app/services/staff_schedule_fairness_service.py` | 654 |  |
| `calculate_schedule_metrics` | `backend/app/services/staff_schedule_fairness_service.py` | 698 |  |

#### `backend/app/services/state_compliance_service.py/` (6 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_record_deletion_date` | `backend/app/services/state_compliance_service.py` | 340 |  |
| `calculate_le_response_deadline` | `backend/app/services/state_compliance_service.py` | 410 |  |
| `get_report_template` | `backend/app/services/state_compliance_service.py` | 476 |  |
| `create_local_config` | `backend/app/services/state_compliance_service.py` | 721 |  |
| `create_regulation_monitor` | `backend/app/services/state_compliance_service.py` | 813 |  |
| `create_regulation_alert` | `backend/app/services/state_compliance_service.py` | 868 |  |

#### `backend/app/services/storage_service.py/` (4 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `delete_file` | `backend/app/services/storage_service.py` | 450 |  |
| `file_exists` | `backend/app/services/storage_service.py` | 454 |  |
| `get_file_url` | `backend/app/services/storage_service.py` | 458 |  |
| `move_to_trash` | `backend/app/services/storage_service.py` | 462 |  |

#### `backend/app/services/strategic_leadership_service.py/` (16 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `create_initiative` | `backend/app/services/strategic_leadership_service.py` | 30 |  |
| `get_initiatives_for_plan` | `backend/app/services/strategic_leadership_service.py` | 47 |  |
| `link_board_decision` | `backend/app/services/strategic_leadership_service.py` | 68 |  |
| `create_kpi` | `backend/app/services/strategic_leadership_service.py` | 99 |  |
| `record_kpi_value` | `backend/app/services/strategic_leadership_service.py` | 117 |  |
| `get_kpi_dashboard_data` | `backend/app/services/strategic_leadership_service.py` | 197 |  |
| `record_budget_transaction` | `backend/app/services/strategic_leadership_service.py` | 275 |  |
| `get_budget_summary` | `backend/app/services/strategic_leadership_service.py` | 314 |  |
| `create_risk` | `backend/app/services/strategic_leadership_service.py` | 381 |  |
| `create_mitigation_strategy` | `backend/app/services/strategic_leadership_service.py` | 421 |  |
| `conduct_risk_assessment` | `backend/app/services/strategic_leadership_service.py` | 443 |  |
| `get_risk_register` | `backend/app/services/strategic_leadership_service.py` | 480 |  |
| `create_executive_dashboard` | `backend/app/services/strategic_leadership_service.py` | 542 |  |
| `add_dashboard_widget` | `backend/app/services/strategic_leadership_service.py` | 560 |  |
| `generate_executive_report` | `backend/app/services/strategic_leadership_service.py` | 576 |  |
| `get_executive_summary` | `backend/app/services/strategic_leadership_service.py` | 671 |  |

#### `backend/app/services/strategic_service.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `update_goal_progress` | `backend/app/services/strategic_service.py` | 637 |  |
| `update_goal_status` | `backend/app/services/strategic_service.py` | 660 |  |

#### `backend/app/services/suspension_service.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `check_and_auto_suspend_for_fines` | `backend/app/services/suspension_service.py` | 149 |  |
| `process_expired_suspensions` | `backend/app/services/suspension_service.py` | 698 |  |

#### `backend/app/services/system_status_service.py/` (3 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `check_and_auto_report` | `backend/app/services/system_status_service.py` | 127 |  |
| `auto_resolve_if_healthy` | `backend/app/services/system_status_service.py` | 208 |  |
| `get_component_status` | `backend/app/services/system_status_service.py` | 260 |  |

#### `backend/app/services/tax_compliance_service.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `check_is_fatca_exempt` | `backend/app/services/tax_compliance_service.py` | 362 |  |
| `record_dispute` | `backend/app/services/tax_compliance_service.py` | 389 |  |

#### `backend/app/services/tech_booking_service.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_conflicting_bookings` | `backend/app/services/tech_booking_service.py` | 80 |  |

#### `backend/app/services/teen_volunteer_service.py/` (5 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `approve_teen_volunteer` | `backend/app/services/teen_volunteer_service.py` | 130 |  |
| `approve_consent` | `backend/app/services/teen_volunteer_service.py` | 197 |  |
| `generate_letter` | `backend/app/services/teen_volunteer_service.py` | 470 |  |
| `complete_mentorship` | `backend/app/services/teen_volunteer_service.py` | 542 |  |
| `check_and_award_milestones` | `backend/app/services/teen_volunteer_service.py` | 649 |  |

#### `backend/app/services/transit_service.py/` (11 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_transit_request_for_item` | `backend/app/services/transit_service.py` | 102 |  |
| `mark_item_in_transit` | `backend/app/services/transit_service.py` | 233 |  |
| `mark_lost_in_transit` | `backend/app/services/transit_service.py` | 283 |  |
| `get_shipment_by_number` | `backend/app/services/transit_service.py` | 398 |  |
| `receive_shipment_item` | `backend/app/services/transit_service.py` | 567 |  |
| `create_return_transit_if_needed` | `backend/app/services/transit_service.py` | 674 |  |
| `create_hold_fulfillment_transit` | `backend/app/services/transit_service.py` | 706 |  |
| `get_pending_hold_transits` | `backend/app/services/transit_service.py` | 726 |  |
| `create_rebalancing_transit` | `backend/app/services/transit_service.py` | 741 |  |
| `get_items_in_transit_to_branch` | `backend/app/services/transit_service.py` | 836 |  |
| `get_items_awaiting_shipment` | `backend/app/services/transit_service.py` | 846 |  |

#### `backend/app/services/trending_service.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `reset_cache_metrics` | `backend/app/services/trending_service.py` | 68 |  |
| `bulk_update_trending_scores` | `backend/app/services/trending_service.py` | 334 |  |

#### `backend/app/services/unified_circulation_service.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_checkout_history` | `backend/app/services/unified_circulation_service.py` | 840 |  |
| `check_renewal_limit` | `backend/app/services/unified_circulation_service.py` | 904 |  |

#### `backend/app/services/unified_compliance_service.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `log_staff_access` | `backend/app/services/unified_compliance_service.py` | 213 |  |

#### `backend/app/services/unified_reversal_service.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `_get_user` | `backend/app/services/unified_reversal_service.py` | 86 | yes |

#### `backend/app/services/unified_scheduler.py/` (4 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `pause_job` | `backend/app/services/unified_scheduler.py` | 217 |  |
| `resume_job` | `backend/app/services/unified_scheduler.py` | 240 |  |
| `record_execution` | `backend/app/services/unified_scheduler.py` | 309 |  |
| `get_execution_history` | `backend/app/services/unified_scheduler.py` | 325 |  |

#### `backend/app/services/unified_search_service.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `overdrive` | `backend/app/services/unified_search_service.py` | 166 |  |

#### `backend/app/services/unsubscribe_service.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `generate_list_unsubscribe_header` | `backend/app/services/unsubscribe_service.py` | 98 |  |

#### `backend/app/services/validation_service.py/` (12 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `validate_name` | `backend/app/services/validation_service.py` | 140 |  |
| `validate_slug` | `backend/app/services/validation_service.py` | 170 |  |
| `validate_url` | `backend/app/services/validation_service.py` | 199 |  |
| `validate_range` | `backend/app/services/validation_service.py` | 235 |  |
| `validate_enum` | `backend/app/services/validation_service.py` | 265 |  |
| `check_user_exists` | `backend/app/services/validation_service.py` | 294 |  |
| `check_user_by_email_exists` | `backend/app/services/validation_service.py` | 327 |  |
| `check_catalog_item_exists` | `backend/app/services/validation_service.py` | 363 |  |
| `check_entity_exists` | `backend/app/services/validation_service.py` | 398 |  |
| `validate_status_transition` | `backend/app/services/validation_service.py` | 436 |  |
| `validate_non_empty_string` | `backend/app/services/validation_service.py` | 468 |  |
| `validate_positive_integer` | `backend/app/services/validation_service.py` | 506 |  |

#### `backend/app/services/version_history_service.py/` (3 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `record_soft_delete` | `backend/app/services/version_history_service.py` | 118 |  |
| `record_restore` | `backend/app/services/version_history_service.py` | 165 |  |
| `get_changes_for_user` | `backend/app/services/version_history_service.py` | 379 |  |

#### `backend/app/services/virus_scanner.py/` (3 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `is_safe` | `backend/app/services/virus_scanner.py` | 47 |  |
| `_is_clamd_available` | `backend/app/services/virus_scanner.py` | 178 | yes |
| `reset_scanner` | `backend/app/services/virus_scanner.py` | 493 |  |

#### `backend/app/services/volunteer_service.py/` (6 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `update_volunteer_status` | `backend/app/services/volunteer_service.py` | 84 |  |
| `complete_background_check` | `backend/app/services/volunteer_service.py` | 289 |  |
| `approve_background_check` | `backend/app/services/volunteer_service.py` | 316 |  |
| `complete_shift` | `backend/app/services/volunteer_service.py` | 533 |  |
| `submit_hour_log` | `backend/app/services/volunteer_service.py` | 595 |  |
| `check_and_award_milestones` | `backend/app/services/volunteer_service.py` | 769 |  |

#### `backend/app/services/walk_in_service.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `notify_queue_patrons` | `backend/app/services/walk_in_service.py` | 432 |  |
| `_send_text_notification` | `backend/app/services/walk_in_service.py` | 542 | yes |

#### `backend/app/services/work_relationship_service.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `find_all_related_by_type` | `backend/app/services/work_relationship_service.py` | 181 |  |
| `update_cross_format_discovery_cache` | `backend/app/services/work_relationship_service.py` | 279 |  |

#### `backend/app/services/workflow_event_integration.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `register_workflow_subscribers` | `backend/app/services/workflow_event_integration.py` | 119 |  |
| `_handler` | `backend/app/services/workflow_event_integration.py` | 131 | yes |

#### `backend/app/services/z3950_service.py/` (7 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `_load_z3950_sources` | `backend/app/services/z3950_service.py` | 39 | yes |
| `get_available_sources` | `backend/app/services/z3950_service.py` | 125 |  |
| `get_source_config` | `backend/app/services/z3950_service.py` | 129 |  |
| `parse_marc_record` | `backend/app/services/z3950_service.py` | 133 |  |
| `search_by_title` | `backend/app/services/z3950_service.py` | 171 |  |
| `search_by_author` | `backend/app/services/z3950_service.py` | 192 |  |
| `mark_fields_as_imported` | `backend/app/services/z3950_service.py` | 611 |  |

#### `backend/app/tests/conftest.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `db` | `backend/app/tests/conftest.py` | 58 |  |

#### `backend/app/tests/conftest_405.py/` (15 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `endpoint_report_data` | `backend/app/tests/conftest_405.py` | 20 |  |
| `endpoint_methods_map` | `backend/app/tests/conftest_405.py` | 48 |  |
| `high_traffic_endpoints` | `backend/app/tests/conftest_405.py` | 69 |  |
| `method_test_data` | `backend/app/tests/conftest_405.py` | 94 |  |
| `expected_error_codes` | `backend/app/tests/conftest_405.py` | 105 |  |
| `mock_endpoint_data` | `backend/app/tests/conftest_405.py` | 117 |  |
| `has_method_support` | `backend/app/tests/conftest_405.py` | 133 |  |
| `has_crud_consistency` | `backend/app/tests/conftest_405.py` | 138 |  |
| `get_missing_methods` | `backend/app/tests/conftest_405.py` | 150 |  |
| `validate_no_405` | `backend/app/tests/conftest_405.py` | 155 |  |
| `endpoint_validator` | `backend/app/tests/conftest_405.py` | 161 |  |
| `pytest_configure` | `backend/app/tests/conftest_405.py` | 168 |  |
| `log_test_environment` | `backend/app/tests/conftest_405.py` | 185 |  |
| `generate_session_report` | `backend/app/tests/conftest_405.py` | 213 |  |
| `write_report` | `backend/app/tests/conftest_405.py` | 237 |  |

#### `backend/app/utils/circuit_breaker.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `call` | `backend/app/utils/circuit_breaker.py` | 152 |  |
| `get_or_create` | `backend/app/utils/circuit_breaker.py` | 208 |  |

#### `backend/app/utils/identifier_normalizer.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `normalize_oclc` | `backend/app/utils/identifier_normalizer.py` | 273 |  |

#### `backend/app/utils/japanese_name_handler.py/` (8 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `from_display_name` | `backend/app/utils/japanese_name_handler.py` | 69 |  |
| `is_hiragana` | `backend/app/utils/japanese_name_handler.py` | 252 |  |
| `is_katakana` | `backend/app/utils/japanese_name_handler.py` | 260 |  |
| `hiragana_to_katakana` | `backend/app/utils/japanese_name_handler.py` | 268 |  |
| `katakana_to_hiragana` | `backend/app/utils/japanese_name_handler.py` | 280 |  |
| `parse_japanese_name` | `backend/app/utils/japanese_name_handler.py` | 292 |  |
| `find_matching_names` | `backend/app/utils/japanese_name_handler.py` | 374 |  |
| `get_all_names` | `backend/app/utils/japanese_name_handler.py` | 439 |  |

#### `backend/app/utils/pagination_utils.py/` (2 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `get_pagination_metadata` | `backend/app/utils/pagination_utils.py` | 77 |  |
| `validate_pagination_params` | `backend/app/utils/pagination_utils.py` | 113 |  |

#### `backend/app/utils/range_response.py/` (4 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `length` | `backend/app/utils/range_response.py` | 73 |  |
| `supports_range_requests` | `backend/app/utils/range_response.py` | 616 |  |
| `get_if_range_header` | `backend/app/utils/range_response.py` | 629 |  |
| `create_range_response_for_bytes` | `backend/app/utils/range_response.py` | 645 |  |

#### `backend/app/utils/title_extraction_utils.py/` (1 functions)

| Function | File | Line | Private |
|----------|------|------|---------|
| `extract_title_variants` | `backend/app/utils/title_extraction_utils.py` | 82 |  |

### 2b. Orphan Python Modules (Never Imported)

**174 modules** found that are never imported by any other app module.

> These files may be standalone scripts, unused modules, or loaded dynamically.

| Module | File |
|--------|------|
| `__init__minimal` | `backend/app/models/__init__minimal.py` |
| `account_jobs` | `backend/app/services/account_jobs.py` |
| `acquisition_external` | `backend/app/api/v1/acquisition_external.py` |
| `acquisition_po` | `backend/app/api/v1/acquisition_po.py` |
| `acquisition_selection` | `backend/app/api/v1/acquisition_selection.py` |
| `acquisition_vendors` | `backend/app/api/v1/acquisition_vendors.py` |
| `action_items` | `backend/app/api/v1/board/action_items.py` |
| `api_contracts` | `backend/app/domain/api_contracts.py` |
| `audit_reversal` | `backend/app/api/v1/audit_reversal.py` |
| `authors` | `backend/app/api/v1/indie/authors.py` |
| `autocomplete_service_cached` | `backend/app/services/autocomplete_service_cached.py` |
| `autocomplete_service_optimized` | `backend/app/services/autocomplete_service_optimized.py` |
| `barcode_service` | `backend/app/services/barcode_service.py` |
| `base_client` | `backend/app/services/federated_search/base_client.py` |
| `board_audit_service` | `backend/app/services/board_audit_service.py` |
| `board_committees` | `backend/app/api/v1/board_committees.py` |
| `board_motions` | `backend/app/api/v1/board_motions.py` |
| `board_report_scheduler` | `backend/app/services/board_report_scheduler.py` |
| `book_club_service` | `backend/app/services/book_club_service.py` |
| `bridge_repository` | `backend/app/infrastructure/migration/bridge_repository.py` |
| `cache_key_normalizer` | `backend/app/services/search/cache_key_normalizer.py` |
| `cache_strategies` | `backend/app/core/cache_strategies.py` |
| `cannabis_strains` | `backend/app/api/v1/cannabis_strains.py` |
| `card_applications` | `backend/app/api/v1/card_applications.py` |
| `cataloging` | `backend/app/models/cataloging.py` |
| `certificate_monitor_service` | `backend/app/services/certificate_monitor_service.py` |
| `checkout_facade_service` | `backend/app/services/checkout_facade_service.py` |
| `checkout_problem_resolution` | `backend/app/services/checkout_problem_resolution.py` |
| `checkout_resolution_service` | `backend/app/services/checkout_resolution_service.py` |
| `circulation_service` | `backend/app/services/circulation_service.py` |
| `circulation_unified_router` | `backend/app/api/v1/circulation_unified_router.py` |
| `cohorts` | `backend/app/api/v1/cohorts.py` |
| `collection_alerts` | `backend/app/api/v1/staff/collection_alerts.py` |
| `committees` | `backend/app/api/v1/board/committees.py` |
| `computer_jobs` | `backend/app/services/computer_jobs.py` |
| `computer_service` | `backend/app/services/computer_service.py` |
| `config_manager` | `backend/app/services/federated_search/config_manager.py` |
| `conftest_405` | `backend/app/tests/conftest_405.py` |
| `consortium_billing_scheduler` | `backend/app/services/consortium_billing_scheduler.py` |
| `consortiums` | `backend/app/api/v1/consortiums.py` |
| `content` | `backend/app/api/v1/indie/content.py` |
| `context_map` | `backend/app/domain/context_map.py` |
| `daily_alerts_service` | `backend/app/services/daily_alerts_service.py` |
| `dashboard_integration` | `backend/app/core/dashboard_integration.py` |
| `data_retention_service` | `backend/app/services/data_retention_service.py` |
| `deduplication` | `backend/app/services/federated_search/deduplication.py` |
| `delivery_notification_service` | `backend/app/services/delivery_notification_service.py` |
| `directory` | `backend/app/api/v1/staff/directory.py` |
| `discovery` | `backend/app/api/v1/indie/discovery.py` |
| `discovery_collections` | `backend/app/api/v1/indie/discovery_collections.py` |
| `discovery_facade_service` | `backend/app/services/discovery_facade_service.py` |
| `discovery_search` | `backend/app/api/v1/indie/discovery_search.py` |
| `email_service` | `backend/app/services/email_service.py` |
| `engagement` | `backend/app/api/v1/indie/engagement.py` |
| `equipment_reports_service` | `backend/app/services/equipment_reports_service.py` |
| `error_recovery` | `backend/app/api/v1/staff/error_recovery.py` |
| `event_wiring` | `backend/app/domain/event_wiring.py` |
| `exception_handlers` | `backend/app/core/exception_handlers.py` |
| `faq_chatbot` | `backend/app/api/v1/faq_chatbot.py` |
| `fine_jobs` | `backend/app/services/fine_jobs.py` |
| `fine_policy` | `backend/app/core/fine_policy.py` |
| `focus_time_notifications` | `backend/app/services/focus_time_notifications.py` |
| `fund_service` | `backend/app/services/fund_service.py` |
| `geocoding_service` | `backend/app/services/geocoding_service.py` |
| `helpers` | `backend/app/api/v1/legal/helpers.py` |
| `import_routes` | `backend/app/api/v1/import_routes.py` |
| `indie_admin_advanced` | `backend/app/api/v1/indie_admin_advanced.py` |
| `indie_audiobook_service` | `backend/app/services/indie_audiobook_service.py` |
| `indie_content` | `backend/app/api/v1/indie_content.py` |
| `indie_ebook_borrowing_service` | `backend/app/services/indie_ebook_borrowing_service.py` |
| `indie_engagement` | `backend/app/api/v1/indie_engagement.py` |
| `indie_lending` | `backend/app/api/v1/indie_lending.py` |
| `indie_marc` | `backend/app/api/v1/indie_marc.py` |
| `indie_recommendations` | `backend/app/api/v1/indie_recommendations.py` |
| `indie_review` | `backend/app/api/v1/indie_review.py` |
| `indie_royalties` | `backend/app/api/v1/indie_royalties.py` |
| `indie_stripe_connect` | `backend/app/api/v1/indie_stripe_connect.py` |
| `japanese_name_service` | `backend/app/services/japanese_name_service.py` |
| `job_executor` | `backend/app/services/job_executor.py` |
| `job_heartbeat` | `backend/app/services/schedulers/job_heartbeat.py` |
| `job_manager` | `backend/app/services/job_manager.py` |
| `job_registry` | `backend/app/services/job_registry.py` |
| `job_retry_handler` | `backend/app/services/job_retry_handler.py` |
| `knowledge` | `backend/app/api/v1/staff/knowledge.py` |
| `law_enforcement` | `backend/app/api/v1/law_enforcement.py` |
| `lcsh` | `backend/app/api/v1/lcsh.py` |
| `leaderboard_service` | `backend/app/services/leaderboard_service.py` |
| `lending` | `backend/app/api/v1/indie/lending.py` |
| `literacy_confidentiality` | `backend/app/models/literacy_confidentiality.py` |
| `literacy_learners` | `backend/app/api/v1/literacy_learners.py` |
| `literacy_partnerships` | `backend/app/models/literacy_partnerships.py` |
| `literacy_resource_service` | `backend/app/services/literacy_resource_service.py` |
| `literacy_tutors` | `backend/app/api/v1/literacy_tutors.py` |
| `lost_item_service` | `backend/app/services/lost_item_service.py` |
| `mailchimp_service` | `backend/app/services/mailchimp_service.py` |
| `marc` | `backend/app/api/v1/indie/marc.py` |
| `medical_emergency_alerts` | `backend/app/api/v1/staff/medical_emergency_alerts.py` |
| `meetings` | `backend/app/api/v1/board/meetings.py` |
| `members` | `backend/app/api/v1/board/members.py` |
| `memory_utils` | `backend/app/core/memory_utils.py` |
| `migration_strategy` | `backend/app/infrastructure/migration/migration_strategy.py` |
| `motions` | `backend/app/api/v1/board/motions.py` |
| `new_arrivals_service` | `backend/app/services/new_arrivals_service.py` |
| `notices` | `backend/app/api/v1/board/notices.py` |
| `notification_events` | `backend/app/infrastructure/event_store/notification_events.py` |
| `notification_retry_job` | `backend/app/services/schedulers/notification_retry_job.py` |
| `notification_service_compat` | `backend/app/services/notification_service_compat.py` |
| `notification_tracker` | `backend/app/core/notification_tracker.py` |
| `notification_types` | `backend/app/schemas/notification_types.py` |
| `operations_audit_service` | `backend/app/services/operations_audit_service.py` |
| `optimized_queries` | `backend/app/core/optimized_queries.py` |
| `overdrive_sync_service` | `backend/app/services/overdrive_sync_service.py` |
| `overdrive_token_service` | `backend/app/services/overdrive_token_service.py` |
| `overdrive_webhooks` | `backend/app/api/v1/overdrive_webhooks.py` |
| `panic_alert_escalation_service` | `backend/app/services/panic_alert_escalation_service.py` |
| `patron_claims_returned` | `backend/app/api/v1/patron_claims_returned.py` |
| `patron_engagement` | `backend/app/api/v1/patron_engagement.py` |
| `patron_operations` | `backend/app/api/v1/staff/patron_operations.py` |
| `patron_ws` | `backend/app/api/v1/patron_ws.py` |
| `patrons_account_helpers` | `backend/app/api/v1/staff/patrons_account_helpers.py` |
| `patrons_account_schemas` | `backend/app/api/v1/staff/patrons_account_schemas.py` |
| `patrons_schemas` | `backend/app/api/v1/staff/patrons_schemas.py` |
| `patrons_search_optimized` | `backend/app/api/v1/staff/patrons_search_optimized.py` |
| `payout_notification_service` | `backend/app/services/payout_notification_service.py` |
| `pdf_exports` | `backend/app/api/v1/board/pdf_exports.py` |
| `performance_middleware` | `backend/app/middleware/performance_middleware.py` |
| `print_notice_pdf` | `backend/app/services/print_notice_pdf.py` |
| `print_notices` | `backend/app/api/v1/print_notices.py` |
| `prize_service` | `backend/app/services/prize_service.py` |
| `public_records` | `backend/app/api/v1/public_records.py` |
| `publishers` | `backend/app/api/v1/publishers.py` |
| `query_analyzer` | `backend/app/core/query_analyzer.py` |
| `query_debugger` | `backend/app/core/query_debugger.py` |
| `query_profiler` | `backend/app/core/query_profiler.py` |
| `reading_lists` | `backend/app/api/v1/indie/reading_lists.py` |
| `recommendations` | `backend/app/api/v1/indie/recommendations.py` |
| `registry_backup` | `backend/app/api/v1/registry_backup.py` |
| `reversal_service_compat` | `backend/app/services/reversal_service_compat.py` |
| `review` | `backend/app/api/v1/indie/review.py` |
| `review_response_notification_service` | `backend/app/services/review_response_notification_service.py` |
| `rfid_service` | `backend/app/services/rfid_service.py` |
| `room_seed_data` | `backend/app/services/room_seed_data.py` |
| `rubrics` | `backend/app/api/v1/rubrics.py` |
| `safety` | `backend/app/api/v1/staff/safety.py` |
| `schedule_utils` | `backend/app/services/schedule_utils.py` |
| `scheduling_strategies` | `backend/app/services/scheduling_strategies.py` |
| `school_reading_partnerships` | `backend/app/api/v1/school_reading_partnerships.py` |
| `search_service_cached` | `backend/app/services/search/search_service_cached.py` |
| `shift_swap_validation` | `backend/app/services/shift_swap_validation.py` |
| `signage_advanced_service` | `backend/app/services/signage_advanced_service.py` |
| `sparql` | `backend/app/api/v1/sparql.py` |
| `sru_client` | `backend/app/services/federated_search/sru_client.py` |
| `staff_outreach` | `backend/app/api/v1/staff_outreach.py` |
| `staff_panic_alerts` | `backend/app/api/v1/staff_panic_alerts.py` |
| `staff_patrons_account` | `backend/app/api/v1/staff_patrons_account.py` |
| `staff_picks` | `backend/app/schemas/staff_picks.py` |
| `staff_schedule_fairness_service` | `backend/app/services/staff_schedule_fairness_service.py` |
| `strategic_admin` | `backend/app/api/v1/strategic_admin.py` |
| `strategic_analytics_service` | `backend/app/services/strategic_analytics_service.py` |
| `strategic_board` | `backend/app/api/v1/strategic_board.py` |
| `strategic_goals` | `backend/app/api/v1/strategic_goals.py` |
| `strategic_leadership_service` | `backend/app/services/strategic_leadership_service.py` |
| `strategic_milestones` | `backend/app/api/v1/strategic_milestones.py` |
| `strategic_plans` | `backend/app/api/v1/strategic_plans.py` |
| `support` | `backend/app/api/v1/support.py` |
| `system_status_service` | `backend/app/services/system_status_service.py` |
| `tech_booking_service` | `backend/app/services/tech_booking_service.py` |
| `unified_reports` | `backend/app/api/v1/unified_reports.py` |
| `unified_reversal_service` | `backend/app/services/unified_reversal_service.py` |
| `urls_config` | `backend/app/core/urls_config.py` |
| `utils` | `backend/app/api/v1/staff_lost_damaged/utils.py` |
| `votes` | `backend/app/api/v1/board/votes.py` |
| `voting` | `backend/app/api/v1/board/voting.py` |
| `workflow_event_integration` | `backend/app/services/workflow_event_integration.py` |

### 2c. Unused TypeScript Exports

**2249 exports** are never imported by other frontend modules.

> Some may be used via dynamic imports, re-exported, or referenced in config files.

#### `frontend/src/api/ai-settings-api.ts/` (12 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `AIConfigUpdate` | type | `frontend/src/api/ai-settings-api.ts` | 21 |
| `OllamaModelInfo` | type | `frontend/src/api/ai-settings-api.ts` | 25 |
| `TestGenerationRequest` | type | `frontend/src/api/ai-settings-api.ts` | 39 |
| `getAllAIConfigs` | function | `frontend/src/api/ai-settings-api.ts` | 74 |
| `getAIConfig` | function | `frontend/src/api/ai-settings-api.ts` | 90 |
| `updateAIConfig` | function | `frontend/src/api/ai-settings-api.ts` | 110 |
| `getOllamaStatus` | function | `frontend/src/api/ai-settings-api.ts` | 135 |
| `testAIGeneration` | function | `frontend/src/api/ai-settings-api.ts` | 149 |
| `pullOllamaModel` | function | `frontend/src/api/ai-settings-api.ts` | 171 |
| `getAIStats` | function | `frontend/src/api/ai-settings-api.ts` | 195 |
| `COMMON_AI_MODELS` | const | `frontend/src/api/ai-settings-api.ts` | 211 |
| `DEFAULT_GENERATION_PARAMS` | const | `frontend/src/api/ai-settings-api.ts` | 223 |

#### `frontend/src/api/ai-tools-api.ts/` (3 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `ChatRequest` | type | `frontend/src/api/ai-tools-api.ts` | 10 |
| `getAITool` | function | `frontend/src/api/ai-tools-api.ts` | 40 |
| `sendChatMessage` | function | `frontend/src/api/ai-tools-api.ts` | 51 |

#### `frontend/src/api/analytics-api.ts/` (25 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `DormancyBreakdown` | type | `frontend/src/api/analytics-api.ts` | 34 |
| `DriftingItem` | type | `frontend/src/api/analytics-api.ts` | 55 |
| `TopReader` | type | `frontend/src/api/analytics-api.ts` | 76 |
| `CirculationTrend` | type | `frontend/src/api/analytics-api.ts` | 115 |
| `getAnalyticsDashboard` | function | `frontend/src/api/analytics-api.ts` | 131 |
| `DriftingItemEnhanced` | type | `frontend/src/api/analytics-api.ts` | 326 |
| `getCirculationStatsEnhanced` | function | `frontend/src/api/analytics-api.ts` | 334 |
| `getCollectionHealthEnhanced` | function | `frontend/src/api/analytics-api.ts` | 349 |
| `getPatronEngagementEnhanced` | function | `frontend/src/api/analytics-api.ts` | 361 |
| `getReadingStatsEnhanced` | function | `frontend/src/api/analytics-api.ts` | 376 |
| `getFineStatsEnhanced` | function | `frontend/src/api/analytics-api.ts` | 391 |
| `getCirculationTrendsEnhanced` | function | `frontend/src/api/analytics-api.ts` | 446 |
| `getDriftingItemsEnhanced` | function | `frontend/src/api/analytics-api.ts` | 461 |
| `CirculationTrendPoint` | type | `frontend/src/api/analytics-api.ts` | 478 |
| `DayOfWeekData` | type | `frontend/src/api/analytics-api.ts` | 484 |
| `PopularItemEntry` | type | `frontend/src/api/analytics-api.ts` | 502 |
| `CategoryCount` | type | `frontend/src/api/analytics-api.ts` | 514 |
| `FineTrendPoint` | type | `frontend/src/api/analytics-api.ts` | 526 |
| `FineAgingBracket` | type | `frontend/src/api/analytics-api.ts` | 541 |
| `PaymentMethodEntry` | type | `frontend/src/api/analytics-api.ts` | 552 |
| `WaiverReason` | type | `frontend/src/api/analytics-api.ts` | 564 |
| `RegistrationTrendPoint` | type | `frontend/src/api/analytics-api.ts` | 577 |
| `ActivityDistribution` | type | `frontend/src/api/analytics-api.ts` | 582 |
| `TopActivePatron` | type | `frontend/src/api/analytics-api.ts` | 587 |
| `CategoryUsage` | type | `frontend/src/api/analytics-api.ts` | 604 |

#### `frontend/src/api/announcements-api.ts/` (2 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `AnnouncementUpdateData` | type | `frontend/src/api/announcements-api.ts` | 33 |
| `getAnnouncementStats` | function | `frontend/src/api/announcements-api.ts` | 148 |

#### `frontend/src/api/api-status-api.ts/` (8 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `ApiEndpointStatus` | type | `frontend/src/api/api-status-api.ts` | 12 |
| `ApiStatusSummary` | type | `frontend/src/api/api-status-api.ts` | 22 |
| `getApiEndpointsStatus` | function | `frontend/src/api/api-status-api.ts` | 50 |
| `getApiStatusSummary` | function | `frontend/src/api/api-status-api.ts` | 66 |
| `getApiStatusDashboardUrl` | function | `frontend/src/api/api-status-api.ts` | 83 |
| `isSystemOperational` | function | `frontend/src/api/api-status-api.ts` | 92 |
| `getEndpointCounts` | function | `frontend/src/api/api-status-api.ts` | 99 |
| `filterEndpointsByStatus` | function | `frontend/src/api/api-status-api.ts` | 116 |

#### `frontend/src/api/attendance-api.ts/` (3 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `updateAttendanceSession` | function | `frontend/src/api/attendance-api.ts` | 141 |
| `checkInQR` | function | `frontend/src/api/attendance-api.ts` | 160 |
| `getAttendanceTrends` | function | `frontend/src/api/attendance-api.ts` | 223 |

#### `frontend/src/api/book-challenges-api.ts/` (4 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `ChallengeListParams` | type | `frontend/src/api/book-challenges-api.ts` | 271 |
| `deleteResource` | const | `frontend/src/api/book-challenges-api.ts` | 418 |
| `deleteChallenge` | const | `frontend/src/api/book-challenges-api.ts` | 435 |
| `getExportChallengesUrl` | function | `frontend/src/api/book-challenges-api.ts` | 450 |

#### `frontend/src/api/branch-api.ts/` (37 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `BranchStatus` | type | `frontend/src/api/branch-api.ts` | 6 |
| `getBranch` | function | `frontend/src/api/branch-api.ts` | 87 |
| `calculateDistance` | function | `frontend/src/api/branch-api.ts` | 103 |
| `LibrarySystemCreate` | type | `frontend/src/api/branch-api.ts` | 243 |
| `LibrarySystemUpdate` | type | `frontend/src/api/branch-api.ts` | 264 |
| `SystemSettingsUpdate` | type | `frontend/src/api/branch-api.ts` | 317 |
| `RegionCreate` | type | `frontend/src/api/branch-api.ts` | 360 |
| `RegionUpdate` | type | `frontend/src/api/branch-api.ts` | 368 |
| `BranchUpdate` | type | `frontend/src/api/branch-api.ts` | 377 |
| `DayOfWeek` | type | `frontend/src/api/branch-api.ts` | 413 |
| `BranchHoursUpdate` | type | `frontend/src/api/branch-api.ts` | 415 |
| `FloatingCollectionType` | type | `frontend/src/api/branch-api.ts` | 473 |
| `BranchSettingsUpdate` | type | `frontend/src/api/branch-api.ts` | 497 |
| `TransitStatus` | type | `frontend/src/api/branch-api.ts` | 518 |
| `TransitPriority` | type | `frontend/src/api/branch-api.ts` | 519 |
| `TransitReason` | type | `frontend/src/api/branch-api.ts` | 520 |
| `TransitRequestCreate` | type | `frontend/src/api/branch-api.ts` | 547 |
| `TransitShipmentCreate` | type | `frontend/src/api/branch-api.ts` | 575 |
| `BranchItemCopyCreate` | type | `frontend/src/api/branch-api.ts` | 611 |
| `createLibrarySystem` | function | `frontend/src/api/branch-api.ts` | 623 |
| `updateLibrarySystem` | function | `frontend/src/api/branch-api.ts` | 633 |
| `updateSystemSettings` | function | `frontend/src/api/branch-api.ts` | 643 |
| `createRegion` | function | `frontend/src/api/branch-api.ts` | 655 |
| `updateRegion` | function | `frontend/src/api/branch-api.ts` | 665 |
| `updateBranch` | function | `frontend/src/api/branch-api.ts` | 677 |
| `setBranchHours` | function | `frontend/src/api/branch-api.ts` | 687 |
| `updateBranchSettings` | function | `frontend/src/api/branch-api.ts` | 711 |
| `createTransitRequest` | function | `frontend/src/api/branch-api.ts` | 723 |
| `approveTransitRequest` | function | `frontend/src/api/branch-api.ts` | 733 |
| `pickupTransitRequest` | function | `frontend/src/api/branch-api.ts` | 742 |
| `receiveTransitRequest` | function | `frontend/src/api/branch-api.ts` | 751 |
| `cancelTransitRequest` | function | `frontend/src/api/branch-api.ts` | 760 |
| `createTransitShipment` | function | `frontend/src/api/branch-api.ts` | 774 |
| `addItemToShipment` | function | `frontend/src/api/branch-api.ts` | 784 |
| `shipShipment` | function | `frontend/src/api/branch-api.ts` | 795 |
| `receiveShipment` | function | `frontend/src/api/branch-api.ts` | 807 |
| `addItemToBranch` | function | `frontend/src/api/branch-api.ts` | 818 |

#### `frontend/src/api/certificates-api.ts/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `issueCertificate` | function | `frontend/src/api/certificates-api.ts` | 23 |

#### `frontend/src/api/cipa-compliance-api.ts/` (25 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `PolicyAcceptanceRequest` | type | `frontend/src/api/cipa-compliance-api.ts` | 8 |
| `FilterBypassRequest` | type | `frontend/src/api/cipa-compliance-api.ts` | 56 |
| `FilterBypassRevoke` | type | `frontend/src/api/cipa-compliance-api.ts` | 87 |
| `ComputerSessionStatus` | type | `frontend/src/api/cipa-compliance-api.ts` | 92 |
| `ComputerSessionStart` | type | `frontend/src/api/cipa-compliance-api.ts` | 94 |
| `ComputerSessionEnd` | type | `frontend/src/api/cipa-compliance-api.ts` | 100 |
| `ComputerSessionExtend` | type | `frontend/src/api/cipa-compliance-api.ts` | 124 |
| `CIPAReportRequest` | type | `frontend/src/api/cipa-compliance-api.ts` | 153 |
| `CIPAReportSummary` | type | `frontend/src/api/cipa-compliance-api.ts` | 159 |
| `WorkstationStatus` | type | `frontend/src/api/cipa-compliance-api.ts` | 187 |
| `WorkstationStatusList` | type | `frontend/src/api/cipa-compliance-api.ts` | 199 |
| `BYPASS_REASON_LABELS` | const | `frontend/src/api/cipa-compliance-api.ts` | 207 |
| `BYPASS_STATUS_LABELS` | const | `frontend/src/api/cipa-compliance-api.ts` | 217 |
| `POLICY_TYPE_LABELS` | const | `frontend/src/api/cipa-compliance-api.ts` | 223 |
| `acceptInternetPolicy` | function | `frontend/src/api/cipa-compliance-api.ts` | 235 |
| `checkPolicyAcceptance` | function | `frontend/src/api/cipa-compliance-api.ts` | 257 |
| `getCurrentPolicy` | function | `frontend/src/api/cipa-compliance-api.ts` | 284 |
| `createFilterBypass` | function | `frontend/src/api/cipa-compliance-api.ts` | 305 |
| `listFilterBypasses` | function | `frontend/src/api/cipa-compliance-api.ts` | 327 |
| `revokeFilterBypass` | function | `frontend/src/api/cipa-compliance-api.ts` | 361 |
| `startComputerSession` | function | `frontend/src/api/cipa-compliance-api.ts` | 386 |
| `endComputerSession` | function | `frontend/src/api/cipa-compliance-api.ts` | 408 |
| `getActiveSessions` | function | `frontend/src/api/cipa-compliance-api.ts` | 431 |
| `getCIPADashboard` | function | `frontend/src/api/cipa-compliance-api.ts` | 455 |
| `generateCIPAReport` | function | `frontend/src/api/cipa-compliance-api.ts` | 470 |

#### `frontend/src/api/collections-api.ts/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `updateListPrivacy` | function | `frontend/src/api/collections-api.ts` | 156 |

#### `frontend/src/api/comic-cataloging-api.ts/` (8 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `ComicSeriesUpdate` | type | `frontend/src/api/comic-cataloging-api.ts` | 54 |
| `QuickAddComicIssueRequest` | type | `frontend/src/api/comic-cataloging-api.ts` | 149 |
| `getComicSeries` | function | `frontend/src/api/comic-cataloging-api.ts` | 310 |
| `getComicIssue` | function | `frontend/src/api/comic-cataloging-api.ts` | 348 |
| `updateComicIssue` | function | `frontend/src/api/comic-cataloging-api.ts` | 373 |
| `updateStoryArc` | function | `frontend/src/api/comic-cataloging-api.ts` | 439 |
| `listContentAdvisories` | function | `frontend/src/api/comic-cataloging-api.ts` | 450 |
| `createContentAdvisory` | function | `frontend/src/api/comic-cataloging-api.ts` | 457 |

#### `frontend/src/api/community-api.ts/` (16 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `StaffBioCreate` | type | `frontend/src/api/community-api.ts` | 17 |
| `StaffBioUpdate` | type | `frontend/src/api/community-api.ts` | 29 |
| `ErnieSightingCreate` | type | `frontend/src/api/community-api.ts` | 51 |
| `CookieOfTheWeekCreate` | type | `frontend/src/api/community-api.ts` | 69 |
| `CommunityResourceCreate` | type | `frontend/src/api/community-api.ts` | 92 |
| `CommunityPartnerCreate` | type | `frontend/src/api/community-api.ts` | 124 |
| `CommunityEventCreate` | type | `frontend/src/api/community-api.ts` | 168 |
| `getStaffBio` | function | `frontend/src/api/community-api.ts` | 204 |
| `createStaffBio` | function | `frontend/src/api/community-api.ts` | 215 |
| `updateStaffBio` | function | `frontend/src/api/community-api.ts` | 230 |
| `deleteStaffBio` | const | `frontend/src/api/community-api.ts` | 245 |
| `getErnieSightingHistory` | function | `frontend/src/api/community-api.ts` | 272 |
| `reportErnieSighting` | function | `frontend/src/api/community-api.ts` | 283 |
| `getCookieHistory` | function | `frontend/src/api/community-api.ts` | 310 |
| `setCookieOfTheWeek` | function | `frontend/src/api/community-api.ts` | 321 |
| `createCommunityEvent` | function | `frontend/src/api/community-api.ts` | 369 |

#### `frontend/src/api/consortium-api.ts/` (21 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `ConsortiumMemberType` | type | `frontend/src/api/consortium-api.ts` | 5 |
| `BillingCycleType` | type | `frontend/src/api/consortium-api.ts` | 9 |
| `ConsortiumUpdate` | type | `frontend/src/api/consortium-api.ts` | 51 |
| `ConsortiumMemberUpdate` | type | `frontend/src/api/consortium-api.ts` | 146 |
| `ReciprocalBorrowingSettingsUpdate` | type | `frontend/src/api/consortium-api.ts` | 173 |
| `ConsortiumPatronLinkCreate` | type | `frontend/src/api/consortium-api.ts` | 212 |
| `ConsortiumWhiteLabelUpdate` | type | `frontend/src/api/consortium-api.ts` | 293 |
| `getConsortiumSettings` | function | `frontend/src/api/consortium-api.ts` | 371 |
| `addMember` | function | `frontend/src/api/consortium-api.ts` | 397 |
| `updateMember` | function | `frontend/src/api/consortium-api.ts` | 438 |
| `getReciprocalSettings` | function | `frontend/src/api/consortium-api.ts` | 481 |
| `updateReciprocalSettings` | function | `frontend/src/api/consortium-api.ts` | 492 |
| `checkCanBorrow` | function | `frontend/src/api/consortium-api.ts` | 510 |
| `createPatronLink` | function | `frontend/src/api/consortium-api.ts` | 524 |
| `listPatronLinks` | function | `frontend/src/api/consortium-api.ts` | 538 |
| `blockPatronAtMember` | function | `frontend/src/api/consortium-api.ts` | 553 |
| `getBillingRecord` | function | `frontend/src/api/consortium-api.ts` | 621 |
| `createInvoice` | function | `frontend/src/api/consortium-api.ts` | 628 |
| `disputeBilling` | function | `frontend/src/api/consortium-api.ts` | 666 |
| `getMemberBalance` | function | `frontend/src/api/consortium-api.ts` | 683 |
| `getSearchableSystems` | function | `frontend/src/api/consortium-api.ts` | 758 |

#### `frontend/src/api/contentFlagService.ts/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `ContentFlagReviewContent` | type | `frontend/src/api/contentFlagService.ts` | 21 |

#### `frontend/src/api/courses-api.ts/` (33 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `CourseCreateData` | type | `frontend/src/api/courses-api.ts` | 76 |
| `CourseUpdateData` | type | `frontend/src/api/courses-api.ts` | 87 |
| `ModuleCreateData` | type | `frontend/src/api/courses-api.ts` | 99 |
| `ModuleUpdateData` | type | `frontend/src/api/courses-api.ts` | 106 |
| `LessonCreateData` | type | `frontend/src/api/courses-api.ts` | 112 |
| `LessonUpdateData` | type | `frontend/src/api/courses-api.ts` | 126 |
| `QuizQuestionCreateData` | type | `frontend/src/api/courses-api.ts` | 139 |
| `QuizQuestionUpdateData` | type | `frontend/src/api/courses-api.ts` | 148 |
| `LessonResourceCreateData` | type | `frontend/src/api/courses-api.ts` | 156 |
| `QuizQuestionFeedback` | type | `frontend/src/api/courses-api.ts` | 212 |
| `getCourses` | function | `frontend/src/api/courses-api.ts` | 276 |
| `getAllCoursesAdmin` | function | `frontend/src/api/courses-api.ts` | 289 |
| `createCourse` | function | `frontend/src/api/courses-api.ts` | 297 |
| `updateCourse` | function | `frontend/src/api/courses-api.ts` | 304 |
| `deleteCourse` | const | `frontend/src/api/courses-api.ts` | 311 |
| `publishCourse` | function | `frontend/src/api/courses-api.ts` | 317 |
| `unpublishCourse` | function | `frontend/src/api/courses-api.ts` | 324 |
| `createModule` | function | `frontend/src/api/courses-api.ts` | 333 |
| `reorderModules` | function | `frontend/src/api/courses-api.ts` | 353 |
| `createLesson` | function | `frontend/src/api/courses-api.ts` | 366 |
| `updateLesson` | function | `frontend/src/api/courses-api.ts` | 373 |
| `reorderLessons` | function | `frontend/src/api/courses-api.ts` | 386 |
| `createQuizQuestion` | function | `frontend/src/api/courses-api.ts` | 395 |
| `updateQuizQuestion` | function | `frontend/src/api/courses-api.ts` | 402 |
| `deleteQuizQuestion` | const | `frontend/src/api/courses-api.ts` | 409 |
| `createLessonResource` | function | `frontend/src/api/courses-api.ts` | 417 |
| `deleteLessonResource` | const | `frontend/src/api/courses-api.ts` | 424 |
| `CourseImportData` | type | `frontend/src/api/courses-api.ts` | 432 |
| `importCourse` | function | `frontend/src/api/courses-api.ts` | 450 |
| `importCoursesFromJson` | function | `frontend/src/api/courses-api.ts` | 457 |
| `attemptQuiz` | function | `frontend/src/api/courses-api.ts` | 488 |
| `trackResourceClick` | function | `frontend/src/api/courses-api.ts` | 511 |
| `completeExternalResource` | const | `frontend/src/api/courses-api.ts` | 517 |

#### `frontend/src/api/database-subscriptions-api.ts/` (27 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `SubscriptionExpirationAlert` | type | `frontend/src/api/database-subscriptions-api.ts` | 216 |
| `DatabaseAccessLog` | type | `frontend/src/api/database-subscriptions-api.ts` | 266 |
| `ProxyConfigurationCreate` | type | `frontend/src/api/database-subscriptions-api.ts` | 284 |
| `ProxyConfigurationUpdate` | type | `frontend/src/api/database-subscriptions-api.ts` | 304 |
| `DatabaseVendorCreate` | type | `frontend/src/api/database-subscriptions-api.ts` | 324 |
| `DatabaseVendorUpdate` | type | `frontend/src/api/database-subscriptions-api.ts` | 340 |
| `DatabaseSubscriptionCreate` | type | `frontend/src/api/database-subscriptions-api.ts` | 356 |
| `DatabaseSubscriptionUpdate` | type | `frontend/src/api/database-subscriptions-api.ts` | 400 |
| `DatabaseUsageStatsCreate` | type | `frontend/src/api/database-subscriptions-api.ts` | 444 |
| `ProxyUrlRequest` | type | `frontend/src/api/database-subscriptions-api.ts` | 463 |
| `SubscriptionListParams` | type | `frontend/src/api/database-subscriptions-api.ts` | 468 |
| `PublicDatabaseListParams` | type | `frontend/src/api/database-subscriptions-api.ts` | 476 |
| `listProxyConfigs` | function | `frontend/src/api/database-subscriptions-api.ts` | 488 |
| `listVendors` | function | `frontend/src/api/database-subscriptions-api.ts` | 536 |
| `createDatabaseVendor` | function | `frontend/src/api/database-subscriptions-api.ts` | 544 |
| `updateDatabaseVendor` | function | `frontend/src/api/database-subscriptions-api.ts` | 557 |
| `deleteDatabaseVendor` | const | `frontend/src/api/database-subscriptions-api.ts` | 571 |
| `listSubscriptions` | function | `frontend/src/api/database-subscriptions-api.ts` | 584 |
| `getSubscriptionUsage` | function | `frontend/src/api/database-subscriptions-api.ts` | 703 |
| `addSubscriptionUsage` | function | `frontend/src/api/database-subscriptions-api.ts` | 717 |
| `getSubscriptionDashboard` | function | `frontend/src/api/database-subscriptions-api.ts` | 736 |
| `getRenewalNotifications` | function | `frontend/src/api/database-subscriptions-api.ts` | 746 |
| `generateProxyUrl` | function | `frontend/src/api/database-subscriptions-api.ts` | 760 |
| `DATABASE_CATEGORY_LABELS` | const | `frontend/src/api/database-subscriptions-api.ts` | 772 |
| `SUBSCRIPTION_STATUS_LABELS` | const | `frontend/src/api/database-subscriptions-api.ts` | 795 |
| `SUBSCRIPTION_STATUS_COLORS` | const | `frontend/src/api/database-subscriptions-api.ts` | 805 |
| `getCategoryLabel` | function | `frontend/src/api/database-subscriptions-api.ts` | 815 |

#### `frontend/src/api/databases-api.ts/` (4 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `ExpirationAlert` | type | `frontend/src/api/databases-api.ts` | 202 |
| `CreateUsageStatsRequest` | type | `frontend/src/api/databases-api.ts` | 301 |
| `getUsageStats` | function | `frontend/src/api/databases-api.ts` | 464 |
| `addUsageStats` | function | `frontend/src/api/databases-api.ts` | 474 |

#### `frontend/src/api/delivery-request-api.ts/` (4 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `DeliveryRequestCreateRequest` | type | `frontend/src/api/delivery-request-api.ts` | 50 |
| `DeliveryRequestApproveRequest` | type | `frontend/src/api/delivery-request-api.ts` | 59 |
| `DeliveryRequestDeclineRequest` | type | `frontend/src/api/delivery-request-api.ts` | 63 |
| `getDeliveryRequest` | function | `frontend/src/api/delivery-request-api.ts` | 120 |

#### `frontend/src/api/domains/` (831 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `FundUpdateData` | type | `frontend/src/api/domains/admin/acquisition-api.ts` | 76 |
| `VendorUpdateData` | type | `frontend/src/api/domains/admin/acquisition-api.ts` | 94 |
| `PurchaseOrderCreateData` | type | `frontend/src/api/domains/admin/acquisition-api.ts` | 153 |
| `POItemCreateData` | type | `frontend/src/api/domains/admin/acquisition-api.ts` | 160 |
| `EmailVendorData` | type | `frontend/src/api/domains/admin/acquisition-api.ts` | 171 |
| `getFund` | function | `frontend/src/api/domains/admin/acquisition-api.ts` | 201 |
| `emailVendor` | function | `frontend/src/api/domains/admin/acquisition-api.ts` | 399 |
| `BulkISBNResult` | type | `frontend/src/api/domains/admin/acquisition-api.ts` | 584 |
| `bulkLookupISBNs` | function | `frontend/src/api/domains/admin/acquisition-api.ts` | 629 |
| `validateISBN` | function | `frontend/src/api/domains/admin/acquisition-api.ts` | 645 |
| `checkISBNInCatalog` | function | `frontend/src/api/domains/admin/acquisition-api.ts` | 657 |
| `PurchaseOrderStatus` | type | `frontend/src/api/domains/admin/acquisition-po-api.ts` | 6 |
| `POItemCreate` | type | `frontend/src/api/domains/admin/acquisition-po-api.ts` | 18 |
| `POItemUpdate` | type | `frontend/src/api/domains/admin/acquisition-po-api.ts` | 27 |
| `PurchaseOrderCreate` | type | `frontend/src/api/domains/admin/acquisition-po-api.ts` | 54 |
| `PurchaseOrderUpdate` | type | `frontend/src/api/domains/admin/acquisition-po-api.ts` | 63 |
| `RejectionRequest` | type | `frontend/src/api/domains/admin/acquisition-po-api.ts` | 105 |
| `ReceiveItemRequest` | type | `frontend/src/api/domains/admin/acquisition-po-api.ts` | 109 |
| `ReceiveItemsRequest` | type | `frontend/src/api/domains/admin/acquisition-po-api.ts` | 114 |
| `FundSuggestion` | type | `frontend/src/api/domains/admin/acquisition-po-api.ts` | 120 |
| `updatePurchaseOrder` | function | `frontend/src/api/domains/admin/acquisition-po-api.ts` | 203 |
| `removePOItem` | function | `frontend/src/api/domains/admin/acquisition-po-api.ts` | 237 |
| `updatePOItem` | function | `frontend/src/api/domains/admin/acquisition-po-api.ts` | 253 |
| `submitPOForApproval` | function | `frontend/src/api/domains/admin/acquisition-po-api.ts` | 271 |
| `approvePurchaseOrder` | function | `frontend/src/api/domains/admin/acquisition-po-api.ts` | 286 |
| `rejectPurchaseOrder` | function | `frontend/src/api/domains/admin/acquisition-po-api.ts` | 301 |
| `submitPurchaseOrder` | function | `frontend/src/api/domains/admin/acquisition-po-api.ts` | 317 |
| `receivePurchaseOrder` | function | `frontend/src/api/domains/admin/acquisition-po-api.ts` | 332 |
| `checkFundBudget` | function | `frontend/src/api/domains/admin/acquisition-po-api.ts` | 362 |
| `downloadPurchaseOrderPDF` | function | `frontend/src/api/domains/admin/acquisition-po-api.ts` | 379 |
| `emailPurchaseOrderToVendor` | function | `frontend/src/api/domains/admin/acquisition-po-api.ts` | 401 |
| `TrendDirection` | type | `frontend/src/api/domains/admin/admin-analytics-api.ts` | 15 |
| `GetSharingDashboardParams` | type | `frontend/src/api/domains/admin/admin-analytics-api.ts` | 73 |
| `formatAnalyticsDate` | function | `frontend/src/api/domains/admin/admin-analytics-api.ts` | 146 |
| `getSharingPlatformColor` | function | `frontend/src/api/domains/admin/admin-analytics-api.ts` | 163 |
| `getSharingPlatformDisplayName` | function | `frontend/src/api/domains/admin/admin-analytics-api.ts` | 184 |
| `getTrendDescription` | function | `frontend/src/api/domains/admin/admin-analytics-api.ts` | 205 |
| `getTrendArrow` | function | `frontend/src/api/domains/admin/admin-analytics-api.ts` | 221 |
| `AnnualReportMetrics` | type | `frontend/src/api/domains/admin/annual-reports-api.ts` | 12 |
| `AnnualReportValidationError` | type | `frontend/src/api/domains/admin/annual-reports-api.ts` | 28 |
| `GenerateReportRequest` | type | `frontend/src/api/domains/admin/annual-reports-api.ts` | 51 |
| `getAnnualReport` | function | `frontend/src/api/domains/admin/annual-reports-api.ts` | 149 |
| `exportAsXml` | function | `frontend/src/api/domains/admin/annual-reports-api.ts` | 238 |
| `PrivacyAuditLog` | type | `frontend/src/api/domains/admin/audit-log-api.ts` | 12 |
| `AuditLogFilters` | type | `frontend/src/api/domains/admin/audit-log-api.ts` | 64 |
| `StaffAuditLogFilters` | type | `frontend/src/api/domains/admin/audit-log-api.ts` | 74 |
| `getPrivacyAuditLogs` | function | `frontend/src/api/domains/admin/audit-log-api.ts` | 89 |
| `getUserPrivacyChanges` | function | `frontend/src/api/domains/admin/audit-log-api.ts` | 149 |
| `getPrivacyChangesByType` | function | `frontend/src/api/domains/admin/audit-log-api.ts` | 180 |
| `checkCanRevert` | function | `frontend/src/api/domains/admin/audit-log-api.ts` | 211 |
| `revertAuditAction` | function | `frontend/src/api/domains/admin/audit-log-api.ts` | 231 |
| `getActionLabel` | function | `frontend/src/api/domains/admin/audit-log-api.ts` | 253 |
| `getResourceTypeLabel` | function | `frontend/src/api/domains/admin/audit-log-api.ts` | 305 |
| `getPrivacyLabel` | function | `frontend/src/api/domains/admin/audit-log-api.ts` | 318 |
| `AUDIT_ACTIONS` | const | `frontend/src/api/domains/admin/audit-log-api.ts` | 340 |
| `createBoardMember` | function | `frontend/src/api/domains/admin/board-api.ts` | 53 |
| `updateBoardMember` | function | `frontend/src/api/domains/admin/board-api.ts` | 72 |
| `deleteBoardMember` | const | `frontend/src/api/domains/admin/board-api.ts` | 94 |
| `createMeeting` | function | `frontend/src/api/domains/admin/board-api.ts` | 115 |
| `updateMeeting` | function | `frontend/src/api/domains/admin/board-api.ts` | 134 |
| `cancelMeeting` | function | `frontend/src/api/domains/admin/board-api.ts` | 156 |
| `deleteMeeting` | const | `frontend/src/api/domains/admin/board-api.ts` | 180 |
| `addAgendaItem` | function | `frontend/src/api/domains/admin/board-api.ts` | 227 |
| `createMinutes` | function | `frontend/src/api/domains/admin/board-api.ts` | 249 |
| `approveMinutes` | function | `frontend/src/api/domains/admin/board-api.ts` | 271 |
| `createVote` | function | `frontend/src/api/domains/admin/board-api.ts` | 297 |
| `castVote` | function | `frontend/src/api/domains/admin/board-api.ts` | 316 |
| `openVote` | function | `frontend/src/api/domains/admin/board-api.ts` | 338 |
| `closeVote` | function | `frontend/src/api/domains/admin/board-api.ts` | 356 |
| `deleteVote` | const | `frontend/src/api/domains/admin/board-api.ts` | 374 |
| `createDocument` | function | `frontend/src/api/domains/admin/board-api.ts` | 395 |
| `publishDocument` | function | `frontend/src/api/domains/admin/board-api.ts` | 414 |
| `archiveDocument` | function | `frontend/src/api/domains/admin/board-api.ts` | 432 |
| `deleteDocument` | const | `frontend/src/api/domains/admin/board-api.ts` | 450 |
| `getDocumentVersion` | function | `frontend/src/api/domains/admin/board-api.ts` | 510 |
| `generateMeetingBrief` | function | `frontend/src/api/domains/admin/board-api.ts` | 535 |
| `deleteMeetingBrief` | const | `frontend/src/api/domains/admin/board-api.ts` | 553 |
| `recordAttendance` | function | `frontend/src/api/domains/admin/board-api.ts` | 574 |
| `checkInAttendee` | function | `frontend/src/api/domains/admin/board-api.ts` | 596 |
| `checkOutAttendee` | function | `frontend/src/api/domains/admin/board-api.ts` | 622 |
| `markAbsent` | function | `frontend/src/api/domains/admin/board-api.ts` | 646 |
| `createActionItem` | function | `frontend/src/api/domains/admin/board-api.ts` | 677 |
| `updateActionItem` | function | `frontend/src/api/domains/admin/board-api.ts` | 699 |
| `updateActionItemStatus` | function | `frontend/src/api/domains/admin/board-api.ts` | 721 |
| `deleteActionItem` | const | `frontend/src/api/domains/admin/board-api.ts` | 743 |
| `generateMeetingNotice` | function | `frontend/src/api/domains/admin/board-api.ts` | 764 |
| `postMeetingNotice` | function | `frontend/src/api/domains/admin/board-api.ts` | 786 |
| `publishMeetingNotice` | function | `frontend/src/api/domains/admin/board-api.ts` | 808 |
| `removePostingLocation` | function | `frontend/src/api/domains/admin/board-api.ts` | 826 |
| `CommitteeMemberUpdate` | type | `frontend/src/api/domains/admin/board-committees-api.ts` | 75 |
| `CommitteeMemberRemove` | type | `frontend/src/api/domains/admin/board-committees-api.ts` | 81 |
| `getCommittees` | function | `frontend/src/api/domains/admin/board-committees-api.ts` | 117 |
| `getCommittee` | function | `frontend/src/api/domains/admin/board-committees-api.ts` | 138 |
| `getCommitteeMembers` | function | `frontend/src/api/domains/admin/board-committees-api.ts` | 152 |
| `createCommittee` | function | `frontend/src/api/domains/admin/board-committees-api.ts` | 171 |
| `updateCommittee` | function | `frontend/src/api/domains/admin/board-committees-api.ts` | 192 |
| `dissolveCommittee` | function | `frontend/src/api/domains/admin/board-committees-api.ts` | 214 |
| `deleteCommittee` | const | `frontend/src/api/domains/admin/board-committees-api.ts` | 238 |
| `addCommitteeMember` | function | `frontend/src/api/domains/admin/board-committees-api.ts` | 261 |
| `updateCommitteeMember` | function | `frontend/src/api/domains/admin/board-committees-api.ts` | 286 |
| `removeCommitteeMember` | function | `frontend/src/api/domains/admin/board-committees-api.ts` | 312 |
| `getCommitteeMeetings` | function | `frontend/src/api/domains/admin/board-committees-api.ts` | 340 |
| `getCommitteeDocuments` | function | `frontend/src/api/domains/admin/board-committees-api.ts` | 360 |
| `MotionStatus` | type | `frontend/src/api/domains/admin/board-motions-api.ts` | 6 |
| `MotionType` | type | `frontend/src/api/domains/admin/board-motions-api.ts` | 18 |
| `MotionCreateData` | type | `frontend/src/api/domains/admin/board-motions-api.ts` | 63 |
| `MotionUpdateData` | type | `frontend/src/api/domains/admin/board-motions-api.ts` | 74 |
| `MotionSecondData` | type | `frontend/src/api/domains/admin/board-motions-api.ts` | 81 |
| `MotionTableData` | type | `frontend/src/api/domains/admin/board-motions-api.ts` | 85 |
| `MotionReferData` | type | `frontend/src/api/domains/admin/board-motions-api.ts` | 90 |
| `MotionWithdrawData` | type | `frontend/src/api/domains/admin/board-motions-api.ts` | 95 |
| `ResolutionStatus` | type | `frontend/src/api/domains/admin/board-motions-api.ts` | 99 |
| `ResolutionCreateData` | type | `frontend/src/api/domains/admin/board-motions-api.ts` | 135 |
| `ResolutionUpdateData` | type | `frontend/src/api/domains/admin/board-motions-api.ts` | 144 |
| `ResolutionAdoptData` | type | `frontend/src/api/domains/admin/board-motions-api.ts` | 152 |
| `ResolutionSupersedeData` | type | `frontend/src/api/domains/admin/board-motions-api.ts` | 157 |
| `ResolutionRescindData` | type | `frontend/src/api/domains/admin/board-motions-api.ts` | 161 |
| `getMeetingMotions` | function | `frontend/src/api/domains/admin/board-motions-api.ts` | 168 |
| `createMotion` | function | `frontend/src/api/domains/admin/board-motions-api.ts` | 189 |
| `updateMotion` | function | `frontend/src/api/domains/admin/board-motions-api.ts` | 208 |
| `deleteMotion` | const | `frontend/src/api/domains/admin/board-motions-api.ts` | 227 |
| `secondMotion` | function | `frontend/src/api/domains/admin/board-motions-api.ts` | 243 |
| `openDiscussion` | function | `frontend/src/api/domains/admin/board-motions-api.ts` | 262 |
| `closeDiscussion` | function | `frontend/src/api/domains/admin/board-motions-api.ts` | 277 |
| `recordOutcome` | function | `frontend/src/api/domains/admin/board-motions-api.ts` | 298 |
| `tableMotion` | function | `frontend/src/api/domains/admin/board-motions-api.ts` | 322 |
| `referMotion` | function | `frontend/src/api/domains/admin/board-motions-api.ts` | 341 |
| `withdrawMotion` | function | `frontend/src/api/domains/admin/board-motions-api.ts` | 360 |
| `getResolutions` | function | `frontend/src/api/domains/admin/board-motions-api.ts` | 381 |
| `getResolution` | function | `frontend/src/api/domains/admin/board-motions-api.ts` | 406 |
| `createResolution` | function | `frontend/src/api/domains/admin/board-motions-api.ts` | 420 |
| `updateResolution` | function | `frontend/src/api/domains/admin/board-motions-api.ts` | 436 |
| `deleteResolution` | const | `frontend/src/api/domains/admin/board-motions-api.ts` | 455 |
| `proposeResolution` | function | `frontend/src/api/domains/admin/board-motions-api.ts` | 471 |
| `adoptResolution` | function | `frontend/src/api/domains/admin/board-motions-api.ts` | 492 |
| `publishResolution` | function | `frontend/src/api/domains/admin/board-motions-api.ts` | 511 |
| `supersedeResolution` | function | `frontend/src/api/domains/admin/board-motions-api.ts` | 526 |
| `rescindResolution` | function | `frontend/src/api/domains/admin/board-motions-api.ts` | 545 |
| `PublicCommentModerate` | type | `frontend/src/api/domains/admin/board-public-comments-api.ts` | 70 |
| `PublicCommentReadIntoRecord` | type | `frontend/src/api/domains/admin/board-public-comments-api.ts` | 76 |
| `PublicCommentStaffResponse` | type | `frontend/src/api/domains/admin/board-public-comments-api.ts` | 81 |
| `PublicCommentUpdate` | type | `frontend/src/api/domains/admin/board-public-comments-api.ts` | 85 |
| `CommentPeriodUpdate` | type | `frontend/src/api/domains/admin/board-public-comments-api.ts` | 105 |
| `submitPublicComment` | function | `frontend/src/api/domains/admin/board-public-comments-api.ts` | 136 |
| `GrowDifficulty` | type | `frontend/src/api/domains/admin/cannabis-api.ts` | 7 |
| `StrainEffect` | type | `frontend/src/api/domains/admin/cannabis-api.ts` | 9 |
| `MedicalUse` | type | `frontend/src/api/domains/admin/cannabis-api.ts` | 24 |
| `FlavorProfile` | type | `frontend/src/api/domains/admin/cannabis-api.ts` | 42 |
| `ReviewStatus` | type | `frontend/src/api/domains/admin/cannabis-api.ts` | 69 |
| `DiscussionCategory` | type | `frontend/src/api/domains/admin/cannabis-api.ts` | 71 |
| `EducationTopic` | type | `frontend/src/api/domains/admin/cannabis-api.ts` | 82 |
| `EducationResourceType` | type | `frontend/src/api/domains/admin/cannabis-api.ts` | 94 |
| `ConsumptionMethod` | type | `frontend/src/api/domains/admin/cannabis-api.ts` | 96 |
| `StrainReviewUpdate` | type | `frontend/src/api/domains/admin/cannabis-api.ts` | 232 |
| `ReviewDeleteRequest` | const | `frontend/src/api/domains/admin/cannabis-api.ts` | 244 |
| `JournalEntryCreate` | type | `frontend/src/api/domains/admin/cannabis-api.ts` | 250 |
| `JournalEntryUpdate` | type | `frontend/src/api/domains/admin/cannabis-api.ts` | 266 |
| `ConsumptionLogCreate` | type | `frontend/src/api/domains/admin/cannabis-api.ts` | 311 |
| `StaffQAQuestionCreate` | type | `frontend/src/api/domains/admin/cannabis-api.ts` | 332 |
| `AgeVerificationRequest` | type | `frontend/src/api/domains/admin/cannabis-api.ts` | 350 |
| `getStrainReviews` | function | `frontend/src/api/domains/admin/cannabis-api.ts` | 468 |
| `submitStrainReview` | function | `frontend/src/api/domains/admin/cannabis-api.ts` | 481 |
| `updateReview` | function | `frontend/src/api/domains/admin/cannabis-api.ts` | 501 |
| `voteReviewHelpful` | function | `frontend/src/api/domains/admin/cannabis-api.ts` | 528 |
| `getEducationResource` | function | `frontend/src/api/domains/admin/cannabis-api.ts` | 558 |
| `getDiscussionThread` | function | `frontend/src/api/domains/admin/cannabis-api.ts` | 582 |
| `createDiscussionThread` | function | `frontend/src/api/domains/admin/cannabis-api.ts` | 589 |
| `replyToDiscussion` | function | `frontend/src/api/domains/admin/cannabis-api.ts` | 605 |
| `createJournalEntry` | function | `frontend/src/api/domains/admin/cannabis-api.ts` | 620 |
| `getJournalEntries` | function | `frontend/src/api/domains/admin/cannabis-api.ts` | 632 |
| `updateJournalEntry` | function | `frontend/src/api/domains/admin/cannabis-api.ts` | 653 |
| `deleteJournalEntry` | const | `frontend/src/api/domains/admin/cannabis-api.ts` | 666 |
| `logConsumption` | function | `frontend/src/api/domains/admin/cannabis-api.ts` | 677 |
| `getConsumptionLogs` | function | `frontend/src/api/domains/admin/cannabis-api.ts` | 689 |
| `clearConsumptionLog` | function | `frontend/src/api/domains/admin/cannabis-api.ts` | 702 |
| `submitQuestion` | function | `frontend/src/api/domains/admin/cannabis-api.ts` | 713 |
| `getSimilarStrains` | function | `frontend/src/api/domains/admin/cannabis-api.ts` | 748 |
| `TerpeneProfileCreate` | type | `frontend/src/api/domains/admin/cannabis-api.ts` | 831 |
| `EducationResourceCreate` | type | `frontend/src/api/domains/admin/cannabis-api.ts` | 841 |
| `CannabisEventCreate` | type | `frontend/src/api/domains/admin/cannabis-api.ts` | 859 |
| `addTerpeneToStrain` | function | `frontend/src/api/domains/admin/cannabis-api.ts` | 943 |
| `createEducationResource` | function | `frontend/src/api/domains/admin/cannabis-api.ts` | 1004 |
| `createCannabisEvent` | function | `frontend/src/api/domains/admin/cannabis-api.ts` | 1016 |
| `answerQuestion` | function | `frontend/src/api/domains/admin/cannabis-api.ts` | 1042 |
| `getAllStrainsAdmin` | function | `frontend/src/api/domains/admin/cannabis-api.ts` | 1078 |
| `EDIStandard` | type | `frontend/src/api/domains/admin/edi-api.ts` | 11 |
| `EDIMessageType` | type | `frontend/src/api/domains/admin/edi-api.ts` | 13 |
| `EDITransactionStatus` | type | `frontend/src/api/domains/admin/edi-api.ts` | 14 |
| `EDIInvoiceStatus` | type | `frontend/src/api/domains/admin/edi-api.ts` | 15 |
| `VendorEDIProfileUpdate` | type | `frontend/src/api/domains/admin/edi-api.ts` | 83 |
| `EDIInvoiceLineItem` | type | `frontend/src/api/domains/admin/edi-api.ts` | 111 |
| `getEDIProfile` | function | `frontend/src/api/domains/admin/edi-api.ts` | 261 |
| `sendEDIOrder` | function | `frontend/src/api/domains/admin/edi-api.ts` | 321 |
| `getEDITransaction` | function | `frontend/src/api/domains/admin/edi-api.ts` | 364 |
| `getEDIInvoices` | function | `frontend/src/api/domains/admin/edi-api.ts` | 403 |
| `getEDIInvoice` | function | `frontend/src/api/domains/admin/edi-api.ts` | 425 |
| `reconcileInvoice` | function | `frontend/src/api/domains/admin/edi-api.ts` | 432 |
| `batchReconcileInvoices` | function | `frontend/src/api/domains/admin/edi-api.ts` | 440 |
| `approveInvoice` | function | `frontend/src/api/domains/admin/edi-api.ts` | 456 |
| `disputeInvoice` | function | `frontend/src/api/domains/admin/edi-api.ts` | 465 |
| `autoApproveInvoices` | function | `frontend/src/api/domains/admin/edi-api.ts` | 474 |
| `getOrderResponses` | function | `frontend/src/api/domains/admin/edi-api.ts` | 495 |
| `getShipmentNotices` | function | `frontend/src/api/domains/admin/edi-api.ts` | 517 |
| `OutstandingBalance` | type | `frontend/src/api/domains/admin/financial-reports-api.ts` | 46 |
| `getRevenueSummary` | function | `frontend/src/api/domains/admin/financial-reports-api.ts` | 92 |
| `getFineTrends` | function | `frontend/src/api/domains/admin/financial-reports-api.ts` | 122 |
| `getPaymentMethods` | function | `frontend/src/api/domains/admin/financial-reports-api.ts` | 151 |
| `getWaivedFines` | function | `frontend/src/api/domains/admin/financial-reports-api.ts` | 183 |
| `getOutstandingBalances` | function | `frontend/src/api/domains/admin/financial-reports-api.ts` | 216 |
| `getBudgetVsActual` | function | `frontend/src/api/domains/admin/financial-reports-api.ts` | 246 |
| `exportReport` | function | `frontend/src/api/domains/admin/financial-reports-api.ts` | 276 |
| `getBoardDashboardSummary` | function | `frontend/src/api/domains/admin/financial-reports-api.ts` | 410 |
| `getBoardFunds` | function | `frontend/src/api/domains/admin/financial-reports-api.ts` | 430 |
| `getAcquisitionSpending` | function | `frontend/src/api/domains/admin/financial-reports-api.ts` | 449 |
| `getFinancialHealth` | function | `frontend/src/api/domains/admin/financial-reports-api.ts` | 473 |
| `MonthlyReport` | type | `frontend/src/api/domains/admin/financial-reports-api.ts` | 487 |
| `listMonthlyReports` | function | `frontend/src/api/domains/admin/financial-reports-api.ts` | 540 |
| `downloadMonthlyReport` | function | `frontend/src/api/domains/admin/financial-reports-api.ts` | 570 |
| `saveMonthlyReportAsFile` | function | `frontend/src/api/domains/admin/financial-reports-api.ts` | 599 |
| `MaterialCostEntryUpdate` | type | `frontend/src/api/domains/admin/material-cost-admin-api.ts` | 78 |
| `getMaterialCostEntry` | function | `frontend/src/api/domains/admin/material-cost-admin-api.ts` | 193 |
| `reorderCategories` | function | `frontend/src/api/domains/admin/material-cost-admin-api.ts` | 275 |
| `getDataSources` | function | `frontend/src/api/domains/admin/material-cost-admin-api.ts` | 328 |
| `updateDataSource` | function | `frontend/src/api/domains/admin/material-cost-admin-api.ts` | 334 |
| `getMethodologyConfig` | function | `frontend/src/api/domains/admin/material-cost-admin-api.ts` | 345 |
| `updateMethodologyConfig` | function | `frontend/src/api/domains/admin/material-cost-admin-api.ts` | 351 |
| `bulkImportCosts` | function | `frontend/src/api/domains/admin/material-cost-admin-api.ts` | 363 |
| `bulkUpdateCosts` | function | `frontend/src/api/domains/admin/material-cost-admin-api.ts` | 376 |
| `getMaterialCostAuditLog` | function | `frontend/src/api/domains/admin/material-cost-admin-api.ts` | 392 |
| `getValueRating` | function | `frontend/src/api/domains/admin/material-cost-admin-api.ts` | 443 |
| `DisclosureValidationRequest` | type | `frontend/src/api/domains/admin/state-compliance-api.ts` | 44 |
| `RegistrationValidationRequest` | type | `frontend/src/api/domains/admin/state-compliance-api.ts` | 140 |
| `RegulationStatus` | type | `frontend/src/api/domains/admin/state-compliance-api.ts` | 196 |
| `DashboardConfig` | type | `frontend/src/api/domains/admin/state-compliance-api.ts` | 269 |
| `DashboardConfigUpdateRequest` | type | `frontend/src/api/domains/admin/state-compliance-api.ts` | 277 |
| `VPATConformanceLevel` | type | `frontend/src/api/domains/admin/state-compliance-api.ts` | 294 |
| `CreateVPATRequest` | type | `frontend/src/api/domains/admin/state-compliance-api.ts` | 330 |
| `UpdateVPATCriterionRequest` | type | `frontend/src/api/domains/admin/state-compliance-api.ts` | 360 |
| `listConfiguredStates` | function | `frontend/src/api/domains/admin/state-compliance-api.ts` | 387 |
| `getStateComplianceSummary` | function | `frontend/src/api/domains/admin/state-compliance-api.ts` | 394 |
| `initializeDefaultConfigurations` | function | `frontend/src/api/domains/admin/state-compliance-api.ts` | 403 |
| `validateDisclosureRequest` | function | `frontend/src/api/domains/admin/state-compliance-api.ts` | 417 |
| `getRetentionPeriods` | function | `frontend/src/api/domains/admin/state-compliance-api.ts` | 433 |
| `getLawEnforcementRequirements` | function | `frontend/src/api/domains/admin/state-compliance-api.ts` | 445 |
| `getPatronNotificationRequirements` | function | `frontend/src/api/domains/admin/state-compliance-api.ts` | 457 |
| `getReportingRequirements` | function | `frontend/src/api/domains/admin/state-compliance-api.ts` | 472 |
| `getUpcomingReportDeadlines` | function | `frontend/src/api/domains/admin/state-compliance-api.ts` | 481 |
| `getIdVerificationRequirements` | function | `frontend/src/api/domains/admin/state-compliance-api.ts` | 499 |
| `validateRegistrationDocuments` | function | `frontend/src/api/domains/admin/state-compliance-api.ts` | 510 |
| `getAccessibilityRequirements` | function | `frontend/src/api/domains/admin/state-compliance-api.ts` | 526 |
| `listLocalConfigsForState` | function | `frontend/src/api/domains/admin/state-compliance-api.ts` | 542 |
| `getEffectiveCompliance` | function | `frontend/src/api/domains/admin/state-compliance-api.ts` | 550 |
| `listRegulations` | function | `frontend/src/api/domains/admin/state-compliance-api.ts` | 571 |
| `listRegulationsRequiringAction` | function | `frontend/src/api/domains/admin/state-compliance-api.ts` | 594 |
| `getRegulationDeadlines` | function | `frontend/src/api/domains/admin/state-compliance-api.ts` | 601 |
| `listUnresolvedAlerts` | function | `frontend/src/api/domains/admin/state-compliance-api.ts` | 621 |
| `resolveRegulationAlert` | function | `frontend/src/api/domains/admin/state-compliance-api.ts` | 636 |
| `getComplianceDashboard` | function | `frontend/src/api/domains/admin/state-compliance-api.ts` | 658 |
| `updateDashboardConfig` | function | `frontend/src/api/domains/admin/state-compliance-api.ts` | 672 |
| `getCurrentVPAT` | function | `frontend/src/api/domains/admin/state-compliance-api.ts` | 688 |
| `getVPATDocument` | function | `frontend/src/api/domains/admin/state-compliance-api.ts` | 695 |
| `createVPATReport` | function | `frontend/src/api/domains/admin/state-compliance-api.ts` | 703 |
| `getVPATCriteria` | function | `frontend/src/api/domains/admin/state-compliance-api.ts` | 713 |
| `updateVPATCriterion` | function | `frontend/src/api/domains/admin/state-compliance-api.ts` | 721 |
| `GoalStatus` | type | `frontend/src/api/domains/admin/strategic-api.ts` | 6 |
| `PlanStatus` | type | `frontend/src/api/domains/admin/strategic-api.ts` | 7 |
| `MilestoneType` | type | `frontend/src/api/domains/admin/strategic-api.ts` | 8 |
| `TemplateMetric` | type | `frontend/src/api/domains/admin/strategic-api.ts` | 12 |
| `TemplateCreateData` | type | `frontend/src/api/domains/admin/strategic-api.ts` | 28 |
| `TemplateUpdateData` | type | `frontend/src/api/domains/admin/strategic-api.ts` | 37 |
| `StrategicPlanGoalRef` | type | `frontend/src/api/domains/admin/strategic-api.ts` | 55 |
| `PlanSummary` | type | `frontend/src/api/domains/admin/strategic-api.ts` | 76 |
| `PlanCreateData` | type | `frontend/src/api/domains/admin/strategic-api.ts` | 94 |
| `PlanUpdateData` | type | `frontend/src/api/domains/admin/strategic-api.ts` | 105 |
| `GoalMetric` | type | `frontend/src/api/domains/admin/strategic-api.ts` | 119 |
| `GoalUpdate` | type | `frontend/src/api/domains/admin/strategic-api.ts` | 126 |
| `GoalCreateData` | type | `frontend/src/api/domains/admin/strategic-api.ts` | 162 |
| `GoalUpdateData` | type | `frontend/src/api/domains/admin/strategic-api.ts` | 178 |
| `ProgressUpdateData` | type | `frontend/src/api/domains/admin/strategic-api.ts` | 194 |
| `ReorderGoalsData` | type | `frontend/src/api/domains/admin/strategic-api.ts` | 200 |
| `MilestoneCreateData` | type | `frontend/src/api/domains/admin/strategic-api.ts` | 231 |
| `MilestoneUpdateData` | type | `frontend/src/api/domains/admin/strategic-api.ts` | 245 |
| `GoalStatusBreakdown` | type | `frontend/src/api/domains/admin/strategic-api.ts` | 261 |
| `DepartmentBreakdown` | type | `frontend/src/api/domains/admin/strategic-api.ts` | 269 |
| `CategoryBreakdown` | type | `frontend/src/api/domains/admin/strategic-api.ts` | 275 |
| `RecentProgressUpdate` | type | `frontend/src/api/domains/admin/strategic-api.ts` | 281 |
| `AtRiskGoal` | type | `frontend/src/api/domains/admin/strategic-api.ts` | 299 |
| `BoardReportGoal` | type | `frontend/src/api/domains/admin/strategic-api.ts` | 345 |
| `BoardReportMilestone` | type | `frontend/src/api/domains/admin/strategic-api.ts` | 358 |
| `PublicGoalProgress` | type | `frontend/src/api/domains/admin/strategic-api.ts` | 392 |
| `ImportPlanData` | type | `frontend/src/api/domains/admin/strategic-api.ts` | 427 |
| `StaffGoalView` | type | `frontend/src/api/domains/admin/strategic-api.ts` | 466 |
| `CommentUserInfo` | type | `frontend/src/api/domains/admin/strategic-api.ts` | 488 |
| `CommentCreateData` | type | `frontend/src/api/domains/admin/strategic-api.ts` | 506 |
| `CommentUpdateData` | type | `frontend/src/api/domains/admin/strategic-api.ts` | 511 |
| `seedDefaultTemplates` | function | `frontend/src/api/domains/admin/strategic-api.ts` | 639 |
| `getActivePlan` | function | `frontend/src/api/domains/admin/strategic-api.ts` | 656 |
| `listPlans` | function | `frontend/src/api/domains/admin/strategic-api.ts` | 673 |
| `activatePlan` | function | `frontend/src/api/domains/admin/strategic-api.ts` | 745 |
| `deletePlan` | const | `frontend/src/api/domains/admin/strategic-api.ts` | 760 |
| `listGoals` | function | `frontend/src/api/domains/admin/strategic-api.ts` | 777 |
| `updateGoal` | function | `frontend/src/api/domains/admin/strategic-api.ts` | 827 |
| `updateGoalProgress` | function | `frontend/src/api/domains/admin/strategic-api.ts` | 846 |
| `reorderGoals` | function | `frontend/src/api/domains/admin/strategic-api.ts` | 880 |
| `listMilestones` | function | `frontend/src/api/domains/admin/strategic-api.ts` | 904 |
| `createMilestone` | function | `frontend/src/api/domains/admin/strategic-api.ts` | 933 |
| `updateMilestone` | function | `frontend/src/api/domains/admin/strategic-api.ts` | 955 |
| `getStrategicDashboard` | function | `frontend/src/api/domains/admin/strategic-api.ts` | 994 |
| `getAnalytics` | function | `frontend/src/api/domains/admin/strategic-api.ts` | 1008 |
| `getBoardReport` | function | `frontend/src/api/domains/admin/strategic-api.ts` | 1022 |
| `getOurStory` | function | `frontend/src/api/domains/admin/strategic-api.ts` | 1041 |
| `getStaffGoals` | function | `frontend/src/api/domains/admin/strategic-api.ts` | 1086 |
| `listComments` | function | `frontend/src/api/domains/admin/strategic-api.ts` | 1102 |
| `createComment` | function | `frontend/src/api/domains/admin/strategic-api.ts` | 1116 |
| `listNotifications` | function | `frontend/src/api/domains/admin/strategic-api.ts` | 1171 |
| `markAllNotificationsRead` | function | `frontend/src/api/domains/admin/strategic-api.ts` | 1214 |
| `getUnreadNotificationCount` | function | `frontend/src/api/domains/admin/strategic-api.ts` | 1232 |
| `listAttachments` | function | `frontend/src/api/domains/admin/strategic-api.ts` | 1251 |
| `uploadAttachment` | function | `frontend/src/api/domains/admin/strategic-api.ts` | 1268 |
| `deleteAttachment` | const | `frontend/src/api/domains/admin/strategic-api.ts` | 1302 |
| `VolunteerProfileUpdate` | type | `frontend/src/api/domains/admin/volunteer-api.ts` | 15 |
| `VolunteerApplication` | type | `frontend/src/api/domains/admin/volunteer-api.ts` | 25 |
| `ApplicationApprovalData` | type | `frontend/src/api/domains/admin/volunteer-api.ts` | 38 |
| `VolunteerAvailability` | type | `frontend/src/api/domains/admin/volunteer-api.ts` | 45 |
| `VolunteerShift` | type | `frontend/src/api/domains/admin/volunteer-api.ts` | 53 |
| `VolunteerSkill` | type | `frontend/src/api/domains/admin/volunteer-api.ts` | 72 |
| `VolunteerRecognition` | type | `frontend/src/api/domains/admin/volunteer-api.ts` | 79 |
| `ItemType` | type | `frontend/src/api/domains/catalog/catalog-api.ts` | 8 |
| `MediaFormat` | type | `frontend/src/api/domains/catalog/catalog-api.ts` | 23 |
| `SuggestionItem` | type | `frontend/src/api/domains/catalog/catalog-api.ts` | 98 |
| `CatalogSearchParams` | type | `frontend/src/api/domains/catalog/catalog-api.ts` | 136 |
| `CoverPopulateResult` | type | `frontend/src/api/domains/catalog/catalog-api.ts` | 219 |
| `getCoverStats` | function | `frontend/src/api/domains/catalog/catalog-api.ts` | 237 |
| `populateCovers` | function | `frontend/src/api/domains/catalog/catalog-api.ts` | 262 |
| `DuplicateCheckRequest` | type | `frontend/src/api/domains/catalog/catalog-api.ts` | 298 |
| `BulkUpdateRequest` | type | `frontend/src/api/domains/catalog/catalog-api.ts` | 313 |
| `CatalogItemCreateRequest` | type | `frontend/src/api/domains/catalog/catalog-api.ts` | 375 |
| `AdvancedSearchQuery` | type | `frontend/src/api/domains/catalog/catalog-api.ts` | 436 |
| `AdvancedSearchFilters` | type | `frontend/src/api/domains/catalog/catalog-api.ts` | 442 |
| `AdvancedSearchRequest` | type | `frontend/src/api/domains/catalog/catalog-api.ts` | 450 |
| `SimpleAdvancedSearchRequest` | type | `frontend/src/api/domains/catalog/catalog-api.ts` | 464 |
| `advancedSearch` | function | `frontend/src/api/domains/catalog/catalog-api.ts` | 495 |
| `searchAdvanced` | function | `frontend/src/api/domains/catalog/catalog-api.ts` | 521 |
| `staffCreateCatalogItem` | function | `frontend/src/api/domains/catalog/catalog-api.ts` | 546 |
| `getZ3950Record` | function | `frontend/src/api/domains/catalog/cataloging-api.ts` | 125 |
| `calculateMatchConfidence` | function | `frontend/src/api/domains/catalog/cataloging-api.ts` | 157 |
| `getMatchQualityLabel` | function | `frontend/src/api/domains/catalog/cataloging-api.ts` | 187 |
| `GutenbergFormat` | type | `frontend/src/api/domains/catalog/gutenberg-api.ts` | 5 |
| `GutenbergAuthor` | type | `frontend/src/api/domains/catalog/gutenberg-api.ts` | 7 |
| `searchGutenbergBooks` | function | `frontend/src/api/domains/catalog/gutenberg-api.ts` | 110 |
| `getGutenbergBook` | function | `frontend/src/api/domains/catalog/gutenberg-api.ts` | 137 |
| `getGutenbergBookByGutenbergId` | function | `frontend/src/api/domains/catalog/gutenberg-api.ts` | 144 |
| `getPopularBooks` | function | `frontend/src/api/domains/catalog/gutenberg-api.ts` | 154 |
| `recordDownload` | function | `frontend/src/api/domains/catalog/gutenberg-api.ts` | 169 |
| `getMyDownloads` | function | `frontend/src/api/domains/catalog/gutenberg-api.ts` | 181 |
| `getPatronDashboard` | function | `frontend/src/api/domains/catalog/gutenberg-api.ts` | 223 |
| `getGutenbergStats` | function | `frontend/src/api/domains/catalog/gutenberg-api.ts` | 229 |
| `getSyncStatus` | function | `frontend/src/api/domains/catalog/gutenberg-api.ts` | 235 |
| `triggerSync` | function | `frontend/src/api/domains/catalog/gutenberg-api.ts` | 241 |
| `formatDownloadCount` | function | `frontend/src/api/domains/catalog/gutenberg-api.ts` | 263 |
| `getFormatIcon` | function | `frontend/src/api/domains/catalog/gutenberg-api.ts` | 273 |
| `LcshSuggestion` | type | `frontend/src/api/domains/catalog/lcsh-api.ts` | 13 |
| `LcshAutocompleteParams` | const | `frontend/src/api/domains/catalog/lcsh-api.ts` | 43 |
| `LcshBrowseParams` | type | `frontend/src/api/domains/catalog/lcsh-api.ts` | 48 |
| `autocompleteLcshSubjects` | const | `frontend/src/api/domains/catalog/lcsh-api.ts` | 67 |
| `validateLcshSubject` | function | `frontend/src/api/domains/catalog/lcsh-api.ts` | 106 |
| `browseLcshSubjects` | function | `frontend/src/api/domains/catalog/lcsh-api.ts` | 142 |
| `getLcshUri` | function | `frontend/src/api/domains/catalog/lcsh-api.ts` | 181 |
| `formatLcshHeading` | function | `frontend/src/api/domains/catalog/lcsh-api.ts` | 194 |
| `parseLcshSubdivisions` | function | `frontend/src/api/domains/catalog/lcsh-api.ts` | 208 |
| `buildLcshHeading` | function | `frontend/src/api/domains/catalog/lcsh-api.ts` | 226 |
| `MediaType` | type | `frontend/src/api/domains/catalog/linked-data-api.ts` | 44 |
| `ContributorBrief` | type | `frontend/src/api/domains/catalog/linked-data-api.ts` | 226 |
| `SubjectBrief` | type | `frontend/src/api/domains/catalog/linked-data-api.ts` | 233 |
| `WorkBrief` | type | `frontend/src/api/domains/catalog/linked-data-api.ts` | 240 |
| `InstanceBrief` | type | `frontend/src/api/domains/catalog/linked-data-api.ts` | 247 |
| `WorkSearchParams` | type | `frontend/src/api/domains/catalog/linked-data-api.ts` | 265 |
| `InstanceSearchParams` | type | `frontend/src/api/domains/catalog/linked-data-api.ts` | 276 |
| `ItemSearchParams` | type | `frontend/src/api/domains/catalog/linked-data-api.ts` | 287 |
| `InstanceCreate` | type | `frontend/src/api/domains/catalog/linked-data-api.ts` | 312 |
| `ItemCreate` | type | `frontend/src/api/domains/catalog/linked-data-api.ts` | 328 |
| `getWorks` | function | `frontend/src/api/domains/catalog/linked-data-api.ts` | 400 |
| `updateWork` | function | `frontend/src/api/domains/catalog/linked-data-api.ts` | 463 |
| `deleteWork` | const | `frontend/src/api/domains/catalog/linked-data-api.ts` | 475 |
| `getItems` | function | `frontend/src/api/domains/catalog/linked-data-api.ts` | 534 |
| `createItem` | function | `frontend/src/api/domains/catalog/linked-data-api.ts` | 557 |
| `getContributor` | function | `frontend/src/api/domains/catalog/linked-data-api.ts` | 570 |
| `createContributor` | function | `frontend/src/api/domains/catalog/linked-data-api.ts` | 577 |
| `getSubject` | function | `frontend/src/api/domains/catalog/linked-data-api.ts` | 590 |
| `createSubject` | function | `frontend/src/api/domains/catalog/linked-data-api.ts` | 594 |
| `convertMarcToBibframe` | function | `frontend/src/api/domains/catalog/linked-data-api.ts` | 645 |
| `createAuthorityLink` | function | `frontend/src/api/domains/catalog/linked-data-api.ts` | 715 |
| `lookupAuthority` | function | `frontend/src/api/domains/catalog/linked-data-api.ts` | 746 |
| `exportRdf` | function | `frontend/src/api/domains/catalog/linked-data-api.ts` | 770 |
| `RecommendationSource` | type | `frontend/src/api/domains/catalog/recommendations-api.ts` | 15 |
| `RecommendedItem` | type | `frontend/src/api/domains/catalog/recommendations-api.ts` | 58 |
| `AlgorithmPerformance` | type | `frontend/src/api/domains/catalog/recommendations-api.ts` | 66 |
| `DailyStat` | type | `frontend/src/api/domains/catalog/recommendations-api.ts` | 73 |
| `getTopRatedItems` | function | `frontend/src/api/domains/catalog/recommendations-api.ts` | 271 |
| `getSimilarItems` | function | `frontend/src/api/domains/catalog/recommendations-api.ts` | 290 |
| `getItemsByGenre` | function | `frontend/src/api/domains/catalog/recommendations-api.ts` | 310 |
| `getUserSimilarItemsPreferences` | function | `frontend/src/api/domains/catalog/recommendations-api.ts` | 332 |
| `saveUserSimilarItemsPreferences` | function | `frontend/src/api/domains/catalog/recommendations-api.ts` | 354 |
| `SemanticSearchParams` | type | `frontend/src/api/domains/catalog/semantic-search-api.ts` | 143 |
| `HybridSearchParams` | type | `frontend/src/api/domains/catalog/semantic-search-api.ts` | 152 |
| `AutocompleteParams` | const | `frontend/src/api/domains/catalog/semantic-search-api.ts` | 161 |
| `HiddenGemsParams` | type | `frontend/src/api/domains/catalog/semantic-search-api.ts` | 168 |
| `ContentSource` | type | `frontend/src/api/domains/catalog/unified-search-api.ts` | 8 |
| `RelatedSourceInfo` | type | `frontend/src/api/domains/catalog/unified-search-api.ts` | 27 |
| `UnifiedSearchResult` | type | `frontend/src/api/domains/catalog/unified-search-api.ts` | 38 |
| `QuickSearchSuggestion` | type | `frontend/src/api/domains/catalog/unified-search-api.ts` | 80 |
| `SearchSourceInfo` | type | `frontend/src/api/domains/catalog/unified-search-api.ts` | 101 |
| `SearchFormatInfo` | type | `frontend/src/api/domains/catalog/unified-search-api.ts` | 111 |
| `UnifiedSearchParams` | type | `frontend/src/api/domains/catalog/unified-search-api.ts` | 138 |
| `QuickSearchParams` | type | `frontend/src/api/domains/catalog/unified-search-api.ts` | 151 |
| `quickSearch` | function | `frontend/src/api/domains/catalog/unified-search-api.ts` | 237 |
| `getUnifiedItemDetails` | function | `frontend/src/api/domains/catalog/unified-search-api.ts` | 265 |
| `getSearchResultAvailability` | function | `frontend/src/api/domains/catalog/unified-search-api.ts` | 321 |
| `hasMultipleSources` | function | `frontend/src/api/domains/catalog/unified-search-api.ts` | 354 |
| `getAvailableSourcesToList` | function | `frontend/src/api/domains/catalog/unified-search-api.ts` | 361 |
| `searchZ3950Records` | function | `frontend/src/api/domains/catalog/z3950-cataloging-api.ts` | 102 |
| `getZ3950RecordByControlNumber` | function | `frontend/src/api/domains/catalog/z3950-cataloging-api.ts` | 179 |
| `calculateZ3950MatchConfidence` | function | `frontend/src/api/domains/catalog/z3950-cataloging-api.ts` | 221 |
| `getZ3950MatchQualityLabel` | function | `frontend/src/api/domains/catalog/z3950-cataloging-api.ts` | 254 |
| `Z3950_SOURCES` | const | `frontend/src/api/domains/catalog/z3950-cataloging-api.ts` | 272 |
| `formatZ3950SourceName` | function | `frontend/src/api/domains/catalog/z3950-cataloging-api.ts` | 280 |
| `CheckInSessionStatus` | type | `frontend/src/api/domains/circulation/book-drop-api.ts` | 19 |
| `SIP2DeviceCreate` | type | `frontend/src/api/domains/circulation/book-drop-api.ts` | 101 |
| `SIP2DeviceUpdate` | type | `frontend/src/api/domains/circulation/book-drop-api.ts` | 109 |
| `CheckInSessionCreate` | type | `frontend/src/api/domains/circulation/book-drop-api.ts` | 136 |
| `BatchCheckInItem` | type | `frontend/src/api/domains/circulation/book-drop-api.ts` | 179 |
| `BatchCheckInRequest` | type | `frontend/src/api/domains/circulation/book-drop-api.ts` | 185 |
| `SingleCheckInRequest` | type | `frontend/src/api/domains/circulation/book-drop-api.ts` | 191 |
| `BookDropCheckInRequest` | type | `frontend/src/api/domains/circulation/book-drop-api.ts` | 211 |
| `ResolveExceptionRequest` | type | `frontend/src/api/domains/circulation/book-drop-api.ts` | 248 |
| `getBookDrop` | function | `frontend/src/api/domains/circulation/book-drop-api.ts` | 386 |
| `getSessionSummary` | function | `frontend/src/api/domains/circulation/book-drop-api.ts` | 531 |
| `checkInBatch` | function | `frontend/src/api/domains/circulation/book-drop-api.ts` | 592 |
| `processBookDrop` | function | `frontend/src/api/domains/circulation/book-drop-api.ts` | 614 |
| `getDestinationSummary` | function | `frontend/src/api/domains/circulation/book-drop-api.ts` | 696 |
| `resolveClaimsReturned` | function | `frontend/src/api/domains/circulation/book-drop-api.ts` | 712 |
| `getDamageCheckRequirement` | function | `frontend/src/api/domains/circulation/book-drop-api.ts` | 737 |
| `createSIP2Device` | function | `frontend/src/api/domains/circulation/book-drop-api.ts` | 866 |
| `listSIP2Devices` | function | `frontend/src/api/domains/circulation/book-drop-api.ts` | 887 |
| `getSIP2Device` | function | `frontend/src/api/domains/circulation/book-drop-api.ts` | 901 |
| `updateSIP2Device` | function | `frontend/src/api/domains/circulation/book-drop-api.ts` | 918 |
| `testSIP2Device` | function | `frontend/src/api/domains/circulation/book-drop-api.ts` | 940 |
| `getResultStatusColor` | function | `frontend/src/api/domains/circulation/book-drop-api.ts` | 983 |
| `CheckinRequest` | type | `frontend/src/api/domains/circulation/circulation-api.ts` | 214 |
| `OverDriveCheckoutStatus` | type | `frontend/src/api/domains/circulation/overdrive-api.ts` | 16 |
| `OverDriveHoldStatus` | type | `frontend/src/api/domains/circulation/overdrive-api.ts` | 18 |
| `PatronAuthRequest` | type | `frontend/src/api/domains/circulation/overdrive-api.ts` | 36 |
| `OverDriveFormat` | type | `frontend/src/api/domains/circulation/overdrive-api.ts` | 47 |
| `OverDriveSearchResult` | type | `frontend/src/api/domains/circulation/overdrive-api.ts` | 53 |
| `searchOverDriveCatalog` | function | `frontend/src/api/domains/circulation/overdrive-api.ts` | 230 |
| `checkoutOverDriveTitle` | function | `frontend/src/api/domains/circulation/overdrive-api.ts` | 282 |
| `placeOverDriveHold` | function | `frontend/src/api/domains/circulation/overdrive-api.ts` | 358 |
| `suspendOverDriveHold` | function | `frontend/src/api/domains/circulation/overdrive-api.ts` | 401 |
| `getUnifiedCheckouts` | function | `frontend/src/api/domains/circulation/overdrive-api.ts` | 428 |
| `getUnifiedHolds` | function | `frontend/src/api/domains/circulation/overdrive-api.ts` | 436 |
| `getAccountSummary` | function | `frontend/src/api/domains/circulation/overdrive-api.ts` | 444 |
| `getAvailabilityBadge` | function | `frontend/src/api/domains/circulation/overdrive-api.ts` | 469 |
| `isOverDriveCheckout` | function | `frontend/src/api/domains/circulation/overdrive-api.ts` | 485 |
| `isOverDriveHold` | function | `frontend/src/api/domains/circulation/overdrive-api.ts` | 491 |
| `getWebhookConfig` | function | `frontend/src/api/domains/circulation/overdrive-api.ts` | 548 |
| `updateWebhookConfig` | function | `frontend/src/api/domains/circulation/overdrive-api.ts` | 565 |
| `getWebhookHealth` | function | `frontend/src/api/domains/circulation/overdrive-api.ts` | 576 |
| `getWebhookEvents` | function | `frontend/src/api/domains/circulation/overdrive-api.ts` | 588 |
| `getWebhookStats` | function | `frontend/src/api/domains/circulation/overdrive-api.ts` | 613 |
| `testWebhook` | function | `frontend/src/api/domains/circulation/overdrive-api.ts` | 627 |
| `retryWebhookEvent` | function | `frontend/src/api/domains/circulation/overdrive-api.ts` | 644 |
| `deleteWebhookEvent` | const | `frontend/src/api/domains/circulation/overdrive-api.ts` | 664 |
| `TerminalCreate` | type | `frontend/src/api/domains/circulation/sip2-api.ts` | 38 |
| `TerminalUpdate` | type | `frontend/src/api/domains/circulation/sip2-api.ts` | 53 |
| `getTerminal` | function | `frontend/src/api/domains/circulation/sip2-api.ts` | 164 |
| `getTransaction` | function | `frontend/src/api/domains/circulation/sip2-api.ts` | 267 |
| `AuthorVerificationStatus` | type | `frontend/src/api/domains/content/indie-api.ts` | 11 |
| `BorrowStatus` | type | `frontend/src/api/domains/content/indie-api.ts` | 15 |
| `RoyaltyTransactionStatus` | type | `frontend/src/api/domains/content/indie-api.ts` | 137 |
| `registerAsAuthor` | function | `frontend/src/api/domains/content/indie-api.ts` | 213 |
| `updateMyAuthorProfile` | function | `frontend/src/api/domains/content/indie-api.ts` | 248 |
| `getPublicAuthorProfile` | function | `frontend/src/api/domains/content/indie-api.ts` | 335 |
| `unpublishEbook` | function | `frontend/src/api/domains/content/indie-api.ts` | 478 |
| `getIndieCatalogEbook` | function | `frontend/src/api/domains/content/indie-api.ts` | 521 |
| `getActiveBorrows` | function | `frontend/src/api/domains/content/indie-api.ts` | 550 |
| `returnEbook` | function | `frontend/src/api/domains/content/indie-api.ts` | 562 |
| `getDownloadUrl` | function | `frontend/src/api/domains/content/indie-api.ts` | 593 |
| `MARCNoteField` | type | `frontend/src/api/domains/content/indie-api.ts` | 686 |
| `PendingCatalogingItem` | type | `frontend/src/api/domains/content/indie-api.ts` | 708 |
| `getAtomFeedUrl` | function | `frontend/src/api/domains/content/indie-api.ts` | 1079 |
| `getEbookVersions` | function | `frontend/src/api/domains/content/indie-api.ts` | 1118 |
| `getEbookVersion` | function | `frontend/src/api/domains/content/indie-api.ts` | 1130 |
| `revertEbookToVersion` | function | `frontend/src/api/domains/content/indie-api.ts` | 1142 |
| `FileCleanupDetail` | type | `frontend/src/api/domains/content/indie-api.ts` | 1160 |
| `deleteEbook` | const | `frontend/src/api/domains/content/indie-api.ts` | 1179 |
| `getAuthorWithStats` | function | `frontend/src/api/domains/content/indie-api.ts` | 1267 |
| `rateBook` | function | `frontend/src/api/domains/content/indie-api.ts` | 1279 |
| `getBookReviews` | function | `frontend/src/api/domains/content/indie-api.ts` | 1295 |
| `restoreReview` | function | `frontend/src/api/domains/content/indie-api.ts` | 1324 |
| `getMyIndieLists` | function | `frontend/src/api/domains/content/indie-api.ts` | 1367 |
| `createIndieList` | function | `frontend/src/api/domains/content/indie-api.ts` | 1379 |
| `getIndieList` | function | `frontend/src/api/domains/content/indie-api.ts` | 1399 |
| `updateIndieList` | function | `frontend/src/api/domains/content/indie-api.ts` | 1411 |
| `deleteIndieList` | const | `frontend/src/api/domains/content/indie-api.ts` | 1431 |
| `addToIndieList` | function | `frontend/src/api/domains/content/indie-api.ts` | 1446 |
| `removeFromIndieList` | function | `frontend/src/api/domains/content/indie-api.ts` | 1462 |
| `getTrendingIndieBooks` | function | `frontend/src/api/domains/content/indie-api.ts` | 1491 |
| `getTopRatedIndieBooks` | function | `frontend/src/api/domains/content/indie-api.ts` | 1502 |
| `getIndieBooksByGenre` | function | `frontend/src/api/domains/content/indie-api.ts` | 1513 |
| `getSimilarIndieBooks` | function | `frontend/src/api/domains/content/indie-api.ts` | 1524 |
| `ReadingLogCreateData` | type | `frontend/src/api/domains/content/reading-gamification-api.ts` | 66 |
| `getReadingLogs` | function | `frontend/src/api/domains/content/reading-gamification-api.ts` | 101 |
| `exportReadingReport` | function | `frontend/src/api/domains/content/reading-gamification-api.ts` | 180 |
| `verifyReadingCode` | function | `frontend/src/api/domains/content/reading-gamification-api.ts` | 199 |
| `getPendingReadingLogs` | function | `frontend/src/api/domains/content/reading-gamification-api.ts` | 212 |
| `reviewReadingLog` | function | `frontend/src/api/domains/content/reading-gamification-api.ts` | 231 |
| `getReadingStatistics` | function | `frontend/src/api/domains/content/reading-gamification-api.ts` | 247 |
| `PublicReadingListSortBy` | type | `frontend/src/api/domains/content/reading-lists-public-api.ts` | 14 |
| `ReadingListCreator` | type | `frontend/src/api/domains/content/reading-lists-public-api.ts` | 17 |
| `ReadingListShareStats` | type | `frontend/src/api/domains/content/reading-lists-public-api.ts` | 24 |
| `CreatorSearchResult` | type | `frontend/src/api/domains/content/reading-lists-public-api.ts` | 70 |
| `PublicReadingListDetail` | type | `frontend/src/api/domains/content/reading-lists-public-api.ts` | 96 |
| `TrendingListPreview` | type | `frontend/src/api/domains/content/reading-lists-public-api.ts` | 116 |
| `BrowsePublicListsParams` | type | `frontend/src/api/domains/content/reading-lists-public-api.ts` | 133 |
| `browsePublicReadingLists` | function | `frontend/src/api/domains/content/reading-lists-public-api.ts` | 149 |
| `searchReadingListCreators` | function | `frontend/src/api/domains/content/reading-lists-public-api.ts` | 192 |
| `getPublicReadingListPreview` | function | `frontend/src/api/domains/content/reading-lists-public-api.ts` | 228 |
| `getTrendingReadingLists` | function | `frontend/src/api/domains/content/reading-lists-public-api.ts` | 253 |
| `LogReadingRequest` | type | `frontend/src/api/domains/content/reading-minutes-api.ts` | 13 |
| `ReadingProgramAchievement` | type | `frontend/src/api/domains/content/reading-programs-api.ts` | 80 |
| `JoinProgramRequest` | type | `frontend/src/api/domains/content/reading-programs-api.ts` | 96 |
| `LogProgramReadingRequest` | type | `frontend/src/api/domains/content/reading-programs-api.ts` | 100 |
| `getReadingProgram` | function | `frontend/src/api/domains/content/reading-programs-api.ts` | 124 |
| `createLogEntryWithAchievements` | function | `frontend/src/api/domains/content/reading-programs-api.ts` | 194 |
| `joinProgram` | function | `frontend/src/api/domains/content/reading-programs-api.ts` | 222 |
| `logProgramReading` | function | `frontend/src/api/domains/content/reading-programs-api.ts` | 240 |
| `UpdateReviewResponseRequest` | type | `frontend/src/api/domains/content/review-response-api.ts` | 32 |
| `ApproveReviewResponseRequest` | type | `frontend/src/api/domains/content/review-response-api.ts` | 36 |
| `TrackShareParams` | type | `frontend/src/api/domains/content/social-sharing-api.ts` | 30 |
| `TopSharedResource` | type | `frontend/src/api/domains/content/social-sharing-api.ts` | 59 |
| `GetTopSharedParams` | type | `frontend/src/api/domains/content/social-sharing-api.ts` | 71 |
| `GetPlatformBreakdownParams` | type | `frontend/src/api/domains/content/social-sharing-api.ts` | 93 |
| `ShareHistoryItem` | type | `frontend/src/api/domains/content/social-sharing-api.ts` | 97 |
| `GetShareHistoryParams` | type | `frontend/src/api/domains/content/social-sharing-api.ts` | 113 |
| `trackShareEvent` | function | `frontend/src/api/domains/content/social-sharing-api.ts` | 127 |
| `getShareStatistics` | function | `frontend/src/api/domains/content/social-sharing-api.ts` | 159 |
| `getTopSharedResources` | function | `frontend/src/api/domains/content/social-sharing-api.ts` | 185 |
| `getPlatformBreakdown` | function | `frontend/src/api/domains/content/social-sharing-api.ts` | 220 |
| `getUserShareHistory` | function | `frontend/src/api/domains/content/social-sharing-api.ts` | 252 |
| `CatalogItemSummary` | type | `frontend/src/api/domains/content/staff-picks-api.ts` | 9 |
| `getPublicStaffPicksLists` | function | `frontend/src/api/domains/content/staff-picks-api.ts` | 167 |
| `getPublicStaffPicksList` | function | `frontend/src/api/domains/content/staff-picks-api.ts` | 175 |
| `CheckoutStatus` | type | `frontend/src/api/domains/makerspace/equipment-api.ts` | 54 |
| `AgreementStatus` | type | `frontend/src/api/domains/makerspace/equipment-api.ts` | 64 |
| `CheckoutCreate` | type | `frontend/src/api/domains/makerspace/equipment-api.ts` | 375 |
| `CheckoutReturn` | type | `frontend/src/api/domains/makerspace/equipment-api.ts` | 382 |
| `listAvailableEquipment` | function | `frontend/src/api/domains/makerspace/equipment-api.ts` | 456 |
| `getEquipment` | function | `frontend/src/api/domains/makerspace/equipment-api.ts` | 467 |
| `getEquipmentByBarcode` | function | `frontend/src/api/domains/makerspace/equipment-api.ts` | 474 |
| `checkEquipmentAvailability` | function | `frontend/src/api/domains/makerspace/equipment-api.ts` | 522 |
| `returnEquipment` | function | `frontend/src/api/domains/makerspace/equipment-api.ts` | 548 |
| `returnEquipmentByBarcode` | function | `frontend/src/api/domains/makerspace/equipment-api.ts` | 563 |
| `getPatronEquipmentCheckouts` | function | `frontend/src/api/domains/makerspace/equipment-api.ts` | 608 |
| `getMyAgreementStatus` | function | `frontend/src/api/domains/makerspace/equipment-api.ts` | 626 |
| `createAgreement` | function | `frontend/src/api/domains/makerspace/equipment-api.ts` | 637 |
| `signAgreement` | function | `frontend/src/api/domains/makerspace/equipment-api.ts` | 651 |
| `revokeAgreement` | function | `frontend/src/api/domains/makerspace/equipment-api.ts` | 666 |
| `getPatronAgreementStatus` | function | `frontend/src/api/domains/makerspace/equipment-api.ts` | 683 |
| `getEquipmentReservations` | function | `frontend/src/api/domains/makerspace/equipment-api.ts` | 744 |
| `getMaintenanceHistory` | function | `frontend/src/api/domains/makerspace/equipment-api.ts` | 802 |
| `getUtilizationReport` | function | `frontend/src/api/domains/makerspace/equipment-api.ts` | 900 |
| `getPopularEquipmentReport` | function | `frontend/src/api/domains/makerspace/equipment-api.ts` | 923 |
| `getConditionTrendsReport` | function | `frontend/src/api/domains/makerspace/equipment-api.ts` | 946 |
| `getEquipmentByTypeReport` | function | `frontend/src/api/domains/makerspace/equipment-api.ts` | 961 |
| `getOverdueEquipmentReport` | function | `frontend/src/api/domains/makerspace/equipment-api.ts` | 968 |
| `getMaintenanceReport` | function | `frontend/src/api/domains/makerspace/equipment-api.ts` | 975 |
| `getPatronEquipmentHistory` | function | `frontend/src/api/domains/makerspace/equipment-api.ts` | 995 |
| `getEquipmentDashboard` | function | `frontend/src/api/domains/makerspace/equipment-api.ts` | 1005 |
| `WorkshopStatus` | type | `frontend/src/api/domains/makerspace/makerspace-api.ts` | 44 |
| `JobCreate` | type | `frontend/src/api/domains/makerspace/makerspace-api.ts` | 212 |
| `DynamicTimeSlot` | type | `frontend/src/api/domains/makerspace/makerspace-api.ts` | 264 |
| `WaitlistCreate` | type | `frontend/src/api/domains/makerspace/makerspace-api.ts` | 307 |
| `WorkshopRegistrationCreate` | type | `frontend/src/api/domains/makerspace/makerspace-api.ts` | 424 |
| `getResource` | function | `frontend/src/api/domains/makerspace/makerspace-api.ts` | 467 |
| `getResourceAvailability` | function | `frontend/src/api/domains/makerspace/makerspace-api.ts` | 471 |
| `getResourceTypes` | function | `frontend/src/api/domains/makerspace/makerspace-api.ts` | 481 |
| `getCertificationType` | function | `frontend/src/api/domains/makerspace/makerspace-api.ts` | 491 |
| `getReservation` | function | `frontend/src/api/domains/makerspace/makerspace-api.ts` | 582 |
| `getJob` | function | `frontend/src/api/domains/makerspace/makerspace-api.ts` | 663 |
| `getJobByNumber` | function | `frontend/src/api/domains/makerspace/makerspace-api.ts` | 667 |
| `cancelJob` | function | `frontend/src/api/domains/makerspace/makerspace-api.ts` | 671 |
| `calculateCost` | function | `frontend/src/api/domains/makerspace/makerspace-api.ts` | 687 |
| `getDynamicAvailability` | function | `frontend/src/api/domains/makerspace/makerspace-api.ts` | 762 |
| `getMyWaitlistEntries` | function | `frontend/src/api/domains/makerspace/makerspace-api.ts` | 774 |
| `getWaitlistPosition` | function | `frontend/src/api/domains/makerspace/makerspace-api.ts` | 800 |
| `leaveWaitlist` | function | `frontend/src/api/domains/makerspace/makerspace-api.ts` | 807 |
| `getWorkshop` | function | `frontend/src/api/domains/makerspace/makerspace-api.ts` | 841 |
| `registerForWorkshop` | function | `frontend/src/api/domains/makerspace/makerspace-api.ts` | 845 |
| `getMyWorkshopRegistrations` | function | `frontend/src/api/domains/makerspace/makerspace-api.ts` | 864 |
| `cancelWorkshopRegistration` | function | `frontend/src/api/domains/makerspace/makerspace-api.ts` | 872 |
| `formatWorkshopLevel` | function | `frontend/src/api/domains/makerspace/makerspace-api.ts` | 887 |
| `getWorkshopLevelColor` | function | `frontend/src/api/domains/makerspace/makerspace-api.ts` | 897 |
| `getWaitlistStatusColor` | function | `frontend/src/api/domains/makerspace/makerspace-api.ts` | 907 |
| `getRegistrationStatusColor` | function | `frontend/src/api/domains/makerspace/makerspace-api.ts` | 918 |
| `MakerspaceResourceCreate` | type | `frontend/src/api/domains/makerspace/makerspace-api.ts` | 1030 |
| `reorderJobQueue` | function | `frontend/src/api/domains/makerspace/makerspace-api.ts` | 1450 |
| `RFIDReaderCreate` | type | `frontend/src/api/domains/makerspace/rfid-api.ts` | 74 |
| `RFIDReaderUpdate` | type | `frontend/src/api/domains/makerspace/rfid-api.ts` | 91 |
| `RFIDReaderStatusUpdate` | type | `frontend/src/api/domains/makerspace/rfid-api.ts` | 107 |
| `RFIDReaderListResponse` | type | `frontend/src/api/domains/makerspace/rfid-api.ts` | 112 |
| `RFIDTagUpdate` | type | `frontend/src/api/domains/makerspace/rfid-api.ts` | 146 |
| `RFIDTagListResponse` | type | `frontend/src/api/domains/makerspace/rfid-api.ts` | 169 |
| `RFIDSessionCreate` | type | `frontend/src/api/domains/makerspace/rfid-api.ts` | 178 |
| `RFIDScanCreate` | type | `frontend/src/api/domains/makerspace/rfid-api.ts` | 208 |
| `SecurityAlertCreate` | type | `frontend/src/api/domains/makerspace/rfid-api.ts` | 291 |
| `SecurityAlertResolve` | type | `frontend/src/api/domains/makerspace/rfid-api.ts` | 320 |
| `SecurityAlertListResponse` | type | `frontend/src/api/domains/makerspace/rfid-api.ts` | 324 |
| `ShelfReadResult` | type | `frontend/src/api/domains/makerspace/rfid-api.ts` | 346 |
| `RFIDDashboardStats` | type | `frontend/src/api/domains/makerspace/rfid-api.ts` | 378 |
| `createReader` | function | `frontend/src/api/domains/makerspace/rfid-api.ts` | 398 |
| `updateReader` | function | `frontend/src/api/domains/makerspace/rfid-api.ts` | 419 |
| `deleteReader` | const | `frontend/src/api/domains/makerspace/rfid-api.ts` | 463 |
| `recordScan` | function | `frontend/src/api/domains/makerspace/rfid-api.ts` | 596 |
| `processInventoryScan` | function | `frontend/src/api/domains/makerspace/rfid-api.ts` | 730 |
| `closeWebSocketSession` | function | `frontend/src/api/domains/makerspace/rfid-api.ts` | 796 |
| `getReaderStatusLabel` | function | `frontend/src/api/domains/makerspace/rfid-api.ts` | 833 |
| `getReaderStatusColor` | function | `frontend/src/api/domains/makerspace/rfid-api.ts` | 846 |
| `getSessionTypeLabel` | function | `frontend/src/api/domains/makerspace/rfid-api.ts` | 859 |
| `getSecurityAlertTypeLabel` | function | `frontend/src/api/domains/makerspace/rfid-api.ts` | 873 |
| `getSecurityAlertColor` | function | `frontend/src/api/domains/makerspace/rfid-api.ts` | 886 |
| `getProtocolLabel` | function | `frontend/src/api/domains/makerspace/rfid-api.ts` | 899 |
| `SimulatedReader` | type | `frontend/src/api/domains/makerspace/rfid-simulator-api.ts` | 24 |
| `CreateReaderRequest` | type | `frontend/src/api/domains/makerspace/rfid-simulator-api.ts` | 32 |
| `SimulateTagReadRequest` | type | `frontend/src/api/domains/makerspace/rfid-simulator-api.ts` | 45 |
| `SimulateBatchReadRequest` | type | `frontend/src/api/domains/makerspace/rfid-simulator-api.ts` | 64 |
| `SimulateSecurityAlertRequest` | type | `frontend/src/api/domains/makerspace/rfid-simulator-api.ts` | 77 |
| `SimulateReaderStatusRequest` | type | `frontend/src/api/domains/makerspace/rfid-simulator-api.ts` | 93 |
| `AutoScanRequest` | type | `frontend/src/api/domains/makerspace/rfid-simulator-api.ts` | 108 |
| `CreateTestTagsRequest` | type | `frontend/src/api/domains/makerspace/rfid-simulator-api.ts` | 131 |
| `RFIDReaderCreateRequest` | type | `frontend/src/api/domains/makerspace/rfid-simulator-api.ts` | 379 |
| `RFIDReaderStatusUpdateRequest` | type | `frontend/src/api/domains/makerspace/rfid-simulator-api.ts` | 417 |
| `RFIDSessionCreateRequest` | type | `frontend/src/api/domains/makerspace/rfid-simulator-api.ts` | 461 |
| `RFIDScanCreateRequest` | type | `frontend/src/api/domains/makerspace/rfid-simulator-api.ts` | 489 |
| `SecurityAlertCreateRequest` | type | `frontend/src/api/domains/makerspace/rfid-simulator-api.ts` | 566 |
| `SecurityAlertResolveRequest` | type | `frontend/src/api/domains/makerspace/rfid-simulator-api.ts` | 595 |
| `registerReader` | function | `frontend/src/api/domains/makerspace/rfid-simulator-api.ts` | 645 |
| `createSession` | function | `frontend/src/api/domains/makerspace/rfid-simulator-api.ts` | 730 |
| `scanTag` | function | `frontend/src/api/domains/makerspace/rfid-simulator-api.ts` | 771 |
| `scanInventory` | function | `frontend/src/api/domains/makerspace/rfid-simulator-api.ts` | 899 |
| `ResourceCreate` | type | `frontend/src/api/domains/makerspace/staff-makerspace-api.ts` | 27 |
| `ResourceUpdate` | type | `frontend/src/api/domains/makerspace/staff-makerspace-api.ts` | 62 |
| `CertificationTypeUpdate` | type | `frontend/src/api/domains/makerspace/staff-makerspace-api.ts` | 111 |
| `ConsumableUpdate` | type | `frontend/src/api/domains/makerspace/staff-makerspace-api.ts` | 206 |
| `SafetyIncidentUpdate` | type | `frontend/src/api/domains/makerspace/staff-makerspace-api.ts` | 289 |
| `updateResourceStatus` | function | `frontend/src/api/domains/makerspace/staff-makerspace-api.ts` | 427 |
| `updateCertificationType` | function | `frontend/src/api/domains/makerspace/staff-makerspace-api.ts` | 456 |
| `reorderJobs` | function | `frontend/src/api/domains/makerspace/staff-makerspace-api.ts` | 626 |
| `updateConsumable` | function | `frontend/src/api/domains/makerspace/staff-makerspace-api.ts` | 647 |
| `createMaintenance` | function | `frontend/src/api/domains/makerspace/staff-makerspace-api.ts` | 716 |
| `AvailabilitySlot` | type | `frontend/src/api/domains/makerspace/tech-booking-api.ts` | 134 |
| `getBookingDetails` | function | `frontend/src/api/domains/makerspace/tech-booking-api.ts` | 287 |
| `updateBooking` | function | `frontend/src/api/domains/makerspace/tech-booking-api.ts` | 293 |
| `checkInBooking` | function | `frontend/src/api/domains/makerspace/tech-booking-api.ts` | 303 |
| `assignStaffToBooking` | function | `frontend/src/api/domains/makerspace/tech-booking-api.ts` | 382 |
| `listVolunteerTutors` | function | `frontend/src/api/domains/makerspace/tech-booking-api.ts` | 413 |
| `getAvailability` | function | `frontend/src/api/domains/makerspace/tech-booking-api.ts` | 440 |
| `createFollowUp` | function | `frontend/src/api/domains/makerspace/tech-booking-api.ts` | 515 |
| `getPatronImpact` | function | `frontend/src/api/domains/makerspace/tech-booking-api.ts` | 533 |
| `PatronFileClaimRequest` | type | `frontend/src/api/domains/patron/patron-claims-returned-api.ts` | 25 |
| `getClaimsReturnedPolicy` | function | `frontend/src/api/domains/patron/patron-claims-returned-api.ts` | 93 |
| `listMyClaims` | function | `frontend/src/api/domains/patron/patron-claims-returned-api.ts` | 160 |
| `getClaimDetails` | function | `frontend/src/api/domains/patron/patron-claims-returned-api.ts` | 201 |
| `getEligibleCheckouts` | function | `frontend/src/api/domains/patron/patron-claims-returned-api.ts` | 233 |
| `formatClaimStatus` | function | `frontend/src/api/domains/patron/patron-claims-returned-api.ts` | 257 |
| `isClaimResolved` | function | `frontend/src/api/domains/patron/patron-claims-returned-api.ts` | 287 |
| `isClaimPending` | function | `frontend/src/api/domains/patron/patron-claims-returned-api.ts` | 294 |
| `PatronNoteCreate` | type | `frontend/src/api/domains/patron/patron-communication-api.ts` | 31 |
| `PatronNoteUpdate` | type | `frontend/src/api/domains/patron/patron-communication-api.ts` | 36 |
| `PatronMessageCreate` | type | `frontend/src/api/domains/patron/patron-communication-api.ts` | 64 |
| `getNoteCategoryLabel` | function | `frontend/src/api/domains/patron/patron-communication-api.ts` | 256 |
| `getMessageTypeLabel` | function | `frontend/src/api/domains/patron/patron-communication-api.ts` | 276 |
| `getMessageChannelLabel` | function | `frontend/src/api/domains/patron/patron-communication-api.ts` | 298 |
| `getNoteCategoryColor` | function | `frontend/src/api/domains/patron/patron-communication-api.ts` | 312 |
| `getMessageTypeColor` | function | `frontend/src/api/domains/patron/patron-communication-api.ts` | 332 |
| `getNoteCategories` | function | `frontend/src/api/domains/patron/patron-communication-api.ts` | 354 |
| `getMessageTypes` | function | `frontend/src/api/domains/patron/patron-communication-api.ts` | 367 |
| `getMessageChannels` | function | `frontend/src/api/domains/patron/patron-communication-api.ts` | 381 |
| `TagColor` | type | `frontend/src/api/domains/patron/patron-segmentation-api.ts` | 5 |
| `TagCreate` | type | `frontend/src/api/domains/patron/patron-segmentation-api.ts` | 23 |
| `TagUpdate` | type | `frontend/src/api/domains/patron/patron-segmentation-api.ts` | 29 |
| `PatronTagAssignment` | type | `frontend/src/api/domains/patron/patron-segmentation-api.ts` | 45 |
| `BulkTagAssignment` | type | `frontend/src/api/domains/patron/patron-segmentation-api.ts` | 51 |
| `GroupCreate` | type | `frontend/src/api/domains/patron/patron-segmentation-api.ts` | 82 |
| `GroupUpdate` | type | `frontend/src/api/domains/patron/patron-segmentation-api.ts` | 89 |
| `GroupMemberAdd` | type | `frontend/src/api/domains/patron/patron-segmentation-api.ts` | 111 |
| `BulkGroupMemberAdd` | type | `frontend/src/api/domains/patron/patron-segmentation-api.ts` | 117 |
| `GroupMessageRequest` | type | `frontend/src/api/domains/patron/patron-segmentation-api.ts` | 138 |
| `seedSystemTags` | function | `frontend/src/api/domains/patron/patron-segmentation-api.ts` | 287 |
| `getPatronTags` | function | `frontend/src/api/domains/patron/patron-segmentation-api.ts` | 306 |
| `assignTagToPatron` | function | `frontend/src/api/domains/patron/patron-segmentation-api.ts` | 320 |
| `removeTagFromPatron` | function | `frontend/src/api/domains/patron/patron-segmentation-api.ts` | 347 |
| `bulkAssignTag` | function | `frontend/src/api/domains/patron/patron-segmentation-api.ts` | 369 |
| `addGroupMember` | function | `frontend/src/api/domains/patron/patron-segmentation-api.ts` | 494 |
| `bulkAddGroupMembers` | function | `frontend/src/api/domains/patron/patron-segmentation-api.ts` | 516 |
| `removeGroupMember` | function | `frontend/src/api/domains/patron/patron-segmentation-api.ts` | 538 |
| `getPatronsByTag` | function | `frontend/src/api/domains/patron/patron-segmentation-api.ts` | 617 |
| `getPatronsByGroup` | function | `frontend/src/api/domains/patron/patron-segmentation-api.ts` | 642 |
| `offlineModeAPI` | const | `frontend/src/api/domains/services/emergency-operations-api.ts` | 329 |
| `paperBackupAPI` | const | `frontend/src/api/domains/services/emergency-operations-api.ts` | 359 |
| `emergencyContactAPI` | const | `frontend/src/api/domains/services/emergency-operations-api.ts` | 435 |
| `buildingClosureAPI` | const | `frontend/src/api/domains/services/emergency-operations-api.ts` | 479 |
| `serviceContinuityAPI` | const | `frontend/src/api/domains/services/emergency-operations-api.ts` | 510 |
| `collectionRecoveryAPI` | const | `frontend/src/api/domains/services/emergency-operations-api.ts` | 534 |
| `communityResourceHubAPI` | const | `frontend/src/api/domains/services/emergency-operations-api.ts` | 569 |
| `createHomeDeliveryApplication` | function | `frontend/src/api/domains/services/homeDeliveryApi.ts` | 305 |
| `getMyEnrollment` | function | `frontend/src/api/domains/services/homeDeliveryApi.ts` | 325 |
| `getApplication` | function | `frontend/src/api/domains/services/homeDeliveryApi.ts` | 338 |
| `getEnrollment` | function | `frontend/src/api/domains/services/homeDeliveryApi.ts` | 378 |
| `registerAsVolunteer` | function | `frontend/src/api/domains/services/homeDeliveryApi.ts` | 406 |
| `getMyVolunteerProfile` | function | `frontend/src/api/domains/services/homeDeliveryApi.ts` | 425 |
| `getDelivery` | function | `frontend/src/api/domains/services/homeDeliveryApi.ts` | 505 |
| `addItemToDelivery` | function | `frontend/src/api/domains/services/homeDeliveryApi.ts` | 520 |
| `removeItemFromDelivery` | function | `frontend/src/api/domains/services/homeDeliveryApi.ts` | 529 |
| `getDeliveryItems` | function | `frontend/src/api/domains/services/homeDeliveryApi.ts` | 544 |
| `updateDeliveryItem` | function | `frontend/src/api/domains/services/homeDeliveryApi.ts` | 548 |
| `getMyDeliveries` | function | `frontend/src/api/domains/services/homeDeliveryApi.ts` | 555 |
| `submitDeliveryFeedback` | function | `frontend/src/api/domains/services/homeDeliveryApi.ts` | 563 |
| `updateRoute` | function | `frontend/src/api/domains/services/homeDeliveryApi.ts` | 622 |
| `getEnrollmentItemRequests` | function | `frontend/src/api/domains/services/homeDeliveryApi.ts` | 650 |
| `createItemRequest` | function | `frontend/src/api/domains/services/homeDeliveryApi.ts` | 706 |
| `getMyItemRequests` | function | `frontend/src/api/domains/services/homeDeliveryApi.ts` | 716 |
| `updateMyReadingPreferences` | function | `frontend/src/api/domains/services/homeDeliveryApi.ts` | 728 |
| `pauseMyEnrollment` | function | `frontend/src/api/domains/services/homeDeliveryApi.ts` | 734 |
| `resumeMyEnrollment` | function | `frontend/src/api/domains/services/homeDeliveryApi.ts` | 741 |
| `updateMyEnrollment` | function | `frontend/src/api/domains/services/homeDeliveryApi.ts` | 745 |
| `getMyDelivery` | function | `frontend/src/api/domains/services/homeDeliveryApi.ts` | 761 |
| `rescheduleMyDelivery` | function | `frontend/src/api/domains/services/homeDeliveryApi.ts` | 765 |
| `trackMyDelivery` | function | `frontend/src/api/domains/services/homeDeliveryApi.ts` | 792 |
| `getMyUpcomingDeliveries` | function | `frontend/src/api/domains/services/homeDeliveryApi.ts` | 818 |
| `updateMyVolunteerProfile` | function | `frontend/src/api/domains/services/homeDeliveryApi.ts` | 827 |
| `getMyVolunteerHours` | function | `frontend/src/api/domains/services/homeDeliveryApi.ts` | 833 |
| `getFullReport` | function | `frontend/src/api/domains/services/homeDeliveryApi.ts` | 964 |
| `RouteSuggestion` | type | `frontend/src/api/domains/services/homeDeliveryApi.ts` | 1069 |
| `getRouteSuggestions` | function | `frontend/src/api/domains/services/homeDeliveryApi.ts` | 1084 |
| `ExportRequest` | type | `frontend/src/api/domains/services/homeDeliveryApi.ts` | 1094 |
| `getExportStatus` | function | `frontend/src/api/domains/services/homeDeliveryApi.ts` | 1116 |
| `downloadExport` | function | `frontend/src/api/domains/services/homeDeliveryApi.ts` | 1120 |
| `PatronSummary` | type | `frontend/src/api/domains/services/law-enforcement-api.ts` | 77 |
| `ChecklistProgress` | type | `frontend/src/api/domains/services/law-enforcement-api.ts` | 84 |
| `LawEnforcementRequestListItem` | type | `frontend/src/api/domains/services/law-enforcement-api.ts` | 129 |
| `LawEnforcementRequestCreate` | type | `frontend/src/api/domains/services/law-enforcement-api.ts` | 149 |
| `LawEnforcementRequestUpdate` | type | `frontend/src/api/domains/services/law-enforcement-api.ts` | 169 |
| `LegalReviewUpdate` | type | `frontend/src/api/domains/services/law-enforcement-api.ts` | 189 |
| `WorkflowStatusUpdate` | type | `frontend/src/api/domains/services/law-enforcement-api.ts` | 196 |
| `ChecklistItemUpdate` | type | `frontend/src/api/domains/services/law-enforcement-api.ts` | 215 |
| `ResponseUpdate` | type | `frontend/src/api/domains/services/law-enforcement-api.ts` | 223 |
| `PatronNotificationRecord` | type | `frontend/src/api/domains/services/law-enforcement-api.ts` | 229 |
| `AddNoteRequest` | type | `frontend/src/api/domains/services/law-enforcement-api.ts` | 246 |
| `ResponseTemplateCreate` | type | `frontend/src/api/domains/services/law-enforcement-api.ts` | 252 |
| `ResponseTemplateUpdate` | type | `frontend/src/api/domains/services/law-enforcement-api.ts` | 261 |
| `PatronDataExportRequest` | type | `frontend/src/api/domains/services/law-enforcement-api.ts` | 291 |
| `TransparencyReportRequest` | type | `frontend/src/api/domains/services/law-enforcement-api.ts` | 316 |
| `TransparencyReportSummary` | type | `frontend/src/api/domains/services/law-enforcement-api.ts` | 321 |
| `TransparencyReportDetail` | type | `frontend/src/api/domains/services/law-enforcement-api.ts` | 337 |
| `LawEnforcementRequestFilters` | type | `frontend/src/api/domains/services/law-enforcement-api.ts` | 367 |
| `createLawEnforcementRequest` | function | `frontend/src/api/domains/services/law-enforcement-api.ts` | 384 |
| `listLawEnforcementRequests` | function | `frontend/src/api/domains/services/law-enforcement-api.ts` | 396 |
| `getLawEnforcementRequest` | function | `frontend/src/api/domains/services/law-enforcement-api.ts` | 417 |
| `updateLawEnforcementRequest` | function | `frontend/src/api/domains/services/law-enforcement-api.ts` | 426 |
| `updateLegalReview` | function | `frontend/src/api/domains/services/law-enforcement-api.ts` | 441 |
| `updateWorkflowStatus` | function | `frontend/src/api/domains/services/law-enforcement-api.ts` | 456 |
| `getChecklist` | function | `frontend/src/api/domains/services/law-enforcement-api.ts` | 469 |
| `recordResponse` | function | `frontend/src/api/domains/services/law-enforcement-api.ts` | 497 |
| `recordPatronNotification` | function | `frontend/src/api/domains/services/law-enforcement-api.ts` | 510 |
| `exportPatronData` | function | `frontend/src/api/domains/services/law-enforcement-api.ts` | 528 |
| `getAuditLog` | function | `frontend/src/api/domains/services/law-enforcement-api.ts` | 546 |
| `addNote` | function | `frontend/src/api/domains/services/law-enforcement-api.ts` | 563 |
| `generateTransparencyReport` | function | `frontend/src/api/domains/services/law-enforcement-api.ts` | 578 |
| `getTransparencyReport` | function | `frontend/src/api/domains/services/law-enforcement-api.ts` | 590 |
| `renderTemplate` | function | `frontend/src/api/domains/services/law-enforcement-api.ts` | 635 |
| `getLawEnforcementStats` | function | `frontend/src/api/domains/services/law-enforcement-api.ts` | 649 |
| `LEGAL_REVIEW_STATUS_LABELS` | const | `frontend/src/api/domains/services/law-enforcement-api.ts` | 669 |
| `WORKFLOW_STATUS_LABELS` | const | `frontend/src/api/domains/services/law-enforcement-api.ts` | 681 |
| `CHECKLIST_ITEM_TYPE_LABELS` | const | `frontend/src/api/domains/services/law-enforcement-api.ts` | 696 |
| `AUDIT_ACTION_TYPE_LABELS` | const | `frontend/src/api/domains/services/law-enforcement-api.ts` | 714 |
| `REQUEST_TYPE_OPTIONS` | const | `frontend/src/api/domains/services/law-enforcement-api.ts` | 733 |
| `LEGAL_REVIEW_STATUS_OPTIONS` | const | `frontend/src/api/domains/services/law-enforcement-api.ts` | 740 |
| `WORKFLOW_STATUS_OPTIONS` | const | `frontend/src/api/domains/services/law-enforcement-api.ts` | 747 |
| `OutreachDepositListResponse` | type | `frontend/src/api/domains/services/outreach-api.ts` | 260 |
| `OutreachVisitComplete` | const | `frontend/src/api/domains/services/outreach-api.ts` | 383 |
| `OutreachVisitCancel` | type | `frontend/src/api/domains/services/outreach-api.ts` | 404 |
| `InstitutionalCheckoutCreate` | type | `frontend/src/api/domains/services/outreach-api.ts` | 509 |
| `BulkCheckoutItemAdd` | type | `frontend/src/api/domains/services/outreach-api.ts` | 639 |
| `NotificationLogStatus` | type | `frontend/src/api/domains/services/staff-outreach-api.ts` | 224 |
| `OutreachNotificationLog` | type | `frontend/src/api/domains/services/staff-outreach-api.ts` | 245 |
| `getNotificationTemplate` | function | `frontend/src/api/domains/services/staff-outreach-api.ts` | 602 |
| `AddressStatus` | type | `frontend/src/api/domains/staff/print-notices-api.ts` | 24 |
| `NoticePreference` | type | `frontend/src/api/domains/staff/print-notices-api.ts` | 25 |
| `PrintNoticeHistory` | type | `frontend/src/api/domains/staff/print-notices-api.ts` | 90 |
| `PatronRequiringPrint` | type | `frontend/src/api/domains/staff/print-notices-api.ts` | 167 |
| `validateAddress` | function | `frontend/src/api/domains/staff/print-notices-api.ts` | 180 |
| `updatePatronNoticePreference` | function | `frontend/src/api/domains/staff/print-notices-api.ts` | 207 |
| `updatePatronAddressStatus` | function | `frontend/src/api/domains/staff/print-notices-api.ts` | 233 |
| `createOverdueNotice` | function | `frontend/src/api/domains/staff/print-notices-api.ts` | 256 |
| `createFineNotice` | function | `frontend/src/api/domains/staff/print-notices-api.ts` | 275 |
| `createHoldReadyNotice` | function | `frontend/src/api/domains/staff/print-notices-api.ts` | 294 |
| `createAccountExpiringNotice` | function | `frontend/src/api/domains/staff/print-notices-api.ts` | 313 |
| `getNotice` | function | `frontend/src/api/domains/staff/print-notices-api.ts` | 363 |
| `addNoticesToBatch` | function | `frontend/src/api/domains/staff/print-notices-api.ts` | 444 |
| `markNoticesBulkReturned` | function | `frontend/src/api/domains/staff/print-notices-api.ts` | 588 |
| `FineWaiveRequest` | type | `frontend/src/api/domains/staff/staff-fines-api.ts` | 46 |
| `PaymentPlanCreateRequest` | type | `frontend/src/api/domains/staff/staff-fines-api.ts` | 80 |
| `makePaymentPlanPayment` | function | `frontend/src/api/domains/staff/staff-fines-api.ts` | 251 |
| `OperatingHours` | type | `frontend/src/api/domains/staff/staff-rooms-api.ts` | 35 |
| `DayHours` | type | `frontend/src/api/domains/staff/staff-rooms-api.ts` | 45 |
| `RoomEquipmentItem` | type | `frontend/src/api/domains/staff/staff-rooms-api.ts` | 51 |
| `ChildReservation` | type | `frontend/src/api/domains/staff/staff-rooms-api.ts` | 121 |
| `ReservationApproval` | type | `frontend/src/api/domains/staff/staff-rooms-api.ts` | 135 |
| `ReservationCancellation` | type | `frontend/src/api/domains/staff/staff-rooms-api.ts` | 141 |
| `StaffOverrideCreate` | type | `frontend/src/api/domains/staff/staff-rooms-api.ts` | 145 |
| `StaffEquipmentUpdate` | type | `frontend/src/api/domains/staff/staff-rooms-api.ts` | 181 |
| `PatronReservationUpdate` | type | `frontend/src/api/domains/staff/staff-rooms-api.ts` | 199 |
| `PatronReservationListResponse` | type | `frontend/src/api/domains/staff/staff-rooms-api.ts` | 222 |
| `RoomNoShowData` | type | `frontend/src/api/domains/staff/staff-rooms-api.ts` | 268 |
| `RepeatNoShowPatron` | type | `frontend/src/api/domains/staff/staff-rooms-api.ts` | 274 |
| `getStaffRoom` | function | `frontend/src/api/domains/staff/staff-rooms-api.ts` | 313 |
| `createOverrideBooking` | function | `frontend/src/api/domains/staff/staff-rooms-api.ts` | 514 |
| `createPatronReservation` | function | `frontend/src/api/domains/staff/staff-rooms-api.ts` | 690 |
| `updatePatronReservation` | function | `frontend/src/api/domains/staff/staff-rooms-api.ts` | 714 |
| `cancelPatronReservation` | function | `frontend/src/api/domains/staff/staff-rooms-api.ts` | 740 |
| `checkInPatronReservation` | function | `frontend/src/api/domains/staff/staff-rooms-api.ts` | 774 |

#### `frontend/src/api/events-api.ts/` (7 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `EventReviewCreate` | type | `frontend/src/api/events-api.ts` | 109 |
| `ReviewModerationAction` | type | `frontend/src/api/events-api.ts` | 149 |
| `submitEventReview` | function | `frontend/src/api/events-api.ts` | 327 |
| `getEventReviews` | function | `frontend/src/api/events-api.ts` | 341 |
| `getEventReviewSummary` | function | `frontend/src/api/events-api.ts` | 349 |
| `adminCancelRegistration` | function | `frontend/src/api/events-api.ts` | 359 |
| `deleteEventReview` | const | `frontend/src/api/events-api.ts` | 418 |

#### `frontend/src/api/focus-time-api.ts/` (3 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `FocusTimeStatus` | type | `frontend/src/api/focus-time-api.ts` | 18 |
| `FocusTimeTracking` | type | `frontend/src/api/focus-time-api.ts` | 83 |
| `cancelFocusTimeBlock` | function | `frontend/src/api/focus-time-api.ts` | 235 |

#### `frontend/src/api/genealogy-api.ts/` (5 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `GenealogyInquiryCreate` | type | `frontend/src/api/genealogy-api.ts` | 31 |
| `CourseEnrollmentWithCourse` | type | `frontend/src/api/genealogy-api.ts` | 77 |
| `CommunityArchiveSubmissionCreate` | type | `frontend/src/api/genealogy-api.ts` | 119 |
| `genealogyCoursesApi` | const | `frontend/src/api/genealogy-api.ts` | 190 |
| `genealogyArchivesApi` | const | `frontend/src/api/genealogy-api.ts` | 233 |

#### `frontend/src/api/genealogy-research-api.ts/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `FamilyTree` | type | `frontend/src/api/genealogy-research-api.ts` | 104 |

#### `frontend/src/api/guide-feedback-api.ts/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `GuideFeedbackSubmit` | type | `frontend/src/api/guide-feedback-api.ts` | 7 |

#### `frontend/src/api/import-api.ts/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `PreviewRow` | type | `frontend/src/api/import-api.ts` | 45 |

#### `frontend/src/api/indie-audiobook-api.ts/` (7 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `AudiobookFormat` | type | `frontend/src/api/indie-audiobook-api.ts` | 11 |
| `AudiobookSubmissionStatus` | type | `frontend/src/api/indie-audiobook-api.ts` | 12 |
| `AudiobookBorrowStatus` | type | `frontend/src/api/indie-audiobook-api.ts` | 13 |
| `IndieAudiobook` | type | `frontend/src/api/indie-audiobook-api.ts` | 93 |
| `streamAudiobook` | function | `frontend/src/api/indie-audiobook-api.ts` | 198 |
| `downloadAudiobook` | function | `frontend/src/api/indie-audiobook-api.ts` | 202 |
| `calculateCompletionPercentage` | const | `frontend/src/api/indie-audiobook-api.ts` | 232 |

#### `frontend/src/api/interlibrary-loan-api.ts/` (10 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `ILLRequestType` | type | `frontend/src/api/interlibrary-loan-api.ts` | 12 |
| `ShippingMethod` | type | `frontend/src/api/interlibrary-loan-api.ts` | 14 |
| `ILLCostCategory` | type | `frontend/src/api/interlibrary-loan-api.ts` | 16 |
| `ReciprocallLendingStats` | type | `frontend/src/api/interlibrary-loan-api.ts` | 146 |
| `getILLRequestTracking` | function | `frontend/src/api/interlibrary-loan-api.ts` | 223 |
| `staffGetILLRequest` | function | `frontend/src/api/interlibrary-loan-api.ts` | 300 |
| `staffAddTrackingUpdate` | function | `frontend/src/api/interlibrary-loan-api.ts` | 380 |
| `staffGetCostRecords` | function | `frontend/src/api/interlibrary-loan-api.ts` | 426 |
| `getCostSummaryReport` | function | `frontend/src/api/interlibrary-loan-api.ts` | 464 |
| `staffUpdatePartnerLibrary` | function | `frontend/src/api/interlibrary-loan-api.ts` | 544 |

#### `frontend/src/api/inventory-api.ts/` (4 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `CopyCreateData` | type | `frontend/src/api/inventory-api.ts` | 60 |
| `CopyUpdateData` | type | `frontend/src/api/inventory-api.ts` | 71 |
| `RepairRequest` | type | `frontend/src/api/inventory-api.ts` | 290 |
| `repairCopy` | function | `frontend/src/api/inventory-api.ts` | 296 |

#### `frontend/src/api/knowledge-base-api.ts/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `getKnowledgeBaseStats` | function | `frontend/src/api/knowledge-base-api.ts` | 209 |

#### `frontend/src/api/learning-api.ts/` (13 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `ExternalResourceUpdateData` | type | `frontend/src/api/learning-api.ts` | 105 |
| `QuizAnswer` | type | `frontend/src/api/learning-api.ts` | 136 |
| `QuizAttemptResponse` | type | `frontend/src/api/learning-api.ts` | 174 |
| `getExternalResources` | function | `frontend/src/api/learning-api.ts` | 251 |
| `getExternalResource` | function | `frontend/src/api/learning-api.ts` | 271 |
| `updateExternalResource` | function | `frontend/src/api/learning-api.ts` | 288 |
| `deleteExternalResource` | const | `frontend/src/api/learning-api.ts` | 301 |
| `trackExternalResourceClick` | function | `frontend/src/api/learning-api.ts` | 310 |
| `markExternalResourceComplete` | const | `frontend/src/api/learning-api.ts` | 319 |
| `getUserExternalResourceEnrollments` | function | `frontend/src/api/learning-api.ts` | 350 |
| `startQuizAttempt` | function | `frontend/src/api/learning-api.ts` | 371 |
| `submitQuizAttempt` | function | `frontend/src/api/learning-api.ts` | 380 |
| `getQuizAttempts` | function | `frontend/src/api/learning-api.ts` | 393 |

#### `frontend/src/api/learning-paths-api.ts/` (15 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `LearningPathCreateData` | type | `frontend/src/api/learning-paths-api.ts` | 70 |
| `LearningPathUpdateData` | type | `frontend/src/api/learning-paths-api.ts` | 83 |
| `PathCourseCreateData` | type | `frontend/src/api/learning-paths-api.ts` | 95 |
| `PathCourseUpdateData` | type | `frontend/src/api/learning-paths-api.ts` | 103 |
| `getLearningPaths` | function | `frontend/src/api/learning-paths-api.ts` | 111 |
| `getLearningPath` | function | `frontend/src/api/learning-paths-api.ts` | 134 |
| `enrollInLearningPath` | function | `frontend/src/api/learning-paths-api.ts` | 146 |
| `getMyLearningPathEnrollments` | function | `frontend/src/api/learning-paths-api.ts` | 161 |
| `updateLearningPathProgress` | function | `frontend/src/api/learning-paths-api.ts` | 173 |
| `createLearningPath` | function | `frontend/src/api/learning-paths-api.ts` | 190 |
| `updateLearningPath` | function | `frontend/src/api/learning-paths-api.ts` | 206 |
| `deleteLearningPath` | const | `frontend/src/api/learning-paths-api.ts` | 222 |
| `addCourseToPath` | function | `frontend/src/api/learning-paths-api.ts` | 238 |
| `updatePathCourse` | function | `frontend/src/api/learning-paths-api.ts` | 254 |
| `removePathCourse` | function | `frontend/src/api/learning-paths-api.ts` | 270 |

#### `frontend/src/api/legal-api.ts/` (46 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `getLegalDisclaimer` | function | `frontend/src/api/legal-api.ts` | 201 |
| `getLegalTopic` | function | `frontend/src/api/legal-api.ts` | 229 |
| `getLegalGuide` | function | `frontend/src/api/legal-api.ts` | 257 |
| `getLegalGuideBySlug` | function | `frontend/src/api/legal-api.ts` | 264 |
| `getLegalForm` | function | `frontend/src/api/legal-api.ts` | 298 |
| `getLegalClinic` | function | `frontend/src/api/legal-api.ts` | 345 |
| `getLegalProvider` | function | `frontend/src/api/legal-api.ts` | 381 |
| `LegalTopicCreateRequest` | type | `frontend/src/api/legal-api.ts` | 387 |
| `LegalTopicUpdateRequest` | type | `frontend/src/api/legal-api.ts` | 402 |
| `LegalFormSearchRequest` | type | `frontend/src/api/legal-api.ts` | 417 |
| `LegalFormCreateRequest` | type | `frontend/src/api/legal-api.ts` | 428 |
| `LegalFormUpdateRequest` | type | `frontend/src/api/legal-api.ts` | 468 |
| `LegalFormPacketItemCreate` | type | `frontend/src/api/legal-api.ts` | 508 |
| `LegalFormPacketCreateRequest` | type | `frontend/src/api/legal-api.ts` | 516 |
| `LegalGuideCreateRequest` | type | `frontend/src/api/legal-api.ts` | 537 |
| `LegalGuideUpdateRequest` | type | `frontend/src/api/legal-api.ts` | 563 |
| `LegalServiceProviderSearchRequest` | type | `frontend/src/api/legal-api.ts` | 589 |
| `LegalClinicRegistrationCreateRequest` | type | `frontend/src/api/legal-api.ts` | 634 |
| `FormFinderWizardStartRequest` | type | `frontend/src/api/legal-api.ts` | 721 |
| `FormFinderAnswerSubmitRequest` | type | `frontend/src/api/legal-api.ts` | 725 |
| `DeadlineCalculationRequest` | type | `frontend/src/api/legal-api.ts` | 748 |
| `FeeWaiverEligibilityCheckRequest` | type | `frontend/src/api/legal-api.ts` | 758 |
| `ExpungementEligibilityCheckRequest` | type | `frontend/src/api/legal-api.ts` | 765 |
| `LegalFormPacketItem` | type | `frontend/src/api/legal-api.ts` | 867 |
| `createLegalTopic` | function | `frontend/src/api/legal-api.ts` | 995 |
| `updateLegalTopic` | function | `frontend/src/api/legal-api.ts` | 1005 |
| `searchLegalForms` | function | `frontend/src/api/legal-api.ts` | 1015 |
| `trackFormDownload` | function | `frontend/src/api/legal-api.ts` | 1033 |
| `updateLegalForm` | function | `frontend/src/api/legal-api.ts` | 1052 |
| `createFormPacket` | function | `frontend/src/api/legal-api.ts` | 1062 |
| `updateLegalGuide` | function | `frontend/src/api/legal-api.ts` | 1091 |
| `searchLegalProviders` | function | `frontend/src/api/legal-api.ts` | 1110 |
| `registerForClinic` | function | `frontend/src/api/legal-api.ts` | 1138 |
| `cancelClinicRegistration` | function | `frontend/src/api/legal-api.ts` | 1151 |
| `createGlossaryTerm` | function | `frontend/src/api/legal-api.ts` | 1221 |
| `getLegalCollection` | function | `frontend/src/api/legal-api.ts` | 1332 |
| `getLegalCollectionBySlug` | function | `frontend/src/api/legal-api.ts` | 1339 |
| `getLegalGlossaryTerm` | function | `frontend/src/api/legal-api.ts` | 1386 |
| `updateGlossaryTerm` | function | `frontend/src/api/legal-api.ts` | 1393 |
| `getLegalCourt` | function | `frontend/src/api/legal-api.ts` | 1438 |
| `updateCourt` | function | `frontend/src/api/legal-api.ts` | 1445 |
| `updateLegalProvider` | function | `frontend/src/api/legal-api.ts` | 1457 |
| `updateLegalClinic` | function | `frontend/src/api/legal-api.ts` | 1472 |
| `getLegalFormPackets` | function | `frontend/src/api/legal-api.ts` | 1527 |
| `getLegalFormPacket` | function | `frontend/src/api/legal-api.ts` | 1547 |
| `LegalReviewCycle` | type | `frontend/src/api/legal-api.ts` | 1553 |

#### `frontend/src/api/library-agents-api.ts/` (7 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `AgentUpdateData` | type | `frontend/src/api/library-agents-api.ts` | 40 |
| `AgentMessageRequest` | type | `frontend/src/api/library-agents-api.ts` | 42 |
| `AgentFeedbackRequest` | type | `frontend/src/api/library-agents-api.ts` | 57 |
| `getAgent` | function | `frontend/src/api/library-agents-api.ts` | 150 |
| `getAgentByName` | function | `frontend/src/api/library-agents-api.ts` | 161 |
| `getAgentAnalytics` | function | `frontend/src/api/library-agents-api.ts` | 394 |
| `getConversation` | function | `frontend/src/api/library-agents-api.ts` | 447 |

#### `frontend/src/api/lifecycle-api.ts/` (2 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `filterEventsByType` | function | `frontend/src/api/lifecycle-api.ts` | 193 |
| `getStageForEventType` | function | `frontend/src/api/lifecycle-api.ts` | 272 |

#### `frontend/src/api/link-health-api.ts/` (5 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `LinkStatus` | type | `frontend/src/api/link-health-api.ts` | 17 |
| `LinkSource` | type | `frontend/src/api/link-health-api.ts` | 18 |
| `AlertStatus` | type | `frontend/src/api/link-health-api.ts` | 20 |
| `CheckUrlRequest` | type | `frontend/src/api/link-health-api.ts` | 115 |
| `UpdateConfigRequest` | type | `frontend/src/api/link-health-api.ts` | 121 |

#### `frontend/src/api/manga-cataloging-api.ts/` (6 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `QuickAddVolumeRequest` | type | `frontend/src/api/manga-cataloging-api.ts` | 72 |
| `CopyIncrementRequest` | type | `frontend/src/api/manga-cataloging-api.ts` | 86 |
| `BatchCreateRequest` | type | `frontend/src/api/manga-cataloging-api.ts` | 92 |
| `getMangaTemplate` | function | `frontend/src/api/manga-cataloging-api.ts` | 132 |
| `updateMangaTemplate` | function | `frontend/src/api/manga-cataloging-api.ts` | 150 |
| `fetchCoverFromISBN` | function | `frontend/src/api/manga-cataloging-api.ts` | 230 |

#### `frontend/src/api/marketing-api.ts/` (20 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `ConsentSource` | type | `frontend/src/api/marketing-api.ts` | 18 |
| `UnsubscribeReason` | type | `frontend/src/api/marketing-api.ts` | 19 |
| `DeliveryMethod` | type | `frontend/src/api/marketing-api.ts` | 20 |
| `NewsletterSignupRequest` | const | `frontend/src/api/marketing-api.ts` | 67 |
| `NewArrivalAlert` | type | `frontend/src/api/marketing-api.ts` | 86 |
| `NewArrivalAlertCreate` | type | `frontend/src/api/marketing-api.ts` | 100 |
| `CampaignStats` | type | `frontend/src/api/marketing-api.ts` | 129 |
| `subscribeToNewsletter` | const | `frontend/src/api/marketing-api.ts` | 190 |
| `confirmNewsletterSubscription` | const | `frontend/src/api/marketing-api.ts` | 209 |
| `getNewsletterStatus` | const | `frontend/src/api/marketing-api.ts` | 228 |
| `unsubscribeFromNewsletter` | const | `frontend/src/api/marketing-api.ts` | 246 |
| `getMyInterests` | function | `frontend/src/api/marketing-api.ts` | 281 |
| `updateMyInterests` | function | `frontend/src/api/marketing-api.ts` | 299 |
| `getMyAlerts` | function | `frontend/src/api/marketing-api.ts` | 349 |
| `createArrivalAlert` | function | `frontend/src/api/marketing-api.ts` | 367 |
| `deleteArrivalAlert` | const | `frontend/src/api/marketing-api.ts` | 388 |
| `processUnsubscribe` | function | `frontend/src/api/marketing-api.ts` | 410 |
| `getPreferencesByToken` | function | `frontend/src/api/marketing-api.ts` | 435 |
| `updatePreferencesByToken` | function | `frontend/src/api/marketing-api.ts` | 457 |
| `getCampaign` | function | `frontend/src/api/marketing-api.ts` | 514 |

#### `frontend/src/api/marketing-hub-api.ts/` (2 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `GenerateContentRequest` | type | `frontend/src/api/marketing-hub-api.ts` | 17 |
| `SaveContentRequest` | type | `frontend/src/api/marketing-hub-api.ts` | 36 |

#### `frontend/src/api/mobile-scanning-api.ts/` (2 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `BatchScanResult` | type | `frontend/src/api/mobile-scanning-api.ts` | 26 |
| `AuditProgress` | type | `frontend/src/api/mobile-scanning-api.ts` | 35 |

#### `frontend/src/api/monitoring-api.ts/` (22 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `AlertResponse` | type | `frontend/src/api/monitoring-api.ts` | 21 |
| `PrivacyAlertResponse` | type | `frontend/src/api/monitoring-api.ts` | 30 |
| `ModerationAlertResponse` | type | `frontend/src/api/monitoring-api.ts` | 49 |
| `SystemHealthMetric` | type | `frontend/src/api/monitoring-api.ts` | 76 |
| `SystemHealthSnapshot` | type | `frontend/src/api/monitoring-api.ts` | 85 |
| `AlertAcknowledgmentRequest` | type | `frontend/src/api/monitoring-api.ts` | 111 |
| `AlertThresholdUpdate` | type | `frontend/src/api/monitoring-api.ts` | 116 |
| `PrivacyAlertsParams` | type | `frontend/src/api/monitoring-api.ts` | 158 |
| `getPrivacyAlerts` | function | `frontend/src/api/monitoring-api.ts` | 175 |
| `acknowledgePrivacyAlert` | function | `frontend/src/api/monitoring-api.ts` | 210 |
| `getModerationQueueStatus` | function | `frontend/src/api/monitoring-api.ts` | 235 |
| `resolveModerationAlert` | function | `frontend/src/api/monitoring-api.ts` | 254 |
| `getSystemHealth` | function | `frontend/src/api/monitoring-api.ts` | 279 |
| `checkPrivacyAlerts` | function | `frontend/src/api/monitoring-api.ts` | 298 |
| `checkModerationAlerts` | function | `frontend/src/api/monitoring-api.ts` | 320 |
| `sendDailyDigest` | function | `frontend/src/api/monitoring-api.ts` | 342 |
| `getAlertThresholds` | function | `frontend/src/api/monitoring-api.ts` | 365 |
| `updateAlertThreshold` | function | `frontend/src/api/monitoring-api.ts` | 386 |
| `getHealthStatusColor` | function | `frontend/src/api/monitoring-api.ts` | 426 |
| `formatAlertType` | function | `frontend/src/api/monitoring-api.ts` | 438 |
| `formatTimeWindow` | function | `frontend/src/api/monitoring-api.ts` | 447 |
| `THRESHOLD_CATEGORIES` | const | `frontend/src/api/monitoring-api.ts` | 460 |

#### `frontend/src/api/notifications-api.ts/` (3 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `UpdateNotificationPreferencesData` | type | `frontend/src/api/notifications-api.ts` | 34 |
| `getNotificationPreferences` | function | `frontend/src/api/notifications-api.ts` | 62 |
| `updateNotificationPreferences` | function | `frontend/src/api/notifications-api.ts` | 73 |

#### `frontend/src/api/onboarding-api.ts/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `OnboardingUpdate` | type | `frontend/src/api/onboarding-api.ts` | 21 |

#### `frontend/src/api/organization-features-api.ts/` (3 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `OrganizationFeaturesUpdate` | type | `frontend/src/api/organization-features-api.ts` | 40 |
| `checkFeatureEnabled` | function | `frontend/src/api/organization-features-api.ts` | 93 |
| `updateOrganizationFeatures` | function | `frontend/src/api/organization-features-api.ts` | 110 |

#### `frontend/src/api/panic-alert-api.ts/` (4 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `PanicAlertStatus` | type | `frontend/src/api/panic-alert-api.ts` | 12 |
| `PanicAlertCreate` | type | `frontend/src/api/panic-alert-api.ts` | 14 |
| `getPanicAlert` | function | `frontend/src/api/panic-alert-api.ts` | 96 |
| `getUserRecentPanicAlerts` | function | `frontend/src/api/panic-alert-api.ts` | 139 |

#### `frontend/src/api/pg-search-api.ts/` (3 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `PgSearchParams` | type | `frontend/src/api/pg-search-api.ts` | 14 |
| `pgSearch` | function | `frontend/src/api/pg-search-api.ts` | 101 |
| `getSearchHealth` | function | `frontend/src/api/pg-search-api.ts` | 138 |

#### `frontend/src/api/privacy-api.ts/` (8 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `DeletionBlocker` | const | `frontend/src/api/privacy-api.ts` | 18 |
| `deleteAccountImmediately` | const | `frontend/src/api/privacy-api.ts` | 179 |
| `ChildRegistrationRequest` | type | `frontend/src/api/privacy-api.ts` | 254 |
| `ChildConsentRequest` | type | `frontend/src/api/privacy-api.ts` | 267 |
| `ResendConsentRequest` | type | `frontend/src/api/privacy-api.ts` | 278 |
| `registerChild` | function | `frontend/src/api/privacy-api.ts` | 292 |
| `giveChildConsent` | function | `frontend/src/api/privacy-api.ts` | 305 |
| `resendChildConsent` | function | `frontend/src/api/privacy-api.ts` | 318 |

#### `frontend/src/api/program-planning-api.ts/` (23 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `TemplateBudgetItem` | type | `frontend/src/api/program-planning-api.ts` | 5 |
| `TemplateSupplyItem` | type | `frontend/src/api/program-planning-api.ts` | 13 |
| `TemplateMarketingMilestone` | type | `frontend/src/api/program-planning-api.ts` | 23 |
| `SuccessMetric` | type | `frontend/src/api/program-planning-api.ts` | 205 |
| `getPlanByProgram` | function | `frontend/src/api/program-planning-api.ts` | 276 |
| `copyProgram` | function | `frontend/src/api/program-planning-api.ts` | 287 |
| `addBudgetItem` | function | `frontend/src/api/program-planning-api.ts` | 303 |
| `updateBudgetItem` | function | `frontend/src/api/program-planning-api.ts` | 315 |
| `deleteBudgetItem` | const | `frontend/src/api/program-planning-api.ts` | 319 |
| `getSupplyChecklist` | function | `frontend/src/api/program-planning-api.ts` | 323 |
| `addSupplyItem` | function | `frontend/src/api/program-planning-api.ts` | 327 |
| `updateSupplyItem` | function | `frontend/src/api/program-planning-api.ts` | 340 |
| `deleteSupplyItem` | const | `frontend/src/api/program-planning-api.ts` | 344 |
| `createRoomBooking` | function | `frontend/src/api/program-planning-api.ts` | 348 |
| `createEquipmentBooking` | function | `frontend/src/api/program-planning-api.ts` | 356 |
| `updateEquipmentBooking` | function | `frontend/src/api/program-planning-api.ts` | 366 |
| `addMarketingMilestone` | function | `frontend/src/api/program-planning-api.ts` | 370 |
| `updateMarketingMilestone` | function | `frontend/src/api/program-planning-api.ts` | 381 |
| `assignVolunteer` | function | `frontend/src/api/program-planning-api.ts` | 390 |
| `updateVolunteerAssignment` | function | `frontend/src/api/program-planning-api.ts` | 400 |
| `deleteVolunteerAssignment` | const | `frontend/src/api/program-planning-api.ts` | 404 |
| `updateEvaluation` | function | `frontend/src/api/program-planning-api.ts` | 412 |
| `getEvaluationByPlan` | function | `frontend/src/api/program-planning-api.ts` | 416 |

#### `frontend/src/api/pto-api.ts/` (2 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `updatePTORequest` | function | `frontend/src/api/pto-api.ts` | 84 |
| `getUpcomingPTO` | function | `frontend/src/api/pto-api.ts` | 103 |

#### `frontend/src/api/public-positivity-api.ts/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `PatronSubmission` | type | `frontend/src/api/public-positivity-api.ts` | 6 |

#### `frontend/src/api/public-records-api.ts/` (42 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `JURISDICTION_LABELS` | const | `frontend/src/api/public-records-api.ts` | 39 |
| `REQUEST_STATUS_LABELS` | const | `frontend/src/api/public-records-api.ts` | 45 |
| `EXEMPTION_TYPE_LABELS` | const | `frontend/src/api/public-records-api.ts` | 57 |
| `PublicRecordsRequestCreate` | type | `frontend/src/api/public-records-api.ts` | 71 |
| `PublicRecordsRequestUpdate` | type | `frontend/src/api/public-records-api.ts` | 88 |
| `AssignmentUpdateRequest` | type | `frontend/src/api/public-records-api.ts` | 106 |
| `ExtensionRequestData` | type | `frontend/src/api/public-records-api.ts` | 110 |
| `FeeEstimateRequest` | type | `frontend/src/api/public-records-api.ts` | 115 |
| `FeeWaiverRequest` | type | `frontend/src/api/public-records-api.ts` | 124 |
| `FeePaymentRequest` | type | `frontend/src/api/public-records-api.ts` | 128 |
| `RedactionCreateRequest` | type | `frontend/src/api/public-records-api.ts` | 132 |
| `ResponseRecordRequest` | type | `frontend/src/api/public-records-api.ts` | 141 |
| `DenialRecordRequest` | type | `frontend/src/api/public-records-api.ts` | 150 |
| `AppealRecordRequest` | type | `frontend/src/api/public-records-api.ts` | 155 |
| `AppealDecisionRequest` | type | `frontend/src/api/public-records-api.ts` | 159 |
| `NoteAddRequest` | type | `frontend/src/api/public-records-api.ts` | 164 |
| `PublicRecordsRequestSummary` | type | `frontend/src/api/public-records-api.ts` | 170 |
| `OverdueRequestSummary` | type | `frontend/src/api/public-records-api.ts` | 246 |
| `DisclosureLogEntry` | type | `frontend/src/api/public-records-api.ts` | 277 |
| `RedactionSummary` | type | `frontend/src/api/public-records-api.ts` | 293 |
| `RedactionDetail` | type | `frontend/src/api/public-records-api.ts` | 301 |
| `createPublicRecordsRequest` | function | `frontend/src/api/public-records-api.ts` | 394 |
| `listPublicRecordsRequests` | function | `frontend/src/api/public-records-api.ts` | 415 |
| `getOverduePublicRecordsRequests` | function | `frontend/src/api/public-records-api.ts` | 452 |
| `getPublicRecordsStatistics` | function | `frontend/src/api/public-records-api.ts` | 466 |
| `getPublicRecordsDisclosureLog` | function | `frontend/src/api/public-records-api.ts` | 480 |
| `getPublicRecordsRequest` | function | `frontend/src/api/public-records-api.ts` | 499 |
| `acknowledgePublicRecordsRequest` | function | `frontend/src/api/public-records-api.ts` | 513 |
| `updatePublicRecordsRequestStatus` | function | `frontend/src/api/public-records-api.ts` | 535 |
| `assignPublicRecordsRequest` | function | `frontend/src/api/public-records-api.ts` | 557 |
| `grantPublicRecordsExtension` | function | `frontend/src/api/public-records-api.ts` | 579 |
| `estimatePublicRecordsFees` | function | `frontend/src/api/public-records-api.ts` | 601 |
| `waivePublicRecordsFees` | function | `frontend/src/api/public-records-api.ts` | 623 |
| `recordPublicRecordsFeePayment` | function | `frontend/src/api/public-records-api.ts` | 645 |
| `addPublicRecordsRedaction` | function | `frontend/src/api/public-records-api.ts` | 667 |
| `getPublicRecordsRedactions` | function | `frontend/src/api/public-records-api.ts` | 689 |
| `recordPublicRecordsResponse` | function | `frontend/src/api/public-records-api.ts` | 703 |
| `denyPublicRecordsRequest` | function | `frontend/src/api/public-records-api.ts` | 725 |
| `recordPublicRecordsAppeal` | function | `frontend/src/api/public-records-api.ts` | 747 |
| `recordPublicRecordsAppealDecision` | function | `frontend/src/api/public-records-api.ts` | 769 |
| `getPublicRecordsAuditLog` | function | `frontend/src/api/public-records-api.ts` | 791 |
| `addPublicRecordsNote` | function | `frontend/src/api/public-records-api.ts` | 819 |

#### `frontend/src/api/purchase-requests-api.ts/` (2 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `getMyRequest` | function | `frontend/src/api/purchase-requests-api.ts` | 144 |
| `getStaffRequest` | function | `frontend/src/api/purchase-requests-api.ts` | 184 |

#### `frontend/src/api/releases-api.ts/` (7 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `AuthorSearchResultItem` | type | `frontend/src/api/releases-api.ts` | 38 |
| `FollowedAuthorItem` | type | `frontend/src/api/releases-api.ts` | 51 |
| `CreatePOFromReleasesRequest` | type | `frontend/src/api/releases-api.ts` | 103 |
| `FollowCreate` | type | `frontend/src/api/releases-api.ts` | 139 |
| `searchAuthors` | function | `frontend/src/api/releases-api.ts` | 146 |
| `createAndFollowAuthor` | function | `frontend/src/api/releases-api.ts` | 210 |
| `getMyReleases` | function | `frontend/src/api/releases-api.ts` | 239 |

#### `frontend/src/api/reports-api.ts/` (14 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `HourlyStats` | type | `frontend/src/api/reports-api.ts` | 5 |
| `ItemTrend` | type | `frontend/src/api/reports-api.ts` | 12 |
| `PopularItemsParams` | type | `frontend/src/api/reports-api.ts` | 153 |
| `OverdueItemsParams` | type | `frontend/src/api/reports-api.ts` | 158 |
| `CirculationTrendsParams` | type | `frontend/src/api/reports-api.ts` | 163 |
| `DailyDetailsParams` | type | `frontend/src/api/reports-api.ts` | 169 |
| `getDailyStats` | function | `frontend/src/api/reports-api.ts` | 193 |
| `getHoldsStats` | function | `frontend/src/api/reports-api.ts` | 209 |
| `getFineStats` | function | `frontend/src/api/reports-api.ts` | 225 |
| `getPopularItemsFromReports` | function | `frontend/src/api/reports-api.ts` | 242 |
| `getCirculationTrendsFromReports` | function | `frontend/src/api/reports-api.ts` | 280 |
| `getDailyDetails` | function | `frontend/src/api/reports-api.ts` | 299 |
| `getCirculationTrendsWithComparison` | function | `frontend/src/api/reports-api.ts` | 317 |
| `clearFinancialCache` | function | `frontend/src/api/reports-api.ts` | 397 |

#### `frontend/src/api/site-search-api.ts/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `SiteSearchResultItem` | type | `frontend/src/api/site-search-api.ts` | 3 |

#### `frontend/src/api/sms-api.ts/` (35 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `SMSDeliveryStatus` | type | `frontend/src/api/sms-api.ts` | 29 |
| `PhoneVerificationRequest` | type | `frontend/src/api/sms-api.ts` | 41 |
| `VerifyCodeRequest` | type | `frontend/src/api/sms-api.ts` | 45 |
| `SMSPreferencesUpdate` | type | `frontend/src/api/sms-api.ts` | 50 |
| `DNDHoursRequest` | type | `frontend/src/api/sms-api.ts` | 64 |
| `SendAdHocSMSRequest` | type | `frontend/src/api/sms-api.ts` | 74 |
| `BulkSMSRequest` | type | `frontend/src/api/sms-api.ts` | 79 |
| `SMSTemplateUpdate` | type | `frontend/src/api/sms-api.ts` | 84 |
| `SMSQueueItem` | type | `frontend/src/api/sms-api.ts` | 156 |
| `SMSStatsByType` | type | `frontend/src/api/sms-api.ts` | 177 |
| `PatronSMSHistoryItem` | type | `frontend/src/api/sms-api.ts` | 206 |
| `GlobalDNDConfig` | type | `frontend/src/api/sms-api.ts` | 255 |
| `initiatePhoneVerification` | function | `frontend/src/api/sms-api.ts` | 274 |
| `confirmPhoneVerification` | function | `frontend/src/api/sms-api.ts` | 296 |
| `resendVerificationCode` | function | `frontend/src/api/sms-api.ts` | 317 |
| `getSMSPreferences` | function | `frontend/src/api/sms-api.ts` | 340 |
| `updateSMSPreferences` | function | `frontend/src/api/sms-api.ts` | 355 |
| `removeVerifiedPhone` | function | `frontend/src/api/sms-api.ts` | 376 |
| `updateDNDHours` | function | `frontend/src/api/sms-api.ts` | 395 |
| `disableDNDHours` | function | `frontend/src/api/sms-api.ts` | 416 |
| `staffSendSMS` | function | `frontend/src/api/sms-api.ts` | 436 |
| `staffBulkSMS` | function | `frontend/src/api/sms-api.ts` | 458 |
| `getSMSQueue` | function | `frontend/src/api/sms-api.ts` | 479 |
| `getSMSStats` | function | `frontend/src/api/sms-api.ts` | 507 |
| `getPatronSMSHistory` | function | `frontend/src/api/sms-api.ts` | 531 |
| `getSMSTemplates` | function | `frontend/src/api/sms-api.ts` | 561 |
| `updateSMSTemplate` | function | `frontend/src/api/sms-api.ts` | 575 |
| `getGlobalDND` | function | `frontend/src/api/sms-api.ts` | 602 |
| `setGlobalDND` | function | `frontend/src/api/sms-api.ts` | 616 |
| `getSMSNotificationTypeLabel` | function | `frontend/src/api/sms-api.ts` | 639 |
| `getSMSDeliveryStatusLabel` | function | `frontend/src/api/sms-api.ts` | 669 |
| `getSMSDeliveryStatusColor` | function | `frontend/src/api/sms-api.ts` | 695 |
| `getSMSNotificationTypes` | function | `frontend/src/api/sms-api.ts` | 719 |
| `getDNDWeekdayLabels` | function | `frontend/src/api/sms-api.ts` | 740 |
| `formatSMSCost` | function | `frontend/src/api/sms-api.ts` | 755 |

#### `frontend/src/api/sparql-api.ts/` (18 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `SparqlResultFormat` | type | `frontend/src/api/sparql-api.ts` | 24 |
| `SparqlQueryRequest` | type | `frontend/src/api/sparql-api.ts` | 61 |
| `SparqlExample` | type | `frontend/src/api/sparql-api.ts` | 97 |
| `executeQueryGet` | function | `frontend/src/api/sparql-api.ts` | 138 |
| `executeQueryPost` | function | `frontend/src/api/sparql-api.ts` | 182 |
| `executeQueryDirect` | function | `frontend/src/api/sparql-api.ts` | 223 |
| `executeQueryCsv` | function | `frontend/src/api/sparql-api.ts` | 258 |
| `executeQueryXml` | function | `frontend/src/api/sparql-api.ts` | 285 |
| `getServiceDescriptionTurtle` | function | `frontend/src/api/sparql-api.ts` | 317 |
| `getServiceDescriptionJsonLd` | function | `frontend/src/api/sparql-api.ts` | 342 |
| `getPrefixes` | function | `frontend/src/api/sparql-api.ts` | 372 |
| `getExamples` | function | `frontend/src/api/sparql-api.ts` | 393 |
| `extractValues` | function | `frontend/src/api/sparql-api.ts` | 415 |
| `buildQueryWithPrefixes` | function | `frontend/src/api/sparql-api.ts` | 442 |
| `isLiteral` | function | `frontend/src/api/sparql-api.ts` | 462 |
| `isBlankNode` | function | `frontend/src/api/sparql-api.ts` | 469 |
| `getLanguageTag` | function | `frontend/src/api/sparql-api.ts` | 476 |
| `getDatatype` | type | `frontend/src/api/sparql-api.ts` | 483 |

#### `frontend/src/api/staff-api/` (84 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `getLostByCategory` | function | `frontend/src/api/staff-api/analytics.ts` | 242 |
| `getLostByLocation` | function | `frontend/src/api/staff-api/analytics.ts` | 263 |
| `getApprovalStatuses` | function | `frontend/src/api/staff-api/approval-config.ts` | 29 |
| `QuickCheckoutRequest` | type | `frontend/src/api/staff-api/circulation.ts` | 7 |
| `PlaceHoldForPatronRequest` | type | `frontend/src/api/staff-api/circulation.ts` | 34 |
| `quickCheckoutForPatron` | function | `frontend/src/api/staff-api/circulation.ts` | 88 |
| `returnAllItems` | function | `frontend/src/api/staff-api/circulation.ts` | 121 |
| `placeHoldForPatron` | function | `frontend/src/api/staff-api/circulation.ts` | 135 |
| `PaymentPlanCreate` | type | `frontend/src/api/staff-api/fines.ts` | 91 |
| `PaymentPlanUpdate` | type | `frontend/src/api/staff-api/fines.ts` | 99 |
| `FineAnalyticsByType` | type | `frontend/src/api/staff-api/fines.ts` | 130 |
| `FineAccumulationPoint` | type | `frontend/src/api/staff-api/fines.ts` | 137 |
| `PatronFinePatterns` | type | `frontend/src/api/staff-api/fines.ts` | 143 |
| `updatePaymentPlan` | function | `frontend/src/api/staff-api/fines.ts` | 323 |
| `recordPaymentPlanPayment` | function | `frontend/src/api/staff-api/fines.ts` | 342 |
| `getPatronPayments` | function | `frontend/src/api/staff-api/fines.ts` | 384 |
| `ReplacementCostBreakdown` | type | `frontend/src/api/staff-api/lost-damaged.ts` | 11 |
| `DamageAssessment` | type | `frontend/src/api/staff-api/lost-damaged.ts` | 18 |
| `markItemLost` | function | `frontend/src/api/staff-api/lost-damaged.ts` | 263 |
| `reportDamage` | function | `frontend/src/api/staff-api/lost-damaged.ts` | 384 |
| `completeAssessment` | const | `frontend/src/api/staff-api/lost-damaged.ts` | 412 |
| `withdrawDamagedItem` | function | `frontend/src/api/staff-api/lost-damaged.ts` | 488 |
| `UnifiedIssueStatus` | type | `frontend/src/api/staff-api/lost-damaged.ts` | 789 |
| `getNotificationTemplates` | function | `frontend/src/api/staff-api/notifications.ts` | 29 |
| `getChecklistCategories` | function | `frontend/src/api/staff-api/notifications.ts` | 43 |
| `getLostItemClassifications` | function | `frontend/src/api/staff-api/notifications.ts` | 57 |
| `getFollowUpPeriods` | function | `frontend/src/api/staff-api/onboarding-config.ts` | 29 |
| `getCheckInPeriods` | function | `frontend/src/api/staff-api/onboarding.ts` | 21 |
| `getFeedbackTypes` | function | `frontend/src/api/staff-api/onboarding.ts` | 35 |
| `NotificationLog` | type | `frontend/src/api/staff-api/outreach.ts` | 51 |
| `getBulkCheckoutExtendStatus` | function | `frontend/src/api/staff-api/outreach.ts` | 157 |
| `getDepositBulkForfeitStatus` | function | `frontend/src/api/staff-api/outreach.ts` | 179 |
| `exportPartnersCsv` | function | `frontend/src/api/staff-api/outreach.ts` | 240 |
| `exportVisitsCsv` | function | `frontend/src/api/staff-api/outreach.ts` | 257 |
| `exportBulkCheckoutsCsv` | function | `frontend/src/api/staff-api/outreach.ts` | 276 |
| `exportDepositsCsv` | function | `frontend/src/api/staff-api/outreach.ts` | 293 |
| `exportInstitutionalCardsCsv` | function | `frontend/src/api/staff-api/outreach.ts` | 312 |
| `OverdueFilter` | type | `frontend/src/api/staff-api/patrons.ts` | 47 |
| `PatronAdvancedFilters` | type | `frontend/src/api/staff-api/patrons.ts` | 49 |
| `FilterPreset` | type | `frontend/src/api/staff-api/patrons.ts` | 60 |
| `AtRiskCounts` | type | `frontend/src/api/staff-api/patrons.ts` | 75 |
| `BlockPatronRequest` | type | `frontend/src/api/staff-api/patrons.ts` | 125 |
| `UpdatePatronStatusRequest` | type | `frontend/src/api/staff-api/patrons.ts` | 134 |
| `BulkBlockRequest` | type | `frontend/src/api/staff-api/patrons.ts` | 151 |
| `BulkWaiveFinesRequest` | type | `frontend/src/api/staff-api/patrons.ts` | 164 |
| `BulkNotificationRequest` | type | `frontend/src/api/staff-api/patrons.ts` | 178 |
| `PatronExportData` | type | `frontend/src/api/staff-api/patrons.ts` | 192 |
| `PasswordResetRequest` | type | `frontend/src/api/staff-api/patrons.ts` | 216 |
| `CardPrintedRequest` | type | `frontend/src/api/staff-api/patrons.ts` | 314 |
| `CardPrintHistory` | type | `frontend/src/api/staff-api/patrons.ts` | 320 |
| `MergeAuditLog` | type | `frontend/src/api/staff-api/patrons.ts` | 361 |
| `EstateOutstandingItem` | type | `frontend/src/api/staff-api/patrons.ts` | 460 |
| `EstateFine` | type | `frontend/src/api/staff-api/patrons.ts` | 471 |
| `EstateContactUpdate` | type | `frontend/src/api/staff-api/patrons.ts` | 494 |
| `PatronPhotoUpload` | type | `frontend/src/api/staff-api/patrons.ts` | 553 |
| `PatronProfileUpdate` | type | `frontend/src/api/staff-api/patrons.ts` | 577 |
| `blockPatron` | function | `frontend/src/api/staff-api/patrons.ts` | 725 |
| `updatePatronStatus` | function | `frontend/src/api/staff-api/patrons.ts` | 744 |
| `resetPatronPassword` | function | `frontend/src/api/staff-api/patrons.ts` | 884 |
| `uploadPatronPhoto` | function | `frontend/src/api/staff-api/patrons.ts` | 1133 |
| `deletePatronPhoto` | const | `frontend/src/api/staff-api/patrons.ts` | 1153 |
| `updatePatronProfile` | function | `frontend/src/api/staff-api/patrons.ts` | 1170 |
| `ExportUsersOptions` | type | `frontend/src/api/staff-api/staff-management.ts` | 79 |
| `RolePermission` | type | `frontend/src/api/staff-api/staff-management.ts` | 123 |
| `getUser` | function | `frontend/src/api/staff-api/staff-management.ts` | 262 |
| `bulkLockUsers` | function | `frontend/src/api/staff-api/staff-management.ts` | 362 |
| `bulkUnlockUsers` | function | `frontend/src/api/staff-api/staff-management.ts` | 377 |
| `bulkActivateUsers` | function | `frontend/src/api/staff-api/staff-management.ts` | 392 |
| `bulkDeactivateUsers` | function | `frontend/src/api/staff-api/staff-management.ts` | 407 |
| `bulkDeleteUsers` | const | `frontend/src/api/staff-api/staff-management.ts` | 422 |
| `getRole` | function | `frontend/src/api/staff-api/staff-management.ts` | 589 |
| `listSchedules` | function | `frontend/src/api/staff-api/staff-management.ts` | 714 |
| `createSchedule` | function | `frontend/src/api/staff-api/staff-management.ts` | 729 |
| `updateSchedule` | function | `frontend/src/api/staff-api/staff-management.ts` | 744 |
| `listPerformanceMetrics` | function | `frontend/src/api/staff-api/staff-management.ts` | 775 |
| `createPerformanceMetric` | function | `frontend/src/api/staff-api/staff-management.ts` | 789 |
| `listEvaluations` | function | `frontend/src/api/staff-api/staff-management.ts` | 804 |
| `listTrainings` | function | `frontend/src/api/staff-api/staff-management.ts` | 834 |
| `createTraining` | function | `frontend/src/api/staff-api/staff-management.ts` | 848 |
| `updateTraining` | function | `frontend/src/api/staff-api/staff-management.ts` | 863 |
| `deleteTraining` | const | `frontend/src/api/staff-api/staff-management.ts` | 878 |
| `getRatingScales` | function | `frontend/src/api/staff-api/training-config.ts` | 37 |
| `getLessonTypes` | function | `frontend/src/api/staff-api/training-config.ts` | 62 |
| `getTrainingModules` | function | `frontend/src/api/staff-api/training.ts` | 17 |

#### `frontend/src/api/staff-positivity-api.ts/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `getPositivityEntry` | function | `frontend/src/api/staff-positivity-api.ts` | 136 |

#### `frontend/src/api/staff-search-api.ts/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `StaffSearchMetadata` | type | `frontend/src/api/staff-search-api.ts` | 12 |

#### `frontend/src/api/streaming-api.ts/` (16 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `StreamingCheckoutStatus` | type | `frontend/src/api/streaming-api.ts` | 17 |
| `PatronStreamingOverview` | type | `frontend/src/api/streaming-api.ts` | 111 |
| `createServiceConfig` | function | `frontend/src/api/streaming-api.ts` | 226 |
| `updateServiceConfig` | function | `frontend/src/api/streaming-api.ts` | 253 |
| `createBudget` | function | `frontend/src/api/streaming-api.ts` | 307 |
| `getDefaultLimits` | function | `frontend/src/api/streaming-api.ts` | 333 |
| `setDefaultLimit` | function | `frontend/src/api/streaming-api.ts` | 351 |
| `getPatronLimits` | function | `frontend/src/api/streaming-api.ts` | 373 |
| `updatePatronLimit` | function | `frontend/src/api/streaming-api.ts` | 387 |
| `searchStreamingAdvanced` | function | `frontend/src/api/streaming-api.ts` | 439 |
| `getMyStreamingCheckouts` | function | `frontend/src/api/streaming-api.ts` | 501 |
| `getUserStreamingCheckouts` | function | `frontend/src/api/streaming-api.ts` | 517 |
| `getBulkStreamingAvailability` | function | `frontend/src/api/streaming-api.ts` | 567 |
| `linkStreamingToCatalog` | function | `frontend/src/api/streaming-api.ts` | 585 |
| `getDeepLink` | function | `frontend/src/api/streaming-api.ts` | 608 |
| `getServiceIcon` | function | `frontend/src/api/streaming-api.ts` | 691 |

#### `frontend/src/api/support-api.ts/` (6 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `SupportTicketCreateData` | type | `frontend/src/api/support-api.ts` | 13 |
| `getSupportTicket` | function | `frontend/src/api/support-api.ts` | 77 |
| `listUserSupportTickets` | function | `frontend/src/api/support-api.ts` | 90 |
| `updateSupportTicketStatus` | function | `frontend/src/api/support-api.ts` | 107 |
| `addSupportTicketNote` | function | `frontend/src/api/support-api.ts` | 126 |
| `closeSupportTicket` | function | `frontend/src/api/support-api.ts` | 141 |

#### `frontend/src/api/system-status-api.ts/` (6 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `StatusIndicator` | type | `frontend/src/api/system-status-api.ts` | 15 |
| `ActiveIssue` | type | `frontend/src/api/system-status-api.ts` | 17 |
| `StaffNotification` | type | `frontend/src/api/system-status-api.ts` | 69 |
| `HealthMetric` | type | `frontend/src/api/system-status-api.ts` | 80 |
| `PaperBackupProcedure` | type | `frontend/src/api/system-status-api.ts` | 99 |
| `getStatusPage` | function | `frontend/src/api/system-status-api.ts` | 142 |

#### `frontend/src/api/training-api.ts/` (9 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `SkillCreateData` | type | `frontend/src/api/training-api.ts` | 84 |
| `SkillUpdateData` | type | `frontend/src/api/training-api.ts` | 93 |
| `CohortUpdateData` | type | `frontend/src/api/training-api.ts` | 111 |
| `getSkillGapAnalysis` | function | `frontend/src/api/training-api.ts` | 206 |
| `getSkillAssessmentQuestions` | function | `frontend/src/api/training-api.ts` | 218 |
| `createAssessmentQuestion` | function | `frontend/src/api/training-api.ts` | 230 |
| `deleteAssessmentQuestion` | const | `frontend/src/api/training-api.ts` | 246 |
| `reorderAssessmentQuestions` | function | `frontend/src/api/training-api.ts` | 262 |
| `getUsersBySkillLevel` | function | `frontend/src/api/training-api.ts` | 279 |

#### `frontend/src/api/unified-compliance-api.ts/` (19 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `RetentionRule` | type | `frontend/src/api/unified-compliance-api.ts` | 143 |
| `getRequirements` | function | `frontend/src/api/unified-compliance-api.ts` | 233 |
| `createRequirement` | function | `frontend/src/api/unified-compliance-api.ts` | 245 |
| `updateRequirement` | function | `frontend/src/api/unified-compliance-api.ts` | 252 |
| `verifyRequirement` | function | `frontend/src/api/unified-compliance-api.ts` | 259 |
| `getAuditTrail` | function | `frontend/src/api/unified-compliance-api.ts` | 268 |
| `verifyAuditIntegrity` | function | `frontend/src/api/unified-compliance-api.ts` | 284 |
| `getViolations` | function | `frontend/src/api/unified-compliance-api.ts` | 301 |
| `updateViolation` | function | `frontend/src/api/unified-compliance-api.ts` | 312 |
| `getRetentionRules` | function | `frontend/src/api/unified-compliance-api.ts` | 320 |
| `createRetentionRule` | function | `frontend/src/api/unified-compliance-api.ts` | 328 |
| `enforceRetentionPolicies` | function | `frontend/src/api/unified-compliance-api.ts` | 335 |
| `getStaffAccessLogs` | function | `frontend/src/api/unified-compliance-api.ts` | 342 |
| `getStaffAccessSummary` | function | `frontend/src/api/unified-compliance-api.ts` | 357 |
| `getIncidents` | function | `frontend/src/api/unified-compliance-api.ts` | 367 |
| `updateIncidentStatus` | function | `frontend/src/api/unified-compliance-api.ts` | 385 |
| `getReports` | function | `frontend/src/api/unified-compliance-api.ts` | 393 |
| `generateReport` | function | `frontend/src/api/unified-compliance-api.ts` | 403 |
| `getReportDetail` | function | `frontend/src/api/unified-compliance-api.ts` | 415 |

#### `frontend/src/api/usage-statistics-api.ts/` (32 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `ComputerUsageSummary` | type | `frontend/src/api/usage-statistics-api.ts` | 64 |
| `ReferenceStatisticsSummary` | type | `frontend/src/api/usage-statistics-api.ts` | 75 |
| `VisitStatisticsSummary` | type | `frontend/src/api/usage-statistics-api.ts` | 82 |
| `fetchCirculationSummary` | function | `frontend/src/api/usage-statistics-api.ts` | 185 |
| `fetchCollectionSummary` | function | `frontend/src/api/usage-statistics-api.ts` | 208 |
| `fetchPatronSummary` | function | `frontend/src/api/usage-statistics-api.ts` | 226 |
| `fetchProgramSummary` | function | `frontend/src/api/usage-statistics-api.ts` | 249 |
| `fetchYearOverYearTrends` | function | `frontend/src/api/usage-statistics-api.ts` | 293 |
| `fetchIMLSSurveyData` | function | `frontend/src/api/usage-statistics-api.ts` | 360 |
| `CirculationStatisticsCreate` | type | `frontend/src/api/usage-statistics-api.ts` | 423 |
| `CollectionStatisticsCreate` | type | `frontend/src/api/usage-statistics-api.ts` | 450 |
| `PatronStatisticsCreate` | type | `frontend/src/api/usage-statistics-api.ts` | 480 |
| `ProgramStatisticsCreate` | type | `frontend/src/api/usage-statistics-api.ts` | 507 |
| `ComputerUsageCreate` | type | `frontend/src/api/usage-statistics-api.ts` | 540 |
| `QuestionType` | type | `frontend/src/api/usage-statistics-api.ts` | 567 |
| `ContactMethod` | type | `frontend/src/api/usage-statistics-api.ts` | 568 |
| `ReferenceQuestionCreate` | type | `frontend/src/api/usage-statistics-api.ts` | 570 |
| `CountSource` | type | `frontend/src/api/usage-statistics-api.ts` | 590 |
| `VisitCountCreate` | type | `frontend/src/api/usage-statistics-api.ts` | 592 |
| `PeerLibraryCreate` | type | `frontend/src/api/usage-statistics-api.ts` | 610 |
| `PeerComparisonDataCreate` | type | `frontend/src/api/usage-statistics-api.ts` | 631 |
| `StatisticsSettingsCreate` | type | `frontend/src/api/usage-statistics-api.ts` | 666 |
| `recordCirculationStats` | function | `frontend/src/api/usage-statistics-api.ts` | 701 |
| `recordCollectionStats` | function | `frontend/src/api/usage-statistics-api.ts` | 724 |
| `recordPatronStats` | function | `frontend/src/api/usage-statistics-api.ts` | 747 |
| `recordProgramStats` | function | `frontend/src/api/usage-statistics-api.ts` | 770 |
| `recordComputerUsage` | function | `frontend/src/api/usage-statistics-api.ts` | 793 |
| `recordReferenceQuestion` | function | `frontend/src/api/usage-statistics-api.ts` | 816 |
| `recordVisitCount` | function | `frontend/src/api/usage-statistics-api.ts` | 839 |
| `addPeerLibrary` | function | `frontend/src/api/usage-statistics-api.ts` | 862 |
| `addPeerData` | function | `frontend/src/api/usage-statistics-api.ts` | 886 |
| `saveStatisticsSettings` | function | `frontend/src/api/usage-statistics-api.ts` | 910 |

#### `frontend/src/api/utils/` (12 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `ShareableResource` | type | `frontend/src/api/utils/share-service.ts` | 10 |
| `appendUtmParams` | function | `frontend/src/api/utils/share-service.ts` | 77 |
| `generateFacebookShareUrl` | function | `frontend/src/api/utils/share-service.ts` | 111 |
| `generateTwitterShareUrl` | function | `frontend/src/api/utils/share-service.ts` | 123 |
| `generateLinkedInShareUrl` | function | `frontend/src/api/utils/share-service.ts` | 137 |
| `generateRedditShareUrl` | function | `frontend/src/api/utils/share-service.ts` | 148 |
| `generateEmailShareUrl` | function | `frontend/src/api/utils/share-service.ts` | 160 |
| `generateWhatsAppShareUrl` | function | `frontend/src/api/utils/share-service.ts` | 169 |
| `generateTelegramShareUrl` | function | `frontend/src/api/utils/share-service.ts` | 178 |
| `getShareUrl` | function | `frontend/src/api/utils/share-service.ts` | 215 |
| `openShareWindow` | function | `frontend/src/api/utils/share-service.ts` | 241 |
| `getCurrentPageUrl` | function | `frontend/src/api/utils/share-service.ts` | 385 |

#### `frontend/src/api/weeding-api.ts/` (7 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `DispositionRecommendation` | type | `frontend/src/api/weeding-api.ts` | 15 |
| `CREWCategory` | type | `frontend/src/api/weeding-api.ts` | 16 |
| `getCandidate` | function | `frontend/src/api/weeding-api.ts` | 183 |
| `createCandidate` | function | `frontend/src/api/weeding-api.ts` | 187 |
| `listRules` | function | `frontend/src/api/weeding-api.ts` | 250 |
| `createRule` | function | `frontend/src/api/weeding-api.ts` | 254 |
| `deleteRule` | const | `frontend/src/api/weeding-api.ts` | 275 |

#### `frontend/src/components/AuditTrailViewer.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `AuditTrailViewer` | function | `frontend/src/components/AuditTrailViewer.tsx` | 37 |

#### `frontend/src/components/CommunityPulse.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `CommunityPulseProps` | type | `frontend/src/components/CommunityPulse.tsx` | 55 |

#### `frontend/src/components/ComputerSessionTimer.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `ComputerSessionTimer` | function | `frontend/src/components/ComputerSessionTimer.tsx` | 13 |

#### `frontend/src/components/EventAccessibilityControls.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `EventAccessibilityControls` | default | `frontend/src/components/EventAccessibilityControls.tsx` | 44 |

#### `frontend/src/components/GuidanceComponentsExample.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `GuidanceComponentsExample` | function | `frontend/src/components/GuidanceComponentsExample.tsx` | 15 |

#### `frontend/src/components/HoldOnCheckinModal.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `HoldOnCheckinModal` | const | `frontend/src/components/HoldOnCheckinModal.tsx` | 31 |

#### `frontend/src/components/KeyboardShortcutsHelpModal.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `ShortcutGroup` | type | `frontend/src/components/KeyboardShortcutsHelpModal.tsx` | 5 |

#### `frontend/src/components/LoadingSpinner.tsx/` (2 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `PageLoadingSpinner` | function | `frontend/src/components/LoadingSpinner.tsx` | 96 |
| `ButtonLoadingSpinner` | function | `frontend/src/components/LoadingSpinner.tsx` | 122 |

#### `frontend/src/components/NotificationCenter.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `NotificationCenter` | default | `frontend/src/components/NotificationCenter.tsx` | 182 |

#### `frontend/src/components/PageTransition.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `PageTransition` | default | `frontend/src/components/PageTransition.tsx` | 19 |

#### `frontend/src/components/ProtectedRoute.tsx/` (2 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `ProtectedRoute` | function | `frontend/src/components/ProtectedRoute.tsx` | 19 |
| `AccessDenied` | function | `frontend/src/components/ProtectedRoute.tsx` | 49 |

#### `frontend/src/components/ReadingListShareButton.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `ReadingListShareButton` | const | `frontend/src/components/ReadingListShareButton.tsx` | 27 |

#### `frontend/src/components/RequireRole.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `RequireRole` | function | `frontend/src/components/RequireRole.tsx` | 15 |

#### `frontend/src/components/ReviewModerationQueue.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `ReviewModerationQueue` | const | `frontend/src/components/ReviewModerationQueue.tsx` | 31 |

#### `frontend/src/components/ReviewResponsesSection.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `ReviewResponsesSection` | default | `frontend/src/components/ReviewResponsesSection.tsx` | 22 |

#### `frontend/src/components/Skeleton.tsx/` (3 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `SkeletonCard` | const | `frontend/src/components/Skeleton.tsx` | 101 |
| `SkeletonText` | const | `frontend/src/components/Skeleton.tsx` | 115 |
| `SkeletonList` | const | `frontend/src/components/Skeleton.tsx` | 139 |

#### `frontend/src/components/StaffCatalogingForm.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `StaffCatalogingForm` | default | `frontend/src/components/StaffCatalogingForm.tsx` | 55 |

#### `frontend/src/components/ThreatResponseCenter.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `ThreatResponseCenter` | const | `frontend/src/components/ThreatResponseCenter.tsx` | 45 |

#### `frontend/src/components/UndoConfirmationDialog.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `UndoConfirmationDialog` | function | `frontend/src/components/UndoConfirmationDialog.tsx` | 25 |

#### `frontend/src/components/UndoNotification.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `UndoNotification` | function | `frontend/src/components/UndoNotification.tsx` | 25 |

#### `frontend/src/components/UpcomingEventCard.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `UpcomingEventCard` | default | `frontend/src/components/UpcomingEventCard.tsx` | 6 |

#### `frontend/src/components/VersionHistory.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `VersionHistory` | function | `frontend/src/components/VersionHistory.tsx` | 31 |

#### `frontend/src/components/VirtualizedList.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `VirtualizedPatronList` | const | `frontend/src/components/VirtualizedList.tsx` | 143 |

#### `frontend/src/components/VolunteerManagement.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `VolunteerDashboard` | const | `frontend/src/components/VolunteerManagement.tsx` | 110 |

#### `frontend/src/components/account/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `DigitalContentSection` | const | `frontend/src/components/account/DigitalContentSection.tsx` | 63 |

#### `frontend/src/components/acquisition/` (2 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `PurchaseOrderTimeline` | default | `frontend/src/components/acquisition/PurchaseOrderTimeline.tsx` | 79 |
| `MiniTimeline` | function | `frontend/src/components/acquisition/PurchaseOrderTimeline.tsx` | 344 |

#### `frontend/src/components/admin/` (2 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `MonitoringDashboard` | const | `frontend/src/components/admin/MonitoringDashboard.tsx` | 134 |
| `QuizQuestionEditor` | default | `frontend/src/components/admin/QuizQuestionEditor.tsx` | 37 |

#### `frontend/src/components/board/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `PublicCommentsSection` | default | `frontend/src/components/board/PublicCommentsSection.tsx` | 66 |

#### `frontend/src/components/catalog/` (14 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `BasicCatalogSearch` | function | `frontend/src/components/catalog/CatalogSearchWidget.example.tsx` | 17 |
| `CatalogSearchWithInitialQuery` | function | `frontend/src/components/catalog/CatalogSearchWidget.example.tsx` | 36 |
| `MinimalCatalogSearch` | function | `frontend/src/components/catalog/CatalogSearchWidget.example.tsx` | 53 |
| `FullCatalogSearch` | function | `frontend/src/components/catalog/CatalogSearchWidget.example.tsx` | 70 |
| `CustomCatalogSearch` | function | `frontend/src/components/catalog/CatalogSearchWidget.example.tsx` | 230 |
| `CatalogPageWithModal` | function | `frontend/src/components/catalog/CatalogSearchWidget.integration.tsx` | 18 |
| `CatalogPageWithNavigation` | function | `frontend/src/components/catalog/CatalogSearchWidget.integration.tsx` | 64 |
| `ChildrensBooksSearch` | function | `frontend/src/components/catalog/CatalogSearchWidget.integration.tsx` | 86 |
| `FictionSearch` | function | `frontend/src/components/catalog/CatalogSearchWidget.integration.tsx` | 103 |
| `SearchResultsPage` | function | `frontend/src/components/catalog/CatalogSearchWidget.integration.tsx` | 127 |
| `SearchDashboardWidget` | function | `frontend/src/components/catalog/CatalogSearchWidget.integration.tsx` | 313 |
| `SearchWithRecommendations` | function | `frontend/src/components/catalog/CatalogSearchWidget.integration.tsx` | 334 |
| `integrationExamples` | const | `frontend/src/components/catalog/CatalogSearchWidget.integration.tsx` | 386 |
| `SemanticSearch` | function | `frontend/src/components/catalog/SemanticSearch.tsx` | 293 |

#### `frontend/src/components/charts/` (3 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `ChartColumn` | type | `frontend/src/components/charts/AccessibleChartWrapper.tsx` | 13 |
| `AccessibleChartWrapperProps` | type | `frontend/src/components/charts/AccessibleChartWrapper.tsx` | 19 |
| `generateChartSummary` | function | `frontend/src/components/charts/AccessibleChartWrapper.tsx` | 166 |

#### `frontend/src/components/debug/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `ApiDebugPanel` | const | `frontend/src/components/debug/ApiDebugPanel.tsx` | 31 |

#### `frontend/src/components/dialogs/` (3 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `DestructiveActionDialogProps` | type | `frontend/src/components/dialogs/DestructiveActionDialog.tsx` | 9 |
| `RegretRecoveryConfirmDialogProps` | type | `frontend/src/components/dialogs/RegretRecoveryConfirmDialog.tsx` | 24 |
| `RegretRecoveryConfirmDialog` | function | `frontend/src/components/dialogs/RegretRecoveryConfirmDialog.tsx` | 115 |

#### `frontend/src/components/examples/` (20 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `GrammarlyTrialExit` | function | `frontend/src/components/examples/ExitStrategyExamples.tsx` | 15 |
| `AudibleTrialExit` | function | `frontend/src/components/examples/ExitStrategyExamples.tsx` | 47 |
| `SkillshareExit` | function | `frontend/src/components/examples/ExitStrategyExamples.tsx` | 77 |
| `HeadspaceExit` | function | `frontend/src/components/examples/ExitStrategyExamples.tsx` | 105 |
| `TrialServicesOverview` | function | `frontend/src/components/examples/ExitStrategyExamples.tsx` | 128 |
| `ServiceDetailWithExit` | function | `frontend/src/components/examples/ExitStrategyExamples.tsx` | 226 |
| `TrialResourceCard` | function | `frontend/src/components/examples/ExitStrategyExamples.tsx` | 310 |
| `CollapsibleTrialsList` | function | `frontend/src/components/examples/ExitStrategyExamples.tsx` | 384 |
| `TrialSignupModal` | function | `frontend/src/components/examples/ExitStrategyExamples.tsx` | 423 |
| `TrialsPageTemplate` | function | `frontend/src/components/examples/ExitStrategyExamples.tsx` | 477 |
| `FormValidationExamples` | function | `frontend/src/components/examples/FormValidationExamples.tsx` | 21 |
| `PrivacySecurityResources` | function | `frontend/src/components/examples/TrustedLinkExamples.tsx` | 29 |
| `JobSearchResources` | function | `frontend/src/components/examples/TrustedLinkExamples.tsx` | 89 |
| `LearningResources` | function | `frontend/src/components/examples/TrustedLinkExamples.tsx` | 148 |
| `HealthWellnessResources` | function | `frontend/src/components/examples/TrustedLinkExamples.tsx` | 208 |
| `ProductivityTools` | function | `frontend/src/components/examples/TrustedLinkExamples.tsx` | 268 |
| `IndividualResourceCard` | function | `frontend/src/components/examples/TrustedLinkExamples.tsx` | 326 |
| `ResourceGridLayout` | function | `frontend/src/components/examples/TrustedLinkExamples.tsx` | 347 |
| `DynamicResourceList` | function | `frontend/src/components/examples/TrustedLinkExamples.tsx` | 431 |
| `SearchableResources` | function | `frontend/src/components/examples/TrustedLinkExamples.tsx` | 473 |

#### `frontend/src/components/header-search/` (2 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `normalizeText` | function | `frontend/src/components/header-search/staff-search-utils.ts` | 13 |
| `fuzzyScore` | function | `frontend/src/components/header-search/staff-search-utils.ts` | 40 |

#### `frontend/src/components/indie/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `IndieBookRatingModal` | const | `frontend/src/components/indie/IndieBookRatingModal.tsx` | 15 |

#### `frontend/src/components/learning/` (4 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `CertificateView` | const | `frontend/src/components/learning/CertificateView.tsx` | 30 |
| `EnrollmentDialog` | const | `frontend/src/components/learning/EnrollmentDialog.tsx` | 18 |
| `ProgressDashboard` | const | `frontend/src/components/learning/ProgressDashboard.tsx` | 14 |
| `QuizComponent` | const | `frontend/src/components/learning/QuizComponent.tsx` | 15 |

#### `frontend/src/components/pto/` (2 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `GradualInboxReturn` | const | `frontend/src/components/pto/GradualInboxReturn.tsx` | 18 |
| `PreVacationTaskTriage` | const | `frontend/src/components/pto/PreVacationTaskTriage.tsx` | 19 |

#### `frontend/src/components/skeletons/` (18 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `GenericPageSkeleton` | const | `frontend/src/components/skeletons/PageSkeletons.tsx` | 21 |
| `CatalogPageSkeleton` | const | `frontend/src/components/skeletons/PageSkeletons.tsx` | 44 |
| `DetailPageSkeleton` | const | `frontend/src/components/skeletons/PageSkeletons.tsx` | 76 |
| `DashboardPageSkeleton` | const | `frontend/src/components/skeletons/PageSkeletons.tsx` | 110 |
| `FormPageSkeleton` | const | `frontend/src/components/skeletons/PageSkeletons.tsx` | 145 |
| `WithActions` | const | `frontend/src/components/skeletons/Skeletons.stories.tsx` | 65 |
| `NoHeader` | const | `frontend/src/components/skeletons/Skeletons.stories.tsx` | 81 |
| `FewRows` | const | `frontend/src/components/skeletons/Skeletons.stories.tsx` | 97 |
| `ManyColumns` | const | `frontend/src/components/skeletons/Skeletons.stories.tsx` | 113 |
| `CompactDefault` | const | `frontend/src/components/skeletons/Skeletons.stories.tsx` | 154 |
| `CompactFewItems` | const | `frontend/src/components/skeletons/Skeletons.stories.tsx` | 161 |
| `StatsCards` | const | `frontend/src/components/skeletons/Skeletons.stories.tsx` | 193 |
| `StatsCardsFew` | const | `frontend/src/components/skeletons/Skeletons.stories.tsx` | 199 |
| `StatsCardsMany` | const | `frontend/src/components/skeletons/Skeletons.stories.tsx` | 212 |
| `ListShort` | const | `frontend/src/components/skeletons/Skeletons.stories.tsx` | 256 |
| `ListLong` | const | `frontend/src/components/skeletons/Skeletons.stories.tsx` | 269 |
| `PageWithTabs` | const | `frontend/src/components/skeletons/Skeletons.stories.tsx` | 322 |
| `DashboardPanel` | const | `frontend/src/components/skeletons/Skeletons.stories.tsx` | 354 |

#### `frontend/src/components/staff/` (22 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `AtRiskPatronsPanel` | default | `frontend/src/components/staff/AtRiskPatronsPanel.tsx` | 50 |
| `CheckInMeetingForm` | const | `frontend/src/components/staff/CheckInMeetingForm.tsx` | 71 |
| `CreateOnboardingForm` | const | `frontend/src/components/staff/CreateOnboardingForm.tsx` | 43 |
| `DeliveryManagementDashboard` | const | `frontend/src/components/staff/DeliveryManagementDashboard.tsx` | 41 |
| `FocusTimeAnalyticsDashboard` | const | `frontend/src/components/staff/FocusTimeAnalyticsDashboard.tsx` | 35 |
| `FocusTimeApprovalDashboard` | const | `frontend/src/components/staff/FocusTimeApprovalDashboard.tsx` | 42 |
| `FocusTimeEmergencyOverride` | const | `frontend/src/components/staff/FocusTimeEmergencyOverride.tsx` | 55 |
| `FocusTimeOverrideResolution` | const | `frontend/src/components/staff/FocusTimeEmergencyOverride.tsx` | 357 |
| `FocusTimeScheduler` | const | `frontend/src/components/staff/FocusTimeScheduler.tsx` | 70 |
| `FocusTimeStatusIndicator` | const | `frontend/src/components/staff/FocusTimeStatusIndicator.tsx` | 145 |
| `FocusTimeStatusBadge` | const | `frontend/src/components/staff/FocusTimeStatusIndicator.tsx` | 186 |
| `FocusTimeWidget` | const | `frontend/src/components/staff/FocusTimeWidget.tsx` | 13 |
| `OnboardingFeedbackForm` | const | `frontend/src/components/staff/OnboardingFeedbackForm.tsx` | 46 |
| `OrientationSchedulingForm` | const | `frontend/src/components/staff/OrientationSchedulingForm.tsx` | 49 |
| `PolicyAcknowledgmentForm` | const | `frontend/src/components/staff/PolicyAcknowledgmentForm.tsx` | 33 |
| `PreArrivalChecklistForm` | const | `frontend/src/components/staff/PreArrivalChecklistForm.tsx` | 66 |
| `ProbationManagementForm` | const | `frontend/src/components/staff/ProbationManagementForm.tsx` | 46 |
| `StaffFeatureFlagsModal` | const | `frontend/src/components/staff/StaffFeatureFlagsModal.tsx` | 13 |
| `StaffListWithOnboardingStatus` | const | `frontend/src/components/staff/StaffListWithOnboardingStatus.tsx` | 45 |
| `StaffOperationsStatistics` | default | `frontend/src/components/staff/StaffOperationsStatistics.tsx` | 58 |
| `SystemAccessRequestForm` | const | `frontend/src/components/staff/SystemAccessRequestForm.tsx` | 49 |
| `TrainingAssignmentForm` | const | `frontend/src/components/staff/TrainingAssignmentForm.tsx` | 55 |

#### `frontend/src/components/ui/` (70 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `ButtonLoadingAction` | type | `frontend/src/components/ui/Button.tsx` | 17 |
| `Tertiary` | const | `frontend/src/components/ui/Buttons.stories.tsx` | 89 |
| `Danger` | const | `frontend/src/components/ui/Buttons.stories.tsx` | 97 |
| `WithLeftIcon` | const | `frontend/src/components/ui/Buttons.stories.tsx` | 121 |
| `WithRightIcon` | const | `frontend/src/components/ui/Buttons.stories.tsx` | 129 |
| `LoadingSubmit` | const | `frontend/src/components/ui/Buttons.stories.tsx` | 153 |
| `LoadingCustomText` | const | `frontend/src/components/ui/Buttons.stories.tsx` | 169 |
| `FullWidth` | const | `frontend/src/components/ui/Buttons.stories.tsx` | 193 |
| `AllVariants` | const | `frontend/src/components/ui/Buttons.stories.tsx` | 204 |
| `IconDefault` | const | `frontend/src/components/ui/Buttons.stories.tsx` | 302 |
| `IconDanger` | const | `frontend/src/components/ui/Buttons.stories.tsx` | 309 |
| `IconSuccess` | const | `frontend/src/components/ui/Buttons.stories.tsx` | 317 |
| `IconInfo` | const | `frontend/src/components/ui/Buttons.stories.tsx` | 325 |
| `IconSmall` | const | `frontend/src/components/ui/Buttons.stories.tsx` | 333 |
| `IconLarge` | const | `frontend/src/components/ui/Buttons.stories.tsx` | 341 |
| `IconNoBackground` | const | `frontend/src/components/ui/Buttons.stories.tsx` | 349 |
| `IconDisabled` | const | `frontend/src/components/ui/Buttons.stories.tsx` | 364 |
| `IconButtonGallery` | const | `frontend/src/components/ui/Buttons.stories.tsx` | 372 |
| `NoCheckouts` | const | `frontend/src/components/ui/EmptyStatesAndErrors.stories.tsx` | 58 |
| `NoFavorites` | const | `frontend/src/components/ui/EmptyStatesAndErrors.stories.tsx` | 79 |
| `NoSearchResults` | const | `frontend/src/components/ui/EmptyStatesAndErrors.stories.tsx` | 93 |
| `SubtleVariant` | const | `frontend/src/components/ui/EmptyStatesAndErrors.stories.tsx` | 157 |
| `CardVariant` | const | `frontend/src/components/ui/EmptyStatesAndErrors.stories.tsx` | 192 |
| `ErrorSeverity` | const | `frontend/src/components/ui/EmptyStatesAndErrors.stories.tsx` | 272 |
| `WarningSeverity` | const | `frontend/src/components/ui/EmptyStatesAndErrors.stories.tsx` | 289 |
| `InfoSeverity` | const | `frontend/src/components/ui/EmptyStatesAndErrors.stories.tsx` | 306 |
| `WithSupport` | const | `frontend/src/components/ui/EmptyStatesAndErrors.stories.tsx` | 321 |
| `LongMessage` | const | `frontend/src/components/ui/EmptyStatesAndErrors.stories.tsx` | 357 |
| `CompactError` | const | `frontend/src/components/ui/EmptyStatesAndErrors.stories.tsx` | 396 |
| `CompactWarning` | const | `frontend/src/components/ui/EmptyStatesAndErrors.stories.tsx` | 403 |
| `CompactInfo` | const | `frontend/src/components/ui/EmptyStatesAndErrors.stories.tsx` | 411 |
| `ServerError` | const | `frontend/src/components/ui/EmptyStatesAndErrors.stories.tsx` | 477 |
| `SlowConnection` | const | `frontend/src/components/ui/EmptyStatesAndErrors.stories.tsx` | 485 |
| `BannerVariant` | const | `frontend/src/components/ui/EmptyStatesAndErrors.stories.tsx` | 499 |
| `PageVariant` | const | `frontend/src/components/ui/EmptyStatesAndErrors.stories.tsx` | 515 |
| `CustomMessage` | const | `frontend/src/components/ui/EmptyStatesAndErrors.stories.tsx` | 531 |
| `OfflineBanner` | const | `frontend/src/components/ui/EmptyStatesAndErrors.stories.tsx` | 574 |
| `ErrorDefault` | const | `frontend/src/components/ui/FormComponents.stories.tsx` | 51 |
| `ErrorLongMessage` | const | `frontend/src/components/ui/FormComponents.stories.tsx` | 57 |
| `ErrorBrandVoice` | const | `frontend/src/components/ui/FormComponents.stories.tsx` | 70 |
| `HelperDefault` | const | `frontend/src/components/ui/FormComponents.stories.tsx` | 109 |
| `HelperWithIcon` | const | `frontend/src/components/ui/FormComponents.stories.tsx` | 115 |
| `HelperLongText` | const | `frontend/src/components/ui/FormComponents.stories.tsx` | 129 |
| `SuccessWithMessage` | const | `frontend/src/components/ui/FormComponents.stories.tsx` | 169 |
| `SuccessIconOnly` | const | `frontend/src/components/ui/FormComponents.stories.tsx` | 175 |
| `SuccessDetailedMessage` | const | `frontend/src/components/ui/FormComponents.stories.tsx` | 186 |
| `InputBasic` | const | `frontend/src/components/ui/FormComponents.stories.tsx` | 243 |
| `InputWithValidation` | const | `frontend/src/components/ui/FormComponents.stories.tsx` | 266 |
| `InputPassword` | const | `frontend/src/components/ui/FormComponents.stories.tsx` | 301 |
| `InputWithCharacterCount` | const | `frontend/src/components/ui/FormComponents.stories.tsx` | 345 |
| `InputDisabled` | const | `frontend/src/components/ui/FormComponents.stories.tsx` | 371 |
| `InputWithExternalError` | const | `frontend/src/components/ui/FormComponents.stories.tsx` | 395 |
| `InputSuccessState` | const | `frontend/src/components/ui/FormComponents.stories.tsx` | 420 |
| `CompleteFormExample` | const | `frontend/src/components/ui/FormComponents.stories.tsx` | 458 |
| `FormInput` | const | `frontend/src/components/ui/FormInput.tsx` | 30 |
| `WithFooter` | const | `frontend/src/components/ui/ModalAndCards.stories.tsx` | 90 |
| `ExtraLargeSize` | const | `frontend/src/components/ui/ModalAndCards.stories.tsx` | 167 |
| `NotDismissible` | const | `frontend/src/components/ui/ModalAndCards.stories.tsx` | 199 |
| `LongContent` | const | `frontend/src/components/ui/ModalAndCards.stories.tsx` | 233 |
| `FormExample` | const | `frontend/src/components/ui/ModalAndCards.stories.tsx` | 280 |
| `StatCardBasic` | const | `frontend/src/components/ui/ModalAndCards.stories.tsx` | 395 |
| `StatCardWithPositiveTrend` | const | `frontend/src/components/ui/ModalAndCards.stories.tsx` | 404 |
| `StatCardWithNegativeTrend` | const | `frontend/src/components/ui/ModalAndCards.stories.tsx` | 421 |
| `StatCardClickable` | const | `frontend/src/components/ui/ModalAndCards.stories.tsx` | 438 |
| `StatCardAllColors` | const | `frontend/src/components/ui/ModalAndCards.stories.tsx` | 455 |
| `NetworkErrorProps` | type | `frontend/src/components/ui/NetworkError.tsx` | 27 |
| `CardFooter` | function | `frontend/src/components/ui/card.tsx` | 23 |
| `DialogTrigger` | function | `frontend/src/components/ui/dialog.tsx` | 13 |
| `SelectGroup` | function | `frontend/src/components/ui/select.tsx` | 31 |
| `SelectLabel` | function | `frontend/src/components/ui/select.tsx` | 35 |

#### `frontend/src/components/walk-in/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `ActiveBookingManager` | default | `frontend/src/components/walk-in/ActiveBookingManager.tsx` | 21 |

#### `frontend/src/config/homepage-config.ts/` (2 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `ConditionalRenderRule` | type | `frontend/src/config/homepage-config.ts` | 115 |
| `shouldRenderSection` | const | `frontend/src/config/homepage-config.ts` | 117 |

#### `frontend/src/constants/api.ts/` (3 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `API_ENDPOINTS` | const | `frontend/src/constants/api.ts` | 20 |
| `API_TIMEOUT` | const | `frontend/src/constants/api.ts` | 52 |
| `REQUEST_RETRY_ATTEMPTS` | const | `frontend/src/constants/api.ts` | 53 |

#### `frontend/src/constants/auth.ts/` (2 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `AUTH_TOKEN_KEY` | const | `frontend/src/constants/auth.ts` | 1 |
| `REFRESH_TOKEN_KEY` | const | `frontend/src/constants/auth.ts` | 2 |

#### `frontend/src/constants/brandMessages.ts/` (8 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `LOADING_MESSAGES` | const | `frontend/src/constants/brandMessages.ts` | 23 |
| `PAGE_LOADING_MESSAGES` | const | `frontend/src/constants/brandMessages.ts` | 35 |
| `EmptyStateMessage` | type | `frontend/src/constants/brandMessages.ts` | 64 |
| `getButtonLoadingText` | function | `frontend/src/constants/brandMessages.ts` | 244 |
| `getResultsMessage` | function | `frontend/src/constants/brandMessages.ts` | 256 |
| `CONFIRM_MESSAGES` | const | `frontend/src/constants/brandMessages.ts` | 433 |
| `getBrandErrorMessage` | function | `frontend/src/constants/brandMessages.ts` | 467 |
| `getValidationMessage` | function | `frontend/src/constants/brandMessages.ts` | 482 |

#### `frontend/src/constants/statuses.ts/` (4 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `WorkflowStatusType` | type | `frontend/src/constants/statuses.ts` | 24 |
| `SyncStatusType` | type | `frontend/src/constants/statuses.ts` | 36 |
| `ApprovalStatusType` | type | `frontend/src/constants/statuses.ts` | 48 |
| `EntityStatusType` | type | `frontend/src/constants/statuses.ts` | 59 |

#### `frontend/src/constants/timeouts.ts/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `POLL_INTERVAL_MS` | const | `frontend/src/constants/timeouts.ts` | 25 |

#### `frontend/src/constants/userManagement.ts/` (4 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `USER_ROLE_DESCRIPTIONS` | const | `frontend/src/constants/userManagement.ts` | 14 |
| `USER_SORT_OPTIONS` | const | `frontend/src/constants/userManagement.ts` | 28 |
| `SORT_ORDER_OPTIONS` | const | `frontend/src/constants/userManagement.ts` | 36 |
| `DEFAULT_PAGINATION` | const | `frontend/src/constants/userManagement.ts` | 41 |

#### `frontend/src/contexts/AdvancedSearchContext.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `useAdvancedSearch` | function | `frontend/src/contexts/AdvancedSearchContext.tsx` | 49 |

#### `frontend/src/contexts/AuthContext.tsx/` (4 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `SessionEventType` | type | `frontend/src/contexts/AuthContext.tsx` | 19 |
| `SessionEvent` | type | `frontend/src/contexts/AuthContext.tsx` | 30 |
| `getSessionEventLog` | function | `frontend/src/contexts/AuthContext.tsx` | 120 |
| `clearSessionEventLog` | function | `frontend/src/contexts/AuthContext.tsx` | 127 |

#### `frontend/src/contexts/ComplianceContext.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `ComplianceProvider` | function | `frontend/src/contexts/ComplianceContext.tsx` | 16 |

#### `frontend/src/contexts/OnboardingContext.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `DEFAULT_CHECKLIST_ITEMS` | const | `frontend/src/contexts/OnboardingContext.tsx` | 26 |

#### `frontend/src/data/workflowData.ts/` (2 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `CountyRecords` | type | `frontend/src/data/workflowData.ts` | 18 |
| `counties` | const | `frontend/src/data/workflowData.ts` | 27 |

#### `frontend/src/features/accessibility/` (97 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `PresetSelector` | const | `frontend/src/features/accessibility/components/AccessibilityComponents.stories.tsx` | 68 |
| `PresetSelectorList` | const | `frontend/src/features/accessibility/components/AccessibilityComponents.stories.tsx` | 75 |
| `keyboardMeta` | const | `frontend/src/features/accessibility/components/AccessibilityComponents.stories.tsx` | 92 |
| `KeyboardShortcuts` | const | `frontend/src/features/accessibility/components/AccessibilityComponents.stories.tsx` | 109 |
| `contrastMeta` | const | `frontend/src/features/accessibility/components/AccessibilityComponents.stories.tsx` | 124 |
| `ContrastCheckerLowContrast` | const | `frontend/src/features/accessibility/components/AccessibilityComponents.stories.tsx` | 149 |
| `ContrastCheckerBrandColors` | const | `frontend/src/features/accessibility/components/AccessibilityComponents.stories.tsx` | 164 |
| `exportMeta` | const | `frontend/src/features/accessibility/components/AccessibilityComponents.stories.tsx` | 183 |
| `SettingsExportImportPanel` | const | `frontend/src/features/accessibility/components/AccessibilityComponents.stories.tsx` | 201 |
| `SettingsExportImportButtons` | const | `frontend/src/features/accessibility/components/AccessibilityComponents.stories.tsx` | 207 |
| `onboardingMeta` | const | `frontend/src/features/accessibility/components/AccessibilityComponents.stories.tsx` | 224 |
| `OnboardingModal` | const | `frontend/src/features/accessibility/components/AccessibilityComponents.stories.tsx` | 242 |
| `OnboardingInline` | const | `frontend/src/features/accessibility/components/AccessibilityComponents.stories.tsx` | 253 |
| `complexityMeta` | const | `frontend/src/features/accessibility/components/AccessibilityComponents.stories.tsx` | 268 |
| `ComplexityBadge` | const | `frontend/src/features/accessibility/components/AccessibilityComponents.stories.tsx` | 285 |
| `ComplexityCard` | const | `frontend/src/features/accessibility/components/AccessibilityComponents.stories.tsx` | 296 |
| `ComplexityWithWarnings` | const | `frontend/src/features/accessibility/components/AccessibilityComponents.stories.tsx` | 310 |
| `bionicMeta` | const | `frontend/src/features/accessibility/components/AccessibilityComponents.stories.tsx` | 335 |
| `BionicTextParagraph` | const | `frontend/src/features/accessibility/components/AccessibilityComponents.stories.tsx` | 353 |
| `BionicTextHeading` | const | `frontend/src/features/accessibility/components/AccessibilityComponents.stories.tsx` | 362 |
| `widgetMeta` | const | `frontend/src/features/accessibility/components/AccessibilityComponents.stories.tsx` | 375 |
| `QuickWidget` | const | `frontend/src/features/accessibility/components/AccessibilityComponents.stories.tsx` | 393 |
| `AccessibilityPanel` | default | `frontend/src/features/accessibility/components/AccessibilityPanel.tsx` | 98 |
| `PreferencesMergeDialog` | function | `frontend/src/features/accessibility/components/PreferencesMergeDialog.tsx` | 20 |
| `LanguageMetadata` | type | `frontend/src/features/accessibility/config/languages.config.ts` | 18 |
| `LANGUAGE_METADATA` | const | `frontend/src/features/accessibility/config/languages.config.ts` | 41 |
| `getLanguageMetadata` | function | `frontend/src/features/accessibility/config/languages.config.ts` | 119 |
| `getAvailableLanguages` | function | `frontend/src/features/accessibility/config/languages.config.ts` | 139 |
| `ADHD_FOCUS_PRESET` | const | `frontend/src/features/accessibility/config/presets.config.ts` | 37 |
| `DYSLEXIA_SUPPORT_PRESET` | const | `frontend/src/features/accessibility/config/presets.config.ts` | 69 |
| `LOW_ANXIETY_PRESET` | const | `frontend/src/features/accessibility/config/presets.config.ts` | 97 |
| `AUTISM_SENSORY_PRESET` | const | `frontend/src/features/accessibility/config/presets.config.ts` | 126 |
| `SCREEN_READER_PRESET` | const | `frontend/src/features/accessibility/config/presets.config.ts` | 155 |
| `MOTOR_IMPAIRMENT_PRESET` | const | `frontend/src/features/accessibility/config/presets.config.ts` | 182 |
| `LOW_VISION_PRESET` | const | `frontend/src/features/accessibility/config/presets.config.ts` | 209 |
| `MIGRAINE_PRESET` | const | `frontend/src/features/accessibility/config/presets.config.ts` | 235 |
| `searchPresets` | function | `frontend/src/features/accessibility/config/presets.config.ts` | 280 |
| `SettingOption` | type | `frontend/src/features/accessibility/config/settings.config.ts` | 29 |
| `SettingMetadata` | type | `frontend/src/features/accessibility/config/settings.config.ts` | 39 |
| `FONT_SIZE_OPTIONS` | const | `frontend/src/features/accessibility/config/settings.config.ts` | 52 |
| `LINE_SPACING_OPTIONS` | const | `frontend/src/features/accessibility/config/settings.config.ts` | 73 |
| `LETTER_SPACING_OPTIONS` | const | `frontend/src/features/accessibility/config/settings.config.ts` | 94 |
| `THEME_OPTIONS` | const | `frontend/src/features/accessibility/config/settings.config.ts` | 115 |
| `COLOR_BLIND_MODE_OPTIONS` | const | `frontend/src/features/accessibility/config/settings.config.ts` | 139 |
| `FONT_WEIGHT_OPTIONS` | const | `frontend/src/features/accessibility/config/settings.config.ts` | 170 |
| `ENHANCED_FOCUS_OPACITY_OPTIONS` | const | `frontend/src/features/accessibility/config/settings.config.ts` | 191 |
| `SETTING_METADATA` | const | `frontend/src/features/accessibility/config/settings.config.ts` | 220 |
| `CATEGORY_LABELS` | const | `frontend/src/features/accessibility/config/settings.config.ts` | 444 |
| `THEME_CLASSES` | const | `frontend/src/features/accessibility/config/theme.config.ts` | 24 |
| `CSS_VARIABLES` | const | `frontend/src/features/accessibility/config/theme.config.ts` | 97 |
| `CSS_VARIABLE_NAMES` | const | `frontend/src/features/accessibility/config/theme.config.ts` | 140 |
| `CLASS_GROUPS` | const | `frontend/src/features/accessibility/config/theme.config.ts` | 154 |
| `getThemeClass` | function | `frontend/src/features/accessibility/config/theme.config.ts` | 184 |
| `getCSSVariableValue` | function | `frontend/src/features/accessibility/config/theme.config.ts` | 210 |
| `getClassGroup` | function | `frontend/src/features/accessibility/config/theme.config.ts` | 229 |
| `RegistrationFormExample` | function | `frontend/src/features/accessibility/examples/NeurodivergentComponentsExample.tsx` | 31 |
| `AccessibilitySettingsPageExample` | function | `frontend/src/features/accessibility/examples/NeurodivergentComponentsExample.tsx` | 162 |
| `NeurodivergentExamples` | const | `frontend/src/features/accessibility/examples/NeurodivergentComponentsExample.tsx` | 194 |
| `useMergePreferencesOnLogin` | function | `frontend/src/features/accessibility/hooks/useAccessibilitySync.ts` | 178 |
| `FOCUS_RING_COLORS` | const | `frontend/src/features/accessibility/types/accessibility.types.ts` | 113 |
| `FocusRingColor` | type | `frontend/src/features/accessibility/types/accessibility.types.ts` | 127 |
| `READING_TOOLS` | const | `frontend/src/features/accessibility/types/accessibility.types.ts` | 132 |
| `ReadingTool` | type | `frontend/src/features/accessibility/types/accessibility.types.ts` | 137 |
| `isFocusRingColor` | function | `frontend/src/features/accessibility/types/accessibility.types.ts` | 646 |
| `isReadingTool` | function | `frontend/src/features/accessibility/types/accessibility.types.ts` | 653 |
| `BreakReminderState` | type | `frontend/src/features/accessibility/types/neurodivergent.types.ts` | 15 |
| `BreakReminderCallbacks` | type | `frontend/src/features/accessibility/types/neurodivergent.types.ts` | 25 |
| `ReadingRulerPosition` | type | `frontend/src/features/accessibility/types/neurodivergent.types.ts` | 38 |
| `ReadingRulerState` | type | `frontend/src/features/accessibility/types/neurodivergent.types.ts` | 43 |
| `UseReadingRulerReturn` | type | `frontend/src/features/accessibility/types/neurodivergent.types.ts` | 52 |
| `BlindersState` | type | `frontend/src/features/accessibility/types/neurodivergent.types.ts` | 66 |
| `UseBlindersReturn` | type | `frontend/src/features/accessibility/types/neurodivergent.types.ts` | 76 |
| `TaskFormStep` | type | `frontend/src/features/accessibility/types/neurodivergent.types.ts` | 90 |
| `TaskBreakdownFormState` | type | `frontend/src/features/accessibility/types/neurodivergent.types.ts` | 102 |
| `HintDisplayMode` | type | `frontend/src/features/accessibility/types/neurodivergent.types.ts` | 135 |
| `DecisionHintData` | type | `frontend/src/features/accessibility/types/neurodivergent.types.ts` | 140 |
| `FieldHintData` | type | `frontend/src/features/accessibility/types/neurodivergent.types.ts` | 153 |
| `PlainLanguageOptions` | type | `frontend/src/features/accessibility/types/neurodivergent.types.ts` | 167 |
| `TransformationResult` | type | `frontend/src/features/accessibility/types/neurodivergent.types.ts` | 178 |
| `ReadingLevelAssessment` | type | `frontend/src/features/accessibility/types/neurodivergent.types.ts` | 189 |
| `DictionaryEntry` | type | `frontend/src/features/accessibility/types/neurodivergent.types.ts` | 199 |
| `UsePlainLanguageReturn` | type | `frontend/src/features/accessibility/types/neurodivergent.types.ts` | 210 |
| `NeurodivergentState` | type | `frontend/src/features/accessibility/types/neurodivergent.types.ts` | 225 |
| `NeurodivergentUXContext` | type | `frontend/src/features/accessibility/types/neurodivergent.types.ts` | 238 |
| `NeurodivergentPreset` | type | `frontend/src/features/accessibility/types/neurodivergent.types.ts` | 260 |
| `NEURODIVERGENT_PRESETS` | const | `frontend/src/features/accessibility/types/neurodivergent.types.ts` | 279 |
| `AccessibilityEvent` | type | `frontend/src/features/accessibility/types/neurodivergent.types.ts` | 349 |
| `AccessibilityAnalytics` | type | `frontend/src/features/accessibility/types/neurodivergent.types.ts` | 359 |
| `ContrastResult` | type | `frontend/src/features/accessibility/utils/contrastChecker.ts` | 25 |
| `parseColor` | function | `frontend/src/features/accessibility/utils/contrastChecker.ts` | 47 |
| `getRelativeLuminance` | function | `frontend/src/features/accessibility/utils/contrastChecker.ts` | 103 |
| `getContrastRatio` | function | `frontend/src/features/accessibility/utils/contrastChecker.ts` | 117 |
| `getWCAGLevel` | function | `frontend/src/features/accessibility/utils/contrastChecker.ts` | 130 |
| `applyAdditionalSettings` | function | `frontend/src/features/accessibility/utils/cssApplicator.ts` | 310 |
| `migrateAccessibilityToNeurodivergent` | function | `frontend/src/features/accessibility/utils/settingsMigration.ts` | 385 |
| `validateMigratedSettings` | function | `frontend/src/features/accessibility/utils/settingsMigration.ts` | 474 |
| `clearLegacySettings` | function | `frontend/src/features/accessibility/utils/settingsMigration.ts` | 502 |

#### `frontend/src/features/federated-search/` (9 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `useFederatedSearch` | function | `frontend/src/features/federated-search/hooks/useFederatedSearch.ts` | 87 |
| `useFederatedSearchCache` | function | `frontend/src/features/federated-search/hooks/useFederatedSearchCache.ts` | 280 |
| `getSourceConfig` | function | `frontend/src/features/federated-search/services/federatedSearchApi.ts` | 146 |
| `testSourceHealth` | function | `frontend/src/features/federated-search/services/federatedSearchApi.ts` | 165 |
| `SearchHistoryEntry` | type | `frontend/src/features/federated-search/types/federated-search.types.ts` | 239 |
| `FederatedSearchPreferences` | type | `frontend/src/features/federated-search/types/federated-search.types.ts` | 277 |
| `isSearchSource` | function | `frontend/src/features/federated-search/types/federated-search.types.ts` | 317 |
| `isFederatedSearchResult` | function | `frontend/src/features/federated-search/types/federated-search.types.ts` | 324 |
| `isFederatedSearchResponse` | function | `frontend/src/features/federated-search/types/federated-search.types.ts` | 341 |

#### `frontend/src/hooks/use-branding.ts/` (2 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `BrandingColors` | type | `frontend/src/hooks/use-branding.ts` | 4 |
| `useBranding` | function | `frontend/src/hooks/use-branding.ts` | 53 |

#### `frontend/src/hooks/useAdaptiveDebounce.ts/` (2 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `useAdaptiveDebounceWithDebug` | function | `frontend/src/hooks/useAdaptiveDebounce.ts` | 103 |
| `createResultAwareDelay` | function | `frontend/src/hooks/useAdaptiveDebounce.ts` | 163 |

#### `frontend/src/hooks/useChartColors.ts/` (2 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `ChartColorPalette` | const | `frontend/src/hooks/useChartColors.ts` | 8 |
| `useChartPrimaryColors` | function | `frontend/src/hooks/useChartColors.ts` | 140 |

#### `frontend/src/hooks/useComplianceApi.ts/` (4 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `useADACompliance` | function | `frontend/src/hooks/useComplianceApi.ts` | 57 |
| `useUpdateADACompliance` | function | `frontend/src/hooks/useComplianceApi.ts` | 67 |
| `usePolicyReviews` | function | `frontend/src/hooks/useComplianceApi.ts` | 334 |
| `useCreatePolicyReview` | function | `frontend/src/hooks/useComplianceApi.ts` | 344 |

#### `frontend/src/hooks/useConfirmedAction.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `ConfirmationDialogProps` | type | `frontend/src/hooks/useConfirmedAction.tsx` | 127 |

#### `frontend/src/hooks/useDashboardMetrics.ts/` (3 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `useCirculationSnapshot` | const | `frontend/src/hooks/useDashboardMetrics.ts` | 26 |
| `useCollectionHealth` | const | `frontend/src/hooks/useDashboardMetrics.ts` | 104 |
| `useWaiveFine` | const | `frontend/src/hooks/useDashboardMetrics.ts` | 149 |

#### `frontend/src/hooks/useDashboardWebSocket.ts/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `UseDashboardWebSocketOptions` | type | `frontend/src/hooks/useDashboardWebSocket.ts` | 17 |

#### `frontend/src/hooks/useDyslexicDesign.ts/` (2 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `useDyslexicDesign` | function | `frontend/src/hooks/useDyslexicDesign.ts` | 99 |
| `dyslexicTextClasses` | function | `frontend/src/hooks/useDyslexicDesign.ts` | 201 |

#### `frontend/src/hooks/useEventPersonalization.ts/` (2 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `EventPersonalizationState` | type | `frontend/src/hooks/useEventPersonalization.ts` | 32 |
| `UseEventPersonalizationReturn` | type | `frontend/src/hooks/useEventPersonalization.ts` | 289 |

#### `frontend/src/hooks/useFetchData.ts/` (3 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `UseFetchDataOptions` | type | `frontend/src/hooks/useFetchData.ts` | 15 |
| `UseFetchDataReturn` | type | `frontend/src/hooks/useFetchData.ts` | 22 |
| `useFetchData` | function | `frontend/src/hooks/useFetchData.ts` | 35 |

#### `frontend/src/hooks/useFocusTimer.ts/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `useFocusTimer` | function | `frontend/src/hooks/useFocusTimer.ts` | 12 |

#### `frontend/src/hooks/useFocusTrap.ts/` (3 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `FocusTrapOptions` | type | `frontend/src/hooks/useFocusTrap.ts` | 50 |
| `useRestoreFocus` | function | `frontend/src/hooks/useFocusTrap.ts` | 308 |
| `useFocusManagement` | function | `frontend/src/hooks/useFocusTrap.ts` | 336 |

#### `frontend/src/hooks/useFormModal.ts/` (2 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `UseFormModalOptions` | type | `frontend/src/hooks/useFormModal.ts` | 19 |
| `UseFormModalReturn` | type | `frontend/src/hooks/useFormModal.ts` | 28 |

#### `frontend/src/hooks/useGlossaryTerms.ts/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `GlossaryTerm` | type | `frontend/src/hooks/useGlossaryTerms.ts` | 2 |

#### `frontend/src/hooks/useInventoryScanner.ts/` (2 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `ScanStatus` | type | `frontend/src/hooks/useInventoryScanner.ts` | 16 |
| `ScannerStats` | type | `frontend/src/hooks/useInventoryScanner.ts` | 40 |

#### `frontend/src/hooks/useKeyboardNavigation.ts/` (6 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `UseRovingTabindexOptions` | type | `frontend/src/hooks/useKeyboardNavigation.ts` | 47 |
| `useRovingTabindex` | function | `frontend/src/hooks/useKeyboardNavigation.ts` | 64 |
| `UseKeyboardShortcutOptions` | type | `frontend/src/hooks/useKeyboardNavigation.ts` | 219 |
| `useSkipLinks` | function | `frontend/src/hooks/useKeyboardNavigation.ts` | 332 |
| `useEscapeKey` | function | `frontend/src/hooks/useKeyboardNavigation.ts` | 365 |
| `useFocusVisible` | function | `frontend/src/hooks/useKeyboardNavigation.ts` | 401 |

#### `frontend/src/hooks/useKeyboardShortcuts.ts/` (2 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `useKeyboardShortcuts` | function | `frontend/src/hooks/useKeyboardShortcuts.ts` | 12 |
| `useCustomShortcut` | function | `frontend/src/hooks/useKeyboardShortcuts.ts` | 37 |

#### `frontend/src/hooks/useLazyLoad.ts/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `useLazyHook` | function | `frontend/src/hooks/useLazyLoad.ts` | 21 |

#### `frontend/src/hooks/useLibraryEvents.ts/` (2 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `UseLibraryEventsOptions` | type | `frontend/src/hooks/useLibraryEvents.ts` | 33 |
| `UseLibraryEventsReturn` | type | `frontend/src/hooks/useLibraryEvents.ts` | 52 |

#### `frontend/src/hooks/useNavigation.ts/` (3 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `NavigationItem` | type | `frontend/src/hooks/useNavigation.ts` | 11 |
| `NavigationSection` | type | `frontend/src/hooks/useNavigation.ts` | 22 |
| `useNavigationStructure` | function | `frontend/src/hooks/useNavigation.ts` | 239 |

#### `frontend/src/hooks/useNeurodivergentUX.ts/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `NeurodivergentUXHelpers` | type | `frontend/src/hooks/useNeurodivergentUX.ts` | 26 |

#### `frontend/src/hooks/useOfflineCheckout.ts/` (2 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `UseOfflineCheckoutReturn` | type | `frontend/src/hooks/useOfflineCheckout.ts` | 30 |
| `useOfflineCheckout` | function | `frontend/src/hooks/useOfflineCheckout.ts` | 57 |

#### `frontend/src/hooks/useOfflineMode.ts/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `useOfflineMode` | function | `frontend/src/hooks/useOfflineMode.ts` | 24 |

#### `frontend/src/hooks/usePatronAutoSave.ts/` (3 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `UsePatronAutoSaveOptions` | type | `frontend/src/hooks/usePatronAutoSave.ts` | 32 |
| `UsePatronAutoSaveReturn` | type | `frontend/src/hooks/usePatronAutoSave.ts` | 38 |
| `usePatronAutoSave` | function | `frontend/src/hooks/usePatronAutoSave.ts` | 127 |

#### `frontend/src/hooks/usePatronKeyboardShortcuts.ts/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `KeyboardShortcutsConfig` | type | `frontend/src/hooks/usePatronKeyboardShortcuts.ts` | 20 |

#### `frontend/src/hooks/usePrefetch.ts/` (2 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `usePrefetch` | function | `frontend/src/hooks/usePrefetch.ts` | 78 |
| `useCatalogPrefetch` | function | `frontend/src/hooks/usePrefetch.ts` | 174 |

#### `frontend/src/hooks/usePrintQueue.ts/` (2 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `UsePrintQueueOptions` | type | `frontend/src/hooks/usePrintQueue.ts` | 32 |
| `UsePrintQueueReturn` | type | `frontend/src/hooks/usePrintQueue.ts` | 41 |

#### `frontend/src/hooks/usePrinterPreferences.ts/` (2 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `UsePrinterPreferencesReturn` | type | `frontend/src/hooks/usePrinterPreferences.ts` | 25 |
| `usePrinterPreferences` | function | `frontend/src/hooks/usePrinterPreferences.ts` | 84 |

#### `frontend/src/hooks/useRealtimeQuery.ts/` (8 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `RealtimeChannel` | type | `frontend/src/hooks/useRealtimeQuery.ts` | 21 |
| `UseRealtimeQueryOptions` | type | `frontend/src/hooks/useRealtimeQuery.ts` | 32 |
| `UseRealtimeQueryReturn` | type | `frontend/src/hooks/useRealtimeQuery.ts` | 43 |
| `useRealtimeQuery` | function | `frontend/src/hooks/useRealtimeQuery.ts` | 63 |
| `holdsChannel` | function | `frontend/src/hooks/useRealtimeQuery.ts` | 167 |
| `checkoutsChannel` | function | `frontend/src/hooks/useRealtimeQuery.ts` | 181 |
| `messagesChannel` | function | `frontend/src/hooks/useRealtimeQuery.ts` | 194 |
| `staffCirculationChannel` | function | `frontend/src/hooks/useRealtimeQuery.ts` | 208 |

#### `frontend/src/hooks/useReceiving.ts/` (3 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `POItemForReceiving` | type | `frontend/src/hooks/useReceiving.ts` | 32 |
| `ReceivingItem` | type | `frontend/src/hooks/useReceiving.ts` | 59 |
| `useReceiving` | function | `frontend/src/hooks/useReceiving.ts` | 90 |

#### `frontend/src/hooks/useRecentPatrons.ts/` (2 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `UseRecentPatronsReturn` | type | `frontend/src/hooks/useRecentPatrons.ts` | 50 |
| `useRecentPatrons` | function | `frontend/src/hooks/useRecentPatrons.ts` | 111 |

#### `frontend/src/hooks/useRecentSearches.ts/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `UseRecentSearchesReturn` | type | `frontend/src/hooks/useRecentSearches.ts` | 22 |

#### `frontend/src/hooks/useReconnectingWebSocket.ts/` (2 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `UseReconnectingWebSocketOptions` | type | `frontend/src/hooks/useReconnectingWebSocket.ts` | 35 |
| `UseReconnectingWebSocketReturn` | type | `frontend/src/hooks/useReconnectingWebSocket.ts` | 60 |

#### `frontend/src/hooks/useSecurity.ts/` (2 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `PasswordFormData` | type | `frontend/src/hooks/useSecurity.ts` | 64 |
| `validatePasswordChange` | function | `frontend/src/hooks/useSecurity.ts` | 73 |

#### `frontend/src/hooks/useSystemAutoSave.ts/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `useSystemAutoSave` | function | `frontend/src/hooks/useSystemAutoSave.ts` | 32 |

#### `frontend/src/hooks/useUndoManager.ts/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `useUndoManager` | function | `frontend/src/hooks/useUndoManager.ts` | 42 |

#### `frontend/src/hooks/useWebVitals.ts/` (5 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `WebVitalsRating` | type | `frontend/src/hooks/useWebVitals.ts` | 25 |
| `useWebVitals` | function | `frontend/src/hooks/useWebVitals.ts` | 55 |
| `reportWebVitals` | function | `frontend/src/hooks/useWebVitals.ts` | 184 |
| `useRenderTiming` | function | `frontend/src/hooks/useWebVitals.ts` | 205 |
| `useRouteTransitionTiming` | function | `frontend/src/hooks/useWebVitals.ts` | 228 |

#### `frontend/src/i18n/localization.ts/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `parseLocalizedDate` | function | `frontend/src/i18n/localization.ts` | 195 |

#### `frontend/src/lib/api-client.ts/` (6 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `RequestOptions` | type | `frontend/src/lib/api-client.ts` | 22 |
| `isNetworkError` | function | `frontend/src/lib/api-client.ts` | 334 |
| `isAuthError` | function | `frontend/src/lib/api-client.ts` | 347 |
| `isServerError` | function | `frontend/src/lib/api-client.ts` | 355 |
| `hasErrorMessage` | function | `frontend/src/lib/api-client.ts` | 397 |
| `getRetryDelay` | function | `frontend/src/lib/api-client.ts` | 446 |

#### `frontend/src/lib/neurodivergent-presets.ts/` (10 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `DEFAULT_EXECUTIVE_FUNCTION` | const | `frontend/src/lib/neurodivergent-presets.ts` | 19 |
| `DEFAULT_SENSORY` | const | `frontend/src/lib/neurodivergent-presets.ts` | 27 |
| `DEFAULT_FOCUS` | const | `frontend/src/lib/neurodivergent-presets.ts` | 42 |
| `DEFAULT_PROCESSING` | const | `frontend/src/lib/neurodivergent-presets.ts` | 51 |
| `DEFAULT_ANXIETY` | const | `frontend/src/lib/neurodivergent-presets.ts` | 60 |
| `DEFAULT_CONTROL` | const | `frontend/src/lib/neurodivergent-presets.ts` | 70 |
| `DEFAULT_INTEREST` | const | `frontend/src/lib/neurodivergent-presets.ts` | 79 |
| `DEFAULT_PRACTICAL` | const | `frontend/src/lib/neurodivergent-presets.ts` | 87 |
| `getPreset` | function | `frontend/src/lib/neurodivergent-presets.ts` | 395 |
| `detectCurrentPreset` | function | `frontend/src/lib/neurodivergent-presets.ts` | 436 |

#### `frontend/src/lib/offlineCheckoutQueue.ts/` (2 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `OfflineOperationType` | type | `frontend/src/lib/offlineCheckoutQueue.ts` | 19 |
| `getAllOperations` | function | `frontend/src/lib/offlineCheckoutQueue.ts` | 185 |

#### `frontend/src/pages/AdminMaterialCostsPage.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `AdminMaterialCostsPage` | default | `frontend/src/pages/AdminMaterialCostsPage.tsx` | 70 |

#### `frontend/src/pages/AuditReadiness.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `AuditReadiness` | default | `frontend/src/pages/AuditReadiness.tsx` | 32 |

#### `frontend/src/pages/ClosureManagementPage.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `ClosureManagementPage` | const | `frontend/src/pages/ClosureManagementPage.tsx` | 42 |

#### `frontend/src/pages/ComplianceAlerts.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `ComplianceAlerts` | default | `frontend/src/pages/ComplianceAlerts.tsx` | 44 |

#### `frontend/src/pages/ComputerReservationPage.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `ComputerReservationPage` | function | `frontend/src/pages/ComputerReservationPage.tsx` | 9 |

#### `frontend/src/pages/FairSchedulingDashboard.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `FairSchedulingDashboardPage` | default | `frontend/src/pages/FairSchedulingDashboard.tsx` | 151 |

#### `frontend/src/pages/ImmigrantServicesPage.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `ImmigrantServicesPage` | default | `frontend/src/pages/ImmigrantServicesPage.tsx` | 112 |

#### `frontend/src/pages/InsuranceManagement.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `InsuranceManagement` | default | `frontend/src/pages/InsuranceManagement.tsx` | 52 |

#### `frontend/src/pages/ItemIssuesUnifiedPage.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `ItemIssuesUnifiedPage` | default | `frontend/src/pages/ItemIssuesUnifiedPage.tsx` | 30 |

#### `frontend/src/pages/LearnPage.tsx/` (2 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `getRecentlyViewed` | const | `frontend/src/pages/LearnPage.tsx` | 63 |
| `getLastLesson` | const | `frontend/src/pages/LearnPage.tsx` | 80 |

#### `frontend/src/pages/LiabilityIncidents.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `LiabilityIncidents` | default | `frontend/src/pages/LiabilityIncidents.tsx` | 50 |

#### `frontend/src/pages/PanicAlertPreferencesPage.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `PanicAlertPreferencesPage` | const | `frontend/src/pages/PanicAlertPreferencesPage.tsx` | 26 |

#### `frontend/src/pages/PanicAlertStatisticsPage.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `PanicAlertStatisticsPage` | const | `frontend/src/pages/PanicAlertStatisticsPage.tsx` | 35 |

#### `frontend/src/pages/PerfectionismAntidotesPage.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `PerfectionismAntidotesPage` | default | `frontend/src/pages/PerfectionismAntidotesPage.tsx` | 24 |

#### `frontend/src/pages/PersonalizationSettingsPage.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `PersonalizationSettingsPage` | default | `frontend/src/pages/PersonalizationSettingsPage.tsx` | 18 |

#### `frontend/src/pages/PrintReleaseStationPage.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `PrintReleaseStationPage` | default | `frontend/src/pages/PrintReleaseStationPage.tsx` | 23 |

#### `frontend/src/pages/PrintSubmissionPage.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `PrintSubmissionPage` | default | `frontend/src/pages/PrintSubmissionPage.tsx` | 18 |

#### `frontend/src/pages/SafetyInspections.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `SafetyInspections` | default | `frontend/src/pages/SafetyInspections.tsx` | 46 |

#### `frontend/src/pages/StaffBulkImportPage.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `StaffBulkImportPage` | default | `frontend/src/pages/StaffBulkImportPage.tsx` | 48 |

#### `frontend/src/pages/StaffCertifications.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `StaffCertifications` | default | `frontend/src/pages/StaffCertifications.tsx` | 41 |

#### `frontend/src/pages/StaffClaimsReturnedPage.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `StaffClaimsReturnedPage` | default | `frontend/src/pages/StaffClaimsReturnedPage.tsx` | 490 |

#### `frontend/src/pages/StaffComputerManagementPage.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `StaffComputerManagementPage` | function | `frontend/src/pages/StaffComputerManagementPage.tsx` | 9 |

#### `frontend/src/pages/StaffHomeDeliveryPage.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `StaffHomeDeliveryPage` | default | `frontend/src/pages/StaffHomeDeliveryPage.tsx` | 41 |

#### `frontend/src/pages/StaffOnboardingPage.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `StaffOnboardingPage` | default | `frontend/src/pages/StaffOnboardingPage.tsx` | 36 |

#### `frontend/src/pages/StaffPositivityHubPage.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `summarizePositivity` | function | `frontend/src/pages/StaffPositivityHubPage.tsx` | 31 |

#### `frontend/src/pages/StaffPrintManagementPage.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `StaffPrintManagementPage` | default | `frontend/src/pages/StaffPrintManagementPage.tsx` | 31 |

#### `frontend/src/pages/StaffPrintNoticesPage.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `StaffPrintNoticesPage` | default | `frontend/src/pages/StaffPrintNoticesPage.tsx` | 71 |

#### `frontend/src/pages/StaffTechBookingPage.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `StaffTechBookingPage` | function | `frontend/src/pages/StaffTechBookingPage.tsx` | 50 |

#### `frontend/src/pages/TechBookingPage.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `TechBookingPage` | function | `frontend/src/pages/TechBookingPage.tsx` | 49 |

#### `frontend/src/pages/WalkInRoomManagementPage.tsx/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `WalkInRoomManagementPage` | default | `frontend/src/pages/WalkInRoomManagementPage.tsx` | 23 |

#### `frontend/src/pages/ai-tools/` (2 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `AskErnieDemo` | default | `frontend/src/pages/ai-tools/components/AskErnieDemo.tsx` | 13 |
| `ReadingMood` | type | `frontend/src/pages/ai-tools/data/ai-tools-data.ts` | 75 |

#### `frontend/src/pages/catalog/` (3 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `BrowseReadingOrdersPage` | default | `frontend/src/pages/catalog/BrowseReadingOrdersPage.tsx` | 26 |
| `BrowseSeriesPage` | default | `frontend/src/pages/catalog/BrowseSeriesPage.tsx` | 27 |
| `BrowseStoryArcsPage` | default | `frontend/src/pages/catalog/BrowseStoryArcsPage.tsx` | 21 |

#### `frontend/src/pages/literacy/` (2 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `LearnerDashboardPage` | const | `frontend/src/pages/literacy/LearnerDashboardPage.tsx` | 57 |
| `TutorDashboardPage` | const | `frontend/src/pages/literacy/TutorDashboardPage.tsx` | 43 |

#### `frontend/src/pages/staff/` (30 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `UseBookDropExceptionsReturn` | type | `frontend/src/pages/staff/book-drops/hooks/useBookDropExceptions.ts` | 10 |
| `StaffCatalogPage` | default | `frontend/src/pages/staff/catalog-management/StaffCatalogPage.tsx` | 10 |
| `MergeHistoryPanel` | function | `frontend/src/pages/staff/patrons/components/MergeHistoryPanel.tsx` | 16 |
| `PasswordHistoryPanel` | function | `frontend/src/pages/staff/patrons/components/PasswordHistoryPanel.tsx` | 11 |
| `PrivacyConsentBadge` | function | `frontend/src/pages/staff/patrons/components/PrivacyConsentBadge.tsx` | 19 |
| `PatronSearchState` | type | `frontend/src/pages/staff/patrons/types.ts` | 64 |
| `SelectedPatronState` | type | `frontend/src/pages/staff/patrons/types.ts` | 74 |
| `BulkOperationsState` | type | `frontend/src/pages/staff/patrons/types.ts` | 83 |
| `StatisticsState` | type | `frontend/src/pages/staff/patrons/types.ts` | 89 |
| `FinesManagementState` | type | `frontend/src/pages/staff/patrons/types.ts` | 96 |
| `CommunicationState` | type | `frontend/src/pages/staff/patrons/types.ts` | 118 |
| `PatronMergeState` | type | `frontend/src/pages/staff/patrons/types.ts` | 138 |
| `LibraryCardPrintingState` | type | `frontend/src/pages/staff/patrons/types.ts` | 160 |
| `EstateManagementState` | type | `frontend/src/pages/staff/patrons/types.ts` | 170 |
| `AccountSettingsState` | type | `frontend/src/pages/staff/patrons/types.ts` | 188 |
| `PatronDeletionState` | const | `frontend/src/pages/staff/patrons/types.ts` | 196 |
| `PhotoUploadState` | type | `frontend/src/pages/staff/patrons/types.ts` | 206 |
| `ActivityTimelineState` | type | `frontend/src/pages/staff/patrons/types.ts` | 211 |
| `FamilyAccountsState` | type | `frontend/src/pages/staff/patrons/types.ts` | 218 |
| `executeBulkBlock` | function | `frontend/src/pages/staff/patrons/utils/bulkOperationHandlers.ts` | 13 |
| `executeBulkUnblock` | function | `frontend/src/pages/staff/patrons/utils/bulkOperationHandlers.ts` | 37 |
| `executeBulkWaiveFines` | function | `frontend/src/pages/staff/patrons/utils/bulkOperationHandlers.ts` | 60 |
| `executeBulkExport` | function | `frontend/src/pages/staff/patrons/utils/bulkOperationHandlers.ts` | 85 |
| `getAtRiskPatronIds` | function | `frontend/src/pages/staff/patrons/utils/patronFilters.ts` | 8 |
| `filterPatronsByAlertStatus` | function | `frontend/src/pages/staff/patrons/utils/patronFilters.ts` | 25 |
| `filterPatronsBySearch` | function | `frontend/src/pages/staff/patrons/utils/patronFilters.ts` | 46 |
| `applyAllFilters` | function | `frontend/src/pages/staff/patrons/utils/patronFilters.ts` | 63 |
| `getFineTypeLabel` | function | `frontend/src/pages/staff/patrons/utils/patronFormatters.ts` | 7 |
| `getPaymentMethodLabel` | function | `frontend/src/pages/staff/patrons/utils/patronFormatters.ts` | 22 |
| `StaffDirectoryPage` | default | `frontend/src/pages/staff/staff-directory/StaffDirectoryPage.tsx` | 10 |

#### `frontend/src/pages/staff-patrons/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `PatronSearchFilters` | function | `frontend/src/pages/staff-patrons/PatronSearchFilters.tsx` | 15 |

#### `frontend/src/routes/routeMap.ts/` (2 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `ROUTE_MODULE_MAP` | const | `frontend/src/routes/routeMap.ts` | 1 |
| `ROUTE_MODULES` | const | `frontend/src/routes/routeMap.ts` | 25 |

#### `frontend/src/services/dashboardApi.ts/` (5 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `OverdueItemDetail` | type | `frontend/src/services/dashboardApi.ts` | 19 |
| `ThemeMetric` | type | `frontend/src/services/dashboardApi.ts` | 60 |
| `HealthComponent` | type | `frontend/src/services/dashboardApi.ts` | 83 |
| `SystemAlert` | type | `frontend/src/services/dashboardApi.ts` | 95 |
| `QuickActionRequest` | type | `frontend/src/services/dashboardApi.ts` | 157 |

#### `frontend/src/services/staff-search-service.ts/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `StaffSearchService` | component | `frontend/src/services/staff-search-service.ts` | 21 |

#### `frontend/src/theme/colors.ts/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `themeColors` | const | `frontend/src/theme/colors.ts` | 6 |

#### `frontend/src/theme/design-tokens.ts/` (7 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `ALLOWED_COLOR_FAMILIES` | const | `frontend/src/theme/design-tokens.ts` | 66 |
| `BANNED_COLOR_FAMILIES` | const | `frontend/src/theme/design-tokens.ts` | 108 |
| `ALLOWED_RADII` | const | `frontend/src/theme/design-tokens.ts` | 116 |
| `BANNED_RADII` | const | `frontend/src/theme/design-tokens.ts` | 124 |
| `ALLOWED_SHADOWS` | const | `frontend/src/theme/design-tokens.ts` | 130 |
| `BANNED_SHADOWS` | const | `frontend/src/theme/design-tokens.ts` | 137 |
| `TOKEN_MIGRATIONS` | const | `frontend/src/theme/design-tokens.ts` | 144 |

#### `frontend/src/types/compliance.ts/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `ComplianceStatusCard` | type | `frontend/src/types/compliance.ts` | 30 |

#### `frontend/src/types/computer.ts/` (7 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `ComputerStatus` | type | `frontend/src/types/computer.ts` | 4 |
| `ExtensionStatus` | type | `frontend/src/types/computer.ts` | 7 |
| `ComputerReservation` | type | `frontend/src/types/computer.ts` | 41 |
| `GuestPass` | type | `frontend/src/types/computer.ts` | 88 |
| `ComputerWaitlist` | type | `frontend/src/types/computer.ts` | 108 |
| `SessionExtensionRequest` | type | `frontend/src/types/computer.ts` | 124 |
| `ComputerUsageStats` | type | `frontend/src/types/computer.ts` | 138 |

#### `frontend/src/types/modal.ts/` (9 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `BaseModalProps` | type | `frontend/src/types/modal.ts` | 9 |
| `EditModalProps` | type | `frontend/src/types/modal.ts` | 39 |
| `CreateModalProps` | type | `frontend/src/types/modal.ts` | 51 |
| `ConfirmationModalProps` | type | `frontend/src/types/modal.ts` | 63 |
| `DetailModalProps` | type | `frontend/src/types/modal.ts` | 90 |
| `SearchSelectModalProps` | type | `frontend/src/types/modal.ts` | 108 |
| `WizardModalProps` | type | `frontend/src/types/modal.ts` | 129 |
| `ModalConfig` | type | `frontend/src/types/modal.ts` | 155 |
| `UseModalReturn` | type | `frontend/src/types/modal.ts` | 175 |

#### `frontend/src/types/neurodivergent-settings.ts/` (2 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `QuickSetting` | type | `frontend/src/types/neurodivergent-settings.ts` | 165 |
| `DEFAULT_QUICK_SETTINGS` | const | `frontend/src/types/neurodivergent-settings.ts` | 173 |

#### `frontend/src/types/professional-judgment.ts/` (37 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `OverrideCategory` | type | `frontend/src/types/professional-judgment.ts` | 15 |
| `OverrideStatus` | type | `frontend/src/types/professional-judgment.ts` | 17 |
| `ExceptionOutcome` | type | `frontend/src/types/professional-judgment.ts` | 19 |
| `CommitteeStatus` | type | `frontend/src/types/professional-judgment.ts` | 21 |
| `CommitteeMemberRole` | type | `frontend/src/types/professional-judgment.ts` | 23 |
| `MembershipStatus` | type | `frontend/src/types/professional-judgment.ts` | 25 |
| `ProjectStatus` | type | `frontend/src/types/professional-judgment.ts` | 27 |
| `PolicyFeedbackType` | type | `frontend/src/types/professional-judgment.ts` | 29 |
| `PolicyFeedbackStatus` | type | `frontend/src/types/professional-judgment.ts` | 31 |
| `ExpertiseLevel` | type | `frontend/src/types/professional-judgment.ts` | 33 |
| `DevelopmentCategory` | type | `frontend/src/types/professional-judgment.ts` | 35 |
| `DevelopmentActivityType` | type | `frontend/src/types/professional-judgment.ts` | 37 |
| `RecognitionType` | type | `frontend/src/types/professional-judgment.ts` | 39 |
| `PolicyOverride` | type | `frontend/src/types/professional-judgment.ts` | 43 |
| `PolicyOverrideCreate` | type | `frontend/src/types/professional-judgment.ts` | 66 |
| `PolicyOverrideUpdate` | type | `frontend/src/types/professional-judgment.ts` | 76 |
| `PolicyOverrideListItem` | type | `frontend/src/types/professional-judgment.ts` | 83 |
| `StaffProject` | type | `frontend/src/types/professional-judgment.ts` | 149 |
| `StaffProjectCreate` | type | `frontend/src/types/professional-judgment.ts` | 177 |
| `StaffProjectUpdate` | type | `frontend/src/types/professional-judgment.ts` | 190 |
| `StaffProjectApproval` | type | `frontend/src/types/professional-judgment.ts` | 203 |
| `StaffProjectListItem` | type | `frontend/src/types/professional-judgment.ts` | 209 |
| `PolicyFeedback` | type | `frontend/src/types/professional-judgment.ts` | 221 |
| `PolicyFeedbackCreate` | type | `frontend/src/types/professional-judgment.ts` | 243 |
| `PolicyFeedbackReview` | type | `frontend/src/types/professional-judgment.ts` | 254 |
| `PolicyFeedbackListItem` | type | `frontend/src/types/professional-judgment.ts` | 261 |
| `StaffExpertise` | type | `frontend/src/types/professional-judgment.ts` | 274 |
| `StaffExpertiseCreate` | type | `frontend/src/types/professional-judgment.ts` | 291 |
| `StaffExpertiseUpdate` | type | `frontend/src/types/professional-judgment.ts` | 303 |
| `ExpertiseRecognition` | type | `frontend/src/types/professional-judgment.ts` | 314 |
| `ExpertiseRecognitionCreate` | type | `frontend/src/types/professional-judgment.ts` | 329 |
| `ProfessionalDevelopmentPlan` | type | `frontend/src/types/professional-judgment.ts` | 342 |
| `ProfessionalDevelopmentPlanCreate` | type | `frontend/src/types/professional-judgment.ts` | 360 |
| `ProfessionalDevelopmentPlanUpdate` | type | `frontend/src/types/professional-judgment.ts` | 369 |
| `DevelopmentActivity` | type | `frontend/src/types/professional-judgment.ts` | 378 |
| `DevelopmentActivityCreate` | type | `frontend/src/types/professional-judgment.ts` | 401 |
| `DevelopmentActivityUpdate` | type | `frontend/src/types/professional-judgment.ts` | 415 |

#### `frontend/src/types/undo-actions.ts/` (6 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `UndoActionState` | type | `frontend/src/types/undo-actions.ts` | 25 |
| `UndoActionResult` | type | `frontend/src/types/undo-actions.ts` | 40 |
| `ConfirmableAction` | type | `frontend/src/types/undo-actions.ts` | 50 |
| `ConfirmationResult` | type | `frontend/src/types/undo-actions.ts` | 76 |
| `UndoConfirmationSettings` | type | `frontend/src/types/undo-actions.ts` | 138 |
| `UndoToastConfig` | type | `frontend/src/types/undo-actions.ts` | 148 |

#### `frontend/src/utils/authErrors.ts/` (3 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `AuthError` | component | `frontend/src/utils/authErrors.ts` | 10 |
| `getAuthErrorMessage` | function | `frontend/src/utils/authErrors.ts` | 24 |
| `getErrorMessageByCode` | function | `frontend/src/utils/authErrors.ts` | 70 |

#### `frontend/src/utils/authValidation.ts/` (2 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `validateLibraryCard` | function | `frontend/src/utils/authValidation.ts` | 64 |
| `validatePin` | function | `frontend/src/utils/authValidation.ts` | 80 |

#### `frontend/src/utils/calendarExport.ts/` (3 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `generateICalEvent` | function | `frontend/src/utils/calendarExport.ts` | 42 |
| `generateICalFeed` | function | `frontend/src/utils/calendarExport.ts` | 85 |
| `openCalendarService` | function | `frontend/src/utils/calendarExport.ts` | 220 |

#### `frontend/src/utils/focusStyles.ts/` (8 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `focusRing` | const | `frontend/src/utils/focusStyles.ts` | 17 |
| `focusStyles` | const | `frontend/src/utils/focusStyles.ts` | 43 |
| `getFocusRingClasses` | function | `frontend/src/utils/focusStyles.ts` | 75 |
| `focusUtils` | const | `frontend/src/utils/focusStyles.ts` | 99 |
| `focusVisibleClasses` | const | `frontend/src/utils/focusStyles.ts` | 156 |
| `scrollMargin` | const | `frontend/src/utils/focusStyles.ts` | 171 |
| `generateFocusRingVars` | function | `frontend/src/utils/focusStyles.ts` | 185 |
| `skipLinkStyles` | const | `frontend/src/utils/focusStyles.ts` | 196 |

#### `frontend/src/utils/formValidation.ts/` (4 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `validateFutureDate` | function | `frontend/src/utils/formValidation.ts` | 134 |
| `validateNumberRange` | function | `frontend/src/utils/formValidation.ts` | 175 |
| `validateFile` | function | `frontend/src/utils/formValidation.ts` | 197 |
| `validateCheckbox` | function | `frontend/src/utils/formValidation.ts` | 234 |

#### `frontend/src/utils/helpers.ts/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `truncateText` | function | `frontend/src/utils/helpers.ts` | 48 |

#### `frontend/src/utils/icons.tsx/` (7 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `lifecycleEventIcons` | const | `frontend/src/utils/icons.tsx` | 55 |
| `themeIcons` | const | `frontend/src/utils/icons.tsx` | 87 |
| `miscIcons` | const | `frontend/src/utils/icons.tsx` | 106 |
| `agentEmojiIcons` | const | `frontend/src/utils/icons.tsx` | 123 |
| `getLifecycleIcon` | function | `frontend/src/utils/icons.tsx` | 137 |
| `getProgramTypeIcon` | function | `frontend/src/utils/icons.tsx` | 153 |
| `renderStars` | function | `frontend/src/utils/icons.tsx` | 161 |

#### `frontend/src/utils/imageOptimization.ts/` (6 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `getImageSizeHints` | function | `frontend/src/utils/imageOptimization.ts` | 86 |
| `generatePictureSources` | function | `frontend/src/utils/imageOptimization.ts` | 106 |
| `getImageLoadingStrategy` | function | `frontend/src/utils/imageOptimization.ts` | 122 |
| `preloadImage` | function | `frontend/src/utils/imageOptimization.ts` | 129 |
| `prefetchImages` | function | `frontend/src/utils/imageOptimization.ts` | 142 |
| `addCacheBuster` | function | `frontend/src/utils/imageOptimization.ts` | 157 |

#### `frontend/src/utils/inputLimits.ts/` (2 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `INPUT_LIMITS` | const | `frontend/src/utils/inputLimits.ts` | 5 |
| `YEAR_LIMITS` | const | `frontend/src/utils/inputLimits.ts` | 36 |

#### `frontend/src/utils/logger.ts/` (3 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `LogLevel` | function | `frontend/src/utils/logger.ts` | 10 |
| `initErrorReporting` | function | `frontend/src/utils/logger.ts` | 29 |
| `getErrorCounts` | function | `frontend/src/utils/logger.ts` | 61 |

#### `frontend/src/utils/performanceMonitor.ts/` (2 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `PerformanceMonitor` | component | `frontend/src/utils/performanceMonitor.ts` | 21 |
| `performanceMonitor` | const | `frontend/src/utils/performanceMonitor.ts` | 184 |

#### `frontend/src/utils/site-search-index.ts/` (3 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `StaticSiteSearchEntry` | type | `frontend/src/utils/site-search-index.ts` | 1 |
| `StaticSiteSearchResult` | type | `frontend/src/utils/site-search-index.ts` | 10 |
| `STATIC_SITE_SEARCH_INDEX` | const | `frontend/src/utils/site-search-index.ts` | 20 |

#### `frontend/src/utils/streamingFeature.ts/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `StreamingFeatureCarrier` | type | `frontend/src/utils/streamingFeature.ts` | 1 |

#### `frontend/src/utils/themeLoader.ts/` (5 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `applyTheme` | function | `frontend/src/utils/themeLoader.ts` | 83 |
| `preloadThemes` | function | `frontend/src/utils/themeLoader.ts` | 102 |
| `unloadTheme` | function | `frontend/src/utils/themeLoader.ts` | 118 |
| `isThemeLoaded` | function | `frontend/src/utils/themeLoader.ts` | 132 |
| `getLoadedThemes` | function | `frontend/src/utils/themeLoader.ts` | 141 |

#### `frontend/src/utils/toast-helpers.ts/` (4 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `toastWarning` | const | `frontend/src/utils/toast-helpers.ts` | 397 |
| `toastInfo` | const | `frontend/src/utils/toast-helpers.ts` | 443 |
| `toastLoading` | const | `frontend/src/utils/toast-helpers.ts` | 483 |
| `toastPromise` | function | `frontend/src/utils/toast-helpers.ts` | 538 |

#### `frontend/src/utils/toastNotifications.ts/` (4 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `notifyWarning` | function | `frontend/src/utils/toastNotifications.ts` | 185 |
| `notifyInfo` | function | `frontend/src/utils/toastNotifications.ts` | 197 |
| `notifyLoading` | function | `frontend/src/utils/toastNotifications.ts` | 209 |
| `updateToast` | function | `frontend/src/utils/toastNotifications.ts` | 227 |

#### `frontend/src/utils/validation.ts/` (1 exports)

| Export | Kind | File | Line |
|--------|------|------|------|
| `ValidationRules` | type | `frontend/src/utils/validation.ts` | 97 |

---

## 3. Potentially Unused Database Columns

**1170 columns** in SQLAlchemy models are not referenced in queries or schemas.

> **Caution:** These columns may be accessed via relationships, dynamic attribute access,
> or serialization (e.g., `model_dump()`). Verify before removing or deprecating.

| Model | Column | Type | File | Line |
|-------|--------|------|------|------|
| `ADACompliance` | `assessment_provider` | String | `backend/app/models/compliance_tracking.py` | 164 |
| `ADACompliance` | `accessible_catalog` | Boolean | `backend/app/models/compliance_tracking.py` | 176 |
| `ADACompliance` | `identified_gaps` | JSONB | `backend/app/models/compliance_tracking.py` | 179 |
| `ADACompliance` | `remediation_in_progress` | Boolean | `backend/app/models/compliance_tracking.py` | 180 |
| `ADACompliance` | `remediation_budget` | Float | `backend/app/models/compliance_tracking.py` | 181 |
| `ADACompliance` | `ada_coordinator_id` | Integer | `backend/app/models/compliance_tracking.py` | 184 |
| `ADACompliance` | `ada_policy_document` | String | `backend/app/models/compliance_tracking.py` | 185 |
| `ADACompliance` | `accessibility_statement` | Text | `backend/app/models/compliance_tracking.py` | 186 |
| `AEDLocation` | `battery_installed` | DateTime | `backend/app/models/emergency_alert.py` | 216 |
| `AEDLocation` | `pads_installed` | DateTime | `backend/app/models/emergency_alert.py` | 217 |
| `AgendaItem` | `parent_item_id` | Integer | `backend/app/models/board/agenda.py` | 12 |
| `AgentAnalytics` | `total_conversations` | Integer | `backend/app/models/ai_agents.py` | 156 |
| `AgentAnalytics` | `positive_feedback_count` | Integer | `backend/app/models/ai_agents.py` | 160 |
| `AgentAnalytics` | `negative_feedback_count` | Integer | `backend/app/models/ai_agents.py` | 161 |
| `AgentAnalytics` | `top_intents` | JSONB | `backend/app/models/ai_agents.py` | 165 |
| `AgentConversation` | `conversation_context` | JSONB | `backend/app/models/ai_agents.py` | 98 |
| `AgentKnowledgeBase` | `applicable_to_agents` | JSONB | `backend/app/models/ai_agents.py` | 128 |
| `AgentKnowledgeBase` | `last_verified` | DateTime | `backend/app/models/ai_agents.py` | 137 |
| `AgreementAmendment` | `amendment_number` | Integer | `backend/app/models/partner_collaboration.py` | 625 |
| `AgreementAmendment` | `changes_summary` | Text | `backend/app/models/partner_collaboration.py` | 628 |
| `AlarmSystemIntegration` | `arm_delay_seconds` | Integer | `backend/app/models/security_integration.py` | 223 |
| `AlarmSystemIntegration` | `disarm_code` | String | `backend/app/models/security_integration.py` | 224 |
| `AllClearAnnouncement` | `announced_via_intercom` | Boolean | `backend/app/models/threat_response.py` | 388 |
| `AllClearAnnouncement` | `announced_via_email` | Boolean | `backend/app/models/threat_response.py` | 389 |
| `AllClearAnnouncement` | `announced_via_sms` | Boolean | `backend/app/models/threat_response.py` | 390 |
| `AllClearAnnouncement` | `announced_via_app` | Boolean | `backend/app/models/threat_response.py` | 391 |
| `AllClearAnnouncement` | `staff_confirmed` | Integer | `backend/app/models/threat_response.py` | 394 |
| `AllClearAnnouncement` | `patrons_notified_count` | Integer | `backend/app/models/threat_response.py` | 395 |
| `AnnualReport` | `library_type` | String | `backend/app/models/annual_report.py` | 62 |
| `AnnualReport` | `validated_by_id` | Integer | `backend/app/models/annual_report.py` | 78 |
| `AnnualReport` | `state_submission_reference` | String | `backend/app/models/annual_report.py` | 82 |
| `AnnualReport` | `submission_feedback` | Text | `backend/app/models/annual_report.py` | 84 |
| `AnnualReport` | `avg_hold_wait_days` | Numeric | `backend/app/models/annual_report.py` | 99 |
| `AnnualReport` | `patrons_by_type` | JSONB | `backend/app/models/annual_report.py` | 128 |
| `AnnualReport` | `electronic_resources_cost` | Numeric | `backend/app/models/annual_report.py` | 150 |
| `AnnualReport` | `programs_by_audience` | JSONB | `backend/app/models/annual_report.py` | 163 |
| `AnnualReport` | `program_attendance_by_audience` | JSONB | `backend/app/models/annual_report.py` | 167 |
| `AnnualReport` | `total_hours_open_per_week` | Integer | `backend/app/models/annual_report.py` | 196 |
| `AnnualReport` | `has_bookmobile` | Boolean | `backend/app/models/annual_report.py` | 203 |
| `AnnualReport` | `bookmobile_hours_per_week` | Integer | `backend/app/models/annual_report.py` | 204 |
| `AnnualReport` | `facility_amenities` | JSONB | `backend/app/models/annual_report.py` | 207 |
| `AnnualReport` | `avg_reference_duration_minutes` | Numeric | `backend/app/models/annual_report.py` | 219 |
| `AnnualReport` | `public_computer_sessions_per_year` | Integer | `backend/app/models/annual_report.py` | 225 |
| `AnnualReport` | `technology_equipment` | JSONB | `backend/app/models/annual_report.py` | 230 |
| `AnnualReport` | `revenue_by_source` | JSONB | `backend/app/models/annual_report.py` | 241 |
| `AnnualReport` | `expenditure_by_category` | JSONB | `backend/app/models/annual_report.py` | 245 |
| `AnnualReport` | `personnel_expenditure` | Numeric | `backend/app/models/annual_report.py` | 249 |
| `AnnualReport` | `technology_expenditure` | Numeric | `backend/app/models/annual_report.py` | 251 |
| `AnnualReport` | `facility_expenditure` | Numeric | `backend/app/models/annual_report.py` | 252 |
| `AnnualReport` | `other_expenditure` | Numeric | `backend/app/models/annual_report.py` | 253 |
| `AnnualReport` | `revenue_per_capita` | Numeric | `backend/app/models/annual_report.py` | 257 |
| `AnnualReport` | `library_technician_fte` | Numeric | `backend/app/models/annual_report.py` | 264 |
| `AnnualReport` | `other_staff_fte` | Numeric | `backend/app/models/annual_report.py` | 265 |
| `AnnualReport` | `staff_by_role` | JSONB | `backend/app/models/annual_report.py` | 269 |
| `AnnualReport` | `unduplicated_service_population` | Integer | `backend/app/models/annual_report.py` | 276 |
| `AnnualReport` | `prior_year_total_expenditure` | Numeric | `backend/app/models/annual_report.py` | 285 |
| `AnnualReport` | `checkout_growth_percent` | Numeric | `backend/app/models/annual_report.py` | 288 |
| `AnnualReport` | `patron_growth_percent` | Numeric | `backend/app/models/annual_report.py` | 289 |
| `AnnualReport` | `visit_growth_percent` | Numeric | `backend/app/models/annual_report.py` | 290 |
| `AnnualReport` | `program_growth_percent` | Numeric | `backend/app/models/annual_report.py` | 291 |
| `AnnualReport` | `state_specific_fields` | JSONB | `backend/app/models/annual_report.py` | 298 |
| `AnnualReport` | `calculation_notes` | Text | `backend/app/models/annual_report.py` | 309 |
| `AnnualReport` | `excel_file_path` | String | `backend/app/models/annual_report.py` | 313 |
| `AnnualReport` | `xml_file_path` | String | `backend/app/models/annual_report.py` | 314 |
| `AnnualReport` | `last_modified_by_id` | Integer | `backend/app/models/annual_report.py` | 321 |
| `AnnualReportHistory` | `annual_report_id` | Integer | `backend/app/models/annual_report.py` | 378 |
| `AnnualReportValidationRule` | `rule_value` | String | `backend/app/models/annual_report.py` | 355 |
| `AnnualReportValidationRule` | `depends_on_field` | String | `backend/app/models/annual_report.py` | 359 |
| `AnnualReportValidationRule` | `depends_on_operator` | String | `backend/app/models/annual_report.py` | 360 |
| `AnnualReportValidationRule` | `depends_on_value` | String | `backend/app/models/annual_report.py` | 361 |
| `AppreciationRecord` | `occasion_date` | Date | `backend/app/models/volunteer.py` | 918 |
| `AppreciationRecord` | `public_announcement_date` | Date | `backend/app/models/volunteer.py` | 927 |
| `AppreciationRecord` | `gift_description` | Text | `backend/app/models/volunteer.py` | 930 |
| `AppreciationRecord` | `certificate_title` | String | `backend/app/models/volunteer.py` | 931 |
| `Assessment` | `randomize_questions` | Boolean | `backend/app/models/learning_platform_enhanced.py` | 414 |
| `Assessment` | `show_correct_answers` | Boolean | `backend/app/models/learning_platform_enhanced.py` | 415 |
| `Assessment` | `certificate_eligible` | Boolean | `backend/app/models/learning_platform_enhanced.py` | 424 |
| `Assessment` | `resources_allowed` | JSONB | `backend/app/models/learning_platform_enhanced.py` | 428 |
| `AssessmentAttempt` | `attempt_number` | Integer | `backend/app/models/learning_platform_enhanced.py` | 492 |
| `AssessmentAttempt` | `graded_by_id` | Integer | `backend/app/models/learning_platform_enhanced.py` | 512 |
| `AssessmentAttempt` | `graded_at` | DateTime | `backend/app/models/learning_platform_enhanced.py` | 513 |
| `AttendanceCheckIn` | `checked_in_by_id` | Integer | `backend/app/models/attendance.py` | 202 |
| `AttendanceCheckIn` | `survey_completed_at` | DateTime | `backend/app/models/attendance.py` | 230 |
| `AuditReadinessChecklist` | `checklist_created_date` | Date | `backend/app/models/compliance_tracking.py` | 728 |
| `AuditReadinessChecklist` | `items_in_progress` | Integer | `backend/app/models/compliance_tracking.py` | 736 |
| `AuditReadinessChecklist` | `items_not_ready` | Integer | `backend/app/models/compliance_tracking.py` | 737 |
| `AuditReadinessChecklist` | `staff_informed` | Boolean | `backend/app/models/compliance_tracking.py` | 745 |
| `AuditReadinessChecklist` | `resources_allocated` | Boolean | `backend/app/models/compliance_tracking.py` | 746 |
| `AuditReadinessChecklist` | `auditor_name` | String | `backend/app/models/compliance_tracking.py` | 749 |
| `AuditReadinessChecklist` | `auditor_company` | String | `backend/app/models/compliance_tracking.py` | 750 |
| `AuditReadinessChecklist` | `audit_start_date` | Date | `backend/app/models/compliance_tracking.py` | 751 |
| `AuditReadinessChecklist` | `audit_end_date` | Date | `backend/app/models/compliance_tracking.py` | 752 |
| `AuditReadinessChecklist` | `audit_findings` | Text | `backend/app/models/compliance_tracking.py` | 756 |
| `AuditReadinessChecklist` | `audit_report_file` | String | `backend/app/models/compliance_tracking.py` | 757 |
| `AuditReadinessChecklist` | `follow_up_items` | JSONB | `backend/app/models/compliance_tracking.py` | 760 |
| `AuditReadinessChecklist` | `follow_up_complete` | Boolean | `backend/app/models/compliance_tracking.py` | 761 |
| `AuthorityLink` | `cache_expires_at` | DateTime | `backend/app/models/bibframe.py` | 666 |
| `AutoGeneratedQuestion` | `discussion_guide_id` | Integer | `backend/app/models/book_club.py` | 205 |
| `AvailabilityPreference` | `max_hours_per_session` | Integer | `backend/app/models/volunteer.py` | 459 |
| `AvailabilityPreference` | `min_hours_per_session` | Float | `backend/app/models/volunteer.py` | 460 |
| `AvailabilityPreference` | `preferred_locations` | ARRAY | `backend/app/models/volunteer.py` | 463 |
| `AvailabilityPreference` | `willing_to_travel` | Boolean | `backend/app/models/volunteer.py` | 464 |
| `AvailabilityPreference` | `max_travel_distance_miles` | Integer | `backend/app/models/volunteer.py` | 465 |
| `AvailabilityPreference` | `prefers_recurring_shifts` | Boolean | `backend/app/models/volunteer.py` | 468 |
| `AvailabilityPreference` | `prefers_flexible_shifts` | Boolean | `backend/app/models/volunteer.py` | 469 |
| `BackgroundCheck` | `clearance_notes` | Text | `backend/app/models/volunteer.py` | 341 |
| `Badge` | `color_hex` | String | `backend/app/models/learning_platform_enhanced.py` | 537 |
| `BatchProcessingSession` | `was_abandoned` | Boolean | `backend/app/models/task_batching.py` | 171 |
| `BatchProcessingSession` | `abandon_reason` | Text | `backend/app/models/task_batching.py` | 172 |
| `BatchProcessingSession` | `extra_data` | JSON | `backend/app/models/task_batching.py` | 175 |
| `BoardDecisionLink` | `meeting_reference` | String | `backend/app/models/strategic.py` | 271 |
| `BoardDecisionLink` | `decision_type` | String | `backend/app/models/strategic.py` | 274 |
| `BoardDecisionLink` | `decision_summary` | Text | `backend/app/models/strategic.py` | 275 |
| `BoardDecisionLink` | `minutes_url` | String | `backend/app/models/strategic.py` | 279 |
| `BoardDocument` | `is_current_version` | Boolean | `backend/app/models/board/document.py` | 44 |
| `BoardDocument` | `previous_version_id` | Integer | `backend/app/models/board/document.py` | 45 |
| `BoardDocument` | `is_confidential` | Boolean | `backend/app/models/board/document.py` | 52 |
| `BoardMeeting` | `minutes_approved_date` | DateTime | `backend/app/models/board/meeting.py` | 46 |
| `BoardMeeting` | `minutes_approved_by_id` | Integer | `backend/app/models/board/meeting.py` | 47 |
| `BoardMeetingBrief` | `agenda_highlights` | ARRAY | `backend/app/models/board/brief.py` | 26 |
| `BoardMeetingBrief` | `action_items_pending` | ARRAY | `backend/app/models/board/brief.py` | 28 |
| `BoardMeetingBrief` | `key_documents` | JSONB | `backend/app/models/board/brief.py` | 29 |
| `BoardMeetingBrief` | `ai_model_used` | String | `backend/app/models/board/brief.py` | 32 |
| `BoardMinutes` | `recording_duration_minutes` | String | `backend/app/models/board/minutes.py` | 47 |
| `BoardMinutes` | `prepared_by_id` | Integer | `backend/app/models/board/minutes.py` | 52 |
| `BoardMinutes` | `prepared_at` | DateTime | `backend/app/models/board/minutes.py` | 53 |
| `BoardReport` | `last_updated_by` | Integer | `backend/app/models/board/report.py` | 81 |
| `BoundaryEscalation` | `escalated_by_id` | Integer | `backend/app/models/patron_boundaries.py` | 273 |
| `BoundaryEscalation` | `decision_date` | DateTime | `backend/app/models/patron_boundaries.py` | 276 |
| `BoundaryEscalation` | `requires_further_escalation` | Boolean | `backend/app/models/patron_boundaries.py` | 280 |
| `BoundaryPolicy` | `policy_code` | String | `backend/app/models/patron_boundaries.py` | 202 |
| `BoundaryPolicy` | `policy_text` | Text | `backend/app/models/patron_boundaries.py` | 203 |
| `BoundaryPolicy` | `applies_to_boundary_types` | JSON | `backend/app/models/patron_boundaries.py` | 206 |
| `BoundaryPolicy` | `escalation_procedure` | Text | `backend/app/models/patron_boundaries.py` | 207 |
| `BoundaryPolicy` | `appeal_procedure` | Text | `backend/app/models/patron_boundaries.py` | 208 |
| `BoundaryPolicy` | `requires_director_approval` | Boolean | `backend/app/models/patron_boundaries.py` | 211 |
| `BoundaryPolicy` | `requires_board_approval` | Boolean | `backend/app/models/patron_boundaries.py` | 212 |
| `BoundaryTemplate` | `script_content` | Text | `backend/app/models/patron_boundaries.py` | 173 |
| `BoundaryTemplate` | `tone_guidance` | String | `backend/app/models/patron_boundaries.py` | 177 |
| `BoundaryTemplate` | `follow_up_actions` | JSON | `backend/app/models/patron_boundaries.py` | 178 |
| `BranchSettings` | `hold_shelf_warning_threshold` | Integer | `backend/app/models/multi_branch.py` | 542 |
| `BudgetAllocation` | `allocation_date` | DateTime | `backend/app/models/strategic.py` | 522 |
| `BudgetAllocation` | `authorized_by_id` | Integer | `backend/app/models/strategic.py` | 530 |
| `BudgetItem` | `budgeted_amount` | Numeric | `backend/app/models/strategic.py` | 490 |
| `BudgetItem` | `account_code` | String | `backend/app/models/strategic.py` | 496 |
| `BudgetTransaction` | `receipt_url` | String | `backend/app/models/strategic.py` | 562 |
| `BuildingClosure` | `volunteers_notified` | Boolean | `backend/app/models/emergency_operations.py` | 374 |
| `BuildingClosure` | `board_notified` | Boolean | `backend/app/models/emergency_operations.py` | 375 |
| `BuildingClosure` | `staff_message` | Text | `backend/app/models/emergency_operations.py` | 379 |
| `BuildingClosure` | `public_message` | Text | `backend/app/models/emergency_operations.py` | 380 |
| `BuildingClosure` | `website_update` | Text | `backend/app/models/emergency_operations.py` | 381 |
| `BuildingClosure` | `social_media_posted` | Boolean | `backend/app/models/emergency_operations.py` | 386 |
| `BuildingClosure` | `emergency_alert_issued` | Boolean | `backend/app/models/emergency_operations.py` | 387 |
| `BuildingClosure` | `services_unavailable` | JSON | `backend/app/models/emergency_operations.py` | 391 |
| `BundleDistribution` | `distributed_at` | DateTime | `backend/app/models/reading.py` | 534 |
| `BundleDistribution` | `family_feedback` | Text | `backend/app/models/reading.py` | 539 |
| `CIPACompliance` | `blocking_filter_active` | Boolean | `backend/app/models/compliance_tracking.py` | 217 |
| `CIPACompliance` | `monitoring_software_active` | Boolean | `backend/app/models/compliance_tracking.py` | 218 |
| `CIPACompliance` | `content_blocks` | ARRAY | `backend/app/models/compliance_tracking.py` | 219 |
| `CIPACompliance` | `internet_use_policy` | String | `backend/app/models/compliance_tracking.py` | 222 |
| `CIPACompliance` | `written_policy_effective_date` | Date | `backend/app/models/compliance_tracking.py` | 223 |
| `CIPACompliance` | `policy_approved_by` | String | `backend/app/models/compliance_tracking.py` | 224 |
| `CIPACompliance` | `monitor_activity` | Boolean | `backend/app/models/compliance_tracking.py` | 227 |
| `CIPACompliance` | `monitor_behavior` | Boolean | `backend/app/models/compliance_tracking.py` | 228 |
| `CIPACompliance` | `monitor_email` | Boolean | `backend/app/models/compliance_tracking.py` | 229 |
| `CIPACompliance` | `staff_trained_on_policy` | Boolean | `backend/app/models/compliance_tracking.py` | 232 |
| `CIPACompliance` | `staff_training_date` | Date | `backend/app/models/compliance_tracking.py` | 233 |
| `CIPACompliance` | `minor_notification_provided` | Boolean | `backend/app/models/compliance_tracking.py` | 234 |
| `CIPACompliance` | `parent_notification_provided` | Boolean | `backend/app/models/compliance_tracking.py` | 235 |
| `CIPACompliance` | `educational_exemptions_allowed` | Boolean | `backend/app/models/compliance_tracking.py` | 238 |
| `CIPACompliance` | `authorized_staff_can_bypass` | Boolean | `backend/app/models/compliance_tracking.py` | 239 |
| `CIPACompliance` | `last_check_date` | Date | `backend/app/models/compliance_tracking.py` | 242 |
| `CIPAComplianceReport` | `bypass_requests_approved` | Integer | `backend/app/models/cipa_compliance.py` | 334 |
| `CIPAComplianceReport` | `bypass_requests_revoked` | Integer | `backend/app/models/cipa_compliance.py` | 335 |
| `CIPAComplianceReport` | `filter_blocks_total` | Integer | `backend/app/models/cipa_compliance.py` | 338 |
| `CIPAComplianceReport` | `filter_blocks_minors` | Integer | `backend/app/models/cipa_compliance.py` | 339 |
| `CIPAComplianceReport` | `report_file_path` | String | `backend/app/models/cipa_compliance.py` | 349 |
| `COPPACompliance` | `coppa_compliant_policy` | String | `backend/app/models/compliance_tracking.py` | 273 |
| `COPPACompliance` | `privacy_policy_for_minors` | String | `backend/app/models/compliance_tracking.py` | 274 |
| `COPPACompliance` | `parental_consent_process` | Text | `backend/app/models/compliance_tracking.py` | 275 |
| `COPPACompliance` | `collect_personal_data_from_minors` | Boolean | `backend/app/models/compliance_tracking.py` | 278 |
| `COPPACompliance` | `minor_data_is_encrypted` | Boolean | `backend/app/models/compliance_tracking.py` | 280 |
| `COPPACompliance` | `minor_data_retention_months` | Integer | `backend/app/models/compliance_tracking.py` | 281 |
| `COPPACompliance` | `parents_can_review_data` | Boolean | `backend/app/models/compliance_tracking.py` | 284 |
| `COPPACompliance` | `parents_can_delete_data` | Boolean | `backend/app/models/compliance_tracking.py` | 285 |
| `COPPACompliance` | `parents_can_opt_out` | Boolean | `backend/app/models/compliance_tracking.py` | 286 |
| `COPPACompliance` | `staff_trained_on_coppa` | Boolean | `backend/app/models/compliance_tracking.py` | 289 |
| `COPPACompliance` | `staff_training_date` | Date | `backend/app/models/compliance_tracking.py` | 290 |
| `COPPACompliance` | `data_security_audit_date` | Date | `backend/app/models/compliance_tracking.py` | 294 |
| `COPPACompliance` | `next_security_audit_due` | Date | `backend/app/models/compliance_tracking.py` | 295 |
| `COPPACompliance` | `incident_response_plan` | String | `backend/app/models/compliance_tracking.py` | 296 |
| `COPPACompliance` | `ftc_notification_required` | Boolean | `backend/app/models/compliance_tracking.py` | 299 |
| `COPPACompliance` | `ftc_notification_sent_date` | Date | `backend/app/models/compliance_tracking.py` | 300 |
| `CameraRecording` | `camera_system_id` | Integer | `backend/app/models/security_integration.py` | 122 |
| `CameraRecording` | `file_size_mb` | Float | `backend/app/models/security_integration.py` | 137 |
| `CameraSystem` | `angle` | String | `backend/app/models/security_integration.py` | 100 |
| `CameraSystem` | `recording_enabled` | Boolean | `backend/app/models/security_integration.py` | 104 |
| `CameraSystem` | `recording_storage` | String | `backend/app/models/security_integration.py` | 105 |
| `CannabisLibraryCatalogLink` | `relevance_type` | String | `backend/app/models/cannabis_strain.py` | 1265 |
| `CascadeContactNotification` | `execution_log_id` | Integer | `backend/app/models/emergency_operations.py` | 307 |
| `CascadeContactNotification` | `attempt_number` | Integer | `backend/app/models/emergency_operations.py` | 314 |
| `CascadeContactNotification` | `contacted_at` | DateTime | `backend/app/models/emergency_operations.py` | 315 |
| `CascadeContactNotification` | `method_used` | String | `backend/app/models/emergency_operations.py` | 316 |
| `CascadeContactNotification` | `response_status` | String | `backend/app/models/emergency_operations.py` | 317 |
| `CascadeContactNotification` | `contact_response` | Text | `backend/app/models/emergency_operations.py` | 320 |
| `CascadeContactNotification` | `next_escalation_time` | DateTime | `backend/app/models/emergency_operations.py` | 324 |
| `CascadeContactNotification` | `escalate_to_next_contact` | Boolean | `backend/app/models/emergency_operations.py` | 325 |
| `CascadeExecutionLog` | `execution_summary` | JSON | `backend/app/models/emergency_operations.py` | 294 |
| `CitizenshipResource` | `custom_metadata` | JSONB | `backend/app/models/immigrant_services.py` | 173 |
| `ClaimsReturnedDispute` | `witnesses_contacted` | JSONB | `backend/app/models/lost_damaged.py` | 329 |
| `CoSponsoredProgram` | `partner_contributions` | JSONB | `backend/app/models/partner_collaboration.py` | 340 |
| `CoSponsoredProgram` | `program_manager_id` | Integer | `backend/app/models/partner_collaboration.py` | 343 |
| `CoSponsoredProgram` | `partner_leads` | JSONB | `backend/app/models/partner_collaboration.py` | 344 |
| `CollectionRecoveryProject` | `project_start` | DateTime | `backend/app/models/emergency_operations.py` | 493 |
| `CollectionRecoveryProject` | `estimated_completion` | DateTime | `backend/app/models/emergency_operations.py` | 494 |
| `CollectionRecoveryProject` | `actual_completion` | DateTime | `backend/app/models/emergency_operations.py` | 495 |
| `CollectionRecoveryProject` | `assessment_procedure` | Text | `backend/app/models/emergency_operations.py` | 505 |
| `CollectionRecoveryProject` | `treatment_procedures` | Text | `backend/app/models/emergency_operations.py` | 506 |
| `CollectionRecoveryProject` | `reintegration_plan` | Text | `backend/app/models/emergency_operations.py` | 507 |
| `CollectionRecoveryProject` | `has_photos` | Boolean | `backend/app/models/emergency_operations.py` | 510 |
| `CollectionRecoveryProject` | `has_video` | Boolean | `backend/app/models/emergency_operations.py` | 511 |
| `CollectionRecoveryProject` | `documentation_location` | String | `backend/app/models/emergency_operations.py` | 512 |
| `CollegeApplicationSupport` | `letter_of_recommendation_date` | DateTime | `backend/app/models/teen_volunteer.py` | 618 |
| `CollegeApplicationSupport` | `letter_of_recommendation_written_by_id` | Integer | `backend/app/models/teen_volunteer.py` | 619 |
| `CollegeApplicationSupport` | `total_service_value` | Float | `backend/app/models/teen_volunteer.py` | 626 |
| `CollegeApplicationSupport` | `community_service_essay_started` | Boolean | `backend/app/models/teen_volunteer.py` | 629 |
| `CollegeApplicationSupport` | `essay_feedback_date` | DateTime | `backend/app/models/teen_volunteer.py` | 631 |
| `CollegeApplicationSupport` | `college_counselor_name` | String | `backend/app/models/teen_volunteer.py` | 643 |
| `CollegeApplicationSupport` | `college_counselor_email` | String | `backend/app/models/teen_volunteer.py` | 644 |
| `ComicPublisherImprint` | `imprint_name` | String | `backend/app/models/comic_cataloging.py` | 391 |
| `ComicPublisherImprint` | `parent_publisher` | String | `backend/app/models/comic_cataloging.py` | 392 |
| `ComicPublisherImprint` | `founded_year` | Integer | `backend/app/models/comic_cataloging.py` | 397 |
| `CommunityLiaisonContact` | `custom_metadata` | JSONB | `backend/app/models/immigrant_services.py` | 469 |
| `CommunityResourceHub` | `has_generator_backup` | Boolean | `backend/app/models/emergency_operations.py` | 745 |
| `CommunityResourceHub` | `has_internet_connectivity` | Boolean | `backend/app/models/emergency_operations.py` | 746 |
| `CommunityResourceHub` | `has_water_supply` | Boolean | `backend/app/models/emergency_operations.py` | 747 |
| `CommunityResourceHub` | `has_food_storage` | Boolean | `backend/app/models/emergency_operations.py` | 748 |
| `CommunityResourceHub` | `has_medical_supplies` | Boolean | `backend/app/models/emergency_operations.py` | 749 |
| `CommunityResourceHub` | `has_charging_stations` | Boolean | `backend/app/models/emergency_operations.py` | 750 |
| `CommunityResourceHub` | `has_meeting_spaces` | Boolean | `backend/app/models/emergency_operations.py` | 751 |
| `CommunityResourceHub` | `required_staff_count` | Integer | `backend/app/models/emergency_operations.py` | 754 |
| `CommunityResourceHub` | `emergency_procedures_reviewed` | Boolean | `backend/app/models/emergency_operations.py` | 768 |
| `CommunityResourceHub` | `resources_available` | JSON | `backend/app/models/emergency_operations.py` | 777 |
| `CommunityResourceHub` | `activation_procedures` | Text | `backend/app/models/emergency_operations.py` | 781 |
| `CommunityResourceHub` | `resource_inventory` | Text | `backend/app/models/emergency_operations.py` | 782 |
| `CommunityResourceHub` | `staff_assignments` | JSON | `backend/app/models/emergency_operations.py` | 783 |
| `CommunityResourceHub` | `supplies_consumption_rate` | String | `backend/app/models/emergency_operations.py` | 788 |
| `ComplianceAlert` | `review_cycle_id` | Integer | `backend/app/models/legal_compliance.py` | 775 |
| `ComplianceDashboardConfig` | `alert_priorities` | JSON | `backend/app/models/state_compliance.py` | 653 |
| `ComplianceDashboardMetric` | `documents_expiring_soon` | Integer | `backend/app/models/legal_compliance.py` | 708 |
| `ComplianceDashboardMetric` | `overdue_reviews` | Integer | `backend/app/models/legal_compliance.py` | 720 |
| `ComplianceDeadlineAlert` | `reminder_alerts_sent` | Integer | `backend/app/models/compliance_tracking.py` | 796 |
| `ComplianceDeadlineAlert` | `final_alert_sent` | Boolean | `backend/app/models/compliance_tracking.py` | 798 |
| `ComplianceDeadlineAlert` | `recipient_ids` | ARRAY | `backend/app/models/compliance_tracking.py` | 801 |
| `ComplianceDeadlineAlert` | `escalated_to` | String | `backend/app/models/compliance_tracking.py` | 806 |
| `ComplianceDeadlineAlert` | `escalation_date` | Date | `backend/app/models/compliance_tracking.py` | 807 |
| `ComplianceIncident` | `discovery_method` | String | `backend/app/models/unified_compliance_audit.py` | 587 |
| `ComplianceIncident` | `incident_commander_id` | Integer | `backend/app/models/unified_compliance_audit.py` | 607 |
| `ComplianceIncident` | `containment_actions` | JSONB | `backend/app/models/unified_compliance_audit.py` | 619 |
| `ComplianceIncident` | `remediation_actions` | JSONB | `backend/app/models/unified_compliance_audit.py` | 627 |
| `ComplianceIncident` | `preventive_measures` | JSONB | `backend/app/models/unified_compliance_audit.py` | 628 |
| `ComplianceIncident` | `notification_sent_at` | DateTime | `backend/app/models/unified_compliance_audit.py` | 634 |
| `ComplianceIncident` | `notification_recipients` | JSONB | `backend/app/models/unified_compliance_audit.py` | 635 |
| `ComplianceIncident` | `policy_changes_needed` | JSONB | `backend/app/models/unified_compliance_audit.py` | 639 |
| `ComplianceIncident` | `evidence_files` | JSONB | `backend/app/models/unified_compliance_audit.py` | 642 |
| `ComplianceReport` | `report_file_path` | String | `backend/app/models/unified_compliance_audit.py` | 811 |
| `ComplianceViolation` | `detection_method` | String | `backend/app/models/unified_compliance_audit.py` | 425 |
| `ComplianceViolation` | `affected_users_count` | Integer | `backend/app/models/unified_compliance_audit.py` | 430 |
| `ComplianceViolation` | `affected_data_categories` | ARRAY | `backend/app/models/unified_compliance_audit.py` | 432 |
| `ComplianceViolation` | `regulatory_notification_required` | Boolean | `backend/app/models/unified_compliance_audit.py` | 446 |
| `ComplianceViolation` | `regulatory_notification_sent` | Boolean | `backend/app/models/unified_compliance_audit.py` | 447 |
| `ComplianceViolation` | `regulatory_notification_date` | Date | `backend/app/models/unified_compliance_audit.py` | 448 |
| `Computer` | `print_balance_required` | Boolean | `backend/app/models/computer.py` | 108 |
| `Computer` | `last_maintenance_at` | DateTime | `backend/app/models/computer.py` | 126 |
| `Computer` | `maintenance_notes` | Text | `backend/app/models/computer.py` | 127 |
| `ComputerReservation` | `expiration_sent_at` | DateTime | `backend/app/models/computer.py` | 213 |
| `ComputerSession` | `active_bypass_id` | Integer | `backend/app/models/cipa_compliance.py` | 248 |
| `ComputerSession` | `terminated_by_id` | Integer | `backend/app/models/cipa_compliance.py` | 267 |
| `ComputerSystemLog` | `system_metadata` | JSONB | `backend/app/models/computer.py` | 534 |
| `ConsentRecord` | `recorded_by_staff_id` | Integer | `backend/app/models/privacy_ledger.py` | 146 |
| `ConsortiumBilling` | `reference_ids` | JSON | `backend/app/models/multi_branch.py` | 979 |
| `ContentReport` | `resolution_action` | String | `backend/app/models/cannabis_strain.py` | 1416 |
| `ConversationCircle` | `custom_metadata` | JSONB | `backend/app/models/immigrant_services.py` | 272 |
| `ConversationCircleParticipant` | `join_date` | Date | `backend/app/models/immigrant_services.py` | 314 |
| `ConversationCircleSession` | `session_time` | String | `backend/app/models/immigrant_services.py` | 291 |
| `ConversationCircleSession` | `was_held` | Boolean | `backend/app/models/immigrant_services.py` | 295 |
| `CourseAnalytics` | `new_enrollments` | Integer | `backend/app/models/learning_platform_enhanced.py` | 731 |
| `CourseAnalytics` | `active_enrollments` | Integer | `backend/app/models/learning_platform_enhanced.py` | 732 |
| `CourseAnalytics` | `average_completion_days` | Float | `backend/app/models/learning_platform_enhanced.py` | 737 |
| `CourseAnalytics` | `average_time_per_user` | Float | `backend/app/models/learning_platform_enhanced.py` | 741 |
| `CourseAnalytics` | `average_quiz_score` | Float | `backend/app/models/learning_platform_enhanced.py` | 746 |
| `CourseAnalytics` | `module_stats` | JSONB | `backend/app/models/learning_platform_enhanced.py` | 754 |
| `CourseAnalytics` | `user_segments` | JSONB | `backend/app/models/learning_platform_enhanced.py` | 755 |
| `CrossFormatDiscovery` | `total_popularity_score` | Integer | `backend/app/models/work_relationships.py` | 224 |
| `CulturalProgram` | `custom_metadata` | JSONB | `backend/app/models/immigrant_services.py` | 352 |
| `CulturalProgramRegistration` | `registration_date` | Date | `backend/app/models/immigrant_services.py` | 372 |
| `CulturalProgramRegistration` | `party_size` | Integer | `backend/app/models/immigrant_services.py` | 373 |
| `CulturalProgramRegistration` | `dietary_restrictions` | Text | `backend/app/models/immigrant_services.py` | 374 |
| `DNAProfile` | `raw_data_file_url` | String | `backend/app/models/genealogy_research.py` | 663 |
| `DNAProfile` | `gedcom_file_url` | String | `backend/app/models/genealogy_research.py` | 664 |
| `DamagedItem` | `damage_photo_url` | String | `backend/app/models/emergency_operations.py` | 544 |
| `DamagedItem` | `date_recovered` | DateTime | `backend/app/models/emergency_operations.py` | 561 |
| `DamagedItem` | `included_in_claim` | Boolean | `backend/app/models/emergency_operations.py` | 565 |
| `DamagedItem` | `claim_amount` | Float | `backend/app/models/emergency_operations.py` | 566 |
| `DashboardWidget` | `widget_type` | String | `backend/app/models/strategic.py` | 780 |
| `DashboardWidget` | `data_source_type` | String | `backend/app/models/strategic.py` | 783 |
| `DashboardWidget` | `data_source_ids` | JSONB | `backend/app/models/strategic.py` | 784 |
| `DashboardWidget` | `position_x` | Integer | `backend/app/models/strategic.py` | 790 |
| `DashboardWidget` | `position_y` | Integer | `backend/app/models/strategic.py` | 791 |
| `DataCorrectionLog` | `requested_by_user_id` | Integer | `backend/app/models/privacy_ledger.py` | 283 |
| `DataSharingLog` | `shared_by_staff_id` | Integer | `backend/app/models/privacy_ledger.py` | 220 |
| `DatabaseAccessLog` | `ip_hash` | String | `backend/app/models/database_subscription.py` | 420 |
| `DeadlineCalculation` | `reminder_sent_dates` | JSONB | `backend/app/models/legal/taxonomy.py` | 275 |
| `DeadlineCalculation` | `calendar_event_id` | String | `backend/app/models/legal/taxonomy.py` | 278 |
| `DeadlineRule` | `extension_rules` | JSONB | `backend/app/models/legal/taxonomy.py` | 229 |
| `DeadlineRule` | `exception_notes` | Text | `backend/app/models/legal/taxonomy.py` | 230 |
| `DeadlineRule` | `warning_days` | JSONB | `backend/app/models/legal/taxonomy.py` | 236 |
| `DiscussionGuide` | `book_club_meeting_id` | Integer | `backend/app/models/book_club.py` | 163 |
| `DocumentReview` | `review_cycle_id` | Integer | `backend/app/models/legal_compliance.py` | 637 |
| `DocumentReviewCycle` | `last_reminder_date` | Date | `backend/app/models/legal_compliance.py` | 607 |
| `DocumentVersion` | `changes_from_previous` | JSONB | `backend/app/models/legal_compliance.py` | 312 |
| `DoorLock` | `lock_name` | String | `backend/app/models/security_integration.py` | 157 |
| `DoorLock` | `is_accessible` | Boolean | `backend/app/models/security_integration.py` | 163 |
| `DoorLock` | `unlock_on_alert` | Boolean | `backend/app/models/security_integration.py` | 169 |
| `DoorLockEvent` | `door_lock_id` | Integer | `backend/app/models/security_integration.py` | 182 |
| `DoorLockEvent` | `action_reason` | String | `backend/app/models/security_integration.py` | 189 |
| `DrugInteractionWarning` | `interaction_severity` | String | `backend/app/models/cannabis_strain.py` | 517 |
| `DrugInteractionWarning` | `interaction_description` | Text | `backend/app/models/cannabis_strain.py` | 518 |
| `DrugInteractionWarning` | `consult_pharmacist` | Boolean | `backend/app/models/cannabis_strain.py` | 523 |
| `DrugInteractionWarning` | `consult_physician` | Boolean | `backend/app/models/cannabis_strain.py` | 524 |
| `DrugInteractionWarning` | `research_references` | JSONB | `backend/app/models/cannabis_strain.py` | 527 |
| `EODSession` | `backup_error_message` | Text | `backend/app/models/end_of_day.py` | 153 |
| `EODSession` | `security_checks` | JSON | `backend/app/models/end_of_day.py` | 156 |
| `EODStatistics` | `total_security_failures` | Integer | `backend/app/models/end_of_day.py` | 330 |
| `EODStatistics` | `total_backup_failures` | Integer | `backend/app/models/end_of_day.py` | 331 |
| `EODStatistics` | `tomorrow_holds_to_process` | Integer | `backend/app/models/end_of_day.py` | 335 |
| `ESLClass` | `custom_metadata` | JSONB | `backend/app/models/immigrant_services.py` | 213 |
| `EbookSubmissionReview` | `ai_analysis` | JSON | `backend/app/models/indie_author.py` | 338 |
| `EbookSubmissionReview` | `flagged_content` | JSON | `backend/app/models/indie_author.py` | 339 |
| `EmergencyContactCascade` | `include_affected_services` | Boolean | `backend/app/models/emergency_operations.py` | 212 |
| `EmergencyContactCascade` | `include_estimated_restoration` | Boolean | `backend/app/models/emergency_operations.py` | 213 |
| `EmergencyContactCascade` | `include_interim_procedures` | Boolean | `backend/app/models/emergency_operations.py` | 214 |
| `EmergencyLight` | `light_id` | String | `backend/app/models/security_integration.py` | 245 |
| `EmergencyLight` | `light_name` | String | `backend/app/models/security_integration.py` | 246 |
| `EmergencyLight` | `zone` | String | `backend/app/models/security_integration.py` | 248 |
| `EmergencyLight` | `activate_on_alert` | Boolean | `backend/app/models/security_integration.py` | 255 |
| `EmergencyLight` | `strobe_enabled` | Boolean | `backend/app/models/security_integration.py` | 256 |
| `EquipmentCheckout` | `deposit_collected_at` | DateTime | `backend/app/models/equipment.py` | 307 |
| `EvacuationEvent` | `people_evacuated` | Integer | `backend/app/models/threat_response.py` | 272 |
| `EvacuationEvent` | `people_sheltering` | Integer | `backend/app/models/threat_response.py` | 273 |
| `EvacuationEvent` | `last_confirmed_at` | DateTime | `backend/app/models/threat_response.py` | 277 |
| `EvacuationRoute` | `last_tested` | DateTime | `backend/app/models/threat_response.py` | 209 |
| `EventFlyer` | `last_printed_at` | DateTime | `backend/app/models/event_marketing.py` | 353 |
| `ExecutiveDashboard` | `dashboard_type` | String | `backend/app/models/strategic.py` | 742 |
| `ExecutiveDashboard` | `widget_ids` | JSONB | `backend/app/models/strategic.py` | 745 |
| `ExecutiveDashboard` | `layout_config` | JSONB | `backend/app/models/strategic.py` | 746 |
| `ExecutiveDashboard` | `auto_refresh` | Boolean | `backend/app/models/strategic.py` | 753 |
| `ExecutiveDashboard` | `refresh_interval_minutes` | Integer | `backend/app/models/strategic.py` | 754 |
| `ExecutiveDashboard` | `last_modified_by_id` | Integer | `backend/app/models/strategic.py` | 758 |
| `ExecutiveReport` | `key_findings` | JSONB | `backend/app/models/strategic.py` | 824 |
| `ExecutiveReport` | `report_sections` | JSONB | `backend/app/models/strategic.py` | 828 |
| `ExecutiveReport` | `kpi_snapshot` | JSONB | `backend/app/models/strategic.py` | 831 |
| `ExecutiveReport` | `initiative_snapshot` | JSONB | `backend/app/models/strategic.py` | 832 |
| `ExecutiveReport` | `budget_snapshot` | JSONB | `backend/app/models/strategic.py` | 833 |
| `ExecutiveReport` | `risk_snapshot` | JSONB | `backend/app/models/strategic.py` | 834 |
| `ExecutiveReport` | `supporting_docs` | JSONB | `backend/app/models/strategic.py` | 845 |
| `ExportJob` | `estimated_completion_at` | DateTime | `backend/app/models/indie_analytics.py` | 468 |
| `ExportJob` | `result_file_path` | String | `backend/app/models/indie_analytics.py` | 471 |
| `ExportJob` | `result_file_size` | Integer | `backend/app/models/indie_analytics.py` | 472 |
| `ExpungementEligibility` | `waiting_period_from` | String | `backend/app/models/legal/resources.py` | 155 |
| `ExpungementEligibility` | `process_description` | Text | `backend/app/models/legal/resources.py` | 167 |
| `FAQAnalytics` | `seasonal` | Boolean | `backend/app/models/knowledge_base.py` | 444 |
| `FAQAnalytics` | `signage_priority` | Integer | `backend/app/models/knowledge_base.py` | 453 |
| `FAQChatbotConversation` | `question_category` | String | `backend/app/models/knowledge_base.py` | 372 |
| `FAQChatbotConversation` | `matched_faq_id` | Integer | `backend/app/models/knowledge_base.py` | 375 |
| `FAQChatbotConversation` | `matched_pattern_id` | Integer | `backend/app/models/knowledge_base.py` | 376 |
| `FAQChatbotConversation` | `chatbot_response` | Text | `backend/app/models/knowledge_base.py` | 377 |
| `FAQChatbotConversation` | `support_ticket_id` | Integer | `backend/app/models/knowledge_base.py` | 383 |
| `FAQPattern` | `pattern_keywords` | String | `backend/app/models/knowledge_base.py` | 407 |
| `FailedNotificationRecord` | `recipient_hash` | String | `backend/app/models/notification_failure.py` | 65 |
| `FailedNotificationRecord` | `send_params` | JSON | `backend/app/models/notification_failure.py` | 70 |
| `FeeWaiverEligibility` | `fpl_percentage` | Integer | `backend/app/models/legal/forms.py` | 462 |
| `FeeWaiverEligibility` | `partial_waiver_notes` | Text | `backend/app/models/legal/forms.py` | 479 |
| `FeeWaiverEligibility` | `payment_plan_notes` | Text | `backend/app/models/legal/forms.py` | 483 |
| `FeeWaiverEligibility` | `denial_appeal_process` | Text | `backend/app/models/legal/forms.py` | 486 |
| `FinePolicy` | `applies_on_weekends` | Boolean | `backend/app/models/fine.py` | 269 |
| `FinePolicy` | `applies_on_holidays` | Boolean | `backend/app/models/fine.py` | 270 |
| `FlagAnalysisResult` | `content_flag_id` | Integer | `backend/app/models/content_flag.py` | 125 |
| `FocusTimeBlock` | `recurrence_parent_id` | Integer | `backend/app/models/focus_time.py` | 89 |
| `FocusTimeBlock` | `batch_notifications` | Boolean | `backend/app/models/focus_time.py` | 95 |
| `FocusTimeOverride` | `overridden_by_id` | Integer | `backend/app/models/focus_time.py` | 158 |
| `FocusTimeOverride` | `escalation_notes` | Text | `backend/app/models/focus_time.py` | 168 |
| `FocusTimeSettings` | `notification_reminder_minutes` | Integer | `backend/app/models/focus_time.py` | 245 |
| `FocusTimeSettings` | `batch_notification_interval_minutes` | Integer | `backend/app/models/focus_time.py` | 246 |
| `FocusTimeTracking` | `interruption_count` | Integer | `backend/app/models/focus_time.py` | 196 |
| `FocusTimeTracking` | `interruption_details` | JSON | `backend/app/models/focus_time.py` | 197 |
| `FocusTimeTracking` | `work_completed_percentage` | Float | `backend/app/models/focus_time.py` | 200 |
| `FocusTimeTracking` | `tasks_planned` | Integer | `backend/app/models/focus_time.py` | 202 |
| `FocusTimeTracking` | `productivity_rating` | Integer | `backend/app/models/focus_time.py` | 206 |
| `FocusTimeTracking` | `self_assessment_notes` | Text | `backend/app/models/focus_time.py` | 207 |
| `FocusTimeTracking` | `would_schedule_again` | Boolean | `backend/app/models/focus_time.py` | 210 |
| `FocusTimeTracking` | `optimal_time_of_day` | String | `backend/app/models/focus_time.py` | 211 |
| `FormCompletionSession` | `last_activity_at` | DateTime | `backend/app/models/legal/forms.py` | 282 |
| `FormCompletionSession` | `help_requested` | Boolean | `backend/app/models/legal/forms.py` | 300 |
| `FormCompletionSession` | `help_type` | String | `backend/app/models/legal/forms.py` | 301 |
| `FormFinderQuestion` | `validation_rules` | JSONB | `backend/app/models/legal/forms.py` | 400 |
| `FormFinderRule` | `packet_ids` | JSONB | `backend/app/models/legal/forms.py` | 427 |
| `GenealogyDocument` | `document_date_normalized` | Date | `backend/app/models/genealogy_research.py` | 426 |
| `GenealogyPerson` | `birth_date_normalized` | Date | `backend/app/models/genealogy_research.py` | 293 |
| `GenealogyPerson` | `death_date_normalized` | Date | `backend/app/models/genealogy_research.py` | 299 |
| `GenealogyPerson` | `death_place_lat` | Float | `backend/app/models/genealogy_research.py` | 301 |
| `GenealogyPerson` | `death_place_lng` | Float | `backend/app/models/genealogy_research.py` | 302 |
| `HVACControl` | `smoke_detection_threshold` | Float | `backend/app/models/security_integration.py` | 307 |
| `HVACControl` | `emergency_temperature_celsius` | Float | `backend/app/models/security_integration.py` | 311 |
| `ImpactStory` | `custom_metadata` | JSONB | `backend/app/models/immigrant_services.py` | 652 |
| `IndieEbook` | `last_overlay_source` | String | `backend/app/models/indie_author.py` | 276 |
| `IndieEbook` | `last_overlay_at` | DateTime | `backend/app/models/indie_author.py` | 277 |
| `IndieEbook` | `overlay_history` | JSON | `backend/app/models/indie_author.py` | 278 |
| `InitiativeMilestone` | `dependencies` | JSONB | `backend/app/models/strategic.py` | 245 |
| `InitiativeMilestone` | `deliverables` | JSONB | `backend/app/models/strategic.py` | 252 |
| `InsuranceDocumentation` | `claim_submitted_date` | DateTime | `backend/app/models/emergency_operations.py` | 609 |
| `InsuranceDocumentation` | `claim_approved_date` | DateTime | `backend/app/models/emergency_operations.py` | 611 |
| `InsuranceDocumentation` | `has_incident_report` | Boolean | `backend/app/models/emergency_operations.py` | 614 |
| `InsuranceDocumentation` | `has_photos` | Boolean | `backend/app/models/emergency_operations.py` | 615 |
| `InsuranceDocumentation` | `has_inventory_list` | Boolean | `backend/app/models/emergency_operations.py` | 616 |
| `InsuranceDocumentation` | `has_repair_estimates` | Boolean | `backend/app/models/emergency_operations.py` | 617 |
| `InsuranceDocumentation` | `has_receipts` | Boolean | `backend/app/models/emergency_operations.py` | 618 |
| `InsuranceDocumentation` | `has_expert_assessment` | Boolean | `backend/app/models/emergency_operations.py` | 619 |
| `InsuranceDocumentation` | `documents_location` | String | `backend/app/models/emergency_operations.py` | 622 |
| `InsuranceDocumentation` | `claims_file_location` | String | `backend/app/models/emergency_operations.py` | 623 |
| `InsuranceDocumentation` | `claim_deadline` | DateTime | `backend/app/models/emergency_operations.py` | 626 |
| `InsuranceDocumentation` | `expected_resolution_date` | DateTime | `backend/app/models/emergency_operations.py` | 627 |
| `InsurancePolicy` | `coverage_amount` | Float | `backend/app/models/compliance_tracking.py` | 443 |
| `InsurancePolicy` | `deductible` | Float | `backend/app/models/compliance_tracking.py` | 444 |
| `InsurancePolicy` | `renewal_reminder_days_before` | Integer | `backend/app/models/compliance_tracking.py` | 449 |
| `InsurancePolicy` | `auto_renews` | Boolean | `backend/app/models/compliance_tracking.py` | 452 |
| `InsurancePolicy` | `renewal_pending` | Boolean | `backend/app/models/compliance_tracking.py` | 453 |
| `InsurancePolicy` | `renewal_quote_received` | Boolean | `backend/app/models/compliance_tracking.py` | 454 |
| `InsurancePolicy` | `new_renewal_date` | Date | `backend/app/models/compliance_tracking.py` | 455 |
| `InsurancePolicy` | `claims_filed` | Integer | `backend/app/models/compliance_tracking.py` | 458 |
| `InsurancePolicy` | `recent_claim_date` | Date | `backend/app/models/compliance_tracking.py` | 459 |
| `InsurancePolicy` | `claims_notes` | Text | `backend/app/models/compliance_tracking.py` | 460 |
| `InsurancePolicy` | `certificate_of_insurance` | String | `backend/app/models/compliance_tracking.py` | 464 |
| `InsurancePolicy` | `endorsements` | JSONB | `backend/app/models/compliance_tracking.py` | 467 |
| `InsurancePolicy` | `broker_name` | String | `backend/app/models/compliance_tracking.py` | 471 |
| `InsurancePolicy` | `broker_contact` | String | `backend/app/models/compliance_tracking.py` | 472 |
| `InterestCategory` | `bisac_codes` | JSON | `backend/app/models/marketing.py` | 225 |
| `ItemCopy` | `is_fragile` | Boolean | `backend/app/models/inventory.py` | 90 |
| `ItemCopy` | `handling_instructions` | Text | `backend/app/models/inventory.py` | 96 |
| `JobAlertThreshold` | `warning_error_rate` | Float | `backend/app/models/job_failure.py` | 195 |
| `JobAlertThreshold` | `critical_error_rate` | Float | `backend/app/models/job_failure.py` | 196 |
| `JobAlertThreshold` | `warning_consecutive_failures` | Integer | `backend/app/models/job_failure.py` | 199 |
| `JobAlertThreshold` | `critical_consecutive_failures` | Integer | `backend/app/models/job_failure.py` | 200 |
| `JobAlertThreshold` | `error_rate_window_hours` | Integer | `backend/app/models/job_failure.py` | 203 |
| `JobAlertThreshold` | `alert_cooldown_minutes` | Integer | `backend/app/models/job_failure.py` | 206 |
| `JobExecutionLog` | `was_misfire` | Boolean | `backend/app/models/job_failure.py` | 158 |
| `JointGrantOpportunity` | `library_requesting` | Boolean | `backend/app/models/partner_collaboration.py` | 671 |
| `JointGrantOpportunity` | `budget_details` | JSONB | `backend/app/models/partner_collaboration.py` | 682 |
| `JointGrantOpportunity` | `grant_lead_id` | Integer | `backend/app/models/partner_collaboration.py` | 685 |
| `JointGrantOpportunity` | `partner_leads` | JSONB | `backend/app/models/partner_collaboration.py` | 686 |
| `JointGrantOpportunity` | `award_letter_url` | String | `backend/app/models/partner_collaboration.py` | 691 |
| `JourneyAlert` | `metrics_snapshot` | JSON | `backend/app/models/journey_instrumentation.py` | 210 |
| `JourneyDropOff` | `last_completed_stage` | String | `backend/app/models/journey_instrumentation.py` | 148 |
| `JourneyDropOff` | `expected_next_stage` | String | `backend/app/models/journey_instrumentation.py` | 149 |
| `JourneyDropOff` | `stages_completed` | Integer | `backend/app/models/journey_instrumentation.py` | 150 |
| `JourneyDropOff` | `total_stages` | Integer | `backend/app/models/journey_instrumentation.py` | 151 |
| `JourneyDropOff` | `time_in_journey_ms` | Integer | `backend/app/models/journey_instrumentation.py` | 154 |
| `JourneyDropOff` | `time_at_last_stage_ms` | Integer | `backend/app/models/journey_instrumentation.py` | 155 |
| `JourneyDropOff` | `reason_code` | String | `backend/app/models/journey_instrumentation.py` | 164 |
| `JourneyEvent` | `event_sequence` | Integer | `backend/app/models/journey_instrumentation.py` | 49 |
| `JourneyEvent` | `time_since_journey_start_ms` | Integer | `backend/app/models/journey_instrumentation.py` | 54 |
| `JourneyEvent` | `time_since_previous_event_ms` | Integer | `backend/app/models/journey_instrumentation.py` | 55 |
| `JourneyEvent` | `browser_type` | String | `backend/app/models/journey_instrumentation.py` | 61 |
| `JourneyMetrics` | `metric_time` | DateTime | `backend/app/models/journey_instrumentation.py` | 89 |
| `JourneyMetrics` | `metric_hour` | Integer | `backend/app/models/journey_instrumentation.py` | 91 |
| `JourneyMetrics` | `stage_event_count` | Integer | `backend/app/models/journey_instrumentation.py` | 106 |
| `JourneyMetrics` | `error_event_count` | Integer | `backend/app/models/journey_instrumentation.py` | 116 |
| `JourneyMetrics` | `abandonment_count` | Integer | `backend/app/models/journey_instrumentation.py` | 121 |
| `KPIAlert` | `threshold_violated` | String | `backend/app/models/strategic.py` | 413 |
| `KPIDashboard` | `kpi_ids` | JSONB | `backend/app/models/strategic.py` | 381 |
| `KPIDashboard` | `layout` | JSONB | `backend/app/models/strategic.py` | 382 |
| `KPIDashboard` | `refresh_interval` | Integer | `backend/app/models/strategic.py` | 383 |
| `KPIDashboard` | `allowed_roles` | JSONB | `backend/app/models/strategic.py` | 387 |
| `KPIValue` | `data_quality_score` | Integer | `backend/app/models/strategic.py` | 358 |
| `KnowYourRightsGuide` | `is_sensitive` | Boolean | `backend/app/models/legal/taxonomy.py` | 353 |
| `KnowYourRightsGuide` | `sensitivity_warning` | Text | `backend/app/models/legal/taxonomy.py` | 354 |
| `KnowledgeEntry` | `entry_metadata` | JSON | `backend/app/models/knowledge_base.py` | 52 |
| `LawEnforcementRequest` | `original_request_document_id` | String | `backend/app/models/law_enforcement_request.py` | 184 |
| `LawEnforcementRequest` | `response_document_id` | String | `backend/app/models/law_enforcement_request.py` | 185 |
| `LeaderboardHistory` | `snapshot_time` | DateTime | `backend/app/models/reading.py` | 1236 |
| `LearningObjective` | `progress_notes` | JSONB | `backend/app/models/learning_platform_enhanced.py` | 246 |
| `LearningPathRecommendation` | `skill_gaps` | JSONB | `backend/app/models/learning_platform_enhanced.py` | 646 |
| `LegalClinicRegistration` | `feedback_submitted_at` | DateTime | `backend/app/models/legal/providers.py` | 262 |
| `LegalComplianceRequirement` | `compliance_officer_id` | Integer | `backend/app/models/legal_compliance.py` | 375 |
| `LegalContentFeedback` | `staff_reviewed_by_id` | Integer | `backend/app/models/legal/taxonomy.py` | 411 |
| `LegalDocument` | `supersedes_document_id` | Integer | `backend/app/models/legal_compliance.py` | 235 |
| `LegalDocument` | `parent_document_id` | Integer | `backend/app/models/legal_compliance.py` | 240 |
| `LegalFormLinkCheck` | `http_status` | Integer | `backend/app/models/legal/forms.py` | 518 |
| `LegalSearchLog` | `result_clicked` | Boolean | `backend/app/models/legal/taxonomy.py` | 522 |
| `LegalSearchLog` | `filters_used` | JSONB | `backend/app/models/legal/taxonomy.py` | 526 |
| `Lesson` | `visual_aid_url` | String | `backend/app/models/learning.py` | 125 |
| `Lesson` | `audio_narration_url` | String | `backend/app/models/learning.py` | 126 |
| `Lesson` | `preferred_break_interval` | Integer | `backend/app/models/learning.py` | 127 |
| `LessonProgress` | `variants_viewed` | JSONB | `backend/app/models/learning.py` | 236 |
| `LiabilityIncident` | `involved_person_name` | String | `backend/app/models/compliance_tracking.py` | 498 |
| `LiabilityIncident` | `involved_person_email` | String | `backend/app/models/compliance_tracking.py` | 499 |
| `LiabilityIncident` | `involved_person_phone` | String | `backend/app/models/compliance_tracking.py` | 500 |
| `LiabilityIncident` | `witness_names` | ARRAY | `backend/app/models/compliance_tracking.py` | 501 |
| `LiabilityIncident` | `incident_reported_date` | Date | `backend/app/models/compliance_tracking.py` | 504 |
| `LiabilityIncident` | `reported_to` | String | `backend/app/models/compliance_tracking.py` | 505 |
| `LiabilityIncident` | `report_number` | String | `backend/app/models/compliance_tracking.py` | 506 |
| `LiabilityIncident` | `claim_filed` | Boolean | `backend/app/models/compliance_tracking.py` | 509 |
| `LiabilityIncident` | `claim_filed_date` | Date | `backend/app/models/compliance_tracking.py` | 511 |
| `LiabilityIncident` | `claim_status` | String | `backend/app/models/compliance_tracking.py` | 512 |
| `LiabilityIncident` | `incident_photos` | JSONB | `backend/app/models/compliance_tracking.py` | 515 |
| `LiabilityIncident` | `incident_report_file` | String | `backend/app/models/compliance_tracking.py` | 516 |
| `LiabilityIncident` | `follow_up_actions` | ARRAY | `backend/app/models/compliance_tracking.py` | 524 |
| `LiabilityIncident` | `follow_up_complete` | Boolean | `backend/app/models/compliance_tracking.py` | 525 |
| `LibraryAgent` | `typical_responses` | JSONB | `backend/app/models/ai_agents.py` | 58 |
| `LibraryAgent` | `out_of_scope_message` | Text | `backend/app/models/ai_agents.py` | 68 |
| `LibraryAgent` | `available_hours` | JSONB | `backend/app/models/ai_agents.py` | 72 |
| `LinkHealthConfig` | `auto_disable_broken_links` | Boolean | `backend/app/models/link_health.py` | 214 |
| `LinkHealthSummary` | `alert_acknowledged_by` | Integer | `backend/app/models/link_health.py` | 170 |
| `LinkHealthSummary` | `first_checked_at` | DateTime | `backend/app/models/link_health.py` | 173 |
| `LinkHealthSummary` | `check_interval_minutes` | Integer | `backend/app/models/link_health.py` | 178 |
| `LiteracyAccessRequest` | `access_reason` | Text | `backend/app/models/literacy_confidentiality.py` | 249 |
| `LiteracyAccessRequest` | `access_duration` | String | `backend/app/models/literacy_confidentiality.py` | 250 |
| `LiteracyAccessRequest` | `data_accessed_date` | DateTime | `backend/app/models/literacy_confidentiality.py` | 259 |
| `LiteracyAccessRequest` | `access_expires_at` | DateTime | `backend/app/models/literacy_confidentiality.py` | 260 |
| `LiteracyAssessmentRecord` | `recommended_next_level` | SQLEnum | `backend/app/models/literacy_learner.py` | 240 |
| `LiteracyAuditLog` | `access_reason` | String | `backend/app/models/literacy_confidentiality.py` | 90 |
| `LiteracyAuditLog` | `access_purpose` | String | `backend/app/models/literacy_confidentiality.py` | 91 |
| `LiteracyCelebration` | `achievement_date` | DateTime | `backend/app/models/literacy_learner.py` | 351 |
| `LiteracyCelebration` | `celebration_type` | String | `backend/app/models/literacy_learner.py` | 352 |
| `LiteracyCelebration` | `celebration_notes` | Text | `backend/app/models/literacy_learner.py` | 353 |
| `LiteracyCelebration` | `recognition_method` | String | `backend/app/models/literacy_learner.py` | 354 |
| `LiteracyConfidentialityMask` | `is_masked` | Boolean | `backend/app/models/literacy_confidentiality.py` | 179 |
| `LiteracyConfidentialityMask` | `access_level_required` | String | `backend/app/models/literacy_confidentiality.py` | 180 |
| `LiteracyConfidentialityMask` | `mask_reason` | String | `backend/app/models/literacy_confidentiality.py` | 181 |
| `LiteracyConsentRecord` | `consent_document_url` | Text | `backend/app/models/literacy_confidentiality.py` | 145 |
| `LiteracyDataAccessPolicy` | `applicable_role` | String | `backend/app/models/literacy_confidentiality.py` | 208 |
| `LiteracyDataAccessPolicy` | `accessible_learner_fields` | JSON | `backend/app/models/literacy_confidentiality.py` | 212 |
| `LiteracyDataAccessPolicy` | `accessible_assessment_fields` | JSON | `backend/app/models/literacy_confidentiality.py` | 213 |
| `LiteracyDataAccessPolicy` | `accessible_session_fields` | JSON | `backend/app/models/literacy_confidentiality.py` | 214 |
| `LiteracyDataAccessPolicy` | `accessible_confidential_fields` | JSON | `backend/app/models/literacy_confidentiality.py` | 215 |
| `LiteracyDataAccessPolicy` | `requires_consent` | Boolean | `backend/app/models/literacy_confidentiality.py` | 218 |
| `LiteracyDataAccessPolicy` | `audit_log_required` | Boolean | `backend/app/models/literacy_confidentiality.py` | 220 |
| `LiteracyDataAccessPolicy` | `can_export_data` | Boolean | `backend/app/models/literacy_confidentiality.py` | 221 |
| `LiteracyDataAccessPolicy` | `can_share_with_partners` | Boolean | `backend/app/models/literacy_confidentiality.py` | 222 |
| `LiteracyImpactMetrics` | `total_sessions_offered` | Integer | `backend/app/models/literacy_outcomes.py` | 148 |
| `LiteracyImpactMetrics` | `average_hours_per_learner` | Numeric | `backend/app/models/literacy_outcomes.py` | 151 |
| `LiteracyImpactMetrics` | `college_acceptances` | Integer | `backend/app/models/literacy_outcomes.py` | 157 |
| `LiteracyImpactMetrics` | `certifications_earned` | Integer | `backend/app/models/literacy_outcomes.py` | 158 |
| `LiteracyImpactMetrics` | `average_improvement` | Numeric | `backend/app/models/literacy_outcomes.py` | 161 |
| `LiteracyImpactMetrics` | `avg_learner_age` | Integer | `backend/app/models/literacy_outcomes.py` | 167 |
| `LiteracyImpactMetrics` | `percent_first_generation` | Numeric | `backend/app/models/literacy_outcomes.py` | 168 |
| `LiteracyImpactMetrics` | `percent_esl` | Numeric | `backend/app/models/literacy_outcomes.py` | 169 |
| `LiteracyImpactMetrics` | `data_quality_notes` | Text | `backend/app/models/literacy_outcomes.py` | 173 |
| `LiteracyLearner` | `family_literacy_notes` | Text | `backend/app/models/literacy_learner.py` | 119 |
| `LiteracyLearnerReferral` | `program_link_id` | Integer | `backend/app/models/literacy_partnerships.py` | 181 |
| `LiteracyLearnerReferral` | `partner_confirmation_received` | Boolean | `backend/app/models/literacy_partnerships.py` | 197 |
| `LiteracyLearnerReferral` | `learner_completed_partner_program` | Boolean | `backend/app/models/literacy_partnerships.py` | 200 |
| `LiteracyLearnerReferral` | `partner_notes` | Text | `backend/app/models/literacy_partnerships.py` | 202 |
| `LiteracyOutcome` | `outcome_category` | SQLEnum | `backend/app/models/literacy_outcomes.py` | 75 |
| `LiteracyOutcome` | `ged_subject_scores` | Text | `backend/app/models/literacy_outcomes.py` | 85 |
| `LiteracyOutcome` | `employment_start_date` | Date | `backend/app/models/literacy_outcomes.py` | 90 |
| `LiteracyOutcome` | `education_program` | String | `backend/app/models/literacy_outcomes.py` | 94 |
| `LiteracyOutcome` | `education_expected_completion` | Date | `backend/app/models/literacy_outcomes.py` | 95 |
| `LiteracyOutcome` | `certification_issuer` | String | `backend/app/models/literacy_outcomes.py` | 99 |
| `LiteracyPartnershipProgramLink` | `partnership_type` | SQLEnum | `backend/app/models/literacy_partnerships.py` | 139 |
| `LiteracyPartnershipProgramLink` | `data_sharing_allowed` | Boolean | `backend/app/models/literacy_partnerships.py` | 148 |
| `LiteracyPartnershipProgramLink` | `data_sharing_type` | String | `backend/app/models/literacy_partnerships.py` | 149 |
| `LiteracyPartnershipProgramLink` | `shared_resources` | Text | `backend/app/models/literacy_partnerships.py` | 150 |
| `LiteracyProgress` | `sessions_scheduled` | Integer | `backend/app/models/literacy_learner.py` | 378 |
| `LiteracyProgress` | `sessions_missed` | Integer | `backend/app/models/literacy_learner.py` | 380 |
| `LiteracyProgress` | `assessment_completed` | Boolean | `backend/app/models/literacy_learner.py` | 388 |
| `LiteracyProgress` | `new_level_achieved` | Boolean | `backend/app/models/literacy_learner.py` | 389 |
| `LiteracyProgress` | `skills_improved` | Text | `backend/app/models/literacy_learner.py` | 393 |
| `LiteracyProgress` | `next_level_readiness` | Numeric | `backend/app/models/literacy_learner.py` | 394 |
| `LiteracyResource` | `estimated_reading_level` | Integer | `backend/app/models/literacy_resources.py` | 130 |
| `LiteracyResource` | `url_type` | String | `backend/app/models/literacy_resources.py` | 134 |
| `LiteracyResource` | `digital_file_url` | Text | `backend/app/models/literacy_resources.py` | 136 |
| `LiteracyResource` | `library_copy_id` | Integer | `backend/app/models/literacy_resources.py` | 137 |
| `LiteracyResource` | `learner_reviews` | Integer | `backend/app/models/literacy_resources.py` | 143 |
| `LiteracyResourceRecommendation` | `recommended_date` | DateTime | `backend/app/models/literacy_resources.py` | 179 |
| `LiteracyResourceRecommendation` | `recommendation_score` | Numeric | `backend/app/models/literacy_resources.py` | 180 |
| `LiteracyResourceRecommendation` | `order_rank` | Integer | `backend/app/models/literacy_resources.py` | 183 |
| `LiteracyResourceRecommendation` | `was_accessed` | Boolean | `backend/app/models/literacy_resources.py` | 187 |
| `LiteracyResourceRecommendation` | `was_borrowed` | Boolean | `backend/app/models/literacy_resources.py` | 188 |
| `LiteracyResourceRecommendation` | `learner_rating` | Integer | `backend/app/models/literacy_resources.py` | 190 |
| `LiteracySessionLog` | `actual_start` | DateTime | `backend/app/models/literacy_matching.py` | 192 |
| `LiteracySessionLog` | `actual_end` | DateTime | `backend/app/models/literacy_matching.py` | 193 |
| `LiteracySessionLog` | `learner_present` | Boolean | `backend/app/models/literacy_matching.py` | 202 |
| `LiteracySessionLog` | `tutor_present` | Boolean | `backend/app/models/literacy_matching.py` | 203 |
| `LiteracySessionNotes` | `skills_practiced` | Text | `backend/app/models/literacy_matching.py` | 249 |
| `LiteracySessionNotes` | `progress_notes` | Text | `backend/app/models/literacy_matching.py` | 250 |
| `LiteracySessionNotes` | `homework_from_previous` | Text | `backend/app/models/literacy_matching.py` | 254 |
| `LiteracySessionNotes` | `next_lesson_focus` | Text | `backend/app/models/literacy_matching.py` | 255 |
| `LiteracySessionNotes` | `learner_mood` | String | `backend/app/models/literacy_matching.py` | 258 |
| `LiteracySessionNotes` | `behavioral_notes` | Text | `backend/app/models/literacy_matching.py` | 260 |
| `LiteracySessionNotes` | `recommended_adjustments` | Text | `backend/app/models/literacy_matching.py` | 267 |
| `LiteracySessionNotes` | `concerns` | Text | `backend/app/models/literacy_matching.py` | 268 |
| `LiteracySessionSchedule` | `tutor_confirmed` | Boolean | `backend/app/models/literacy_matching.py` | 156 |
| `LiteracySessionSchedule` | `rescheduled_from_id` | Integer | `backend/app/models/literacy_matching.py` | 163 |
| `LiteracySessionSchedule` | `reschedule_reason` | String | `backend/app/models/literacy_matching.py` | 164 |
| `LiteracyTutorMatch` | `match_notes` | Text | `backend/app/models/literacy_matching.py` | 106 |
| `LiteracyTutorMatch` | `tutor_feedback` | Text | `backend/app/models/literacy_matching.py` | 108 |
| `LiteracyTutorTrainingRecord` | `certificate_url` | Text | `backend/app/models/literacy_tutor.py` | 223 |
| `LocalComplianceConfig` | `local_privacy_ordinance_url` | String | `backend/app/models/state_compliance.py` | 349 |
| `LocalComplianceConfig` | `non_resident_fee` | String | `backend/app/models/state_compliance.py` | 360 |
| `LocalComplianceConfig` | `non_resident_allowed` | Boolean | `backend/app/models/state_compliance.py` | 361 |
| `LocalComplianceConfig` | `accessibility_contact_required` | Boolean | `backend/app/models/state_compliance.py` | 365 |
| `LocalComplianceConfig` | `local_library_system` | String | `backend/app/models/state_compliance.py` | 374 |
| `LocalComplianceConfig` | `local_system_id` | String | `backend/app/models/state_compliance.py` | 375 |
| `LocalComplianceConfig` | `local_children_programs` | JSON | `backend/app/models/state_compliance.py` | 388 |
| `LocalComplianceConfig` | `local_senior_programs` | JSON | `backend/app/models/state_compliance.py` | 389 |
| `LocalComplianceConfig` | `local_ada_accommodations` | JSON | `backend/app/models/state_compliance.py` | 390 |
| `MakerspaceCertification` | `last_renewal_at` | DateTime | `backend/app/models/makerspace.py` | 339 |
| `MakerspaceWorkshop` | `parent_workshop_id` | Integer | `backend/app/models/makerspace.py` | 974 |
| `MarketingCampaign` | `campaign_type` | String | `backend/app/models/marketing.py` | 414 |
| `MarketingCampaign` | `mailchimp_campaign_id` | String | `backend/app/models/marketing.py` | 433 |
| `MarketingCampaign` | `opens_count` | Integer | `backend/app/models/marketing.py` | 437 |
| `MarketingCampaign` | `clicks_count` | Integer | `backend/app/models/marketing.py` | 438 |
| `MarketingCampaign` | `unsubscribes_count` | Integer | `backend/app/models/marketing.py` | 439 |
| `MarketingCampaign` | `bounces_count` | Integer | `backend/app/models/marketing.py` | 440 |
| `MediaResponseProtocol` | `initial_statement` | Text | `backend/app/models/threat_response.py` | 347 |
| `MediaResponseProtocol` | `holding_statement` | Text | `backend/app/models/threat_response.py` | 348 |
| `MediaResponseProtocol` | `resolution_statement` | Text | `backend/app/models/threat_response.py` | 349 |
| `MediaResponseProtocol` | `condolence_statement` | Text | `backend/app/models/threat_response.py` | 350 |
| `MediaResponseProtocol` | `authorized_spokespersons` | JSON | `backend/app/models/threat_response.py` | 353 |
| `MediaResponseProtocol` | `media_contact_number` | String | `backend/app/models/threat_response.py` | 354 |
| `MediaResponseProtocol` | `coordinate_with_agencies` | JSON | `backend/app/models/threat_response.py` | 358 |
| `MedicalEmergencyAlert` | `first_responder_staff_ids` | Text | `backend/app/models/emergency_alert.py` | 98 |
| `MedicalEmergencyAlert` | `first_aid_kit_location_id` | Integer | `backend/app/models/emergency_alert.py` | 101 |
| `MentorshipPairing` | `paired_by_id` | Integer | `backend/app/models/teen_volunteer.py` | 557 |
| `ModerationAlert` | `threshold_exceeded` | String | `backend/app/models/monitoring.py` | 123 |
| `ModerationAlert` | `review_items` | JSON | `backend/app/models/monitoring.py` | 128 |
| `MultilingualResource` | `custom_metadata` | JSONB | `backend/app/models/immigrant_services.py` | 500 |
| `NewsletterSubscription` | `consent_ip_address` | String | `backend/app/models/marketing.py` | 136 |
| `NotificationMetrics` | `window_start` | DateTime | `backend/app/models/notification_failure.py` | 127 |
| `NotificationMetrics` | `timeout_count` | Integer | `backend/app/models/notification_failure.py` | 133 |
| `NotificationPreferences` | `email_training_new_course` | Boolean | `backend/app/models/notification.py` | 212 |
| `NotificationPreferences` | `email_training_course_completed` | Boolean | `backend/app/models/notification.py` | 213 |
| `NotificationPreferences` | `email_training_milestone` | Boolean | `backend/app/models/notification.py` | 214 |
| `NotificationPreferences` | `email_training_certificate` | Boolean | `backend/app/models/notification.py` | 215 |
| `NotificationPreferences` | `email_training_streak_reminder` | Boolean | `backend/app/models/notification.py` | 216 |
| `NotificationPreferences` | `email_training_new_content` | Boolean | `backend/app/models/notification.py` | 217 |
| `NotificationPreferences` | `email_training_skill_assessment` | Boolean | `backend/app/models/notification.py` | 218 |
| `NotificationPreferences` | `email_training_weekly_digest` | Boolean | `backend/app/models/notification.py` | 219 |
| `NotificationPreferences` | `streak_reminder_days` | Integer | `backend/app/models/notification.py` | 222 |
| `NotificationPreferences` | `email_review_response` | Boolean | `backend/app/models/notification.py` | 245 |
| `NotificationPreferences` | `email_board_meeting_scheduled` | Boolean | `backend/app/models/notification.py` | 248 |
| `NotificationPreferences` | `email_board_agenda_published` | Boolean | `backend/app/models/notification.py` | 249 |
| `NotificationPreferences` | `email_board_vote_reminder` | Boolean | `backend/app/models/notification.py` | 250 |
| `NotificationPreferences` | `email_board_motion_updates` | Boolean | `backend/app/models/notification.py` | 251 |
| `NotificationPreferences` | `email_board_resolution_adopted` | Boolean | `backend/app/models/notification.py` | 252 |
| `NotificationPreferences` | `email_board_action_item_due` | Boolean | `backend/app/models/notification.py` | 253 |
| `NotificationPreferences` | `email_board_action_item_assigned` | Boolean | `backend/app/models/notification.py` | 254 |
| `NotificationPreferences` | `email_board_document_published` | Boolean | `backend/app/models/notification.py` | 255 |
| `NotificationPreferences` | `email_board_public_comment_received` | Boolean | `backend/app/models/notification.py` | 256 |
| `NotificationPreferences` | `email_board_comment_period_alerts` | Boolean | `backend/app/models/notification.py` | 257 |
| `NotificationPreferences` | `email_board_committee_appointment` | Boolean | `backend/app/models/notification.py` | 258 |
| `NotificationPreferences` | `email_board_committee_meeting` | Boolean | `backend/app/models/notification.py` | 259 |
| `NotificationPreferences` | `board_meeting_reminder_days` | Integer | `backend/app/models/notification.py` | 262 |
| `NotificationPreferences` | `board_vote_reminder_hours` | Integer | `backend/app/models/notification.py` | 263 |
| `NotificationPreferences` | `board_action_item_reminder_days` | Integer | `backend/app/models/notification.py` | 264 |
| `NotificationPreferences` | `staff_daily_alert_time` | String | `backend/app/models/notification.py` | 268 |
| `NotificationPreferences` | `staff_daily_alert_days` | JSON | `backend/app/models/notification.py` | 269 |
| `OfflineMode` | `is_building_wide` | Boolean | `backend/app/models/emergency_operations.py` | 56 |
| `OfflineMode` | `enable_paper_checkout` | Boolean | `backend/app/models/emergency_operations.py` | 59 |
| `OfflineMode` | `enable_phone_renewals` | Boolean | `backend/app/models/emergency_operations.py` | 60 |
| `OfflineMode` | `enable_hold_bypass` | Boolean | `backend/app/models/emergency_operations.py` | 61 |
| `OfflineMode` | `sync_on_restore` | Boolean | `backend/app/models/emergency_operations.py` | 62 |
| `OfflineModeSession` | `started_by_id` | Integer | `backend/app/models/system_status.py` | 261 |
| `OfflineModeSession` | `trigger_issue_id` | Integer | `backend/app/models/system_status.py` | 264 |
| `OfflineModeSession` | `synced_transactions` | Integer | `backend/app/models/system_status.py` | 269 |
| `OfflineModeSession` | `sync_completed_at` | DateTime | `backend/app/models/system_status.py` | 271 |
| `OfflineModeSession` | `sync_errors` | JSON | `backend/app/models/system_status.py` | 272 |
| `OperationContactCascade` | `contact_phone_backup` | String | `backend/app/models/emergency_operations.py` | 242 |
| `OperationContactCascade` | `condition_triggers` | JSON | `backend/app/models/emergency_operations.py` | 246 |
| `OperationContactCascade` | `escalate_if_no_response` | Boolean | `backend/app/models/emergency_operations.py` | 251 |
| `OperationContactCascade` | `escalation_timeout_minutes` | Integer | `backend/app/models/emergency_operations.py` | 252 |
| `OperationContactCascade` | `order_index` | Integer | `backend/app/models/emergency_operations.py` | 261 |
| `OverDriveCheckout` | `fulfillment_id` | String | `backend/app/models/overdrive.py` | 105 |
| `OverDriveCirculationStat` | `holds_by_format` | JSONB | `backend/app/models/overdrive.py` | 256 |
| `OverDriveCirculationStat` | `top_checkouts` | JSONB | `backend/app/models/overdrive.py` | 259 |
| `OverDriveCirculationStat` | `top_holds` | JSONB | `backend/app/models/overdrive.py` | 260 |
| `PASystem` | `announcement_templates` | JSON | `backend/app/models/security_integration.py` | 279 |
| `PASystem` | `broadcast_zones` | JSON | `backend/app/models/security_integration.py` | 283 |
| `PCICompliance` | `accepts_credit_cards` | Boolean | `backend/app/models/compliance_tracking.py` | 330 |
| `PCICompliance` | `uses_payment_processor` | String | `backend/app/models/compliance_tracking.py` | 331 |
| `PCICompliance` | `payment_processor_pci_certified` | Boolean | `backend/app/models/compliance_tracking.py` | 332 |
| `PCICompliance` | `stores_card_data` | Boolean | `backend/app/models/compliance_tracking.py` | 335 |
| `PCICompliance` | `card_data_encrypted` | Boolean | `backend/app/models/compliance_tracking.py` | 336 |
| `PCICompliance` | `card_data_tokenized` | Boolean | `backend/app/models/compliance_tracking.py` | 337 |
| `PCICompliance` | `never_stores_cvv` | Boolean | `backend/app/models/compliance_tracking.py` | 338 |
| `PCICompliance` | `firewall_in_place` | Boolean | `backend/app/models/compliance_tracking.py` | 341 |
| `PCICompliance` | `antivirus_updated` | Boolean | `backend/app/models/compliance_tracking.py` | 342 |
| `PCICompliance` | `strong_passwords_enforced` | Boolean | `backend/app/models/compliance_tracking.py` | 343 |
| `PCICompliance` | `network_regularly_tested` | Boolean | `backend/app/models/compliance_tracking.py` | 344 |
| `PCICompliance` | `assessor_name` | String | `backend/app/models/compliance_tracking.py` | 350 |
| `PCICompliance` | `pci_dss_level` | Integer | `backend/app/models/compliance_tracking.py` | 353 |
| `PCICompliance` | `current_certification_expires` | Date | `backend/app/models/compliance_tracking.py` | 354 |
| `PCICompliance` | `certificate_file` | String | `backend/app/models/compliance_tracking.py` | 355 |
| `PCICompliance` | `data_breach_incident_plan` | String | `backend/app/models/compliance_tracking.py` | 358 |
| `PCICompliance` | `breach_notification_procedures` | Text | `backend/app/models/compliance_tracking.py` | 359 |
| `PTOConflict` | `conflict_type` | String | `backend/app/models/pto.py` | 276 |
| `PTOConflict` | `conflicting_request_ids` | String | `backend/app/models/pto.py` | 277 |
| `PTOConflict` | `conflict_description` | Text | `backend/app/models/pto.py` | 278 |
| `PTOCoverage` | `coverage_user_id` | Integer | `backend/app/models/pto.py` | 248 |
| `PTOCoverage` | `coverage_status` | String | `backend/app/models/pto.py` | 251 |
| `PTORecurrence` | `next_occurrence_date` | Date | `backend/app/models/pto.py` | 226 |
| `PTORequest` | `documentation_url` | String | `backend/app/models/pto.py` | 65 |
| `PTORequest` | `has_conflicts` | Boolean | `backend/app/models/pto.py` | 85 |
| `PTORequest` | `conflict_checked_at` | DateTime | `backend/app/models/pto.py` | 86 |
| `PTORequest` | `recurring_parent_id` | Integer | `backend/app/models/pto.py` | 90 |
| `PanicAlert` | `alert_metadata` | JSON | `backend/app/models/panic_alert.py` | 85 |
| `PanicAlertHistory` | `action_metadata` | JSON | `backend/app/models/panic_alert.py` | 157 |
| `PaperBackupForm` | `form_description` | Text | `backend/app/models/emergency_operations.py` | 94 |
| `PaperBackupForm` | `print_instructions` | Text | `backend/app/models/emergency_operations.py` | 100 |
| `PaperBackupSubmission` | `sync_conflict` | Text | `backend/app/models/emergency_operations.py` | 138 |
| `PaperBackupSubmission` | `form_image_url` | String | `backend/app/models/emergency_operations.py` | 142 |
| `PaperBackupSubmission` | `form_image_backup_url` | String | `backend/app/models/emergency_operations.py` | 143 |
| `ParentGuardianConsent` | `consent_document_url` | Text | `backend/app/models/teen_volunteer.py` | 280 |
| `ParentGuardianConsent` | `consent_declined_date` | DateTime | `backend/app/models/teen_volunteer.py` | 282 |
| `ParentGuardianConsent` | `consent_revoked_date` | DateTime | `backend/app/models/teen_volunteer.py` | 283 |
| `ParentGuardianConsent` | `approved_by_signature` | Text | `backend/app/models/teen_volunteer.py` | 289 |
| `ParentGuardianConsent` | `time_restrictions` | Text | `backend/app/models/teen_volunteer.py` | 301 |
| `PartnerImpactReport` | `underserved_population_served` | Integer | `backend/app/models/partner_collaboration.py` | 740 |
| `PartnerImpactReport` | `challenges_and_solutions` | JSONB | `backend/app/models/partner_collaboration.py` | 749 |
| `PartnerImpactReport` | `cost_savings_generated` | Float | `backend/app/models/partner_collaboration.py` | 753 |
| `PartnerOrganization` | `partnership_types` | Text | `backend/app/models/literacy_partnerships.py` | 98 |
| `PartnerOrganization` | `custom_metadata` | JSONB | `backend/app/models/immigrant_services.py` | 612 |
| `PartnerRecognition` | `presented_by_id` | Integer | `backend/app/models/partner_collaboration.py` | 841 |
| `PartnerRecognition` | `certificate_url` | String | `backend/app/models/partner_collaboration.py` | 845 |
| `PartnerRecognition` | `media_urls` | JSONB | `backend/app/models/partner_collaboration.py` | 850 |
| `PartnerRecognition` | `photos_url` | String | `backend/app/models/partner_collaboration.py` | 857 |
| `PartnershipAgreement` | `draft_status` | String | `backend/app/models/partner_collaboration.py` | 584 |
| `PatronAgeVerification` | `terms_acknowledged` | Boolean | `backend/app/models/cannabis_strain.py` | 560 |
| `PatronAgeVerification` | `privacy_policy_acknowledged` | Boolean | `backend/app/models/cannabis_strain.py` | 562 |
| `PatronBoundary` | `approved_by_director` | Boolean | `backend/app/models/patron_boundaries.py` | 81 |
| `PatronBoundary` | `incident_dates` | JSON | `backend/app/models/patron_boundaries.py` | 90 |
| `PatronBoundary` | `rehabilitation_conditions` | JSON | `backend/app/models/patron_boundaries.py` | 94 |
| `PatronBoundary` | `rehabilitation_progress` | Text | `backend/app/models/patron_boundaries.py` | 95 |
| `PatronChatbotContext` | `escalation_count_today` | Integer | `backend/app/models/knowledge_base.py` | 512 |
| `PayrollRecord` | `payroll_system_ref` | String | `backend/app/models/fair_scheduling.py` | 422 |
| `PhoneVerification` | `verification_code_hash` | String | `backend/app/models/sms.py` | 319 |
| `PolicyEnforcementTracking` | `action_details` | Text | `backend/app/models/legal_compliance.py` | 931 |
| `PolicyEnforcementTracking` | `is_confidential` | Boolean | `backend/app/models/legal_compliance.py` | 944 |
| `PolicyReview` | `policy_description` | Text | `backend/app/models/compliance_tracking.py` | 664 |
| `PolicyReview` | `policy_category` | String | `backend/app/models/compliance_tracking.py` | 665 |
| `PolicyReview` | `review_frequency_months` | Integer | `backend/app/models/compliance_tracking.py` | 677 |
| `PolicyReview` | `requires_board_approval` | Boolean | `backend/app/models/compliance_tracking.py` | 682 |
| `PolicyReview` | `revision_notes` | Text | `backend/app/models/compliance_tracking.py` | 687 |
| `PolicyReview` | `under_revision` | Boolean | `backend/app/models/compliance_tracking.py` | 688 |
| `PolicyReview` | `revision_deadline` | Date | `backend/app/models/compliance_tracking.py` | 689 |
| `PolicyReview` | `previous_versions` | JSONB | `backend/app/models/compliance_tracking.py` | 693 |
| `PolicyReview` | `reviewer_ids` | ARRAY | `backend/app/models/compliance_tracking.py` | 697 |
| `PopularStrainReport` | `top_educational_content` | JSONB | `backend/app/models/cannabis_strain.py` | 1496 |
| `PostDisasterAssessment` | `roof_damage` | Text | `backend/app/models/emergency_operations.py` | 672 |
| `PostDisasterAssessment` | `utilities_status` | JSON | `backend/app/models/emergency_operations.py` | 674 |
| `PostDisasterAssessment` | `hazard_severity_level` | String | `backend/app/models/emergency_operations.py` | 678 |
| `PostDisasterAssessment` | `safety_recommendations` | Text | `backend/app/models/emergency_operations.py` | 679 |
| `PostDisasterAssessment` | `materials_affected` | JSON | `backend/app/models/emergency_operations.py` | 683 |
| `PostDisasterAssessment` | `mold_extent` | Text | `backend/app/models/emergency_operations.py` | 685 |
| `PostDisasterAssessment` | `servers_operational` | Boolean | `backend/app/models/emergency_operations.py` | 688 |
| `PostDisasterAssessment` | `network_operational` | Boolean | `backend/app/models/emergency_operations.py` | 689 |
| `PostDisasterAssessment` | `backup_systems_operational` | Boolean | `backend/app/models/emergency_operations.py` | 690 |
| `PostDisasterAssessment` | `data_integrity_status` | String | `backend/app/models/emergency_operations.py` | 691 |
| `PostDisasterAssessment` | `patron_services_available` | Boolean | `backend/app/models/emergency_operations.py` | 694 |
| `PostDisasterAssessment` | `circulation_possible` | Boolean | `backend/app/models/emergency_operations.py` | 695 |
| `PostDisasterAssessment` | `estimated_service_restoration_hours` | Integer | `backend/app/models/emergency_operations.py` | 696 |
| `PostDisasterAssessment` | `estimated_income_loss` | Float | `backend/app/models/emergency_operations.py` | 701 |
| `PostDisasterAssessment` | `photo_count` | Integer | `backend/app/models/emergency_operations.py` | 705 |
| `PostDisasterAssessment` | `documentation_notes` | Text | `backend/app/models/emergency_operations.py` | 706 |
| `PostDisasterAssessment` | `photos_location` | String | `backend/app/models/emergency_operations.py` | 707 |
| `PostDisasterAssessment` | `immediate_actions_required` | Text | `backend/app/models/emergency_operations.py` | 710 |
| `PostDisasterAssessment` | `short_term_recovery_plan` | Text | `backend/app/models/emergency_operations.py` | 711 |
| `PostDisasterAssessment` | `long_term_recovery_plan` | Text | `backend/app/models/emergency_operations.py` | 712 |
| `PostDisasterAssessment` | `lead_assessor_id` | Integer | `backend/app/models/emergency_operations.py` | 716 |
| `PrintJob` | `paper_size` | SQLEnum | `backend/app/models/print.py` | 116 |
| `PrintPricing` | `blackwhite_price_per_page` | Numeric | `backend/app/models/print.py` | 324 |
| `PrintPricing` | `color_price_per_page` | Numeric | `backend/app/models/print.py` | 325 |
| `PrintPricing` | `bulk_threshold_pages` | Integer | `backend/app/models/print.py` | 329 |
| `PrintQuota` | `quota_override_enabled` | Boolean | `backend/app/models/print.py` | 380 |
| `PrintQuota` | `quota_override_reason` | String | `backend/app/models/print.py` | 381 |
| `PrintQuota` | `enforce_quota` | Boolean | `backend/app/models/print.py` | 384 |
| `PrintQuota` | `allow_overage` | Boolean | `backend/app/models/print.py` | 385 |
| `PrintRefund` | `print_job_id` | Integer | `backend/app/models/print.py` | 407 |
| `PrintReleaseStation` | `pin_length` | Integer | `backend/app/models/print.py` | 302 |
| `PrintReleaseStation` | `pin_expiration_minutes` | Integer | `backend/app/models/print.py` | 303 |
| `PrintReleaseStation` | `require_payment_before_release` | Boolean | `backend/app/models/print.py` | 304 |
| `PrintReleaseStation` | `total_jobs_released` | Integer | `backend/app/models/print.py` | 307 |
| `PrintReleaseStation` | `total_payments_collected` | Numeric | `backend/app/models/print.py` | 308 |
| `Printer` | `snmp_community` | String | `backend/app/models/print.py` | 233 |
| `Printer` | `supports_paper_sizes` | JSON | `backend/app/models/print.py` | 238 |
| `Printer` | `total_color_pages` | Integer | `backend/app/models/print.py` | 255 |
| `PrivacyAlert` | `old_visibility_states` | JSON | `backend/app/models/monitoring.py` | 71 |
| `PrivacyAlert` | `new_visibility_states` | JSON | `backend/app/models/monitoring.py` | 72 |
| `PrivacyAlert` | `is_anomalous` | Boolean | `backend/app/models/monitoring.py` | 76 |
| `Program` | `attendance_demographics` | JSON | `backend/app/models/program.py` | 156 |
| `ProgramRegistration` | `participant_name` | String | `backend/app/models/program.py` | 215 |
| `ProgramRegistration` | `participant_email` | String | `backend/app/models/program.py` | 216 |
| `ProgramRegistration` | `participant_phone` | String | `backend/app/models/program.py` | 217 |
| `ProgramRegistration` | `checked_in_by_id` | Integer | `backend/app/models/program.py` | 238 |
| `ProgramRegistration` | `resident_status` | String | `backend/app/models/program.py` | 247 |
| `ProgramRegistration` | `demographics_data` | JSON | `backend/app/models/program.py` | 250 |
| `ProgramSession` | `lead_facilitator_id` | Integer | `backend/app/models/partner_collaboration.py` | 399 |
| `ProgramSession` | `co_facilitators` | JSONB | `backend/app/models/partner_collaboration.py` | 400 |
| `ProgressCheckpoint` | `checkpoint_type` | String | `backend/app/models/learning_platform_enhanced.py` | 338 |
| `ProgressCheckpoint` | `passing_criteria` | JSONB | `backend/app/models/learning_platform_enhanced.py` | 345 |
| `PublicComment` | `attachment_file_path` | String | `backend/app/models/board/public_comment.py` | 61 |
| `PublicComment` | `attachment_mime_type` | String | `backend/app/models/board/public_comment.py` | 62 |
| `PublicComment` | `attachment_file_size` | Integer | `backend/app/models/board/public_comment.py` | 63 |
| `PublicRecordsRedaction` | `redacted_by_id` | Integer | `backend/app/models/public_records_request.py` | 375 |
| `PublicRecordsRequest` | `request_document_id` | String | `backend/app/models/public_records_request.py` | 238 |
| `PublicRecordsRequest` | `response_document_id` | String | `backend/app/models/public_records_request.py` | 239 |
| `PublicRecordsRequest` | `released_documents_path` | String | `backend/app/models/public_records_request.py` | 240 |
| `ReadingAmbassadorCertification` | `renewal_eligible_at` | DateTime | `backend/app/models/reading.py` | 633 |
| `ReadingOrderEventIssue` | `is_essential` | Boolean | `backend/app/models/comic_cataloging.py` | 480 |
| `ReadingOrderEventIssue` | `is_optional` | Boolean | `backend/app/models/comic_cataloging.py` | 481 |
| `RecognitionAward` | `awarded_at` | DateTime | `backend/app/models/volunteer.py` | 779 |
| `RecognitionAward` | `awarded_by_id` | Integer | `backend/app/models/volunteer.py` | 780 |
| `RecognitionAward` | `presentation_details` | Text | `backend/app/models/volunteer.py` | 784 |
| `RecognitionAward` | `public_announcement` | Boolean | `backend/app/models/volunteer.py` | 785 |
| `ReferenceLetter` | `letter_body` | Text | `backend/app/models/volunteer.py` | 860 |
| `ReferenceLetter` | `volunteer_total_hours` | Float | `backend/app/models/volunteer.py` | 863 |
| `ReferenceLetter` | `volunteer_years_of_service` | Float | `backend/app/models/volunteer.py` | 864 |
| `ReferenceLetter` | `volunteer_roles` | ARRAY | `backend/app/models/volunteer.py` | 865 |
| `ReferenceLetter` | `shared_with_volunteer_at` | DateTime | `backend/app/models/volunteer.py` | 881 |
| `ReferenceLetter` | `sent_to_recipient_at` | DateTime | `backend/app/models/volunteer.py` | 882 |
| `RegulationAlert` | `notification_sent_at` | DateTime | `backend/app/models/state_compliance.py` | 523 |
| `RegulationAlert` | `notification_recipients` | JSON | `backend/app/models/state_compliance.py` | 524 |
| `RegulationMonitor` | `source_feed_url` | String | `backend/app/models/state_compliance.py` | 448 |
| `RegulationMonitor` | `enacted_date` | Date | `backend/app/models/state_compliance.py` | 457 |
| `RegulationMonitor` | `full_text_url` | String | `backend/app/models/state_compliance.py` | 462 |
| `RegulationMonitor` | `impact_assessment` | Text | `backend/app/models/state_compliance.py` | 463 |
| `RegulationMonitor` | `affects_reporting` | Boolean | `backend/app/models/state_compliance.py` | 470 |
| `RegulationMonitor` | `affects_registration` | Boolean | `backend/app/models/state_compliance.py` | 471 |
| `RegulationMonitor` | `config_changes_required` | JSON | `backend/app/models/state_compliance.py` | 486 |
| `RegulatoryChange` | `affected_departments` | ARRAY | `backend/app/models/legal_compliance.py` | 856 |
| `RegulatoryChange` | `estimated_implementation_cost` | Float | `backend/app/models/legal_compliance.py` | 857 |
| `RegulatoryChange` | `impact_analysis` | Text | `backend/app/models/legal_compliance.py` | 860 |
| `RegulatoryChange` | `required_actions` | JSONB | `backend/app/models/legal_compliance.py` | 861 |
| `RegulatoryChange` | `related_requirement_ids` | JSONB | `backend/app/models/legal_compliance.py` | 877 |
| `ReportSchedule` | `report_template_id` | Integer | `backend/app/models/strategic.py` | 866 |
| `ReportSchedule` | `month_of_year` | Integer | `backend/app/models/strategic.py` | 875 |
| `ReportSchedule` | `next_run` | DateTime | `backend/app/models/strategic.py` | 881 |
| `ReportSchedule` | `email_subject` | String | `backend/app/models/strategic.py` | 885 |
| `ReportSchedule` | `email_body_template` | Text | `backend/app/models/strategic.py` | 886 |
| `ResourceSharingRequest` | `delivery_location` | String | `backend/app/models/partner_collaboration.py` | 274 |
| `RetentionPolicyRule` | `last_execution_count` | Integer | `backend/app/models/unified_compliance_audit.py` | 521 |
| `ReunificationEvent` | `child_accounted` | Boolean | `backend/app/models/threat_response.py` | 312 |
| `ReunificationEvent` | `child_safe_location` | String | `backend/app/models/threat_response.py` | 313 |
| `ReunificationEvent` | `authorization_verified` | Boolean | `backend/app/models/threat_response.py` | 320 |
| `RiskAssessment` | `changes_since_last` | Text | `backend/app/models/strategic.py` | 646 |
| `RiskMitigationStrategy` | `strategy_type` | String | `backend/app/models/strategic.py` | 670 |
| `RiskMitigationStrategy` | `action_steps` | JSONB | `backend/app/models/strategic.py` | 673 |
| `RiskMitigationStrategy` | `responsible_person_id` | Integer | `backend/app/models/strategic.py` | 674 |
| `RiskMitigationStrategy` | `effectiveness_rating` | Integer | `backend/app/models/strategic.py` | 683 |
| `RiskReview` | `risk_level_change` | String | `backend/app/models/strategic.py` | 709 |
| `RiskReview` | `mitigation_effectiveness` | Text | `backend/app/models/strategic.py` | 713 |
| `RoleSettings` | `checkout_duration_days` | Integer | `backend/app/models/permission.py` | 58 |
| `RoleSettings` | `hold_duration_days` | Integer | `backend/app/models/permission.py` | 59 |
| `RoleSettings` | `max_fine_amount` | Integer | `backend/app/models/permission.py` | 62 |
| `RoleSettings` | `can_use_digital_resources` | Boolean | `backend/app/models/permission.py` | 71 |
| `RoleSettings` | `can_access_adult_content` | Boolean | `backend/app/models/permission.py` | 72 |
| `RoleSettings` | `can_book_meeting_rooms` | Boolean | `backend/app/models/permission.py` | 73 |
| `RoleSettings` | `can_use_3d_printer` | Boolean | `backend/app/models/permission.py` | 74 |
| `RoleSettings` | `requires_guardian` | Boolean | `backend/app/models/permission.py` | 77 |
| `RoleSettings` | `home_delivery_eligible` | Boolean | `backend/app/models/permission.py` | 78 |
| `Room` | `walkout_grace_minutes` | Integer | `backend/app/models/room.py` | 93 |
| `Room` | `enable_occupancy_sensor` | Boolean | `backend/app/models/room.py` | 94 |
| `RoomOccupancySensor` | `last_motion_at` | DateTime | `backend/app/models/room.py` | 426 |
| `RoyaltyAuditLog` | `withholding_amount` | Float | `backend/app/models/indie_author.py` | 658 |
| `RoyaltyDispute` | `amount_disputed` | Float | `backend/app/models/indie_author.py` | 675 |
| `RoyaltyDispute` | `holdback_amount` | Float | `backend/app/models/indie_author.py` | 676 |
| `SMSCostRecord` | `messages_sent` | Integer | `backend/app/models/sms.py` | 179 |
| `SMSCostRecord` | `messages_delivered` | Integer | `backend/app/models/sms.py` | 180 |
| `SMSCostRecord` | `messages_failed` | Integer | `backend/app/models/sms.py` | 181 |
| `SMSCostRecord` | `total_segments` | Integer | `backend/app/models/sms.py` | 182 |
| `SMSCostRecord` | `total_cost_cents` | Integer | `backend/app/models/sms.py` | 185 |
| `SMSDeliveryLog` | `raw_callback_data` | JSON | `backend/app/models/sms.py` | 152 |
| `SMSTemplate` | `allow_multipart` | Boolean | `backend/app/models/sms.py` | 217 |
| `SMSTemplate` | `updated_by_user_id` | Integer | `backend/app/models/sms.py` | 229 |
| `SafetyInspection` | `frequency_months` | Integer | `backend/app/models/compliance_tracking.py` | 555 |
| `SafetyInspection` | `regulatory_requirement` | Boolean | `backend/app/models/compliance_tracking.py` | 556 |
| `SafetyInspection` | `inspector_name` | String | `backend/app/models/compliance_tracking.py` | 559 |
| `SafetyInspection` | `inspector_company` | String | `backend/app/models/compliance_tracking.py` | 560 |
| `SafetyInspection` | `inspector_license` | String | `backend/app/models/compliance_tracking.py` | 561 |
| `SafetyInspection` | `inspector_contact` | String | `backend/app/models/compliance_tracking.py` | 562 |
| `SafetyInspection` | `critical_issues` | Integer | `backend/app/models/compliance_tracking.py` | 567 |
| `SafetyInspection` | `non_critical_issues` | Integer | `backend/app/models/compliance_tracking.py` | 568 |
| `SafetyInspection` | `remediation_required` | Boolean | `backend/app/models/compliance_tracking.py` | 571 |
| `SafetyInspection` | `remediation_completed` | Boolean | `backend/app/models/compliance_tracking.py` | 573 |
| `SafetyInspection` | `remediation_completion_date` | Date | `backend/app/models/compliance_tracking.py` | 574 |
| `SafetyInspection` | `remediation_verified` | Boolean | `backend/app/models/compliance_tracking.py` | 575 |
| `SafetyInspection` | `inspection_report` | String | `backend/app/models/compliance_tracking.py` | 578 |
| `ScanToEmail` | `email_subject` | String | `backend/app/models/print.py` | 483 |
| `SchoolVerificationLetter` | `letter_template` | String | `backend/app/models/teen_volunteer.py` | 490 |
| `SchoolVerificationLetter` | `letter_format` | String | `backend/app/models/teen_volunteer.py` | 493 |
| `SchoolVerificationLetter` | `sent_to_school` | Boolean | `backend/app/models/teen_volunteer.py` | 496 |
| `SchoolVerificationLetter` | `school_phone` | String | `backend/app/models/teen_volunteer.py` | 500 |
| `SchoolVerificationLetter` | `signed_by_id` | Integer | `backend/app/models/teen_volunteer.py` | 509 |
| `SchoolVerificationLetter` | `signed_date` | DateTime | `backend/app/models/teen_volunteer.py` | 513 |
| `SeasonalFAQ` | `custom_content` | Text | `backend/app/models/knowledge_base.py` | 481 |
| `SecuritySystem` | `system_type` | SQLEnum | `backend/app/models/security_integration.py` | 49 |
| `SecuritySystem` | `zone` | String | `backend/app/models/security_integration.py` | 58 |
| `SecuritySystem` | `webhook_url` | String | `backend/app/models/security_integration.py` | 70 |
| `SecuritySystem` | `connection_timeout_seconds` | Integer | `backend/app/models/security_integration.py` | 75 |
| `SemanticSearchCache` | `results_json` | JSON | `backend/app/models/embeddings.py` | 317 |
| `SeriesNotificationRule` | `trigger_metadata` | JSONB | `backend/app/models/series_management.py` | 407 |
| `SeriesReadingOrder` | `alternate_titles` | Text | `backend/app/models/series_management.py` | 118 |
| `SeriesReadingOrder` | `contains_spoilers_for` | Text | `backend/app/models/series_management.py` | 123 |
| `SeriesRecommendation` | `first_book_bibframe_work_id` | Integer | `backend/app/models/series_management.py` | 343 |
| `SeriesRecommendation` | `related_books_or_series` | Text | `backend/app/models/series_management.py` | 356 |
| `SeriesWaitlist` | `expected_publication_date` | DateTime | `backend/app/models/series_management.py` | 282 |
| `SeriesWaitlist` | `reminder_frequency` | String | `backend/app/models/series_management.py` | 295 |
| `ServiceContinuityPriority` | `depends_on_services` | JSON | `backend/app/models/emergency_operations.py` | 451 |
| `ServiceContinuityPriority` | `supports_services` | JSON | `backend/app/models/emergency_operations.py` | 452 |
| `ServiceContinuityPriority` | `status_check_frequency_minutes` | Integer | `backend/app/models/emergency_operations.py` | 456 |
| `SettingDefinition` | `min_scope_level` | SQLEnum | `backend/app/models/multi_branch.py` | 1158 |
| `SettingDefinition` | `min_value` | Text | `backend/app/models/multi_branch.py` | 1171 |
| `SettingDefinition` | `max_value` | Text | `backend/app/models/multi_branch.py` | 1172 |
| `SettingDefinition` | `allowed_values` | JSON | `backend/app/models/multi_branch.py` | 1173 |
| `ShareEvent` | `share_url` | String | `backend/app/models/social_sharing.py` | 60 |
| `ShareEvent` | `referrer` | String | `backend/app/models/social_sharing.py` | 61 |
| `SharedEvent` | `lead_organizer_id` | Integer | `backend/app/models/partner_collaboration.py` | 191 |
| `SharedEvent` | `coordinator_ids` | ARRAY | `backend/app/models/partner_collaboration.py` | 192 |
| `SharedEvent` | `follow_up_actions` | JSONB | `backend/app/models/partner_collaboration.py` | 198 |
| `ShiftSignup` | `signed_up_at` | DateTime | `backend/app/models/volunteer.py` | 554 |
| `ShiftSwapAudit` | `action_metadata` | String | `backend/app/models/shift_swap.py` | 445 |
| `SignageAnalytics` | `total_display_time_seconds` | Integer | `backend/app/models/signage.py` | 382 |
| `SignageAnalytics` | `interaction_count` | Integer | `backend/app/models/signage.py` | 383 |
| `SignageBranchContent` | `is_branch_primary` | Boolean | `backend/app/models/signage.py` | 451 |
| `SignageBranchContent` | `visibility_scope` | String | `backend/app/models/signage.py` | 453 |
| `SignageBranchContent` | `operating_hours_start` | String | `backend/app/models/signage.py` | 456 |
| `SignageBranchContent` | `operating_hours_end` | String | `backend/app/models/signage.py` | 457 |
| `SignageBranchContent` | `show_on_weekends` | Boolean | `backend/app/models/signage.py` | 458 |
| `SignageContent` | `template_variables_values` | JSON | `backend/app/models/signage.py` | 238 |
| `SignageContent` | `live_data_refresh_seconds` | Integer | `backend/app/models/signage.py` | 242 |
| `SignageContentOptimization` | `visibility_score` | Float | `backend/app/models/signage_advanced.py` | 210 |
| `SignageContentOptimization` | `interaction_rate` | Float | `backend/app/models/signage_advanced.py` | 211 |
| `SignageContentOptimization` | `recommended_locations` | String | `backend/app/models/signage_advanced.py` | 217 |
| `SignageContentOptimization` | `test_variant_id` | Integer | `backend/app/models/signage_advanced.py` | 220 |
| `SignageContentOptimization` | `test_status` | String | `backend/app/models/signage_advanced.py` | 221 |
| `SignageContentOptimization` | `test_winner` | Boolean | `backend/app/models/signage_advanced.py` | 222 |
| `SignageDisplay` | `location_lat` | Float | `backend/app/models/signage.py` | 133 |
| `SignageDisplay` | `location_lon` | Float | `backend/app/models/signage.py` | 134 |
| `SignageDisplay` | `rotation_degrees` | Integer | `backend/app/models/signage.py` | 140 |
| `SignageDisplay` | `is_emergency_override_active` | Boolean | `backend/app/models/signage.py` | 151 |
| `SignageDisplay` | `emergency_override_priority` | Integer | `backend/app/models/signage.py` | 152 |
| `SignageDisplay` | `default_content_id` | Integer | `backend/app/models/signage.py` | 153 |
| `SignageEmergencyMessage` | `flash_rate_ms` | Integer | `backend/app/models/signage.py` | 348 |
| `SignageEventPromotion` | `auto_create_content` | Boolean | `backend/app/models/signage.py` | 412 |
| `SignageEventPromotion` | `start_showing_hours_before` | Integer | `backend/app/models/signage.py` | 416 |
| `SignageEventPromotion` | `stop_showing_hours_after` | Integer | `backend/app/models/signage.py` | 417 |
| `SignageEventPromotion` | `display_title_format` | String | `backend/app/models/signage.py` | 420 |
| `SignageEventPromotion` | `display_template_id` | Integer | `backend/app/models/signage.py` | 421 |
| `SignageEventPromotion` | `target_display_types` | String | `backend/app/models/signage.py` | 424 |
| `SignageEventPromotion` | `target_branches` | String | `backend/app/models/signage.py` | 425 |
| `SignageOccupancySensor` | `sensor_name` | String | `backend/app/models/signage_advanced.py` | 135 |
| `SignageOccupancySensor` | `sensor_location` | String | `backend/app/models/signage_advanced.py` | 136 |
| `SignageOccupancySensor` | `api_auth_token` | String | `backend/app/models/signage_advanced.py` | 153 |
| `SignageOccupancyTrigger` | `trigger_level` | SQLEnum | `backend/app/models/signage_advanced.py` | 180 |
| `SignageOccupancyTrigger` | `min_display_minutes` | Integer | `backend/app/models/signage_advanced.py` | 185 |
| `SignageSchedule` | `start_time_of_day` | String | `backend/app/models/signage.py` | 300 |
| `SignageSchedule` | `end_time_of_day` | String | `backend/app/models/signage.py` | 301 |
| `SignageSchedule` | `recurrence_days` | String | `backend/app/models/signage.py` | 304 |
| `SignageSchedule` | `show_before_event_hours` | Integer | `backend/app/models/signage.py` | 309 |
| `SignageSchedule` | `show_after_event_hours` | Integer | `backend/app/models/signage.py` | 310 |
| `SignageSchedule` | `is_override` | Boolean | `backend/app/models/signage.py` | 317 |
| `SignageTemplate` | `preview_image_url` | String | `backend/app/models/signage.py` | 197 |
| `SignageWayfinderNode` | `coordinates_x` | Float | `backend/app/models/signage.py` | 484 |
| `SignageWayfinderNode` | `coordinates_y` | Float | `backend/app/models/signage.py` | 485 |
| `SignageWayfinderNode` | `connected_nodes` | String | `backend/app/models/signage.py` | 488 |
| `SignageWayfinderNode` | `directions_text` | Text | `backend/app/models/signage.py` | 489 |
| `SignageWayfinderNode` | `staff_info` | JSON | `backend/app/models/signage.py` | 494 |
| `SignageWeatherData` | `wind_direction` | String | `backend/app/models/signage_advanced.py` | 106 |
| `SignageWeatherData` | `forecast_high` | Float | `backend/app/models/signage_advanced.py` | 111 |
| `SignageWeatherData` | `forecast_low` | Float | `backend/app/models/signage_advanced.py` | 112 |
| `SignageWeatherData` | `forecast_condition` | String | `backend/app/models/signage_advanced.py` | 113 |
| `SignageWeatherTrigger` | `min_display_minutes` | Integer | `backend/app/models/signage_advanced.py` | 81 |
| `SkillMatch` | `missing_skills` | ARRAY | `backend/app/models/volunteer.py` | 652 |
| `SkillMatch` | `interested` | Boolean | `backend/app/models/volunteer.py` | 655 |
| `SkillMatch` | `interested_at` | DateTime | `backend/app/models/volunteer.py` | 656 |
| `SkillOpportunity` | `minimum_proficiency_level` | String | `backend/app/models/volunteer.py` | 622 |
| `SkillOpportunity` | `ideal_commitment_hours` | Integer | `backend/app/models/volunteer.py` | 627 |
| `SocialMediaConfig` | `token_expires_at` | DateTime | `backend/app/models/event_marketing.py` | 286 |
| `StaffCertification` | `issuing_organization` | String | `backend/app/models/compliance_tracking.py` | 610 |
| `StaffCertification` | `renewal_required` | Boolean | `backend/app/models/compliance_tracking.py` | 618 |
| `StaffCertification` | `renewal_in_progress` | Boolean | `backend/app/models/compliance_tracking.py` | 621 |
| `StaffCertification` | `credential_number` | String | `backend/app/models/compliance_tracking.py` | 624 |
| `StaffCertification` | `certificate_file` | String | `backend/app/models/compliance_tracking.py` | 625 |
| `StaffCertification` | `verified_date` | Date | `backend/app/models/compliance_tracking.py` | 631 |
| `StaffIncidentReport` | `good_faith_reason` | String | `backend/app/models/staff_safety.py` | 176 |
| `StaffMedicalTraining` | `aed_training_date` | DateTime | `backend/app/models/emergency_alert.py` | 140 |
| `StaffProtectionMeasure` | `effectiveness_notes` | Text | `backend/app/models/staff_safety.py` | 309 |
| `StaffShift` | `actual_start` | Time | `backend/app/models/staff_schedule_fairness.py` | 104 |
| `StaffShift` | `actual_end` | Time | `backend/app/models/staff_schedule_fairness.py` | 105 |
| `StateComplianceConfig` | `minimum_financial_retention_years` | Integer | `backend/app/models/state_compliance.py` | 98 |
| `StateComplianceConfig` | `additional_accessibility_statute` | String | `backend/app/models/state_compliance.py` | 165 |
| `StateLibraryRequirement` | `annual_report_file` | String | `backend/app/models/compliance_tracking.py` | 404 |
| `StateLibraryRequirement` | `supporting_documents` | JSONB | `backend/app/models/compliance_tracking.py` | 407 |
| `StateLibraryRequirement` | `responsible_person_id` | Integer | `backend/app/models/compliance_tracking.py` | 408 |
| `StateReportTemplate` | `template_description` | Text | `backend/app/models/state_compliance.py` | 224 |
| `StateReportTemplate` | `field_mappings` | JSON | `backend/app/models/state_compliance.py` | 228 |
| `StateReportTemplate` | `calculated_fields` | JSON | `backend/app/models/state_compliance.py` | 235 |
| `StateReportTemplate` | `output_format` | String | `backend/app/models/state_compliance.py` | 239 |
| `StateReportTemplate` | `submission_portal_url` | String | `backend/app/models/state_compliance.py` | 242 |
| `StateReportTemplate` | `submission_instructions` | Text | `backend/app/models/state_compliance.py` | 243 |
| `StrainReviewEditHistory` | `effects_experienced_before` | JSONB | `backend/app/models/cannabis_strain.py` | 897 |
| `StrainReviewEditHistory` | `medical_benefits_before` | JSONB | `backend/app/models/cannabis_strain.py` | 898 |
| `StrainReviewEditHistory` | `pros_before` | JSONB | `backend/app/models/cannabis_strain.py` | 899 |
| `StrainReviewEditHistory` | `cons_before` | JSONB | `backend/app/models/cannabis_strain.py` | 900 |
| `StrainReviewEditHistory` | `effects_experienced_after` | JSONB | `backend/app/models/cannabis_strain.py` | 906 |
| `StrainReviewEditHistory` | `medical_benefits_after` | JSONB | `backend/app/models/cannabis_strain.py` | 907 |
| `StrainReviewEditHistory` | `pros_after` | JSONB | `backend/app/models/cannabis_strain.py` | 908 |
| `StrainReviewEditHistory` | `cons_after` | JSONB | `backend/app/models/cannabis_strain.py` | 909 |
| `StrategicBudget` | `committed_amount` | Numeric | `backend/app/models/strategic.py` | 453 |
| `StrategicBudget` | `budget_owner_id` | Integer | `backend/app/models/strategic.py` | 462 |
| `StrategicGoal` | `parent_goal_id` | Integer | `backend/app/models/strategic.py` | 950 |
| `StrategicInitiative` | `business_case` | Text | `backend/app/models/strategic.py` | 193 |
| `StrategicInitiative` | `team_members` | JSONB | `backend/app/models/strategic.py` | 206 |
| `StrategicInitiative` | `strategic_alignment_score` | Integer | `backend/app/models/strategic.py` | 210 |
| `StrategicKPI` | `threshold_green` | Numeric | `backend/app/models/strategic.py` | 315 |
| `StrategicKPI` | `responsible_person_id` | Integer | `backend/app/models/strategic.py` | 320 |
| `StrategicMetric` | `update_frequency` | String | `backend/app/models/strategic.py` | 1184 |
| `StrategicMetricHistory` | `metric_id` | Integer | `backend/app/models/strategic.py` | 1203 |
| `StrategicRisk` | `indicators` | JSONB | `backend/app/models/strategic.py` | 603 |
| `StrategicRisk` | `identified_date` | DateTime | `backend/app/models/strategic.py` | 607 |
| `StudySession` | `break_count` | Integer | `backend/app/models/learning_platform_enhanced.py` | 317 |
| `SubscriberInterest` | `subscribed_at` | DateTime | `backend/app/models/marketing.py` | 261 |
| `SummerReadingHelperAssignment` | `kickoff_attended` | Boolean | `backend/app/models/teen_volunteer.py` | 794 |
| `SummerReadingHelperAssignment` | `final_event_attended` | Boolean | `backend/app/models/teen_volunteer.py` | 795 |
| `SummerReadingHelperAssignment` | `children_feedback_positive` | Integer | `backend/app/models/teen_volunteer.py` | 804 |
| `SummerReadingHelperAssignment` | `parent_feedback` | Text | `backend/app/models/teen_volunteer.py` | 805 |
| `SwapperReliabilityScore` | `score_calculated_at` | DateTime | `backend/app/models/shift_swap.py` | 297 |
| `SystemStatusLog` | `notified_staff` | Boolean | `backend/app/models/system_status.py` | 104 |
| `SystemStatusLog` | `notified_patrons` | Boolean | `backend/app/models/system_status.py` | 105 |
| `SystemStatusLog` | `staff_notified_at` | DateTime | `backend/app/models/system_status.py` | 106 |
| `SystemStatusLog` | `patrons_notified_at` | DateTime | `backend/app/models/system_status.py` | 107 |
| `TaskBatchSuggestion` | `extra_data` | JSON | `backend/app/models/task_batching.py` | 121 |
| `TechVolunteerTutor` | `assigned_coordinator_id` | Integer | `backend/app/models/tech_booking.py` | 406 |
| `TeenAchievement` | `criteria_met` | Text | `backend/app/models/teen_volunteer.py` | 739 |
| `TeenAchievement` | `earned_by_trigger` | String | `backend/app/models/teen_volunteer.py` | 741 |
| `TeenAchievement` | `promoted_on_social` | Boolean | `backend/app/models/teen_volunteer.py` | 753 |
| `TeenAchievement` | `promoted_date` | DateTime | `backend/app/models/teen_volunteer.py` | 754 |
| `TeenAchievement` | `featured_in_newsletter` | Boolean | `backend/app/models/teen_volunteer.py` | 755 |
| `TeenAdvisoryBoardMember` | `total_meetings_held` | Integer | `backend/app/models/teen_volunteer.py` | 684 |
| `TeenAdvisoryBoardMember` | `projects_led` | ARRAY | `backend/app/models/teen_volunteer.py` | 690 |
| `TeenAdvisoryBoardMember` | `has_voting_rights` | Boolean | `backend/app/models/teen_volunteer.py` | 693 |
| `TeenAdvisoryBoardMember` | `left_date` | DateTime | `backend/app/models/teen_volunteer.py` | 698 |
| `TeenAdvisoryBoardMember` | `left_reason` | Text | `backend/app/models/teen_volunteer.py` | 699 |
| `TeenAdvisoryBoardMember` | `contribution_impact` | Text | `backend/app/models/teen_volunteer.py` | 704 |
| `TeenVolunteer` | `school_phone` | String | `backend/app/models/teen_volunteer.py` | 134 |
| `TeenVolunteer` | `emergency_contact_relationship` | String | `backend/app/models/teen_volunteer.py` | 145 |
| `TeenVolunteer` | `emergency_medical_info` | Text | `backend/app/models/teen_volunteer.py` | 150 |
| `TeenVolunteer` | `insurance_provider` | String | `backend/app/models/teen_volunteer.py` | 151 |
| `TeenVolunteer` | `insurance_policy_number` | String | `backend/app/models/teen_volunteer.py` | 152 |
| `TeenVolunteer` | `background_check_status` | String | `backend/app/models/teen_volunteer.py` | 157 |
| `TeenVolunteer` | `safety_acknowledgment_date` | DateTime | `backend/app/models/teen_volunteer.py` | 161 |
| `TeenVolunteerHourLog` | `supervised_by_id` | Integer | `backend/app/models/teen_volunteer.py` | 364 |
| `TeenVolunteerTask` | `requires_background_check` | Boolean | `backend/app/models/teen_volunteer.py` | 416 |
| `TeenVolunteerTask` | `supervision_level` | String | `backend/app/models/teen_volunteer.py` | 423 |
| `TeenVolunteerTask` | `requires_parental_approval` | Boolean | `backend/app/models/teen_volunteer.py` | 428 |
| `ThreatAlert` | `specific_area` | String | `backend/app/models/threat_response.py` | 67 |
| `ThreatAlert` | `threat_location_address` | String | `backend/app/models/threat_response.py` | 74 |
| `ThreatAlert` | `dispatch_call_id` | String | `backend/app/models/threat_response.py` | 79 |
| `ThreatAlert` | `total_staff_expected` | Integer | `backend/app/models/threat_response.py` | 89 |
| `ThreatAlert` | `staff_unaccounted` | Integer | `backend/app/models/threat_response.py` | 92 |
| `ThreatAlert` | `total_patrons_expected` | Integer | `backend/app/models/threat_response.py` | 95 |
| `ThreatAlert` | `patrons_accounted` | Integer | `backend/app/models/threat_response.py` | 96 |
| `ThreatResponsePlan` | `emergency_contact_email` | String | `backend/app/models/threat_response.py` | 419 |
| `ThreatResponsePlan` | `law_enforcement_liaison_name` | String | `backend/app/models/threat_response.py` | 422 |
| `ThreatResponsePlan` | `law_enforcement_liaison_phone` | String | `backend/app/models/threat_response.py` | 423 |
| `ThreatResponsePlan` | `law_enforcement_dispatch_center` | String | `backend/app/models/threat_response.py` | 424 |
| `ThreatResponsePlan` | `law_enforcement_dispatch_phone` | String | `backend/app/models/threat_response.py` | 425 |
| `ThreatResponsePlan` | `fire_department_contact` | String | `backend/app/models/threat_response.py` | 428 |
| `ThreatResponsePlan` | `fire_department_phone` | String | `backend/app/models/threat_response.py` | 429 |
| `ThreatResponsePlan` | `school_district_contact` | String | `backend/app/models/threat_response.py` | 430 |
| `ThreatResponsePlan` | `school_district_phone` | String | `backend/app/models/threat_response.py` | 431 |
| `ThreatResponsePlan` | `total_occupancy_capacity` | Integer | `backend/app/models/threat_response.py` | 434 |
| `ThreatResponsePlan` | `main_entrance_address` | String | `backend/app/models/threat_response.py` | 435 |
| `ThreatResponsePlan` | `alternative_entrance_address` | String | `backend/app/models/threat_response.py` | 436 |
| `ThreatResponsePlan` | `security_personnel_assigned` | Integer | `backend/app/models/threat_response.py` | 439 |
| `ThreatResponsePlan` | `access_control_enabled` | Boolean | `backend/app/models/threat_response.py` | 440 |
| `ThreatResponsePlan` | `cctv_enabled` | Boolean | `backend/app/models/threat_response.py` | 441 |
| `ThreatResponsePlan` | `last_drill_date` | DateTime | `backend/app/models/threat_response.py` | 444 |
| `ThreatResponsePlan` | `next_scheduled_drill` | DateTime | `backend/app/models/threat_response.py` | 445 |
| `ThreatResponsePlan` | `staff_trained_count` | Integer | `backend/app/models/threat_response.py` | 446 |
| `TimelineEvent` | `end_date_normalized` | Date | `backend/app/models/genealogy_research.py` | 506 |
| `TrackerBook` | `out_of_print_date` | String | `backend/app/models/release_tracker.py` | 128 |
| `TrainingAnnouncement` | `link_url` | String | `backend/app/models/notification.py` | 374 |
| `TrainingAnnouncement` | `link_text` | String | `backend/app/models/notification.py` | 375 |
| `TrainingRecord` | `renewal_required` | Boolean | `backend/app/models/volunteer.py` | 417 |
| `TrainingType` | `required_for_roles` | ARRAY | `backend/app/models/volunteer.py` | 372 |
| `TranslationService` | `custom_metadata` | JSONB | `backend/app/models/immigrant_services.py` | 406 |
| `TutorProfile` | `previous_teaching_experience` | Text | `backend/app/models/literacy_tutor.py` | 97 |
| `TutorProfile` | `learner_age_preference` | String | `backend/app/models/literacy_tutor.py` | 99 |
| `TutorProfile` | `primary_qualification` | SQLEnum | `backend/app/models/literacy_tutor.py` | 102 |
| `TutorProfile` | `certification_expires_at` | DateTime | `backend/app/models/literacy_tutor.py` | 107 |
| `TutorProfile` | `preferred_location` | String | `backend/app/models/literacy_tutor.py` | 110 |
| `TutorProfile` | `learner_success_rate` | Numeric | `backend/app/models/literacy_tutor.py` | 118 |
| `TutorProfile` | `has_completed_mandatory_training` | Boolean | `backend/app/models/literacy_tutor.py` | 121 |
| `TutorProfile` | `confidentiality_agreement_signed` | Boolean | `backend/app/models/literacy_tutor.py` | 124 |
| `TutorProfile` | `confidentiality_agreement_date` | Date | `backend/app/models/literacy_tutor.py` | 125 |
| `UnifiedComplianceRequirement` | `implementation_owner_id` | Integer | `backend/app/models/unified_compliance_audit.py` | 229 |
| `UnifiedComplianceRequirement` | `technical_controls` | JSONB | `backend/app/models/unified_compliance_audit.py` | 232 |
| `UnifiedComplianceRequirement` | `administrative_controls` | JSONB | `backend/app/models/unified_compliance_audit.py` | 233 |
| `UnifiedComplianceRequirement` | `verification_evidence` | JSONB | `backend/app/models/unified_compliance_audit.py` | 246 |
| `User` | `address_returned_mail_count` | Integer | `backend/app/models/user.py` | 136 |
| `User` | `parental_consent_method` | String | `backend/app/models/user.py` | 159 |
| `User` | `parent_guardian_name` | String | `backend/app/models/user.py` | 161 |
| `User` | `onboarding_version` | String | `backend/app/models/user.py` | 201 |
| `User` | `show_tooltips` | Boolean | `backend/app/models/user.py` | 203 |
| `User` | `show_feature_highlights` | Boolean | `backend/app/models/user.py` | 204 |
| `User` | `first_login_at` | DateTime | `backend/app/models/user.py` | 205 |
| `User` | `getting_started_progress` | Text | `backend/app/models/user.py` | 206 |
| `User` | `room_reservation_no_show_count` | Integer | `backend/app/models/user.py` | 234 |
| `UserBadge` | `earned_for` | Text | `backend/app/models/learning_platform_enhanced.py` | 579 |
| `UserBadge` | `showcase_order` | Integer | `backend/app/models/learning_platform_enhanced.py` | 584 |
| `UserCheckpoint` | `attempt_count` | Integer | `backend/app/models/learning_platform_enhanced.py` | 382 |
| `UserInterest` | `related_skills` | JSONB | `backend/app/models/learning_platform_enhanced.py` | 678 |
| `UserInterest` | `related_courses` | JSONB | `backend/app/models/learning_platform_enhanced.py` | 679 |
| `UserInterest` | `engagement_count` | Integer | `backend/app/models/learning_platform_enhanced.py` | 683 |
| `UserLearningReport` | `assessments_taken` | Integer | `backend/app/models/learning_platform_enhanced.py` | 793 |
| `UserLearningReport` | `average_assessment_score` | Float | `backend/app/models/learning_platform_enhanced.py` | 794 |
| `UserLearningReport` | `top_courses` | JSONB | `backend/app/models/learning_platform_enhanced.py` | 797 |
| `UserLearningReport` | `top_skills` | JSONB | `backend/app/models/learning_platform_enhanced.py` | 798 |
| `UserLearningReport` | `goals_completed` | Integer | `backend/app/models/learning_platform_enhanced.py` | 803 |
| `UserLearningReport` | `goals_in_progress` | Integer | `backend/app/models/learning_platform_enhanced.py` | 804 |
| `UserPreferences` | `hide_gamification` | Boolean | `backend/app/models/learning.py` | 264 |
| `VPATCriterion` | `screenshots` | JSON | `backend/app/models/state_compliance.py` | 618 |
| `VPATReport` | `legal_disclaimer` | Text | `backend/app/models/state_compliance.py` | 583 |
| `VisitorManagement` | `quarantine_check_in_on_alert` | Boolean | `backend/app/models/security_integration.py` | 339 |
| `Volunteer` | `secondary_role_categories` | ARRAY | `backend/app/models/volunteer.py` | 177 |
| `Volunteer` | `emergency_contact_relationship` | String | `backend/app/models/volunteer.py` | 183 |
| `Volunteer` | `driving_required` | Boolean | `backend/app/models/volunteer.py` | 197 |
| `Volunteer` | `background_check_required` | Boolean | `backend/app/models/volunteer.py` | 199 |
| `VolunteerApplication` | `why_volunteer` | Text | `backend/app/models/volunteer.py` | 239 |
| `VolunteerApplication` | `previous_volunteer_experience` | Text | `backend/app/models/volunteer.py` | 240 |
| `VolunteerApplication` | `preferred_days` | ARRAY | `backend/app/models/volunteer.py` | 243 |
| `VolunteerApplication` | `availability_hours_per_week` | Integer | `backend/app/models/volunteer.py` | 244 |
| `VolunteerApplication` | `volunteer_start_date` | Date | `backend/app/models/volunteer.py` | 247 |
| `VolunteerApplication` | `expected_duration_months` | Integer | `backend/app/models/volunteer.py` | 248 |
| `VolunteerApplication` | `can_drive` | Boolean | `backend/app/models/volunteer.py` | 251 |
| `VolunteerApplication` | `background_check_consent` | Boolean | `backend/app/models/volunteer.py` | 253 |
| `VolunteerApplication` | `references_provided` | Boolean | `backend/app/models/volunteer.py` | 254 |
| `VolunteerCommunication` | `response_content` | Text | `backend/app/models/volunteer.py` | 828 |
| `VolunteerMilestone` | `staff_recognition` | Text | `backend/app/models/volunteer.py` | 747 |
| `VolunteerMilestone` | `public_recognition` | Boolean | `backend/app/models/volunteer.py` | 748 |
| `VolunteerReference` | `reference_name` | String | `backend/app/models/volunteer.py` | 292 |
| `VolunteerReference` | `reference_relationship` | String | `backend/app/models/volunteer.py` | 293 |
| `VolunteerReference` | `reference_email` | String | `backend/app/models/volunteer.py` | 294 |
| `VolunteerReference` | `reference_phone` | String | `backend/app/models/volunteer.py` | 295 |
| `VolunteerReference` | `invited_at` | DateTime | `backend/app/models/volunteer.py` | 298 |
| `VolunteerReference` | `response_content` | Text | `backend/app/models/volunteer.py` | 300 |
| `VolunteerShift` | `required_training` | ARRAY | `backend/app/models/volunteer.py` | 506 |
| `VolunteerShift` | `recurring_pattern` | String | `backend/app/models/volunteer.py` | 511 |
| `WeedingCandidate` | `duplicate_of_item_id` | Integer | `backend/app/models/weeding.py` | 128 |
| `WeedingCandidate` | `superseded_by_item_id` | Integer | `backend/app/models/weeding.py` | 131 |
| `WelcomePacket` | `custom_metadata` | JSONB | `backend/app/models/immigrant_services.py` | 526 |
| `WelcomePacketAssembly` | `assembly_date` | Date | `backend/app/models/immigrant_services.py` | 543 |
| `WelcomePacketAssembly` | `quantity_assembled` | Integer | `backend/app/models/immigrant_services.py` | 544 |
| `WelcomePacketAssembly` | `assembled_by` | String | `backend/app/models/immigrant_services.py` | 545 |
| `WelcomePacketDistribution` | `distribution_date` | Date | `backend/app/models/immigrant_services.py` | 563 |
| `WelcomePacketDistribution` | `quantity_distributed` | Integer | `backend/app/models/immigrant_services.py` | 564 |
| `WelcomePacketDistribution` | `distribution_method` | String | `backend/app/models/immigrant_services.py` | 565 |
| `WorkshopRegistration` | `checked_in_by_id` | Integer | `backend/app/models/makerspace.py` | 1061 |

---

## 4. Safe-to-Delete List

Items below are **high-confidence** candidates for removal based on static analysis.
They meet multiple criteria: uncalled, not imported, no dynamic references found.

### 4a. Private Functions (Never Called)

92 private functions are safe to remove:

- [ ] `_extract_routes_from_app` in `backend/app/api/v1/admin.py:31`
- [ ] `_verify_admin_access` in `backend/app/api/v1/admin.py:58`
- [ ] `_require_staff_or_admin` in `backend/app/api/v1/interlibrary_loan.py:63`
- [ ] `_court_to_summary` in `backend/app/api/v1/legal/courts.py:97`
- [ ] `_glossary_to_summary` in `backend/app/api/v1/legal/glossary.py:88`
- [ ] `_kyr_to_summary` in `backend/app/api/v1/legal/guides.py:538`
- [ ] `_provider_to_summary` in `backend/app/api/v1/legal/providers.py:118`
- [ ] `_verify_admin_access` in `backend/app/api/v1/monitoring.py:273`
- [ ] `_json_serializer` in `backend/app/core/cache.py:324`
- [ ] `_before_send_sentry` in `backend/app/core/monitoring.py:49`
- [ ] `_before_execute` in `backend/app/core/query_debugger.py:56`
- [ ] `_after_execute` in `backend/app/core/query_debugger.py:89`
- [ ] `_before_cursor_execute` in `backend/app/core/query_profiler.py:70`
- [ ] `_after_cursor_execute` in `backend/app/core/query_profiler.py:91`
- [ ] `_on_connect` in `backend/app/core/query_profiler.py:122`
- [ ] `_on_checkout` in `backend/app/core/query_profiler.py:126`
- [ ] `_on_checkin` in `backend/app/core/query_profiler.py:130`
- [ ] `_record_checkout` in `backend/app/domain/circulation/sagas/loan_lifecycle_saga.py:92`
- [ ] `_cancel_checkout` in `backend/app/domain/circulation/sagas/loan_lifecycle_saga.py:101`
- [ ] `_update_catalog_checked_out` in `backend/app/domain/circulation/sagas/loan_lifecycle_saga.py:106`
- [ ] `_restore_catalog_availability` in `backend/app/domain/circulation/sagas/loan_lifecycle_saga.py:110`
- [ ] `_send_checkout_receipt` in `backend/app/domain/circulation/sagas/loan_lifecycle_saga.py:116`
- [ ] `_handle_overdue_for_finance` in `backend/app/domain/event_wiring.py:117`
- [ ] `_handle_lost_for_finance` in `backend/app/domain/event_wiring.py:126`
- [ ] `_handle_damaged_for_finance` in `backend/app/domain/event_wiring.py:135`
- [ ] `_handle_return_for_finance` in `backend/app/domain/event_wiring.py:143`
- [ ] `_handle_checkout_for_catalog` in `backend/app/domain/event_wiring.py:152`
- [ ] `_handle_return_for_catalog` in `backend/app/domain/event_wiring.py:161`
- [ ] `_handle_hold_expired_for_catalog` in `backend/app/domain/event_wiring.py:170`
- [ ] `_handle_account_blocked` in `backend/app/domain/event_wiring.py:179`
- [ ] `_handle_account_unblocked` in `backend/app/domain/event_wiring.py:188`
- [ ] `_handle_ebook_published_for_catalog` in `backend/app/domain/event_wiring.py:197`
- [ ] `_translate_transfer_created` in `backend/app/infrastructure/anti_corruption/stripe/stripe_acl.py:189`
- [ ] `_translate_transfer_failed` in `backend/app/infrastructure/anti_corruption/stripe/stripe_acl.py:197`
- [ ] `_translate_account_updated` in `backend/app/infrastructure/anti_corruption/stripe/stripe_acl.py:205`
- [ ] `_forward_to_websocket` in `backend/app/infrastructure/event_store/notification_subscriber.py:22`
- [ ] `_on_execute` in `backend/app/middleware/query_counter.py:61`
- [ ] `_touch_updated_at` in `backend/app/models/mixins.py:29`
- [ ] `_execute_report_generation` in `backend/app/services/board_report_scheduler.py:130`
- [ ] `_compute` in `backend/app/services/dashboard_service.py:59`
- [ ] `_compute` in `backend/app/services/dashboard_service.py:84`
- [ ] `_compute` in `backend/app/services/dashboard_service.py:143`
- [ ] `_compute` in `backend/app/services/dashboard_service.py:220`
- [ ] `_compute` in `backend/app/services/dashboard_service.py:276`
- [ ] `_compute` in `backend/app/services/dashboard_service.py:334`
- [ ] `_compute` in `backend/app/services/dashboard_service.py:399`
- [ ] `_compute` in `backend/app/services/dashboard_service.py:490`
- [ ] `_format_date` in `backend/app/services/edi/edi_generator.py:98`
- [ ] `_connect` in `backend/app/services/edi/edi_transport.py:113`
- [ ] `_connect` in `backend/app/services/edi/edi_transport.py:169`
- [ ] `_upload` in `backend/app/services/edi/edi_transport.py:259`
- [ ] `_upload` in `backend/app/services/edi/edi_transport.py:322`
- [ ] `_download` in `backend/app/services/edi/edi_transport.py:413`
- [ ] `_download` in `backend/app/services/edi/edi_transport.py:458`
- [ ] `_list` in `backend/app/services/edi/edi_transport.py:534`
- [ ] `_list` in `backend/app/services/edi/edi_transport.py:588`
- [ ] `_delete` in `backend/app/services/edi/edi_transport.py:682`
- [ ] `_delete` in `backend/app/services/edi/edi_transport.py:718`
- [ ] `_move` in `backend/app/services/edi/edi_transport.py:788`
- [ ] `_move` in `backend/app/services/edi/edi_transport.py:834`
- [ ] `_execute_request` in `backend/app/services/federated_search/base_client.py:257`
- [ ] `_execute_search` in `backend/app/services/federated_search/sru_client.py:279`
- [ ] `_execute_request` in `backend/app/services/federated_search/sru_client.py:435`
- [ ] `_sync_extract` in `backend/app/services/indie_audiobook_service.py:221`
- [ ] `_sync_ffprobe` in `backend/app/services/indie_audiobook_service.py:275`
- [ ] `_sync_extract_pdf` in `backend/app/services/indie_ebook_service.py:642`
- [ ] `_sync_extract_epub` in `backend/app/services/indie_ebook_service.py:677`
- [ ] `_sync_estimate_pdf` in `backend/app/services/indie_ebook_service.py:720`
- [ ] `_new_correlation_id` in `backend/app/services/operations_audit_service.py:68`
- [ ] `_register` in `backend/app/services/regret_recovery_service.py:94`
- [ ] `_build_message` in `backend/app/services/rfid_service.py:108`
- [ ] `_parse_login_request` in `backend/app/services/sip2/messages.py:331`
- [ ] `_parse_sc_status_request` in `backend/app/services/sip2/messages.py:352`
- [ ] `_parse_patron_status_request` in `backend/app/services/sip2/messages.py:371`
- [ ] `_parse_patron_info_request` in `backend/app/services/sip2/messages.py:392`
- [ ] `_parse_checkout_request` in `backend/app/services/sip2/messages.py:414`
- [ ] `_parse_checkin_request` in `backend/app/services/sip2/messages.py:437`
- [ ] `_parse_item_info_request` in `backend/app/services/sip2/messages.py:459`
- [ ] `_parse_renew_request` in `backend/app/services/sip2/messages.py:479`
- [ ] `_handle_client` in `backend/app/services/sip2/server.py:170`
- [ ] `_handle_login` in `backend/app/services/sip2/service.py:320`
- [ ] `_handle_sc_status` in `backend/app/services/sip2/service.py:371`
- [ ] `_handle_patron_info` in `backend/app/services/sip2/service.py:478`
- [ ] `_handle_checkout` in `backend/app/services/sip2/service.py:495`
- [ ] `_handle_checkin` in `backend/app/services/sip2/service.py:601`
- [ ] `_handle_item_info` in `backend/app/services/sip2/service.py:721`
- [ ] `_handle_renew` in `backend/app/services/sip2/service.py:808`
- [ ] `_get_user` in `backend/app/services/unified_reversal_service.py:86`
- [ ] `_is_clamd_available` in `backend/app/services/virus_scanner.py:178`
- [ ] `_send_text_notification` in `backend/app/services/walk_in_service.py:542`
- [ ] `_handler` in `backend/app/services/workflow_event_integration.py:131`
- [ ] `_load_z3950_sources` in `backend/app/services/z3950_service.py:39`

### 4b. Standalone Scripts (Orphan Modules)

2 standalone scripts can be moved to `scripts/` or deleted:

- [ ] `backend/app/tests/conftest_405.py`
- [ ] `backend/app/core/urls_config.py`

### 4c. Unused Type Exports (Frontend)

771 type-only exports are never imported:

- [ ] `AIConfigUpdate` in `frontend/src/api/ai-settings-api.ts:21`
- [ ] `OllamaModelInfo` in `frontend/src/api/ai-settings-api.ts:25`
- [ ] `TestGenerationRequest` in `frontend/src/api/ai-settings-api.ts:39`
- [ ] `ChatRequest` in `frontend/src/api/ai-tools-api.ts:10`
- [ ] `DormancyBreakdown` in `frontend/src/api/analytics-api.ts:34`
- [ ] `DriftingItem` in `frontend/src/api/analytics-api.ts:55`
- [ ] `TopReader` in `frontend/src/api/analytics-api.ts:76`
- [ ] `CirculationTrend` in `frontend/src/api/analytics-api.ts:115`
- [ ] `DriftingItemEnhanced` in `frontend/src/api/analytics-api.ts:326`
- [ ] `CirculationTrendPoint` in `frontend/src/api/analytics-api.ts:478`
- [ ] `DayOfWeekData` in `frontend/src/api/analytics-api.ts:484`
- [ ] `PopularItemEntry` in `frontend/src/api/analytics-api.ts:502`
- [ ] `CategoryCount` in `frontend/src/api/analytics-api.ts:514`
- [ ] `FineTrendPoint` in `frontend/src/api/analytics-api.ts:526`
- [ ] `FineAgingBracket` in `frontend/src/api/analytics-api.ts:541`
- [ ] `PaymentMethodEntry` in `frontend/src/api/analytics-api.ts:552`
- [ ] `WaiverReason` in `frontend/src/api/analytics-api.ts:564`
- [ ] `RegistrationTrendPoint` in `frontend/src/api/analytics-api.ts:577`
- [ ] `ActivityDistribution` in `frontend/src/api/analytics-api.ts:582`
- [ ] `TopActivePatron` in `frontend/src/api/analytics-api.ts:587`
- [ ] `CategoryUsage` in `frontend/src/api/analytics-api.ts:604`
- [ ] `AnnouncementUpdateData` in `frontend/src/api/announcements-api.ts:33`
- [ ] `ApiEndpointStatus` in `frontend/src/api/api-status-api.ts:12`
- [ ] `ApiStatusSummary` in `frontend/src/api/api-status-api.ts:22`
- [ ] `ChallengeListParams` in `frontend/src/api/book-challenges-api.ts:271`
- [ ] `BranchStatus` in `frontend/src/api/branch-api.ts:6`
- [ ] `LibrarySystemCreate` in `frontend/src/api/branch-api.ts:243`
- [ ] `LibrarySystemUpdate` in `frontend/src/api/branch-api.ts:264`
- [ ] `SystemSettingsUpdate` in `frontend/src/api/branch-api.ts:317`
- [ ] `RegionCreate` in `frontend/src/api/branch-api.ts:360`
- [ ] `RegionUpdate` in `frontend/src/api/branch-api.ts:368`
- [ ] `BranchUpdate` in `frontend/src/api/branch-api.ts:377`
- [ ] `DayOfWeek` in `frontend/src/api/branch-api.ts:413`
- [ ] `BranchHoursUpdate` in `frontend/src/api/branch-api.ts:415`
- [ ] `FloatingCollectionType` in `frontend/src/api/branch-api.ts:473`
- [ ] `BranchSettingsUpdate` in `frontend/src/api/branch-api.ts:497`
- [ ] `TransitStatus` in `frontend/src/api/branch-api.ts:518`
- [ ] `TransitPriority` in `frontend/src/api/branch-api.ts:519`
- [ ] `TransitReason` in `frontend/src/api/branch-api.ts:520`
- [ ] `TransitRequestCreate` in `frontend/src/api/branch-api.ts:547`
- [ ] `TransitShipmentCreate` in `frontend/src/api/branch-api.ts:575`
- [ ] `BranchItemCopyCreate` in `frontend/src/api/branch-api.ts:611`
- [ ] `PolicyAcceptanceRequest` in `frontend/src/api/cipa-compliance-api.ts:8`
- [ ] `FilterBypassRequest` in `frontend/src/api/cipa-compliance-api.ts:56`
- [ ] `FilterBypassRevoke` in `frontend/src/api/cipa-compliance-api.ts:87`
- [ ] `ComputerSessionStatus` in `frontend/src/api/cipa-compliance-api.ts:92`
- [ ] `ComputerSessionStart` in `frontend/src/api/cipa-compliance-api.ts:94`
- [ ] `ComputerSessionEnd` in `frontend/src/api/cipa-compliance-api.ts:100`
- [ ] `ComputerSessionExtend` in `frontend/src/api/cipa-compliance-api.ts:124`
- [ ] `CIPAReportRequest` in `frontend/src/api/cipa-compliance-api.ts:153`
- [ ] `CIPAReportSummary` in `frontend/src/api/cipa-compliance-api.ts:159`
- [ ] `WorkstationStatus` in `frontend/src/api/cipa-compliance-api.ts:187`
- [ ] `WorkstationStatusList` in `frontend/src/api/cipa-compliance-api.ts:199`
- [ ] `ComicSeriesUpdate` in `frontend/src/api/comic-cataloging-api.ts:54`
- [ ] `QuickAddComicIssueRequest` in `frontend/src/api/comic-cataloging-api.ts:149`
- [ ] `StaffBioCreate` in `frontend/src/api/community-api.ts:17`
- [ ] `StaffBioUpdate` in `frontend/src/api/community-api.ts:29`
- [ ] `ErnieSightingCreate` in `frontend/src/api/community-api.ts:51`
- [ ] `CookieOfTheWeekCreate` in `frontend/src/api/community-api.ts:69`
- [ ] `CommunityResourceCreate` in `frontend/src/api/community-api.ts:92`
- [ ] `CommunityPartnerCreate` in `frontend/src/api/community-api.ts:124`
- [ ] `CommunityEventCreate` in `frontend/src/api/community-api.ts:168`
- [ ] `ConsortiumMemberType` in `frontend/src/api/consortium-api.ts:5`
- [ ] `BillingCycleType` in `frontend/src/api/consortium-api.ts:9`
- [ ] `ConsortiumUpdate` in `frontend/src/api/consortium-api.ts:51`
- [ ] `ConsortiumMemberUpdate` in `frontend/src/api/consortium-api.ts:146`
- [ ] `ReciprocalBorrowingSettingsUpdate` in `frontend/src/api/consortium-api.ts:173`
- [ ] `ConsortiumPatronLinkCreate` in `frontend/src/api/consortium-api.ts:212`
- [ ] `ConsortiumWhiteLabelUpdate` in `frontend/src/api/consortium-api.ts:293`
- [ ] `ContentFlagReviewContent` in `frontend/src/api/contentFlagService.ts:21`
- [ ] `CourseCreateData` in `frontend/src/api/courses-api.ts:76`
- [ ] `CourseUpdateData` in `frontend/src/api/courses-api.ts:87`
- [ ] `ModuleCreateData` in `frontend/src/api/courses-api.ts:99`
- [ ] `ModuleUpdateData` in `frontend/src/api/courses-api.ts:106`
- [ ] `LessonCreateData` in `frontend/src/api/courses-api.ts:112`
- [ ] `LessonUpdateData` in `frontend/src/api/courses-api.ts:126`
- [ ] `QuizQuestionCreateData` in `frontend/src/api/courses-api.ts:139`
- [ ] `QuizQuestionUpdateData` in `frontend/src/api/courses-api.ts:148`
- [ ] `LessonResourceCreateData` in `frontend/src/api/courses-api.ts:156`
- [ ] `QuizQuestionFeedback` in `frontend/src/api/courses-api.ts:212`
- [ ] `CourseImportData` in `frontend/src/api/courses-api.ts:432`
- [ ] `SubscriptionExpirationAlert` in `frontend/src/api/database-subscriptions-api.ts:216`
- [ ] `DatabaseAccessLog` in `frontend/src/api/database-subscriptions-api.ts:266`
- [ ] `ProxyConfigurationCreate` in `frontend/src/api/database-subscriptions-api.ts:284`
- [ ] `ProxyConfigurationUpdate` in `frontend/src/api/database-subscriptions-api.ts:304`
- [ ] `DatabaseVendorCreate` in `frontend/src/api/database-subscriptions-api.ts:324`
- [ ] `DatabaseVendorUpdate` in `frontend/src/api/database-subscriptions-api.ts:340`
- [ ] `DatabaseSubscriptionCreate` in `frontend/src/api/database-subscriptions-api.ts:356`
- [ ] `DatabaseSubscriptionUpdate` in `frontend/src/api/database-subscriptions-api.ts:400`
- [ ] `DatabaseUsageStatsCreate` in `frontend/src/api/database-subscriptions-api.ts:444`
- [ ] `ProxyUrlRequest` in `frontend/src/api/database-subscriptions-api.ts:463`
- [ ] `SubscriptionListParams` in `frontend/src/api/database-subscriptions-api.ts:468`
- [ ] `PublicDatabaseListParams` in `frontend/src/api/database-subscriptions-api.ts:476`
- [ ] `ExpirationAlert` in `frontend/src/api/databases-api.ts:202`
- [ ] `CreateUsageStatsRequest` in `frontend/src/api/databases-api.ts:301`
- [ ] `DeliveryRequestCreateRequest` in `frontend/src/api/delivery-request-api.ts:50`
- [ ] `DeliveryRequestApproveRequest` in `frontend/src/api/delivery-request-api.ts:59`
- [ ] `DeliveryRequestDeclineRequest` in `frontend/src/api/delivery-request-api.ts:63`
- [ ] `FundUpdateData` in `frontend/src/api/domains/admin/acquisition-api.ts:76`
- [ ] `VendorUpdateData` in `frontend/src/api/domains/admin/acquisition-api.ts:94`
- [ ] `PurchaseOrderCreateData` in `frontend/src/api/domains/admin/acquisition-api.ts:153`
- [ ] `POItemCreateData` in `frontend/src/api/domains/admin/acquisition-api.ts:160`
- [ ] `EmailVendorData` in `frontend/src/api/domains/admin/acquisition-api.ts:171`
- [ ] `BulkISBNResult` in `frontend/src/api/domains/admin/acquisition-api.ts:584`
- [ ] `PurchaseOrderStatus` in `frontend/src/api/domains/admin/acquisition-po-api.ts:6`
- [ ] `POItemCreate` in `frontend/src/api/domains/admin/acquisition-po-api.ts:18`
- [ ] `POItemUpdate` in `frontend/src/api/domains/admin/acquisition-po-api.ts:27`
- [ ] `PurchaseOrderCreate` in `frontend/src/api/domains/admin/acquisition-po-api.ts:54`
- [ ] `PurchaseOrderUpdate` in `frontend/src/api/domains/admin/acquisition-po-api.ts:63`
- [ ] `RejectionRequest` in `frontend/src/api/domains/admin/acquisition-po-api.ts:105`
- [ ] `ReceiveItemRequest` in `frontend/src/api/domains/admin/acquisition-po-api.ts:109`
- [ ] `ReceiveItemsRequest` in `frontend/src/api/domains/admin/acquisition-po-api.ts:114`
- [ ] `FundSuggestion` in `frontend/src/api/domains/admin/acquisition-po-api.ts:120`
- [ ] `TrendDirection` in `frontend/src/api/domains/admin/admin-analytics-api.ts:15`
- [ ] `GetSharingDashboardParams` in `frontend/src/api/domains/admin/admin-analytics-api.ts:73`
- [ ] `AnnualReportMetrics` in `frontend/src/api/domains/admin/annual-reports-api.ts:12`
- [ ] `AnnualReportValidationError` in `frontend/src/api/domains/admin/annual-reports-api.ts:28`
- [ ] `GenerateReportRequest` in `frontend/src/api/domains/admin/annual-reports-api.ts:51`
- [ ] `PrivacyAuditLog` in `frontend/src/api/domains/admin/audit-log-api.ts:12`
- [ ] `AuditLogFilters` in `frontend/src/api/domains/admin/audit-log-api.ts:64`
- [ ] `StaffAuditLogFilters` in `frontend/src/api/domains/admin/audit-log-api.ts:74`
- [ ] `CommitteeMemberUpdate` in `frontend/src/api/domains/admin/board-committees-api.ts:75`
- [ ] `CommitteeMemberRemove` in `frontend/src/api/domains/admin/board-committees-api.ts:81`
- [ ] `MotionStatus` in `frontend/src/api/domains/admin/board-motions-api.ts:6`
- [ ] `MotionType` in `frontend/src/api/domains/admin/board-motions-api.ts:18`
- [ ] `MotionCreateData` in `frontend/src/api/domains/admin/board-motions-api.ts:63`
- [ ] `MotionUpdateData` in `frontend/src/api/domains/admin/board-motions-api.ts:74`
- [ ] `MotionSecondData` in `frontend/src/api/domains/admin/board-motions-api.ts:81`
- [ ] `MotionTableData` in `frontend/src/api/domains/admin/board-motions-api.ts:85`
- [ ] `MotionReferData` in `frontend/src/api/domains/admin/board-motions-api.ts:90`
- [ ] `MotionWithdrawData` in `frontend/src/api/domains/admin/board-motions-api.ts:95`
- [ ] `ResolutionStatus` in `frontend/src/api/domains/admin/board-motions-api.ts:99`
- [ ] `ResolutionCreateData` in `frontend/src/api/domains/admin/board-motions-api.ts:135`
- [ ] `ResolutionUpdateData` in `frontend/src/api/domains/admin/board-motions-api.ts:144`
- [ ] `ResolutionAdoptData` in `frontend/src/api/domains/admin/board-motions-api.ts:152`
- [ ] `ResolutionSupersedeData` in `frontend/src/api/domains/admin/board-motions-api.ts:157`
- [ ] `ResolutionRescindData` in `frontend/src/api/domains/admin/board-motions-api.ts:161`
- [ ] `PublicCommentModerate` in `frontend/src/api/domains/admin/board-public-comments-api.ts:70`
- [ ] `PublicCommentReadIntoRecord` in `frontend/src/api/domains/admin/board-public-comments-api.ts:76`
- [ ] `PublicCommentStaffResponse` in `frontend/src/api/domains/admin/board-public-comments-api.ts:81`
- [ ] `PublicCommentUpdate` in `frontend/src/api/domains/admin/board-public-comments-api.ts:85`
- [ ] `CommentPeriodUpdate` in `frontend/src/api/domains/admin/board-public-comments-api.ts:105`
- [ ] `GrowDifficulty` in `frontend/src/api/domains/admin/cannabis-api.ts:7`
- [ ] `StrainEffect` in `frontend/src/api/domains/admin/cannabis-api.ts:9`
- [ ] `MedicalUse` in `frontend/src/api/domains/admin/cannabis-api.ts:24`
- [ ] `FlavorProfile` in `frontend/src/api/domains/admin/cannabis-api.ts:42`
- [ ] `ReviewStatus` in `frontend/src/api/domains/admin/cannabis-api.ts:69`
- [ ] `DiscussionCategory` in `frontend/src/api/domains/admin/cannabis-api.ts:71`
- [ ] `EducationTopic` in `frontend/src/api/domains/admin/cannabis-api.ts:82`
- [ ] `EducationResourceType` in `frontend/src/api/domains/admin/cannabis-api.ts:94`
- [ ] `ConsumptionMethod` in `frontend/src/api/domains/admin/cannabis-api.ts:96`
- [ ] `StrainReviewUpdate` in `frontend/src/api/domains/admin/cannabis-api.ts:232`
- [ ] `JournalEntryCreate` in `frontend/src/api/domains/admin/cannabis-api.ts:250`
- [ ] `JournalEntryUpdate` in `frontend/src/api/domains/admin/cannabis-api.ts:266`
- [ ] `ConsumptionLogCreate` in `frontend/src/api/domains/admin/cannabis-api.ts:311`
- [ ] `StaffQAQuestionCreate` in `frontend/src/api/domains/admin/cannabis-api.ts:332`
- [ ] `AgeVerificationRequest` in `frontend/src/api/domains/admin/cannabis-api.ts:350`
- [ ] `TerpeneProfileCreate` in `frontend/src/api/domains/admin/cannabis-api.ts:831`
- [ ] `EducationResourceCreate` in `frontend/src/api/domains/admin/cannabis-api.ts:841`
- [ ] `CannabisEventCreate` in `frontend/src/api/domains/admin/cannabis-api.ts:859`
- [ ] `EDIStandard` in `frontend/src/api/domains/admin/edi-api.ts:11`
- [ ] `EDIMessageType` in `frontend/src/api/domains/admin/edi-api.ts:13`
- [ ] `EDITransactionStatus` in `frontend/src/api/domains/admin/edi-api.ts:14`
- [ ] `EDIInvoiceStatus` in `frontend/src/api/domains/admin/edi-api.ts:15`
- [ ] `VendorEDIProfileUpdate` in `frontend/src/api/domains/admin/edi-api.ts:83`
- [ ] `EDIInvoiceLineItem` in `frontend/src/api/domains/admin/edi-api.ts:111`
- [ ] `OutstandingBalance` in `frontend/src/api/domains/admin/financial-reports-api.ts:46`
- [ ] `MonthlyReport` in `frontend/src/api/domains/admin/financial-reports-api.ts:487`
- [ ] `MaterialCostEntryUpdate` in `frontend/src/api/domains/admin/material-cost-admin-api.ts:78`
- [ ] `DisclosureValidationRequest` in `frontend/src/api/domains/admin/state-compliance-api.ts:44`
- [ ] `RegistrationValidationRequest` in `frontend/src/api/domains/admin/state-compliance-api.ts:140`
- [ ] `RegulationStatus` in `frontend/src/api/domains/admin/state-compliance-api.ts:196`
- [ ] `DashboardConfig` in `frontend/src/api/domains/admin/state-compliance-api.ts:269`
- [ ] `DashboardConfigUpdateRequest` in `frontend/src/api/domains/admin/state-compliance-api.ts:277`
- [ ] `VPATConformanceLevel` in `frontend/src/api/domains/admin/state-compliance-api.ts:294`
- [ ] `CreateVPATRequest` in `frontend/src/api/domains/admin/state-compliance-api.ts:330`
- [ ] `UpdateVPATCriterionRequest` in `frontend/src/api/domains/admin/state-compliance-api.ts:360`
- [ ] `GoalStatus` in `frontend/src/api/domains/admin/strategic-api.ts:6`
- [ ] `PlanStatus` in `frontend/src/api/domains/admin/strategic-api.ts:7`
- [ ] `MilestoneType` in `frontend/src/api/domains/admin/strategic-api.ts:8`
- [ ] `TemplateMetric` in `frontend/src/api/domains/admin/strategic-api.ts:12`
- [ ] `TemplateCreateData` in `frontend/src/api/domains/admin/strategic-api.ts:28`
- [ ] `TemplateUpdateData` in `frontend/src/api/domains/admin/strategic-api.ts:37`
- [ ] `StrategicPlanGoalRef` in `frontend/src/api/domains/admin/strategic-api.ts:55`
- [ ] `PlanSummary` in `frontend/src/api/domains/admin/strategic-api.ts:76`
- [ ] `PlanCreateData` in `frontend/src/api/domains/admin/strategic-api.ts:94`
- [ ] `PlanUpdateData` in `frontend/src/api/domains/admin/strategic-api.ts:105`
- [ ] `GoalMetric` in `frontend/src/api/domains/admin/strategic-api.ts:119`
- [ ] `GoalUpdate` in `frontend/src/api/domains/admin/strategic-api.ts:126`
- [ ] `GoalCreateData` in `frontend/src/api/domains/admin/strategic-api.ts:162`
- [ ] `GoalUpdateData` in `frontend/src/api/domains/admin/strategic-api.ts:178`
- [ ] `ProgressUpdateData` in `frontend/src/api/domains/admin/strategic-api.ts:194`
- [ ] `ReorderGoalsData` in `frontend/src/api/domains/admin/strategic-api.ts:200`
- [ ] `MilestoneCreateData` in `frontend/src/api/domains/admin/strategic-api.ts:231`
- [ ] `MilestoneUpdateData` in `frontend/src/api/domains/admin/strategic-api.ts:245`
- [ ] `GoalStatusBreakdown` in `frontend/src/api/domains/admin/strategic-api.ts:261`
- [ ] `DepartmentBreakdown` in `frontend/src/api/domains/admin/strategic-api.ts:269`
- [ ] `CategoryBreakdown` in `frontend/src/api/domains/admin/strategic-api.ts:275`
- [ ] `RecentProgressUpdate` in `frontend/src/api/domains/admin/strategic-api.ts:281`
- [ ] `AtRiskGoal` in `frontend/src/api/domains/admin/strategic-api.ts:299`
- [ ] `BoardReportGoal` in `frontend/src/api/domains/admin/strategic-api.ts:345`
- [ ] `BoardReportMilestone` in `frontend/src/api/domains/admin/strategic-api.ts:358`
- [ ] `PublicGoalProgress` in `frontend/src/api/domains/admin/strategic-api.ts:392`
- [ ] `ImportPlanData` in `frontend/src/api/domains/admin/strategic-api.ts:427`
- [ ] `StaffGoalView` in `frontend/src/api/domains/admin/strategic-api.ts:466`
- [ ] `CommentUserInfo` in `frontend/src/api/domains/admin/strategic-api.ts:488`
- [ ] `CommentCreateData` in `frontend/src/api/domains/admin/strategic-api.ts:506`
- [ ] `CommentUpdateData` in `frontend/src/api/domains/admin/strategic-api.ts:511`
- [ ] `VolunteerProfileUpdate` in `frontend/src/api/domains/admin/volunteer-api.ts:15`
- [ ] `VolunteerApplication` in `frontend/src/api/domains/admin/volunteer-api.ts:25`
- [ ] `ApplicationApprovalData` in `frontend/src/api/domains/admin/volunteer-api.ts:38`
- [ ] `VolunteerAvailability` in `frontend/src/api/domains/admin/volunteer-api.ts:45`
- [ ] `VolunteerShift` in `frontend/src/api/domains/admin/volunteer-api.ts:53`
- [ ] `VolunteerSkill` in `frontend/src/api/domains/admin/volunteer-api.ts:72`
- [ ] `VolunteerRecognition` in `frontend/src/api/domains/admin/volunteer-api.ts:79`
- [ ] `ItemType` in `frontend/src/api/domains/catalog/catalog-api.ts:8`
- [ ] `MediaFormat` in `frontend/src/api/domains/catalog/catalog-api.ts:23`
- [ ] `SuggestionItem` in `frontend/src/api/domains/catalog/catalog-api.ts:98`
- [ ] `CatalogSearchParams` in `frontend/src/api/domains/catalog/catalog-api.ts:136`
- [ ] `CoverPopulateResult` in `frontend/src/api/domains/catalog/catalog-api.ts:219`
- [ ] `DuplicateCheckRequest` in `frontend/src/api/domains/catalog/catalog-api.ts:298`
- [ ] `BulkUpdateRequest` in `frontend/src/api/domains/catalog/catalog-api.ts:313`
- [ ] `CatalogItemCreateRequest` in `frontend/src/api/domains/catalog/catalog-api.ts:375`
- [ ] `AdvancedSearchQuery` in `frontend/src/api/domains/catalog/catalog-api.ts:436`
- [ ] `AdvancedSearchFilters` in `frontend/src/api/domains/catalog/catalog-api.ts:442`
- [ ] `AdvancedSearchRequest` in `frontend/src/api/domains/catalog/catalog-api.ts:450`
- [ ] `SimpleAdvancedSearchRequest` in `frontend/src/api/domains/catalog/catalog-api.ts:464`
- [ ] `GutenbergFormat` in `frontend/src/api/domains/catalog/gutenberg-api.ts:5`
- [ ] `GutenbergAuthor` in `frontend/src/api/domains/catalog/gutenberg-api.ts:7`
- [ ] `LcshSuggestion` in `frontend/src/api/domains/catalog/lcsh-api.ts:13`
- [ ] `LcshBrowseParams` in `frontend/src/api/domains/catalog/lcsh-api.ts:48`
- [ ] `MediaType` in `frontend/src/api/domains/catalog/linked-data-api.ts:44`
- [ ] `ContributorBrief` in `frontend/src/api/domains/catalog/linked-data-api.ts:226`
- [ ] `SubjectBrief` in `frontend/src/api/domains/catalog/linked-data-api.ts:233`
- [ ] `WorkBrief` in `frontend/src/api/domains/catalog/linked-data-api.ts:240`
- [ ] `InstanceBrief` in `frontend/src/api/domains/catalog/linked-data-api.ts:247`
- [ ] `WorkSearchParams` in `frontend/src/api/domains/catalog/linked-data-api.ts:265`
- [ ] `InstanceSearchParams` in `frontend/src/api/domains/catalog/linked-data-api.ts:276`
- [ ] `ItemSearchParams` in `frontend/src/api/domains/catalog/linked-data-api.ts:287`
- [ ] `InstanceCreate` in `frontend/src/api/domains/catalog/linked-data-api.ts:312`
- [ ] `ItemCreate` in `frontend/src/api/domains/catalog/linked-data-api.ts:328`
- [ ] `RecommendationSource` in `frontend/src/api/domains/catalog/recommendations-api.ts:15`
- [ ] `RecommendedItem` in `frontend/src/api/domains/catalog/recommendations-api.ts:58`
- [ ] `AlgorithmPerformance` in `frontend/src/api/domains/catalog/recommendations-api.ts:66`
- [ ] `DailyStat` in `frontend/src/api/domains/catalog/recommendations-api.ts:73`
- [ ] `SemanticSearchParams` in `frontend/src/api/domains/catalog/semantic-search-api.ts:143`
- [ ] `HybridSearchParams` in `frontend/src/api/domains/catalog/semantic-search-api.ts:152`
- [ ] `HiddenGemsParams` in `frontend/src/api/domains/catalog/semantic-search-api.ts:168`
- [ ] `ContentSource` in `frontend/src/api/domains/catalog/unified-search-api.ts:8`
- [ ] `RelatedSourceInfo` in `frontend/src/api/domains/catalog/unified-search-api.ts:27`
- [ ] `UnifiedSearchResult` in `frontend/src/api/domains/catalog/unified-search-api.ts:38`
- [ ] `QuickSearchSuggestion` in `frontend/src/api/domains/catalog/unified-search-api.ts:80`
- [ ] `SearchSourceInfo` in `frontend/src/api/domains/catalog/unified-search-api.ts:101`
- [ ] `SearchFormatInfo` in `frontend/src/api/domains/catalog/unified-search-api.ts:111`
- [ ] `UnifiedSearchParams` in `frontend/src/api/domains/catalog/unified-search-api.ts:138`
- [ ] `QuickSearchParams` in `frontend/src/api/domains/catalog/unified-search-api.ts:151`
- [ ] `CheckInSessionStatus` in `frontend/src/api/domains/circulation/book-drop-api.ts:19`
- [ ] `SIP2DeviceCreate` in `frontend/src/api/domains/circulation/book-drop-api.ts:101`
- [ ] `SIP2DeviceUpdate` in `frontend/src/api/domains/circulation/book-drop-api.ts:109`
- [ ] `CheckInSessionCreate` in `frontend/src/api/domains/circulation/book-drop-api.ts:136`
- [ ] `BatchCheckInItem` in `frontend/src/api/domains/circulation/book-drop-api.ts:179`
- [ ] `BatchCheckInRequest` in `frontend/src/api/domains/circulation/book-drop-api.ts:185`
- [ ] `SingleCheckInRequest` in `frontend/src/api/domains/circulation/book-drop-api.ts:191`
- [ ] `BookDropCheckInRequest` in `frontend/src/api/domains/circulation/book-drop-api.ts:211`
- [ ] `ResolveExceptionRequest` in `frontend/src/api/domains/circulation/book-drop-api.ts:248`
- [ ] `CheckinRequest` in `frontend/src/api/domains/circulation/circulation-api.ts:214`
- [ ] `OverDriveCheckoutStatus` in `frontend/src/api/domains/circulation/overdrive-api.ts:16`
- [ ] `OverDriveHoldStatus` in `frontend/src/api/domains/circulation/overdrive-api.ts:18`
- [ ] `PatronAuthRequest` in `frontend/src/api/domains/circulation/overdrive-api.ts:36`
- [ ] `OverDriveFormat` in `frontend/src/api/domains/circulation/overdrive-api.ts:47`
- [ ] `OverDriveSearchResult` in `frontend/src/api/domains/circulation/overdrive-api.ts:53`
- [ ] `TerminalCreate` in `frontend/src/api/domains/circulation/sip2-api.ts:38`
- [ ] `TerminalUpdate` in `frontend/src/api/domains/circulation/sip2-api.ts:53`
- [ ] `AuthorVerificationStatus` in `frontend/src/api/domains/content/indie-api.ts:11`
- [ ] `BorrowStatus` in `frontend/src/api/domains/content/indie-api.ts:15`
- [ ] `RoyaltyTransactionStatus` in `frontend/src/api/domains/content/indie-api.ts:137`
- [ ] `MARCNoteField` in `frontend/src/api/domains/content/indie-api.ts:686`
- [ ] `PendingCatalogingItem` in `frontend/src/api/domains/content/indie-api.ts:708`
- [ ] `FileCleanupDetail` in `frontend/src/api/domains/content/indie-api.ts:1160`
- [ ] `ReadingLogCreateData` in `frontend/src/api/domains/content/reading-gamification-api.ts:66`
- [ ] `PublicReadingListSortBy` in `frontend/src/api/domains/content/reading-lists-public-api.ts:14`
- [ ] `ReadingListCreator` in `frontend/src/api/domains/content/reading-lists-public-api.ts:17`
- [ ] `ReadingListShareStats` in `frontend/src/api/domains/content/reading-lists-public-api.ts:24`
- [ ] `CreatorSearchResult` in `frontend/src/api/domains/content/reading-lists-public-api.ts:70`
- [ ] `PublicReadingListDetail` in `frontend/src/api/domains/content/reading-lists-public-api.ts:96`
- [ ] `TrendingListPreview` in `frontend/src/api/domains/content/reading-lists-public-api.ts:116`
- [ ] `BrowsePublicListsParams` in `frontend/src/api/domains/content/reading-lists-public-api.ts:133`
- [ ] `LogReadingRequest` in `frontend/src/api/domains/content/reading-minutes-api.ts:13`
- [ ] `ReadingProgramAchievement` in `frontend/src/api/domains/content/reading-programs-api.ts:80`
- [ ] `JoinProgramRequest` in `frontend/src/api/domains/content/reading-programs-api.ts:96`
- [ ] `LogProgramReadingRequest` in `frontend/src/api/domains/content/reading-programs-api.ts:100`
- [ ] `UpdateReviewResponseRequest` in `frontend/src/api/domains/content/review-response-api.ts:32`
- [ ] `ApproveReviewResponseRequest` in `frontend/src/api/domains/content/review-response-api.ts:36`
- [ ] `TrackShareParams` in `frontend/src/api/domains/content/social-sharing-api.ts:30`
- [ ] `TopSharedResource` in `frontend/src/api/domains/content/social-sharing-api.ts:59`
- [ ] `GetTopSharedParams` in `frontend/src/api/domains/content/social-sharing-api.ts:71`
- [ ] `GetPlatformBreakdownParams` in `frontend/src/api/domains/content/social-sharing-api.ts:93`
- [ ] `ShareHistoryItem` in `frontend/src/api/domains/content/social-sharing-api.ts:97`
- [ ] `GetShareHistoryParams` in `frontend/src/api/domains/content/social-sharing-api.ts:113`
- [ ] `CatalogItemSummary` in `frontend/src/api/domains/content/staff-picks-api.ts:9`
- [ ] `CheckoutStatus` in `frontend/src/api/domains/makerspace/equipment-api.ts:54`
- [ ] `AgreementStatus` in `frontend/src/api/domains/makerspace/equipment-api.ts:64`
- [ ] `CheckoutCreate` in `frontend/src/api/domains/makerspace/equipment-api.ts:375`
- [ ] `CheckoutReturn` in `frontend/src/api/domains/makerspace/equipment-api.ts:382`
- [ ] `WorkshopStatus` in `frontend/src/api/domains/makerspace/makerspace-api.ts:44`
- [ ] `JobCreate` in `frontend/src/api/domains/makerspace/makerspace-api.ts:212`
- [ ] `DynamicTimeSlot` in `frontend/src/api/domains/makerspace/makerspace-api.ts:264`
- [ ] `WaitlistCreate` in `frontend/src/api/domains/makerspace/makerspace-api.ts:307`
- [ ] `WorkshopRegistrationCreate` in `frontend/src/api/domains/makerspace/makerspace-api.ts:424`
- [ ] `MakerspaceResourceCreate` in `frontend/src/api/domains/makerspace/makerspace-api.ts:1030`
- [ ] `RFIDReaderCreate` in `frontend/src/api/domains/makerspace/rfid-api.ts:74`
- [ ] `RFIDReaderUpdate` in `frontend/src/api/domains/makerspace/rfid-api.ts:91`
- [ ] `RFIDReaderStatusUpdate` in `frontend/src/api/domains/makerspace/rfid-api.ts:107`
- [ ] `RFIDReaderListResponse` in `frontend/src/api/domains/makerspace/rfid-api.ts:112`
- [ ] `RFIDTagUpdate` in `frontend/src/api/domains/makerspace/rfid-api.ts:146`
- [ ] `RFIDTagListResponse` in `frontend/src/api/domains/makerspace/rfid-api.ts:169`
- [ ] `RFIDSessionCreate` in `frontend/src/api/domains/makerspace/rfid-api.ts:178`
- [ ] `RFIDScanCreate` in `frontend/src/api/domains/makerspace/rfid-api.ts:208`
- [ ] `SecurityAlertCreate` in `frontend/src/api/domains/makerspace/rfid-api.ts:291`
- [ ] `SecurityAlertResolve` in `frontend/src/api/domains/makerspace/rfid-api.ts:320`
- [ ] `SecurityAlertListResponse` in `frontend/src/api/domains/makerspace/rfid-api.ts:324`
- [ ] `ShelfReadResult` in `frontend/src/api/domains/makerspace/rfid-api.ts:346`
- [ ] `RFIDDashboardStats` in `frontend/src/api/domains/makerspace/rfid-api.ts:378`
- [ ] `SimulatedReader` in `frontend/src/api/domains/makerspace/rfid-simulator-api.ts:24`
- [ ] `CreateReaderRequest` in `frontend/src/api/domains/makerspace/rfid-simulator-api.ts:32`
- [ ] `SimulateTagReadRequest` in `frontend/src/api/domains/makerspace/rfid-simulator-api.ts:45`
- [ ] `SimulateBatchReadRequest` in `frontend/src/api/domains/makerspace/rfid-simulator-api.ts:64`
- [ ] `SimulateSecurityAlertRequest` in `frontend/src/api/domains/makerspace/rfid-simulator-api.ts:77`
- [ ] `SimulateReaderStatusRequest` in `frontend/src/api/domains/makerspace/rfid-simulator-api.ts:93`
- [ ] `AutoScanRequest` in `frontend/src/api/domains/makerspace/rfid-simulator-api.ts:108`
- [ ] `CreateTestTagsRequest` in `frontend/src/api/domains/makerspace/rfid-simulator-api.ts:131`
- [ ] `RFIDReaderCreateRequest` in `frontend/src/api/domains/makerspace/rfid-simulator-api.ts:379`
- [ ] `RFIDReaderStatusUpdateRequest` in `frontend/src/api/domains/makerspace/rfid-simulator-api.ts:417`
- [ ] `RFIDSessionCreateRequest` in `frontend/src/api/domains/makerspace/rfid-simulator-api.ts:461`
- [ ] `RFIDScanCreateRequest` in `frontend/src/api/domains/makerspace/rfid-simulator-api.ts:489`
- [ ] `SecurityAlertCreateRequest` in `frontend/src/api/domains/makerspace/rfid-simulator-api.ts:566`
- [ ] `SecurityAlertResolveRequest` in `frontend/src/api/domains/makerspace/rfid-simulator-api.ts:595`
- [ ] `ResourceCreate` in `frontend/src/api/domains/makerspace/staff-makerspace-api.ts:27`
- [ ] `ResourceUpdate` in `frontend/src/api/domains/makerspace/staff-makerspace-api.ts:62`
- [ ] `CertificationTypeUpdate` in `frontend/src/api/domains/makerspace/staff-makerspace-api.ts:111`
- [ ] `ConsumableUpdate` in `frontend/src/api/domains/makerspace/staff-makerspace-api.ts:206`
- [ ] `SafetyIncidentUpdate` in `frontend/src/api/domains/makerspace/staff-makerspace-api.ts:289`
- [ ] `AvailabilitySlot` in `frontend/src/api/domains/makerspace/tech-booking-api.ts:134`
- [ ] `PatronFileClaimRequest` in `frontend/src/api/domains/patron/patron-claims-returned-api.ts:25`
- [ ] `PatronNoteCreate` in `frontend/src/api/domains/patron/patron-communication-api.ts:31`
- [ ] `PatronNoteUpdate` in `frontend/src/api/domains/patron/patron-communication-api.ts:36`
- [ ] `PatronMessageCreate` in `frontend/src/api/domains/patron/patron-communication-api.ts:64`
- [ ] `TagColor` in `frontend/src/api/domains/patron/patron-segmentation-api.ts:5`
- [ ] `TagCreate` in `frontend/src/api/domains/patron/patron-segmentation-api.ts:23`
- [ ] `TagUpdate` in `frontend/src/api/domains/patron/patron-segmentation-api.ts:29`
- [ ] `PatronTagAssignment` in `frontend/src/api/domains/patron/patron-segmentation-api.ts:45`
- [ ] `BulkTagAssignment` in `frontend/src/api/domains/patron/patron-segmentation-api.ts:51`
- [ ] `GroupCreate` in `frontend/src/api/domains/patron/patron-segmentation-api.ts:82`
- [ ] `GroupUpdate` in `frontend/src/api/domains/patron/patron-segmentation-api.ts:89`
- [ ] `GroupMemberAdd` in `frontend/src/api/domains/patron/patron-segmentation-api.ts:111`
- [ ] `BulkGroupMemberAdd` in `frontend/src/api/domains/patron/patron-segmentation-api.ts:117`
- [ ] `GroupMessageRequest` in `frontend/src/api/domains/patron/patron-segmentation-api.ts:138`
- [ ] `RouteSuggestion` in `frontend/src/api/domains/services/homeDeliveryApi.ts:1069`
- [ ] `ExportRequest` in `frontend/src/api/domains/services/homeDeliveryApi.ts:1094`
- [ ] `PatronSummary` in `frontend/src/api/domains/services/law-enforcement-api.ts:77`
- [ ] `ChecklistProgress` in `frontend/src/api/domains/services/law-enforcement-api.ts:84`
- [ ] `LawEnforcementRequestListItem` in `frontend/src/api/domains/services/law-enforcement-api.ts:129`
- [ ] `LawEnforcementRequestCreate` in `frontend/src/api/domains/services/law-enforcement-api.ts:149`
- [ ] `LawEnforcementRequestUpdate` in `frontend/src/api/domains/services/law-enforcement-api.ts:169`
- [ ] `LegalReviewUpdate` in `frontend/src/api/domains/services/law-enforcement-api.ts:189`
- [ ] `WorkflowStatusUpdate` in `frontend/src/api/domains/services/law-enforcement-api.ts:196`
- [ ] `ChecklistItemUpdate` in `frontend/src/api/domains/services/law-enforcement-api.ts:215`
- [ ] `ResponseUpdate` in `frontend/src/api/domains/services/law-enforcement-api.ts:223`
- [ ] `PatronNotificationRecord` in `frontend/src/api/domains/services/law-enforcement-api.ts:229`
- [ ] `AddNoteRequest` in `frontend/src/api/domains/services/law-enforcement-api.ts:246`
- [ ] `ResponseTemplateCreate` in `frontend/src/api/domains/services/law-enforcement-api.ts:252`
- [ ] `ResponseTemplateUpdate` in `frontend/src/api/domains/services/law-enforcement-api.ts:261`
- [ ] `PatronDataExportRequest` in `frontend/src/api/domains/services/law-enforcement-api.ts:291`
- [ ] `TransparencyReportRequest` in `frontend/src/api/domains/services/law-enforcement-api.ts:316`
- [ ] `TransparencyReportSummary` in `frontend/src/api/domains/services/law-enforcement-api.ts:321`
- [ ] `TransparencyReportDetail` in `frontend/src/api/domains/services/law-enforcement-api.ts:337`
- [ ] `LawEnforcementRequestFilters` in `frontend/src/api/domains/services/law-enforcement-api.ts:367`
- [ ] `OutreachDepositListResponse` in `frontend/src/api/domains/services/outreach-api.ts:260`
- [ ] `OutreachVisitCancel` in `frontend/src/api/domains/services/outreach-api.ts:404`
- [ ] `InstitutionalCheckoutCreate` in `frontend/src/api/domains/services/outreach-api.ts:509`
- [ ] `BulkCheckoutItemAdd` in `frontend/src/api/domains/services/outreach-api.ts:639`
- [ ] `NotificationLogStatus` in `frontend/src/api/domains/services/staff-outreach-api.ts:224`
- [ ] `OutreachNotificationLog` in `frontend/src/api/domains/services/staff-outreach-api.ts:245`
- [ ] `AddressStatus` in `frontend/src/api/domains/staff/print-notices-api.ts:24`
- [ ] `NoticePreference` in `frontend/src/api/domains/staff/print-notices-api.ts:25`
- [ ] `PrintNoticeHistory` in `frontend/src/api/domains/staff/print-notices-api.ts:90`
- [ ] `PatronRequiringPrint` in `frontend/src/api/domains/staff/print-notices-api.ts:167`
- [ ] `FineWaiveRequest` in `frontend/src/api/domains/staff/staff-fines-api.ts:46`
- [ ] `PaymentPlanCreateRequest` in `frontend/src/api/domains/staff/staff-fines-api.ts:80`
- [ ] `OperatingHours` in `frontend/src/api/domains/staff/staff-rooms-api.ts:35`
- [ ] `DayHours` in `frontend/src/api/domains/staff/staff-rooms-api.ts:45`
- [ ] `RoomEquipmentItem` in `frontend/src/api/domains/staff/staff-rooms-api.ts:51`
- [ ] `ChildReservation` in `frontend/src/api/domains/staff/staff-rooms-api.ts:121`
- [ ] `ReservationApproval` in `frontend/src/api/domains/staff/staff-rooms-api.ts:135`
- [ ] `ReservationCancellation` in `frontend/src/api/domains/staff/staff-rooms-api.ts:141`
- [ ] `StaffOverrideCreate` in `frontend/src/api/domains/staff/staff-rooms-api.ts:145`
- [ ] `StaffEquipmentUpdate` in `frontend/src/api/domains/staff/staff-rooms-api.ts:181`
- [ ] `PatronReservationUpdate` in `frontend/src/api/domains/staff/staff-rooms-api.ts:199`
- [ ] `PatronReservationListResponse` in `frontend/src/api/domains/staff/staff-rooms-api.ts:222`
- [ ] `RoomNoShowData` in `frontend/src/api/domains/staff/staff-rooms-api.ts:268`
- [ ] `RepeatNoShowPatron` in `frontend/src/api/domains/staff/staff-rooms-api.ts:274`
- [ ] `EventReviewCreate` in `frontend/src/api/events-api.ts:109`
- [ ] `ReviewModerationAction` in `frontend/src/api/events-api.ts:149`
- [ ] `FocusTimeStatus` in `frontend/src/api/focus-time-api.ts:18`
- [ ] `FocusTimeTracking` in `frontend/src/api/focus-time-api.ts:83`
- [ ] `GenealogyInquiryCreate` in `frontend/src/api/genealogy-api.ts:31`
- [ ] `CourseEnrollmentWithCourse` in `frontend/src/api/genealogy-api.ts:77`
- [ ] `CommunityArchiveSubmissionCreate` in `frontend/src/api/genealogy-api.ts:119`
- [ ] `FamilyTree` in `frontend/src/api/genealogy-research-api.ts:104`
- [ ] `GuideFeedbackSubmit` in `frontend/src/api/guide-feedback-api.ts:7`
- [ ] `PreviewRow` in `frontend/src/api/import-api.ts:45`
- [ ] `AudiobookFormat` in `frontend/src/api/indie-audiobook-api.ts:11`
- [ ] `AudiobookSubmissionStatus` in `frontend/src/api/indie-audiobook-api.ts:12`
- [ ] `AudiobookBorrowStatus` in `frontend/src/api/indie-audiobook-api.ts:13`
- [ ] `IndieAudiobook` in `frontend/src/api/indie-audiobook-api.ts:93`
- [ ] `ILLRequestType` in `frontend/src/api/interlibrary-loan-api.ts:12`
- [ ] `ShippingMethod` in `frontend/src/api/interlibrary-loan-api.ts:14`
- [ ] `ILLCostCategory` in `frontend/src/api/interlibrary-loan-api.ts:16`
- [ ] `ReciprocallLendingStats` in `frontend/src/api/interlibrary-loan-api.ts:146`
- [ ] `CopyCreateData` in `frontend/src/api/inventory-api.ts:60`
- [ ] `CopyUpdateData` in `frontend/src/api/inventory-api.ts:71`
- [ ] `RepairRequest` in `frontend/src/api/inventory-api.ts:290`
- [ ] `ExternalResourceUpdateData` in `frontend/src/api/learning-api.ts:105`
- [ ] `QuizAnswer` in `frontend/src/api/learning-api.ts:136`
- [ ] `QuizAttemptResponse` in `frontend/src/api/learning-api.ts:174`
- [ ] `LearningPathCreateData` in `frontend/src/api/learning-paths-api.ts:70`
- [ ] `LearningPathUpdateData` in `frontend/src/api/learning-paths-api.ts:83`
- [ ] `PathCourseCreateData` in `frontend/src/api/learning-paths-api.ts:95`
- [ ] `PathCourseUpdateData` in `frontend/src/api/learning-paths-api.ts:103`
- [ ] `LegalTopicCreateRequest` in `frontend/src/api/legal-api.ts:387`
- [ ] `LegalTopicUpdateRequest` in `frontend/src/api/legal-api.ts:402`
- [ ] `LegalFormSearchRequest` in `frontend/src/api/legal-api.ts:417`
- [ ] `LegalFormCreateRequest` in `frontend/src/api/legal-api.ts:428`
- [ ] `LegalFormUpdateRequest` in `frontend/src/api/legal-api.ts:468`
- [ ] `LegalFormPacketItemCreate` in `frontend/src/api/legal-api.ts:508`
- [ ] `LegalFormPacketCreateRequest` in `frontend/src/api/legal-api.ts:516`
- [ ] `LegalGuideCreateRequest` in `frontend/src/api/legal-api.ts:537`
- [ ] `LegalGuideUpdateRequest` in `frontend/src/api/legal-api.ts:563`
- [ ] `LegalServiceProviderSearchRequest` in `frontend/src/api/legal-api.ts:589`
- [ ] `LegalClinicRegistrationCreateRequest` in `frontend/src/api/legal-api.ts:634`
- [ ] `FormFinderWizardStartRequest` in `frontend/src/api/legal-api.ts:721`
- [ ] `FormFinderAnswerSubmitRequest` in `frontend/src/api/legal-api.ts:725`
- [ ] `DeadlineCalculationRequest` in `frontend/src/api/legal-api.ts:748`
- [ ] `FeeWaiverEligibilityCheckRequest` in `frontend/src/api/legal-api.ts:758`
- [ ] `ExpungementEligibilityCheckRequest` in `frontend/src/api/legal-api.ts:765`
- [ ] `LegalFormPacketItem` in `frontend/src/api/legal-api.ts:867`
- [ ] `LegalReviewCycle` in `frontend/src/api/legal-api.ts:1553`
- [ ] `AgentUpdateData` in `frontend/src/api/library-agents-api.ts:40`
- [ ] `AgentMessageRequest` in `frontend/src/api/library-agents-api.ts:42`
- [ ] `AgentFeedbackRequest` in `frontend/src/api/library-agents-api.ts:57`
- [ ] `LinkStatus` in `frontend/src/api/link-health-api.ts:17`
- [ ] `LinkSource` in `frontend/src/api/link-health-api.ts:18`
- [ ] `AlertStatus` in `frontend/src/api/link-health-api.ts:20`
- [ ] `CheckUrlRequest` in `frontend/src/api/link-health-api.ts:115`
- [ ] `UpdateConfigRequest` in `frontend/src/api/link-health-api.ts:121`
- [ ] `QuickAddVolumeRequest` in `frontend/src/api/manga-cataloging-api.ts:72`
- [ ] `CopyIncrementRequest` in `frontend/src/api/manga-cataloging-api.ts:86`
- [ ] `BatchCreateRequest` in `frontend/src/api/manga-cataloging-api.ts:92`
- [ ] `ConsentSource` in `frontend/src/api/marketing-api.ts:18`
- [ ] `UnsubscribeReason` in `frontend/src/api/marketing-api.ts:19`
- [ ] `DeliveryMethod` in `frontend/src/api/marketing-api.ts:20`
- [ ] `NewArrivalAlert` in `frontend/src/api/marketing-api.ts:86`
- [ ] `NewArrivalAlertCreate` in `frontend/src/api/marketing-api.ts:100`
- [ ] `CampaignStats` in `frontend/src/api/marketing-api.ts:129`
- [ ] `GenerateContentRequest` in `frontend/src/api/marketing-hub-api.ts:17`
- [ ] `SaveContentRequest` in `frontend/src/api/marketing-hub-api.ts:36`
- [ ] `BatchScanResult` in `frontend/src/api/mobile-scanning-api.ts:26`
- [ ] `AuditProgress` in `frontend/src/api/mobile-scanning-api.ts:35`
- [ ] `AlertResponse` in `frontend/src/api/monitoring-api.ts:21`
- [ ] `PrivacyAlertResponse` in `frontend/src/api/monitoring-api.ts:30`
- [ ] `ModerationAlertResponse` in `frontend/src/api/monitoring-api.ts:49`
- [ ] `SystemHealthMetric` in `frontend/src/api/monitoring-api.ts:76`
- [ ] `SystemHealthSnapshot` in `frontend/src/api/monitoring-api.ts:85`
- [ ] `AlertAcknowledgmentRequest` in `frontend/src/api/monitoring-api.ts:111`
- [ ] `AlertThresholdUpdate` in `frontend/src/api/monitoring-api.ts:116`
- [ ] `PrivacyAlertsParams` in `frontend/src/api/monitoring-api.ts:158`
- [ ] `UpdateNotificationPreferencesData` in `frontend/src/api/notifications-api.ts:34`
- [ ] `OnboardingUpdate` in `frontend/src/api/onboarding-api.ts:21`
- [ ] `OrganizationFeaturesUpdate` in `frontend/src/api/organization-features-api.ts:40`
- [ ] `PanicAlertStatus` in `frontend/src/api/panic-alert-api.ts:12`
- [ ] `PanicAlertCreate` in `frontend/src/api/panic-alert-api.ts:14`
- [ ] `PgSearchParams` in `frontend/src/api/pg-search-api.ts:14`
- [ ] `ChildRegistrationRequest` in `frontend/src/api/privacy-api.ts:254`
- [ ] `ChildConsentRequest` in `frontend/src/api/privacy-api.ts:267`
- [ ] `ResendConsentRequest` in `frontend/src/api/privacy-api.ts:278`
- [ ] `TemplateBudgetItem` in `frontend/src/api/program-planning-api.ts:5`
- [ ] `TemplateSupplyItem` in `frontend/src/api/program-planning-api.ts:13`
- [ ] `TemplateMarketingMilestone` in `frontend/src/api/program-planning-api.ts:23`
- [ ] `SuccessMetric` in `frontend/src/api/program-planning-api.ts:205`
- [ ] `PatronSubmission` in `frontend/src/api/public-positivity-api.ts:6`
- [ ] `PublicRecordsRequestCreate` in `frontend/src/api/public-records-api.ts:71`
- [ ] `PublicRecordsRequestUpdate` in `frontend/src/api/public-records-api.ts:88`
- [ ] `AssignmentUpdateRequest` in `frontend/src/api/public-records-api.ts:106`
- [ ] `ExtensionRequestData` in `frontend/src/api/public-records-api.ts:110`
- [ ] `FeeEstimateRequest` in `frontend/src/api/public-records-api.ts:115`
- [ ] `FeeWaiverRequest` in `frontend/src/api/public-records-api.ts:124`
- [ ] `FeePaymentRequest` in `frontend/src/api/public-records-api.ts:128`
- [ ] `RedactionCreateRequest` in `frontend/src/api/public-records-api.ts:132`
- [ ] `ResponseRecordRequest` in `frontend/src/api/public-records-api.ts:141`
- [ ] `DenialRecordRequest` in `frontend/src/api/public-records-api.ts:150`
- [ ] `AppealRecordRequest` in `frontend/src/api/public-records-api.ts:155`
- [ ] `AppealDecisionRequest` in `frontend/src/api/public-records-api.ts:159`
- [ ] `NoteAddRequest` in `frontend/src/api/public-records-api.ts:164`
- [ ] `PublicRecordsRequestSummary` in `frontend/src/api/public-records-api.ts:170`
- [ ] `OverdueRequestSummary` in `frontend/src/api/public-records-api.ts:246`
- [ ] `DisclosureLogEntry` in `frontend/src/api/public-records-api.ts:277`
- [ ] `RedactionSummary` in `frontend/src/api/public-records-api.ts:293`
- [ ] `RedactionDetail` in `frontend/src/api/public-records-api.ts:301`
- [ ] `AuthorSearchResultItem` in `frontend/src/api/releases-api.ts:38`
- [ ] `FollowedAuthorItem` in `frontend/src/api/releases-api.ts:51`
- [ ] `CreatePOFromReleasesRequest` in `frontend/src/api/releases-api.ts:103`
- [ ] `FollowCreate` in `frontend/src/api/releases-api.ts:139`
- [ ] `HourlyStats` in `frontend/src/api/reports-api.ts:5`
- [ ] `ItemTrend` in `frontend/src/api/reports-api.ts:12`
- [ ] `PopularItemsParams` in `frontend/src/api/reports-api.ts:153`
- [ ] `OverdueItemsParams` in `frontend/src/api/reports-api.ts:158`
- [ ] `CirculationTrendsParams` in `frontend/src/api/reports-api.ts:163`
- [ ] `DailyDetailsParams` in `frontend/src/api/reports-api.ts:169`
- [ ] `SiteSearchResultItem` in `frontend/src/api/site-search-api.ts:3`
- [ ] `SMSDeliveryStatus` in `frontend/src/api/sms-api.ts:29`
- [ ] `PhoneVerificationRequest` in `frontend/src/api/sms-api.ts:41`
- [ ] `VerifyCodeRequest` in `frontend/src/api/sms-api.ts:45`
- [ ] `SMSPreferencesUpdate` in `frontend/src/api/sms-api.ts:50`
- [ ] `DNDHoursRequest` in `frontend/src/api/sms-api.ts:64`
- [ ] `SendAdHocSMSRequest` in `frontend/src/api/sms-api.ts:74`
- [ ] `BulkSMSRequest` in `frontend/src/api/sms-api.ts:79`
- [ ] `SMSTemplateUpdate` in `frontend/src/api/sms-api.ts:84`
- [ ] `SMSQueueItem` in `frontend/src/api/sms-api.ts:156`
- [ ] `SMSStatsByType` in `frontend/src/api/sms-api.ts:177`
- [ ] `PatronSMSHistoryItem` in `frontend/src/api/sms-api.ts:206`
- [ ] `GlobalDNDConfig` in `frontend/src/api/sms-api.ts:255`
- [ ] `SparqlResultFormat` in `frontend/src/api/sparql-api.ts:24`
- [ ] `SparqlQueryRequest` in `frontend/src/api/sparql-api.ts:61`
- [ ] `SparqlExample` in `frontend/src/api/sparql-api.ts:97`
- [ ] `getDatatype` in `frontend/src/api/sparql-api.ts:483`
- [ ] `QuickCheckoutRequest` in `frontend/src/api/staff-api/circulation.ts:7`
- [ ] `PlaceHoldForPatronRequest` in `frontend/src/api/staff-api/circulation.ts:34`
- [ ] `PaymentPlanCreate` in `frontend/src/api/staff-api/fines.ts:91`
- [ ] `PaymentPlanUpdate` in `frontend/src/api/staff-api/fines.ts:99`
- [ ] `FineAnalyticsByType` in `frontend/src/api/staff-api/fines.ts:130`
- [ ] `FineAccumulationPoint` in `frontend/src/api/staff-api/fines.ts:137`
- [ ] `PatronFinePatterns` in `frontend/src/api/staff-api/fines.ts:143`
- [ ] `ReplacementCostBreakdown` in `frontend/src/api/staff-api/lost-damaged.ts:11`
- [ ] `DamageAssessment` in `frontend/src/api/staff-api/lost-damaged.ts:18`
- [ ] `UnifiedIssueStatus` in `frontend/src/api/staff-api/lost-damaged.ts:789`
- [ ] `NotificationLog` in `frontend/src/api/staff-api/outreach.ts:51`
- [ ] `OverdueFilter` in `frontend/src/api/staff-api/patrons.ts:47`
- [ ] `PatronAdvancedFilters` in `frontend/src/api/staff-api/patrons.ts:49`
- [ ] `FilterPreset` in `frontend/src/api/staff-api/patrons.ts:60`
- [ ] `AtRiskCounts` in `frontend/src/api/staff-api/patrons.ts:75`
- [ ] `BlockPatronRequest` in `frontend/src/api/staff-api/patrons.ts:125`
- [ ] `UpdatePatronStatusRequest` in `frontend/src/api/staff-api/patrons.ts:134`
- [ ] `BulkBlockRequest` in `frontend/src/api/staff-api/patrons.ts:151`
- [ ] `BulkWaiveFinesRequest` in `frontend/src/api/staff-api/patrons.ts:164`
- [ ] `BulkNotificationRequest` in `frontend/src/api/staff-api/patrons.ts:178`
- [ ] `PatronExportData` in `frontend/src/api/staff-api/patrons.ts:192`
- [ ] `PasswordResetRequest` in `frontend/src/api/staff-api/patrons.ts:216`
- [ ] `CardPrintedRequest` in `frontend/src/api/staff-api/patrons.ts:314`
- [ ] `CardPrintHistory` in `frontend/src/api/staff-api/patrons.ts:320`
- [ ] `MergeAuditLog` in `frontend/src/api/staff-api/patrons.ts:361`
- [ ] `EstateOutstandingItem` in `frontend/src/api/staff-api/patrons.ts:460`
- [ ] `EstateFine` in `frontend/src/api/staff-api/patrons.ts:471`
- [ ] `EstateContactUpdate` in `frontend/src/api/staff-api/patrons.ts:494`
- [ ] `PatronPhotoUpload` in `frontend/src/api/staff-api/patrons.ts:553`
- [ ] `PatronProfileUpdate` in `frontend/src/api/staff-api/patrons.ts:577`
- [ ] `ExportUsersOptions` in `frontend/src/api/staff-api/staff-management.ts:79`
- [ ] `RolePermission` in `frontend/src/api/staff-api/staff-management.ts:123`
- [ ] `StaffSearchMetadata` in `frontend/src/api/staff-search-api.ts:12`
- [ ] `StreamingCheckoutStatus` in `frontend/src/api/streaming-api.ts:17`
- [ ] `PatronStreamingOverview` in `frontend/src/api/streaming-api.ts:111`
- [ ] `SupportTicketCreateData` in `frontend/src/api/support-api.ts:13`
- [ ] `StatusIndicator` in `frontend/src/api/system-status-api.ts:15`
- [ ] `ActiveIssue` in `frontend/src/api/system-status-api.ts:17`
- [ ] `StaffNotification` in `frontend/src/api/system-status-api.ts:69`
- [ ] `HealthMetric` in `frontend/src/api/system-status-api.ts:80`
- [ ] `PaperBackupProcedure` in `frontend/src/api/system-status-api.ts:99`
- [ ] `SkillCreateData` in `frontend/src/api/training-api.ts:84`
- [ ] `SkillUpdateData` in `frontend/src/api/training-api.ts:93`
- [ ] `CohortUpdateData` in `frontend/src/api/training-api.ts:111`
- [ ] `RetentionRule` in `frontend/src/api/unified-compliance-api.ts:143`
- [ ] `ComputerUsageSummary` in `frontend/src/api/usage-statistics-api.ts:64`
- [ ] `ReferenceStatisticsSummary` in `frontend/src/api/usage-statistics-api.ts:75`
- [ ] `VisitStatisticsSummary` in `frontend/src/api/usage-statistics-api.ts:82`
- [ ] `CirculationStatisticsCreate` in `frontend/src/api/usage-statistics-api.ts:423`
- [ ] `CollectionStatisticsCreate` in `frontend/src/api/usage-statistics-api.ts:450`
- [ ] `PatronStatisticsCreate` in `frontend/src/api/usage-statistics-api.ts:480`
- [ ] `ProgramStatisticsCreate` in `frontend/src/api/usage-statistics-api.ts:507`
- [ ] `ComputerUsageCreate` in `frontend/src/api/usage-statistics-api.ts:540`
- [ ] `QuestionType` in `frontend/src/api/usage-statistics-api.ts:567`
- [ ] `ContactMethod` in `frontend/src/api/usage-statistics-api.ts:568`
- [ ] `ReferenceQuestionCreate` in `frontend/src/api/usage-statistics-api.ts:570`
- [ ] `CountSource` in `frontend/src/api/usage-statistics-api.ts:590`
- [ ] `VisitCountCreate` in `frontend/src/api/usage-statistics-api.ts:592`
- [ ] `PeerLibraryCreate` in `frontend/src/api/usage-statistics-api.ts:610`
- [ ] `PeerComparisonDataCreate` in `frontend/src/api/usage-statistics-api.ts:631`
- [ ] `StatisticsSettingsCreate` in `frontend/src/api/usage-statistics-api.ts:666`
- [ ] `ShareableResource` in `frontend/src/api/utils/share-service.ts:10`
- [ ] `DispositionRecommendation` in `frontend/src/api/weeding-api.ts:15`
- [ ] `CREWCategory` in `frontend/src/api/weeding-api.ts:16`
- [ ] `CommunityPulseProps` in `frontend/src/components/CommunityPulse.tsx:55`
- [ ] `ShortcutGroup` in `frontend/src/components/KeyboardShortcutsHelpModal.tsx:5`
- [ ] `ChartColumn` in `frontend/src/components/charts/AccessibleChartWrapper.tsx:13`
- [ ] `AccessibleChartWrapperProps` in `frontend/src/components/charts/AccessibleChartWrapper.tsx:19`
- [ ] `DestructiveActionDialogProps` in `frontend/src/components/dialogs/DestructiveActionDialog.tsx:9`
- [ ] `RegretRecoveryConfirmDialogProps` in `frontend/src/components/dialogs/RegretRecoveryConfirmDialog.tsx:24`
- [ ] `ButtonLoadingAction` in `frontend/src/components/ui/Button.tsx:17`
- [ ] `NetworkErrorProps` in `frontend/src/components/ui/NetworkError.tsx:27`
- [ ] `ConditionalRenderRule` in `frontend/src/config/homepage-config.ts:115`
- [ ] `EmptyStateMessage` in `frontend/src/constants/brandMessages.ts:64`
- [ ] `WorkflowStatusType` in `frontend/src/constants/statuses.ts:24`
- [ ] `SyncStatusType` in `frontend/src/constants/statuses.ts:36`
- [ ] `ApprovalStatusType` in `frontend/src/constants/statuses.ts:48`
- [ ] `EntityStatusType` in `frontend/src/constants/statuses.ts:59`
- [ ] `SessionEventType` in `frontend/src/contexts/AuthContext.tsx:19`
- [ ] `SessionEvent` in `frontend/src/contexts/AuthContext.tsx:30`
- [ ] `CountyRecords` in `frontend/src/data/workflowData.ts:18`
- [ ] `LanguageMetadata` in `frontend/src/features/accessibility/config/languages.config.ts:18`
- [ ] `SettingOption` in `frontend/src/features/accessibility/config/settings.config.ts:29`
- [ ] `SettingMetadata` in `frontend/src/features/accessibility/config/settings.config.ts:39`
- [ ] `FocusRingColor` in `frontend/src/features/accessibility/types/accessibility.types.ts:127`
- [ ] `ReadingTool` in `frontend/src/features/accessibility/types/accessibility.types.ts:137`
- [ ] `BreakReminderState` in `frontend/src/features/accessibility/types/neurodivergent.types.ts:15`
- [ ] `BreakReminderCallbacks` in `frontend/src/features/accessibility/types/neurodivergent.types.ts:25`
- [ ] `ReadingRulerPosition` in `frontend/src/features/accessibility/types/neurodivergent.types.ts:38`
- [ ] `ReadingRulerState` in `frontend/src/features/accessibility/types/neurodivergent.types.ts:43`
- [ ] `UseReadingRulerReturn` in `frontend/src/features/accessibility/types/neurodivergent.types.ts:52`
- [ ] `BlindersState` in `frontend/src/features/accessibility/types/neurodivergent.types.ts:66`
- [ ] `UseBlindersReturn` in `frontend/src/features/accessibility/types/neurodivergent.types.ts:76`
- [ ] `TaskFormStep` in `frontend/src/features/accessibility/types/neurodivergent.types.ts:90`
- [ ] `TaskBreakdownFormState` in `frontend/src/features/accessibility/types/neurodivergent.types.ts:102`
- [ ] `HintDisplayMode` in `frontend/src/features/accessibility/types/neurodivergent.types.ts:135`
- [ ] `DecisionHintData` in `frontend/src/features/accessibility/types/neurodivergent.types.ts:140`
- [ ] `FieldHintData` in `frontend/src/features/accessibility/types/neurodivergent.types.ts:153`
- [ ] `PlainLanguageOptions` in `frontend/src/features/accessibility/types/neurodivergent.types.ts:167`
- [ ] `TransformationResult` in `frontend/src/features/accessibility/types/neurodivergent.types.ts:178`
- [ ] `ReadingLevelAssessment` in `frontend/src/features/accessibility/types/neurodivergent.types.ts:189`
- [ ] `DictionaryEntry` in `frontend/src/features/accessibility/types/neurodivergent.types.ts:199`
- [ ] `UsePlainLanguageReturn` in `frontend/src/features/accessibility/types/neurodivergent.types.ts:210`
- [ ] `NeurodivergentState` in `frontend/src/features/accessibility/types/neurodivergent.types.ts:225`
- [ ] `NeurodivergentUXContext` in `frontend/src/features/accessibility/types/neurodivergent.types.ts:238`
- [ ] `NeurodivergentPreset` in `frontend/src/features/accessibility/types/neurodivergent.types.ts:260`
- [ ] `AccessibilityEvent` in `frontend/src/features/accessibility/types/neurodivergent.types.ts:349`
- [ ] `AccessibilityAnalytics` in `frontend/src/features/accessibility/types/neurodivergent.types.ts:359`
- [ ] `ContrastResult` in `frontend/src/features/accessibility/utils/contrastChecker.ts:25`
- [ ] `SearchHistoryEntry` in `frontend/src/features/federated-search/types/federated-search.types.ts:239`
- [ ] `FederatedSearchPreferences` in `frontend/src/features/federated-search/types/federated-search.types.ts:277`
- [ ] `BrandingColors` in `frontend/src/hooks/use-branding.ts:4`
- [ ] `ConfirmationDialogProps` in `frontend/src/hooks/useConfirmedAction.tsx:127`
- [ ] `UseDashboardWebSocketOptions` in `frontend/src/hooks/useDashboardWebSocket.ts:17`
- [ ] `EventPersonalizationState` in `frontend/src/hooks/useEventPersonalization.ts:32`
- [ ] `UseEventPersonalizationReturn` in `frontend/src/hooks/useEventPersonalization.ts:289`
- [ ] `UseFetchDataOptions` in `frontend/src/hooks/useFetchData.ts:15`
- [ ] `UseFetchDataReturn` in `frontend/src/hooks/useFetchData.ts:22`
- [ ] `FocusTrapOptions` in `frontend/src/hooks/useFocusTrap.ts:50`
- [ ] `UseFormModalOptions` in `frontend/src/hooks/useFormModal.ts:19`
- [ ] `UseFormModalReturn` in `frontend/src/hooks/useFormModal.ts:28`
- [ ] `GlossaryTerm` in `frontend/src/hooks/useGlossaryTerms.ts:2`
- [ ] `ScanStatus` in `frontend/src/hooks/useInventoryScanner.ts:16`
- [ ] `ScannerStats` in `frontend/src/hooks/useInventoryScanner.ts:40`
- [ ] `UseRovingTabindexOptions` in `frontend/src/hooks/useKeyboardNavigation.ts:47`
- [ ] `UseKeyboardShortcutOptions` in `frontend/src/hooks/useKeyboardNavigation.ts:219`
- [ ] `UseLibraryEventsOptions` in `frontend/src/hooks/useLibraryEvents.ts:33`
- [ ] `UseLibraryEventsReturn` in `frontend/src/hooks/useLibraryEvents.ts:52`
- [ ] `NavigationItem` in `frontend/src/hooks/useNavigation.ts:11`
- [ ] `NavigationSection` in `frontend/src/hooks/useNavigation.ts:22`
- [ ] `NeurodivergentUXHelpers` in `frontend/src/hooks/useNeurodivergentUX.ts:26`
- [ ] `UseOfflineCheckoutReturn` in `frontend/src/hooks/useOfflineCheckout.ts:30`
- [ ] `UsePatronAutoSaveOptions` in `frontend/src/hooks/usePatronAutoSave.ts:32`
- [ ] `UsePatronAutoSaveReturn` in `frontend/src/hooks/usePatronAutoSave.ts:38`
- [ ] `KeyboardShortcutsConfig` in `frontend/src/hooks/usePatronKeyboardShortcuts.ts:20`
- [ ] `UsePrintQueueOptions` in `frontend/src/hooks/usePrintQueue.ts:32`
- [ ] `UsePrintQueueReturn` in `frontend/src/hooks/usePrintQueue.ts:41`
- [ ] `UsePrinterPreferencesReturn` in `frontend/src/hooks/usePrinterPreferences.ts:25`
- [ ] `RealtimeChannel` in `frontend/src/hooks/useRealtimeQuery.ts:21`
- [ ] `UseRealtimeQueryOptions` in `frontend/src/hooks/useRealtimeQuery.ts:32`
- [ ] `UseRealtimeQueryReturn` in `frontend/src/hooks/useRealtimeQuery.ts:43`
- [ ] `POItemForReceiving` in `frontend/src/hooks/useReceiving.ts:32`
- [ ] `ReceivingItem` in `frontend/src/hooks/useReceiving.ts:59`
- [ ] `UseRecentPatronsReturn` in `frontend/src/hooks/useRecentPatrons.ts:50`
- [ ] `UseRecentSearchesReturn` in `frontend/src/hooks/useRecentSearches.ts:22`
- [ ] `UseReconnectingWebSocketOptions` in `frontend/src/hooks/useReconnectingWebSocket.ts:35`
- [ ] `UseReconnectingWebSocketReturn` in `frontend/src/hooks/useReconnectingWebSocket.ts:60`
- [ ] `PasswordFormData` in `frontend/src/hooks/useSecurity.ts:64`
- [ ] `WebVitalsRating` in `frontend/src/hooks/useWebVitals.ts:25`
- [ ] `RequestOptions` in `frontend/src/lib/api-client.ts:22`
- [ ] `OfflineOperationType` in `frontend/src/lib/offlineCheckoutQueue.ts:19`
- [ ] `ReadingMood` in `frontend/src/pages/ai-tools/data/ai-tools-data.ts:75`
- [ ] `UseBookDropExceptionsReturn` in `frontend/src/pages/staff/book-drops/hooks/useBookDropExceptions.ts:10`
- [ ] `PatronSearchState` in `frontend/src/pages/staff/patrons/types.ts:64`
- [ ] `SelectedPatronState` in `frontend/src/pages/staff/patrons/types.ts:74`
- [ ] `BulkOperationsState` in `frontend/src/pages/staff/patrons/types.ts:83`
- [ ] `StatisticsState` in `frontend/src/pages/staff/patrons/types.ts:89`
- [ ] `FinesManagementState` in `frontend/src/pages/staff/patrons/types.ts:96`
- [ ] `CommunicationState` in `frontend/src/pages/staff/patrons/types.ts:118`
- [ ] `PatronMergeState` in `frontend/src/pages/staff/patrons/types.ts:138`
- [ ] `LibraryCardPrintingState` in `frontend/src/pages/staff/patrons/types.ts:160`
- [ ] `EstateManagementState` in `frontend/src/pages/staff/patrons/types.ts:170`
- [ ] `AccountSettingsState` in `frontend/src/pages/staff/patrons/types.ts:188`
- [ ] `PhotoUploadState` in `frontend/src/pages/staff/patrons/types.ts:206`
- [ ] `ActivityTimelineState` in `frontend/src/pages/staff/patrons/types.ts:211`
- [ ] `FamilyAccountsState` in `frontend/src/pages/staff/patrons/types.ts:218`
- [ ] `OverdueItemDetail` in `frontend/src/services/dashboardApi.ts:19`
- [ ] `ThemeMetric` in `frontend/src/services/dashboardApi.ts:60`
- [ ] `HealthComponent` in `frontend/src/services/dashboardApi.ts:83`
- [ ] `SystemAlert` in `frontend/src/services/dashboardApi.ts:95`
- [ ] `QuickActionRequest` in `frontend/src/services/dashboardApi.ts:157`
- [ ] `ComplianceStatusCard` in `frontend/src/types/compliance.ts:30`
- [ ] `ComputerStatus` in `frontend/src/types/computer.ts:4`
- [ ] `ExtensionStatus` in `frontend/src/types/computer.ts:7`
- [ ] `ComputerReservation` in `frontend/src/types/computer.ts:41`
- [ ] `GuestPass` in `frontend/src/types/computer.ts:88`
- [ ] `ComputerWaitlist` in `frontend/src/types/computer.ts:108`
- [ ] `SessionExtensionRequest` in `frontend/src/types/computer.ts:124`
- [ ] `ComputerUsageStats` in `frontend/src/types/computer.ts:138`
- [ ] `BaseModalProps` in `frontend/src/types/modal.ts:9`
- [ ] `EditModalProps` in `frontend/src/types/modal.ts:39`
- [ ] `CreateModalProps` in `frontend/src/types/modal.ts:51`
- [ ] `ConfirmationModalProps` in `frontend/src/types/modal.ts:63`
- [ ] `DetailModalProps` in `frontend/src/types/modal.ts:90`
- [ ] `SearchSelectModalProps` in `frontend/src/types/modal.ts:108`
- [ ] `WizardModalProps` in `frontend/src/types/modal.ts:129`
- [ ] `ModalConfig` in `frontend/src/types/modal.ts:155`
- [ ] `UseModalReturn` in `frontend/src/types/modal.ts:175`
- [ ] `QuickSetting` in `frontend/src/types/neurodivergent-settings.ts:165`
- [ ] `OverrideCategory` in `frontend/src/types/professional-judgment.ts:15`
- [ ] `OverrideStatus` in `frontend/src/types/professional-judgment.ts:17`
- [ ] `ExceptionOutcome` in `frontend/src/types/professional-judgment.ts:19`
- [ ] `CommitteeStatus` in `frontend/src/types/professional-judgment.ts:21`
- [ ] `CommitteeMemberRole` in `frontend/src/types/professional-judgment.ts:23`
- [ ] `MembershipStatus` in `frontend/src/types/professional-judgment.ts:25`
- [ ] `ProjectStatus` in `frontend/src/types/professional-judgment.ts:27`
- [ ] `PolicyFeedbackType` in `frontend/src/types/professional-judgment.ts:29`
- [ ] `PolicyFeedbackStatus` in `frontend/src/types/professional-judgment.ts:31`
- [ ] `ExpertiseLevel` in `frontend/src/types/professional-judgment.ts:33`
- [ ] `DevelopmentCategory` in `frontend/src/types/professional-judgment.ts:35`
- [ ] `DevelopmentActivityType` in `frontend/src/types/professional-judgment.ts:37`
- [ ] `RecognitionType` in `frontend/src/types/professional-judgment.ts:39`
- [ ] `PolicyOverride` in `frontend/src/types/professional-judgment.ts:43`
- [ ] `PolicyOverrideCreate` in `frontend/src/types/professional-judgment.ts:66`
- [ ] `PolicyOverrideUpdate` in `frontend/src/types/professional-judgment.ts:76`
- [ ] `PolicyOverrideListItem` in `frontend/src/types/professional-judgment.ts:83`
- [ ] `StaffProject` in `frontend/src/types/professional-judgment.ts:149`
- [ ] `StaffProjectCreate` in `frontend/src/types/professional-judgment.ts:177`
- [ ] `StaffProjectUpdate` in `frontend/src/types/professional-judgment.ts:190`
- [ ] `StaffProjectApproval` in `frontend/src/types/professional-judgment.ts:203`
- [ ] `StaffProjectListItem` in `frontend/src/types/professional-judgment.ts:209`
- [ ] `PolicyFeedback` in `frontend/src/types/professional-judgment.ts:221`
- [ ] `PolicyFeedbackCreate` in `frontend/src/types/professional-judgment.ts:243`
- [ ] `PolicyFeedbackReview` in `frontend/src/types/professional-judgment.ts:254`
- [ ] `PolicyFeedbackListItem` in `frontend/src/types/professional-judgment.ts:261`
- [ ] `StaffExpertise` in `frontend/src/types/professional-judgment.ts:274`
- [ ] `StaffExpertiseCreate` in `frontend/src/types/professional-judgment.ts:291`
- [ ] `StaffExpertiseUpdate` in `frontend/src/types/professional-judgment.ts:303`
- [ ] `ExpertiseRecognition` in `frontend/src/types/professional-judgment.ts:314`
- [ ] `ExpertiseRecognitionCreate` in `frontend/src/types/professional-judgment.ts:329`
- [ ] `ProfessionalDevelopmentPlan` in `frontend/src/types/professional-judgment.ts:342`
- [ ] `ProfessionalDevelopmentPlanCreate` in `frontend/src/types/professional-judgment.ts:360`
- [ ] `ProfessionalDevelopmentPlanUpdate` in `frontend/src/types/professional-judgment.ts:369`
- [ ] `DevelopmentActivity` in `frontend/src/types/professional-judgment.ts:378`
- [ ] `DevelopmentActivityCreate` in `frontend/src/types/professional-judgment.ts:401`
- [ ] `DevelopmentActivityUpdate` in `frontend/src/types/professional-judgment.ts:415`
- [ ] `UndoActionState` in `frontend/src/types/undo-actions.ts:25`
- [ ] `UndoActionResult` in `frontend/src/types/undo-actions.ts:40`
- [ ] `ConfirmableAction` in `frontend/src/types/undo-actions.ts:50`
- [ ] `ConfirmationResult` in `frontend/src/types/undo-actions.ts:76`
- [ ] `UndoConfirmationSettings` in `frontend/src/types/undo-actions.ts:138`
- [ ] `UndoToastConfig` in `frontend/src/types/undo-actions.ts:148`
- [ ] `StaticSiteSearchEntry` in `frontend/src/utils/site-search-index.ts:1`
- [ ] `StaticSiteSearchResult` in `frontend/src/utils/site-search-index.ts:10`
- [ ] `StreamingFeatureCarrier` in `frontend/src/utils/streamingFeature.ts:1`
- [ ] `ValidationRules` in `frontend/src/utils/validation.ts:97`

### 4d. Unused DB Columns

1170 columns to investigate (require migration to remove):

- [ ] `ADACompliance.accessibility_statement` (`Text`) — `backend/app/models/compliance_tracking.py:186`
- [ ] `ADACompliance.accessible_catalog` (`Boolean`) — `backend/app/models/compliance_tracking.py:176`
- [ ] `ADACompliance.ada_coordinator_id` (`Integer`) — `backend/app/models/compliance_tracking.py:184`
- [ ] `ADACompliance.ada_policy_document` (`String`) — `backend/app/models/compliance_tracking.py:185`
- [ ] `ADACompliance.assessment_provider` (`String`) — `backend/app/models/compliance_tracking.py:164`
- [ ] `ADACompliance.identified_gaps` (`JSONB`) — `backend/app/models/compliance_tracking.py:179`
- [ ] `ADACompliance.remediation_budget` (`Float`) — `backend/app/models/compliance_tracking.py:181`
- [ ] `ADACompliance.remediation_in_progress` (`Boolean`) — `backend/app/models/compliance_tracking.py:180`
- [ ] `AEDLocation.battery_installed` (`DateTime`) — `backend/app/models/emergency_alert.py:216`
- [ ] `AEDLocation.pads_installed` (`DateTime`) — `backend/app/models/emergency_alert.py:217`
- [ ] `AgendaItem.parent_item_id` (`Integer`) — `backend/app/models/board/agenda.py:12`
- [ ] `AgentAnalytics.negative_feedback_count` (`Integer`) — `backend/app/models/ai_agents.py:161`
- [ ] `AgentAnalytics.positive_feedback_count` (`Integer`) — `backend/app/models/ai_agents.py:160`
- [ ] `AgentAnalytics.top_intents` (`JSONB`) — `backend/app/models/ai_agents.py:165`
- [ ] `AgentAnalytics.total_conversations` (`Integer`) — `backend/app/models/ai_agents.py:156`
- [ ] `AgentConversation.conversation_context` (`JSONB`) — `backend/app/models/ai_agents.py:98`
- [ ] `AgentKnowledgeBase.applicable_to_agents` (`JSONB`) — `backend/app/models/ai_agents.py:128`
- [ ] `AgentKnowledgeBase.last_verified` (`DateTime`) — `backend/app/models/ai_agents.py:137`
- [ ] `AgreementAmendment.amendment_number` (`Integer`) — `backend/app/models/partner_collaboration.py:625`
- [ ] `AgreementAmendment.changes_summary` (`Text`) — `backend/app/models/partner_collaboration.py:628`
- [ ] `AlarmSystemIntegration.arm_delay_seconds` (`Integer`) — `backend/app/models/security_integration.py:223`
- [ ] `AlarmSystemIntegration.disarm_code` (`String`) — `backend/app/models/security_integration.py:224`
- [ ] `AllClearAnnouncement.announced_via_app` (`Boolean`) — `backend/app/models/threat_response.py:391`
- [ ] `AllClearAnnouncement.announced_via_email` (`Boolean`) — `backend/app/models/threat_response.py:389`
- [ ] `AllClearAnnouncement.announced_via_intercom` (`Boolean`) — `backend/app/models/threat_response.py:388`
- [ ] `AllClearAnnouncement.announced_via_sms` (`Boolean`) — `backend/app/models/threat_response.py:390`
- [ ] `AllClearAnnouncement.patrons_notified_count` (`Integer`) — `backend/app/models/threat_response.py:395`
- [ ] `AllClearAnnouncement.staff_confirmed` (`Integer`) — `backend/app/models/threat_response.py:394`
- [ ] `AnnualReport.avg_hold_wait_days` (`Numeric`) — `backend/app/models/annual_report.py:99`
- [ ] `AnnualReport.avg_reference_duration_minutes` (`Numeric`) — `backend/app/models/annual_report.py:219`
- [ ] `AnnualReport.bookmobile_hours_per_week` (`Integer`) — `backend/app/models/annual_report.py:204`
- [ ] `AnnualReport.calculation_notes` (`Text`) — `backend/app/models/annual_report.py:309`
- [ ] `AnnualReport.checkout_growth_percent` (`Numeric`) — `backend/app/models/annual_report.py:288`
- [ ] `AnnualReport.electronic_resources_cost` (`Numeric`) — `backend/app/models/annual_report.py:150`
- [ ] `AnnualReport.excel_file_path` (`String`) — `backend/app/models/annual_report.py:313`
- [ ] `AnnualReport.expenditure_by_category` (`JSONB`) — `backend/app/models/annual_report.py:245`
- [ ] `AnnualReport.facility_amenities` (`JSONB`) — `backend/app/models/annual_report.py:207`
- [ ] `AnnualReport.facility_expenditure` (`Numeric`) — `backend/app/models/annual_report.py:252`
- [ ] `AnnualReport.has_bookmobile` (`Boolean`) — `backend/app/models/annual_report.py:203`
- [ ] `AnnualReport.last_modified_by_id` (`Integer`) — `backend/app/models/annual_report.py:321`
- [ ] `AnnualReport.library_technician_fte` (`Numeric`) — `backend/app/models/annual_report.py:264`
- [ ] `AnnualReport.library_type` (`String`) — `backend/app/models/annual_report.py:62`
- [ ] `AnnualReport.other_expenditure` (`Numeric`) — `backend/app/models/annual_report.py:253`
- [ ] `AnnualReport.other_staff_fte` (`Numeric`) — `backend/app/models/annual_report.py:265`
- [ ] `AnnualReport.patron_growth_percent` (`Numeric`) — `backend/app/models/annual_report.py:289`
- [ ] `AnnualReport.patrons_by_type` (`JSONB`) — `backend/app/models/annual_report.py:128`
- [ ] `AnnualReport.personnel_expenditure` (`Numeric`) — `backend/app/models/annual_report.py:249`
- [ ] `AnnualReport.prior_year_total_expenditure` (`Numeric`) — `backend/app/models/annual_report.py:285`
- [ ] `AnnualReport.program_attendance_by_audience` (`JSONB`) — `backend/app/models/annual_report.py:167`
- [ ] `AnnualReport.program_growth_percent` (`Numeric`) — `backend/app/models/annual_report.py:291`
- [ ] `AnnualReport.programs_by_audience` (`JSONB`) — `backend/app/models/annual_report.py:163`
- [ ] `AnnualReport.public_computer_sessions_per_year` (`Integer`) — `backend/app/models/annual_report.py:225`
- [ ] `AnnualReport.revenue_by_source` (`JSONB`) — `backend/app/models/annual_report.py:241`
- [ ] `AnnualReport.revenue_per_capita` (`Numeric`) — `backend/app/models/annual_report.py:257`
- [ ] `AnnualReport.staff_by_role` (`JSONB`) — `backend/app/models/annual_report.py:269`
- [ ] `AnnualReport.state_specific_fields` (`JSONB`) — `backend/app/models/annual_report.py:298`
- [ ] `AnnualReport.state_submission_reference` (`String`) — `backend/app/models/annual_report.py:82`
- [ ] `AnnualReport.submission_feedback` (`Text`) — `backend/app/models/annual_report.py:84`
- [ ] `AnnualReport.technology_equipment` (`JSONB`) — `backend/app/models/annual_report.py:230`
- [ ] `AnnualReport.technology_expenditure` (`Numeric`) — `backend/app/models/annual_report.py:251`
- [ ] `AnnualReport.total_hours_open_per_week` (`Integer`) — `backend/app/models/annual_report.py:196`
- [ ] `AnnualReport.unduplicated_service_population` (`Integer`) — `backend/app/models/annual_report.py:276`
- [ ] `AnnualReport.validated_by_id` (`Integer`) — `backend/app/models/annual_report.py:78`
- [ ] `AnnualReport.visit_growth_percent` (`Numeric`) — `backend/app/models/annual_report.py:290`
- [ ] `AnnualReport.xml_file_path` (`String`) — `backend/app/models/annual_report.py:314`
- [ ] `AnnualReportHistory.annual_report_id` (`Integer`) — `backend/app/models/annual_report.py:378`
- [ ] `AnnualReportValidationRule.depends_on_field` (`String`) — `backend/app/models/annual_report.py:359`
- [ ] `AnnualReportValidationRule.depends_on_operator` (`String`) — `backend/app/models/annual_report.py:360`
- [ ] `AnnualReportValidationRule.depends_on_value` (`String`) — `backend/app/models/annual_report.py:361`
- [ ] `AnnualReportValidationRule.rule_value` (`String`) — `backend/app/models/annual_report.py:355`
- [ ] `AppreciationRecord.certificate_title` (`String`) — `backend/app/models/volunteer.py:931`
- [ ] `AppreciationRecord.gift_description` (`Text`) — `backend/app/models/volunteer.py:930`
- [ ] `AppreciationRecord.occasion_date` (`Date`) — `backend/app/models/volunteer.py:918`
- [ ] `AppreciationRecord.public_announcement_date` (`Date`) — `backend/app/models/volunteer.py:927`
- [ ] `Assessment.certificate_eligible` (`Boolean`) — `backend/app/models/learning_platform_enhanced.py:424`
- [ ] `Assessment.randomize_questions` (`Boolean`) — `backend/app/models/learning_platform_enhanced.py:414`
- [ ] `Assessment.resources_allowed` (`JSONB`) — `backend/app/models/learning_platform_enhanced.py:428`
- [ ] `Assessment.show_correct_answers` (`Boolean`) — `backend/app/models/learning_platform_enhanced.py:415`
- [ ] `AssessmentAttempt.attempt_number` (`Integer`) — `backend/app/models/learning_platform_enhanced.py:492`
- [ ] `AssessmentAttempt.graded_at` (`DateTime`) — `backend/app/models/learning_platform_enhanced.py:513`
- [ ] `AssessmentAttempt.graded_by_id` (`Integer`) — `backend/app/models/learning_platform_enhanced.py:512`
- [ ] `AttendanceCheckIn.checked_in_by_id` (`Integer`) — `backend/app/models/attendance.py:202`
- [ ] `AttendanceCheckIn.survey_completed_at` (`DateTime`) — `backend/app/models/attendance.py:230`
- [ ] `AuditReadinessChecklist.audit_end_date` (`Date`) — `backend/app/models/compliance_tracking.py:752`
- [ ] `AuditReadinessChecklist.audit_findings` (`Text`) — `backend/app/models/compliance_tracking.py:756`
- [ ] `AuditReadinessChecklist.audit_report_file` (`String`) — `backend/app/models/compliance_tracking.py:757`
- [ ] `AuditReadinessChecklist.audit_start_date` (`Date`) — `backend/app/models/compliance_tracking.py:751`
- [ ] `AuditReadinessChecklist.auditor_company` (`String`) — `backend/app/models/compliance_tracking.py:750`
- [ ] `AuditReadinessChecklist.auditor_name` (`String`) — `backend/app/models/compliance_tracking.py:749`
- [ ] `AuditReadinessChecklist.checklist_created_date` (`Date`) — `backend/app/models/compliance_tracking.py:728`
- [ ] `AuditReadinessChecklist.follow_up_complete` (`Boolean`) — `backend/app/models/compliance_tracking.py:761`
- [ ] `AuditReadinessChecklist.follow_up_items` (`JSONB`) — `backend/app/models/compliance_tracking.py:760`
- [ ] `AuditReadinessChecklist.items_in_progress` (`Integer`) — `backend/app/models/compliance_tracking.py:736`
- [ ] `AuditReadinessChecklist.items_not_ready` (`Integer`) — `backend/app/models/compliance_tracking.py:737`
- [ ] `AuditReadinessChecklist.resources_allocated` (`Boolean`) — `backend/app/models/compliance_tracking.py:746`
- [ ] `AuditReadinessChecklist.staff_informed` (`Boolean`) — `backend/app/models/compliance_tracking.py:745`
- [ ] `AuthorityLink.cache_expires_at` (`DateTime`) — `backend/app/models/bibframe.py:666`
- [ ] `AutoGeneratedQuestion.discussion_guide_id` (`Integer`) — `backend/app/models/book_club.py:205`
- [ ] `AvailabilityPreference.max_hours_per_session` (`Integer`) — `backend/app/models/volunteer.py:459`
- [ ] `AvailabilityPreference.max_travel_distance_miles` (`Integer`) — `backend/app/models/volunteer.py:465`
- [ ] `AvailabilityPreference.min_hours_per_session` (`Float`) — `backend/app/models/volunteer.py:460`
- [ ] `AvailabilityPreference.preferred_locations` (`ARRAY`) — `backend/app/models/volunteer.py:463`
- [ ] `AvailabilityPreference.prefers_flexible_shifts` (`Boolean`) — `backend/app/models/volunteer.py:469`
- [ ] `AvailabilityPreference.prefers_recurring_shifts` (`Boolean`) — `backend/app/models/volunteer.py:468`
- [ ] `AvailabilityPreference.willing_to_travel` (`Boolean`) — `backend/app/models/volunteer.py:464`
- [ ] `BackgroundCheck.clearance_notes` (`Text`) — `backend/app/models/volunteer.py:341`
- [ ] `Badge.color_hex` (`String`) — `backend/app/models/learning_platform_enhanced.py:537`
- [ ] `BatchProcessingSession.abandon_reason` (`Text`) — `backend/app/models/task_batching.py:172`
- [ ] `BatchProcessingSession.extra_data` (`JSON`) — `backend/app/models/task_batching.py:175`
- [ ] `BatchProcessingSession.was_abandoned` (`Boolean`) — `backend/app/models/task_batching.py:171`
- [ ] `BoardDecisionLink.decision_summary` (`Text`) — `backend/app/models/strategic.py:275`
- [ ] `BoardDecisionLink.decision_type` (`String`) — `backend/app/models/strategic.py:274`
- [ ] `BoardDecisionLink.meeting_reference` (`String`) — `backend/app/models/strategic.py:271`
- [ ] `BoardDecisionLink.minutes_url` (`String`) — `backend/app/models/strategic.py:279`
- [ ] `BoardDocument.is_confidential` (`Boolean`) — `backend/app/models/board/document.py:52`
- [ ] `BoardDocument.is_current_version` (`Boolean`) — `backend/app/models/board/document.py:44`
- [ ] `BoardDocument.previous_version_id` (`Integer`) — `backend/app/models/board/document.py:45`
- [ ] `BoardMeeting.minutes_approved_by_id` (`Integer`) — `backend/app/models/board/meeting.py:47`
- [ ] `BoardMeeting.minutes_approved_date` (`DateTime`) — `backend/app/models/board/meeting.py:46`
- [ ] `BoardMeetingBrief.action_items_pending` (`ARRAY`) — `backend/app/models/board/brief.py:28`
- [ ] `BoardMeetingBrief.agenda_highlights` (`ARRAY`) — `backend/app/models/board/brief.py:26`
- [ ] `BoardMeetingBrief.ai_model_used` (`String`) — `backend/app/models/board/brief.py:32`
- [ ] `BoardMeetingBrief.key_documents` (`JSONB`) — `backend/app/models/board/brief.py:29`
- [ ] `BoardMinutes.prepared_at` (`DateTime`) — `backend/app/models/board/minutes.py:53`
- [ ] `BoardMinutes.prepared_by_id` (`Integer`) — `backend/app/models/board/minutes.py:52`
- [ ] `BoardMinutes.recording_duration_minutes` (`String`) — `backend/app/models/board/minutes.py:47`
- [ ] `BoardReport.last_updated_by` (`Integer`) — `backend/app/models/board/report.py:81`
- [ ] `BoundaryEscalation.decision_date` (`DateTime`) — `backend/app/models/patron_boundaries.py:276`
- [ ] `BoundaryEscalation.escalated_by_id` (`Integer`) — `backend/app/models/patron_boundaries.py:273`
- [ ] `BoundaryEscalation.requires_further_escalation` (`Boolean`) — `backend/app/models/patron_boundaries.py:280`
- [ ] `BoundaryPolicy.appeal_procedure` (`Text`) — `backend/app/models/patron_boundaries.py:208`
- [ ] `BoundaryPolicy.applies_to_boundary_types` (`JSON`) — `backend/app/models/patron_boundaries.py:206`
- [ ] `BoundaryPolicy.escalation_procedure` (`Text`) — `backend/app/models/patron_boundaries.py:207`
- [ ] `BoundaryPolicy.policy_code` (`String`) — `backend/app/models/patron_boundaries.py:202`
- [ ] `BoundaryPolicy.policy_text` (`Text`) — `backend/app/models/patron_boundaries.py:203`
- [ ] `BoundaryPolicy.requires_board_approval` (`Boolean`) — `backend/app/models/patron_boundaries.py:212`
- [ ] `BoundaryPolicy.requires_director_approval` (`Boolean`) — `backend/app/models/patron_boundaries.py:211`
- [ ] `BoundaryTemplate.follow_up_actions` (`JSON`) — `backend/app/models/patron_boundaries.py:178`
- [ ] `BoundaryTemplate.script_content` (`Text`) — `backend/app/models/patron_boundaries.py:173`
- [ ] `BoundaryTemplate.tone_guidance` (`String`) — `backend/app/models/patron_boundaries.py:177`
- [ ] `BranchSettings.hold_shelf_warning_threshold` (`Integer`) — `backend/app/models/multi_branch.py:542`
- [ ] `BudgetAllocation.allocation_date` (`DateTime`) — `backend/app/models/strategic.py:522`
- [ ] `BudgetAllocation.authorized_by_id` (`Integer`) — `backend/app/models/strategic.py:530`
- [ ] `BudgetItem.account_code` (`String`) — `backend/app/models/strategic.py:496`
- [ ] `BudgetItem.budgeted_amount` (`Numeric`) — `backend/app/models/strategic.py:490`
- [ ] `BudgetTransaction.receipt_url` (`String`) — `backend/app/models/strategic.py:562`
- [ ] `BuildingClosure.board_notified` (`Boolean`) — `backend/app/models/emergency_operations.py:375`
- [ ] `BuildingClosure.emergency_alert_issued` (`Boolean`) — `backend/app/models/emergency_operations.py:387`
- [ ] `BuildingClosure.public_message` (`Text`) — `backend/app/models/emergency_operations.py:380`
- [ ] `BuildingClosure.services_unavailable` (`JSON`) — `backend/app/models/emergency_operations.py:391`
- [ ] `BuildingClosure.social_media_posted` (`Boolean`) — `backend/app/models/emergency_operations.py:386`
- [ ] `BuildingClosure.staff_message` (`Text`) — `backend/app/models/emergency_operations.py:379`
- [ ] `BuildingClosure.volunteers_notified` (`Boolean`) — `backend/app/models/emergency_operations.py:374`
- [ ] `BuildingClosure.website_update` (`Text`) — `backend/app/models/emergency_operations.py:381`
- [ ] `BundleDistribution.distributed_at` (`DateTime`) — `backend/app/models/reading.py:534`
- [ ] `BundleDistribution.family_feedback` (`Text`) — `backend/app/models/reading.py:539`
- [ ] `CIPACompliance.authorized_staff_can_bypass` (`Boolean`) — `backend/app/models/compliance_tracking.py:239`
- [ ] `CIPACompliance.blocking_filter_active` (`Boolean`) — `backend/app/models/compliance_tracking.py:217`
- [ ] `CIPACompliance.content_blocks` (`ARRAY`) — `backend/app/models/compliance_tracking.py:219`
- [ ] `CIPACompliance.educational_exemptions_allowed` (`Boolean`) — `backend/app/models/compliance_tracking.py:238`
- [ ] `CIPACompliance.internet_use_policy` (`String`) — `backend/app/models/compliance_tracking.py:222`
- [ ] `CIPACompliance.last_check_date` (`Date`) — `backend/app/models/compliance_tracking.py:242`
- [ ] `CIPACompliance.minor_notification_provided` (`Boolean`) — `backend/app/models/compliance_tracking.py:234`
- [ ] `CIPACompliance.monitor_activity` (`Boolean`) — `backend/app/models/compliance_tracking.py:227`
- [ ] `CIPACompliance.monitor_behavior` (`Boolean`) — `backend/app/models/compliance_tracking.py:228`
- [ ] `CIPACompliance.monitor_email` (`Boolean`) — `backend/app/models/compliance_tracking.py:229`
- [ ] `CIPACompliance.monitoring_software_active` (`Boolean`) — `backend/app/models/compliance_tracking.py:218`
- [ ] `CIPACompliance.parent_notification_provided` (`Boolean`) — `backend/app/models/compliance_tracking.py:235`
- [ ] `CIPACompliance.policy_approved_by` (`String`) — `backend/app/models/compliance_tracking.py:224`
- [ ] `CIPACompliance.staff_trained_on_policy` (`Boolean`) — `backend/app/models/compliance_tracking.py:232`
- [ ] `CIPACompliance.staff_training_date` (`Date`) — `backend/app/models/compliance_tracking.py:233`
- [ ] `CIPACompliance.written_policy_effective_date` (`Date`) — `backend/app/models/compliance_tracking.py:223`
- [ ] `CIPAComplianceReport.bypass_requests_approved` (`Integer`) — `backend/app/models/cipa_compliance.py:334`
- [ ] `CIPAComplianceReport.bypass_requests_revoked` (`Integer`) — `backend/app/models/cipa_compliance.py:335`
- [ ] `CIPAComplianceReport.filter_blocks_minors` (`Integer`) — `backend/app/models/cipa_compliance.py:339`
- [ ] `CIPAComplianceReport.filter_blocks_total` (`Integer`) — `backend/app/models/cipa_compliance.py:338`
- [ ] `CIPAComplianceReport.report_file_path` (`String`) — `backend/app/models/cipa_compliance.py:349`
- [ ] `COPPACompliance.collect_personal_data_from_minors` (`Boolean`) — `backend/app/models/compliance_tracking.py:278`
- [ ] `COPPACompliance.coppa_compliant_policy` (`String`) — `backend/app/models/compliance_tracking.py:273`
- [ ] `COPPACompliance.data_security_audit_date` (`Date`) — `backend/app/models/compliance_tracking.py:294`
- [ ] `COPPACompliance.ftc_notification_required` (`Boolean`) — `backend/app/models/compliance_tracking.py:299`
- [ ] `COPPACompliance.ftc_notification_sent_date` (`Date`) — `backend/app/models/compliance_tracking.py:300`
- [ ] `COPPACompliance.incident_response_plan` (`String`) — `backend/app/models/compliance_tracking.py:296`
- [ ] `COPPACompliance.minor_data_is_encrypted` (`Boolean`) — `backend/app/models/compliance_tracking.py:280`
- [ ] `COPPACompliance.minor_data_retention_months` (`Integer`) — `backend/app/models/compliance_tracking.py:281`
- [ ] `COPPACompliance.next_security_audit_due` (`Date`) — `backend/app/models/compliance_tracking.py:295`
- [ ] `COPPACompliance.parental_consent_process` (`Text`) — `backend/app/models/compliance_tracking.py:275`
- [ ] `COPPACompliance.parents_can_delete_data` (`Boolean`) — `backend/app/models/compliance_tracking.py:285`
- [ ] `COPPACompliance.parents_can_opt_out` (`Boolean`) — `backend/app/models/compliance_tracking.py:286`
- [ ] `COPPACompliance.parents_can_review_data` (`Boolean`) — `backend/app/models/compliance_tracking.py:284`
- [ ] `COPPACompliance.privacy_policy_for_minors` (`String`) — `backend/app/models/compliance_tracking.py:274`
- [ ] `COPPACompliance.staff_trained_on_coppa` (`Boolean`) — `backend/app/models/compliance_tracking.py:289`
- [ ] `COPPACompliance.staff_training_date` (`Date`) — `backend/app/models/compliance_tracking.py:290`
- [ ] `CameraRecording.camera_system_id` (`Integer`) — `backend/app/models/security_integration.py:122`
- [ ] `CameraRecording.file_size_mb` (`Float`) — `backend/app/models/security_integration.py:137`
- [ ] `CameraSystem.angle` (`String`) — `backend/app/models/security_integration.py:100`
- [ ] `CameraSystem.recording_enabled` (`Boolean`) — `backend/app/models/security_integration.py:104`
- [ ] `CameraSystem.recording_storage` (`String`) — `backend/app/models/security_integration.py:105`
- [ ] `CannabisLibraryCatalogLink.relevance_type` (`String`) — `backend/app/models/cannabis_strain.py:1265`
- [ ] `CascadeContactNotification.attempt_number` (`Integer`) — `backend/app/models/emergency_operations.py:314`
- [ ] `CascadeContactNotification.contact_response` (`Text`) — `backend/app/models/emergency_operations.py:320`
- [ ] `CascadeContactNotification.contacted_at` (`DateTime`) — `backend/app/models/emergency_operations.py:315`
- [ ] `CascadeContactNotification.escalate_to_next_contact` (`Boolean`) — `backend/app/models/emergency_operations.py:325`
- [ ] `CascadeContactNotification.execution_log_id` (`Integer`) — `backend/app/models/emergency_operations.py:307`
- [ ] `CascadeContactNotification.method_used` (`String`) — `backend/app/models/emergency_operations.py:316`
- [ ] `CascadeContactNotification.next_escalation_time` (`DateTime`) — `backend/app/models/emergency_operations.py:324`
- [ ] `CascadeContactNotification.response_status` (`String`) — `backend/app/models/emergency_operations.py:317`
- [ ] `CascadeExecutionLog.execution_summary` (`JSON`) — `backend/app/models/emergency_operations.py:294`
- [ ] `CitizenshipResource.custom_metadata` (`JSONB`) — `backend/app/models/immigrant_services.py:173`
- [ ] `ClaimsReturnedDispute.witnesses_contacted` (`JSONB`) — `backend/app/models/lost_damaged.py:329`
- [ ] `CoSponsoredProgram.partner_contributions` (`JSONB`) — `backend/app/models/partner_collaboration.py:340`
- [ ] `CoSponsoredProgram.partner_leads` (`JSONB`) — `backend/app/models/partner_collaboration.py:344`
- [ ] `CoSponsoredProgram.program_manager_id` (`Integer`) — `backend/app/models/partner_collaboration.py:343`
- [ ] `CollectionRecoveryProject.actual_completion` (`DateTime`) — `backend/app/models/emergency_operations.py:495`
- [ ] `CollectionRecoveryProject.assessment_procedure` (`Text`) — `backend/app/models/emergency_operations.py:505`
- [ ] `CollectionRecoveryProject.documentation_location` (`String`) — `backend/app/models/emergency_operations.py:512`
- [ ] `CollectionRecoveryProject.estimated_completion` (`DateTime`) — `backend/app/models/emergency_operations.py:494`
- [ ] `CollectionRecoveryProject.has_photos` (`Boolean`) — `backend/app/models/emergency_operations.py:510`
- [ ] `CollectionRecoveryProject.has_video` (`Boolean`) — `backend/app/models/emergency_operations.py:511`
- [ ] `CollectionRecoveryProject.project_start` (`DateTime`) — `backend/app/models/emergency_operations.py:493`
- [ ] `CollectionRecoveryProject.reintegration_plan` (`Text`) — `backend/app/models/emergency_operations.py:507`
- [ ] `CollectionRecoveryProject.treatment_procedures` (`Text`) — `backend/app/models/emergency_operations.py:506`
- [ ] `CollegeApplicationSupport.college_counselor_email` (`String`) — `backend/app/models/teen_volunteer.py:644`
- [ ] `CollegeApplicationSupport.college_counselor_name` (`String`) — `backend/app/models/teen_volunteer.py:643`
- [ ] `CollegeApplicationSupport.community_service_essay_started` (`Boolean`) — `backend/app/models/teen_volunteer.py:629`
- [ ] `CollegeApplicationSupport.essay_feedback_date` (`DateTime`) — `backend/app/models/teen_volunteer.py:631`
- [ ] `CollegeApplicationSupport.letter_of_recommendation_date` (`DateTime`) — `backend/app/models/teen_volunteer.py:618`
- [ ] `CollegeApplicationSupport.letter_of_recommendation_written_by_id` (`Integer`) — `backend/app/models/teen_volunteer.py:619`
- [ ] `CollegeApplicationSupport.total_service_value` (`Float`) — `backend/app/models/teen_volunteer.py:626`
- [ ] `ComicPublisherImprint.founded_year` (`Integer`) — `backend/app/models/comic_cataloging.py:397`
- [ ] `ComicPublisherImprint.imprint_name` (`String`) — `backend/app/models/comic_cataloging.py:391`
- [ ] `ComicPublisherImprint.parent_publisher` (`String`) — `backend/app/models/comic_cataloging.py:392`
- [ ] `CommunityLiaisonContact.custom_metadata` (`JSONB`) — `backend/app/models/immigrant_services.py:469`
- [ ] `CommunityResourceHub.activation_procedures` (`Text`) — `backend/app/models/emergency_operations.py:781`
- [ ] `CommunityResourceHub.emergency_procedures_reviewed` (`Boolean`) — `backend/app/models/emergency_operations.py:768`
- [ ] `CommunityResourceHub.has_charging_stations` (`Boolean`) — `backend/app/models/emergency_operations.py:750`
- [ ] `CommunityResourceHub.has_food_storage` (`Boolean`) — `backend/app/models/emergency_operations.py:748`
- [ ] `CommunityResourceHub.has_generator_backup` (`Boolean`) — `backend/app/models/emergency_operations.py:745`
- [ ] `CommunityResourceHub.has_internet_connectivity` (`Boolean`) — `backend/app/models/emergency_operations.py:746`
- [ ] `CommunityResourceHub.has_medical_supplies` (`Boolean`) — `backend/app/models/emergency_operations.py:749`
- [ ] `CommunityResourceHub.has_meeting_spaces` (`Boolean`) — `backend/app/models/emergency_operations.py:751`
- [ ] `CommunityResourceHub.has_water_supply` (`Boolean`) — `backend/app/models/emergency_operations.py:747`
- [ ] `CommunityResourceHub.required_staff_count` (`Integer`) — `backend/app/models/emergency_operations.py:754`
- [ ] `CommunityResourceHub.resource_inventory` (`Text`) — `backend/app/models/emergency_operations.py:782`
- [ ] `CommunityResourceHub.resources_available` (`JSON`) — `backend/app/models/emergency_operations.py:777`
- [ ] `CommunityResourceHub.staff_assignments` (`JSON`) — `backend/app/models/emergency_operations.py:783`
- [ ] `CommunityResourceHub.supplies_consumption_rate` (`String`) — `backend/app/models/emergency_operations.py:788`
- [ ] `ComplianceAlert.review_cycle_id` (`Integer`) — `backend/app/models/legal_compliance.py:775`
- [ ] `ComplianceDashboardConfig.alert_priorities` (`JSON`) — `backend/app/models/state_compliance.py:653`
- [ ] `ComplianceDashboardMetric.documents_expiring_soon` (`Integer`) — `backend/app/models/legal_compliance.py:708`
- [ ] `ComplianceDashboardMetric.overdue_reviews` (`Integer`) — `backend/app/models/legal_compliance.py:720`
- [ ] `ComplianceDeadlineAlert.escalated_to` (`String`) — `backend/app/models/compliance_tracking.py:806`
- [ ] `ComplianceDeadlineAlert.escalation_date` (`Date`) — `backend/app/models/compliance_tracking.py:807`
- [ ] `ComplianceDeadlineAlert.final_alert_sent` (`Boolean`) — `backend/app/models/compliance_tracking.py:798`
- [ ] `ComplianceDeadlineAlert.recipient_ids` (`ARRAY`) — `backend/app/models/compliance_tracking.py:801`
- [ ] `ComplianceDeadlineAlert.reminder_alerts_sent` (`Integer`) — `backend/app/models/compliance_tracking.py:796`
- [ ] `ComplianceIncident.containment_actions` (`JSONB`) — `backend/app/models/unified_compliance_audit.py:619`
- [ ] `ComplianceIncident.discovery_method` (`String`) — `backend/app/models/unified_compliance_audit.py:587`
- [ ] `ComplianceIncident.evidence_files` (`JSONB`) — `backend/app/models/unified_compliance_audit.py:642`
- [ ] `ComplianceIncident.incident_commander_id` (`Integer`) — `backend/app/models/unified_compliance_audit.py:607`
- [ ] `ComplianceIncident.notification_recipients` (`JSONB`) — `backend/app/models/unified_compliance_audit.py:635`
- [ ] `ComplianceIncident.notification_sent_at` (`DateTime`) — `backend/app/models/unified_compliance_audit.py:634`
- [ ] `ComplianceIncident.policy_changes_needed` (`JSONB`) — `backend/app/models/unified_compliance_audit.py:639`
- [ ] `ComplianceIncident.preventive_measures` (`JSONB`) — `backend/app/models/unified_compliance_audit.py:628`
- [ ] `ComplianceIncident.remediation_actions` (`JSONB`) — `backend/app/models/unified_compliance_audit.py:627`
- [ ] `ComplianceReport.report_file_path` (`String`) — `backend/app/models/unified_compliance_audit.py:811`
- [ ] `ComplianceViolation.affected_data_categories` (`ARRAY`) — `backend/app/models/unified_compliance_audit.py:432`
- [ ] `ComplianceViolation.affected_users_count` (`Integer`) — `backend/app/models/unified_compliance_audit.py:430`
- [ ] `ComplianceViolation.detection_method` (`String`) — `backend/app/models/unified_compliance_audit.py:425`
- [ ] `ComplianceViolation.regulatory_notification_date` (`Date`) — `backend/app/models/unified_compliance_audit.py:448`
- [ ] `ComplianceViolation.regulatory_notification_required` (`Boolean`) — `backend/app/models/unified_compliance_audit.py:446`
- [ ] `ComplianceViolation.regulatory_notification_sent` (`Boolean`) — `backend/app/models/unified_compliance_audit.py:447`
- [ ] `Computer.last_maintenance_at` (`DateTime`) — `backend/app/models/computer.py:126`
- [ ] `Computer.maintenance_notes` (`Text`) — `backend/app/models/computer.py:127`
- [ ] `Computer.print_balance_required` (`Boolean`) — `backend/app/models/computer.py:108`
- [ ] `ComputerReservation.expiration_sent_at` (`DateTime`) — `backend/app/models/computer.py:213`
- [ ] `ComputerSession.active_bypass_id` (`Integer`) — `backend/app/models/cipa_compliance.py:248`
- [ ] `ComputerSession.terminated_by_id` (`Integer`) — `backend/app/models/cipa_compliance.py:267`
- [ ] `ComputerSystemLog.system_metadata` (`JSONB`) — `backend/app/models/computer.py:534`
- [ ] `ConsentRecord.recorded_by_staff_id` (`Integer`) — `backend/app/models/privacy_ledger.py:146`
- [ ] `ConsortiumBilling.reference_ids` (`JSON`) — `backend/app/models/multi_branch.py:979`
- [ ] `ContentReport.resolution_action` (`String`) — `backend/app/models/cannabis_strain.py:1416`
- [ ] `ConversationCircle.custom_metadata` (`JSONB`) — `backend/app/models/immigrant_services.py:272`
- [ ] `ConversationCircleParticipant.join_date` (`Date`) — `backend/app/models/immigrant_services.py:314`
- [ ] `ConversationCircleSession.session_time` (`String`) — `backend/app/models/immigrant_services.py:291`
- [ ] `ConversationCircleSession.was_held` (`Boolean`) — `backend/app/models/immigrant_services.py:295`
- [ ] `CourseAnalytics.active_enrollments` (`Integer`) — `backend/app/models/learning_platform_enhanced.py:732`
- [ ] `CourseAnalytics.average_completion_days` (`Float`) — `backend/app/models/learning_platform_enhanced.py:737`
- [ ] `CourseAnalytics.average_quiz_score` (`Float`) — `backend/app/models/learning_platform_enhanced.py:746`
- [ ] `CourseAnalytics.average_time_per_user` (`Float`) — `backend/app/models/learning_platform_enhanced.py:741`
- [ ] `CourseAnalytics.module_stats` (`JSONB`) — `backend/app/models/learning_platform_enhanced.py:754`
- [ ] `CourseAnalytics.new_enrollments` (`Integer`) — `backend/app/models/learning_platform_enhanced.py:731`
- [ ] `CourseAnalytics.user_segments` (`JSONB`) — `backend/app/models/learning_platform_enhanced.py:755`
- [ ] `CrossFormatDiscovery.total_popularity_score` (`Integer`) — `backend/app/models/work_relationships.py:224`
- [ ] `CulturalProgram.custom_metadata` (`JSONB`) — `backend/app/models/immigrant_services.py:352`
- [ ] `CulturalProgramRegistration.dietary_restrictions` (`Text`) — `backend/app/models/immigrant_services.py:374`
- [ ] `CulturalProgramRegistration.party_size` (`Integer`) — `backend/app/models/immigrant_services.py:373`
- [ ] `CulturalProgramRegistration.registration_date` (`Date`) — `backend/app/models/immigrant_services.py:372`
- [ ] `DNAProfile.gedcom_file_url` (`String`) — `backend/app/models/genealogy_research.py:664`
- [ ] `DNAProfile.raw_data_file_url` (`String`) — `backend/app/models/genealogy_research.py:663`
- [ ] `DamagedItem.claim_amount` (`Float`) — `backend/app/models/emergency_operations.py:566`
- [ ] `DamagedItem.damage_photo_url` (`String`) — `backend/app/models/emergency_operations.py:544`
- [ ] `DamagedItem.date_recovered` (`DateTime`) — `backend/app/models/emergency_operations.py:561`
- [ ] `DamagedItem.included_in_claim` (`Boolean`) — `backend/app/models/emergency_operations.py:565`
- [ ] `DashboardWidget.data_source_ids` (`JSONB`) — `backend/app/models/strategic.py:784`
- [ ] `DashboardWidget.data_source_type` (`String`) — `backend/app/models/strategic.py:783`
- [ ] `DashboardWidget.position_x` (`Integer`) — `backend/app/models/strategic.py:790`
- [ ] `DashboardWidget.position_y` (`Integer`) — `backend/app/models/strategic.py:791`
- [ ] `DashboardWidget.widget_type` (`String`) — `backend/app/models/strategic.py:780`
- [ ] `DataCorrectionLog.requested_by_user_id` (`Integer`) — `backend/app/models/privacy_ledger.py:283`
- [ ] `DataSharingLog.shared_by_staff_id` (`Integer`) — `backend/app/models/privacy_ledger.py:220`
- [ ] `DatabaseAccessLog.ip_hash` (`String`) — `backend/app/models/database_subscription.py:420`
- [ ] `DeadlineCalculation.calendar_event_id` (`String`) — `backend/app/models/legal/taxonomy.py:278`
- [ ] `DeadlineCalculation.reminder_sent_dates` (`JSONB`) — `backend/app/models/legal/taxonomy.py:275`
- [ ] `DeadlineRule.exception_notes` (`Text`) — `backend/app/models/legal/taxonomy.py:230`
- [ ] `DeadlineRule.extension_rules` (`JSONB`) — `backend/app/models/legal/taxonomy.py:229`
- [ ] `DeadlineRule.warning_days` (`JSONB`) — `backend/app/models/legal/taxonomy.py:236`
- [ ] `DiscussionGuide.book_club_meeting_id` (`Integer`) — `backend/app/models/book_club.py:163`
- [ ] `DocumentReview.review_cycle_id` (`Integer`) — `backend/app/models/legal_compliance.py:637`
- [ ] `DocumentReviewCycle.last_reminder_date` (`Date`) — `backend/app/models/legal_compliance.py:607`
- [ ] `DocumentVersion.changes_from_previous` (`JSONB`) — `backend/app/models/legal_compliance.py:312`
- [ ] `DoorLock.is_accessible` (`Boolean`) — `backend/app/models/security_integration.py:163`
- [ ] `DoorLock.lock_name` (`String`) — `backend/app/models/security_integration.py:157`
- [ ] `DoorLock.unlock_on_alert` (`Boolean`) — `backend/app/models/security_integration.py:169`
- [ ] `DoorLockEvent.action_reason` (`String`) — `backend/app/models/security_integration.py:189`
- [ ] `DoorLockEvent.door_lock_id` (`Integer`) — `backend/app/models/security_integration.py:182`
- [ ] `DrugInteractionWarning.consult_pharmacist` (`Boolean`) — `backend/app/models/cannabis_strain.py:523`
- [ ] `DrugInteractionWarning.consult_physician` (`Boolean`) — `backend/app/models/cannabis_strain.py:524`
- [ ] `DrugInteractionWarning.interaction_description` (`Text`) — `backend/app/models/cannabis_strain.py:518`
- [ ] `DrugInteractionWarning.interaction_severity` (`String`) — `backend/app/models/cannabis_strain.py:517`
- [ ] `DrugInteractionWarning.research_references` (`JSONB`) — `backend/app/models/cannabis_strain.py:527`
- [ ] `EODSession.backup_error_message` (`Text`) — `backend/app/models/end_of_day.py:153`
- [ ] `EODSession.security_checks` (`JSON`) — `backend/app/models/end_of_day.py:156`
- [ ] `EODStatistics.tomorrow_holds_to_process` (`Integer`) — `backend/app/models/end_of_day.py:335`
- [ ] `EODStatistics.total_backup_failures` (`Integer`) — `backend/app/models/end_of_day.py:331`
- [ ] `EODStatistics.total_security_failures` (`Integer`) — `backend/app/models/end_of_day.py:330`
- [ ] `ESLClass.custom_metadata` (`JSONB`) — `backend/app/models/immigrant_services.py:213`
- [ ] `EbookSubmissionReview.ai_analysis` (`JSON`) — `backend/app/models/indie_author.py:338`
- [ ] `EbookSubmissionReview.flagged_content` (`JSON`) — `backend/app/models/indie_author.py:339`
- [ ] `EmergencyContactCascade.include_affected_services` (`Boolean`) — `backend/app/models/emergency_operations.py:212`
- [ ] `EmergencyContactCascade.include_estimated_restoration` (`Boolean`) — `backend/app/models/emergency_operations.py:213`
- [ ] `EmergencyContactCascade.include_interim_procedures` (`Boolean`) — `backend/app/models/emergency_operations.py:214`
- [ ] `EmergencyLight.activate_on_alert` (`Boolean`) — `backend/app/models/security_integration.py:255`
- [ ] `EmergencyLight.light_id` (`String`) — `backend/app/models/security_integration.py:245`
- [ ] `EmergencyLight.light_name` (`String`) — `backend/app/models/security_integration.py:246`
- [ ] `EmergencyLight.strobe_enabled` (`Boolean`) — `backend/app/models/security_integration.py:256`
- [ ] `EmergencyLight.zone` (`String`) — `backend/app/models/security_integration.py:248`
- [ ] `EquipmentCheckout.deposit_collected_at` (`DateTime`) — `backend/app/models/equipment.py:307`
- [ ] `EvacuationEvent.last_confirmed_at` (`DateTime`) — `backend/app/models/threat_response.py:277`
- [ ] `EvacuationEvent.people_evacuated` (`Integer`) — `backend/app/models/threat_response.py:272`
- [ ] `EvacuationEvent.people_sheltering` (`Integer`) — `backend/app/models/threat_response.py:273`
- [ ] `EvacuationRoute.last_tested` (`DateTime`) — `backend/app/models/threat_response.py:209`
- [ ] `EventFlyer.last_printed_at` (`DateTime`) — `backend/app/models/event_marketing.py:353`
- [ ] `ExecutiveDashboard.auto_refresh` (`Boolean`) — `backend/app/models/strategic.py:753`
- [ ] `ExecutiveDashboard.dashboard_type` (`String`) — `backend/app/models/strategic.py:742`
- [ ] `ExecutiveDashboard.last_modified_by_id` (`Integer`) — `backend/app/models/strategic.py:758`
- [ ] `ExecutiveDashboard.layout_config` (`JSONB`) — `backend/app/models/strategic.py:746`
- [ ] `ExecutiveDashboard.refresh_interval_minutes` (`Integer`) — `backend/app/models/strategic.py:754`
- [ ] `ExecutiveDashboard.widget_ids` (`JSONB`) — `backend/app/models/strategic.py:745`
- [ ] `ExecutiveReport.budget_snapshot` (`JSONB`) — `backend/app/models/strategic.py:833`
- [ ] `ExecutiveReport.initiative_snapshot` (`JSONB`) — `backend/app/models/strategic.py:832`
- [ ] `ExecutiveReport.key_findings` (`JSONB`) — `backend/app/models/strategic.py:824`
- [ ] `ExecutiveReport.kpi_snapshot` (`JSONB`) — `backend/app/models/strategic.py:831`
- [ ] `ExecutiveReport.report_sections` (`JSONB`) — `backend/app/models/strategic.py:828`
- [ ] `ExecutiveReport.risk_snapshot` (`JSONB`) — `backend/app/models/strategic.py:834`
- [ ] `ExecutiveReport.supporting_docs` (`JSONB`) — `backend/app/models/strategic.py:845`
- [ ] `ExportJob.estimated_completion_at` (`DateTime`) — `backend/app/models/indie_analytics.py:468`
- [ ] `ExportJob.result_file_path` (`String`) — `backend/app/models/indie_analytics.py:471`
- [ ] `ExportJob.result_file_size` (`Integer`) — `backend/app/models/indie_analytics.py:472`
- [ ] `ExpungementEligibility.process_description` (`Text`) — `backend/app/models/legal/resources.py:167`
- [ ] `ExpungementEligibility.waiting_period_from` (`String`) — `backend/app/models/legal/resources.py:155`
- [ ] `FAQAnalytics.seasonal` (`Boolean`) — `backend/app/models/knowledge_base.py:444`
- [ ] `FAQAnalytics.signage_priority` (`Integer`) — `backend/app/models/knowledge_base.py:453`
- [ ] `FAQChatbotConversation.chatbot_response` (`Text`) — `backend/app/models/knowledge_base.py:377`
- [ ] `FAQChatbotConversation.matched_faq_id` (`Integer`) — `backend/app/models/knowledge_base.py:375`
- [ ] `FAQChatbotConversation.matched_pattern_id` (`Integer`) — `backend/app/models/knowledge_base.py:376`
- [ ] `FAQChatbotConversation.question_category` (`String`) — `backend/app/models/knowledge_base.py:372`
- [ ] `FAQChatbotConversation.support_ticket_id` (`Integer`) — `backend/app/models/knowledge_base.py:383`
- [ ] `FAQPattern.pattern_keywords` (`String`) — `backend/app/models/knowledge_base.py:407`
- [ ] `FailedNotificationRecord.recipient_hash` (`String`) — `backend/app/models/notification_failure.py:65`
- [ ] `FailedNotificationRecord.send_params` (`JSON`) — `backend/app/models/notification_failure.py:70`
- [ ] `FeeWaiverEligibility.denial_appeal_process` (`Text`) — `backend/app/models/legal/forms.py:486`
- [ ] `FeeWaiverEligibility.fpl_percentage` (`Integer`) — `backend/app/models/legal/forms.py:462`
- [ ] `FeeWaiverEligibility.partial_waiver_notes` (`Text`) — `backend/app/models/legal/forms.py:479`
- [ ] `FeeWaiverEligibility.payment_plan_notes` (`Text`) — `backend/app/models/legal/forms.py:483`
- [ ] `FinePolicy.applies_on_holidays` (`Boolean`) — `backend/app/models/fine.py:270`
- [ ] `FinePolicy.applies_on_weekends` (`Boolean`) — `backend/app/models/fine.py:269`
- [ ] `FlagAnalysisResult.content_flag_id` (`Integer`) — `backend/app/models/content_flag.py:125`
- [ ] `FocusTimeBlock.batch_notifications` (`Boolean`) — `backend/app/models/focus_time.py:95`
- [ ] `FocusTimeBlock.recurrence_parent_id` (`Integer`) — `backend/app/models/focus_time.py:89`
- [ ] `FocusTimeOverride.escalation_notes` (`Text`) — `backend/app/models/focus_time.py:168`
- [ ] `FocusTimeOverride.overridden_by_id` (`Integer`) — `backend/app/models/focus_time.py:158`
- [ ] `FocusTimeSettings.batch_notification_interval_minutes` (`Integer`) — `backend/app/models/focus_time.py:246`
- [ ] `FocusTimeSettings.notification_reminder_minutes` (`Integer`) — `backend/app/models/focus_time.py:245`
- [ ] `FocusTimeTracking.interruption_count` (`Integer`) — `backend/app/models/focus_time.py:196`
- [ ] `FocusTimeTracking.interruption_details` (`JSON`) — `backend/app/models/focus_time.py:197`
- [ ] `FocusTimeTracking.optimal_time_of_day` (`String`) — `backend/app/models/focus_time.py:211`
- [ ] `FocusTimeTracking.productivity_rating` (`Integer`) — `backend/app/models/focus_time.py:206`
- [ ] `FocusTimeTracking.self_assessment_notes` (`Text`) — `backend/app/models/focus_time.py:207`
- [ ] `FocusTimeTracking.tasks_planned` (`Integer`) — `backend/app/models/focus_time.py:202`
- [ ] `FocusTimeTracking.work_completed_percentage` (`Float`) — `backend/app/models/focus_time.py:200`
- [ ] `FocusTimeTracking.would_schedule_again` (`Boolean`) — `backend/app/models/focus_time.py:210`
- [ ] `FormCompletionSession.help_requested` (`Boolean`) — `backend/app/models/legal/forms.py:300`
- [ ] `FormCompletionSession.help_type` (`String`) — `backend/app/models/legal/forms.py:301`
- [ ] `FormCompletionSession.last_activity_at` (`DateTime`) — `backend/app/models/legal/forms.py:282`
- [ ] `FormFinderQuestion.validation_rules` (`JSONB`) — `backend/app/models/legal/forms.py:400`
- [ ] `FormFinderRule.packet_ids` (`JSONB`) — `backend/app/models/legal/forms.py:427`
- [ ] `GenealogyDocument.document_date_normalized` (`Date`) — `backend/app/models/genealogy_research.py:426`
- [ ] `GenealogyPerson.birth_date_normalized` (`Date`) — `backend/app/models/genealogy_research.py:293`
- [ ] `GenealogyPerson.death_date_normalized` (`Date`) — `backend/app/models/genealogy_research.py:299`
- [ ] `GenealogyPerson.death_place_lat` (`Float`) — `backend/app/models/genealogy_research.py:301`
- [ ] `GenealogyPerson.death_place_lng` (`Float`) — `backend/app/models/genealogy_research.py:302`
- [ ] `HVACControl.emergency_temperature_celsius` (`Float`) — `backend/app/models/security_integration.py:311`
- [ ] `HVACControl.smoke_detection_threshold` (`Float`) — `backend/app/models/security_integration.py:307`
- [ ] `ImpactStory.custom_metadata` (`JSONB`) — `backend/app/models/immigrant_services.py:652`
- [ ] `IndieEbook.last_overlay_at` (`DateTime`) — `backend/app/models/indie_author.py:277`
- [ ] `IndieEbook.last_overlay_source` (`String`) — `backend/app/models/indie_author.py:276`
- [ ] `IndieEbook.overlay_history` (`JSON`) — `backend/app/models/indie_author.py:278`
- [ ] `InitiativeMilestone.deliverables` (`JSONB`) — `backend/app/models/strategic.py:252`
- [ ] `InitiativeMilestone.dependencies` (`JSONB`) — `backend/app/models/strategic.py:245`
- [ ] `InsuranceDocumentation.claim_approved_date` (`DateTime`) — `backend/app/models/emergency_operations.py:611`
- [ ] `InsuranceDocumentation.claim_deadline` (`DateTime`) — `backend/app/models/emergency_operations.py:626`
- [ ] `InsuranceDocumentation.claim_submitted_date` (`DateTime`) — `backend/app/models/emergency_operations.py:609`
- [ ] `InsuranceDocumentation.claims_file_location` (`String`) — `backend/app/models/emergency_operations.py:623`
- [ ] `InsuranceDocumentation.documents_location` (`String`) — `backend/app/models/emergency_operations.py:622`
- [ ] `InsuranceDocumentation.expected_resolution_date` (`DateTime`) — `backend/app/models/emergency_operations.py:627`
- [ ] `InsuranceDocumentation.has_expert_assessment` (`Boolean`) — `backend/app/models/emergency_operations.py:619`
- [ ] `InsuranceDocumentation.has_incident_report` (`Boolean`) — `backend/app/models/emergency_operations.py:614`
- [ ] `InsuranceDocumentation.has_inventory_list` (`Boolean`) — `backend/app/models/emergency_operations.py:616`
- [ ] `InsuranceDocumentation.has_photos` (`Boolean`) — `backend/app/models/emergency_operations.py:615`
- [ ] `InsuranceDocumentation.has_receipts` (`Boolean`) — `backend/app/models/emergency_operations.py:618`
- [ ] `InsuranceDocumentation.has_repair_estimates` (`Boolean`) — `backend/app/models/emergency_operations.py:617`
- [ ] `InsurancePolicy.auto_renews` (`Boolean`) — `backend/app/models/compliance_tracking.py:452`
- [ ] `InsurancePolicy.broker_contact` (`String`) — `backend/app/models/compliance_tracking.py:472`
- [ ] `InsurancePolicy.broker_name` (`String`) — `backend/app/models/compliance_tracking.py:471`
- [ ] `InsurancePolicy.certificate_of_insurance` (`String`) — `backend/app/models/compliance_tracking.py:464`
- [ ] `InsurancePolicy.claims_filed` (`Integer`) — `backend/app/models/compliance_tracking.py:458`
- [ ] `InsurancePolicy.claims_notes` (`Text`) — `backend/app/models/compliance_tracking.py:460`
- [ ] `InsurancePolicy.coverage_amount` (`Float`) — `backend/app/models/compliance_tracking.py:443`
- [ ] `InsurancePolicy.deductible` (`Float`) — `backend/app/models/compliance_tracking.py:444`
- [ ] `InsurancePolicy.endorsements` (`JSONB`) — `backend/app/models/compliance_tracking.py:467`
- [ ] `InsurancePolicy.new_renewal_date` (`Date`) — `backend/app/models/compliance_tracking.py:455`
- [ ] `InsurancePolicy.recent_claim_date` (`Date`) — `backend/app/models/compliance_tracking.py:459`
- [ ] `InsurancePolicy.renewal_pending` (`Boolean`) — `backend/app/models/compliance_tracking.py:453`
- [ ] `InsurancePolicy.renewal_quote_received` (`Boolean`) — `backend/app/models/compliance_tracking.py:454`
- [ ] `InsurancePolicy.renewal_reminder_days_before` (`Integer`) — `backend/app/models/compliance_tracking.py:449`
- [ ] `InterestCategory.bisac_codes` (`JSON`) — `backend/app/models/marketing.py:225`
- [ ] `ItemCopy.handling_instructions` (`Text`) — `backend/app/models/inventory.py:96`
- [ ] `ItemCopy.is_fragile` (`Boolean`) — `backend/app/models/inventory.py:90`
- [ ] `JobAlertThreshold.alert_cooldown_minutes` (`Integer`) — `backend/app/models/job_failure.py:206`
- [ ] `JobAlertThreshold.critical_consecutive_failures` (`Integer`) — `backend/app/models/job_failure.py:200`
- [ ] `JobAlertThreshold.critical_error_rate` (`Float`) — `backend/app/models/job_failure.py:196`
- [ ] `JobAlertThreshold.error_rate_window_hours` (`Integer`) — `backend/app/models/job_failure.py:203`
- [ ] `JobAlertThreshold.warning_consecutive_failures` (`Integer`) — `backend/app/models/job_failure.py:199`
- [ ] `JobAlertThreshold.warning_error_rate` (`Float`) — `backend/app/models/job_failure.py:195`
- [ ] `JobExecutionLog.was_misfire` (`Boolean`) — `backend/app/models/job_failure.py:158`
- [ ] `JointGrantOpportunity.award_letter_url` (`String`) — `backend/app/models/partner_collaboration.py:691`
- [ ] `JointGrantOpportunity.budget_details` (`JSONB`) — `backend/app/models/partner_collaboration.py:682`
- [ ] `JointGrantOpportunity.grant_lead_id` (`Integer`) — `backend/app/models/partner_collaboration.py:685`
- [ ] `JointGrantOpportunity.library_requesting` (`Boolean`) — `backend/app/models/partner_collaboration.py:671`
- [ ] `JointGrantOpportunity.partner_leads` (`JSONB`) — `backend/app/models/partner_collaboration.py:686`
- [ ] `JourneyAlert.metrics_snapshot` (`JSON`) — `backend/app/models/journey_instrumentation.py:210`
- [ ] `JourneyDropOff.expected_next_stage` (`String`) — `backend/app/models/journey_instrumentation.py:149`
- [ ] `JourneyDropOff.last_completed_stage` (`String`) — `backend/app/models/journey_instrumentation.py:148`
- [ ] `JourneyDropOff.reason_code` (`String`) — `backend/app/models/journey_instrumentation.py:164`
- [ ] `JourneyDropOff.stages_completed` (`Integer`) — `backend/app/models/journey_instrumentation.py:150`
- [ ] `JourneyDropOff.time_at_last_stage_ms` (`Integer`) — `backend/app/models/journey_instrumentation.py:155`
- [ ] `JourneyDropOff.time_in_journey_ms` (`Integer`) — `backend/app/models/journey_instrumentation.py:154`
- [ ] `JourneyDropOff.total_stages` (`Integer`) — `backend/app/models/journey_instrumentation.py:151`
- [ ] `JourneyEvent.browser_type` (`String`) — `backend/app/models/journey_instrumentation.py:61`
- [ ] `JourneyEvent.event_sequence` (`Integer`) — `backend/app/models/journey_instrumentation.py:49`
- [ ] `JourneyEvent.time_since_journey_start_ms` (`Integer`) — `backend/app/models/journey_instrumentation.py:54`
- [ ] `JourneyEvent.time_since_previous_event_ms` (`Integer`) — `backend/app/models/journey_instrumentation.py:55`
- [ ] `JourneyMetrics.abandonment_count` (`Integer`) — `backend/app/models/journey_instrumentation.py:121`
- [ ] `JourneyMetrics.error_event_count` (`Integer`) — `backend/app/models/journey_instrumentation.py:116`
- [ ] `JourneyMetrics.metric_hour` (`Integer`) — `backend/app/models/journey_instrumentation.py:91`
- [ ] `JourneyMetrics.metric_time` (`DateTime`) — `backend/app/models/journey_instrumentation.py:89`
- [ ] `JourneyMetrics.stage_event_count` (`Integer`) — `backend/app/models/journey_instrumentation.py:106`
- [ ] `KPIAlert.threshold_violated` (`String`) — `backend/app/models/strategic.py:413`
- [ ] `KPIDashboard.allowed_roles` (`JSONB`) — `backend/app/models/strategic.py:387`
- [ ] `KPIDashboard.kpi_ids` (`JSONB`) — `backend/app/models/strategic.py:381`
- [ ] `KPIDashboard.layout` (`JSONB`) — `backend/app/models/strategic.py:382`
- [ ] `KPIDashboard.refresh_interval` (`Integer`) — `backend/app/models/strategic.py:383`
- [ ] `KPIValue.data_quality_score` (`Integer`) — `backend/app/models/strategic.py:358`
- [ ] `KnowYourRightsGuide.is_sensitive` (`Boolean`) — `backend/app/models/legal/taxonomy.py:353`
- [ ] `KnowYourRightsGuide.sensitivity_warning` (`Text`) — `backend/app/models/legal/taxonomy.py:354`
- [ ] `KnowledgeEntry.entry_metadata` (`JSON`) — `backend/app/models/knowledge_base.py:52`
- [ ] `LawEnforcementRequest.original_request_document_id` (`String`) — `backend/app/models/law_enforcement_request.py:184`
- [ ] `LawEnforcementRequest.response_document_id` (`String`) — `backend/app/models/law_enforcement_request.py:185`
- [ ] `LeaderboardHistory.snapshot_time` (`DateTime`) — `backend/app/models/reading.py:1236`
- [ ] `LearningObjective.progress_notes` (`JSONB`) — `backend/app/models/learning_platform_enhanced.py:246`
- [ ] `LearningPathRecommendation.skill_gaps` (`JSONB`) — `backend/app/models/learning_platform_enhanced.py:646`
- [ ] `LegalClinicRegistration.feedback_submitted_at` (`DateTime`) — `backend/app/models/legal/providers.py:262`
- [ ] `LegalComplianceRequirement.compliance_officer_id` (`Integer`) — `backend/app/models/legal_compliance.py:375`
- [ ] `LegalContentFeedback.staff_reviewed_by_id` (`Integer`) — `backend/app/models/legal/taxonomy.py:411`
- [ ] `LegalDocument.parent_document_id` (`Integer`) — `backend/app/models/legal_compliance.py:240`
- [ ] `LegalDocument.supersedes_document_id` (`Integer`) — `backend/app/models/legal_compliance.py:235`
- [ ] `LegalFormLinkCheck.http_status` (`Integer`) — `backend/app/models/legal/forms.py:518`
- [ ] `LegalSearchLog.filters_used` (`JSONB`) — `backend/app/models/legal/taxonomy.py:526`
- [ ] `LegalSearchLog.result_clicked` (`Boolean`) — `backend/app/models/legal/taxonomy.py:522`
- [ ] `Lesson.audio_narration_url` (`String`) — `backend/app/models/learning.py:126`
- [ ] `Lesson.preferred_break_interval` (`Integer`) — `backend/app/models/learning.py:127`
- [ ] `Lesson.visual_aid_url` (`String`) — `backend/app/models/learning.py:125`
- [ ] `LessonProgress.variants_viewed` (`JSONB`) — `backend/app/models/learning.py:236`
- [ ] `LiabilityIncident.claim_filed` (`Boolean`) — `backend/app/models/compliance_tracking.py:509`
- [ ] `LiabilityIncident.claim_filed_date` (`Date`) — `backend/app/models/compliance_tracking.py:511`
- [ ] `LiabilityIncident.claim_status` (`String`) — `backend/app/models/compliance_tracking.py:512`
- [ ] `LiabilityIncident.follow_up_actions` (`ARRAY`) — `backend/app/models/compliance_tracking.py:524`
- [ ] `LiabilityIncident.follow_up_complete` (`Boolean`) — `backend/app/models/compliance_tracking.py:525`
- [ ] `LiabilityIncident.incident_photos` (`JSONB`) — `backend/app/models/compliance_tracking.py:515`
- [ ] `LiabilityIncident.incident_report_file` (`String`) — `backend/app/models/compliance_tracking.py:516`
- [ ] `LiabilityIncident.incident_reported_date` (`Date`) — `backend/app/models/compliance_tracking.py:504`
- [ ] `LiabilityIncident.involved_person_email` (`String`) — `backend/app/models/compliance_tracking.py:499`
- [ ] `LiabilityIncident.involved_person_name` (`String`) — `backend/app/models/compliance_tracking.py:498`
- [ ] `LiabilityIncident.involved_person_phone` (`String`) — `backend/app/models/compliance_tracking.py:500`
- [ ] `LiabilityIncident.report_number` (`String`) — `backend/app/models/compliance_tracking.py:506`
- [ ] `LiabilityIncident.reported_to` (`String`) — `backend/app/models/compliance_tracking.py:505`
- [ ] `LiabilityIncident.witness_names` (`ARRAY`) — `backend/app/models/compliance_tracking.py:501`
- [ ] `LibraryAgent.available_hours` (`JSONB`) — `backend/app/models/ai_agents.py:72`
- [ ] `LibraryAgent.out_of_scope_message` (`Text`) — `backend/app/models/ai_agents.py:68`
- [ ] `LibraryAgent.typical_responses` (`JSONB`) — `backend/app/models/ai_agents.py:58`
- [ ] `LinkHealthConfig.auto_disable_broken_links` (`Boolean`) — `backend/app/models/link_health.py:214`
- [ ] `LinkHealthSummary.alert_acknowledged_by` (`Integer`) — `backend/app/models/link_health.py:170`
- [ ] `LinkHealthSummary.check_interval_minutes` (`Integer`) — `backend/app/models/link_health.py:178`
- [ ] `LinkHealthSummary.first_checked_at` (`DateTime`) — `backend/app/models/link_health.py:173`
- [ ] `LiteracyAccessRequest.access_duration` (`String`) — `backend/app/models/literacy_confidentiality.py:250`
- [ ] `LiteracyAccessRequest.access_expires_at` (`DateTime`) — `backend/app/models/literacy_confidentiality.py:260`
- [ ] `LiteracyAccessRequest.access_reason` (`Text`) — `backend/app/models/literacy_confidentiality.py:249`
- [ ] `LiteracyAccessRequest.data_accessed_date` (`DateTime`) — `backend/app/models/literacy_confidentiality.py:259`
- [ ] `LiteracyAssessmentRecord.recommended_next_level` (`SQLEnum`) — `backend/app/models/literacy_learner.py:240`
- [ ] `LiteracyAuditLog.access_purpose` (`String`) — `backend/app/models/literacy_confidentiality.py:91`
- [ ] `LiteracyAuditLog.access_reason` (`String`) — `backend/app/models/literacy_confidentiality.py:90`
- [ ] `LiteracyCelebration.achievement_date` (`DateTime`) — `backend/app/models/literacy_learner.py:351`
- [ ] `LiteracyCelebration.celebration_notes` (`Text`) — `backend/app/models/literacy_learner.py:353`
- [ ] `LiteracyCelebration.celebration_type` (`String`) — `backend/app/models/literacy_learner.py:352`
- [ ] `LiteracyCelebration.recognition_method` (`String`) — `backend/app/models/literacy_learner.py:354`
- [ ] `LiteracyConfidentialityMask.access_level_required` (`String`) — `backend/app/models/literacy_confidentiality.py:180`
- [ ] `LiteracyConfidentialityMask.is_masked` (`Boolean`) — `backend/app/models/literacy_confidentiality.py:179`
- [ ] `LiteracyConfidentialityMask.mask_reason` (`String`) — `backend/app/models/literacy_confidentiality.py:181`
- [ ] `LiteracyConsentRecord.consent_document_url` (`Text`) — `backend/app/models/literacy_confidentiality.py:145`
- [ ] `LiteracyDataAccessPolicy.accessible_assessment_fields` (`JSON`) — `backend/app/models/literacy_confidentiality.py:213`
- [ ] `LiteracyDataAccessPolicy.accessible_confidential_fields` (`JSON`) — `backend/app/models/literacy_confidentiality.py:215`
- [ ] `LiteracyDataAccessPolicy.accessible_learner_fields` (`JSON`) — `backend/app/models/literacy_confidentiality.py:212`
- [ ] `LiteracyDataAccessPolicy.accessible_session_fields` (`JSON`) — `backend/app/models/literacy_confidentiality.py:214`
- [ ] `LiteracyDataAccessPolicy.applicable_role` (`String`) — `backend/app/models/literacy_confidentiality.py:208`
- [ ] `LiteracyDataAccessPolicy.audit_log_required` (`Boolean`) — `backend/app/models/literacy_confidentiality.py:220`
- [ ] `LiteracyDataAccessPolicy.can_export_data` (`Boolean`) — `backend/app/models/literacy_confidentiality.py:221`
- [ ] `LiteracyDataAccessPolicy.can_share_with_partners` (`Boolean`) — `backend/app/models/literacy_confidentiality.py:222`
- [ ] `LiteracyDataAccessPolicy.requires_consent` (`Boolean`) — `backend/app/models/literacy_confidentiality.py:218`
- [ ] `LiteracyImpactMetrics.average_hours_per_learner` (`Numeric`) — `backend/app/models/literacy_outcomes.py:151`
- [ ] `LiteracyImpactMetrics.average_improvement` (`Numeric`) — `backend/app/models/literacy_outcomes.py:161`
- [ ] `LiteracyImpactMetrics.avg_learner_age` (`Integer`) — `backend/app/models/literacy_outcomes.py:167`
- [ ] `LiteracyImpactMetrics.certifications_earned` (`Integer`) — `backend/app/models/literacy_outcomes.py:158`
- [ ] `LiteracyImpactMetrics.college_acceptances` (`Integer`) — `backend/app/models/literacy_outcomes.py:157`
- [ ] `LiteracyImpactMetrics.data_quality_notes` (`Text`) — `backend/app/models/literacy_outcomes.py:173`
- [ ] `LiteracyImpactMetrics.percent_esl` (`Numeric`) — `backend/app/models/literacy_outcomes.py:169`
- [ ] `LiteracyImpactMetrics.percent_first_generation` (`Numeric`) — `backend/app/models/literacy_outcomes.py:168`
- [ ] `LiteracyImpactMetrics.total_sessions_offered` (`Integer`) — `backend/app/models/literacy_outcomes.py:148`
- [ ] `LiteracyLearner.family_literacy_notes` (`Text`) — `backend/app/models/literacy_learner.py:119`
- [ ] `LiteracyLearnerReferral.learner_completed_partner_program` (`Boolean`) — `backend/app/models/literacy_partnerships.py:200`
- [ ] `LiteracyLearnerReferral.partner_confirmation_received` (`Boolean`) — `backend/app/models/literacy_partnerships.py:197`
- [ ] `LiteracyLearnerReferral.partner_notes` (`Text`) — `backend/app/models/literacy_partnerships.py:202`
- [ ] `LiteracyLearnerReferral.program_link_id` (`Integer`) — `backend/app/models/literacy_partnerships.py:181`
- [ ] `LiteracyOutcome.certification_issuer` (`String`) — `backend/app/models/literacy_outcomes.py:99`
- [ ] `LiteracyOutcome.education_expected_completion` (`Date`) — `backend/app/models/literacy_outcomes.py:95`
- [ ] `LiteracyOutcome.education_program` (`String`) — `backend/app/models/literacy_outcomes.py:94`
- [ ] `LiteracyOutcome.employment_start_date` (`Date`) — `backend/app/models/literacy_outcomes.py:90`
- [ ] `LiteracyOutcome.ged_subject_scores` (`Text`) — `backend/app/models/literacy_outcomes.py:85`
- [ ] `LiteracyOutcome.outcome_category` (`SQLEnum`) — `backend/app/models/literacy_outcomes.py:75`
- [ ] `LiteracyPartnershipProgramLink.data_sharing_allowed` (`Boolean`) — `backend/app/models/literacy_partnerships.py:148`
- [ ] `LiteracyPartnershipProgramLink.data_sharing_type` (`String`) — `backend/app/models/literacy_partnerships.py:149`
- [ ] `LiteracyPartnershipProgramLink.partnership_type` (`SQLEnum`) — `backend/app/models/literacy_partnerships.py:139`
- [ ] `LiteracyPartnershipProgramLink.shared_resources` (`Text`) — `backend/app/models/literacy_partnerships.py:150`
- [ ] `LiteracyProgress.assessment_completed` (`Boolean`) — `backend/app/models/literacy_learner.py:388`
- [ ] `LiteracyProgress.new_level_achieved` (`Boolean`) — `backend/app/models/literacy_learner.py:389`
- [ ] `LiteracyProgress.next_level_readiness` (`Numeric`) — `backend/app/models/literacy_learner.py:394`
- [ ] `LiteracyProgress.sessions_missed` (`Integer`) — `backend/app/models/literacy_learner.py:380`
- [ ] `LiteracyProgress.sessions_scheduled` (`Integer`) — `backend/app/models/literacy_learner.py:378`
- [ ] `LiteracyProgress.skills_improved` (`Text`) — `backend/app/models/literacy_learner.py:393`
- [ ] `LiteracyResource.digital_file_url` (`Text`) — `backend/app/models/literacy_resources.py:136`
- [ ] `LiteracyResource.estimated_reading_level` (`Integer`) — `backend/app/models/literacy_resources.py:130`
- [ ] `LiteracyResource.learner_reviews` (`Integer`) — `backend/app/models/literacy_resources.py:143`
- [ ] `LiteracyResource.library_copy_id` (`Integer`) — `backend/app/models/literacy_resources.py:137`
- [ ] `LiteracyResource.url_type` (`String`) — `backend/app/models/literacy_resources.py:134`
- [ ] `LiteracyResourceRecommendation.learner_rating` (`Integer`) — `backend/app/models/literacy_resources.py:190`
- [ ] `LiteracyResourceRecommendation.order_rank` (`Integer`) — `backend/app/models/literacy_resources.py:183`
- [ ] `LiteracyResourceRecommendation.recommendation_score` (`Numeric`) — `backend/app/models/literacy_resources.py:180`
- [ ] `LiteracyResourceRecommendation.recommended_date` (`DateTime`) — `backend/app/models/literacy_resources.py:179`
- [ ] `LiteracyResourceRecommendation.was_accessed` (`Boolean`) — `backend/app/models/literacy_resources.py:187`
- [ ] `LiteracyResourceRecommendation.was_borrowed` (`Boolean`) — `backend/app/models/literacy_resources.py:188`
- [ ] `LiteracySessionLog.actual_end` (`DateTime`) — `backend/app/models/literacy_matching.py:193`
- [ ] `LiteracySessionLog.actual_start` (`DateTime`) — `backend/app/models/literacy_matching.py:192`
- [ ] `LiteracySessionLog.learner_present` (`Boolean`) — `backend/app/models/literacy_matching.py:202`
- [ ] `LiteracySessionLog.tutor_present` (`Boolean`) — `backend/app/models/literacy_matching.py:203`
- [ ] `LiteracySessionNotes.behavioral_notes` (`Text`) — `backend/app/models/literacy_matching.py:260`
- [ ] `LiteracySessionNotes.concerns` (`Text`) — `backend/app/models/literacy_matching.py:268`
- [ ] `LiteracySessionNotes.homework_from_previous` (`Text`) — `backend/app/models/literacy_matching.py:254`
- [ ] `LiteracySessionNotes.learner_mood` (`String`) — `backend/app/models/literacy_matching.py:258`
- [ ] `LiteracySessionNotes.next_lesson_focus` (`Text`) — `backend/app/models/literacy_matching.py:255`
- [ ] `LiteracySessionNotes.progress_notes` (`Text`) — `backend/app/models/literacy_matching.py:250`
- [ ] `LiteracySessionNotes.recommended_adjustments` (`Text`) — `backend/app/models/literacy_matching.py:267`
- [ ] `LiteracySessionNotes.skills_practiced` (`Text`) — `backend/app/models/literacy_matching.py:249`
- [ ] `LiteracySessionSchedule.reschedule_reason` (`String`) — `backend/app/models/literacy_matching.py:164`
- [ ] `LiteracySessionSchedule.rescheduled_from_id` (`Integer`) — `backend/app/models/literacy_matching.py:163`
- [ ] `LiteracySessionSchedule.tutor_confirmed` (`Boolean`) — `backend/app/models/literacy_matching.py:156`
- [ ] `LiteracyTutorMatch.match_notes` (`Text`) — `backend/app/models/literacy_matching.py:106`
- [ ] `LiteracyTutorMatch.tutor_feedback` (`Text`) — `backend/app/models/literacy_matching.py:108`
- [ ] `LiteracyTutorTrainingRecord.certificate_url` (`Text`) — `backend/app/models/literacy_tutor.py:223`
- [ ] `LocalComplianceConfig.accessibility_contact_required` (`Boolean`) — `backend/app/models/state_compliance.py:365`
- [ ] `LocalComplianceConfig.local_ada_accommodations` (`JSON`) — `backend/app/models/state_compliance.py:390`
- [ ] `LocalComplianceConfig.local_children_programs` (`JSON`) — `backend/app/models/state_compliance.py:388`
- [ ] `LocalComplianceConfig.local_library_system` (`String`) — `backend/app/models/state_compliance.py:374`
- [ ] `LocalComplianceConfig.local_privacy_ordinance_url` (`String`) — `backend/app/models/state_compliance.py:349`
- [ ] `LocalComplianceConfig.local_senior_programs` (`JSON`) — `backend/app/models/state_compliance.py:389`
- [ ] `LocalComplianceConfig.local_system_id` (`String`) — `backend/app/models/state_compliance.py:375`
- [ ] `LocalComplianceConfig.non_resident_allowed` (`Boolean`) — `backend/app/models/state_compliance.py:361`
- [ ] `LocalComplianceConfig.non_resident_fee` (`String`) — `backend/app/models/state_compliance.py:360`
- [ ] `MakerspaceCertification.last_renewal_at` (`DateTime`) — `backend/app/models/makerspace.py:339`
- [ ] `MakerspaceWorkshop.parent_workshop_id` (`Integer`) — `backend/app/models/makerspace.py:974`
- [ ] `MarketingCampaign.bounces_count` (`Integer`) — `backend/app/models/marketing.py:440`
- [ ] `MarketingCampaign.campaign_type` (`String`) — `backend/app/models/marketing.py:414`
- [ ] `MarketingCampaign.clicks_count` (`Integer`) — `backend/app/models/marketing.py:438`
- [ ] `MarketingCampaign.mailchimp_campaign_id` (`String`) — `backend/app/models/marketing.py:433`
- [ ] `MarketingCampaign.opens_count` (`Integer`) — `backend/app/models/marketing.py:437`
- [ ] `MarketingCampaign.unsubscribes_count` (`Integer`) — `backend/app/models/marketing.py:439`
- [ ] `MediaResponseProtocol.authorized_spokespersons` (`JSON`) — `backend/app/models/threat_response.py:353`
- [ ] `MediaResponseProtocol.condolence_statement` (`Text`) — `backend/app/models/threat_response.py:350`
- [ ] `MediaResponseProtocol.coordinate_with_agencies` (`JSON`) — `backend/app/models/threat_response.py:358`
- [ ] `MediaResponseProtocol.holding_statement` (`Text`) — `backend/app/models/threat_response.py:348`
- [ ] `MediaResponseProtocol.initial_statement` (`Text`) — `backend/app/models/threat_response.py:347`
- [ ] `MediaResponseProtocol.media_contact_number` (`String`) — `backend/app/models/threat_response.py:354`
- [ ] `MediaResponseProtocol.resolution_statement` (`Text`) — `backend/app/models/threat_response.py:349`
- [ ] `MedicalEmergencyAlert.first_aid_kit_location_id` (`Integer`) — `backend/app/models/emergency_alert.py:101`
- [ ] `MedicalEmergencyAlert.first_responder_staff_ids` (`Text`) — `backend/app/models/emergency_alert.py:98`
- [ ] `MentorshipPairing.paired_by_id` (`Integer`) — `backend/app/models/teen_volunteer.py:557`
- [ ] `ModerationAlert.review_items` (`JSON`) — `backend/app/models/monitoring.py:128`
- [ ] `ModerationAlert.threshold_exceeded` (`String`) — `backend/app/models/monitoring.py:123`
- [ ] `MultilingualResource.custom_metadata` (`JSONB`) — `backend/app/models/immigrant_services.py:500`
- [ ] `NewsletterSubscription.consent_ip_address` (`String`) — `backend/app/models/marketing.py:136`
- [ ] `NotificationMetrics.timeout_count` (`Integer`) — `backend/app/models/notification_failure.py:133`
- [ ] `NotificationMetrics.window_start` (`DateTime`) — `backend/app/models/notification_failure.py:127`
- [ ] `NotificationPreferences.board_action_item_reminder_days` (`Integer`) — `backend/app/models/notification.py:264`
- [ ] `NotificationPreferences.board_meeting_reminder_days` (`Integer`) — `backend/app/models/notification.py:262`
- [ ] `NotificationPreferences.board_vote_reminder_hours` (`Integer`) — `backend/app/models/notification.py:263`
- [ ] `NotificationPreferences.email_board_action_item_assigned` (`Boolean`) — `backend/app/models/notification.py:254`
- [ ] `NotificationPreferences.email_board_action_item_due` (`Boolean`) — `backend/app/models/notification.py:253`
- [ ] `NotificationPreferences.email_board_agenda_published` (`Boolean`) — `backend/app/models/notification.py:249`
- [ ] `NotificationPreferences.email_board_comment_period_alerts` (`Boolean`) — `backend/app/models/notification.py:257`
- [ ] `NotificationPreferences.email_board_committee_appointment` (`Boolean`) — `backend/app/models/notification.py:258`
- [ ] `NotificationPreferences.email_board_committee_meeting` (`Boolean`) — `backend/app/models/notification.py:259`
- [ ] `NotificationPreferences.email_board_document_published` (`Boolean`) — `backend/app/models/notification.py:255`
- [ ] `NotificationPreferences.email_board_meeting_scheduled` (`Boolean`) — `backend/app/models/notification.py:248`
- [ ] `NotificationPreferences.email_board_motion_updates` (`Boolean`) — `backend/app/models/notification.py:251`
- [ ] `NotificationPreferences.email_board_public_comment_received` (`Boolean`) — `backend/app/models/notification.py:256`
- [ ] `NotificationPreferences.email_board_resolution_adopted` (`Boolean`) — `backend/app/models/notification.py:252`
- [ ] `NotificationPreferences.email_board_vote_reminder` (`Boolean`) — `backend/app/models/notification.py:250`
- [ ] `NotificationPreferences.email_review_response` (`Boolean`) — `backend/app/models/notification.py:245`
- [ ] `NotificationPreferences.email_training_certificate` (`Boolean`) — `backend/app/models/notification.py:215`
- [ ] `NotificationPreferences.email_training_course_completed` (`Boolean`) — `backend/app/models/notification.py:213`
- [ ] `NotificationPreferences.email_training_milestone` (`Boolean`) — `backend/app/models/notification.py:214`
- [ ] `NotificationPreferences.email_training_new_content` (`Boolean`) — `backend/app/models/notification.py:217`
- [ ] `NotificationPreferences.email_training_new_course` (`Boolean`) — `backend/app/models/notification.py:212`
- [ ] `NotificationPreferences.email_training_skill_assessment` (`Boolean`) — `backend/app/models/notification.py:218`
- [ ] `NotificationPreferences.email_training_streak_reminder` (`Boolean`) — `backend/app/models/notification.py:216`
- [ ] `NotificationPreferences.email_training_weekly_digest` (`Boolean`) — `backend/app/models/notification.py:219`
- [ ] `NotificationPreferences.staff_daily_alert_days` (`JSON`) — `backend/app/models/notification.py:269`
- [ ] `NotificationPreferences.staff_daily_alert_time` (`String`) — `backend/app/models/notification.py:268`
- [ ] `NotificationPreferences.streak_reminder_days` (`Integer`) — `backend/app/models/notification.py:222`
- [ ] `OfflineMode.enable_hold_bypass` (`Boolean`) — `backend/app/models/emergency_operations.py:61`
- [ ] `OfflineMode.enable_paper_checkout` (`Boolean`) — `backend/app/models/emergency_operations.py:59`
- [ ] `OfflineMode.enable_phone_renewals` (`Boolean`) — `backend/app/models/emergency_operations.py:60`
- [ ] `OfflineMode.is_building_wide` (`Boolean`) — `backend/app/models/emergency_operations.py:56`
- [ ] `OfflineMode.sync_on_restore` (`Boolean`) — `backend/app/models/emergency_operations.py:62`
- [ ] `OfflineModeSession.started_by_id` (`Integer`) — `backend/app/models/system_status.py:261`
- [ ] `OfflineModeSession.sync_completed_at` (`DateTime`) — `backend/app/models/system_status.py:271`
- [ ] `OfflineModeSession.sync_errors` (`JSON`) — `backend/app/models/system_status.py:272`
- [ ] `OfflineModeSession.synced_transactions` (`Integer`) — `backend/app/models/system_status.py:269`
- [ ] `OfflineModeSession.trigger_issue_id` (`Integer`) — `backend/app/models/system_status.py:264`
- [ ] `OperationContactCascade.condition_triggers` (`JSON`) — `backend/app/models/emergency_operations.py:246`
- [ ] `OperationContactCascade.contact_phone_backup` (`String`) — `backend/app/models/emergency_operations.py:242`
- [ ] `OperationContactCascade.escalate_if_no_response` (`Boolean`) — `backend/app/models/emergency_operations.py:251`
- [ ] `OperationContactCascade.escalation_timeout_minutes` (`Integer`) — `backend/app/models/emergency_operations.py:252`
- [ ] `OperationContactCascade.order_index` (`Integer`) — `backend/app/models/emergency_operations.py:261`
- [ ] `OverDriveCheckout.fulfillment_id` (`String`) — `backend/app/models/overdrive.py:105`
- [ ] `OverDriveCirculationStat.holds_by_format` (`JSONB`) — `backend/app/models/overdrive.py:256`
- [ ] `OverDriveCirculationStat.top_checkouts` (`JSONB`) — `backend/app/models/overdrive.py:259`
- [ ] `OverDriveCirculationStat.top_holds` (`JSONB`) — `backend/app/models/overdrive.py:260`
- [ ] `PASystem.announcement_templates` (`JSON`) — `backend/app/models/security_integration.py:279`
- [ ] `PASystem.broadcast_zones` (`JSON`) — `backend/app/models/security_integration.py:283`
- [ ] `PCICompliance.accepts_credit_cards` (`Boolean`) — `backend/app/models/compliance_tracking.py:330`
- [ ] `PCICompliance.antivirus_updated` (`Boolean`) — `backend/app/models/compliance_tracking.py:342`
- [ ] `PCICompliance.assessor_name` (`String`) — `backend/app/models/compliance_tracking.py:350`
- [ ] `PCICompliance.breach_notification_procedures` (`Text`) — `backend/app/models/compliance_tracking.py:359`
- [ ] `PCICompliance.card_data_encrypted` (`Boolean`) — `backend/app/models/compliance_tracking.py:336`
- [ ] `PCICompliance.card_data_tokenized` (`Boolean`) — `backend/app/models/compliance_tracking.py:337`
- [ ] `PCICompliance.certificate_file` (`String`) — `backend/app/models/compliance_tracking.py:355`
- [ ] `PCICompliance.current_certification_expires` (`Date`) — `backend/app/models/compliance_tracking.py:354`
- [ ] `PCICompliance.data_breach_incident_plan` (`String`) — `backend/app/models/compliance_tracking.py:358`
- [ ] `PCICompliance.firewall_in_place` (`Boolean`) — `backend/app/models/compliance_tracking.py:341`
- [ ] `PCICompliance.network_regularly_tested` (`Boolean`) — `backend/app/models/compliance_tracking.py:344`
- [ ] `PCICompliance.never_stores_cvv` (`Boolean`) — `backend/app/models/compliance_tracking.py:338`
- [ ] `PCICompliance.payment_processor_pci_certified` (`Boolean`) — `backend/app/models/compliance_tracking.py:332`
- [ ] `PCICompliance.pci_dss_level` (`Integer`) — `backend/app/models/compliance_tracking.py:353`
- [ ] `PCICompliance.stores_card_data` (`Boolean`) — `backend/app/models/compliance_tracking.py:335`
- [ ] `PCICompliance.strong_passwords_enforced` (`Boolean`) — `backend/app/models/compliance_tracking.py:343`
- [ ] `PCICompliance.uses_payment_processor` (`String`) — `backend/app/models/compliance_tracking.py:331`
- [ ] `PTOConflict.conflict_description` (`Text`) — `backend/app/models/pto.py:278`
- [ ] `PTOConflict.conflict_type` (`String`) — `backend/app/models/pto.py:276`
- [ ] `PTOConflict.conflicting_request_ids` (`String`) — `backend/app/models/pto.py:277`
- [ ] `PTOCoverage.coverage_status` (`String`) — `backend/app/models/pto.py:251`
- [ ] `PTOCoverage.coverage_user_id` (`Integer`) — `backend/app/models/pto.py:248`
- [ ] `PTORecurrence.next_occurrence_date` (`Date`) — `backend/app/models/pto.py:226`
- [ ] `PTORequest.conflict_checked_at` (`DateTime`) — `backend/app/models/pto.py:86`
- [ ] `PTORequest.documentation_url` (`String`) — `backend/app/models/pto.py:65`
- [ ] `PTORequest.has_conflicts` (`Boolean`) — `backend/app/models/pto.py:85`
- [ ] `PTORequest.recurring_parent_id` (`Integer`) — `backend/app/models/pto.py:90`
- [ ] `PanicAlert.alert_metadata` (`JSON`) — `backend/app/models/panic_alert.py:85`
- [ ] `PanicAlertHistory.action_metadata` (`JSON`) — `backend/app/models/panic_alert.py:157`
- [ ] `PaperBackupForm.form_description` (`Text`) — `backend/app/models/emergency_operations.py:94`
- [ ] `PaperBackupForm.print_instructions` (`Text`) — `backend/app/models/emergency_operations.py:100`
- [ ] `PaperBackupSubmission.form_image_backup_url` (`String`) — `backend/app/models/emergency_operations.py:143`
- [ ] `PaperBackupSubmission.form_image_url` (`String`) — `backend/app/models/emergency_operations.py:142`
- [ ] `PaperBackupSubmission.sync_conflict` (`Text`) — `backend/app/models/emergency_operations.py:138`
- [ ] `ParentGuardianConsent.approved_by_signature` (`Text`) — `backend/app/models/teen_volunteer.py:289`
- [ ] `ParentGuardianConsent.consent_declined_date` (`DateTime`) — `backend/app/models/teen_volunteer.py:282`
- [ ] `ParentGuardianConsent.consent_document_url` (`Text`) — `backend/app/models/teen_volunteer.py:280`
- [ ] `ParentGuardianConsent.consent_revoked_date` (`DateTime`) — `backend/app/models/teen_volunteer.py:283`
- [ ] `ParentGuardianConsent.time_restrictions` (`Text`) — `backend/app/models/teen_volunteer.py:301`
- [ ] `PartnerImpactReport.challenges_and_solutions` (`JSONB`) — `backend/app/models/partner_collaboration.py:749`
- [ ] `PartnerImpactReport.cost_savings_generated` (`Float`) — `backend/app/models/partner_collaboration.py:753`
- [ ] `PartnerImpactReport.underserved_population_served` (`Integer`) — `backend/app/models/partner_collaboration.py:740`
- [ ] `PartnerOrganization.custom_metadata` (`JSONB`) — `backend/app/models/immigrant_services.py:612`
- [ ] `PartnerOrganization.partnership_types` (`Text`) — `backend/app/models/literacy_partnerships.py:98`
- [ ] `PartnerRecognition.certificate_url` (`String`) — `backend/app/models/partner_collaboration.py:845`
- [ ] `PartnerRecognition.media_urls` (`JSONB`) — `backend/app/models/partner_collaboration.py:850`
- [ ] `PartnerRecognition.photos_url` (`String`) — `backend/app/models/partner_collaboration.py:857`
- [ ] `PartnerRecognition.presented_by_id` (`Integer`) — `backend/app/models/partner_collaboration.py:841`
- [ ] `PartnershipAgreement.draft_status` (`String`) — `backend/app/models/partner_collaboration.py:584`
- [ ] `PatronAgeVerification.privacy_policy_acknowledged` (`Boolean`) — `backend/app/models/cannabis_strain.py:562`
- [ ] `PatronAgeVerification.terms_acknowledged` (`Boolean`) — `backend/app/models/cannabis_strain.py:560`
- [ ] `PatronBoundary.approved_by_director` (`Boolean`) — `backend/app/models/patron_boundaries.py:81`
- [ ] `PatronBoundary.incident_dates` (`JSON`) — `backend/app/models/patron_boundaries.py:90`
- [ ] `PatronBoundary.rehabilitation_conditions` (`JSON`) — `backend/app/models/patron_boundaries.py:94`
- [ ] `PatronBoundary.rehabilitation_progress` (`Text`) — `backend/app/models/patron_boundaries.py:95`
- [ ] `PatronChatbotContext.escalation_count_today` (`Integer`) — `backend/app/models/knowledge_base.py:512`
- [ ] `PayrollRecord.payroll_system_ref` (`String`) — `backend/app/models/fair_scheduling.py:422`
- [ ] `PhoneVerification.verification_code_hash` (`String`) — `backend/app/models/sms.py:319`
- [ ] `PolicyEnforcementTracking.action_details` (`Text`) — `backend/app/models/legal_compliance.py:931`
- [ ] `PolicyEnforcementTracking.is_confidential` (`Boolean`) — `backend/app/models/legal_compliance.py:944`
- [ ] `PolicyReview.policy_category` (`String`) — `backend/app/models/compliance_tracking.py:665`
- [ ] `PolicyReview.policy_description` (`Text`) — `backend/app/models/compliance_tracking.py:664`
- [ ] `PolicyReview.previous_versions` (`JSONB`) — `backend/app/models/compliance_tracking.py:693`
- [ ] `PolicyReview.requires_board_approval` (`Boolean`) — `backend/app/models/compliance_tracking.py:682`
- [ ] `PolicyReview.review_frequency_months` (`Integer`) — `backend/app/models/compliance_tracking.py:677`
- [ ] `PolicyReview.reviewer_ids` (`ARRAY`) — `backend/app/models/compliance_tracking.py:697`
- [ ] `PolicyReview.revision_deadline` (`Date`) — `backend/app/models/compliance_tracking.py:689`
- [ ] `PolicyReview.revision_notes` (`Text`) — `backend/app/models/compliance_tracking.py:687`
- [ ] `PolicyReview.under_revision` (`Boolean`) — `backend/app/models/compliance_tracking.py:688`
- [ ] `PopularStrainReport.top_educational_content` (`JSONB`) — `backend/app/models/cannabis_strain.py:1496`
- [ ] `PostDisasterAssessment.backup_systems_operational` (`Boolean`) — `backend/app/models/emergency_operations.py:690`
- [ ] `PostDisasterAssessment.circulation_possible` (`Boolean`) — `backend/app/models/emergency_operations.py:695`
- [ ] `PostDisasterAssessment.data_integrity_status` (`String`) — `backend/app/models/emergency_operations.py:691`
- [ ] `PostDisasterAssessment.documentation_notes` (`Text`) — `backend/app/models/emergency_operations.py:706`
- [ ] `PostDisasterAssessment.estimated_income_loss` (`Float`) — `backend/app/models/emergency_operations.py:701`
- [ ] `PostDisasterAssessment.estimated_service_restoration_hours` (`Integer`) — `backend/app/models/emergency_operations.py:696`
- [ ] `PostDisasterAssessment.hazard_severity_level` (`String`) — `backend/app/models/emergency_operations.py:678`
- [ ] `PostDisasterAssessment.immediate_actions_required` (`Text`) — `backend/app/models/emergency_operations.py:710`
- [ ] `PostDisasterAssessment.lead_assessor_id` (`Integer`) — `backend/app/models/emergency_operations.py:716`
- [ ] `PostDisasterAssessment.long_term_recovery_plan` (`Text`) — `backend/app/models/emergency_operations.py:712`
- [ ] `PostDisasterAssessment.materials_affected` (`JSON`) — `backend/app/models/emergency_operations.py:683`
- [ ] `PostDisasterAssessment.mold_extent` (`Text`) — `backend/app/models/emergency_operations.py:685`
- [ ] `PostDisasterAssessment.network_operational` (`Boolean`) — `backend/app/models/emergency_operations.py:689`
- [ ] `PostDisasterAssessment.patron_services_available` (`Boolean`) — `backend/app/models/emergency_operations.py:694`
- [ ] `PostDisasterAssessment.photo_count` (`Integer`) — `backend/app/models/emergency_operations.py:705`
- [ ] `PostDisasterAssessment.photos_location` (`String`) — `backend/app/models/emergency_operations.py:707`
- [ ] `PostDisasterAssessment.roof_damage` (`Text`) — `backend/app/models/emergency_operations.py:672`
- [ ] `PostDisasterAssessment.safety_recommendations` (`Text`) — `backend/app/models/emergency_operations.py:679`
- [ ] `PostDisasterAssessment.servers_operational` (`Boolean`) — `backend/app/models/emergency_operations.py:688`
- [ ] `PostDisasterAssessment.short_term_recovery_plan` (`Text`) — `backend/app/models/emergency_operations.py:711`
- [ ] `PostDisasterAssessment.utilities_status` (`JSON`) — `backend/app/models/emergency_operations.py:674`
- [ ] `PrintJob.paper_size` (`SQLEnum`) — `backend/app/models/print.py:116`
- [ ] `PrintPricing.blackwhite_price_per_page` (`Numeric`) — `backend/app/models/print.py:324`
- [ ] `PrintPricing.bulk_threshold_pages` (`Integer`) — `backend/app/models/print.py:329`
- [ ] `PrintPricing.color_price_per_page` (`Numeric`) — `backend/app/models/print.py:325`
- [ ] `PrintQuota.allow_overage` (`Boolean`) — `backend/app/models/print.py:385`
- [ ] `PrintQuota.enforce_quota` (`Boolean`) — `backend/app/models/print.py:384`
- [ ] `PrintQuota.quota_override_enabled` (`Boolean`) — `backend/app/models/print.py:380`
- [ ] `PrintQuota.quota_override_reason` (`String`) — `backend/app/models/print.py:381`
- [ ] `PrintRefund.print_job_id` (`Integer`) — `backend/app/models/print.py:407`
- [ ] `PrintReleaseStation.pin_expiration_minutes` (`Integer`) — `backend/app/models/print.py:303`
- [ ] `PrintReleaseStation.pin_length` (`Integer`) — `backend/app/models/print.py:302`
- [ ] `PrintReleaseStation.require_payment_before_release` (`Boolean`) — `backend/app/models/print.py:304`
- [ ] `PrintReleaseStation.total_jobs_released` (`Integer`) — `backend/app/models/print.py:307`
- [ ] `PrintReleaseStation.total_payments_collected` (`Numeric`) — `backend/app/models/print.py:308`
- [ ] `Printer.snmp_community` (`String`) — `backend/app/models/print.py:233`
- [ ] `Printer.supports_paper_sizes` (`JSON`) — `backend/app/models/print.py:238`
- [ ] `Printer.total_color_pages` (`Integer`) — `backend/app/models/print.py:255`
- [ ] `PrivacyAlert.is_anomalous` (`Boolean`) — `backend/app/models/monitoring.py:76`
- [ ] `PrivacyAlert.new_visibility_states` (`JSON`) — `backend/app/models/monitoring.py:72`
- [ ] `PrivacyAlert.old_visibility_states` (`JSON`) — `backend/app/models/monitoring.py:71`
- [ ] `Program.attendance_demographics` (`JSON`) — `backend/app/models/program.py:156`
- [ ] `ProgramRegistration.checked_in_by_id` (`Integer`) — `backend/app/models/program.py:238`
- [ ] `ProgramRegistration.demographics_data` (`JSON`) — `backend/app/models/program.py:250`
- [ ] `ProgramRegistration.participant_email` (`String`) — `backend/app/models/program.py:216`
- [ ] `ProgramRegistration.participant_name` (`String`) — `backend/app/models/program.py:215`
- [ ] `ProgramRegistration.participant_phone` (`String`) — `backend/app/models/program.py:217`
- [ ] `ProgramRegistration.resident_status` (`String`) — `backend/app/models/program.py:247`
- [ ] `ProgramSession.co_facilitators` (`JSONB`) — `backend/app/models/partner_collaboration.py:400`
- [ ] `ProgramSession.lead_facilitator_id` (`Integer`) — `backend/app/models/partner_collaboration.py:399`
- [ ] `ProgressCheckpoint.checkpoint_type` (`String`) — `backend/app/models/learning_platform_enhanced.py:338`
- [ ] `ProgressCheckpoint.passing_criteria` (`JSONB`) — `backend/app/models/learning_platform_enhanced.py:345`
- [ ] `PublicComment.attachment_file_path` (`String`) — `backend/app/models/board/public_comment.py:61`
- [ ] `PublicComment.attachment_file_size` (`Integer`) — `backend/app/models/board/public_comment.py:63`
- [ ] `PublicComment.attachment_mime_type` (`String`) — `backend/app/models/board/public_comment.py:62`
- [ ] `PublicRecordsRedaction.redacted_by_id` (`Integer`) — `backend/app/models/public_records_request.py:375`
- [ ] `PublicRecordsRequest.released_documents_path` (`String`) — `backend/app/models/public_records_request.py:240`
- [ ] `PublicRecordsRequest.request_document_id` (`String`) — `backend/app/models/public_records_request.py:238`
- [ ] `PublicRecordsRequest.response_document_id` (`String`) — `backend/app/models/public_records_request.py:239`
- [ ] `ReadingAmbassadorCertification.renewal_eligible_at` (`DateTime`) — `backend/app/models/reading.py:633`
- [ ] `ReadingOrderEventIssue.is_essential` (`Boolean`) — `backend/app/models/comic_cataloging.py:480`
- [ ] `ReadingOrderEventIssue.is_optional` (`Boolean`) — `backend/app/models/comic_cataloging.py:481`
- [ ] `RecognitionAward.awarded_at` (`DateTime`) — `backend/app/models/volunteer.py:779`
- [ ] `RecognitionAward.awarded_by_id` (`Integer`) — `backend/app/models/volunteer.py:780`
- [ ] `RecognitionAward.presentation_details` (`Text`) — `backend/app/models/volunteer.py:784`
- [ ] `RecognitionAward.public_announcement` (`Boolean`) — `backend/app/models/volunteer.py:785`
- [ ] `ReferenceLetter.letter_body` (`Text`) — `backend/app/models/volunteer.py:860`
- [ ] `ReferenceLetter.sent_to_recipient_at` (`DateTime`) — `backend/app/models/volunteer.py:882`
- [ ] `ReferenceLetter.shared_with_volunteer_at` (`DateTime`) — `backend/app/models/volunteer.py:881`
- [ ] `ReferenceLetter.volunteer_roles` (`ARRAY`) — `backend/app/models/volunteer.py:865`
- [ ] `ReferenceLetter.volunteer_total_hours` (`Float`) — `backend/app/models/volunteer.py:863`
- [ ] `ReferenceLetter.volunteer_years_of_service` (`Float`) — `backend/app/models/volunteer.py:864`
- [ ] `RegulationAlert.notification_recipients` (`JSON`) — `backend/app/models/state_compliance.py:524`
- [ ] `RegulationAlert.notification_sent_at` (`DateTime`) — `backend/app/models/state_compliance.py:523`
- [ ] `RegulationMonitor.affects_registration` (`Boolean`) — `backend/app/models/state_compliance.py:471`
- [ ] `RegulationMonitor.affects_reporting` (`Boolean`) — `backend/app/models/state_compliance.py:470`
- [ ] `RegulationMonitor.config_changes_required` (`JSON`) — `backend/app/models/state_compliance.py:486`
- [ ] `RegulationMonitor.enacted_date` (`Date`) — `backend/app/models/state_compliance.py:457`
- [ ] `RegulationMonitor.full_text_url` (`String`) — `backend/app/models/state_compliance.py:462`
- [ ] `RegulationMonitor.impact_assessment` (`Text`) — `backend/app/models/state_compliance.py:463`
- [ ] `RegulationMonitor.source_feed_url` (`String`) — `backend/app/models/state_compliance.py:448`
- [ ] `RegulatoryChange.affected_departments` (`ARRAY`) — `backend/app/models/legal_compliance.py:856`
- [ ] `RegulatoryChange.estimated_implementation_cost` (`Float`) — `backend/app/models/legal_compliance.py:857`
- [ ] `RegulatoryChange.impact_analysis` (`Text`) — `backend/app/models/legal_compliance.py:860`
- [ ] `RegulatoryChange.related_requirement_ids` (`JSONB`) — `backend/app/models/legal_compliance.py:877`
- [ ] `RegulatoryChange.required_actions` (`JSONB`) — `backend/app/models/legal_compliance.py:861`
- [ ] `ReportSchedule.email_body_template` (`Text`) — `backend/app/models/strategic.py:886`
- [ ] `ReportSchedule.email_subject` (`String`) — `backend/app/models/strategic.py:885`
- [ ] `ReportSchedule.month_of_year` (`Integer`) — `backend/app/models/strategic.py:875`
- [ ] `ReportSchedule.next_run` (`DateTime`) — `backend/app/models/strategic.py:881`
- [ ] `ReportSchedule.report_template_id` (`Integer`) — `backend/app/models/strategic.py:866`
- [ ] `ResourceSharingRequest.delivery_location` (`String`) — `backend/app/models/partner_collaboration.py:274`
- [ ] `RetentionPolicyRule.last_execution_count` (`Integer`) — `backend/app/models/unified_compliance_audit.py:521`
- [ ] `ReunificationEvent.authorization_verified` (`Boolean`) — `backend/app/models/threat_response.py:320`
- [ ] `ReunificationEvent.child_accounted` (`Boolean`) — `backend/app/models/threat_response.py:312`
- [ ] `ReunificationEvent.child_safe_location` (`String`) — `backend/app/models/threat_response.py:313`
- [ ] `RiskAssessment.changes_since_last` (`Text`) — `backend/app/models/strategic.py:646`
- [ ] `RiskMitigationStrategy.action_steps` (`JSONB`) — `backend/app/models/strategic.py:673`
- [ ] `RiskMitigationStrategy.effectiveness_rating` (`Integer`) — `backend/app/models/strategic.py:683`
- [ ] `RiskMitigationStrategy.responsible_person_id` (`Integer`) — `backend/app/models/strategic.py:674`
- [ ] `RiskMitigationStrategy.strategy_type` (`String`) — `backend/app/models/strategic.py:670`
- [ ] `RiskReview.mitigation_effectiveness` (`Text`) — `backend/app/models/strategic.py:713`
- [ ] `RiskReview.risk_level_change` (`String`) — `backend/app/models/strategic.py:709`
- [ ] `RoleSettings.can_access_adult_content` (`Boolean`) — `backend/app/models/permission.py:72`
- [ ] `RoleSettings.can_book_meeting_rooms` (`Boolean`) — `backend/app/models/permission.py:73`
- [ ] `RoleSettings.can_use_3d_printer` (`Boolean`) — `backend/app/models/permission.py:74`
- [ ] `RoleSettings.can_use_digital_resources` (`Boolean`) — `backend/app/models/permission.py:71`
- [ ] `RoleSettings.checkout_duration_days` (`Integer`) — `backend/app/models/permission.py:58`
- [ ] `RoleSettings.hold_duration_days` (`Integer`) — `backend/app/models/permission.py:59`
- [ ] `RoleSettings.home_delivery_eligible` (`Boolean`) — `backend/app/models/permission.py:78`
- [ ] `RoleSettings.max_fine_amount` (`Integer`) — `backend/app/models/permission.py:62`
- [ ] `RoleSettings.requires_guardian` (`Boolean`) — `backend/app/models/permission.py:77`
- [ ] `Room.enable_occupancy_sensor` (`Boolean`) — `backend/app/models/room.py:94`
- [ ] `Room.walkout_grace_minutes` (`Integer`) — `backend/app/models/room.py:93`
- [ ] `RoomOccupancySensor.last_motion_at` (`DateTime`) — `backend/app/models/room.py:426`
- [ ] `RoyaltyAuditLog.withholding_amount` (`Float`) — `backend/app/models/indie_author.py:658`
- [ ] `RoyaltyDispute.amount_disputed` (`Float`) — `backend/app/models/indie_author.py:675`
- [ ] `RoyaltyDispute.holdback_amount` (`Float`) — `backend/app/models/indie_author.py:676`
- [ ] `SMSCostRecord.messages_delivered` (`Integer`) — `backend/app/models/sms.py:180`
- [ ] `SMSCostRecord.messages_failed` (`Integer`) — `backend/app/models/sms.py:181`
- [ ] `SMSCostRecord.messages_sent` (`Integer`) — `backend/app/models/sms.py:179`
- [ ] `SMSCostRecord.total_cost_cents` (`Integer`) — `backend/app/models/sms.py:185`
- [ ] `SMSCostRecord.total_segments` (`Integer`) — `backend/app/models/sms.py:182`
- [ ] `SMSDeliveryLog.raw_callback_data` (`JSON`) — `backend/app/models/sms.py:152`
- [ ] `SMSTemplate.allow_multipart` (`Boolean`) — `backend/app/models/sms.py:217`
- [ ] `SMSTemplate.updated_by_user_id` (`Integer`) — `backend/app/models/sms.py:229`
- [ ] `SafetyInspection.critical_issues` (`Integer`) — `backend/app/models/compliance_tracking.py:567`
- [ ] `SafetyInspection.frequency_months` (`Integer`) — `backend/app/models/compliance_tracking.py:555`
- [ ] `SafetyInspection.inspection_report` (`String`) — `backend/app/models/compliance_tracking.py:578`
- [ ] `SafetyInspection.inspector_company` (`String`) — `backend/app/models/compliance_tracking.py:560`
- [ ] `SafetyInspection.inspector_contact` (`String`) — `backend/app/models/compliance_tracking.py:562`
- [ ] `SafetyInspection.inspector_license` (`String`) — `backend/app/models/compliance_tracking.py:561`
- [ ] `SafetyInspection.inspector_name` (`String`) — `backend/app/models/compliance_tracking.py:559`
- [ ] `SafetyInspection.non_critical_issues` (`Integer`) — `backend/app/models/compliance_tracking.py:568`
- [ ] `SafetyInspection.regulatory_requirement` (`Boolean`) — `backend/app/models/compliance_tracking.py:556`
- [ ] `SafetyInspection.remediation_completed` (`Boolean`) — `backend/app/models/compliance_tracking.py:573`
- [ ] `SafetyInspection.remediation_completion_date` (`Date`) — `backend/app/models/compliance_tracking.py:574`
- [ ] `SafetyInspection.remediation_required` (`Boolean`) — `backend/app/models/compliance_tracking.py:571`
- [ ] `SafetyInspection.remediation_verified` (`Boolean`) — `backend/app/models/compliance_tracking.py:575`
- [ ] `ScanToEmail.email_subject` (`String`) — `backend/app/models/print.py:483`
- [ ] `SchoolVerificationLetter.letter_format` (`String`) — `backend/app/models/teen_volunteer.py:493`
- [ ] `SchoolVerificationLetter.letter_template` (`String`) — `backend/app/models/teen_volunteer.py:490`
- [ ] `SchoolVerificationLetter.school_phone` (`String`) — `backend/app/models/teen_volunteer.py:500`
- [ ] `SchoolVerificationLetter.sent_to_school` (`Boolean`) — `backend/app/models/teen_volunteer.py:496`
- [ ] `SchoolVerificationLetter.signed_by_id` (`Integer`) — `backend/app/models/teen_volunteer.py:509`
- [ ] `SchoolVerificationLetter.signed_date` (`DateTime`) — `backend/app/models/teen_volunteer.py:513`
- [ ] `SeasonalFAQ.custom_content` (`Text`) — `backend/app/models/knowledge_base.py:481`
- [ ] `SecuritySystem.connection_timeout_seconds` (`Integer`) — `backend/app/models/security_integration.py:75`
- [ ] `SecuritySystem.system_type` (`SQLEnum`) — `backend/app/models/security_integration.py:49`
- [ ] `SecuritySystem.webhook_url` (`String`) — `backend/app/models/security_integration.py:70`
- [ ] `SecuritySystem.zone` (`String`) — `backend/app/models/security_integration.py:58`
- [ ] `SemanticSearchCache.results_json` (`JSON`) — `backend/app/models/embeddings.py:317`
- [ ] `SeriesNotificationRule.trigger_metadata` (`JSONB`) — `backend/app/models/series_management.py:407`
- [ ] `SeriesReadingOrder.alternate_titles` (`Text`) — `backend/app/models/series_management.py:118`
- [ ] `SeriesReadingOrder.contains_spoilers_for` (`Text`) — `backend/app/models/series_management.py:123`
- [ ] `SeriesRecommendation.first_book_bibframe_work_id` (`Integer`) — `backend/app/models/series_management.py:343`
- [ ] `SeriesRecommendation.related_books_or_series` (`Text`) — `backend/app/models/series_management.py:356`
- [ ] `SeriesWaitlist.expected_publication_date` (`DateTime`) — `backend/app/models/series_management.py:282`
- [ ] `SeriesWaitlist.reminder_frequency` (`String`) — `backend/app/models/series_management.py:295`
- [ ] `ServiceContinuityPriority.depends_on_services` (`JSON`) — `backend/app/models/emergency_operations.py:451`
- [ ] `ServiceContinuityPriority.status_check_frequency_minutes` (`Integer`) — `backend/app/models/emergency_operations.py:456`
- [ ] `ServiceContinuityPriority.supports_services` (`JSON`) — `backend/app/models/emergency_operations.py:452`
- [ ] `SettingDefinition.allowed_values` (`JSON`) — `backend/app/models/multi_branch.py:1173`
- [ ] `SettingDefinition.max_value` (`Text`) — `backend/app/models/multi_branch.py:1172`
- [ ] `SettingDefinition.min_scope_level` (`SQLEnum`) — `backend/app/models/multi_branch.py:1158`
- [ ] `SettingDefinition.min_value` (`Text`) — `backend/app/models/multi_branch.py:1171`
- [ ] `ShareEvent.referrer` (`String`) — `backend/app/models/social_sharing.py:61`
- [ ] `ShareEvent.share_url` (`String`) — `backend/app/models/social_sharing.py:60`
- [ ] `SharedEvent.coordinator_ids` (`ARRAY`) — `backend/app/models/partner_collaboration.py:192`
- [ ] `SharedEvent.follow_up_actions` (`JSONB`) — `backend/app/models/partner_collaboration.py:198`
- [ ] `SharedEvent.lead_organizer_id` (`Integer`) — `backend/app/models/partner_collaboration.py:191`
- [ ] `ShiftSignup.signed_up_at` (`DateTime`) — `backend/app/models/volunteer.py:554`
- [ ] `ShiftSwapAudit.action_metadata` (`String`) — `backend/app/models/shift_swap.py:445`
- [ ] `SignageAnalytics.interaction_count` (`Integer`) — `backend/app/models/signage.py:383`
- [ ] `SignageAnalytics.total_display_time_seconds` (`Integer`) — `backend/app/models/signage.py:382`
- [ ] `SignageBranchContent.is_branch_primary` (`Boolean`) — `backend/app/models/signage.py:451`
- [ ] `SignageBranchContent.operating_hours_end` (`String`) — `backend/app/models/signage.py:457`
- [ ] `SignageBranchContent.operating_hours_start` (`String`) — `backend/app/models/signage.py:456`
- [ ] `SignageBranchContent.show_on_weekends` (`Boolean`) — `backend/app/models/signage.py:458`
- [ ] `SignageBranchContent.visibility_scope` (`String`) — `backend/app/models/signage.py:453`
- [ ] `SignageContent.live_data_refresh_seconds` (`Integer`) — `backend/app/models/signage.py:242`
- [ ] `SignageContent.template_variables_values` (`JSON`) — `backend/app/models/signage.py:238`
- [ ] `SignageContentOptimization.interaction_rate` (`Float`) — `backend/app/models/signage_advanced.py:211`
- [ ] `SignageContentOptimization.recommended_locations` (`String`) — `backend/app/models/signage_advanced.py:217`
- [ ] `SignageContentOptimization.test_status` (`String`) — `backend/app/models/signage_advanced.py:221`
- [ ] `SignageContentOptimization.test_variant_id` (`Integer`) — `backend/app/models/signage_advanced.py:220`
- [ ] `SignageContentOptimization.test_winner` (`Boolean`) — `backend/app/models/signage_advanced.py:222`
- [ ] `SignageContentOptimization.visibility_score` (`Float`) — `backend/app/models/signage_advanced.py:210`
- [ ] `SignageDisplay.default_content_id` (`Integer`) — `backend/app/models/signage.py:153`
- [ ] `SignageDisplay.emergency_override_priority` (`Integer`) — `backend/app/models/signage.py:152`
- [ ] `SignageDisplay.is_emergency_override_active` (`Boolean`) — `backend/app/models/signage.py:151`
- [ ] `SignageDisplay.location_lat` (`Float`) — `backend/app/models/signage.py:133`
- [ ] `SignageDisplay.location_lon` (`Float`) — `backend/app/models/signage.py:134`
- [ ] `SignageDisplay.rotation_degrees` (`Integer`) — `backend/app/models/signage.py:140`
- [ ] `SignageEmergencyMessage.flash_rate_ms` (`Integer`) — `backend/app/models/signage.py:348`
- [ ] `SignageEventPromotion.auto_create_content` (`Boolean`) — `backend/app/models/signage.py:412`
- [ ] `SignageEventPromotion.display_template_id` (`Integer`) — `backend/app/models/signage.py:421`
- [ ] `SignageEventPromotion.display_title_format` (`String`) — `backend/app/models/signage.py:420`
- [ ] `SignageEventPromotion.start_showing_hours_before` (`Integer`) — `backend/app/models/signage.py:416`
- [ ] `SignageEventPromotion.stop_showing_hours_after` (`Integer`) — `backend/app/models/signage.py:417`
- [ ] `SignageEventPromotion.target_branches` (`String`) — `backend/app/models/signage.py:425`
- [ ] `SignageEventPromotion.target_display_types` (`String`) — `backend/app/models/signage.py:424`
- [ ] `SignageOccupancySensor.api_auth_token` (`String`) — `backend/app/models/signage_advanced.py:153`
- [ ] `SignageOccupancySensor.sensor_location` (`String`) — `backend/app/models/signage_advanced.py:136`
- [ ] `SignageOccupancySensor.sensor_name` (`String`) — `backend/app/models/signage_advanced.py:135`
- [ ] `SignageOccupancyTrigger.min_display_minutes` (`Integer`) — `backend/app/models/signage_advanced.py:185`
- [ ] `SignageOccupancyTrigger.trigger_level` (`SQLEnum`) — `backend/app/models/signage_advanced.py:180`
- [ ] `SignageSchedule.end_time_of_day` (`String`) — `backend/app/models/signage.py:301`
- [ ] `SignageSchedule.is_override` (`Boolean`) — `backend/app/models/signage.py:317`
- [ ] `SignageSchedule.recurrence_days` (`String`) — `backend/app/models/signage.py:304`
- [ ] `SignageSchedule.show_after_event_hours` (`Integer`) — `backend/app/models/signage.py:310`
- [ ] `SignageSchedule.show_before_event_hours` (`Integer`) — `backend/app/models/signage.py:309`
- [ ] `SignageSchedule.start_time_of_day` (`String`) — `backend/app/models/signage.py:300`
- [ ] `SignageTemplate.preview_image_url` (`String`) — `backend/app/models/signage.py:197`
- [ ] `SignageWayfinderNode.connected_nodes` (`String`) — `backend/app/models/signage.py:488`
- [ ] `SignageWayfinderNode.coordinates_x` (`Float`) — `backend/app/models/signage.py:484`
- [ ] `SignageWayfinderNode.coordinates_y` (`Float`) — `backend/app/models/signage.py:485`
- [ ] `SignageWayfinderNode.directions_text` (`Text`) — `backend/app/models/signage.py:489`
- [ ] `SignageWayfinderNode.staff_info` (`JSON`) — `backend/app/models/signage.py:494`
- [ ] `SignageWeatherData.forecast_condition` (`String`) — `backend/app/models/signage_advanced.py:113`
- [ ] `SignageWeatherData.forecast_high` (`Float`) — `backend/app/models/signage_advanced.py:111`
- [ ] `SignageWeatherData.forecast_low` (`Float`) — `backend/app/models/signage_advanced.py:112`
- [ ] `SignageWeatherData.wind_direction` (`String`) — `backend/app/models/signage_advanced.py:106`
- [ ] `SignageWeatherTrigger.min_display_minutes` (`Integer`) — `backend/app/models/signage_advanced.py:81`
- [ ] `SkillMatch.interested` (`Boolean`) — `backend/app/models/volunteer.py:655`
- [ ] `SkillMatch.interested_at` (`DateTime`) — `backend/app/models/volunteer.py:656`
- [ ] `SkillMatch.missing_skills` (`ARRAY`) — `backend/app/models/volunteer.py:652`
- [ ] `SkillOpportunity.ideal_commitment_hours` (`Integer`) — `backend/app/models/volunteer.py:627`
- [ ] `SkillOpportunity.minimum_proficiency_level` (`String`) — `backend/app/models/volunteer.py:622`
- [ ] `SocialMediaConfig.token_expires_at` (`DateTime`) — `backend/app/models/event_marketing.py:286`
- [ ] `StaffCertification.certificate_file` (`String`) — `backend/app/models/compliance_tracking.py:625`
- [ ] `StaffCertification.credential_number` (`String`) — `backend/app/models/compliance_tracking.py:624`
- [ ] `StaffCertification.issuing_organization` (`String`) — `backend/app/models/compliance_tracking.py:610`
- [ ] `StaffCertification.renewal_in_progress` (`Boolean`) — `backend/app/models/compliance_tracking.py:621`
- [ ] `StaffCertification.renewal_required` (`Boolean`) — `backend/app/models/compliance_tracking.py:618`
- [ ] `StaffCertification.verified_date` (`Date`) — `backend/app/models/compliance_tracking.py:631`
- [ ] `StaffIncidentReport.good_faith_reason` (`String`) — `backend/app/models/staff_safety.py:176`
- [ ] `StaffMedicalTraining.aed_training_date` (`DateTime`) — `backend/app/models/emergency_alert.py:140`
- [ ] `StaffProtectionMeasure.effectiveness_notes` (`Text`) — `backend/app/models/staff_safety.py:309`
- [ ] `StaffShift.actual_end` (`Time`) — `backend/app/models/staff_schedule_fairness.py:105`
- [ ] `StaffShift.actual_start` (`Time`) — `backend/app/models/staff_schedule_fairness.py:104`
- [ ] `StateComplianceConfig.additional_accessibility_statute` (`String`) — `backend/app/models/state_compliance.py:165`
- [ ] `StateComplianceConfig.minimum_financial_retention_years` (`Integer`) — `backend/app/models/state_compliance.py:98`
- [ ] `StateLibraryRequirement.annual_report_file` (`String`) — `backend/app/models/compliance_tracking.py:404`
- [ ] `StateLibraryRequirement.responsible_person_id` (`Integer`) — `backend/app/models/compliance_tracking.py:408`
- [ ] `StateLibraryRequirement.supporting_documents` (`JSONB`) — `backend/app/models/compliance_tracking.py:407`
- [ ] `StateReportTemplate.calculated_fields` (`JSON`) — `backend/app/models/state_compliance.py:235`
- [ ] `StateReportTemplate.field_mappings` (`JSON`) — `backend/app/models/state_compliance.py:228`
- [ ] `StateReportTemplate.output_format` (`String`) — `backend/app/models/state_compliance.py:239`
- [ ] `StateReportTemplate.submission_instructions` (`Text`) — `backend/app/models/state_compliance.py:243`
- [ ] `StateReportTemplate.submission_portal_url` (`String`) — `backend/app/models/state_compliance.py:242`
- [ ] `StateReportTemplate.template_description` (`Text`) — `backend/app/models/state_compliance.py:224`
- [ ] `StrainReviewEditHistory.cons_after` (`JSONB`) — `backend/app/models/cannabis_strain.py:909`
- [ ] `StrainReviewEditHistory.cons_before` (`JSONB`) — `backend/app/models/cannabis_strain.py:900`
- [ ] `StrainReviewEditHistory.effects_experienced_after` (`JSONB`) — `backend/app/models/cannabis_strain.py:906`
- [ ] `StrainReviewEditHistory.effects_experienced_before` (`JSONB`) — `backend/app/models/cannabis_strain.py:897`
- [ ] `StrainReviewEditHistory.medical_benefits_after` (`JSONB`) — `backend/app/models/cannabis_strain.py:907`
- [ ] `StrainReviewEditHistory.medical_benefits_before` (`JSONB`) — `backend/app/models/cannabis_strain.py:898`
- [ ] `StrainReviewEditHistory.pros_after` (`JSONB`) — `backend/app/models/cannabis_strain.py:908`
- [ ] `StrainReviewEditHistory.pros_before` (`JSONB`) — `backend/app/models/cannabis_strain.py:899`
- [ ] `StrategicBudget.budget_owner_id` (`Integer`) — `backend/app/models/strategic.py:462`
- [ ] `StrategicBudget.committed_amount` (`Numeric`) — `backend/app/models/strategic.py:453`
- [ ] `StrategicGoal.parent_goal_id` (`Integer`) — `backend/app/models/strategic.py:950`
- [ ] `StrategicInitiative.business_case` (`Text`) — `backend/app/models/strategic.py:193`
- [ ] `StrategicInitiative.strategic_alignment_score` (`Integer`) — `backend/app/models/strategic.py:210`
- [ ] `StrategicInitiative.team_members` (`JSONB`) — `backend/app/models/strategic.py:206`
- [ ] `StrategicKPI.responsible_person_id` (`Integer`) — `backend/app/models/strategic.py:320`
- [ ] `StrategicKPI.threshold_green` (`Numeric`) — `backend/app/models/strategic.py:315`
- [ ] `StrategicMetric.update_frequency` (`String`) — `backend/app/models/strategic.py:1184`
- [ ] `StrategicMetricHistory.metric_id` (`Integer`) — `backend/app/models/strategic.py:1203`
- [ ] `StrategicRisk.identified_date` (`DateTime`) — `backend/app/models/strategic.py:607`
- [ ] `StrategicRisk.indicators` (`JSONB`) — `backend/app/models/strategic.py:603`
- [ ] `StudySession.break_count` (`Integer`) — `backend/app/models/learning_platform_enhanced.py:317`
- [ ] `SubscriberInterest.subscribed_at` (`DateTime`) — `backend/app/models/marketing.py:261`
- [ ] `SummerReadingHelperAssignment.children_feedback_positive` (`Integer`) — `backend/app/models/teen_volunteer.py:804`
- [ ] `SummerReadingHelperAssignment.final_event_attended` (`Boolean`) — `backend/app/models/teen_volunteer.py:795`
- [ ] `SummerReadingHelperAssignment.kickoff_attended` (`Boolean`) — `backend/app/models/teen_volunteer.py:794`
- [ ] `SummerReadingHelperAssignment.parent_feedback` (`Text`) — `backend/app/models/teen_volunteer.py:805`
- [ ] `SwapperReliabilityScore.score_calculated_at` (`DateTime`) — `backend/app/models/shift_swap.py:297`
- [ ] `SystemStatusLog.notified_patrons` (`Boolean`) — `backend/app/models/system_status.py:105`
- [ ] `SystemStatusLog.notified_staff` (`Boolean`) — `backend/app/models/system_status.py:104`
- [ ] `SystemStatusLog.patrons_notified_at` (`DateTime`) — `backend/app/models/system_status.py:107`
- [ ] `SystemStatusLog.staff_notified_at` (`DateTime`) — `backend/app/models/system_status.py:106`
- [ ] `TaskBatchSuggestion.extra_data` (`JSON`) — `backend/app/models/task_batching.py:121`
- [ ] `TechVolunteerTutor.assigned_coordinator_id` (`Integer`) — `backend/app/models/tech_booking.py:406`
- [ ] `TeenAchievement.criteria_met` (`Text`) — `backend/app/models/teen_volunteer.py:739`
- [ ] `TeenAchievement.earned_by_trigger` (`String`) — `backend/app/models/teen_volunteer.py:741`
- [ ] `TeenAchievement.featured_in_newsletter` (`Boolean`) — `backend/app/models/teen_volunteer.py:755`
- [ ] `TeenAchievement.promoted_date` (`DateTime`) — `backend/app/models/teen_volunteer.py:754`
- [ ] `TeenAchievement.promoted_on_social` (`Boolean`) — `backend/app/models/teen_volunteer.py:753`
- [ ] `TeenAdvisoryBoardMember.contribution_impact` (`Text`) — `backend/app/models/teen_volunteer.py:704`
- [ ] `TeenAdvisoryBoardMember.has_voting_rights` (`Boolean`) — `backend/app/models/teen_volunteer.py:693`
- [ ] `TeenAdvisoryBoardMember.left_date` (`DateTime`) — `backend/app/models/teen_volunteer.py:698`
- [ ] `TeenAdvisoryBoardMember.left_reason` (`Text`) — `backend/app/models/teen_volunteer.py:699`
- [ ] `TeenAdvisoryBoardMember.projects_led` (`ARRAY`) — `backend/app/models/teen_volunteer.py:690`
- [ ] `TeenAdvisoryBoardMember.total_meetings_held` (`Integer`) — `backend/app/models/teen_volunteer.py:684`
- [ ] `TeenVolunteer.background_check_status` (`String`) — `backend/app/models/teen_volunteer.py:157`
- [ ] `TeenVolunteer.emergency_contact_relationship` (`String`) — `backend/app/models/teen_volunteer.py:145`
- [ ] `TeenVolunteer.emergency_medical_info` (`Text`) — `backend/app/models/teen_volunteer.py:150`
- [ ] `TeenVolunteer.insurance_policy_number` (`String`) — `backend/app/models/teen_volunteer.py:152`
- [ ] `TeenVolunteer.insurance_provider` (`String`) — `backend/app/models/teen_volunteer.py:151`
- [ ] `TeenVolunteer.safety_acknowledgment_date` (`DateTime`) — `backend/app/models/teen_volunteer.py:161`
- [ ] `TeenVolunteer.school_phone` (`String`) — `backend/app/models/teen_volunteer.py:134`
- [ ] `TeenVolunteerHourLog.supervised_by_id` (`Integer`) — `backend/app/models/teen_volunteer.py:364`
- [ ] `TeenVolunteerTask.requires_background_check` (`Boolean`) — `backend/app/models/teen_volunteer.py:416`
- [ ] `TeenVolunteerTask.requires_parental_approval` (`Boolean`) — `backend/app/models/teen_volunteer.py:428`
- [ ] `TeenVolunteerTask.supervision_level` (`String`) — `backend/app/models/teen_volunteer.py:423`
- [ ] `ThreatAlert.dispatch_call_id` (`String`) — `backend/app/models/threat_response.py:79`
- [ ] `ThreatAlert.patrons_accounted` (`Integer`) — `backend/app/models/threat_response.py:96`
- [ ] `ThreatAlert.specific_area` (`String`) — `backend/app/models/threat_response.py:67`
- [ ] `ThreatAlert.staff_unaccounted` (`Integer`) — `backend/app/models/threat_response.py:92`
- [ ] `ThreatAlert.threat_location_address` (`String`) — `backend/app/models/threat_response.py:74`
- [ ] `ThreatAlert.total_patrons_expected` (`Integer`) — `backend/app/models/threat_response.py:95`
- [ ] `ThreatAlert.total_staff_expected` (`Integer`) — `backend/app/models/threat_response.py:89`
- [ ] `ThreatResponsePlan.access_control_enabled` (`Boolean`) — `backend/app/models/threat_response.py:440`
- [ ] `ThreatResponsePlan.alternative_entrance_address` (`String`) — `backend/app/models/threat_response.py:436`
- [ ] `ThreatResponsePlan.cctv_enabled` (`Boolean`) — `backend/app/models/threat_response.py:441`
- [ ] `ThreatResponsePlan.emergency_contact_email` (`String`) — `backend/app/models/threat_response.py:419`
- [ ] `ThreatResponsePlan.fire_department_contact` (`String`) — `backend/app/models/threat_response.py:428`
- [ ] `ThreatResponsePlan.fire_department_phone` (`String`) — `backend/app/models/threat_response.py:429`
- [ ] `ThreatResponsePlan.last_drill_date` (`DateTime`) — `backend/app/models/threat_response.py:444`
- [ ] `ThreatResponsePlan.law_enforcement_dispatch_center` (`String`) — `backend/app/models/threat_response.py:424`
- [ ] `ThreatResponsePlan.law_enforcement_dispatch_phone` (`String`) — `backend/app/models/threat_response.py:425`
- [ ] `ThreatResponsePlan.law_enforcement_liaison_name` (`String`) — `backend/app/models/threat_response.py:422`
- [ ] `ThreatResponsePlan.law_enforcement_liaison_phone` (`String`) — `backend/app/models/threat_response.py:423`
- [ ] `ThreatResponsePlan.main_entrance_address` (`String`) — `backend/app/models/threat_response.py:435`
- [ ] `ThreatResponsePlan.next_scheduled_drill` (`DateTime`) — `backend/app/models/threat_response.py:445`
- [ ] `ThreatResponsePlan.school_district_contact` (`String`) — `backend/app/models/threat_response.py:430`
- [ ] `ThreatResponsePlan.school_district_phone` (`String`) — `backend/app/models/threat_response.py:431`
- [ ] `ThreatResponsePlan.security_personnel_assigned` (`Integer`) — `backend/app/models/threat_response.py:439`
- [ ] `ThreatResponsePlan.staff_trained_count` (`Integer`) — `backend/app/models/threat_response.py:446`
- [ ] `ThreatResponsePlan.total_occupancy_capacity` (`Integer`) — `backend/app/models/threat_response.py:434`
- [ ] `TimelineEvent.end_date_normalized` (`Date`) — `backend/app/models/genealogy_research.py:506`
- [ ] `TrackerBook.out_of_print_date` (`String`) — `backend/app/models/release_tracker.py:128`
- [ ] `TrainingAnnouncement.link_text` (`String`) — `backend/app/models/notification.py:375`
- [ ] `TrainingAnnouncement.link_url` (`String`) — `backend/app/models/notification.py:374`
- [ ] `TrainingRecord.renewal_required` (`Boolean`) — `backend/app/models/volunteer.py:417`
- [ ] `TrainingType.required_for_roles` (`ARRAY`) — `backend/app/models/volunteer.py:372`
- [ ] `TranslationService.custom_metadata` (`JSONB`) — `backend/app/models/immigrant_services.py:406`
- [ ] `TutorProfile.certification_expires_at` (`DateTime`) — `backend/app/models/literacy_tutor.py:107`
- [ ] `TutorProfile.confidentiality_agreement_date` (`Date`) — `backend/app/models/literacy_tutor.py:125`
- [ ] `TutorProfile.confidentiality_agreement_signed` (`Boolean`) — `backend/app/models/literacy_tutor.py:124`
- [ ] `TutorProfile.has_completed_mandatory_training` (`Boolean`) — `backend/app/models/literacy_tutor.py:121`
- [ ] `TutorProfile.learner_age_preference` (`String`) — `backend/app/models/literacy_tutor.py:99`
- [ ] `TutorProfile.learner_success_rate` (`Numeric`) — `backend/app/models/literacy_tutor.py:118`
- [ ] `TutorProfile.preferred_location` (`String`) — `backend/app/models/literacy_tutor.py:110`
- [ ] `TutorProfile.previous_teaching_experience` (`Text`) — `backend/app/models/literacy_tutor.py:97`
- [ ] `TutorProfile.primary_qualification` (`SQLEnum`) — `backend/app/models/literacy_tutor.py:102`
- [ ] `UnifiedComplianceRequirement.administrative_controls` (`JSONB`) — `backend/app/models/unified_compliance_audit.py:233`
- [ ] `UnifiedComplianceRequirement.implementation_owner_id` (`Integer`) — `backend/app/models/unified_compliance_audit.py:229`
- [ ] `UnifiedComplianceRequirement.technical_controls` (`JSONB`) — `backend/app/models/unified_compliance_audit.py:232`
- [ ] `UnifiedComplianceRequirement.verification_evidence` (`JSONB`) — `backend/app/models/unified_compliance_audit.py:246`
- [ ] `User.address_returned_mail_count` (`Integer`) — `backend/app/models/user.py:136`
- [ ] `User.first_login_at` (`DateTime`) — `backend/app/models/user.py:205`
- [ ] `User.getting_started_progress` (`Text`) — `backend/app/models/user.py:206`
- [ ] `User.onboarding_version` (`String`) — `backend/app/models/user.py:201`
- [ ] `User.parent_guardian_name` (`String`) — `backend/app/models/user.py:161`
- [ ] `User.parental_consent_method` (`String`) — `backend/app/models/user.py:159`
- [ ] `User.room_reservation_no_show_count` (`Integer`) — `backend/app/models/user.py:234`
- [ ] `User.show_feature_highlights` (`Boolean`) — `backend/app/models/user.py:204`
- [ ] `User.show_tooltips` (`Boolean`) — `backend/app/models/user.py:203`
- [ ] `UserBadge.earned_for` (`Text`) — `backend/app/models/learning_platform_enhanced.py:579`
- [ ] `UserBadge.showcase_order` (`Integer`) — `backend/app/models/learning_platform_enhanced.py:584`
- [ ] `UserCheckpoint.attempt_count` (`Integer`) — `backend/app/models/learning_platform_enhanced.py:382`
- [ ] `UserInterest.engagement_count` (`Integer`) — `backend/app/models/learning_platform_enhanced.py:683`
- [ ] `UserInterest.related_courses` (`JSONB`) — `backend/app/models/learning_platform_enhanced.py:679`
- [ ] `UserInterest.related_skills` (`JSONB`) — `backend/app/models/learning_platform_enhanced.py:678`
- [ ] `UserLearningReport.assessments_taken` (`Integer`) — `backend/app/models/learning_platform_enhanced.py:793`
- [ ] `UserLearningReport.average_assessment_score` (`Float`) — `backend/app/models/learning_platform_enhanced.py:794`
- [ ] `UserLearningReport.goals_completed` (`Integer`) — `backend/app/models/learning_platform_enhanced.py:803`
- [ ] `UserLearningReport.goals_in_progress` (`Integer`) — `backend/app/models/learning_platform_enhanced.py:804`
- [ ] `UserLearningReport.top_courses` (`JSONB`) — `backend/app/models/learning_platform_enhanced.py:797`
- [ ] `UserLearningReport.top_skills` (`JSONB`) — `backend/app/models/learning_platform_enhanced.py:798`
- [ ] `UserPreferences.hide_gamification` (`Boolean`) — `backend/app/models/learning.py:264`
- [ ] `VPATCriterion.screenshots` (`JSON`) — `backend/app/models/state_compliance.py:618`
- [ ] `VPATReport.legal_disclaimer` (`Text`) — `backend/app/models/state_compliance.py:583`
- [ ] `VisitorManagement.quarantine_check_in_on_alert` (`Boolean`) — `backend/app/models/security_integration.py:339`
- [ ] `Volunteer.background_check_required` (`Boolean`) — `backend/app/models/volunteer.py:199`
- [ ] `Volunteer.driving_required` (`Boolean`) — `backend/app/models/volunteer.py:197`
- [ ] `Volunteer.emergency_contact_relationship` (`String`) — `backend/app/models/volunteer.py:183`
- [ ] `Volunteer.secondary_role_categories` (`ARRAY`) — `backend/app/models/volunteer.py:177`
- [ ] `VolunteerApplication.availability_hours_per_week` (`Integer`) — `backend/app/models/volunteer.py:244`
- [ ] `VolunteerApplication.background_check_consent` (`Boolean`) — `backend/app/models/volunteer.py:253`
- [ ] `VolunteerApplication.can_drive` (`Boolean`) — `backend/app/models/volunteer.py:251`
- [ ] `VolunteerApplication.expected_duration_months` (`Integer`) — `backend/app/models/volunteer.py:248`
- [ ] `VolunteerApplication.preferred_days` (`ARRAY`) — `backend/app/models/volunteer.py:243`
- [ ] `VolunteerApplication.previous_volunteer_experience` (`Text`) — `backend/app/models/volunteer.py:240`
- [ ] `VolunteerApplication.references_provided` (`Boolean`) — `backend/app/models/volunteer.py:254`
- [ ] `VolunteerApplication.volunteer_start_date` (`Date`) — `backend/app/models/volunteer.py:247`
- [ ] `VolunteerApplication.why_volunteer` (`Text`) — `backend/app/models/volunteer.py:239`
- [ ] `VolunteerCommunication.response_content` (`Text`) — `backend/app/models/volunteer.py:828`
- [ ] `VolunteerMilestone.public_recognition` (`Boolean`) — `backend/app/models/volunteer.py:748`
- [ ] `VolunteerMilestone.staff_recognition` (`Text`) — `backend/app/models/volunteer.py:747`
- [ ] `VolunteerReference.invited_at` (`DateTime`) — `backend/app/models/volunteer.py:298`
- [ ] `VolunteerReference.reference_email` (`String`) — `backend/app/models/volunteer.py:294`
- [ ] `VolunteerReference.reference_name` (`String`) — `backend/app/models/volunteer.py:292`
- [ ] `VolunteerReference.reference_phone` (`String`) — `backend/app/models/volunteer.py:295`
- [ ] `VolunteerReference.reference_relationship` (`String`) — `backend/app/models/volunteer.py:293`
- [ ] `VolunteerReference.response_content` (`Text`) — `backend/app/models/volunteer.py:300`
- [ ] `VolunteerShift.recurring_pattern` (`String`) — `backend/app/models/volunteer.py:511`
- [ ] `VolunteerShift.required_training` (`ARRAY`) — `backend/app/models/volunteer.py:506`
- [ ] `WeedingCandidate.duplicate_of_item_id` (`Integer`) — `backend/app/models/weeding.py:128`
- [ ] `WeedingCandidate.superseded_by_item_id` (`Integer`) — `backend/app/models/weeding.py:131`
- [ ] `WelcomePacket.custom_metadata` (`JSONB`) — `backend/app/models/immigrant_services.py:526`
- [ ] `WelcomePacketAssembly.assembled_by` (`String`) — `backend/app/models/immigrant_services.py:545`
- [ ] `WelcomePacketAssembly.assembly_date` (`Date`) — `backend/app/models/immigrant_services.py:543`
- [ ] `WelcomePacketAssembly.quantity_assembled` (`Integer`) — `backend/app/models/immigrant_services.py:544`
- [ ] `WelcomePacketDistribution.distribution_date` (`Date`) — `backend/app/models/immigrant_services.py:563`
- [ ] `WelcomePacketDistribution.distribution_method` (`String`) — `backend/app/models/immigrant_services.py:565`
- [ ] `WelcomePacketDistribution.quantity_distributed` (`Integer`) — `backend/app/models/immigrant_services.py:564`
- [ ] `WorkshopRegistration.checked_in_by_id` (`Integer`) — `backend/app/models/makerspace.py:1061`

---

## Methodology

This report was generated by static analysis (`scripts/find_dead_code.py`):

1. **Call graph**: AST-parsed all Python files to extract function definitions and call sites.
   Entry points identified via decorator patterns (`@router.get`, `@app.on_event`, `@scheduler`).
2. **Unreachable code**: Functions never appearing as a callee in the call graph and not
   marked as entry points. Excludes dunder methods and known framework callbacks.
3. **Unused exports (TS)**: Regex-parsed all TypeScript exports and cross-referenced with
   import statements, JSX usage (`<Component>`), and lazy-load patterns.
4. **Unused DB columns**: Extracted `Column()` definitions from SQLAlchemy models and compared
   field names against all query patterns, schema definitions, and attribute accesses.
5. **Orphan modules**: Python files in `app/` that are never imported by any other module.

### Limitations

- Dynamic dispatch (`getattr`, `**kwargs` unpacking) may hide usage
- Celery/APScheduler jobs registered at runtime may not be detected
- Frontend dynamic imports and string-based component references may be missed
- Test files are excluded from analysis (functions only called from tests still flagged)
- Alembic migrations are excluded — column usage in migration scripts not tracked
