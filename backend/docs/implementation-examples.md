<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Journey Instrumentation - Implementation Examples

This document provides ready-to-use code examples and SQL queries for implementing the journey instrumentation system.

---

## Part 1: Event Intake API (Python Flask Example)

```python
# /app/events.py - Event intake endpoint

from flask import Blueprint, request, jsonify
from datetime import datetime, timezone, timedelta
import json
import hmac
import hashlib
import uuid
import logging
from functools import wraps
import redis

# Configuration
MAX_PAYLOAD_SIZE = 1_000_000  # 1MB
MAX_EVENTS_PER_REQUEST = 100
MIN_TIME_WINDOW = 86400  # 24 hours in seconds
RATE_LIMIT_EVENTS_PER_MINUTE = 1000

# Logging setup
logger = logging.getLogger(__name__)
r = redis.Redis(host='redis', port=6379, db=0)

# Blueprint
events_bp = Blueprint('events', __name__, url_prefix='/api/v1')

# Known event types (from taxonomy)
KNOWN_EVENT_TYPES = {
    'patron.search.initiated',
    'patron.search.completed',
    'patron.title.viewed',
    'patron.hold.initiated',
    'patron.hold.completed',
    'patron.hold.abandoned',
    'patron.hold.failed',
    'patron.hold.canceled',
    'patron.registration.initiated',
    'patron.registration_form.started',
    'patron.registration_form.section_completed',
    'patron.address.verified',
    'patron.identity.verified',
    'patron.library_card.generated',
    'patron.registration.completed',
    'patron.registration.abandoned',
    'patron.registration.failed',
    'patron.renewal.initiated',
    'patron.renewal.eligibility_checked',
    'patron.renewal.processed',
    'patron.renewal.completed',
    'patron.renewal.failed',
    'patron.renewal.abandoned',
    'patron.account.login_initiated',
    'patron.account.auth_attempted',
    'patron.account.login_successful',
    'patron.account.login_failed',
    'patron.account.task_initiated',
    'patron.account.task_step_completed',
    'patron.account.task_completed',
    'patron.account.task_abandoned',
    'patron.account.task_failed',
    'staff.checkin.session_started',
    'staff.checkin.item_scanned',
    'staff.checkin.item_validated',
    'staff.checkin.item_status_updated',
    'staff.checkin.condition_assessed',
    'staff.checkin.hold_notification_queued',
    'staff.checkin.completed',
    'staff.checkin.item_failed',
    'staff.checkin.session_interrupted',
    'staff.checkin.system_error',
}

# Event schema definitions (simplified example)
EVENT_SCHEMAS = {
    'patron.search.initiated': {
        'required_properties': [
            'device_type', 'user_status', 'accessibility_mode',
            'search_method', 'search_query_length'
        ],
        'optional_properties': [
            'search_filters_applied', 'browser_type', 'ip_country'
        ]
    },
    'patron.hold.completed': {
        'required_properties': [
            'hold_id', 'hold_position_in_queue', 'total_journey_time_ms'
        ],
        'optional_properties': [
            'estimated_ready_date', 'notification_method'
        ]
    },
    # ... more schemas as defined in taxonomy
}

# PII Detection
PII_KEYWORDS = {
    'email', 'phone', 'mobile', 'cell', 'telephone',
    'name', 'first_name', 'last_name', 'full_name',
    'address', 'street', 'city', 'zipcode', 'postal_code', 'zip',
    'ssn', 'social_security', 'credit_card', 'card_number',
    'patron_name', 'patron_email', 'staff_name',
    'birthdate', 'dob', 'date_of_birth',
}


class ValidationError(Exception):
    def __init__(self, code, message, details=None):
        self.code = code
        self.message = message
        self.details = details or {}


class AuthenticationError(Exception):
    def __init__(self, message):
        self.message = message


class RateLimitError(Exception):
    def __init__(self, retry_after):
        self.retry_after = retry_after


def check_rate_limit(client_id, ip_address):
    """Check rate limits for client and IP"""
    # Per-client limit: 1000 events/minute
    client_key = f"ratelimit:client:{client_id}"
    client_usage = r.incr(client_key)
    if client_usage == 1:
        r.expire(client_key, 60)

    if client_usage > RATE_LIMIT_EVENTS_PER_MINUTE:
        raise RateLimitError(retry_after=60)

    # Per-IP limit: 5000 events/minute
    ip_key = f"ratelimit:ip:{ip_address}"
    ip_usage = r.incr(ip_key)
    if ip_usage == 1:
        r.expire(ip_key, 60)

    if ip_usage > 5000:
        raise RateLimitError(retry_after=60)

    # Global limit: 1M events/minute
    global_key = "ratelimit:global"
    global_usage = r.incr(global_key)
    if global_usage == 1:
        r.expire(global_key, 60)

    if global_usage > 1_000_000:
        raise RateLimitError(retry_after=10)


def verify_signature(body, signature, timestamp, client_secret):
    """Verify HMAC-SHA256 signature"""
    message = f"{timestamp}.{body}".encode('utf-8')
    expected_signature = hmac.new(
        client_secret.encode('utf-8'),
        message,
        hashlib.sha256
    ).hexdigest()

    # Use constant-time comparison to prevent timing attacks
    return hmac.compare_digest(signature, expected_signature)


def check_pii(obj, path=""):
    """Recursively check for PII in event properties"""
    if isinstance(obj, dict):
        for key, value in obj.items():
            new_path = f"{path}.{key}" if path else key

            # Check if key name contains PII keywords
            if any(pii in key.lower() for pii in PII_KEYWORDS):
                raise ValidationError(
                    'PII_DETECTED',
                    f'Event contains PII field: {new_path}'
                )

            # Check string values for PII patterns
            if isinstance(value, str):
                if '@' in value and '.' in value:  # Possible email
                    raise ValidationError(
                        'PII_DETECTED',
                        f'Possible email in {new_path}'
                    )
                if value.startswith('+1') or len(value) == 10:  # Phone pattern
                    if value.isdigit() or value[1:].isdigit():
                        raise ValidationError(
                            'PII_DETECTED',
                            f'Possible phone number in {new_path}'
                        )

            # Recurse into nested objects
            check_pii(value, new_path)

    elif isinstance(obj, list):
        for i, item in enumerate(obj):
            check_pii(item, f"{path}[{i}]")


def validate_event(event, index):
    """Validate a single event"""
    # Required fields for all events
    required_fields = ['event_type', 'timestamp', 'session_id', 'properties']

    for field in required_fields:
        if field not in event:
            raise ValidationError(
                'SCHEMA_VALIDATION_FAILED',
                f'Event {index}: Missing required field: {field}'
            )

    event_type = event['event_type']

    # Validate event_type is known
    if event_type not in KNOWN_EVENT_TYPES:
        raise ValidationError(
            'SCHEMA_VALIDATION_FAILED',
            f'Event {index}: Unknown event_type: {event_type}'
        )

    # Validate timestamp format (ISO 8601)
    try:
        event_time = datetime.fromisoformat(
            event['timestamp'].replace('Z', '+00:00')
        )
    except (ValueError, AttributeError):
        raise ValidationError(
            'SCHEMA_VALIDATION_FAILED',
            f'Event {index}: Invalid timestamp format (must be ISO 8601)'
        )

    # Validate timestamp is not in future (allow 60 second clock skew)
    now = datetime.now(timezone.utc)
    if (event_time - now).total_seconds() > 60:
        raise ValidationError(
            'SCHEMA_VALIDATION_FAILED',
            f'Event {index}: Timestamp is in the future'
        )

    # Validate timestamp not too old (> 24 hours)
    if (now - event_time).total_seconds() > MIN_TIME_WINDOW:
        raise ValidationError(
            'SCHEMA_VALIDATION_FAILED',
            f'Event {index}: Timestamp is too old (> 24 hours)'
        )

    # Validate session_id format (should look like a UUID or session ID)
    if not isinstance(event['session_id'], str) or len(event['session_id']) < 10:
        raise ValidationError(
            'SCHEMA_VALIDATION_FAILED',
            f'Event {index}: Invalid session_id format'
        )

    # Check for PII in properties
    check_pii(event['properties'], f"event[{index}].properties")

    # Event-specific schema validation
    if event_type in EVENT_SCHEMAS:
        schema = EVENT_SCHEMAS[event_type]
        properties = event['properties']

        # Check required properties
        for required_prop in schema.get('required_properties', []):
            if required_prop not in properties:
                raise ValidationError(
                    'SCHEMA_VALIDATION_FAILED',
                    f'Event {index}: Missing required property: {required_prop}'
                )

    return event


def validate_request_body(body):
    """Validate request body structure and size"""
    # Check payload size
    if len(body) > MAX_PAYLOAD_SIZE:
        raise ValidationError(
            'PAYLOAD_TOO_LARGE',
            f'Request payload exceeds {MAX_PAYLOAD_SIZE} bytes'
        )

    # Parse JSON
    try:
        payload = json.loads(body)
    except json.JSONDecodeError as e:
        raise ValidationError(
            'INVALID_JSON',
            f'Request body is not valid JSON: {str(e)}'
        )

    # Validate structure
    if 'events' not in payload:
        raise ValidationError(
            'MISSING_FIELD',
            'Request must contain "events" array'
        )

    if not isinstance(payload['events'], list):
        raise ValidationError(
            'SCHEMA_VALIDATION_FAILED',
            '"events" must be an array'
        )

    if len(payload['events']) == 0:
        raise ValidationError(
            'SCHEMA_VALIDATION_FAILED',
            'events array cannot be empty'
        )

    if len(payload['events']) > MAX_EVENTS_PER_REQUEST:
        raise ValidationError(
            'TOO_MANY_EVENTS',
            f'Maximum {MAX_EVENTS_PER_REQUEST} events per request'
        )

    return payload


@events_bp.route('/events', methods=['POST'])
def handle_events():
    """
    POST /api/v1/events

    Handle incoming events from clients
    """
    request_id = request.headers.get('X-Request-ID', str(uuid.uuid4()))

    try:
        # 1. Authentication
        client_id = request.headers.get('X-Client-ID')
        signature = request.headers.get('X-Signature')
        timestamp = request.headers.get('X-Timestamp')

        if not all([client_id, signature, timestamp]):
            return jsonify({
                'status': 'error',
                'error_code': 'MISSING_AUTH_HEADERS',
                'request_id': request_id
            }), 401

        # Verify timestamp not too old (prevent replay)
        try:
            request_time = datetime.fromisoformat(
                timestamp.replace('Z', '+00:00')
            )
        except ValueError:
            return jsonify({
                'status': 'error',
                'error_code': 'INVALID_TIMESTAMP',
                'request_id': request_id
            }), 401

        if abs((datetime.now(timezone.utc) - request_time).total_seconds()) > 300:
            return jsonify({
                'status': 'error',
                'error_code': 'TIMESTAMP_TOO_OLD',
                'request_id': request_id
            }), 401

        # Look up client secret and verify signature
        client_secret = get_client_secret(client_id)
        if not client_secret:
            logger.warning(f"Unknown client: {client_id}")
            return jsonify({
                'status': 'error',
                'error_code': 'INVALID_CLIENT',
                'request_id': request_id
            }), 401

        if not verify_signature(request.data.decode('utf-8'), signature, timestamp, client_secret):
            logger.warning(f"Invalid signature from client: {client_id}")
            return jsonify({
                'status': 'error',
                'error_code': 'INVALID_SIGNATURE',
                'request_id': request_id
            }), 401

        # 2. Rate limiting
        check_rate_limit(client_id, request.remote_addr)

        # 3. Deduplication check
        dedup_key = f"dedup:{request_id}"
        cached_response = r.get(dedup_key)
        if cached_response:
            return json.loads(cached_response), 200

        # 4. Validate request body
        payload = validate_request_body(request.data.decode('utf-8'))

        # 5. Validate each event
        validated_events = []
        errors = []

        for i, event in enumerate(payload['events']):
            try:
                validated_event = validate_event(event, i)
                validated_events.append(validated_event)
            except ValidationError as e:
                errors.append({
                    'event_index': i,
                    'error_code': e.code,
                    'error_message': e.message
                })

        # 6. Return partial success or full success
        if len(errors) == len(payload['events']):
            # All events invalid
            return jsonify({
                'status': 'error',
                'error_code': 'ALL_EVENTS_INVALID',
                'errors': errors,
                'request_id': request_id
            }), 400

        # 7. Process valid events
        client_info = {
            'client_id': client_id,
            'client_version': payload.get('client_version'),
            'client_type': payload.get('client_type'),
            'request_id': request_id
        }

        # Queue events for processing
        enqueue_events_for_processing(validated_events, client_info)

        # 8. Build response
        response_data = {
            'status': 'partial_success' if errors else 'success',
            'events_received': len(payload['events']),
            'events_accepted': len(validated_events),
            'request_id': request_id
        }

        if errors:
            response_data['errors'] = errors

        response_json = json.dumps(response_data)

        # Cache response for 24 hours
        r.setex(dedup_key, 86400, response_json)

        logger.info(
            "events_processed",
            extra={
                'request_id': request_id,
                'client_id': client_id,
                'events_accepted': len(validated_events),
                'events_failed': len(errors)
            }
        )

        return jsonify(response_data), 200 if not errors else 207

    except RateLimitError as e:
        logger.warning(f"Rate limit exceeded: {request.remote_addr}")
        return jsonify({
            'status': 'error',
            'error_code': 'RATE_LIMITED',
            'retry_after_seconds': e.retry_after,
            'request_id': request_id
        }), 429

    except ValidationError as e:
        return jsonify({
            'status': 'error',
            'error_code': e.code,
            'error_message': e.message,
            'request_id': request_id
        }), 400

    except Exception as e:
        logger.error(f"Unexpected error: {str(e)}", exc_info=True)
        return jsonify({
            'status': 'error',
            'error_code': 'INTERNAL_ERROR',
            'request_id': request_id
        }), 500


def enqueue_events_for_processing(events, client_info):
    """
    Enqueue events for asynchronous processing

    Could use Kafka, RabbitMQ, or simple background tasks
    """
    # Option 1: Kafka (production)
    # producer.send_batch(events, client_info)

    # Option 2: Background tasks
    for event in events:
        # Store to persistent storage
        asyncio.create_task(
            store_event_to_warehouse(event, client_info)
        )

        # Update real-time metrics
        asyncio.create_task(
            update_realtime_metrics(event)
        )


async def store_event_to_warehouse(event, client_info):
    """Store event to BigQuery"""
    try:
        enriched_event = {
            **event,
            '_ingestion_timestamp': datetime.now(timezone.utc).isoformat(),
            '_event_date': event['timestamp'][:10],
            '_client_info': client_info
        }

        # Insert to BigQuery
        # This would use google-cloud-bigquery library
        pass

    except Exception as e:
        logger.error(f"Failed to store event: {str(e)}")


async def update_realtime_metrics(event):
    """Update real-time metrics in Redis"""
    try:
        event_type = event['event_type']
        properties = event['properties']

        # Build segment key
        segment_key = (
            f"funnel:{event_type}:"
            f"device_{properties.get('device_type', 'unknown')}|"
            f"user_{properties.get('user_status', 'unknown')}|"
            f"a11y_{properties.get('accessibility_mode', False)}"
        )

        # Increment counter
        r.incr(segment_key)

        # Set expiration (24 hours for time-series)
        r.expire(segment_key, 86400)

        # Also update time-series for alert checking
        current_hour = int(time.time() / 3600) * 3600
        timeseries_key = f"ts:{event_type}:{current_hour}"
        r.incr(timeseries_key)

    except Exception as e:
        logger.error(f"Failed to update metrics: {str(e)}")


def get_client_secret(client_id):
    """Look up client secret from config or database"""
    # In production, this would query a client credentials database
    # For now, check environment or config
    import os
    return os.getenv(f'CLIENT_SECRET_{client_id}')
```

---

## Part 2: Real-Time Metrics Collection (Redis)

```python
# /app/metrics.py - Real-time metrics aggregation

import redis
import time
from datetime import datetime, timedelta
import json

class RealtimeMetrics:
    def __init__(self, redis_host='localhost', redis_port=6379):
        self.r = redis.Redis(host=redis_host, port=redis_port, db=0)

    def get_funnel_metrics(self, event_type, segment_filters=None):
        """
        Get current funnel metrics for an event type

        Example:
            get_funnel_metrics('patron.hold.completed', {
                'device_type': 'mobile',
                'user_status': 'returning'
            })
        """
        segment_key = self._build_segment_key(event_type, segment_filters)
        count = self.r.get(segment_key)
        return int(count) if count else 0

    def get_hourly_completion_rate(self, entry_event, completion_event, hours=24):
        """
        Calculate completion rate for past N hours

        Example:
            get_hourly_completion_rate(
                'patron.search.initiated',
                'patron.hold.completed',
                hours=24
            )
        """
        rates = []

        for i in range(hours):
            hours_ago = hours - i
            hour_timestamp = int((time.time() - (hours_ago * 3600)) / 3600) * 3600

            entry_key = f"ts:{entry_event}:{hour_timestamp}"
            completion_key = f"ts:{completion_event}:{hour_timestamp}"

            entry_count = int(self.r.get(entry_key) or 0)
            completion_count = int(self.r.get(completion_key) or 0)

            if entry_count > 0:
                rate = (completion_count / entry_count) * 100
            else:
                rate = 0

            rates.append({
                'hour': datetime.fromtimestamp(hour_timestamp).isoformat(),
                'entry_count': entry_count,
                'completion_count': completion_count,
                'completion_rate': rate
            })

        return rates

    def check_alert_condition(self, journey_name, metric_name, condition):
        """
        Check if current metrics meet alert condition

        Example:
            check_alert_condition(
                'search_hold',
                'completion_rate',
                {'below': 50}  # Alert if < 50%
            )
        """
        # Get current value
        current_value = self.get_current_metric(journey_name, metric_name)

        # Evaluate condition
        if 'below' in condition and current_value < condition['below']:
            return True
        if 'above' in condition and current_value > condition['above']:
            return True
        if 'change_percent' in condition:
            baseline = self.get_baseline_metric(journey_name, metric_name)
            pct_change = ((current_value - baseline) / baseline) * 100
            if abs(pct_change) > condition['change_percent']:
                return True

        return False

    def get_segment_breakdown(self, event_type):
        """
        Get metrics broken down by all segments

        Returns dict with completion rates by:
        - device_type
        - user_status
        - accessibility_mode
        """
        breakdown = {
            'device_type': {},
            'user_status': {},
            'accessibility_mode': {}
        }

        # Get all matching keys from Redis
        pattern = f"funnel:{event_type}:*"
        keys = self.r.keys(pattern)

        for key in keys:
            # Parse key: funnel:event_type:device_X|user_Y|a11y_Z
            parts = key.decode().split(':')[2]  # Get the segment part

            segments = {}
            for pair in parts.split('|'):
                segment_type, value = pair.split('_', 1)
                segments[segment_type] = value

            count = int(self.r.get(key) or 0)

            # Add to breakdown
            if 'device' in segments:
                device = segments['device']
                breakdown['device_type'][device] = \
                    breakdown['device_type'].get(device, 0) + count

            if 'user' in segments:
                user_type = segments['user']
                breakdown['user_status'][user_type] = \
                    breakdown['user_status'].get(user_type, 0) + count

            if 'a11y' in segments:
                a11y = segments['a11y'] == 'True'
                key_name = 'enabled' if a11y else 'disabled'
                breakdown['accessibility_mode'][key_name] = \
                    breakdown['accessibility_mode'].get(key_name, 0) + count

        return breakdown

    def _build_segment_key(self, event_type, filters=None):
        """Build segment key from event type and filters"""
        if not filters:
            return f"funnel:{event_type}:*"

        segment_parts = []
        for segment_type in ['device_type', 'user_status', 'accessibility_mode']:
            if segment_type in filters:
                value = filters[segment_type]
                if segment_type == 'device_type':
                    segment_parts.append(f"device_{value}")
                elif segment_type == 'user_status':
                    segment_parts.append(f"user_{value}")
                elif segment_type == 'accessibility_mode':
                    segment_parts.append(f"a11y_{value}")

        key = f"funnel:{event_type}:" + "|".join(segment_parts)
        return key

    def get_current_metric(self, journey_name, metric_name):
        """Get current metric value (simplified)"""
        key = f"metric:{journey_name}:{metric_name}:current"
        value = self.r.get(key)
        return float(value) if value else 0

    def get_baseline_metric(self, journey_name, metric_name):
        """Get baseline metric (average of last 4 weeks, same hour)"""
        key = f"metric:{journey_name}:{metric_name}:baseline"
        value = self.r.get(key)
        return float(value) if value else 0
```

---

## Part 3: Analytics Queries (BigQuery SQL)

```sql
-- Query 1: Basic funnel analysis
-- Calculate completion rates for Search→Hold journey

SELECT
    TIMESTAMP_TRUNC(timestamp, DAY) as event_date,
    device_type,
    user_status,
    accessibility_mode,

    COUNT(DISTINCT CASE WHEN event_type = 'patron.search.initiated'
                       THEN session_id END) as initiated_count,

    COUNT(DISTINCT CASE WHEN event_type = 'patron.search.completed'
                       THEN session_id END) as search_completed_count,

    COUNT(DISTINCT CASE WHEN event_type = 'patron.title.viewed'
                       THEN session_id END) as title_viewed_count,

    COUNT(DISTINCT CASE WHEN event_type = 'patron.hold.initiated'
                       THEN session_id END) as hold_initiated_count,

    COUNT(DISTINCT CASE WHEN event_type = 'patron.hold.completed'
                       THEN session_id END) as hold_completed_count,

    -- Calculate rates
    ROUND(100 * COUNT(DISTINCT CASE WHEN event_type = 'patron.search.completed'
                                     THEN session_id END) /
          NULLIF(COUNT(DISTINCT CASE WHEN event_type = 'patron.search.initiated'
                                      THEN session_id END), 0), 2) as search_completion_rate,

    ROUND(100 * COUNT(DISTINCT CASE WHEN event_type = 'patron.hold.completed'
                                     THEN session_id END) /
          NULLIF(COUNT(DISTINCT CASE WHEN event_type = 'patron.search.initiated'
                                      THEN session_id END), 0), 2) as overall_completion_rate

FROM
    `project.dataset.patron_events`
WHERE
    event_date >= CURRENT_DATE() - 30
    AND event_type IN (
        'patron.search.initiated',
        'patron.search.completed',
        'patron.title.viewed',
        'patron.hold.initiated',
        'patron.hold.completed'
    )
GROUP BY
    event_date,
    device_type,
    user_status,
    accessibility_mode
ORDER BY
    event_date DESC,
    device_type,
    user_status;


-- Query 2: Drop-off point analysis
-- Identify where users abandon the hold journey

WITH journey_events AS (
    SELECT
        session_id,
        event_type,
        timestamp,
        ROW_NUMBER() OVER (PARTITION BY session_id ORDER BY timestamp) as event_seq,
        properties
    FROM
        `project.dataset.patron_events`
    WHERE
        event_type IN (
            'patron.search.initiated',
            'patron.search.completed',
            'patron.title.viewed',
            'patron.hold.initiated',
            'patron.hold.completed',
            'patron.hold.abandoned',
            'patron.hold.failed'
        )
        AND event_date >= CURRENT_DATE() - 7
),

abandoned_sessions AS (
    SELECT
        session_id,
        MAX(CASE WHEN event_type IN ('patron.hold.completed') THEN 1 ELSE 0 END) as completed,
        MAX(CASE WHEN event_type IN ('patron.hold.abandoned', 'patron.hold.failed') THEN 1 ELSE 0 END) as abandoned
    FROM
        journey_events
    GROUP BY
        session_id
    HAVING
        completed = 0 AND abandoned = 1
)

SELECT
    je.event_type as last_event_before_abandon,
    EXTRACT(DATE FROM je.timestamp) as event_date,
    COUNT(DISTINCT je.session_id) as sessions_abandoned,
    JSON_EXTRACT_SCALAR(je.properties, '$.device_type') as device_type,
    JSON_EXTRACT_SCALAR(je.properties, '$.user_status') as user_status
FROM
    journey_events je
    INNER JOIN abandoned_sessions a ON je.session_id = a.session_id
WHERE
    (je.session_id, je.event_seq) IN (
        SELECT session_id, MAX(event_seq)
        FROM journey_events
        WHERE session_id IN (SELECT session_id FROM abandoned_sessions)
        GROUP BY session_id
    )
GROUP BY
    event_date,
    last_event_before_abandon,
    device_type,
    user_status
ORDER BY
    sessions_abandoned DESC;


-- Query 3: Time-to-completion analysis
-- Calculate percentiles for journey duration

WITH session_journeys AS (
    SELECT
        session_id,
        MIN(CASE WHEN event_type = 'patron.search.initiated' THEN timestamp END) as journey_start,
        MAX(CASE WHEN event_type = 'patron.hold.completed' THEN timestamp END) as journey_end,
        ARRAY_AGG(DISTINCT JSON_EXTRACT_SCALAR(properties, '$.device_type')) as device_types,
        ARRAY_AGG(DISTINCT JSON_EXTRACT_SCALAR(properties, '$.user_status')) as user_statuses
    FROM
        `project.dataset.patron_events`
    WHERE
        event_type IN (
            'patron.search.initiated',
            'patron.hold.completed'
        )
        AND event_date >= CURRENT_DATE() - 7
    GROUP BY
        session_id
    HAVING
        journey_start IS NOT NULL
        AND journey_end IS NOT NULL
)

SELECT
    EXTRACT(DATE FROM journey_start) as event_date,
    device_types[OFFSET(0)] as device_type,
    user_statuses[OFFSET(0)] as user_status,

    COUNT(*) as completed_journeys,

    APPROX_QUANTILES(
        TIMESTAMP_DIFF(journey_end, journey_start, SECOND),
        100
    )[OFFSET(50)] as p50_seconds,

    APPROX_QUANTILES(
        TIMESTAMP_DIFF(journey_end, journey_start, SECOND),
        100
    )[OFFSET(90)] as p90_seconds,

    APPROX_QUANTILES(
        TIMESTAMP_DIFF(journey_end, journey_start, SECOND),
        100
    )[OFFSET(99)] as p99_seconds
FROM
    session_journeys
WHERE
    journey_end IS NOT NULL
GROUP BY
    event_date,
    device_type,
    user_status
ORDER BY
    event_date DESC;


-- Query 4: Accessibility impact analysis
-- Compare completion rates for accessibility-enabled vs disabled

SELECT
    EXTRACT(DATE FROM timestamp) as event_date,
    JSON_EXTRACT_SCALAR(properties, '$.accessibility_mode') as accessibility_enabled,

    COUNT(DISTINCT CASE WHEN event_type = 'patron.hold.completed'
                       THEN session_id END) as completed_holds,

    COUNT(DISTINCT CASE WHEN event_type = 'patron.search.initiated'
                       THEN session_id END) as search_initiated,

    ROUND(100 * COUNT(DISTINCT CASE WHEN event_type = 'patron.hold.completed'
                                     THEN session_id END) /
          NULLIF(COUNT(DISTINCT CASE WHEN event_type = 'patron.search.initiated'
                                      THEN session_id END), 0), 2) as completion_rate
FROM
    `project.dataset.patron_events`
WHERE
    event_type IN (
        'patron.search.initiated',
        'patron.hold.completed'
    )
    AND event_date >= CURRENT_DATE() - 30
GROUP BY
    event_date,
    accessibility_enabled
ORDER BY
    event_date DESC,
    accessibility_enabled;


-- Query 5: Staff check-in accuracy by station

SELECT
    EXTRACT(DATE FROM timestamp) as event_date,
    JSON_EXTRACT_SCALAR(properties, '$.checkout_station_id') as station_id,

    -- Session metrics
    COUNT(DISTINCT CASE WHEN event_type = 'staff.checkin.session_started'
                       THEN JSON_EXTRACT_SCALAR(properties, '$.session_id') END) as sessions,

    -- Item metrics
    COUNT(DISTINCT CASE WHEN event_type = 'staff.checkin.item_scanned'
                       THEN JSON_EXTRACT_SCALAR(properties, '$.item_barcode') END) as items_scanned,

    COUNT(DISTINCT CASE WHEN event_type = 'staff.checkin.item_validated'
                       AND JSON_EXTRACT_SCALAR(properties, '$.validation_success') = 'true'
                       THEN JSON_EXTRACT_SCALAR(properties, '$.item_barcode') END) as items_valid,

    COUNT(DISTINCT CASE WHEN event_type = 'staff.checkin.item_status_updated'
                       THEN JSON_EXTRACT_SCALAR(properties, '$.item_barcode') END) as items_updated,

    -- Accuracy rate
    ROUND(100 * COUNT(DISTINCT CASE WHEN event_type = 'staff.checkin.item_status_updated'
                                     THEN JSON_EXTRACT_SCALAR(properties, '$.item_barcode') END) /
          NULLIF(COUNT(DISTINCT CASE WHEN event_type = 'staff.checkin.item_scanned'
                                      THEN JSON_EXTRACT_SCALAR(properties, '$.item_barcode') END), 0), 2) as accuracy_rate
FROM
    `project.dataset.staff_events`
WHERE
    event_type IN (
        'staff.checkin.session_started',
        'staff.checkin.item_scanned',
        'staff.checkin.item_validated',
        'staff.checkin.item_status_updated'
    )
    AND event_date >= CURRENT_DATE() - 30
GROUP BY
    event_date,
    station_id
ORDER BY
    event_date DESC,
    accuracy_rate ASC  -- Lowest first to find problem stations
;
```

---

## Part 4: Event Client SDK (JavaScript)

```javascript
// /frontend/lib/journey-events.js - Event tracking SDK

class JourneyEventTracker {
    constructor(config = {}) {
        this.apiUrl = config.apiUrl || '/api/v1/events';
        this.clientId = config.clientId || this._getClientId();
        this.clientSecret = config.clientSecret;  // For signing requests
        this.sessionId = this._getOrCreateSessionId();
        this.userId = config.userId || this._getAnonymousUserId();
        this.batchSize = config.batchSize || 10;
        this.flushIntervalMs = config.flushIntervalMs || 30000;

        this.eventQueue = [];
        this.sessionContext = this._buildSessionContext();

        // Start periodic flush
        this.flushInterval = setInterval(() => {
            this.flush();
        }, this.flushIntervalMs);

        // Flush on page unload
        window.addEventListener('beforeunload', () => {
            this.flush();
        });
    }

    track(eventType, properties = {}) {
        """
        Track an event

        Example:
            tracker.track('patron.search.initiated', {
                'device_type': 'mobile',
                'search_method': 'keyword',
                'search_query_length': 15
            });
        """
        const event = {
            event_type: eventType,
            timestamp: new Date().toISOString(),
            session_id: this.sessionId,
            user_id: this.userId,
            properties: {
                ...this.sessionContext,
                ...properties
            }
        };

        // Validate event
        if (!this._validateEvent(event)) {
            console.error('Invalid event:', event);
            return;
        }

        // Add to queue
        this.eventQueue.push(event);

        // Flush if queue is full
        if (this.eventQueue.length >= this.batchSize) {
            this.flush();
        }

        // Log for debugging
        if (config.debug) {
            console.debug('Event tracked:', eventType, properties);
        }
    }

    async flush() {
        """Flush queued events to server"""
        if (this.eventQueue.length === 0) {
            return;
        }

        const eventsToSend = this.eventQueue.splice(0, this.batchSize);
        const requestId = this._generateRequestId();

        try {
            const response = await this._sendEvents(eventsToSend, requestId);

            if (response.status === 'success' || response.status === 'partial_success') {
                console.log(`Sent ${response.events_accepted} events`);

                if (response.errors) {
                    console.warn('Some events failed:', response.errors);
                }
            } else {
                console.error('Failed to send events:', response);
                // Re-queue events for retry
                this.eventQueue.unshift(...eventsToSend);
            }
        } catch (error) {
            console.error('Error sending events:', error);
            // Re-queue events for retry
            this.eventQueue.unshift(...eventsToSend);
        }
    }

    async _sendEvents(events, requestId) {
        """Send events to API with signature"""
        const timestamp = new Date().toISOString();
        const payload = {
            events: events,
            client_version: this.clientVersion,
            client_type: 'web_app'
        };

        const bodyString = JSON.stringify(payload);
        const signature = this._computeSignature(bodyString, timestamp);

        const response = await fetch(this.apiUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-Client-ID': this.clientId,
                'X-Request-ID': requestId,
                'X-Timestamp': timestamp,
                'X-Signature': signature
            },
            body: bodyString
        });

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        return await response.json();
    }

    _computeSignature(body, timestamp) {
        """Compute HMAC-SHA256 signature"""
        if (!this.clientSecret) {
            return '';  // No signature if no secret provided
        }

        const message = `${timestamp}.${body}`;
        // Note: In browser, you'd need to use crypto.subtle.sign() or a library
        // This is pseudocode - actual implementation depends on your crypto setup
        return hmacSha256(this.clientSecret, message);
    }

    _validateEvent(event) {
        """Validate event structure"""
        const requiredFields = ['event_type', 'timestamp', 'session_id', 'user_id', 'properties'];

        for (const field of requiredFields) {
            if (!event[field]) {
                return false;
            }
        }

        // Check for PII in properties
        const piiKeywords = ['email', 'phone', 'name', 'address', 'ssn'];
        for (const key of Object.keys(event.properties)) {
            if (piiKeywords.some(pii => key.toLowerCase().includes(pii))) {
                console.error('Event contains PII field:', key);
                return false;
            }
        }

        return true;
    }

    _buildSessionContext() {
        """Build session context from device/browser info"""
        return {
            device_type: this._getDeviceType(),
            device_os: this._getDeviceOS(),
            browser_type: this._getBrowserType(),
            user_status: 'returning',  // Should be set by app
            accessibility_mode: this._isAccessibilityModeEnabled(),
            ip_country: 'unknown'  // Set by server if needed
        };
    }

    _getDeviceType() {
        """Determine device type from user agent"""
        const ua = navigator.userAgent.toLowerCase();

        if (/mobile|android|iphone|ipad|tablet/.test(ua)) {
            if (/ipad|android|tablet/.test(ua)) {
                return 'tablet';
            }
            return 'mobile';
        }

        return 'desktop';
    }

    _getDeviceOS() {
        """Get device OS"""
        const ua = navigator.userAgent;

        if (ua.indexOf('Win') > -1) return 'Windows';
        if (ua.indexOf('Mac') > -1) return 'macOS';
        if (ua.indexOf('Android') > -1) return 'Android';
        if (ua.indexOf('iPhone') > -1 || ua.indexOf('iPad') > -1) return 'iOS';
        if (ua.indexOf('Linux') > -1) return 'Linux';

        return 'Unknown';
    }

    _getBrowserType() {
        """Get browser type"""
        const ua = navigator.userAgent;

        if (ua.indexOf('Chrome') > -1) return 'Chrome';
        if (ua.indexOf('Safari') > -1) return 'Safari';
        if (ua.indexOf('Firefox') > -1) return 'Firefox';
        if (ua.indexOf('Edge') > -1) return 'Edge';

        return 'Other';
    }

    _isAccessibilityModeEnabled() {
        """Check if accessibility mode is enabled"""
        // Check for screen reader
        if (navigator.msManipulationViewport) return true;

        // Check for high contrast mode
        const mediaQuery = window.matchMedia('(prefers-contrast: more)');
        if (mediaQuery.matches) return true;

        // Check for reduced motion
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            return true;
        }

        return false;
    }

    _getOrCreateSessionId() {
        """Get or create session ID"""
        const key = 'journey_session_id';
        let sessionId = sessionStorage.getItem(key);

        if (!sessionId) {
            sessionId = this._generateUUID();
            sessionStorage.setItem(key, sessionId);
        }

        return sessionId;
    }

    _getAnonymousUserId() {
        """Get or create anonymous user ID"""
        const key = 'journey_user_id';
        let userId = localStorage.getItem(key);

        if (!userId) {
            userId = this._generateUUID();
            localStorage.setItem(key, userId);
        }

        return userId;
    }

    _getClientId() {
        """Get client ID from config or default"""
        return 'web_patron_app_v2';
    }

    _generateUUID() {
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
            const r = Math.random() * 16 | 0;
            const v = c === 'x' ? r : (r & 0x3 | 0x8);
            return v.toString(16);
        });
    }

    _generateRequestId() {
        return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    destroy() {
        """Clean up tracker"""
        clearInterval(this.flushInterval);
        this.flush();
    }
}

// Export for use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = JourneyEventTracker;
}
```

---

## Part 5: Alert Evaluation Engine

```python
# /app/alerts.py - Real-time alert evaluation

import redis
from datetime import datetime, timedelta
import logging
from enum import Enum

logger = logging.getLogger(__name__)

class AlertSeverity(Enum):
    CRITICAL = 'critical'
    WARNING = 'warning'
    INFO = 'info'


class AlertRule:
    def __init__(self, name, journey, metric, condition, severity, evaluation_window_minutes=60):
        self.name = name
        self.journey = journey
        self.metric = metric
        self.condition = condition  # {'below': 50, 'window_hours': 1, 'sustained_checks': 2}
        self.severity = severity
        self.evaluation_window_minutes = evaluation_window_minutes

    def evaluate(self, current_value, baseline_value=None):
        """Check if alert condition is met"""
        if 'below' in self.condition:
            if current_value < self.condition['below']:
                return True

        if 'above' in self.condition:
            if current_value > self.condition['above']:
                return True

        if 'change_percent' in self.condition and baseline_value:
            pct_change = ((current_value - baseline_value) / baseline_value) * 100
            if abs(pct_change) > self.condition['change_percent']:
                return True

        return False


class AlertEvaluationEngine:
    """Evaluate alert rules and trigger notifications"""

    def __init__(self, redis_host='localhost', redis_port=6379):
        self.r = redis.Redis(host=redis_host, port=redis_port, db=0)

        # Define alert rules
        self.rules = self._initialize_alert_rules()

    def _initialize_alert_rules(self):
        """Initialize all alert rules from configuration"""
        return [
            # Search→Hold alerts
            AlertRule(
                name='hold_completion_drop',
                journey='search_hold',
                metric='completion_rate',
                condition={'below': 50},
                severity=AlertSeverity.CRITICAL,
                evaluation_window_minutes=60
            ),
            AlertRule(
                name='hold_completion_degradation',
                journey='search_hold',
                metric='completion_rate',
                condition={'below': 60, 'change_percent': 10},
                severity=AlertSeverity.WARNING,
                evaluation_window_minutes=240
            ),

            # Registration alerts
            AlertRule(
                name='registration_collapse',
                journey='register_onboard',
                metric='completion_rate',
                condition={'below': 50},
                severity=AlertSeverity.CRITICAL,
                evaluation_window_minutes=60
            ),

            # Staff check-in alerts
            AlertRule(
                name='checkin_accuracy_drop',
                journey='staff_checkin',
                metric='accuracy_rate',
                condition={'below': 90},
                severity=AlertSeverity.CRITICAL,
                evaluation_window_minutes=60
            ),

            # Login alerts
            AlertRule(
                name='login_failure_spike',
                journey='account_self_service',
                metric='login_success_rate',
                condition={'below': 90},
                severity=AlertSeverity.CRITICAL,
                evaluation_window_minutes=30
            ),
        ]

    def evaluate_all_journeys(self):
        """Evaluate all alert rules for all journeys"""
        alerts_triggered = []

        for rule in self.rules:
            # Get current metric value
            current_value = self._get_current_metric_value(rule.journey, rule.metric)

            # Get baseline for comparison
            baseline_value = self._get_baseline_metric_value(rule.journey, rule.metric)

            # Evaluate rule
            if rule.evaluate(current_value, baseline_value):
                # Check if alert was recently triggered (avoid spam)
                if not self._was_recently_triggered(rule.name):
                    alert = {
                        'name': rule.name,
                        'journey': rule.journey,
                        'metric': rule.metric,
                        'severity': rule.severity.value,
                        'current_value': current_value,
                        'baseline_value': baseline_value,
                        'condition': rule.condition,
                        'timestamp': datetime.now().isoformat(),
                        'investigation_url': self._build_investigation_url(rule)
                    }

                    alerts_triggered.append(alert)

                    # Record alert trigger
                    self._record_alert_trigger(rule.name)

                    # Send notification
                    self._send_alert_notification(alert, rule.severity)

        return alerts_triggered

    def _get_current_metric_value(self, journey, metric):
        """Get current metric value (last hour aggregated)"""
        # In production, would aggregate from Redis time-series
        key = f"metric:{journey}:{metric}:current"
        value = self.r.get(key)
        return float(value) if value else 0

    def _get_baseline_metric_value(self, journey, metric):
        """Get baseline metric (average of same hour, last 4 weeks)"""
        key = f"metric:{journey}:{metric}:baseline"
        value = self.r.get(key)
        return float(value) if value else 100

    def _was_recently_triggered(self, alert_name, hours=1):
        """Check if alert was recently triggered (avoid spam)"""
        key = f"alert:{alert_name}:last_triggered"
        last_triggered = self.r.get(key)

        if last_triggered:
            last_time = datetime.fromisoformat(last_triggered.decode())
            if (datetime.now(last_time.tzinfo) - last_time) < timedelta(hours=hours):
                return True

        return False

    def _record_alert_trigger(self, alert_name):
        """Record when alert was last triggered"""
        key = f"alert:{alert_name}:last_triggered"
        self.r.set(key, datetime.now().isoformat(), ex=86400)  # 24 hour expiration

    def _send_alert_notification(self, alert, severity):
        """Send alert notification via appropriate channel"""
        if severity == AlertSeverity.CRITICAL:
            # Page on-call engineer
            self._send_to_pagerduty(alert)
            # Slack critical channel
            self._send_to_slack_critical(alert)
            # SMS alert
            self._send_sms_alert(alert)

        elif severity == AlertSeverity.WARNING:
            # Slack warning channel
            self._send_to_slack_warning(alert)
            # Email team
            self._send_email_alert(alert)

        logger.warning(f"Alert triggered: {alert['name']}", extra=alert)

    def _send_to_pagerduty(self, alert):
        """Send critical alert to PagerDuty"""
        # Implementation would use PagerDuty API
        pass

    def _send_to_slack_critical(self, alert):
        """Send to Slack #incidents channel"""
        import os
        from slack_sdk import WebClient

        slack_token = os.getenv('SLACK_BOT_TOKEN')
        client = WebClient(token=slack_token)

        message = f"""
🚨 **{alert['name'].upper()}** - {alert['severity'].upper()}

Journey: {alert['journey']}
Metric: {alert['metric']}
Current Value: {alert['current_value']}
Baseline: {alert['baseline_value']}
Condition: {alert['condition']}

<{alert['investigation_url']}|View Investigation Dashboard>

Triggered: {alert['timestamp']}
        """

        client.chat_postMessage(
            channel='#incidents',
            text=message,
            mrkdwn=True
        )

    def _send_to_slack_warning(self, alert):
        """Send to Slack #analytics channel"""
        # Similar to above but different channel
        pass

    def _send_email_alert(self, alert):
        """Send email alert to team"""
        # Implementation would use email service
        pass

    def _send_sms_alert(self, alert):
        """Send SMS to on-call engineer"""
        # Implementation would use Twilio or similar
        pass

    def _build_investigation_url(self, rule):
        """Build URL to dashboard for investigating alert"""
        return (
            f"https://dashboard.example.com/journey/{rule.journey}"
            f"?metric={rule.metric}&alert={rule.name}"
        )


# Example usage
if __name__ == '__main__':
    engine = AlertEvaluationEngine()

    # Run evaluation every minute
    import schedule
    import time

    def run_evaluations():
        alerts = engine.evaluate_all_journeys()
        print(f"Evaluated {len(engine.rules)} rules, triggered {len(alerts)} alerts")

    schedule.every(1).minutes.do(run_evaluations)

    while True:
        schedule.run_pending()
        time.sleep(10)
```

---

## Summary

These implementation examples provide:

1. **Event Intake API**: Complete validation, authentication, deduplication
2. **Real-Time Metrics**: Redis-based aggregation and segmentation
3. **Analytics Queries**: SQL patterns for funnel, drop-off, timing analysis
4. **Client SDK**: JavaScript tracker for frontend instrumentation
5. **Alert Engine**: Rule evaluation and notification routing

All components follow the event taxonomy and requirements defined in the supporting documentation.

