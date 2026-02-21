# Monitoring Checklist: What Would We Miss?

An audit of 30 silent failure modes in the LSC (Little Schitt Creek Library) system.
This document identifies metrics and logs we are **NOT** tracking but should be,
organized by severity and failure domain.

---

## CRITICAL: Data Loss / Financial Impact

### 1. Email Delivery Has No Retry or Dead Letter Queue

**Current state:** `send_email()` in `backend/app/core/email.py:177-198` returns
`False` on timeout or request error. The caller logs a warning and moves on. The
message is permanently lost.

**What you'd miss:** Password reset emails, hold-ready notifications, overdue
notices, account deletion confirmations, and newsletter opt-in emails silently
failing. A patron never gets their password reset link and thinks the system is
broken. Staff sees no alert.

**What to add:**
- [ ] Counter metric: `email_send_total{status="success|timeout|error", template="..."}`
- [ ] Failed email dead letter table (recipient, subject, template, error, retry_count)
- [ ] Alert: email failure rate > 5% over 10 minutes
- [ ] Alert: any single email template with 100% failure rate over 5 minutes
- [ ] Dashboard: email delivery success rate by template type over time
- [ ] SendGrid webhook integration for bounce/spam/delivery tracking

### 2. SMS Delivery Failures Not Aggregated

**Current state:** `backend/app/core/sms.py` raises `SMSDeliveryError` on Twilio
timeout, but callers in `job_executor.py:509-518` catch the exception and log a
warning. No aggregate metric exists.

**What you'd miss:** Twilio outage causing all SMS to fail. Hold-ready SMS, overdue
SMS, and delivery reminder SMS all silently dropping. Patrons relying on SMS never
get notified.

**What to add:**
- [ ] Counter metric: `sms_send_total{status="success|timeout|error|opted_out|dnd_blocked"}`
- [ ] Alert: SMS failure rate > 10% over 15 minutes
- [ ] Track SMS queue depth and processing latency
- [ ] Alert: Twilio API returning non-2xx for > 5 minutes

### 3. Fine Calculation Partial Failures Are Invisible

**Current state:** `calculate_daily_overdue_fines()` in `job_executor.py:109-155`
processes checkouts in a loop. Individual failures are caught and logged, but the
job still reports success. The `JobExecutionContext` records failures, but there is
no alert on the *ratio* of failures to successes within a single run.

**What you'd miss:** A schema migration breaks fine calculation for a specific item
type. 80% of fines calculate correctly, 20% silently fail. The job "succeeds" every
day. Revenue leaks for weeks before someone notices the numbers are off.

**What to add:**
- [ ] Gauge metric: `job_partial_failure_ratio{job="daily_fine_calculation"}`
- [ ] Alert: any scheduled job with > 5% item-level failure rate
- [ ] Dashboard: per-job success/failure/skip counts per run
- [ ] Alert: `fines_created` metric drops > 50% day-over-day (anomaly detection)

### 4. Database Commit Failures After Batch Processing

**Current state:** Multiple jobs (`job_executor.py:157`, `job_executor.py:315`,
`job_executor.py:1177`, `job_executor.py:1542`) process items in a loop, then
call `await db.commit()` once at the end. If the commit fails, ALL work in that
batch is silently rolled back.

**What you'd miss:** A single database constraint violation or deadlock rolls back
an entire batch of fine calculations, hold expirations, or account transitions. The
exception propagates up, is logged, but the rollback scope (how many items were
lost) is never recorded.

**What to add:**
- [ ] Counter metric: `db_commit_failure_total{job="...", batch_size="..."}`
- [ ] Log the batch size on commit failure so you know the blast radius
- [ ] Consider chunked commits for large batches (commit every N items)
- [ ] Alert: any batch commit failure in a critical job

---

## HIGH: Silent Degradation

### 5. Redis Failures Silently Bypass Caching AND Rate Limiting

**Current state:** `backend/app/core/cache.py:178-191` returns `None` on Redis
error (treated as cache miss). `backend/app/middleware/rate_limit_middleware.py:168-179`
allows all requests through when Redis is down.

**What you'd miss:** Redis goes down. The system continues "working" but: (a) every
request hits the database directly (load spike), (b) rate limiting is completely
disabled (DDoS vulnerability), (c) trending/recommendation caches serve stale or
empty data. You see higher DB latency but don't connect it to the Redis failure.

**What to add:**
- [ ] Counter metric: `cache_fallback_total{reason="redis_down|connection_error"}`
- [ ] Counter metric: `rate_limit_bypassed_total{reason="redis_unavailable"}`
- [ ] Alert: cache fallback count > 0 sustained for > 2 minutes
- [ ] Alert: rate limiter bypassed for any request
- [ ] Gauge: `redis_connected{service="cache|rate_limit|session"}` (separate from health check)

### 6. Recommendation Service Degrades to Bounded In-Memory Cache

**Current state:** `backend/app/services/recommendation_service.py:44,89-95` falls
back to an in-memory `OrderedDict` with max 1000 entries when Redis is unavailable.
Only a `logger.warning` is emitted.

**What you'd miss:** Recommendations silently degrade. The in-memory cache evicts
entries in insertion order (not LRU), so active users get stale recommendations
while inactive user data occupies cache slots. No metric tracks hit rate.

**What to add:**
- [ ] Gauge: `recommendation_cache_backend{type="redis|memory"}`
- [ ] Counter: `recommendation_cache_hit_total` / `recommendation_cache_miss_total`
- [ ] Alert: recommendation cache backend = "memory" for > 5 minutes
- [ ] Gauge: `recommendation_cache_size` (how full is the in-memory fallback)

### 7. Circuit Breaker State Changes Are Not Emitted as Events

**Current state:** `backend/app/utils/circuit_breaker.py` tracks state transitions
(CLOSED -> OPEN -> HALF_OPEN) internally but only exposes state via `get_state()`.
No metric or event is emitted on state change.

**What you'd miss:** A downstream service starts failing. The circuit breaker opens
(good), but nobody is alerted. When it enters HALF_OPEN and starts testing, you
don't know if recovery is happening. If it oscillates between OPEN and HALF_OPEN
for hours, that's invisible.

**What to add:**
- [ ] Event/counter: `circuit_breaker_state_change{breaker="...", from="...", to="..."}`
- [ ] Gauge: `circuit_breaker_state{breaker="..."}` (0=closed, 1=open, 2=half_open)
- [ ] Alert: any circuit breaker in OPEN state for > 5 minutes
- [ ] Dashboard: circuit breaker state timeline

### 8. Scheduled Job Execution Gaps (Jobs That Never Run)

**Current state:** APScheduler runs jobs, and `JobExecutionLog` records when they
run. But there's no monitor that checks "did this job actually run when it was
supposed to?"

**What you'd miss:** The scheduler process crashes or a job gets deregistered. The
job simply stops running. No fine calculations, no hold expirations, no overdue
notifications. Silence. The `NoAlertsCreated` Prometheus rule (alert-rules.yml:98)
only covers panic alerts specifically, not the 20+ other scheduled jobs.

**What to add:**
- [ ] For each critical job, a "last successful run" gauge metric
- [ ] Alert: `daily_fine_calculation` has not run successfully in > 26 hours
- [ ] Alert: `expire_old_holds` has not run successfully in > 2 hours
- [ ] Alert: `send_overdue_notifications` has not run in > 26 hours
- [ ] Alert: `process_room_no_shows` has not run in > 10 minutes
- [ ] Alert: any registered job missing its expected schedule by > 2x interval
- [ ] Dead man's switch: jobs should ping an external health check service on success

### 9. Autocomplete / Search Silent Data Corruption

**Current state:** `backend/app/services/autocomplete_service.py:247-248` and
`bibframe_rdf_service.py:249-250,289-290,334-335,545-546,754-755` silently
swallow `json.JSONDecodeError` and `ValueError` with bare `pass`.

**What you'd miss:** Malformed author data in the database causes author names to
disappear from autocomplete results. BIBFRAME RDF metadata silently returns
incomplete records. Patrons search for an author and get no results, but the item
exists in the catalog. Staff can't reproduce it because their test data is clean.

**What to add:**
- [ ] Counter: `data_parse_error_total{service="autocomplete|bibframe", field="authors|subjects|..."}`
- [ ] Alert: parse error rate > 1% of total requests
- [ ] Log the offending record ID on parse failure (not just swallow)
- [ ] Periodic data integrity check job: scan for malformed JSON in author/subject fields

---

## MEDIUM: Operational Blind Spots

### 10. No Tracking of Notification Delivery vs. Patron Action

**Current state:** The system tracks "notification sent = true/false" but never
whether the patron actually received or acted on it.

**What you'd miss:** Hold-ready notifications are sent, but patrons don't pick up
items and holds expire. Is it because the email went to spam? Because the patron
doesn't check email? Because the notification was sent at 3 AM? You have no data.

**What to add:**
- [ ] Track: time from hold-ready notification to pickup (or expiry)
- [ ] Track: overdue notification sent -> item returned correlation
- [ ] Segment notification effectiveness by channel (email vs SMS)
- [ ] Dashboard: notification-to-action conversion rates

### 11. Overdue Notification De-duplication Is Fragile

**Current state:** `job_executor.py:383-391` uses `checkout.due_date + interval`
as a proxy for "last notified." The code itself notes: "In a more robust system,
you'd have a separate notification tracking table."

**What you'd miss:** If `overdue_notice_interval_days` is changed, or if clock
skew occurs, patrons could be spammed with daily overdue notices or never receive
a second notice. No metric tracks notifications-per-patron frequency.

**What to add:**
- [ ] Dedicated notification tracking table (patron_id, notification_type, sent_at)
- [ ] Counter: `notification_sent_total{type="overdue|hold_ready|hold_expired|...", channel="email|sms"}`
- [ ] Alert: same patron receiving > 3 notifications of same type within 24h
- [ ] Gauge: unique patrons notified per job run

### 12. Data Retention Job Has No Verification Step

**Current state:** `run_data_retention_jobs()` at `job_executor.py:817-840` calls
`run_all_retention_jobs(db)` and logs the results. But there's no verification that
deletions were correct or complete.

**What you'd miss:** The retention job silently deletes the wrong records (e.g., a
bug in the date filter). Or it fails partway through and only deletes some expired
tokens. Account deletions that were supposed to happen don't, violating GDPR/privacy
commitments. Or worse: active accounts get deleted.

**What to add:**
- [ ] Pre-deletion count vs. post-deletion count verification
- [ ] Counter: `data_retention_records_deleted{type="tokens|passwords|consents|accounts|checkouts"}`
- [ ] Alert: retention job deletes > 2x the historical average in a single run (anomaly)
- [ ] Alert: scheduled account deletion count doesn't match pending deletion requests
- [ ] Audit log: record exactly which account IDs were deleted (already partially done)

### 13. Child-to-Adult Transition Has No Rollback Monitoring

**Current state:** `process_child_to_adult_transitions()` at `job_executor.py:1351-1556`
transitions accounts, clears parental consent, forgives reading minutes, and
commits. If a partial failure occurs, some users may be transitioned while others
aren't, with no reconciliation.

**What you'd miss:** A database error during the loop means some 18-year-olds get
transitioned while others remain as CHILD indefinitely. No alert fires because the
job "ran." The un-transitioned users can't access adult materials.

**What to add:**
- [ ] Counter: `account_transition_total{status="success|error"}`
- [ ] Alert: eligible transitions found but 0 completed (query found users but couldn't process them)
- [ ] Daily reconciliation: count of CHILD users past transition age (should be 0)
- [ ] Track reading minutes forgiven as a financial metric

### 14. SendGrid Configuration Silently Returns Success in Dev Mode

**Current state:** `backend/app/core/email.py:133-138` returns `True` when
`sendgrid_api_key` is not configured, allowing flows to continue.

**What you'd miss:** Production deployment with missing SendGrid key. Every email
"succeeds" but nothing is actually sent. The system appears to work perfectly.
Password resets, hold notifications, overdue notices -- all silently dropped.

**What to add:**
- [ ] Startup validation: FATAL error if `sendgrid_api_key` is empty in production
- [ ] Gauge: `email_provider_configured{provider="sendgrid"}` (0 or 1)
- [ ] Alert: `email_provider_configured` = 0 in production environment

### 15. Frontend Errors Are Not Centrally Tracked

**Current state:** `frontend/src/utils/logger.ts` logs to browser console only.
No error reporting service (Sentry, LogRocket, etc.) is configured for the
frontend.

**What you'd miss:** JavaScript errors, failed API calls from the patron's
perspective, broken UI flows, unhandled promise rejections. A React component
crashes for 10% of users on a specific browser and you never know.

**What to add:**
- [ ] Integrate Sentry (or equivalent) in the frontend
- [ ] Track: unhandled exceptions, failed API calls, component error boundaries triggered
- [ ] Alert: frontend error rate spike (> 2x baseline)
- [ ] Track: Core Web Vitals (LCP, FID, CLS) for patron-facing pages

### 16. No Request Tracing Across Frontend -> Backend -> Database

**Current state:** The backend generates `request_id` in logging middleware, but
it's not propagated from the frontend and not attached to database queries.

**What you'd miss:** A patron reports "the checkout page was slow." You can't trace
their specific request through the API layer to the exact database queries that
were slow. Investigation requires correlating timestamps across log files manually.

**What to add:**
- [ ] Propagate `X-Request-ID` from frontend to backend
- [ ] Attach request_id to database query logs (query profiler)
- [ ] Distributed tracing (OpenTelemetry) across the full request lifecycle
- [ ] Track: end-to-end latency from patron click to response rendered

---

## LOWER: Quality of Service Gaps

### 17. Scheduler Registration Mismatch Between APScheduler and Unified Service

**Current state:** `backend/app/services/schedulers/main.py:164-165` logs a warning
if a job fails to register with the unified scheduling service but continues. The
job runs via APScheduler but isn't tracked in the unified view.

**What to add:**
- [ ] Alert: job registered in APScheduler but not in unified scheduler
- [ ] Startup health check: verify all expected jobs are registered in both systems

### 18. Connection Pool Exhaustion Leading to Cascading Timeouts

**Current state:** Prometheus alerts exist for > 90% pool utilization, but there's
no tracking of connection wait time or queuing behavior.

**What to add:**
- [ ] Histogram: `db_connection_acquire_seconds` (how long requests wait for a connection)
- [ ] Alert: P95 connection acquire time > 1 second
- [ ] Track: connection pool checkout/checkin rates (partially exists in query_profiler.py)

### 19. Cache Warming Failures Are Non-Fatal and Under-Monitored

**Current state:** `refresh_caches()` at `job_executor.py:1904-1932` catches all
exceptions and logs a warning. Individual cache refresh failures within
`cache_warming_service` may also be swallowed.

**What to add:**
- [ ] Counter: `cache_warm_total{cache="...", status="success|error"}`
- [ ] Alert: same cache failing to warm for > 3 consecutive runs
- [ ] Track: cache warming duration trends (increasing duration = growing dataset issue)

### 20. No Monitoring of Stale Trending Data

**Current state:** `backend/app/services/trending_service.py:32-34` uses a 30-minute
TTL. If the trending calculation job fails, stale data is served for 30 minutes,
then the cache expires and trending returns empty/default results.

**What to add:**
- [ ] Gauge: `trending_cache_age_seconds`
- [ ] Alert: trending data older than 2x TTL
- [ ] Counter: `trending_calculation_total{status="success|error"}`

### 21. No API Response Size Monitoring

**Current state:** Request/response logging exists but doesn't track payload sizes.

**What to add:**
- [ ] Histogram: `http_response_size_bytes{endpoint="..."}`
- [ ] Alert: sudden increase in response size (possible N+1 query or data leak)
- [ ] Track: endpoints returning > 1MB responses

### 22. No Patron-Facing Error Rate Tracking (by Endpoint Category)

**Current state:** Generic 5xx error rate alerts exist, but not segmented by
business domain.

**What to add:**
- [ ] Error rate by category: `http_error_rate{category="circulation|catalog|auth|..."}`
- [ ] Alert: circulation endpoints error rate > 1% (higher sensitivity for critical flows)
- [ ] Alert: auth endpoints error rate > 2%
- [ ] Dashboard: error rates by business domain over time

### 23. No Monitoring of Hold Queue Fairness

**Current state:** Holds use position-based queuing, but there's no metric tracking
queue wait times or whether the queue is advancing.

**What to add:**
- [ ] Histogram: `hold_queue_wait_days{item_type="..."}`
- [ ] Alert: any hold in "pending" status for > 90 days (stuck queue)
- [ ] Gauge: total active holds, total ready holds, total expired holds
- [ ] Dashboard: hold fulfillment rate (placed -> picked up vs. placed -> expired)

### 24. Outreach Statistics Aggregation Has No Idempotency Check

**Current state:** `aggregate_outreach_statistics()` at `job_executor.py:1784-1830`
runs monthly. If it runs twice, it may produce duplicate statistics for IMLS
reporting.

**What to add:**
- [ ] Idempotency check: skip if statistics for the target period already exist
- [ ] Counter: `outreach_stats_aggregation_total{status="success|duplicate|error"}`
- [ ] Alert: aggregation job runs more than once for the same period

### 25. No Monitoring of Background Job Duration Trends

**Current state:** `JobExecutionLog` records `duration_seconds`, but no alert
exists for jobs that are taking progressively longer over time.

**What to add:**
- [ ] Histogram: `job_duration_seconds{job="..."}`
- [ ] Alert: job duration > 2x its 7-day moving average
- [ ] Dashboard: job duration trends over time (detect data growth issues early)

### 26. Payment Processing Has No Reconciliation or Fraud Detection

**Current state:** `backend/app/api/v1/staff_fines.py` handles fine payments,
waivers, and partial payments. `backend/app/services/stripe_connect_service.py`
handles indie author royalty payouts. No reconciliation or anomaly detection exists.

**What you'd miss:** A staff member waiving an unusual number of fines. A payout
error sending double payments to indie authors. Settlement amounts drifting from
expected values over time. No daily financial reconciliation report.

**What to add:**
- [ ] Counter: `payment_total{type="fine_payment|waiver|partial|payout", status="success|error"}`
- [ ] Daily reconciliation job: sum of payments collected vs. expected
- [ ] Alert: waiver rate > 20% of total fines (anomaly)
- [ ] Alert: payout amount variance > 5% from calculated royalties
- [ ] Dashboard: daily financial summary (collected, waived, outstanding, payouts)
- [ ] Audit: track authorizer for every waiver, with dollar amount

### 27. OverDrive Webhooks Have No Replay Detection or Lag Monitoring

**Current state:** `backend/app/api/v1/overdrive_webhooks.py` verifies webhook
signatures and processes events (hold-ready, checkout-expiration, hold-expiration).
No idempotency check, no duplicate detection, and no measurement of event lag.

**What you'd miss:** OverDrive sends the same webhook twice due to a retry. The
system processes it twice, potentially double-notifying patrons or corrupting state.
Or webhooks arrive hours late and nobody knows the patron experience is degraded.

**What to add:**
- [ ] Idempotency table: store event_id, processed_at (reject duplicates)
- [ ] Counter: `webhook_received_total{source="overdrive", event_type="...", status="processed|duplicate|error"}`
- [ ] Histogram: `webhook_lag_seconds{source="overdrive"}` (event timestamp vs. receipt time)
- [ ] Alert: webhook lag > 5 minutes (stale events)
- [ ] Alert: webhook processing errors > 5% over 10 minutes

### 28. Search Quality Metrics Are Completely Absent

**Current state:** Four search implementations exist (`catalog.py`, `postgres_search.py`,
`unified_search.py`, `semantic_search.py`) with no quality or performance metrics
beyond generic endpoint latency.

**What you'd miss:** Patrons searching for items that exist but getting zero results.
Semantic search embedding drift degrading relevance over time. Slow full-text queries
for specific patterns. No insight into what patrons are looking for but can't find.

**What to add:**
- [ ] Counter: `search_total{engine="catalog|fulltext|unified|semantic", result_count_bucket="0|1-5|6-20|20+"}`
- [ ] Gauge: `search_zero_result_rate{engine="..."}`
- [ ] Histogram: `search_latency_seconds{engine="..."}`
- [ ] Track: top 100 zero-result queries per day (find catalog gaps)
- [ ] Alert: zero-result rate > 30% sustained over 1 hour

### 29. Bulk Import / EDI Processing Has No Data Consistency Verification

**Current state:** `backend/app/services/import_service.py` handles bulk CSV/MARC
imports with dry-run and rollback support. `backend/app/services/edi/edi_processor.py`
and `edi_reconciliation.py` handle EDI data. No post-import verification exists.

**What you'd miss:** An import of 5,000 catalog records silently drops 200 due to
encoding issues. EDI reconciliation reports a mismatch but nobody sees it. Imported
records have truncated fields or missing relationships.

**What to add:**
- [ ] Counter: `import_records_total{format="csv|marc|edi", status="inserted|updated|skipped|error"}`
- [ ] Post-import verification: count imported vs. expected, spot-check field integrity
- [ ] Alert: import skip/error rate > 2%
- [ ] Dashboard: import history with success rates and error breakdowns
- [ ] EDI reconciliation mismatch alert: any variance > 0 items

### 30. External API Health Has No Centralized Dashboard

**Current state:** The system integrates with OpenLibrary, Google Books, iTunes,
MusicBrainz, OMDB, VIAF, Library of Congress, OverDrive, Stripe, Twilio, SendGrid,
Mailchimp, and geocoding services. Each is called independently with no unified
view of external dependency health.

**What you'd miss:** Google Books API starts returning 429s. The metadata enrichment
pipeline silently returns partial results. You see "some books missing cover images"
in patron complaints weeks later.

**What to add:**
- [ ] Counter: `external_api_call_total{service="...", status="2xx|4xx|5xx|timeout"}`
- [ ] Histogram: `external_api_latency_seconds{service="..."}`
- [ ] Alert: any external API error rate > 10% over 5 minutes
- [ ] Alert: any external API P95 latency > 5 seconds
- [ ] Dashboard: external dependency health matrix (service x status x latency)
- [ ] Gauge: `external_api_rate_limit_remaining{service="..."}` (where headers available)

---

## Summary Table

| # | Gap | Severity | Failure Mode | Detection Today |
|---|-----|----------|-------------|-----------------|
| 1 | Email has no retry/DLQ | CRITICAL | Lost password resets, notifications | None |
| 2 | SMS failures not aggregated | CRITICAL | Patron communication blackout | Log grep only |
| 3 | Fine calculation partial failures | CRITICAL | Revenue leakage | Manual audit |
| 4 | Batch commit rollback scope unknown | CRITICAL | Silent data loss | None |
| 5 | Redis down bypasses cache + rate limit | HIGH | Performance + security degradation | Indirect (DB latency) |
| 6 | Recommendation cache degradation | HIGH | Poor user experience | None |
| 7 | Circuit breaker state invisible | HIGH | Downstream failures undetected | None |
| 8 | Jobs that silently stop running | HIGH | All scheduled operations cease | None (except panic alerts) |
| 9 | Search data corruption swallowed | HIGH | Missing search results | Patron complaints |
| 10 | Notification effectiveness unknown | MEDIUM | Wasted notifications | None |
| 11 | Overdue notification de-dup fragile | MEDIUM | Patron spam or missed notices | Patron complaints |
| 12 | Data retention unverified | MEDIUM | Privacy violations or data loss | None |
| 13 | Account transition partial failures | MEDIUM | Stuck child accounts | Manual DB query |
| 14 | SendGrid config returns success | MEDIUM | All emails silently dropped | None |
| 15 | No frontend error tracking | MEDIUM | Broken UI invisible to backend | Patron complaints |
| 16 | No distributed tracing | MEDIUM | Can't debug slow requests | Manual log correlation |
| 17 | Scheduler registration mismatch | LOW | Job monitoring gaps | None |
| 18 | Connection pool wait time untracked | LOW | Cascading timeouts | Indirect |
| 19 | Cache warming failures silent | LOW | Degraded performance | None |
| 20 | Stale trending data undetected | LOW | Outdated recommendations | None |
| 21 | No response size monitoring | LOW | Performance regression | None |
| 22 | Error rates not segmented by domain | LOW | Critical flow errors buried in noise | Generic 5xx alerts |
| 23 | Hold queue fairness unmonitored | LOW | Stuck holds, patron frustration | Manual queries |
| 24 | Outreach stats not idempotent | LOW | Duplicate IMLS reports | None |
| 25 | Job duration trends untracked | LOW | Growing processing times | None |
| 26 | No payment reconciliation or fraud detection | HIGH | Revenue leaks, unauthorized waivers | Manual audit |
| 27 | Webhook replay/lag undetected | MEDIUM | Duplicate notifications, stale events | None |
| 28 | Search quality metrics absent | MEDIUM | Patrons can't find items that exist | Patron complaints |
| 29 | Import/EDI data consistency unverified | MEDIUM | Silent data loss during imports | Manual spot checks |
| 30 | External API health not centralized | HIGH | Metadata degradation, silent service failures | Per-service log grep |

---

## Implementation Priority

**Phase 1 - Stop losing data (Week 1):**
- Items 1, 2, 4, 14: Email/SMS retry queue, batch commit safety, config validation
- Item 8: Dead man's switch for all critical scheduled jobs
- Item 26: Payment reconciliation (financial data is irreplaceable)

**Phase 2 - Know when things degrade (Week 2-3):**
- Items 3, 5, 7: Job failure ratios, Redis fallback metrics, circuit breaker events
- Item 9: Replace bare `pass` with counters in autocomplete/bibframe services
- Item 15: Frontend Sentry integration
- Item 30: External API health dashboard (single pane of glass)

**Phase 3 - Understand system behavior (Week 4+):**
- Items 6, 10, 16, 22: Recommendation cache metrics, notification effectiveness,
  distributed tracing, domain-segmented error rates
- Items 11, 12, 13: Notification tracking table, retention verification, transition
  reconciliation
- Items 27, 28, 29: Webhook idempotency, search quality, import verification

**Phase 4 - Operational excellence (Ongoing):**
- Items 17-25: Connection pool metrics, cache warming, trending freshness, response
  sizes, hold queue fairness, outreach idempotency, job duration trends
