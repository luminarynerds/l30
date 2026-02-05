/**
 * Compliance API Hooks
 * React Query hooks for compliance tracking system API endpoints
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { fetchApi, isApiError } from '@/lib/api-client';
import type {
  ComplianceDashboardOverview,
  DeadlineAlert,
  InsurancePolicy,
  InsurancePolicyCreate,
  SafetyInspection,
  SafetyInspectionCreate,
  StaffCertification,
  StaffCertificationCreate,
  ExpiringCertification,
  Incident,
  IncidentCreate,
  PolicyReview,
  PolicyReviewCreate,
  AuditChecklist,
  AuditChecklistItem,
  AuditChecklistCreate,
  ADACompliance,
  ADAComplianceUpdate,
} from '@/types/compliance';

const API_BASE = '/api/v1/compliance';

// ==================== Dashboard Queries ====================

export function useComplianceDashboard() {
  return useQuery({
    queryKey: ['compliance', 'dashboard'],
    queryFn: async () => {
      const response = await fetchApi(`${API_BASE}/dashboard`);
      if (!response.ok) throw new Error('Failed to fetch dashboard');
      return (await response.json()) as ComplianceDashboardOverview;
    },
    refetchInterval: 5 * 60 * 1000, // Refetch every 5 minutes
  });
}

export function useComplianceAlerts() {
  return useQuery({
    queryKey: ['compliance', 'alerts'],
    queryFn: async () => {
      const response = await fetchApi(`${API_BASE}/alerts`);
      if (!response.ok) throw new Error('Failed to fetch alerts');
      const data = await response.json();
      return (Array.isArray(data) ? data : data.alerts || []) as DeadlineAlert[];
    },
    refetchInterval: 10 * 60 * 1000, // Refetch every 10 minutes
  });
}

// ==================== ADA Compliance ====================

export function useADACompliance() {
  return useQuery({
    queryKey: ['compliance', 'ada'],
    queryFn: async () => {
      const response = await fetchApi(`${API_BASE}/ada`);
      if (!response.ok) throw new Error('Failed to fetch ADA compliance');
      const data = await response.json();
      return (Array.isArray(data) ? data : data.ada || []) as ADACompliance[];
    },
  });
}

export function useUpdateADACompliance() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: string;
      data: ADAComplianceUpdate;
    }) => {
      const response = await fetchApi(`${API_BASE}/ada`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, ...data }),
      });
      if (!response.ok) throw new Error('Failed to update ADA compliance');
      return (await response.json()) as ADACompliance;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['compliance', 'ada'] });
      queryClient.invalidateQueries({ queryKey: ['compliance', 'dashboard'] });
      toast.success('ADA compliance updated');
    },
    onError: (error) => {
      toast.error(
        isApiError(error) ? error.message : 'Failed to update ADA compliance'
      );
    },
  });
}

// ==================== Insurance Policies ====================

export function useInsurancePolicies() {
  return useQuery({
    queryKey: ['compliance', 'insurance'],
    queryFn: async () => {
      const response = await fetchApi(`${API_BASE}/insurance`);
      if (!response.ok) throw new Error('Failed to fetch insurance policies');
      const data = await response.json();
      return (Array.isArray(data) ? data : data.policies || []) as InsurancePolicy[];
    },
  });
}

export function useCreateInsurancePolicy() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: InsurancePolicyCreate) => {
      const response = await fetchApi(`${API_BASE}/insurance`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error('Failed to create insurance policy');
      return (await response.json()) as InsurancePolicy;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['compliance', 'insurance'] });
      queryClient.invalidateQueries({ queryKey: ['compliance', 'dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['compliance', 'alerts'] });
      toast.success('Insurance policy created');
    },
    onError: (error) => {
      toast.error(
        isApiError(error) ? error.message : 'Failed to create insurance policy'
      );
    },
  });
}

export function useUpdateInsurancePolicy() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: string;
      data: Partial<InsurancePolicyCreate>;
    }) => {
      const response = await fetchApi(`${API_BASE}/insurance/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error('Failed to update insurance policy');
      return (await response.json()) as InsurancePolicy;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['compliance', 'insurance'] });
      queryClient.invalidateQueries({ queryKey: ['compliance', 'dashboard'] });
      toast.success('Insurance policy updated');
    },
    onError: (error) => {
      toast.error(
        isApiError(error) ? error.message : 'Failed to update insurance policy'
      );
    },
  });
}

export function useDeleteInsurancePolicy() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const response = await fetchApi(`${API_BASE}/insurance/${id}`, {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error('Failed to delete insurance policy');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['compliance', 'insurance'] });
      queryClient.invalidateQueries({ queryKey: ['compliance', 'dashboard'] });
      toast.success('Insurance policy deleted');
    },
    onError: (error) => {
      toast.error(
        isApiError(error) ? error.message : 'Failed to delete insurance policy'
      );
    },
  });
}

// ==================== Safety Inspections ====================

export function useSafetyInspections() {
  return useQuery({
    queryKey: ['compliance', 'inspections'],
    queryFn: async () => {
      const response = await fetchApi(`${API_BASE}/inspections`);
      if (!response.ok) throw new Error('Failed to fetch inspections');
      const data = await response.json();
      return (Array.isArray(data) ? data : data.inspections || []) as SafetyInspection[];
    },
  });
}

export function useCreateSafetyInspection() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: SafetyInspectionCreate) => {
      const response = await fetchApi(`${API_BASE}/inspections`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error('Failed to create inspection');
      return (await response.json()) as SafetyInspection;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['compliance', 'inspections'] });
      queryClient.invalidateQueries({ queryKey: ['compliance', 'dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['compliance', 'alerts'] });
      toast.success('Inspection created');
    },
    onError: (error) => {
      toast.error(
        isApiError(error) ? error.message : 'Failed to create inspection'
      );
    },
  });
}

// ==================== Staff Certifications ====================

export function useStaffCertifications() {
  return useQuery({
    queryKey: ['compliance', 'certifications'],
    queryFn: async () => {
      const response = await fetchApi(`${API_BASE}/certifications`);
      if (!response.ok) throw new Error('Failed to fetch certifications');
      const data = await response.json();
      return (Array.isArray(data) ? data : data.certifications || []) as StaffCertification[];
    },
  });
}

export function useExpiringCertifications() {
  return useQuery({
    queryKey: ['compliance', 'certifications', 'expiring-soon'],
    queryFn: async () => {
      const response = await fetchApi(`${API_BASE}/certifications/expiring-soon`);
      if (!response.ok) throw new Error('Failed to fetch expiring certifications');
      const data = await response.json();
      return (Array.isArray(data) ? data : data.certifications || []) as ExpiringCertification[];
    },
    refetchInterval: 60 * 60 * 1000, // Refetch every hour
  });
}

export function useCreateStaffCertification() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: StaffCertificationCreate) => {
      const response = await fetchApi(`${API_BASE}/certifications`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error('Failed to create certification');
      return (await response.json()) as StaffCertification;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['compliance', 'certifications'] });
      queryClient.invalidateQueries({ queryKey: ['compliance', 'dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['compliance', 'alerts'] });
      toast.success('Certification added');
    },
    onError: (error) => {
      toast.error(
        isApiError(error) ? error.message : 'Failed to add certification'
      );
    },
  });
}

// ==================== Incidents ====================

export function useIncidents() {
  return useQuery({
    queryKey: ['compliance', 'incidents'],
    queryFn: async () => {
      const response = await fetchApi(`${API_BASE}/incidents`);
      if (!response.ok) throw new Error('Failed to fetch incidents');
      const data = await response.json();
      return (Array.isArray(data) ? data : data.incidents || []) as Incident[];
    },
  });
}

export function useCreateIncident() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: IncidentCreate) => {
      const response = await fetchApi(`${API_BASE}/incidents`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error('Failed to create incident report');
      return (await response.json()) as Incident;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['compliance', 'incidents'] });
      queryClient.invalidateQueries({ queryKey: ['compliance', 'dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['compliance', 'alerts'] });
      toast.success('Incident reported');
    },
    onError: (error) => {
      toast.error(
        isApiError(error) ? error.message : 'Failed to report incident'
      );
    },
  });
}

export function useUpdateIncident() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: string;
      data: Partial<IncidentCreate>;
    }) => {
      const response = await fetchApi(`${API_BASE}/incidents/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error('Failed to update incident');
      return (await response.json()) as Incident;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['compliance', 'incidents'] });
      queryClient.invalidateQueries({ queryKey: ['compliance', 'dashboard'] });
      toast.success('Incident updated');
    },
    onError: (error) => {
      toast.error(
        isApiError(error) ? error.message : 'Failed to update incident'
      );
    },
  });
}

// ==================== Policy Reviews ====================

export function usePolicyReviews() {
  return useQuery({
    queryKey: ['compliance', 'policies'],
    queryFn: async () => {
      const response = await fetchApi(`${API_BASE}/policies`);
      if (!response.ok) throw new Error('Failed to fetch policy reviews');
      const data = await response.json();
      return (Array.isArray(data) ? data : data.policies || []) as PolicyReview[];
    },
  });
}

export function useCreatePolicyReview() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: PolicyReviewCreate) => {
      const response = await fetchApi(`${API_BASE}/policies`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error('Failed to create policy review');
      return (await response.json()) as PolicyReview;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['compliance', 'policies'] });
      queryClient.invalidateQueries({ queryKey: ['compliance', 'dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['compliance', 'alerts'] });
      toast.success('Policy review created');
    },
    onError: (error) => {
      toast.error(
        isApiError(error) ? error.message : 'Failed to create policy review'
      );
    },
  });
}

// ==================== Audits ====================

export function useAuditChecklist(type: string) {
  return useQuery({
    queryKey: ['compliance', 'audit', type],
    queryFn: async () => {
      const response = await fetchApi(`${API_BASE}/audit/${type}`);
      if (!response.ok) throw new Error('Failed to fetch audit checklist');
      return (await response.json()) as AuditChecklist;
    },
    enabled: !!type,
  });
}

export function useCreateAuditChecklist() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: AuditChecklistCreate) => {
      const response = await fetchApi(`${API_BASE}/audit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error('Failed to create audit checklist');
      return (await response.json()) as AuditChecklist;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['compliance', 'audit'] });
      queryClient.invalidateQueries({ queryKey: ['compliance', 'dashboard'] });
      toast.success('Audit checklist created');
    },
    onError: (error) => {
      toast.error(
        isApiError(error) ? error.message : 'Failed to create audit checklist'
      );
    },
  });
}

export function useUpdateAuditChecklistItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      auditId,
      itemId,
      data,
    }: {
      auditId: string;
      itemId: string;
      data: Partial<AuditChecklistItem>;
    }) => {
      const response = await fetchApi(
        `${API_BASE}/audit/${auditId}/item/${itemId}`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        }
      );
      if (!response.ok) throw new Error('Failed to update checklist item');
      return (await response.json()) as AuditChecklistItem;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['compliance', 'audit'] });
      queryClient.invalidateQueries({ queryKey: ['compliance', 'dashboard'] });
      toast.success('Checklist item updated');
    },
    onError: (error) => {
      toast.error(
        isApiError(error) ? error.message : 'Failed to update checklist item'
      );
    },
  });
}
