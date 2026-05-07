/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * React Query hooks for all dashboard metrics endpoints.
 * Handles data fetching, caching, auto-refetch, and mutations.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { dashboardApi } from '@/services/dashboardApi'
import { DASHBOARD_REFRESH_INTERVAL_MS } from '@/constants/timeouts';

/**
 * Get complete dashboard metrics with auto-refetch every 60s.
 */
export const useCompleteMetrics = () => {
  return useQuery({
    queryKey: ['dashboard', 'metrics', 'complete'],
    queryFn: dashboardApi.getCompleteMetrics,
    refetchInterval: 60000, // Auto-refetch every 60 seconds
    staleTime: 120000, // Trust data until next poll cycle
    gcTime: 300000, // Cache for 5 minutes (was cacheTime)
  });
};

/**
 * Get circulation snapshot with auto-refetch every 30s.
 */
export const useCirculationSnapshot = () => {
  return useQuery({
    queryKey: ['dashboard', 'circulation', 'snapshot'],
    queryFn: dashboardApi.getCirculationSnapshot,
    refetchInterval: DASHBOARD_REFRESH_INTERVAL_MS, // Auto-refetch every 30 seconds
    staleTime: DASHBOARD_REFRESH_INTERVAL_MS * 2, // Trust data until next poll cycle
    gcTime: 120000,
  });
};

/**
 * Get paginated overdue items.
 */
export const useOverdueItems = (skip: number = 0, limit: number = 20) => {
  return useQuery({
    queryKey: ['dashboard', 'overdue', skip, limit],
    queryFn: () => dashboardApi.getOverdueItems(skip, limit),
    refetchInterval: 120000, // Auto-refetch every 2 minutes
    staleTime: 240000, // Trust data until next poll cycle
    gcTime: 300000,
  });
};

/**
 * Get popular items with time range filter.
 */
export const usePopularItems = (days: number = 90, limit: number = 20) => {
  return useQuery({
    queryKey: ['dashboard', 'popular', days, limit],
    queryFn: () => dashboardApi.getPopularItems(days, limit),
    refetchInterval: 300000, // Auto-refetch every 5 minutes
    staleTime: 600000, // Trust data until next poll cycle
    gcTime: 600000,
  });
};

/**
 * Get theme/subject circulation velocity.
 */
export const useThemeVelocity = (days: number = 90) => {
  return useQuery({
    queryKey: ['dashboard', 'velocity', days],
    queryFn: () => dashboardApi.getThemeVelocity(days),
    refetchInterval: 300000, // Auto-refetch every 5 minutes
    staleTime: 600000, // Trust data until next poll cycle
    gcTime: 600000,
  });
};

/**
 * Get hold queue status.
 */
export const useHoldQueueStatus = () => {
  return useQuery({
    queryKey: ['dashboard', 'holds', 'queue'],
    queryFn: dashboardApi.getHoldQueueStatus,
    refetchInterval: 60000, // Auto-refetch every 1 minute
    staleTime: 120000, // Trust data until next poll cycle
    gcTime: 300000,
  });
};

/**
 * Get system alerts.
 */
export const useSystemAlerts = () => {
  return useQuery({
    queryKey: ['dashboard', 'alerts'],
    queryFn: dashboardApi.getSystemAlerts,
    refetchInterval: 60000, // Auto-refetch every 1 minute
    staleTime: 120000, // Trust data until next poll cycle
    gcTime: 300000,
  });
};

/**
 * Get collection health score.
 */
export const useCollectionHealth = () => {
  return useQuery({
    queryKey: ['dashboard', 'health', 'collection'],
    queryFn: dashboardApi.getCollectionHealth,
    refetchInterval: 600000, // Auto-refetch every 10 minutes
    staleTime: 1200000, // Trust data until next poll cycle
    gcTime: 1200000,
  });
};

/**
 * Mutation: Mark item as returned.
 */
export const useMarkItemReturned = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (checkoutId: number) => dashboardApi.markItemReturned(checkoutId),
    onSuccess: () => {
      // Invalidate related queries
      queryClient.invalidateQueries({ queryKey: ['dashboard', 'metrics'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard', 'circulation'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard', 'overdue'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard', 'health'] });
    },
  });
};

/**
 * Mutation: Send overdue notice.
 */
export const useSendOverdueNotice = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (checkoutId: number) => dashboardApi.sendOverdueNotice(checkoutId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dashboard', 'overdue'] });
    },
  });
};

/**
 * Mutation: Waive fine.
 */
export const useWaiveFine = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ fineId, reason }: { fineId: number; reason: string }) =>
      dashboardApi.waiveFine(fineId, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dashboard', 'overdue'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard', 'alerts'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard', 'metrics'] });
    },
  });
};
