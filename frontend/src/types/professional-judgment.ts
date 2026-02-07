/**
 * Professional Judgment - TypeScript Interfaces
 *
 * Supports staff as trusted professionals with types for:
 * - Policy overrides (reason-based, not permission-based)
 * - Committee participation
 * - Project leadership
 * - Policy feedback and voice
 * - Expertise recognition
 * - Professional development
 */

// ==================== Enums ====================

export type OverrideCategory = 'immediate' | 'documented' | 'reviewed';

export type OverrideStatus = 'active' | 'resolved' | 'reviewed' | 'led_to_policy_change';

export type ExceptionOutcome = 'positive' | 'neutral' | 'mixed' | 'learning_opportunity';

export type CommitteeStatus = 'active' | 'on_hold' | 'completed' | 'archived';

export type CommitteeMemberRole = 'member' | 'chair' | 'secretary' | 'facilitator';

export type MembershipStatus = 'active' | 'on_leave' | 'departed';

export type ProjectStatus = 'proposed' | 'approved' | 'in_progress' | 'completed' | 'paused' | 'cancelled';

export type PolicyFeedbackType = 'comment' | 'proposal' | 'concern' | 'endorsement' | 'amendment';

export type PolicyFeedbackStatus = 'submitted' | 'under_review' | 'accepted' | 'partially_accepted' | 'deferred' | 'declined';

export type ExpertiseLevel = 'developing' | 'proficient' | 'advanced' | 'expert';

export type DevelopmentCategory = 'technical_skills' | 'subject_expertise' | 'leadership' | 'community_engagement' | 'innovation' | 'personal_growth';

export type DevelopmentActivityType = 'conference' | 'course' | 'workshop' | 'reading' | 'peer_learning' | 'mentoring' | 'presentation' | 'publication' | 'certification' | 'project_based';

export type RecognitionType = 'peer_recognition' | 'conference_presentation' | 'internal_training_led' | 'publication' | 'mentorship' | 'project_leadership';

// ==================== Policy Override Types ====================

export interface PolicyOverride {
  id: number;
  organization_id: number;
  staff_id: number;
  policy_area: string;
  standard_policy: string;
  action_taken: string;
  reasoning: string;
  patron_circumstance?: string;
  category: OverrideCategory;
  status: OverrideStatus;
  outcome?: ExceptionOutcome;
  outcome_notes?: string;
  reviewed_by_id?: number;
  review_date?: string;
  review_notes?: string;
  led_to_policy_review: boolean;
  policy_change_reference?: string;
  financial_impact?: number;
  created_at: string;
  updated_at?: string;
}

export interface PolicyOverrideCreate {
  policy_area: string;
  standard_policy: string;
  action_taken: string;
  reasoning: string;
  patron_circumstance?: string;
  category: OverrideCategory;
  financial_impact?: number;
}

export interface PolicyOverrideUpdate {
  outcome?: ExceptionOutcome;
  outcome_notes?: string;
  status?: OverrideStatus;
  review_notes?: string;
}

export interface PolicyOverrideListItem {
  id: number;
  staff_id: number;
  policy_area: string;
  action_taken: string;
  category: OverrideCategory;
  status: OverrideStatus;
  outcome?: ExceptionOutcome;
  created_at: string;
}

// ==================== Committee Types ====================

export interface Committee {
  id: number;
  organization_id: number;
  name: string;
  purpose: string;
  meeting_frequency?: string;
  status: CommitteeStatus;
  is_standing: boolean;
  proposed_by_id?: number;
  approved_date?: string;
  focus_areas: string[];
  expected_outcomes?: string;
  created_at: string;
  updated_at?: string;
}

export interface CommitteeCreate {
  name: string;
  purpose: string;
  meeting_frequency?: string;
  is_standing?: boolean;
  focus_areas?: string[];
  expected_outcomes?: string;
}

export interface CommitteeUpdate {
  name?: string;
  purpose?: string;
  meeting_frequency?: string;
  status?: CommitteeStatus;
  focus_areas?: string[];
  expected_outcomes?: string;
}

export interface CommitteeMember {
  id: number;
  committee_id: number;
  staff_id: number;
  role: CommitteeMemberRole;
  status: MembershipStatus;
  joined_date: string;
  departed_date?: string;
  contributions_summary?: string;
  created_at: string;
}

export interface CommitteeMemberCreate {
  committee_id: number;
  role?: CommitteeMemberRole;
}

// ==================== Project Types ====================

export interface StaffProject {
  id: number;
  organization_id: number;
  title: string;
  description: string;
  expected_impact?: string;
  resources_needed?: string;
  lead_id: number;
  team_member_ids: number[];
  status: ProjectStatus;
  approved_by_id?: number;
  approved_date?: string;
  approval_notes?: string;
  budget_requested?: number;
  budget_approved?: number;
  budget_spent: number;
  proposed_start_date?: string;
  proposed_end_date?: string;
  actual_start_date?: string;
  actual_end_date?: string;
  outcomes_summary?: string;
  lessons_learned?: string;
  is_innovation_project: boolean;
  tags: string[];
  created_at: string;
  updated_at?: string;
}

export interface StaffProjectCreate {
  title: string;
  description: string;
  expected_impact?: string;
  resources_needed?: string;
  team_member_ids?: number[];
  budget_requested?: number;
  proposed_start_date?: string;
  proposed_end_date?: string;
  is_innovation_project?: boolean;
  tags?: string[];
}

export interface StaffProjectUpdate {
  title?: string;
  description?: string;
  status?: ProjectStatus;
  team_member_ids?: number[];
  budget_spent?: number;
  actual_start_date?: string;
  actual_end_date?: string;
  outcomes_summary?: string;
  lessons_learned?: string;
  tags?: string[];
}

export interface StaffProjectApproval {
  status: ProjectStatus;
  approval_notes?: string;
  budget_approved?: number;
}

export interface StaffProjectListItem {
  id: number;
  title: string;
  lead_id: number;
  status: ProjectStatus;
  is_innovation_project: boolean;
  tags: string[];
  created_at: string;
}

// ==================== Policy Feedback Types ====================

export interface PolicyFeedback {
  id: number;
  organization_id: number;
  submitted_by_id?: number;
  is_anonymous: boolean;
  policy_name: string;
  policy_document?: string;
  feedback_type: PolicyFeedbackType;
  title: string;
  content: string;
  proposed_change?: string;
  rationale?: string;
  status: PolicyFeedbackStatus;
  reviewed_by_id?: number;
  review_date?: string;
  review_response?: string;
  led_to_change: boolean;
  change_description?: string;
  created_at: string;
  updated_at?: string;
}

export interface PolicyFeedbackCreate {
  policy_name: string;
  policy_document?: string;
  feedback_type: PolicyFeedbackType;
  title: string;
  content: string;
  proposed_change?: string;
  rationale?: string;
  is_anonymous?: boolean;
}

export interface PolicyFeedbackReview {
  status: PolicyFeedbackStatus;
  review_response?: string;
  led_to_change?: boolean;
  change_description?: string;
}

export interface PolicyFeedbackListItem {
  id: number;
  policy_name: string;
  feedback_type: PolicyFeedbackType;
  title: string;
  status: PolicyFeedbackStatus;
  is_anonymous: boolean;
  led_to_change: boolean;
  created_at: string;
}

// ==================== Expertise Types ====================

export interface StaffExpertise {
  id: number;
  staff_id: number;
  organization_id: number;
  domain: string;
  description?: string;
  level: ExpertiseLevel;
  relevant_credentials: string[];
  years_experience?: number;
  willing_to_mentor: boolean;
  willing_to_train: boolean;
  willing_to_consult: boolean;
  is_public: boolean;
  created_at: string;
  updated_at?: string;
}

export interface StaffExpertiseCreate {
  domain: string;
  description?: string;
  level?: ExpertiseLevel;
  relevant_credentials?: string[];
  years_experience?: number;
  willing_to_mentor?: boolean;
  willing_to_train?: boolean;
  willing_to_consult?: boolean;
  is_public?: boolean;
}

export interface StaffExpertiseUpdate {
  description?: string;
  level?: ExpertiseLevel;
  relevant_credentials?: string[];
  years_experience?: number;
  willing_to_mentor?: boolean;
  willing_to_train?: boolean;
  willing_to_consult?: boolean;
  is_public?: boolean;
}

export interface ExpertiseRecognition {
  id: number;
  organization_id: number;
  staff_id: number;
  recognition_type: RecognitionType;
  title: string;
  description?: string;
  recognized_by_id?: number;
  expertise_domain?: string;
  event_name?: string;
  event_date?: string;
  external_url?: string;
  created_at: string;
}

export interface ExpertiseRecognitionCreate {
  staff_id: number;
  recognition_type: RecognitionType;
  title: string;
  description?: string;
  expertise_domain?: string;
  event_name?: string;
  event_date?: string;
  external_url?: string;
}

// ==================== Professional Development Types ====================

export interface ProfessionalDevelopmentPlan {
  id: number;
  staff_id: number;
  organization_id: number;
  title: string;
  career_goals?: string;
  focus_areas: string[];
  planned_activities: string[];
  annual_budget?: number;
  budget_used: number;
  plan_year: number;
  is_active: boolean;
  last_review_date?: string;
  review_notes?: string;
  created_at: string;
  updated_at?: string;
}

export interface ProfessionalDevelopmentPlanCreate {
  title: string;
  career_goals?: string;
  focus_areas?: string[];
  planned_activities?: string[];
  annual_budget?: number;
  plan_year: number;
}

export interface ProfessionalDevelopmentPlanUpdate {
  title?: string;
  career_goals?: string;
  focus_areas?: string[];
  planned_activities?: string[];
  annual_budget?: number;
  review_notes?: string;
}

export interface DevelopmentActivity {
  id: number;
  plan_id: number;
  staff_id: number;
  title: string;
  description?: string;
  activity_type: DevelopmentActivityType;
  category: DevelopmentCategory;
  start_date?: string;
  end_date?: string;
  hours_spent?: number;
  cost?: number;
  approved: boolean;
  completed: boolean;
  completion_date?: string;
  reflection?: string;
  provider?: string;
  external_url?: string;
  certificate_earned: boolean;
  created_at: string;
  updated_at?: string;
}

export interface DevelopmentActivityCreate {
  plan_id: number;
  title: string;
  description?: string;
  activity_type: DevelopmentActivityType;
  category: DevelopmentCategory;
  start_date?: string;
  end_date?: string;
  hours_spent?: number;
  cost?: number;
  provider?: string;
  external_url?: string;
}

export interface DevelopmentActivityUpdate {
  completed?: boolean;
  completion_date?: string;
  reflection?: string;
  hours_spent?: number;
  cost?: number;
  certificate_earned?: boolean;
}
