/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Compliance Tracking System - TypeScript Interfaces
 * Defines all types for the compliance management system
 */

// ==================== Dashboard Types ====================

export interface ComplianceDashboardOverview {
  total_policies: number;
  policies_in_compliance: number;
  policies_at_risk: number;
  upcoming_deadlines_count: number;
  critical_alerts_count: number;
  compliance_score: number; // 0-100
  last_audit_date?: string;
}

export interface DeadlineAlert {
  id: string;
  type: 'insurance' | 'certification' | 'inspection' | 'policy_review' | 'audit';
  title: string;
  description: string;
  due_date: string;
  days_until_due: number;
  severity: 'critical' | 'high' | 'medium' | 'low';
  status: 'pending' | 'in_progress' | 'overdue';
  related_id?: string;
}

export interface ComplianceStatusCard {
  type: string;
  label: string;
  compliant_count: number;
  total_count: number;
  compliance_percentage: number;
  icon: string;
}

// ==================== Insurance Types ====================

export interface InsurancePolicy {
  id: string;
  policy_name: string;
  policy_number: string;
  provider: string;
  coverage_type: 'general_liability' | 'property' | 'workers_comp' | 'directors_officers' | 'cyber' | 'other';
  coverage_amount: number;
  deductible: number;
  start_date: string;
  end_date: string;
  renewal_date: string;
  premium_amount: number;
  payment_frequency: 'annual' | 'semi-annual' | 'quarterly' | 'monthly';
  is_active: boolean;
  agent_name?: string;
  agent_email?: string;
  agent_phone?: string;
  policy_document_url?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface InsurancePolicyCreate {
  policy_name: string;
  policy_number: string;
  provider: string;
  coverage_type: InsurancePolicy['coverage_type'];
  coverage_amount: number;
  deductible: number;
  start_date: string;
  end_date: string;
  renewal_date: string;
  premium_amount: number;
  payment_frequency: InsurancePolicy['payment_frequency'];
  agent_name?: string;
  agent_email?: string;
  agent_phone?: string;
  notes?: string;
}

// ==================== Safety Inspection Types ====================

export interface SafetyInspection {
  id: string;
  inspection_type: 'fire_safety' | 'building_code' | 'emergency_procedures' | 'accessibility' | 'hazmat';
  inspection_date: string;
  next_due_date: string;
  inspector_name: string;
  inspector_company?: string;
  findings: string;
  status: 'passed' | 'passed_with_observations' | 'failed' | 'pending';
  observations_count: number;
  corrective_actions_required: string[];
  corrective_actions_completed: string[];
  compliance_score?: number;
  notes?: string;
  report_url?: string;
  created_at: string;
  updated_at: string;
}

export interface SafetyInspectionCreate {
  inspection_type: SafetyInspection['inspection_type'];
  inspection_date: string;
  next_due_date: string;
  inspector_name: string;
  inspector_company?: string;
  findings: string;
  status: SafetyInspection['status'];
  observations_count?: number;
  corrective_actions_required?: string[];
  notes?: string;
}

// ==================== Staff Certification Types ====================

export interface StaffCertification {
  id: string;
  staff_id: string;
  staff_name: string;
  certification_type: 'cpr' | 'first_aid' | 'aed' | 'bloodborne_pathogens' | 'hazmat' | 'accessibility_training' | 'other';
  certification_name: string;
  issuing_body: string;
  issue_date: string;
  expiration_date: string;
  credential_id?: string;
  credential_url?: string;
  renewal_notification_sent: boolean;
  status: 'active' | 'expiring_soon' | 'expired' | 'pending_renewal';
  days_until_expiration?: number;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface StaffCertificationCreate {
  staff_id: string;
  staff_name: string;
  certification_type: StaffCertification['certification_type'];
  certification_name: string;
  issuing_body: string;
  issue_date: string;
  expiration_date: string;
  credential_id?: string;
  notes?: string;
}

export interface ExpiringCertification extends StaffCertification {
  days_until_expiration: number;
  renewal_url?: string;
}

// ==================== Incident Types ====================

export interface Incident {
  id: string;
  incident_type: 'injury' | 'property_damage' | 'patron_complaint' | 'safety_hazard' | 'security_breach' | 'accessibility_violation' | 'other';
  incident_date: string;
  report_date: string;
  location: string;
  description: string;
  involved_parties: string[]; // Names of involved parties
  witnesses?: string[];
  severity: 'minor' | 'moderate' | 'severe';
  injury_type?: 'none' | 'minor' | 'moderate' | 'severe';
  medical_attention_required: boolean;
  police_report_filed: boolean;
  police_report_number?: string;
  insurance_claim_filed: boolean;
  insurance_claim_number?: string;
  corrective_actions: string[];
  followup_required: boolean;
  followup_date?: string;
  status: 'open' | 'under_investigation' | 'resolved' | 'closed';
  assigned_to?: string;
  notes?: string;
  document_urls?: string[];
  created_at: string;
  updated_at: string;
}

export interface IncidentCreate {
  incident_type: Incident['incident_type'];
  incident_date: string;
  location: string;
  description: string;
  involved_parties: string[];
  witnesses?: string[];
  severity: Incident['severity'];
  injury_type?: Incident['injury_type'];
  medical_attention_required?: boolean;
  police_report_filed?: boolean;
  police_report_number?: string;
  insurance_claim_filed?: boolean;
  insurance_claim_number?: string;
  notes?: string;
}

// ==================== Policy Review Types ====================

export interface PolicyReview {
  id: string;
  policy_name: string;
  policy_category: 'personnel' | 'safety' | 'accessibility' | 'confidentiality' | 'financial' | 'other';
  last_review_date: string;
  next_review_date: string;
  reviewer_name?: string;
  review_status: 'current' | 'needs_review' | 'in_progress' | 'outdated';
  summary?: string;
  changes_required?: string[];
  approval_status: 'pending' | 'approved' | 'rejected';
  approved_by?: string;
  effective_date?: string;
  document_url?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface PolicyReviewCreate {
  policy_name: string;
  policy_category: PolicyReview['policy_category'];
  next_review_date: string;
  reviewer_name?: string;
  summary?: string;
  changes_required?: string[];
  document_url?: string;
  notes?: string;
}

// ==================== Audit Types ====================

export interface AuditChecklist {
  id: string;
  audit_type: 'ada' | 'fire_safety' | 'records_management' | 'financial' | 'personnel' | 'general';
  audit_name: string;
  created_date: string;
  last_updated_date: string;
  status: 'not_started' | 'in_progress' | 'completed' | 'followup_required';
  assigned_to?: string;
  completion_percentage: number;
  total_items: number;
  completed_items: number;
  items: AuditChecklistItem[];
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface AuditChecklistItem {
  id: string;
  item_number: number;
  description: string;
  category: string;
  requirement: string;
  status: 'not_started' | 'in_progress' | 'compliant' | 'non_compliant' | 'n/a';
  findings?: string;
  corrective_action?: string;
  responsible_party?: string;
  due_date?: string;
  completion_date?: string;
  evidence_url?: string;
  notes?: string;
}

export interface AuditChecklistCreate {
  audit_type: AuditChecklist['audit_type'];
  audit_name: string;
  assigned_to?: string;
  notes?: string;
}

// ==================== ADA Compliance Types ====================

export interface ADACompliance {
  id: string;
  category: 'physical_access' | 'digital_access' | 'communication' | 'service_animals' | 'reasonable_accommodations';
  status: 'compliant' | 'non_compliant' | 'in_progress' | 'pending_review';
  assessment_date: string;
  next_assessment_date: string;
  findings: string;
  corrective_actions: string[];
  completion_date?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface ADAComplianceUpdate {
  category: ADACompliance['category'];
  status: ADACompliance['status'];
  assessment_date: string;
  next_assessment_date: string;
  findings: string;
  corrective_actions: string[];
  completion_date?: string;
  notes?: string;
}

// ==================== Context State Types ====================

export interface ComplianceContextType {
  dashboard: ComplianceDashboardOverview | null;
  alerts: DeadlineAlert[];
  isLoading: boolean;
  error: string | null;
  refreshDashboard: () => Promise<void>;
  refreshAlerts: () => Promise<void>;
}
