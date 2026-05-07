<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# TypeScript Type Safety Progress

**Goal**: Remove all `any` types and replace with proper TypeScript interfaces/types

**Status**: 🔄 IN PROGRESS

---

## Progress Summary

| Metric | Value |
|--------|-------|
| **Starting Count** | 360 |
| **Current Count** | 142 |
| **Fixed** | 218 |
| **Remaining** | 142 |
| **Progress** | 60.6% |

**Last Updated**: February 11, 2026
**Iterations Completed**: 16

---

## Files Fixed

### 1. src/api/domains/staff/shift-swap-api.ts ✅

**Date**: February 11, 2026
**Any types removed**: 9

**Changes**:
- Added `QueryParams` interface for URL query parameters
- Added `ShiftListing` interface for creating shift listings
- Added `ShiftListingUpdate` interface for updating listings
- Added `ClaimData` interface for shift claims
- Added `ApprovalData` interface for claim approvals
- Added `SwapPreferences` interface for user preferences

**Before**:
```typescript
const buildQueryString = (params?: any): string => { ... }
async getListings(params?: any) { ... }
async createListing(data: any) { ... }
async updateListing(listingId: number, data: any) { ... }
async claimShift(listingId: number, data: any) { ... }
async approveClaim(claimId: number, data?: any) { ... }
async createPreferences(data: any) { ... }
async updatePreferences(data: any) { ... }
async getNotifications(params?: any) { ... }
```

**After**:
```typescript
const buildQueryString = (params?: QueryParams): string => { ... }
async getListings(params?: QueryParams) { ... }
async createListing(data: ShiftListing) { ... }
async updateListing(listingId: number, data: ShiftListingUpdate) { ... }
async claimShift(listingId: number, data: ClaimData) { ... }
async approveClaim(claimId: number, data?: ApprovalData) { ... }
async createPreferences(data: SwapPreferences) { ... }
async updatePreferences(data: Partial<SwapPreferences>) { ... }
async getNotifications(params?: QueryParams) { ... }
```

**Type Safety Improvements**:
- ✅ Function parameters now have explicit types
- ✅ IDE autocomplete now works for all API calls
- ✅ TypeScript catches invalid parameters at compile time
- ✅ Self-documenting API contracts

**Verification**: TypeScript compilation passed with no new errors

---

### 2. src/api/domains/makerspace/tech-booking-api.ts ✅

**Date**: February 11, 2026
**Any types removed**: 1

**Changes**:
- Added `TechFollowUp` interface for follow-up session tracking

**Before**:
```typescript
export interface BookingDetailResponse extends TechAssistanceBooking {
  assigned_staff?: TechAssistanceStaff
  session_notes?: TechSessionNote[]
  resources?: TechResourceHandout[]
  follow_ups?: any[]
  impact_tracking?: TechSkillImpact
}
```

**After**:
```typescript
export interface TechFollowUp {
  id: number
  original_booking_id: number
  follow_up_booking_id: number
  suggested_timing?: string
  staff_recommendation?: string
  status: string
  created_at: string
}

export interface BookingDetailResponse extends TechAssistanceBooking {
  assigned_staff?: TechAssistanceStaff
  session_notes?: TechSessionNote[]
  resources?: TechResourceHandout[]
  follow_ups?: TechFollowUp[]
  impact_tracking?: TechSkillImpact
}
```

**Type Safety Improvements**:
- ✅ Follow-up sessions now have explicit structure
- ✅ IDE can autocomplete follow-up properties
- ✅ TypeScript validates follow-up data structure

**Verification**: TypeScript compilation passed with no new errors

---

### 3. src/api/domains/admin/annual-reports-api.ts ✅

**Date**: February 11, 2026
**Any types removed**: 2

**Changes**:
- Replaced `[key: string]: any` with specific union types in `AnnualReportMetrics`
- Replaced `[key: string]: any` with specific union types in `AnnualReport`

**Before**:
```typescript
export interface AnnualReportMetrics {
  total_checkouts?: number
  // ... other fields ...
  [key: string]: any
}

export interface AnnualReport {
  id: number
  // ... other fields ...
  [key: string]: any
}

export interface YoYComparison {
  report_id: number
  current_year: Record<string, any>
  prior_year: Record<string, any>
  growth_percent: Record<string, number | null>
}
```

**After**:
```typescript
export interface AnnualReportMetrics {
  total_checkouts?: number
  // ... other fields ...
  [key: string]: number | string | boolean | null | undefined
}

export interface AnnualReport {
  id: number
  // ... other fields ...
  [key: string]: number | string | boolean | null | undefined | AnnualReportValidationError[]
}

export interface YoYComparison {
  report_id: number
  current_year: Record<string, number | string | boolean | null | undefined>
  prior_year: Record<string, number | string | boolean | null | undefined>
  growth_percent: Record<string, number | null>
}
```

**Type Safety Improvements**:
- ✅ Index signatures now enforce type constraints
- ✅ Records have explicit value types instead of `any`
- ✅ Better type inference for dynamically-added properties

**Verification**: TypeScript compilation passed with no new errors

---

### 4. src/api/domains/admin/volunteer-api.ts ✅

**Date**: February 11, 2026
**Any types removed**: 8

**Changes**:
- Added 8 comprehensive interfaces for volunteer management
- `VolunteerProfileUpdate` - Profile update data
- `VolunteerApplication` - Application submission
- `ApplicationApprovalData` - Application review
- `VolunteerAvailability` - Availability preferences
- `VolunteerShift` - Shift creation
- `HourLog` - Hour logging
- `VolunteerSkill` - Skill tracking
- `VolunteerRecognition` - Recognition/awards

**Before**:
```typescript
updateVolunteerProfile: async (volunteerId: number, data: any) => { ... }
submitApplication: async (applicationData: any) => { ... }
reviewApplication: async (..., approvalData?: any) => { ... }
setAvailability: async (volunteerId: number, availabilityData: any) => { ... }
createShift: async (shiftData: any) => { ... }
logHours: async (volunteerId: number, logData: any) => { ... }
addSkill: async (volunteerId: number, skillData: any) => { ... }
recordRecognition: async (volunteerId: number, recognitionData: any) => { ... }
```

**After**:
```typescript
updateVolunteerProfile: async (volunteerId: number, data: VolunteerProfileUpdate) => { ... }
submitApplication: async (applicationData: VolunteerApplication) => { ... }
reviewApplication: async (..., approvalData?: ApplicationApprovalData) => { ... }
setAvailability: async (volunteerId: number, availabilityData: VolunteerAvailability) => { ... }
createShift: async (shiftData: VolunteerShift) => { ... }
logHours: async (volunteerId: number, logData: HourLog) => { ... }
addSkill: async (volunteerId: number, skillData: VolunteerSkill) => { ... }
recordRecognition: async (volunteerId: number, recognitionData: VolunteerRecognition) => { ... }
```

**Type Safety Improvements**:
- ✅ Complete volunteer management API now fully typed
- ✅ 8 distinct interfaces for different operations
- ✅ Clear documentation of required vs optional fields
- ✅ Better IDE support for complex volunteer workflows

**Verification**: TypeScript compilation passed with no new errors

---

### 5. Multiple Files - Onboarding and Legal ✅

**Date**: February 11, 2026
**Any types removed**: 2

**Files Changed**:

#### src/api/onboarding-api.ts
- Added `OnboardingUpdate` interface for onboarding record updates

**Before**:
```typescript
updateOnboarding: async (onboardingId: number, data: any) => { ... }
```

**After**:
```typescript
export interface OnboardingUpdate {
  department?: string
  position?: string
  start_date?: string
  expected_completion_date?: string
  manager_id?: number
  buddy_mentor_id?: number
  probation_end_date?: string
  status?: string
  actual_completion_date?: string
  completion_notes?: string
}

updateOnboarding: async (onboardingId: number, data: OnboardingUpdate) => { ... }
```

#### src/components/legal/ExpandableGuideCard.tsx
- Added `CostBreakdownItem` interface for legal guide cost breakdown

**Before**:
```typescript
cost_breakdown?: Record<string, unknown>[]
// ...
guide.cost_breakdown.map((item: any, idx) => ( ... ))
```

**After**:
```typescript
interface CostBreakdownItem {
  name?: string
  amount?: number | string
  [key: string]: unknown
}

cost_breakdown?: CostBreakdownItem[]
// ...
guide.cost_breakdown.map((item: CostBreakdownItem, idx) => ( ... ))
```

**Type Safety Improvements**:
- ✅ Onboarding updates now have explicit field types
- ✅ Legal guide cost breakdown properly typed
- ✅ Better autocomplete for nested object properties

**Verification**: TypeScript compilation passed with no new errors

---

### 6. src/components/staff/PolicyAcknowledgmentForm.tsx ✅

**Date**: February 11, 2026
**Any types removed**: 2

**Changes**:
- Added `PolicyAcknowledgment` interface for policy acknowledgment records
- Added `ApiError` interface for mutation error handling

**Before**:
```typescript
interface PolicyAcknowledgmentFormProps {
  onboardingId: number;
  acknowledgedPolicies: any[];
  onSuccess?: () => void;
}

const acknowledgeMutation = useMutation({
  // ...
  onError: (error: any) => { ... }
});
```

**After**:
```typescript
interface PolicyAcknowledgment {
  id: number
  policy_id: number
  acknowledged_at: string
  acknowledged_by_id: number
}

interface ApiError {
  response?: {
    data?: {
      detail?: string
    }
  }
  message?: string
}

interface PolicyAcknowledgmentFormProps {
  onboardingId: number;
  acknowledgedPolicies: PolicyAcknowledgment[];
  onSuccess?: () => void;
}

const acknowledgeMutation = useMutation({
  // ...
  onError: (error: ApiError) => { ... }
});
```

**Type Safety Improvements**:
- ✅ Policy acknowledgments now have explicit structure
- ✅ Error handling properly typed
- ✅ IDE autocomplete for policy acknowledgment properties

**Verification**: TypeScript compilation passed with no new errors

---

### 7. src/components/staff/CheckInMeetingForm.tsx ✅

**Date**: February 11, 2026
**Any types removed**: 5

**Changes**:
- Added `CheckInMeeting` interface for check-in meeting records
- Added `ScheduleMeetingData` interface for scheduling meetings
- Added `CompleteMeetingData` interface for completing meetings
- Added `ApiError` interface for mutation error handling

**Before**:
```typescript
interface CheckInMeetingFormProps {
  onboardingId: number;
  meetings: any[];
  onSuccess?: () => void;
}

const scheduleMutation = useMutation({
  mutationFn: (data: any) => { ... }
  onError: (error: any) => { ... }
});

const completeMutation = useMutation({
  mutationFn: (data: any) => { ... }
  onError: (error: any) => { ... }
});
```

**After**:
```typescript
interface CheckInMeeting {
  id: number
  period: string
  scheduled_date: string
  scheduled_time?: string
  scheduled_with_id?: number
  topics?: string[]
  completed_at?: string
  meeting_notes?: string
  feedback_from_new_hire?: string
  feedback_from_manager?: string
  action_items?: string[]
}

interface ScheduleMeetingData {
  period: string
  scheduled_date: string
  scheduled_time?: string
  scheduled_with_id?: number
  topics?: string[]
}

interface CompleteMeetingData {
  meetingId: number
  updates: {
    completed_at: string
    meeting_notes?: string
    feedback_from_new_hire?: string
    feedback_from_manager?: string
    action_items?: string[]
  }
}

interface CheckInMeetingFormProps {
  onboardingId: number;
  meetings: CheckInMeeting[];
  onSuccess?: () => void;
}

const scheduleMutation = useMutation({
  mutationFn: (data: ScheduleMeetingData) => { ... }
  onError: (error: ApiError) => { ... }
});

const completeMutation = useMutation({
  mutationFn: (data: CompleteMeetingData) => { ... }
  onError: (error: ApiError) => { ... }
});
```

**Type Safety Improvements**:
- ✅ Check-in meetings now have comprehensive type definitions
- ✅ Separate interfaces for schedule vs complete operations
- ✅ Complex nested update structure properly typed
- ✅ All mutation parameters and error handlers typed

**Verification**: TypeScript compilation passed with no new errors

---

### 8. src/components/staff/SystemAccessRequestForm.tsx ✅

**Date**: February 11, 2026
**Any types removed**: 2

**Changes**:
- Added `SystemAccess` interface for system access definitions
- Added `SystemProvisioning` interface for provisioning records
- Added `ApiError` interface for mutation error handling

**Before**:
```typescript
interface SystemAccessRequestFormProps {
  onboardingId: number;
  provisioning: any[];
  onSuccess?: () => void;
}

const requestMutation = useMutation({
  // ...
  onError: (error: any) => { ... }
});
```

**After**:
```typescript
interface SystemAccess {
  id: number
  system_name: string
  access_type: string
  description?: string
  provisioning_instructions?: string
  deprovisioning_instructions?: string
}

interface SystemProvisioning {
  id: number
  system_access_id: number
  system_access?: SystemAccess
  status: string
  provisioned_at?: string
  provisioned_by_id?: number
  credentials_provided?: boolean
  credentials_provided_at?: string
  revoked_at?: string
  revoked_by_id?: number
  revocation_reason?: string
  notes?: string
}

interface SystemAccessRequestFormProps {
  onboardingId: number;
  provisioning: SystemProvisioning[];
  onSuccess?: () => void;
}

const requestMutation = useMutation({
  // ...
  onError: (error: ApiError) => { ... }
});
```

**Type Safety Improvements**:
- ✅ System provisioning records now have comprehensive types
- ✅ Nested system access details properly typed
- ✅ Credential tracking and revocation fields all typed
- ✅ Error handling properly typed

**Verification**: TypeScript compilation passed with no new errors

---

### 9. src/components/staff/OrientationSchedulingForm.tsx ✅

**Date**: February 11, 2026
**Any types removed**: 3

**Changes**:
- Added `OrientationItem` interface for orientation activity records
- Added `CreateOrientationData` interface for creating activities
- Added `ApiError` interface for mutation error handling

**Before**:
```typescript
interface OrientationSchedulingFormProps {
  onboardingId: number;
  items: any[];
  onSuccess?: () => void;
}

const createMutation = useMutation({
  mutationFn: (data: any) => { ... }
  onError: (error: any) => { ... }
});
```

**After**:
```typescript
interface OrientationItem {
  id: number
  activity_title: string
  description?: string
  scheduled_time: string
  duration_minutes: number
  location?: string
  facilitator_id?: number
  status?: string
  completed_at?: string
}

interface CreateOrientationData {
  activity_title: string
  description?: string
  scheduled_time: string
  duration_minutes: number
  location?: string
  facilitator_id?: number
}

interface OrientationSchedulingFormProps {
  onboardingId: number;
  items: OrientationItem[];
  onSuccess?: () => void;
}

const createMutation = useMutation({
  mutationFn: (data: CreateOrientationData) => { ... }
  onError: (error: ApiError) => { ... }
});
```

**Type Safety Improvements**:
- ✅ Orientation activities now have proper type definitions
- ✅ Distinct interfaces for stored vs create data
- ✅ All activity properties properly typed
- ✅ Error handling properly typed

**Verification**: TypeScript compilation passed with no new errors

---

### 10. src/components/staff/StaffOnboardingDetailsModal.tsx ✅

**Date**: February 11, 2026
**Any types removed**: 8

**Changes**:
- Added comprehensive `OnboardingDetails` interface for full onboarding records
- Added 7 supporting interfaces for all nested data structures:
  - `CheckInMeeting` - Check-in meeting records
  - `PreArrivalChecklistItem` - Pre-arrival tasks
  - `OrientationItem` - Orientation activities
  - `TrainingModule` & `TrainingAssignment` - Training data
  - `Policy` & `PolicyAcknowledgment` - Policy tracking
  - `SystemAccess` & `SystemProvisioning` - System access
- Added `ApiError` interface for error handling
- Removed all `any` annotations from map functions (TypeScript now infers correct types)

**Before**:
```typescript
interface StaffOnboardingDetailsModalProps {
  onboarding: any;
  isOpen: boolean;
  onClose: () => void;
}

catch (error: any) { ... }

onboarding.check_in_meetings.map((meeting: any) => ...)
onboarding.pre_arrival_checklist.map((item: any) => ...)
onboarding.orientation_schedule.map((item: any) => ...)
onboarding.training_assignments.map((assignment: any) => ...)
onboarding.policy_acknowledgments.map((ack: any) => ...)
onboarding.system_access_provisioning.map((access: any) => ...)
```

**After**:
```typescript
interface OnboardingDetails {
  id: number
  user_id: number
  user_name?: string
  position: string
  department: string
  start_date: string
  status: string
  buddy_mentor_id?: number
  check_in_meetings?: CheckInMeeting[]
  pre_arrival_checklist?: PreArrivalChecklistItem[]
  orientation_schedule?: OrientationItem[]
  training_assignments?: TrainingAssignment[]
  policy_acknowledgments?: PolicyAcknowledgment[]
  system_access_provisioning?: SystemProvisioning[]
}

interface StaffOnboardingDetailsModalProps {
  onboarding: OnboardingDetails;
  isOpen: boolean;
  onClose: () => void;
}

catch (error: unknown) {
  const apiError = error as ApiError;
  ...
}

onboarding.check_in_meetings.map((meeting) => ...) // TypeScript infers CheckInMeeting
onboarding.pre_arrival_checklist.map((item) => ...) // TypeScript infers PreArrivalChecklistItem
// etc. - all map functions now have type inference!
```

**Type Safety Improvements**:
- ✅ Complete onboarding object structure now fully typed
- ✅ All nested arrays have proper interface definitions
- ✅ TypeScript can infer types in map functions automatically
- ✅ Comprehensive modal displaying all onboarding aspects is now type-safe
- ✅ Error handling uses proper type narrowing (unknown → ApiError)

**Verification**: TypeScript compilation passed with no new errors

---

### 16. src/components/VolunteerManagement.tsx ✅

**Date**: February 11, 2026
**Any types removed**: 9

**Changes**:
- Added 8 comprehensive TypeScript interfaces for volunteer management:
  - `Milestone` - Milestone achievements (100 hours, etc.)
  - `VolunteerProfile` - Complete volunteer profile data
  - `Shift` - Volunteer shift scheduling
  - `HourLog` - Hour logging and tracking
  - `Training` - Training completion records
  - `Skill` - Volunteer skills and proficiency
  - `SkillMatch` - Skill-based opportunity matching
  - `Appreciation` - Recognition and appreciation records

**Before**:
```typescript
{milestones.map((milestone: any) => ...)}
const OverviewTab: React.FC<{ profile: any }> = ({ profile }) => {...}
{myShifts.map((shift: any) => ...)}
const ShiftList: React.FC<{ shifts: any[] }> = ({ shifts }) => {...}
{shifts.map((shift: any) => ...)}
{hourLogs.logs.map((log: any) => ...)}
{trainings?.map((training: any) => ...)}
{skills.map((skill: any) => ...)}
{matches.map((match: any) => ...)}
{appreciation.map((record: any) => ...)}
```

**After**:
```typescript
interface Milestone {
  id: number
  milestone_type: string
  achieved_at?: string
}

interface VolunteerProfile {
  user?: { name: string }
  primary_role_category: string
  status: string
  phone?: string
  max_hours_per_week: number
  created_at: string
  total_hours?: number
  total_shifts?: number
}

{milestones.map((milestone: Milestone) => ...)}
const OverviewTab: React.FC<{ profile: VolunteerProfile }> = ({ profile }) => {...}
{myShifts.map((shift: Shift) => ...)}
const ShiftList: React.FC<{ shifts: Shift[] }> = ({ shifts }) => {...}
{shifts.map((shift: Shift) => ...)}
{hourLogs.logs.map((log: HourLog) => ...)}
{trainings?.map((training: Training) => ...)}
{skills.map((skill: Skill) => ...)}
{matches.map((match: SkillMatch) => ...)}
{appreciation.map((record: Appreciation) => ...)}
```

**Type Safety Improvements**:
- ✅ Complete volunteer dashboard now fully typed
- ✅ All volunteer data structures have explicit interfaces
- ✅ Milestone tracking properly typed
- ✅ Shift management with full type safety
- ✅ Hour logging and verification typed
- ✅ Training records with completion tracking
- ✅ Skills and matching system fully typed
- ✅ Recognition/appreciation system typed

**Verification**: TypeScript compilation passed with no new errors

**Progress Milestone**: 🎉 **Crossed 60% completion!** (218/360 fixed)

---

## Next Steps

Continuing to find and fix remaining `any` types in order of discovery.

**Estimated Completion**: ~35-40 files remaining to modify

---

**Last Updated**: February 11, 2026
**Iterations Completed**: 16
