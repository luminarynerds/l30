# Streamlined Patron Registration Plan (LSC)

## Goal
Create a fast, low-friction registration flow that gets a new patron from intake to an active card (physical or digital) in **under 2 minutes**.

## Target Workflow (Staff-Facing)
1. Staff opens **New Patron Quick Register**.
2. Staff scans driver's license; core fields auto-fill.
3. Address is verified and autocompleted in-line.
4. Duplicate detection runs instantly while fields are entered.
5. Patron type defaults to the most common value, with quick override.
6. Optional fields can be skipped with **Complete later**.
7. Staff taps **Create card**.
8. Card is issued immediately:
   - print physical card, or
   - text digital card link.
9. If summer reading is active, patron is auto-enrolled.
10. Welcome email is sent automatically.

## Feature Requirements

### 1) Driver's License Scan Auto-Populate
- Add scan button in registration header: **Scan ID**.
- Parse and map at minimum:
  - first_name
  - last_name
  - date_of_birth
  - address_line1
  - city
  - state
  - zip_code
- Show confidence markers on parsed values and allow staff edits before save.
- If scan fails, keep manual entry flow intact.

### 2) Address Verification + Autocomplete
- Use autocomplete as staff types address.
- Validate address before save and show standardized address suggestion.
- Add one-click **Use verified address** action.
- If verification unavailable, allow save with warning badge.

### 3) Instant Duplicate Detection (Pre-Save)
- Run duplicate checks on key field changes (debounced):
  - name + DOB
  - email
  - phone
  - address similarity
- Surface likely duplicates in a right-side panel with confidence score.
- Prevent accidental duplicate creation with explicit **Create anyway** confirmation.

### 4) Default Patron Type
- Pre-select most common patron type for the branch/system.
- Allow single-click changes (Adult / Teen / Child / Other configured types).
- Store branch-level defaults in admin settings.

### 5) Skip Optional Fields (Complete Later)
- Collapse optional fields by default.
- Add a top-level toggle: **Complete later**.
- Save profile with missing optional data and mark account as `profile_incomplete`.
- Trigger follow-up prompts in account portal and at next staff interaction.

### 6) Immediate Card Delivery (Print or Digital Text)
- After successful save, present a split CTA:
  - **Print card now**
  - **Text digital card**
- Reuse existing card generation and print logging where available.
- For digital card text:
  - send secure tokenized card link via SMS
  - log delivery status and retry option.

### 7) Auto-Enroll in Summer Reading
- On registration complete, check if summer reading enrollment window is active.
- If active and age-eligible, enroll automatically.
- Show non-blocking success toast: "Enrolled in Summer Reading".
- Provide quick opt-out checkbox before final save.

### 8) Automatic Welcome Email
- Send transactional welcome email immediately after account creation.
- Include:
  - card number
  - account login/setup link
  - branch hours/resources
  - summer reading enrollment status
- If email fails, show non-blocking warning and queue retry.

## UX Guidelines
- One-page flow with progressive disclosure.
- Keep primary actions sticky at bottom: **Create card** and **Cancel**.
- Show real-time progress meter with time target: `Target < 2:00`.
- Use plain language and minimal required fields.
- No modal interruptions unless duplicate override confirmation is required.

## Data and API Changes

### Backend
- Add endpoint for ID scan payload parsing and field mapping.
- Add address verify endpoint integration wrapper.
- Add pre-save duplicate check endpoint for intake payload.
- Add registration completion orchestrator to trigger:
  - card issuance event
  - summer reading enrollment event
  - welcome email event
  - optional SMS digital card event

### Frontend
- Build `QuickPatronRegistration` component in staff interface.
- Add reusable modules:
  - `IDScanCapture`
  - `AddressAutocompleteField`
  - `DuplicateWarningPanel`
  - `CardDeliveryActions`
- Add autosave draft for in-progress registrations.

## Suggested Rollout

### Phase 1 (High impact, low risk)
- Default patron type
- Optional fields "Complete later"
- Instant duplicate panel
- Immediate print card flow improvements

### Phase 2
- Address verification/autocomplete
- Automatic welcome email orchestration
- Summer reading auto-enroll

### Phase 3
- Driver's license scanning + OCR confidence handling
- SMS digital card delivery with fallback and retries

## Success Metrics
- Median registration completion time < 2:00.
- 90th percentile completion time < 3:00.
- Duplicate patron creation rate reduced by >= 60%.
- Staff-reported registration effort reduced (survey score improvement).
- New patron completion rate (started -> card issued) increased.

## Operational Notes
- Maintain accessibility standards (keyboard support, clear labels, error summaries).
- Log every automation step with user-visible status badges.
- Keep manual overrides available for all automated decisions.
- Ensure compliance for PII handling in scan, email, and SMS workflows.
