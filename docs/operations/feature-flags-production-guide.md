# Feature Flags & Production Configuration Guide

## Scope

This guide summarizes feature flags and feature toggles implemented in the LSC codebase and provides
production recommendations for go-live. It covers two main categories:

1. **Environment-driven flags** (service-level toggles configured via environment variables).
2. **Organization feature toggles** (DB-backed flags exposed via the `/organization-features` API).

## Environment-driven flags (service-level)

### Core environment flags and defaults

| Flag | Default (in code) | Production expectation | Notes |
| --- | --- | --- | --- |
| `PII_ENCRYPTION_ENABLED` | `False` | **Must be `true` in production** | Enforced in `Settings.validate_pii_encryption()`; app fails to start if disabled in prod. |
| `SMS_ENABLED` | `False` | `true` only if Twilio configured | SMS APIs fall back to a no-op response when disabled. |
| `SCHEDULER_ENABLED` | `True` | **Should be `true` in production** | Scheduler jobs (fines, holds, retention, reminders) skip initialization when disabled. |
| `ENABLE_ENDPOINT_TRACKING` | `True` | **Recommended `true` in production** | Middleware is conditionally applied. |
| `VIRUS_SCAN_ENABLED` | `True` | **Should be `true` in production** | Scanner supports fail-closed behavior and skips cleanly when disabled. |
| `VIRUS_SCAN_FAIL_ON_ERROR` | `True` | **Recommended `true` in production** | Fail-closed if ClamAV errors occur. |
| `SIP2_ENABLED` | `False` | `true` only if SIP2 integration is live | SIP2 server only starts when enabled. |

### Federated search flags

Federated search servers are enabled/disabled via per-server configuration and environment overrides:

| Flag | Default (in code) | Production expectation | Notes |
| --- | --- | --- | --- |
| `FEDERATED_SEARCH_ENABLE_DEFAULTS` | `true` | Set explicitly | Loads predefined server configs. |
| `FEDERATED_SEARCH_<SERVER_ID>_ENABLED` | (per server) | `true` only for live integrations | Overrides per-server `enabled` default. |
| `FEDERATED_SEARCH_SERVERS_JSON` | unset | Optional | Overrides/defines server list in JSON. |
| `FEDERATED_SEARCH_SERVER_<NAME>` | unset | Optional | Per-server JSON config. |

Predefined servers have mixed defaults (some enabled, some disabled). Ensure these align with live
contracts and credentials before go-live.

## Organization feature toggles (DB-backed)

The `organization_features` table includes booleans and configuration fields that are exposed
through `/api/v1/organization-features`. Defaults are **all enabled** in code and in the frontend
fallback, so production should explicitly set these based on library policy.

### Boolean toggles

- `gamification_enabled`
- `reading_programs_enabled`
- `board_features_enabled`
- `training_modules_enabled`
- `community_features_enabled`
- `email_notifications_enabled`
- `ernie_sightings_enabled`
- `cookie_of_week_enabled`
- `banned_books_tracking_enabled`
- `patron_portal_enabled`
- `self_checkout_enabled`

### Array and numeric configs

- `enabled_focus_modes` (array)
- `enabled_themes` (array)
- `enabled_fonts` (array)
- `default_daily_goal_minutes`
- `max_holds_per_patron`
- `max_checkouts_per_patron`
- `configuration` (JSON)

## Consistency checks

- Organization feature defaults are aligned across the SQLAlchemy model, Pydantic schema, and
  frontend fallback (all set to `true` for booleans; numeric values are consistent). This is
  good for parity and reduces surprises on initial load.

## Disabled behavior & graceful degradation

- **SMS**: disabled flag short-circuits sending and returns a “disabled” response without error.
- **Scheduler**: initialization logs and returns without scheduling jobs.
- **Virus scanning**: disabled flag returns `SKIPPED` and continues processing.
- **SIP2**: server initialization is skipped if disabled.
- **Endpoint tracking**: middleware is not registered when disabled.
- **PII encryption**: disabled in production triggers a hard startup failure (intentional for compliance).
- **Federated search**: disabled servers are not registered and therefore not queried.

## Go-live recommendations

**Must enable for production:**

- `PII_ENCRYPTION_ENABLED=true` and set `PII_ENCRYPTION_KEY`
- `VIRUS_SCAN_ENABLED=true`
- `VIRUS_SCAN_FAIL_ON_ERROR=true`
- `SCHEDULER_ENABLED=true`
- `ENABLE_ENDPOINT_TRACKING=true`

**Enable only if integrations are live:**

- `SMS_ENABLED=true` (requires Twilio credentials + phone number or messaging service)
- `SIP2_ENABLED=true` (requires SIP2 endpoint, credentials, and firewall rules)
- `FEDERATED_SEARCH_ENABLE_DEFAULTS=true` only if external servers are approved
- `FEDERATED_SEARCH_<SERVER_ID>_ENABLED=true` for specific servers with credentials

**Organization features:**

- Keep all feature toggles enabled only if those experiences are intended for patrons at launch.
- Align `self_checkout_enabled` with `SIP2_ENABLED` (if SIP2 is off, disable self-checkout in the org feature table).

## Commands used

- `rg -n "FEATURE|FLAG|ENABLED|_ENABLED|feature flag|feature_flag|FEATURE_FLAG" /workspace/lsc`
- `rg -n "SMS_ENABLED|SIP2_ENABLED|SCHEDULER_ENABLED|VIRUS_SCAN_ENABLED|PII_ENCRYPTION_ENABLED|ENABLE_ENDPOINT_TRACKING|FEDERATED_SEARCH_.*_ENABLED|OVERDRIVE_ENABLED" /workspace/lsc/backend /workspace/lsc/frontend`
- `rg -n "sms_enabled|sip2_enabled|scheduler_enabled|enable_endpoint_tracking" /workspace/lsc/backend/app`
- `rg -n "OVERDRIVE_ENABLED" /workspace/lsc`

