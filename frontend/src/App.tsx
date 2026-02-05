import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider } from './contexts/AuthContext'
import { PreferencesProvider } from './contexts/PreferencesContext'
import { OrganizationFeaturesProvider } from './contexts/OrganizationFeaturesContext'
import { OnboardingProvider } from './contexts/OnboardingContext'
import { UnifiedAccessibilityProvider } from './features/accessibility'
import { I18nProvider } from './i18n/I18nContext'
import { PanicAlertProvider } from './contexts/PanicAlertContext'
import AppRoutes from './components/AppRoutes'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes - data considered fresh
      gcTime: 1000 * 60 * 15, // 15 minutes - keep in cache for stale-while-revalidate
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

export default function App(): React.ReactElement {
  return (
    <QueryClientProvider client={queryClient}>
      <I18nProvider>
        <AuthProvider>
          <PanicAlertProvider>
            <OnboardingProvider>
              <OrganizationFeaturesProvider>
                <UnifiedAccessibilityProvider enableLegacyMigration={true}>
                  <PreferencesProvider>
                    <AppRoutes />
                  </PreferencesProvider>
                </UnifiedAccessibilityProvider>
              </OrganizationFeaturesProvider>
            </OnboardingProvider>
          </PanicAlertProvider>
        </AuthProvider>
      </I18nProvider>
    </QueryClientProvider>
  )
}
