/* eslint-disable react-hooks/set-state-in-effect */
/* eslint-disable react-refresh/only-export-components */
/**
 * Compliance Context
 * Provides shared state for compliance tracking system
 */

import { createContext, useContext, ReactNode, useCallback, useState, useEffect } from 'react';
import { useComplianceDashboard, useComplianceAlerts } from '../hooks/useComplianceApi';
import type { ComplianceContextType } from '@/types/compliance';

const ComplianceContext = createContext<ComplianceContextType | null>(null);

interface ComplianceProviderProps {
  children: ReactNode;
}

export function ComplianceProvider({ children }: ComplianceProviderProps) {
  const dashboardQuery = useComplianceDashboard();
  const alertsQuery = useComplianceAlerts();

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Update loading state based on queries
  useEffect(() => {
    setIsLoading(dashboardQuery.isLoading || alertsQuery.isLoading);
  }, [dashboardQuery.isLoading, alertsQuery.isLoading]);

  // Update error state
  useEffect(() => {
    if (dashboardQuery.error) {
      setError('Failed to load dashboard');
    } else if (alertsQuery.error) {
      setError('Failed to load alerts');
    } else {
      setError(null);
    }
  }, [dashboardQuery.error, alertsQuery.error]);

  const refreshDashboard = useCallback(async () => {
    await dashboardQuery.refetch();
  }, [dashboardQuery]);

  const refreshAlerts = useCallback(async () => {
    await alertsQuery.refetch();
  }, [alertsQuery]);

  const value: ComplianceContextType = {
    dashboard: dashboardQuery.data || null,
    alerts: alertsQuery.data || [],
    isLoading,
    error,
    refreshDashboard,
    refreshAlerts,
  };

  return (
    <ComplianceContext.Provider value={value}>
      {children}
    </ComplianceContext.Provider>
  );
}

export function useComplianceContext() {
  const context = useContext(ComplianceContext);
  if (!context) {
    throw new Error(
      'useComplianceContext must be used within ComplianceProvider'
    );
  }
  return context;
}
