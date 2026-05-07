/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Compliance API Hooks
 * React Query hooks for compliance tracking system API endpoints
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { fetchApi, isApiError } from '@/lib/api-client';
import { API_BASE as API_ROOT } from '@/api/types';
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

const API_BASE = '/compliance';

// ==================== Dashboard Queries ====================

export function useComplianceDashboard() {
  return useQuery({
    queryKey: ['compliance', 'dashboard'],
    queryFn: async () => {
      return await fetchApi<ComplianceDashboardOverview>(`${API_BASE}/dashboard`);
    },
    refetchInterval: 5 * 60 * 1000, // Refetch every 5 minutes
  });
}

export function useComplianceAlerts() {
  return useQuery({
    queryKey: ['compliance', 'alerts'],
    queryFn: async () => {
      const data = await fetchApi<DeadlineAlert[] | { alerts: DeadlineAlert[] }>(`${API_BASE}/alerts`);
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
      const data = await fetchApi<ADACompliance[] | { ada: ADACompliance[] }>(`${API_BASE}/ada`);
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
      return await fetchApi<ADACompliance>(`${API_BASE}/ada`, {
        method: 'PUT',
        body: { id, ...data },
      });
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
      const data = await fetchApi<InsurancePolicy[] | { policies: InsurancePolicy[] }>(`${API_BASE}/insurance`);
      return (Array.isArray(data) ? data : data.policies || []) as InsurancePolicy[];
    },
  });
}

export function useCreateInsurancePolicy() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: InsurancePolicyCreate) => {
      return await fetchApi<InsurancePolicy>(`${API_BASE}/insurance`, {
        method: 'POST',
        body: data,
      });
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
      return await fetchApi<InsurancePolicy>(`${API_BASE}/insurance/${id}`, {
        method: 'PUT',
        body: data,
      });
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
      await fetchApi<void>(`${API_BASE}/insurance/${id}`, {
        method: 'DELETE',
        skipJsonParse: true,
      });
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
      const data = await fetchApi<SafetyInspection[] | { inspections: SafetyInspection[] }>(`${API_BASE}/inspections`);
      return (Array.isArray(data) ? data : data.inspections || []) as SafetyInspection[];
    },
  });
}

export function useCreateSafetyInspection() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: SafetyInspectionCreate) => {
      return await fetchApi<SafetyInspection>(`${API_BASE}/inspections`, {
        method: 'POST',
        body: data,
      });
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
      const data = await fetchApi<StaffCertification[] | { certifications: StaffCertification[] }>(`${API_BASE}/certifications`);
      return (Array.isArray(data) ? data : data.certifications || []) as StaffCertification[];
    },
  });
}

export function useExpiringCertifications() {
  return useQuery({
    queryKey: ['compliance', 'certifications', 'expiring-soon'],
    queryFn: async () => {
      const data = await fetchApi<ExpiringCertification[] | { certifications: ExpiringCertification[] }>(`${API_BASE}/certifications/expiring-soon`);
      return (Array.isArray(data) ? data : data.certifications || []) as ExpiringCertification[];
    },
    refetchInterval: 60 * 60 * 1000, // Refetch every hour
  });
}

export function useCreateStaffCertification() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: StaffCertificationCreate) => {
      return await fetchApi<StaffCertification>(`${API_BASE}/certifications`, {
        method: 'POST',
        body: data,
      });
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
      const data = await fetchApi<Incident[] | { incidents: Incident[] }>(`${API_BASE}/incidents`);
      return (Array.isArray(data) ? data : data.incidents || []) as Incident[];
    },
  });
}

export function useCreateIncident() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: IncidentCreate) => {
      return await fetchApi<Incident>(`${API_BASE}/incidents`, {
        method: 'POST',
        body: data,
      });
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
      return await fetchApi<Incident>(`${API_BASE}/incidents/${id}`, {
        method: 'PUT',
        body: data,
      });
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
      const data = await fetchApi<PolicyReview[] | { policies: PolicyReview[] }>(`${API_BASE}/policies`);
      return (Array.isArray(data) ? data : data.policies || []) as PolicyReview[];
    },
  });
}

export function useCreatePolicyReview() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: PolicyReviewCreate) => {
      return await fetchApi<PolicyReview>(`${API_BASE}/policies`, {
        method: 'POST',
        body: data,
      });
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
      return await fetchApi<AuditChecklist>(`${API_BASE}/audit/${type}`);
    },
    enabled: !!type,
  });
}

export function useCreateAuditChecklist() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: AuditChecklistCreate) => {
      return await fetchApi<AuditChecklist>(`${API_BASE}/audit`, {
        method: 'POST',
        body: data,
      });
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
      return await fetchApi<AuditChecklistItem>(
        `${API_BASE}/audit/${auditId}/item/${itemId}`,
        {
          method: 'PUT',
          body: data,
        }
      );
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