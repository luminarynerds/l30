# LSC Failure Pre-Mortem: 10 Realistic Scenarios

> **Date**: February 2026 (Pre-Launch)
> **Premise**: It's 6 months after LSC launched. It failed. What happened?
> **Purpose**: Pessimism before launch prevents crisis after launch.

---

## Scenario 1: The Silent Data Corruption

### What went wrong
PII encryption was enabled in production (`PII_ENCRYPTION_ENABLED=true`), but 3 months in, during a routine infrastructure update, the `PII_ENCRYPTION_KEY` environment variable was accidentally rotated without a migration. All patron phone numbers, addresses, and emergency contacts encrypted with the old key became unreadable garbage. The `decrypt_pii()` function in `backend/app/core/encryption.py:83-107` silently returns ciphertext when decryption fails—it doesn't raise an error. Staff didn't notice for 2 weeks because the UI just showed encrypted blobs in phone number fields, and nobody called to complain because... nobody could be reached.

### What assumption was wrong
That a single Fernet key would never need rotation, and that "fail-open" decryption (returning ciphertext instead of erroring) was a safety feature rather than a data-masking bug.

### What we missed during testing
No test simulates key rotation. No test verifies that `decrypt_pii` returning undecryptable data triggers an alert. The `encryption.py:79-80` path (`return plaintext  # Fail open to avoid data loss`) means encryption failures are silent.

### What to do NOW

1. **Implement key rotation support**: Add `PII_ENCRYPTION_KEY_PREVIOUS` env var. Modify `decrypt_pii()` to attempt decryption with the current key first, then the previous key, and log a warning when the fallback key succeeds (indicating data needs re-encryption).

2. **Add a decryption health check**: Create a canary record with a known plaintext value. On every startup and every 30 minutes, verify the canary decrypts correctly. Alert if it doesn't.

3. **Make decryption failures visible**: When `decrypt_pii` falls back to returning raw ciphertext (line 107), increment a Prometheus counter and log at WARNING level, not DEBUG. If the counter exceeds a threshold, fire an alert.

4. **Document key backup procedure**: The encryption key must be stored in a secrets manager (Vault, AWS Secrets Manager) with versioning enabled. Add this to `docs/operations/RUNBOOKS.md`.

5. **Write a re-encryption migration script**: A script that reads all encrypted PII fields, decrypts with the old key, re-encrypts with the new key, and updates in place—with a dry-run mode.

---

## Scenario 2: Redis Goes Down, Everyone Gets Logged Out

### What went wrong
A Redis OOM event caused the container to restart. During the 45-second restart window, every authenticated API request failed because `is_token_revoked()` in `backend/app/core/security.py:115-145` returns `True` (token is revoked) when Redis is unavailable. This is by design—"fail-secure"—but the result was that every patron and staff member was force-logged-out simultaneously during a Saturday morning rush. The self-checkout kiosks went down. The book drop processing stopped. Staff couldn't look up patron accounts. The phone started ringing.

### What dependency failed us
Redis. A single-instance, in-memory cache became a hard dependency for authentication despite being documented as optional. The `--maxmemory 4gb` limit in `docker-compose.yml:85` combined with `allkeys-lru` eviction means token revocation keys can be evicted to make room for cache keys—which then causes `is_token_revoked()` to fail-open (key missing = not revoked) for some tokens while fail-secure for others if Redis is fully down.

### What we missed during testing
No chaos test simulates Redis going away while users are authenticated. The backend tests mock Redis as always-available. The `test_chaos_resilience.py` file exists but doesn't cover this specific authentication cascade.

### What to do NOW

1. **Add a circuit breaker to `is_token_revoked()`**: If Redis is down, use a short-lived in-memory cache of recently-verified tokens (last 5 minutes). Accept the small security window rather than logging out every user.

2. **Separate Redis instances**: Use one Redis instance for critical auth data (token revocation) and another for caching. The cache Redis can be evicted freely; the auth Redis should be persistence-first with AOF enabled. This is a configuration change in `docker-compose.yml`.

3. **Add a Redis health endpoint**: The `/health` endpoint should explicitly check Redis connectivity and report degraded status (not hard failure) when Redis is down.

4. **Write a chaos test**: Simulate Redis going down mid-session. Verify that authenticated users can still operate for at least 5 minutes with degraded security rather than zero access.

5. **Configure Redis memory alerts**: Use the existing `check_memory_pressure()` function in `backend/app/core/cache.py:637` to fire alerts at 85% memory usage, well before OOM.

---

## Scenario 3: The Migration That Ate Production

### What went wrong
LSC launched with ~60 tables. The remaining 670+ tables defined in the models directory needed to be created through Alembic migrations. A developer ran a batch migration that created 200 tables in a single transaction. The migration took 47 minutes, during which the database held exclusive locks on the `alembic_version` table and PostgreSQL's `max_connections=100` limit was hit. Every backend request got a "connection pool exhausted" error. The migration couldn't be rolled back because some tables had already been populated by eager seed scripts running in parallel.

### What scaled poorly
Alembic's single-transaction migration model doesn't work for 670 tables. PostgreSQL's `max_connections=100` (set in `docker-compose.yml:19`) is barely enough for normal operations (pool_size=10 + max_overflow=15 = 25 per backend instance) and leaves zero headroom during migrations.

### What we missed during testing
Migrations were tested against empty databases in CI, never against a production-sized database with live traffic. Nobody tested what happens when Alembic migrations run for more than 60 seconds.

### What to do NOW

1. **Batch migrations into phases**: Create a migration plan that groups tables by domain (Phase 1: core circulation tables, Phase 2: financial tables, etc.). Each phase should be deployable independently with its own migration and rollback.

2. **Add `--no-lock` migration support**: For additive-only migrations (CREATE TABLE), use `op.execute()` with `SET lock_timeout = '5s'` to fail fast rather than block indefinitely.

3. **Increase `max_connections` for migration windows**: Add a `docker-compose.migration.yml` override that temporarily raises `max_connections=200` during migration windows.

4. **Never run migrations and seeds simultaneously**: Add a startup guard in `backend/app/main.py` that checks `alembic_version` before running any seed scripts.

5. **Create a migration dry-run tool**: A script that runs `alembic upgrade head --sql` to generate the SQL without executing it, allowing review of lock behavior and estimated duration.

---

## Scenario 4: The Checkout Race Condition

### What went wrong
Two patrons placed holds on the same single-copy book. When the book was returned, both holds were notified simultaneously. Both patrons arrived within minutes. The first patron checked out the book at the self-checkout kiosk (SIP2). The second patron was checking out at the desk. Both transactions succeeded because the partial unique index `ix_active_item_checkout` on `checkouts.item_id` (defined in `backend/app/models/circulation.py:82-88`) uses the legacy `item_id` column, but the new checkout flow uses `item_copy_id`. The constraint didn't fire. The library now had one physical book checked out to two patrons.

### What users did that we didn't expect
Users checked out the same item through two different channels (SIP2 kiosk and staff desk) within seconds of each other. The SIP2 path and the API path use different fields (`item_id` vs `item_copy_id`) for the uniqueness check.

### What assumption was wrong
That the migration from `item_id` to `item_copy_id` was complete. The comment on line 46 of `circulation.py` says "Legacy item_id kept nullable for backwards compatibility during migration"—but the unique index is on the legacy column, not the new one.

### What to do NOW

1. **Add a unique index on `item_copy_id`**: Create a partial unique index `CREATE UNIQUE INDEX ix_active_item_copy_checkout ON checkouts (item_copy_id) WHERE status = 'active'` to match the existing `item_id` index.

2. **Add application-level locking for checkouts**: Before creating a checkout, acquire a Redis distributed lock on `checkout:{item_copy_id}` using the lock infrastructure already built in `backend/app/core/cache.py:316-357`. Hold it for the duration of the checkout transaction.

3. **Add an integration test for concurrent checkouts**: Use `pytest-asyncio` to simulate two simultaneous checkout requests for the same item. Verify that exactly one succeeds and the other returns a 409 Conflict.

4. **Audit SIP2 checkout path**: Verify that the SIP2 integration (`backend/app/api/v1/sip2*.py`) uses the same checkout service as the REST API, not a separate code path.

5. **Complete the `item_id` → `item_copy_id` migration**: Remove the legacy `item_id` field from the `Checkout` model after confirming all queries use `item_copy_id`.

---

## Scenario 5: The Patron Who Downloaded the Patron List

### What security incident occurred
A staff member with the STAFF role discovered that the `/api/v1/reports/circulation` endpoint returned full patron details (names, emails, phone numbers, addresses) in the report data. They exported 6 months of circulation data as a CSV—12,000 patron records—intending to create a mailing list for a community event. They emailed the CSV to a personal Gmail account. A patron filed a complaint. The library board opened an investigation.

### What dependency failed us
The authorization model (`backend/app/core/authorization.py`) gates access by role but not by data scope. A STAFF user can access reports but the reports don't redact PII. The system trusts that any authenticated staff member should see all patron data.

### What we missed during testing
No test checks that report endpoints redact PII for non-DIRECTOR roles. The `test_law_enforcement_compliance.py` tests exist for law enforcement data access, but there's no equivalent test for general reporting endpoints.

### What to do NOW

1. **Implement data-scoping middleware**: Reports for STAFF role should anonymize patron data (show patron ID and last-4 of card number only). Full PII should require DIRECTOR or ADMIN role.

2. **Add audit logging to all export/download endpoints**: Every CSV export, PDF generation, and bulk data download must be logged with the requesting user's ID, role, IP address, and the number of records exported. Use the existing audit log infrastructure.

3. **Add a data export rate limit**: Limit bulk data exports to 1 per hour per user, with alerts if a single user exports more than 3 times in a day.

4. **Implement email-domain restrictions for data exports**: If the system sends data via email, restrict destinations to the library's domain. Block personal email providers.

5. **Add a "report preview" step**: Before any export, show a preview of the first 5 rows with all PII visible, and require explicit confirmation: "This report contains personal information for N patrons. Export?"

---

## Scenario 6: The Backup That Wasn't

### What data was lost
The automated backup script (`scripts/automated-backup.sh`) ran every night at 2 AM. It wrote to `/opt/lsc/backups/daily/` on the same server as the database. The server's disk filled up because the `lsc_uploads` Docker volume (cover images, indie author manuscripts, board meeting documents) grew to 400GB over 6 months. When the disk hit 100%, PostgreSQL crashed. The backup script had been silently failing for 3 weeks because `gzip` couldn't write to the full disk. The `rm -f "$BACKUP_FILE"` on line 29 of the backup script deleted the corrupted file, and the retention policy deleted backups older than 30 days. The last valid backup was 3 weeks old. Three weeks of circulation data, fine payments, and new patron registrations were lost.

### What staff workaround became the norm
Staff had been printing daily checkout reports "just in case" because they noticed the system felt slow sometimes and didn't trust it. These paper reports became the only recovery source. Re-entering 3 weeks of data took 2 months of staff overtime.

### What to do NOW

1. **Add off-site backup replication**: Modify `automated-backup.sh` to copy backups to S3 or a separate server. Add `aws s3 cp "$BACKUP_FILE" "s3://lsc-backups/daily/"` after the local backup succeeds.

2. **Add backup verification**: The script checks if the file is non-empty (line 33), but doesn't verify the backup is restorable. Add a monthly `pg_restore --list` test against the latest backup. Alert if it fails.

3. **Monitor disk space**: Add a disk space check to the health endpoint. Alert at 80% disk usage. The backup script should check available space before starting and abort with an alert if < 10GB free.

4. **Add backup success notifications**: The script writes to a log file, but nobody reads it. Add a webhook or email notification on backup success/failure. If no success notification is received by 4 AM, alert the on-call person.

5. **Separate the upload volume from the database volume**: Move `lsc_uploads` to a separate disk or use S3 for file storage (the config already supports `STORAGE_BACKEND=s3`). This prevents upload growth from killing the database.

6. **Run the `verify-backups.sh` script in CI/CD**: The script already exists at `scripts/verify-backups.sh`—make it part of a weekly cron job with alerting.

---

## Scenario 7: The N+1 Query That Brought Down Monday Morning

### What scaled poorly
Every Monday morning, staff open the dashboard to review the weekend's activity. The dashboard loads circulation stats, overdue items, hold queue depths, and upcoming events. The learning platform service uses synchronous ORM patterns inside an async context, and the fair scheduling module has N+1 query patterns. With 200 active learning enrollments and 50 scheduled events, the dashboard endpoint executed 800+ database queries per request. At 9:01 AM on a Monday, 15 staff members hit the dashboard simultaneously. That's 12,000 queries in 10 seconds. PostgreSQL's `max_connections=100` was exhausted. The pool timeout (30 seconds, set in `backend/app/core/database.py`) meant every request sat waiting. The health check failed. The container restarted. It restarted into the same state. Restart loop.

### What assumption was wrong
That the connection pool (`pool_size=10, max_overflow=15`) was sufficient. With `command_timeout=60` seconds per query (set in `database.py:33`), a slow query doesn't release the connection—it holds it for a full minute. Ten slow queries occupy the entire pool.

### What to do NOW

1. **Add a query count budget per endpoint**: Use the existing `query_profiler.py` and `query_debugger.py` modules to enforce a maximum of 20 queries per request. Log a WARNING at 10, ERROR at 20.

2. **Cache the dashboard**: The dashboard data doesn't need to be real-time. Use `get_cached_with_lock()` from `backend/app/core/cache.py:432` with a 5-minute TTL. The stampede protection is already built—use it.

3. **Fix the N+1 queries**: Add `selectinload()` or `joinedload()` to the learning platform and fair scheduling queries. These are the highest-impact fixes.

4. **Reduce `command_timeout`**: Change from 60 seconds to 15 seconds in `database.py:33`. No user-facing query should take 60 seconds. If it does, it should fail fast and be optimized, not hold a connection hostage.

5. **Add connection pool monitoring**: Expose pool `checkedin`, `checkedout`, and `overflow` counts as metrics. Alert when `checkedout` exceeds 80% of `pool_size + max_overflow`.

---

## Scenario 8: The COPPA Violation

### What compliance issue was discovered
LSC has a `CHILD` role for patrons under 13. The system requires parental consent for children's accounts (COPPA compliance). But the patron self-registration form on the frontend doesn't enforce age verification before collecting email and name. A 10-year-old registered with their school email, created an account, and started using the system—without parental consent. The child's parent (a lawyer) discovered the account, confirmed no consent was collected, and filed a complaint with the FTC.

The system has the `CHILD` role and age-based restrictions in `RoleSettings`, but the card application flow (`backend/app/api/v1/card_applications.py`) doesn't block underage registrations—it processes them and assigns the `CHILD` role after the fact. By then, PII has already been collected and stored.

### What we missed during testing
The `test_reading_program_security.py` tests verify that children's reading data is protected, but no test verifies that the registration flow itself blocks PII collection before parental consent is obtained.

### What to do NOW

1. **Add age gate to registration**: Before collecting any PII, the registration form must ask for date of birth. If age < 13, redirect to a parental consent flow that collects the parent's email first, sends a verification link, and only creates the child's account after parental consent is confirmed.

2. **Add a COPPA compliance integration test**: Test that a registration attempt with a DOB indicating age < 13 returns a 403 with instructions for parental consent, and that no PII is persisted until consent is confirmed.

3. **Audit existing child accounts**: Write a query to find all users with `role=CHILD` and verify that a parental consent record exists for each. Alert on any that don't have consent.

4. **Add a consent timestamp field**: The `User` model should have `parental_consent_date` and `parental_consent_method` fields for COPPA documentation.

5. **Review the CIPA compliance module**: The `cipa_compliance.py` model exists—verify it's actually enforced end-to-end, not just defined.

---

## Scenario 9: The SendGrid Bill and the Notification Storm

### What dependency failed us
A bug in the overdue notice scheduler (APScheduler, configured in `backend/app/core/config.py:169-185`) caused the `overdue_notice_interval_days=7` job to fire every 7 *minutes* instead of every 7 days due to a unit conversion error. Over a weekend, the system sent 50,000 overdue notice emails to 3,000 patrons. Some patrons received 15+ emails. Patrons started calling, confused and angry. The SendGrid monthly bill jumped from $30 to $2,400. The library's email domain (`littleschitt.com`) was flagged as spam by Gmail and Outlook. Legitimate emails (hold notifications, password resets) started bouncing.

### What users did that we didn't expect
Patrons clicked "unsubscribe" en masse. But the unsubscribe flow removed them from ALL library notifications, including hold-ready notices. Patrons then complained that they weren't being notified when their holds were ready.

### What to do NOW

1. **Add a daily email send cap**: Hard-limit outbound emails to a configurable maximum (e.g., 500/day for a library this size). If the limit is hit, queue remaining emails for the next day and alert staff.

2. **Add notification deduplication**: Before sending any notification, check if the same notification type was sent to the same patron within the last 24 hours. If so, skip it. Use Redis with a key like `notification:{patron_id}:{type}:{date}`.

3. **Separate unsubscribe channels**: Unsubscribe from "marketing/overdue notices" should not unsubscribe from "transactional notices" (hold-ready, account alerts). Implement per-category notification preferences.

4. **Add scheduler job monitoring**: Use the existing `JOB_ALERT_ENABLED` and `JOB_ALERT_WARNING_THRESHOLD` config (`config.py:188-191`). Verify that the alerting actually fires when a job runs more frequently than expected.

5. **Test scheduler intervals in integration tests**: Write a test that verifies the overdue notice job is scheduled with the correct interval (days, not minutes). Mock the clock and verify the job fires exactly once in a 7-day window.

6. **Monitor SendGrid usage**: Add a weekly check of SendGrid API usage. Alert if daily sends exceed 2x the historical average.

---

## Scenario 10: The Indie Author Exploit

### What users did that we didn't expect
LSC has a comprehensive indie author platform allowing self-published authors to upload manuscripts. An author discovered that the file upload endpoint accepted any file type, not just PDFs and EPUBs. They uploaded a 2GB ZIP file containing malware. The `VIRUS_SCAN_ENABLED=true` config existed, but ClamAV wasn't actually installed in the Docker container (it's listed as optional, and the Dockerfile doesn't include it). The `virus_scan_fail_on_error=true` setting should have blocked the upload, but the virus scanning code caught the "ClamAV not available" exception and fell through to the upload-success path.

A week later, a patron downloaded the "ebook," opened the ZIP, and their computer was infected. The library received a legal threat. Investigation revealed that the uploads directory (`lsc_uploads` Docker volume) contained 47 files that weren't books—including executables, shell scripts, and one file that was a phishing page.

### What security incident occurred
Unrestricted file upload with no effective content validation, combined with a virus scanner that was configured but not installed.

### What to do NOW

1. **Enforce file type validation at the application level**: Before any virus scan, check the file's magic bytes (not just the extension). Only allow PDF, EPUB, MOBI, and image files. Use `python-magic` library.

2. **Make ClamAV a required service**: Add ClamAV to `docker-compose.yml` as a required service (not optional). Add a health check for it. If ClamAV is unreachable and `VIRUS_SCAN_FAIL_ON_ERROR=true`, uploads must fail with a clear error—verify this code path works.

3. **Add file size limits**: The nginx config and the backend should both enforce a maximum upload size (e.g., 50MB for manuscripts, 10MB for images). The backend should check before writing to disk.

4. **Scan existing uploads**: Write a script that scans all files in the `lsc_uploads` volume with ClamAV and quarantines anything suspicious.

5. **Serve uploads through a CDN/proxy**: Never serve uploaded files directly from the application. Use a separate domain (e.g., `files.littleschitt.com`) with `Content-Disposition: attachment` headers and CSP headers that prevent script execution.

6. **Add upload audit logging**: Every file upload should be logged with: uploader ID, filename, file size, MIME type, virus scan result, and SHA-256 hash. This enables forensic investigation.

---

## Summary: Prevention Priorities

| Priority | Scenario | Effort | Impact |
|----------|----------|--------|--------|
| **P0** | #6 Backup verification & off-site replication | Low | Prevents total data loss |
| **P0** | #4 Checkout race condition (unique index fix) | Low | Prevents data integrity failure |
| **P0** | #10 File upload validation + ClamAV enforcement | Medium | Prevents security breach |
| **P1** | #1 Encryption key rotation support | Medium | Prevents silent data corruption |
| **P1** | #2 Redis circuit breaker for auth | Medium | Prevents mass logout events |
| **P1** | #8 COPPA age gate on registration | Medium | Prevents legal/regulatory action |
| **P1** | #9 Email send cap + deduplication | Low | Prevents reputation damage |
| **P2** | #3 Phased migration strategy | High | Prevents deployment catastrophe |
| **P2** | #7 Dashboard caching + query budgets | Medium | Prevents Monday morning outages |
| **P2** | #5 Report PII scoping by role | Medium | Prevents insider data leak |

---

## The Meta-Lesson

Every scenario above shares a pattern: **the code for the safeguard exists, but isn't enforced end-to-end**. ClamAV is configured but not installed. PII encryption is enabled but key rotation isn't supported. Backups run but aren't verified. Rate limits exist but email has none. The audit log model is defined but the database trigger isn't created.

The gap between "feature exists" and "feature works in production under stress" is where systems fail. Close those gaps now.
