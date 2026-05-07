/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider } from './contexts/AuthContext'
import { BrandingProvider } from './contexts/BrandingContext'
import { EssentialsModeProvider } from './contexts/EssentialsModeContext'
import { PreferencesProvider } from './contexts/PreferencesContext'
import { OrganizationFeaturesProvider } from './contexts/OrganizationFeaturesContext'
import { OnboardingProvider } from './contexts/OnboardingContext'
import { UnifiedAccessibilityProvider } from './features/accessibility'
import { I18nProvider } from './i18n/I18nContext'
import { PanicAlertProvider } from './contexts/PanicAlertContext'
import { ToastProvider } from './hooks/useToast'
import PanicAlertOverlay from "./components/PanicAlertOverlay"
import { AdvancedSearchProvider } from './contexts/AdvancedSearchContext'
import AppRoutes from './components/AppRoutes'
import DemoModeDetector from './components/setup/DemoModeDetector'
import { AccessibilityOverlay } from './features/accessibility/components/AccessibilityOverlay'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes default
      gcTime: 1000 * 60 * 30, // 30 minutes - extended cache for offline-first support
      retry: (failureCount: number, error: Error) => {
        // Don't retry auth errors or 404s
        if (error && typeof error === 'object' && 'status' in error) {
          const status = (error as { status: number }).status
          if (status === 401 || status === 403 || status === 404) return false
        }
        return failureCount < 2
      },
      refetchOnWindowFocus: false, // Polling handles freshness; tab-switch refetches waste bandwidth
      refetchOnReconnect: true, // Only refetch stale data on reconnect
      networkMode: 'offlineFirst', // Serve cached data immediately, revalidate in background
    },
    mutations: {
      retry: 1,
      networkMode: 'offlineFirst',
    },
  },
})

export default function App(): React.ReactElement {
  return (
    <QueryClientProvider client={queryClient}>
      <BrandingProvider>
      <I18nProvider>
        <AuthProvider>
          <EssentialsModeProvider>
            <PanicAlertProvider>
              <OnboardingProvider>
                <OrganizationFeaturesProvider>
                <UnifiedAccessibilityProvider enableLegacyMigration={true}>
                  <ToastProvider>
                  <PreferencesProvider>
                    <AdvancedSearchProvider>
                      <DemoModeDetector />
                      <PanicAlertOverlay />
                      <AppRoutes />
                      <AccessibilityOverlay />
                    </AdvancedSearchProvider>
                  </PreferencesProvider>
                  </ToastProvider>
                </UnifiedAccessibilityProvider>
              </OrganizationFeaturesProvider>
            </OnboardingProvider>
          </PanicAlertProvider>
          </EssentialsModeProvider>
        </AuthProvider>
      </I18nProvider>
      </BrandingProvider>
    </QueryClientProvider>
  )
}
