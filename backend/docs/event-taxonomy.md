<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Journey Instrumentation Event Taxonomy

## Overview
This document defines all events required to instrument and track the 5 critical patron and staff workflows. Each event includes required properties, segmentation dimensions, and how it contributes to journey metrics.

---

## 1. SEARCH→HOLD JOURNEY

### Journey Definition
A patron discovers a title through search and places a hold on it, receiving confirmation.

### Entry Point
- **event_type**: `patron.search.initiated`
- **Description**: User begins searching for materials
- **Required Properties**:
  - `session_id`: Unique session identifier
  - `user_id`: Anonymous identifier (not PII)
  - `timestamp`: ISO 8601
  - `device_type`: 'mobile' | 'desktop' | 'tablet'
  - `user_status`: 'first_time' | 'returning' | 'staff'
  - `accessibility_mode`: boolean
  - `search_method`: 'keyword' | 'title' | 'author' | 'barcode' | 'advanced'
  - `search_query_length`: number
  - `search_filters_applied`: array of filter types

### Milestone Events

#### Search Completed
- **event_type**: `patron.search.completed`
- **Description**: Search results returned to user
- **Required Properties**:
  - `session_id`, `user_id`, `timestamp`
  - `results_count`: number
  - `time_to_results_ms`: integer (from initiation to results)
  - `search_method`: string (from initiation event)
  - `has_filtering`: boolean

#### Title Viewed
- **event_type**: `patron.title.viewed`
- **Description**: User clicks on/views a specific title detail page
- **Required Properties**:
  - `session_id`, `user_id`, `timestamp`
  - `title_id`: string (database ID)
  - `position_in_results`: integer (1-based)
  - `result_rank_relevance`: float (0-1)
  - `availability_status`: 'available' | 'on_hold_queue' | 'checked_out'
  - `hold_queue_position`: integer (if applicable)
  - `time_on_search_results_ms`: integer

#### Hold Intent Signaled
- **event_type**: `patron.hold.initiated`
- **Description**: User initiates hold process (clicks hold button)
- **Required Properties**:
  - `session_id`, `user_id`, `timestamp`
  - `title_id`: string
  - `search_to_hold_ms`: integer (cumulative time from search start)
  - `auth_status`: 'authenticated' | 'unauthenticated'
  - `hold_type`: 'physical' | 'ebook' | 'audiobook' | 'digital'

### Success Event

#### Hold Confirmed
- **event_type**: `patron.hold.completed`
- **Description**: Hold successfully placed and confirmed with notification to patron
- **Required Properties**:
  - `session_id`, `user_id`, `timestamp`
  - `title_id`: string
  - `hold_id`: string (unique hold identifier)
  - `hold_position_in_queue`: integer
  - `estimated_ready_date`: ISO 8601 or null
  - `notification_method`: 'email' | 'sms' | 'in_app' | 'multiple'
  - `total_journey_time_ms`: integer (from search.initiated to hold.completed)
  - `search_to_hold_ms`: integer (recomputed for validation)

### Failure/Abandonment Events

#### Hold Not Placed - User Abandoned
- **event_type**: `patron.hold.abandoned`
- **Description**: User left journey without completing hold
- **Required Properties**:
  - `session_id`, `user_id`, `timestamp`
  - `title_id`: string (if applicable)
  - `last_event_type`: string (the last action before abandonment)
  - `last_event_timestamp`: ISO 8601
  - `abandonment_point`: 'search_results' | 'title_detail' | 'hold_confirmation' | 'auth_required' | 'checkout'
  - `time_in_journey_ms`: integer
  - `session_duration_ms`: integer

#### Hold Failed - System Error
- **event_type**: `patron.hold.failed`
- **Description**: Hold placement attempted but failed due to system issue
- **Required Properties**:
  - `session_id`, `user_id`, `timestamp`
  - `title_id`: string
  - `error_code`: string (e.g., 'API_TIMEOUT', 'HOLD_LIMIT_EXCEEDED', 'INVALID_PATRON')
  - `error_message`: string
  - `error_category`: 'auth' | 'validation' | 'system' | 'external_service'
  - `retry_attempted`: boolean
  - `retry_count`: integer
  - `time_to_failure_ms`: integer

### Secondary Events (Optional but Valuable)

#### Hold Canceled
- **event_type**: `patron.hold.canceled`
- **Description**: Patron cancels their own hold
- **Required Properties**:
  - `session_id`, `user_id`, `timestamp`
  - `hold_id`: string
  - `hold_age_days`: integer
  - `reason`: 'user_requested' | 'hold_expired' | 'item_no_longer_needed'
  - `days_in_queue`: integer

---

## 2. REGISTER→ONBOARD JOURNEY

### Journey Definition
A new patron completes registration and onboarding, resulting in an active library account with library card.

### Entry Point

#### Registration Initiated
- **event_type**: `patron.registration.initiated`
- **Description**: User begins registration process
- **Required Properties**:
  - `session_id`: Unique session identifier
  - `user_id`: Pre-assigned anonymous ID (may not have account yet)
  - `timestamp`: ISO 8601
  - `device_type`: 'mobile' | 'desktop' | 'tablet'
  - `registration_method`: 'web' | 'mobile_app' | 'in_person' | 'staff_assisted'
  - `accessibility_mode`: boolean
  - `referral_source`: 'organic' | 'marketing_campaign' | 'staff_referral' | 'social' | 'direct'
  - `is_returning_patron`: boolean (re-registering after lapse)

### Milestone Events

#### Registration Form Started
- **event_type**: `patron.registration_form.started`
- **Description**: User views and begins filling registration form
- **Required Properties**:
  - `session_id`, `user_id`, `timestamp`
  - `form_version`: string (e.g., '2.1')
  - `form_field_count`: integer

#### Registration Form Section Completed
- **event_type**: `patron.registration_form.section_completed`
- **Description**: User completes a major section of registration (e.g., personal info, address, contact)
- **Required Properties**:
  - `session_id`, `user_id`, `timestamp`
  - `section_name`: string (e.g., 'personal_info', 'address', 'contact', 'preferences')
  - `section_number`: integer (1-based)
  - `total_sections`: integer
  - `validation_errors_count`: integer
  - `time_on_section_ms`: integer
  - `auto_filled_fields_count`: integer (if applicable)

#### Address Verification Completed
- **event_type**: `patron.address.verified`
- **Description**: Patron's address verified via USPS or similar service
- **Required Properties**:
  - `session_id`, `user_id`, `timestamp`
  - `verification_method`: 'usps_cass' | 'manual_confirmation' | 'skipped'
  - `verification_success`: boolean
  - `address_corrected`: boolean
  - `time_to_verify_ms`: integer

#### Identity Verification Completed
- **event_type**: `patron.identity.verified`
- **Description**: Identity verification step completed (if applicable)
- **Required Properties**:
  - `session_id`, `user_id`, `timestamp`
  - `verification_method`: 'email_confirmation' | 'phone_sms' | 'knowledge_base' | 'id_document' | 'none'
  - `verification_success`: boolean
  - `verification_attempts`: integer

#### Library Card Generated
- **event_type**: `patron.library_card.generated`
- **Description**: Library card issued (physical or digital)
- **Required Properties**:
  - `session_id`, `user_id`, `timestamp`
  - `card_type`: 'physical' | 'digital' | 'both'
  - `card_number`: string (hashed/masked)
  - `card_delivery_method`: 'print' | 'email' | 'in_app' | 'pickup'

### Success Event

#### Registration Completed
- **event_type**: `patron.registration.completed`
- **Description**: Patron account fully registered and onboarded, ready to use
- **Required Properties**:
  - `session_id`, `user_id`, `timestamp`
  - `patron_id`: string (newly assigned)
  - `library_card_number`: string (hashed)
  - `total_journey_time_ms`: integer
  - `account_status`: 'active' | 'pending_verification' | 'suspended'
  - `library_card_received`: boolean
  - `account_feature_enabled`: object (keys: 'holds', 'renewals', 'digital_access', 'interlibrary_loan', 'etc.')
  - `checkout_limit`: integer
  - `hold_limit`: integer

### Failure/Abandonment Events

#### Registration Abandoned
- **event_type**: `patron.registration.abandoned`
- **Description**: User left registration without completing
- **Required Properties**:
  - `session_id`, `user_id`, `timestamp`
  - `abandonment_point`: 'form_started' | 'personal_info_section' | 'address_section' | 'contact_section' | 'verification' | 'card_selection' | 'review'
  - `form_progress_percent`: number (0-100)
  - `last_completed_section`: string
  - `form_validation_errors_count`: integer
  - `time_in_journey_ms`: integer

#### Registration Failed
- **event_type**: `patron.registration.failed`
- **Description**: Registration attempted but failed due to error
- **Required Properties**:
  - `session_id`, `user_id`, `timestamp`
  - `error_code`: string (e.g., 'DUPLICATE_EMAIL', 'ADDRESS_INVALID', 'VERIFICATION_FAILED')
  - `error_message`: string
  - `error_category`: 'validation' | 'auth' | 'system' | 'external_service'
  - `failed_at_section`: string
  - `retry_attempted`: boolean
  - `retry_count`: integer

---

## 3. RENEWAL JOURNEY

### Journey Definition
A patron renews library materials that are due for return, extending checkout period.

### Entry Point

#### Renewal Initiated
- **event_type**: `patron.renewal.initiated`
- **Description**: Patron begins renewal process
- **Required Properties**:
  - `session_id`: Unique session identifier
  - `user_id`: Patron identifier
  - `timestamp`: ISO 8601
  - `device_type`: 'mobile' | 'desktop' | 'tablet'
  - `user_status`: 'first_time' | 'returning'
  - `accessibility_mode`: boolean
  - `renewal_source`: 'account_page' | 'notification_link' | 'search_result' | 'staff_assisted' | 'mobile_app' | 'sms_link'
  - `item_count_selected`: integer (items patron intends to renew)
  - `items_due_soon_count`: integer (items due within 3 days)

### Milestone Events

#### Renewal Eligibility Checked
- **event_type**: `patron.renewal.eligibility_checked`
- **Description**: System validates patron and items are eligible for renewal
- **Required Properties**:
  - `session_id`, `user_id`, `timestamp`
  - `items_submitted_count`: integer
  - `items_eligible_count`: integer
  - `items_ineligible_count`: integer
  - `ineligibility_reasons`: array of strings (e.g., 'on_hold_by_other', 'exceeds_renewal_limit', 'item_not_found')

#### Renewal Processed
- **event_type**: `patron.renewal.processed`
- **Description**: Renewal transaction processed for eligible items
- **Required Properties**:
  - `session_id`, `user_id`, `timestamp`
  - `items_renewed_count`: integer
  - `items_failed_count`: integer
  - `total_items_checked_out`: integer (including renewed)
  - `processing_time_ms`: integer
  - `new_due_dates`: array of objects {item_id, new_due_date}

### Success Event

#### Renewal Completed
- **event_type**: `patron.renewal.completed`
- **Description**: All requested items successfully renewed
- **Required Properties**:
  - `session_id`, `user_id`, `timestamp`
  - `items_renewed_count`: integer
  - `items_failed_count`: integer (0 for complete success)
  - `total_journey_time_ms`: integer
  - `confirmation_sent_via`: array of strings ('email', 'sms', 'in_app')
  - `earliest_new_due_date`: ISO 8601
  - `latest_new_due_date`: ISO 8601

### Failure/Abandonment Events

#### Renewal Failed - Partial or Complete
- **event_type**: `patron.renewal.failed`
- **Description**: One or more renewal items failed
- **Required Properties**:
  - `session_id`, `user_id`, `timestamp`
  - `items_requested_count`: integer
  - `items_renewed_count`: integer
  - `items_failed_count`: integer
  - `failure_reasons`: array of {item_id, reason_code} (e.g., 'ON_HOLD_BY_OTHER', 'EXCEEDS_RENEWAL_LIMIT', 'LOST_ITEM', 'API_ERROR')
  - `error_category`: 'business_rule' | 'system' | 'external_service'
  - `partial_success`: boolean
  - `retry_attempted`: boolean

#### Renewal Abandoned
- **event_type**: `patron.renewal.abandoned`
- **Description**: Patron left renewal process without completing
- **Required Properties**:
  - `session_id`, `user_id`, `timestamp`
  - `items_selected_count`: integer
  - `abandonment_point`: 'selection' | 'eligibility_check' | 'processing' | 'confirmation'
  - `time_in_journey_ms`: integer

---

## 4. ACCOUNT SELF-SERVICE JOURNEY

### Journey Definition
A patron logs into their account and successfully completes a self-service task (e.g., update profile, view history, manage notifications, view holds).

### Entry Point

#### Account Login Initiated
- **event_type**: `patron.account.login_initiated`
- **Description**: Patron begins login process
- **Required Properties**:
  - `session_id`: Unique session identifier
  - `user_id`: Anonymous identifier
  - `timestamp`: ISO 8601
  - `device_type`: 'mobile' | 'desktop' | 'tablet'
  - `login_method`: 'email_password' | 'library_card' | 'social_login' | 'single_sign_on' | 'mobile_app_native'
  - `accessibility_mode`: boolean
  - `ip_address_country`: string (for geographic analysis)

### Milestone Events

#### Login Authentication Attempted
- **event_type**: `patron.account.auth_attempted`
- **Description**: Authentication credentials submitted
- **Required Properties**:
  - `session_id`, `user_id`, `timestamp`
  - `login_method`: string (from initiated event)
  - `auth_provider`: 'internal' | 'google' | 'facebook' | 'sso_provider' | etc.

#### Login Successful
- **event_type**: `patron.account.login_successful`
- **Description**: User authenticated and account accessible
- **Required Properties**:
  - `session_id`, `user_id`, `timestamp`
  - `patron_id`: string
  - `login_method`: string
  - `time_to_login_ms`: integer (from initiated to successful)
  - `session_lifetime_seconds`: integer (how long session valid)
  - `two_factor_enabled`: boolean (if applicable)
  - `two_factor_method`: 'sms' | 'email' | 'authenticator' | 'none'

#### Self-Service Task Initiated
- **event_type**: `patron.account.task_initiated`
- **Description**: Patron begins a self-service task
- **Required Properties**:
  - `session_id`, `user_id`, `timestamp`
  - `patron_id`: string
  - `task_type`: string (e.g., 'update_profile', 'view_holds', 'manage_notifications', 'view_checkout_history', 'reset_password', 'manage_payment_methods')
  - `task_category`: 'profile_management' | 'browsing' | 'preferences' | 'security' | 'account_settings'

#### Self-Service Task Step Completed
- **event_type**: `patron.account.task_step_completed`
- **Description**: Patron completes a step within a task
- **Required Properties**:
  - `session_id`, `user_id`, `timestamp`
  - `patron_id`: string
  - `task_type`: string
  - `step_name`: string (e.g., 'form_filled', 'document_uploaded', 'address_verified')
  - `step_number`: integer
  - `total_steps`: integer
  - `validation_errors_count`: integer

### Success Event

#### Self-Service Task Completed
- **event_type**: `patron.account.task_completed`
- **Description**: Patron successfully completes self-service task
- **Required Properties**:
  - `session_id`, `user_id`, `timestamp`
  - `patron_id`: string
  - `task_type`: string
  - `task_success_type`: 'data_update' | 'preference_change' | 'info_viewed' | 'document_uploaded' | 'password_reset'
  - `total_journey_time_ms`: integer
  - `data_modified`: boolean
  - `confirmation_sent_via`: array of strings (if applicable)

### Failure/Abandonment Events

#### Account Login Failed
- **event_type**: `patron.account.login_failed`
- **Description**: Authentication failed
- **Required Properties**:
  - `session_id`, `user_id`, `timestamp`
  - `login_method`: string
  - `failure_reason`: 'invalid_credentials' | 'account_locked' | 'account_not_found' | 'mfa_failed' | 'system_error' | 'service_unavailable'
  - `attempt_number`: integer
  - `time_to_failure_ms`: integer

#### Self-Service Task Abandoned
- **event_type**: `patron.account.task_abandoned`
- **Description**: Patron left task without completing
- **Required Properties**:
  - `session_id`, `user_id`, `timestamp`
  - `patron_id`: string
  - `task_type`: string
  - `abandonment_point`: string (last step reached)
  - `form_progress_percent`: number (0-100, if applicable)
  - `time_in_journey_ms`: integer

#### Self-Service Task Failed
- **event_type**: `patron.account.task_failed`
- **Description**: Task execution failed
- **Required Properties**:
  - `session_id`, `user_id`, `timestamp`
  - `patron_id`: string
  - `task_type`: string
  - `error_code`: string
  - `error_category`: 'validation' | 'auth' | 'system' | 'external_service'
  - `failed_at_step`: string
  - `retry_attempted`: boolean

---

## 5. STAFF CHECK-IN JOURNEY

### Journey Definition
A library staff member checks in returned materials, updating their status in the system and making them available for next patron.

### Entry Point

#### Check-In Session Started
- **event_type**: `staff.checkin.session_started`
- **Description**: Staff member begins check-in process
- **Required Properties**:
  - `session_id`: Unique session identifier
  - `staff_id`: Anonymized staff identifier
  - `timestamp`: ISO 8601
  - `device_type`: 'desktop' | 'tablet' | 'mobile' (rarely)
  - `checkout_station_id`: string (physical location/terminal)
  - `accessibility_mode`: boolean
  - `checkin_method`: 'barcode_scan' | 'manual_entry' | 'batch_upload' | 'mobile_app'
  - `expected_item_count`: integer (if batch)

### Milestone Events

#### Item Barcode Scanned / Entered
- **event_type**: `staff.checkin.item_scanned`
- **Description**: Item barcode scanned or manually entered
- **Required Properties**:
  - `session_id`, `staff_id`, `timestamp`
  - `item_barcode`: string (hashed/masked)
  - `checkout_station_id`: string
  - `scan_method`: 'barcode_scanner' | 'rfid' | 'manual_entry'
  - `time_since_last_scan_ms`: integer

#### Item Validated
- **event_type**: `staff.checkin.item_validated`
- **Description**: System validates item exists and is checked out
- **Required Properties**:
  - `session_id`, `staff_id`, `timestamp`
  - `item_id`: string
  - `item_status`: 'checked_out' | 'not_in_system' | 'lost' | 'damaged' | 'available_already'
  - `validation_success`: boolean
  - `patron_id`: string (if found)
  - `patron_type`: 'registered' | 'unregistered'

#### Item Status Updated
- **event_type**: `staff.checkin.item_status_updated`
- **Description**: Item status changed from checked-out to available/processing
- **Required Properties**:
  - `session_id`, `staff_id`, `timestamp`
  - `item_id`: string
  - `previous_status`: string
  - `new_status`: string (e.g., 'available', 'in_transit', 'on_hold_shelf', 'needs_repair')
  - `status_update_time_ms`: integer

#### Condition Assessment Recorded
- **event_type**: `staff.checkin.condition_assessed`
- **Description**: Staff records item condition (damage, wear, etc.)
- **Required Properties**:
  - `session_id`, `staff_id`, `timestamp`
  - `item_id`: string
  - `condition_status`: 'good' | 'damaged' | 'heavily_damaged' | 'needs_repair' | 'lost'
  - `damage_notes_provided`: boolean
  - `quarantine_needed`: boolean

#### Hold Notification Queued
- **event_type**: `staff.checkin.hold_notification_queued`
- **Description**: If item has holds, notification queued for first patron on hold
- **Required Properties**:
  - `session_id`, `staff_id`, `timestamp`
  - `item_id`: string
  - `hold_queue_count`: integer
  - `notification_method`: 'email' | 'sms' | 'in_app' | 'email_sms'
  - `notification_queued`: boolean

### Success Event

#### Check-In Completed
- **event_type**: `staff.checkin.completed`
- **Description**: Staff member completes check-in session successfully
- **Required Properties**:
  - `session_id`, `staff_id`, `timestamp`
  - `checkout_station_id`: string
  - `items_scanned_count`: integer
  - `items_successfully_checked_in`: integer
  - `items_with_issues`: integer (damaged, not in system, etc.)
  - `hold_notifications_sent`: integer
  - `total_session_time_ms`: integer
  - `average_time_per_item_ms`: integer
  - `accuracy_rate_percent`: number (items_successfully_checked_in / items_scanned_count * 100)

### Failure/Abandonment Events

#### Check-In Item Failed
- **event_type**: `staff.checkin.item_failed`
- **Description**: Individual item failed to check in
- **Required Properties**:
  - `session_id`, `staff_id`, `timestamp`
  - `item_barcode`: string (hashed)
  - `item_id`: string (if found)
  - `failure_reason`: 'not_in_system' | 'invalid_barcode' | 'not_checked_out' | 'system_error' | 'patron_not_found'
  - `error_category`: 'data_quality' | 'system' | 'user_error'
  - `retry_attempted`: boolean
  - `manual_override_used`: boolean

#### Check-In Session Interrupted
- **event_type**: `staff.checkin.session_interrupted`
- **Description**: Check-in session interrupted or abandoned (e.g., station crash, staff switched)
- **Required Properties**:
  - `session_id`, `staff_id`, `timestamp`
  - `checkout_station_id`: string
  - `items_processed_count`: integer
  - `items_pending_count`: integer
  - `interruption_reason`: 'system_crash' | 'timeout' | 'staff_logout' | 'network_error' | 'manual_abandon'
  - `time_in_session_ms`: integer
  - `session_recovery_attempted`: boolean

#### Check-In System Error
- **event_type**: `staff.checkin.system_error`
- **Description**: System-level error during check-in
- **Required Properties**:
  - `session_id`, `staff_id`, `timestamp`
  - `checkout_station_id`: string
  - `error_code`: string
  - `error_message`: string
  - `error_category`: 'database' | 'external_api' | 'hardware' | 'network'
  - `items_affected_count`: integer
  - `impact_severity`: 'low' | 'medium' | 'high' | 'critical'

---

## UNIVERSAL/CONTEXTUAL PROPERTIES

All events should include or allow for the following contextual properties:

### User Segmentation Properties
```json
{
  "device_type": "mobile|desktop|tablet",
  "device_os": "iOS|Android|Windows|macOS|Linux",
  "browser_type": "Chrome|Safari|Firefox|Edge|Mobile Browser",
  "browser_version": "string",
  "user_status": "first_time|returning|staff|anonymous",
  "accessibility_mode": boolean,
  "accessibility_features_enabled": ["screen_reader", "high_contrast", "large_text", "reduced_motion"],
  "session_id": "string (UUID)",
  "user_id": "string (hashed/anonymous)",
  "patron_id": "string (hashed, only when authenticated)",
  "staff_id": "string (hashed, only for staff)",
  "ip_country": "string (2-letter code)",
  "ip_region": "string",
  "network_type": "wifi|cellular|unknown"
}
```

### Performance Properties
```json
{
  "event_timestamp": "ISO 8601",
  "event_sequence_number": "integer (for ordering within session)",
  "page_load_time_ms": "integer (if applicable)",
  "api_response_time_ms": "integer (if applicable)",
  "time_since_previous_event_ms": "integer"
}
```

### Error/Debugging Properties
```json
{
  "error_code": "string",
  "error_message": "string",
  "error_category": "validation|auth|system|external_service",
  "error_timestamp": "ISO 8601",
  "stack_trace_id": "string (reference to server logs, not the trace itself)",
  "api_endpoint": "string (if applicable)",
  "http_status_code": "integer (if applicable)"
}
```

---

## SUCCESS/FAILURE DEFINITIONS BY JOURNEY

### Search→Hold
- **Success**: `patron.hold.completed` event fired
- **Failure**: `patron.hold.failed` or `patron.hold.abandoned` event fired with no subsequent `hold.completed`
- **Drop-off Points**: Search results → Title detail, Title detail → Hold initiation, Hold initiation → Confirmation
- **Key Metric**: Hold completion rate = completed_holds / (initiated_holds + abandoned_holds + failed_holds)

### Register→Onboard
- **Success**: `patron.registration.completed` event fired with `account_status: 'active'`
- **Failure**: `patron.registration.failed` or `patron.registration.abandoned` with no subsequent completion
- **Drop-off Points**: Form start → Personal info, Personal info → Address, Address → Verification, Verification → Card issuance
- **Key Metric**: Registration completion rate = completed_registrations / initiated_registrations

### Renewal
- **Success**: `patron.renewal.completed` with `items_failed_count: 0`
- **Partial Success**: `patron.renewal.completed` with `items_failed_count > 0`
- **Failure**: `patron.renewal.failed` or `patron.renewal.abandoned`
- **Drop-off Points**: Selection → Eligibility check, Eligibility → Processing, Processing → Confirmation
- **Key Metric**: Item renewal success rate = items_renewed / items_submitted; journey completion = renewed OR partial_success / initiated

### Account Self-Service
- **Success**: `patron.account.task_completed` event fired
- **Failure**: `patron.account.task_failed` or `patron.account.task_abandoned`
- **Drop-off Points**: Login → Task selection, Task selection → Task steps, Task steps → Confirmation
- **Key Metric**: Task completion rate = completed_tasks / (initiated_tasks); Login success rate = login_successful / login_initiated

### Staff Check-In
- **Success**: `staff.checkin.completed` with `accuracy_rate_percent >= 95%`
- **Partial Success**: `staff.checkin.completed` with `items_with_issues > 0`
- **Failure**: `staff.checkin.session_interrupted` or `staff.checkin.system_error`
- **Drop-off Points**: Session start → Item scan, Item scan → Validation, Validation → Status update
- **Key Metric**: Check-in accuracy = items_successfully_checked_in / items_scanned_count; Session completion rate = completed / initiated

---

## IMPLEMENTATION NOTES

### Event Property Validation
- All events MUST include: `event_type`, `timestamp`, `session_id`
- Authenticated events MUST include appropriate ID: `user_id`, `patron_id`, or `staff_id`
- Device/accessibility context SHOULD be included on entry point events, can be cached for session
- Properties should NOT include PII (names, email addresses, phone numbers)
  - Use hashed/masked identifiers instead
  - If needed for specific investigations, log to separate secure system

### Event Ordering & Sequencing
- Include `event_sequence_number` within session for accurate ordering
- Use ISO 8601 timestamps with millisecond precision
- Account for clock skew in distributed systems

### Sampling & Volume Considerations
- Expect high volume from check-in (multiple items per session)
- Renewal and holds may be lower volume but high business impact
- Account self-service has highest segmentation value (device, accessibility)
- Consider sampling strategy for high-volume events (e.g., every 10th item scan)

### Retention & Privacy
- Event data retention: 24 months (configurable per data classification)
- Anonymized user IDs allow trend analysis without PII exposure
- Implement secure deletion after retention period
- Encrypt identifiers in transit and at rest
