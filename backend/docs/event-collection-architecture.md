<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Event Collection Architecture & Backend Implementation

## Overview

This document defines the backend infrastructure and APIs needed to collect, validate, transform, and store journey instrumentation events. It covers architecture patterns, API design, and implementation considerations.

---

## ARCHITECTURE OVERVIEW

### High-Level Data Flow

```
┌─────────────────────────────────────────────────────────────────┐
│ Frontend/Mobile/Staff Systems (Event Sources)                   │
│                                                                   │
│  - Patron Web App      - Mobile App      - Staff Terminal       │
│  - Search System       - Account Portal  - Check-in Device      │
└──────────────┬──────────────────────────────────────────────────┘
               │
               │ POST /events (HTTP)
               │ Batch events, queue events
               │
┌──────────────▼──────────────────────────────────────────────────┐
│ Event Intake & Validation Layer                                  │
│                                                                   │
│  - API Gateway / Load Balancer                                  │
│  - Request validation (schema, signatures)                      │
│  - Rate limiting & throttling                                   │
│  - Authentication (client cert, API key)                        │
└──────────────┬──────────────────────────────────────────────────┘
               │
               │ Validated events
               │
┌──────────────▼──────────────────────────────────────────────────┐
│ Event Processing (Streaming or Batch)                            │
│                                                                   │
│  Option A: Message Queue (Kafka/RabbitMQ)                      │
│    - Partition by session_id for ordering                       │
│    - Consumer for enrichment                                    │
│    - Consumer for real-time metrics                             │
│    - Consumer for persistent storage                            │
│                                                                   │
│  Option B: Direct Pipeline                                      │
│    - Simple request-response                                    │
│    - Async background jobs for processing                       │
└──────────────┬──────────────────────────────────────────────────┘
               │
               ├─────────────┬─────────────┬──────────────┐
               │             │             │              │
     ┌─────────▼──────┐  ┌───▼─────────┐  │    ┌────────▼──────┐
     │ Real-Time      │  │ Persistent  │  │    │ Analytics     │
     │ Metrics DB     │  │ Event Store │  │    │ Aggregation   │
     │ (Redis/Druid)  │  │ (BigQuery,  │  │    │ (ClickHouse,  │
     │                │  │  S3/Data    │  │    │  Snowflake)   │
     │ - Funnels      │  │  Warehouse) │  │    │               │
     │ - Live counts  │  │             │  │    │ - Hourly      │
     │ - Alerts       │  │ - Raw event │  │    │   metrics     │
     │                │  │   archive   │  │    │ - Segments    │
     │                │  │ - Audit log │  │    │ - Trends      │
     └────────────────┘  └─────────────┘  │    └───────────────┘
                                           │
                                  ┌────────▼─────────┐
                                  │ Analytics API    │
                                  │ Dashboard Query  │
                                  └──────────────────┘
```

---

## EVENT INTAKE API

### API Design

#### Endpoint: POST /api/v1/events

**Purpose**: Primary endpoint for event ingestion (patron-facing and staff-facing)

**Request Format**:
```json
{
  "events": [
    {
      "event_type": "patron.search.initiated",
      "timestamp": "2024-02-22T14:30:45.123Z",
      "session_id": "sess_abc123def456",
      "user_id": "usr_hash_xyz789",
      "properties": {
        "device_type": "mobile",
        "user_status": "returning",
        "accessibility_mode": false,
        "search_method": "keyword",
        "search_query_length": 15
      }
    },
    {
      "event_type": "patron.search.completed",
      "timestamp": "2024-02-22T14:30:52.456Z",
      "session_id": "sess_abc123def456",
      "user_id": "usr_hash_xyz789",
      "properties": {
        "results_count": 24,
        "time_to_results_ms": 7333,
        "search_method": "keyword",
        "has_filtering": false
      }
    }
  ],
  "client_version": "2.1.0",
  "client_type": "web_app"
}
```

**Request Headers**:
```
Content-Type: application/json
X-Client-ID: <client-identifier>
X-Request-ID: <unique-request-id>  (for idempotency)
X-Timestamp: 2024-02-22T14:30:52Z
X-Signature: <HMAC-SHA256>  (optional, for request verification)
```

**Response (200 OK)**:
```json
{
  "status": "success",
  "events_received": 2,
  "events_accepted": 2,
  "request_id": "req_xyz123"
}
```

**Response (207 Partial Success)**:
```json
{
  "status": "partial_success",
  "events_received": 2,
  "events_accepted": 1,
  "request_id": "req_xyz123",
  "errors": [
    {
      "event_index": 1,
      "error_code": "SCHEMA_VALIDATION_FAILED",
      "error_message": "Missing required property: results_count"
    }
  ]
}
```

**Response (400 Bad Request)**:
```json
{
  "status": "error",
  "error_code": "INVALID_REQUEST",
  "error_message": "Request validation failed",
  "request_id": "req_xyz123",
  "details": {
    "errors": [
      "Missing 'events' array in body",
      "Payload too large (max 1MB)"
    ]
  }
}
```

**Response (429 Too Many Requests)**:
```json
{
  "status": "error",
  "error_code": "RATE_LIMITED",
  "retry_after_seconds": 60,
  "request_id": "req_xyz123"
}
```

---

### API Implementation Details

#### Request Validation Pipeline

```python
# Pseudocode for validation pipeline

def validate_event_request(request):
    # 1. Size check
    if len(request.body) > 1_000_000:
        raise PayloadTooLargeError()

    # 2. JSON parsing
    try:
        payload = json.parse(request.body)
    except JSONDecodeError as e:
        raise InvalidJSONError(str(e))

    # 3. Structural validation
    if 'events' not in payload or not isinstance(payload['events'], list):
        raise MissingFieldError('events')

    if len(payload['events']) == 0:
        raise EmptyEventArrayError()

    if len(payload['events']) > 100:  # Max batch size
        raise TooManyEventsError()

    # 4. Schema validation per event
    errors = []
    validated_events = []

    for i, event in enumerate(payload['events']):
        try:
            validated_event = validate_event_schema(event)
            validated_events.append(validated_event)
        except SchemaValidationError as e:
            errors.append({
                'event_index': i,
                'error_code': 'SCHEMA_VALIDATION_FAILED',
                'error_message': str(e)
            })

    if len(errors) == len(payload['events']):
        # All events invalid
        raise AllEventsInvalidError(errors)

    return {
        'events': validated_events,
        'errors': errors,
        'partial_success': len(errors) > 0,
        'client_version': payload.get('client_version'),
        'client_type': payload.get('client_type')
    }

def validate_event_schema(event):
    # Required fields for all events
    required_fields = ['event_type', 'timestamp', 'session_id', 'properties']

    for field in required_fields:
        if field not in event:
            raise SchemaValidationError(f"Missing required field: {field}")

    # Validate timestamp format
    try:
        datetime.fromisoformat(event['timestamp'].replace('Z', '+00:00'))
    except ValueError:
        raise SchemaValidationError("Invalid timestamp format (must be ISO 8601)")

    # Validate timestamp is not in future (allow 60 second clock skew)
    event_time = datetime.fromisoformat(event['timestamp'].replace('Z', '+00:00'))
    if (event_time - datetime.now(timezone.utc)).total_seconds() > 60:
        raise SchemaValidationError("Event timestamp is in the future")

    # Validate timestamp not too old (> 24 hours)
    if (datetime.now(timezone.utc) - event_time).total_seconds() > 86400:
        raise SchemaValidationError("Event timestamp is too old (> 24 hours)")

    # Event-specific schema validation
    event_type = event['event_type']
    if event_type not in KNOWN_EVENT_TYPES:
        raise SchemaValidationError(f"Unknown event_type: {event_type}")

    schema = EVENT_SCHEMAS[event_type]
    schema.validate(event['properties'])

    # Validate identifiers are properly hashed (no PII)
    if 'email' in event['properties'] or 'phone' in event['properties']:
        raise SchemaValidationError("PII detected in properties (email, phone not allowed)")

    return event
```

#### Rate Limiting Strategy

```python
# Rate limiting: per-client, per-IP, global

def check_rate_limits(request):
    client_id = request.headers.get('X-Client-ID')
    ip_address = request.client_ip

    # Per-client limit: 1000 events per minute
    client_key = f"ratelimit:client:{client_id}"
    client_usage = redis.incr(client_key)
    if client_usage == 1:
        redis.expire(client_key, 60)  # 1 minute window

    if client_usage > 1000:
        raise RateLimitError(
            retry_after=60,
            reason=f"Client {client_id} exceeded limit"
        )

    # Per-IP limit: 5000 events per minute (broader limit)
    ip_key = f"ratelimit:ip:{ip_address}"
    ip_usage = redis.incr(ip_key)
    if ip_usage == 1:
        redis.expire(ip_key, 60)

    if ip_usage > 5000:
        raise RateLimitError(
            retry_after=60,
            reason=f"IP {ip_address} exceeded global limit"
        )

    # Global limit: 1M events per minute
    global_key = "ratelimit:global"
    global_usage = redis.incr(global_key)
    if global_usage == 1:
        redis.expire(global_key, 60)

    if global_usage > 1_000_000:
        # Global backpressure - return 503
        raise ServiceUnavailableError(
            retry_after=10,
            reason="System capacity exceeded"
        )
```

#### Request Deduplication

```python
# Idempotency: prevent duplicate processing of same request

def process_event_request(request):
    request_id = request.headers.get('X-Request-ID')

    if not request_id:
        # Generate request ID if not provided
        request_id = generate_uuid()

    # Check if we've already processed this request
    dedup_key = f"dedup:{request_id}"
    cached_response = redis.get(dedup_key)

    if cached_response:
        return json.loads(cached_response)  # Return cached response

    try:
        # Validate and process events
        result = validate_and_process_events(request)

        # Cache response for 24 hours
        redis.setex(
            dedup_key,
            86400,
            json.dumps(result)
        )

        return result

    except Exception as e:
        # Don't cache error responses (allow retry)
        raise
```

---

## EVENT PROCESSING PIPELINE

### Option A: Message Queue-Based (Recommended for Scale)

```python
# Using Kafka/RabbitMQ for event processing

class EventProcessor:
    def __init__(self):
        self.kafka_producer = KafkaProducer(
            bootstrap_servers=['kafka:9092'],
            value_serializer=lambda v: json.dumps(v).encode('utf-8'),
            acks='all',  # Wait for all replicas
            retries=3
        )
        self.kafka_admin = AdminClient({
            'bootstrap.servers': 'kafka:9092'
        })

    def enqueue_events(self, validated_events, client_info):
        """
        Send events to Kafka topic for processing

        Partitioning strategy: by session_id to maintain order
        This ensures all events from one user session are processed
        in order, enabling accurate funnel tracking.
        """

        for event in validated_events:
            topic = f"events-{event['event_type'].split('.')[0]}"  # patron, staff
            partition_key = event['session_id']  # Ensures ordering

            message = {
                'event': event,
                'received_at': datetime.now(timezone.utc).isoformat(),
                'client_version': client_info.get('client_version'),
                'client_type': client_info.get('client_type'),
                'original_request_id': client_info.get('request_id')
            }

            self.kafka_producer.send(
                topic,
                value=message,
                key=partition_key.encode('utf-8')
            )

        self.kafka_producer.flush()

# Consumer 1: Real-time metrics aggregation
class RealtimeMetricsConsumer:
    def __init__(self):
        self.consumer = KafkaConsumer(
            'events-patron',
            'events-staff',
            bootstrap_servers=['kafka:9092'],
            group_id='realtime-metrics-consumer',
            value_deserializer=lambda m: json.loads(m.decode('utf-8'))
        )
        self.metrics_db = RedisMetricsDB()

    def run(self):
        for message in self.consumer:
            event = message.value['event']

            # Update live metrics
            self.metrics_db.increment_funnel_stage(
                event['event_type'],
                segment_keys={
                    'device_type': event['properties'].get('device_type'),
                    'user_status': event['properties'].get('user_status'),
                    'accessibility_mode': event['properties'].get('accessibility_mode')
                }
            )

            # Check alert thresholds
            self.check_alerts(event)

            # Mark message as processed
            self.consumer.commit()

    def check_alerts(self, event):
        """Check if event triggers any alerts"""
        # Evaluate alert rules against current metrics
        pass

# Consumer 2: Event enrichment & storage
class EnrichmentConsumer:
    def __init__(self):
        self.consumer = KafkaConsumer(
            'events-patron',
            'events-staff',
            bootstrap_servers=['kafka:9092'],
            group_id='enrichment-consumer',
            value_deserializer=lambda m: json.loads(m.decode('utf-8'))
        )
        self.warehouse = BigQueryWarehouse()

    def run(self):
        for message in self.consumer:
            event_with_metadata = message.value
            event = event_with_metadata['event']

            # Enrich event with additional context
            enriched_event = self.enrich_event(event)

            # Store to data warehouse
            self.warehouse.insert_event(enriched_event)

            self.consumer.commit()

    def enrich_event(self, event):
        """Add derived fields and context to event"""
        enriched = event.copy()

        # Derive fields
        enriched['_ingestion_timestamp'] = datetime.now(timezone.utc).isoformat()
        enriched['_event_date'] = event['timestamp'][:10]  # YYYY-MM-DD for partitioning

        # Look up user context (from cache or database)
        session_id = event['session_id']
        session_context = self.get_session_context(session_id)
        enriched['_session_context'] = session_context

        return enriched

    def get_session_context(self, session_id):
        """Retrieve cached session context"""
        context = redis.get(f"session:{session_id}")
        if context:
            return json.loads(context)

        # If not cached, could fetch from database
        # But for performance, rely on session context events
        return {}
```

### Option B: Direct Pipeline (Simpler, Lower Latency)

```python
# Synchronous event processing

async def handle_event_request(request):
    """Process events synchronously with async/background tasks"""

    # 1. Validate request
    validation_result = validate_event_request(request)

    # 2. Immediate: Store to queue (fast, asynchronous)
    async_tasks = []

    for event in validation_result['events']:
        # Store to persistent event log (fire-and-forget)
        task = asyncio.create_task(
            store_event_to_warehouse(event)
        )
        async_tasks.append(task)

        # Update real-time metrics (fire-and-forget)
        task = asyncio.create_task(
            update_realtime_metrics(event)
        )
        async_tasks.append(task)

    # 3. Return success response immediately
    response = {
        'status': 'success' if not validation_result['errors'] else 'partial_success',
        'events_received': len(validation_result['events']) + len(validation_result['errors']),
        'events_accepted': len(validation_result['events']),
        'request_id': generate_request_id()
    }

    # 4. Schedule background processing (non-blocking)
    # Don't await - fire and forget
    for event in validation_result['events']:
        asyncio.create_task(
            run_event_processing_pipeline(event)
        )

    return response

async def store_event_to_warehouse(event):
    """Store event to data warehouse (BigQuery, S3, etc.)"""
    try:
        enriched_event = await enrich_event(event)
        await bigquery.insert_rows([enriched_event])
    except Exception as e:
        logger.error(f"Failed to store event: {e}", extra={'event': event})
        # Send to dead letter queue for retry

async def update_realtime_metrics(event):
    """Update real-time metrics in Redis/Druid"""
    try:
        await redis.increment_metric(
            f"funnel:{event['event_type']}",
            segments=extract_segments(event)
        )
    except Exception as e:
        logger.error(f"Failed to update metrics: {e}")

async def run_event_processing_pipeline(event):
    """Advanced processing: anomaly detection, alerts, etc."""
    try:
        # Check if event triggers alerts
        await check_alert_conditions(event)

        # Compute derived metrics
        await compute_derived_metrics(event)

        # Send to real-time dashboard
        await publish_to_dashboard_stream(event)

    except Exception as e:
        logger.error(f"Pipeline error: {e}")
```

---

## DATA SCHEMA & STORAGE

### Event Storage Schema (BigQuery/Warehouse)

```sql
CREATE TABLE events.patron_events (
    -- Identification
    event_id STRING NOT NULL,
    request_id STRING,
    event_type STRING NOT NULL,

    -- Timestamps
    timestamp TIMESTAMP NOT NULL,
    ingestion_timestamp TIMESTAMP NOT NULL,
    event_date DATE NOT NULL,  -- PARTITION key

    -- User Context
    session_id STRING NOT NULL,
    user_id STRING NOT NULL,
    patron_id STRING,  -- NULL if unauthenticated

    -- Device & Context
    device_type STRING,
    device_os STRING,
    browser_type STRING,
    user_status STRING,
    accessibility_mode BOOLEAN,
    ip_country STRING,

    -- Event-Specific Properties (JSON)
    properties JSON NOT NULL,

    -- Derived Fields
    event_sequence_number INT64,
    session_event_count INT64,

    -- Metadata
    client_version STRING,
    client_type STRING,

    -- Clustering for common queries
    TIMESTAMP
)
PARTITION BY event_date
CLUSTER BY session_id, event_type
OPTIONS (
    description = "All patron-facing journey events",
    partition_expiration_ms = 7776000000  -- 90 days
);

-- Indexes for common queries
CREATE INDEX idx_session_timestamp ON events.patron_events(session_id, timestamp);
CREATE INDEX idx_user_event_type ON events.patron_events(user_id, event_type, timestamp);
CREATE INDEX idx_event_type_timestamp ON events.patron_events(event_type, timestamp);
```

### Real-Time Metrics Schema (Redis/Druid)

```python
# Redis structures for real-time metrics

# Funnel stage counters (time-series data)
# Format: funnel:{event_type}:{segment_hash} = count
redis.incrby(
    f"funnel:patron.search.initiated:device_mobile|user_returning|access_false",
    value=1
)

# Time-series window for alerting
# Last 1 hour of event counts
redis.zadd(
    f"timeseries:patron.search.initiated:mobile",
    score=current_timestamp_bucket,
    member=count
)

# Live session tracking
# Tracks active sessions to compute retention
redis.zadd(
    "active_sessions",
    score=current_timestamp,
    member=session_id
)

# Alert state tracking
# When alert was last triggered, to avoid duplicate notifications
redis.set(
    f"alert:search_completion_drop:last_triggered",
    value=current_timestamp,
    ex=3600  # Expire after 1 hour
)
```

### Aggregated Metrics Table (for dashboards)

```sql
CREATE TABLE analytics.funnel_metrics_hourly (
    -- Time Dimension
    metric_time TIMESTAMP NOT NULL,
    metric_date DATE NOT NULL,
    metric_hour INT64 NOT NULL,

    -- Journey Dimension
    event_type STRING NOT NULL,  -- e.g., patron.search.initiated

    -- Segmentation Dimensions
    device_type STRING,
    user_status STRING,
    accessibility_mode BOOLEAN,
    browser_type STRING,
    ip_country STRING,

    -- Metrics
    event_count INT64 NOT NULL,
    unique_sessions INT64 NOT NULL,
    unique_users INT64 NOT NULL,

    -- Time-to-next-event metrics
    avg_time_to_next_event_ms FLOAT64,
    p50_time_to_next_event_ms FLOAT64,
    p95_time_to_next_event_ms FLOAT64,

    -- Error metrics
    error_event_count INT64,
    error_rate FLOAT64,

    -- Timestamp
    ingestion_timestamp TIMESTAMP NOT NULL
)
PARTITION BY metric_date
CLUSTER BY event_type, device_type
OPTIONS (
    description = "Hourly aggregated funnel metrics for dashboards",
    partition_expiration_ms = 63072000000  -- 24 months
);
```

---

## AUTHENTICATION & SECURITY

### Client Authentication

```python
# Client ID & Signature-based authentication

def authenticate_request(request):
    """Validate client identity and request integrity"""

    client_id = request.headers.get('X-Client-ID')
    signature = request.headers.get('X-Signature')
    timestamp = request.headers.get('X-Timestamp')

    if not all([client_id, signature, timestamp]):
        raise AuthenticationError("Missing required auth headers")

    # Validate timestamp (prevent replay attacks)
    request_time = datetime.fromisoformat(timestamp.replace('Z', '+00:00'))
    if abs((datetime.now(timezone.utc) - request_time).total_seconds()) > 300:
        raise AuthenticationError("Request timestamp too old (> 5 minutes)")

    # Look up client secret
    client_secret = get_client_secret(client_id)
    if not client_secret:
        raise AuthenticationError(f"Unknown client: {client_id}")

    # Verify signature (HMAC-SHA256)
    expected_signature = compute_signature(
        request.body,
        client_secret,
        timestamp
    )

    if not constant_time_compare(signature, expected_signature):
        raise AuthenticationError("Invalid request signature")

    return client_id

def compute_signature(body, secret, timestamp):
    """Compute HMAC-SHA256 signature"""
    message = f"{timestamp}.{body}".encode('utf-8')
    signature = hmac.new(
        secret.encode('utf-8'),
        message,
        hashlib.sha256
    ).hexdigest()
    return signature
```

### Data Privacy & PII Protection

```python
# Ensure no PII in event data

def validate_no_pii(event):
    """Scan event for prohibited PII fields"""

    prohibited_fields = {
        'email', 'phone', 'mobile', 'cell',
        'name', 'first_name', 'last_name',
        'address', 'street', 'city', 'zipcode', 'postal_code',
        'ssn', 'social_security', 'credit_card', 'card_number',
        'patron_name', 'patron_email'
    }

    def check_object(obj, path=""):
        if isinstance(obj, dict):
            for key, value in obj.items():
                new_path = f"{path}.{key}" if path else key

                # Check key name
                if key.lower() in prohibited_fields:
                    raise PIIDetectedError(f"Prohibited field: {new_path}")

                # Recurse into nested objects
                check_object(value, new_path)

        elif isinstance(obj, list):
            for i, item in enumerate(obj):
                check_object(item, f"{path}[{i}]")

    check_object(event['properties'])

# User ID masking (example for reference)
def create_user_id(email, salt):
    """Create deterministic hash of email for user identification"""
    # This creates same ID for same email (within session)
    # But prevents tracking across systems
    import hashlib

    # Use email + salt to create hash
    message = f"{email}:{salt}".encode('utf-8')
    user_hash = hashlib.sha256(message).hexdigest()

    # Return truncated hash
    return f"usr_{user_hash[:12]}"
```

### Data Encryption

```python
# Encryption in transit and at rest

# In Transit: Always use HTTPS/TLS
# Server configuration:
# - Minimum TLS 1.2
# - Strong cipher suites
# - HSTS enabled

# At Rest: Encrypt sensitive columns
# BigQuery automatic encryption, but can use customer-managed keys:

# Example: Using Google Cloud KMS
from google.cloud import kms_v1

def create_encrypted_table():
    """Create BigQuery table with customer-managed encryption"""

    # Set encryption configuration
    encryption_config = bigquery.EncryptionConfiguration(
        kms_key_name="projects/my-project/locations/us/keyRings/my-ring/cryptoKeys/my-key"
    )

    table = bigquery.Table(
        table_id,
        schema=table_schema,
        encryption_configuration=encryption_config
    )

    table = client.create_table(table)
```

---

## MONITORING & OBSERVABILITY

### Structured Logging

```python
# Structured logging for event processing pipeline

import logging
import json

class StructuredLogger:
    def __init__(self, name):
        self.logger = logging.getLogger(name)

    def log_event_received(self, request_id, client_id, event_count):
        self.logger.info(
            "event_request_received",
            extra={
                'request_id': request_id,
                'client_id': client_id,
                'event_count': event_count,
                'timestamp': datetime.now(timezone.utc).isoformat()
            }
        )

    def log_validation_error(self, request_id, error_code, details):
        self.logger.warning(
            "validation_error",
            extra={
                'request_id': request_id,
                'error_code': error_code,
                'error_details': details,
                'timestamp': datetime.now(timezone.utc).isoformat()
            }
        )

    def log_processing_error(self, request_id, error, traceback):
        self.logger.error(
            "processing_error",
            extra={
                'request_id': request_id,
                'error_type': type(error).__name__,
                'error_message': str(error),
                'traceback': traceback,
                'timestamp': datetime.now(timezone.utc).isoformat()
            },
            exc_info=error
        )
```

### Metrics & Instrumentation

```python
# Prometheus metrics for monitoring

from prometheus_client import Counter, Histogram, Gauge

# Request volume
events_received = Counter(
    'events_received_total',
    'Total events received',
    ['client_id', 'event_type']
)

events_processed = Counter(
    'events_processed_total',
    'Total events successfully processed',
    ['event_type']
)

# Latency metrics
event_processing_duration = Histogram(
    'event_processing_duration_seconds',
    'Time to process event (validation + storage)',
    ['event_type'],
    buckets=(0.01, 0.05, 0.1, 0.5, 1.0, 5.0)
)

# Error metrics
validation_errors = Counter(
    'validation_errors_total',
    'Total validation errors',
    ['error_code']
)

# Queue depth
kafka_queue_depth = Gauge(
    'kafka_queue_depth',
    'Messages in Kafka topic',
    ['topic']
)
```

---

## SCALABILITY CONSIDERATIONS

### Throughput Estimation

**Expected Event Volume**:
```
- Search→Hold: 50,000 searches/day × 5 events/session = 250,000 events/day
- Register→Onboard: 5,000 registrations/day × 8 events = 40,000 events/day
- Renewal: 30,000 renewals/day × 4 events = 120,000 events/day
- Account Self-Service: 100,000 logins/day × 3 events = 300,000 events/day
- Staff Check-In: 2,000 check-in sessions/day × 50 events = 100,000 events/day

Total: ~810,000 events/day

Peak throughput (assuming 8:30-5:30 business day):
- 810,000 events / (9 hours × 3600 seconds) = 25 events/second baseline
- Peak (4x baseline): 100 events/second
- Burst (10x): 250 events/second
```

### Scaling Strategy

**Vertical Scaling (Initial)**:
- Single event intake server: 1000+ events/second capacity
- Redis cluster: 100k+ ops/second
- BigQuery: unlimited (managed service)

**Horizontal Scaling**:
```
Load balancer (nginx/HAProxy)
    ↓
    ├→ Event Intake Server 1
    ├→ Event Intake Server 2
    └→ Event Intake Server N

All servers write to:
- Kafka cluster (partitioned by session_id)
- Redis cluster (replicated)

Consumers scale independently:
- Real-time metrics (2-3 consumers)
- Warehouse ingestion (2-5 consumers)
```

### Database Optimization

**BigQuery Partitioning**:
- By `event_date` (daily partitions)
- Queries on single day = 1 partition scan
- 90-day retention = ~90 partitions

**BigQuery Clustering**:
- By `session_id` (queries filtering by session)
- By `event_type` (funnel analysis)
- Reduces data scanned by 10-20x

**Redis Optimization**:
- Use key expiration for time-series windows
- Configure eviction policy: `allkeys-lru`
- Monitor memory usage, set appropriate max memory

---

## DEPLOYMENT & OPERATIONS

### Deployment Checklist

```yaml
Pre-deployment:
  - Load test event intake API (250 req/s for 5 minutes)
  - Verify BigQuery quotas and reservations
  - Check Kafka broker health and replication
  - Verify Redis failover configuration
  - Test alert rule evaluation

Deployment:
  - Blue-green deployment of event intake service
  - Gradually shift traffic (10% → 50% → 100%)
  - Monitor error rate, latency, queue depth
  - Verify real-time metrics updating
  - Run smoke tests on dashboards

Post-deployment:
  - Monitor for 2 hours for issues
  - Verify data flowing through all pipelines
  - Check storage quotas usage
  - Validate alert rules firing correctly
```

### Operational Runbooks

**Issue: Event Intake Latency Spike**
```
1. Check: Event volume (is it a legitimate traffic spike?)
   - Metric: requests_per_second
   - Check if > expected baseline × 4

2. Check: Validation CPU/Memory
   - May need to scale intake servers
   - Consider rate limiting client if malicious

3. Check: Database connectivity
   - Verify BigQuery API latency
   - Check connection pool status

4. Check: Network bandwidth
   - May need to increase network capacity
   - Consider CDN/geographic distribution

Mitigation:
- Enable client-side batching (reduce # of requests)
- Increase intake server instances
- Implement backpressure (return 503 temporarily)
```

**Issue: Metrics Not Updating in Real-Time**
```
1. Check: Kafka consumer lag
   - `kafka-consumer-groups --describe --group realtime-metrics`
   - Should be near zero

2. Check: Consumer error rate
   - Look for processing errors in logs
   - Check database connectivity

3. Check: Redis connectivity
   - Verify Redis is accepting writes
   - Check memory usage (not full)

4. Check: Dashboard cache
   - May be showing stale data
   - Clear cache, refresh

Mitigation:
- Restart consumer if stalled
- Check downstream system (Redis/database) capacity
- Look for unusual error patterns
```

