import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider } from './contexts/AuthContext'
import { PreferencesProvider } from './contexts/PreferencesContext'
import { OrganizationFeaturesProvider } from './contexts/OrganizationFeaturesContext'
import { AccessibilityProvider } from './features/accessibility'
import { I18nProvider } from './i18n/I18nContext'
import AppRoutes from './components/AppRoutes'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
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
          <OrganizationFeaturesProvider>
            <AccessibilityProvider>
              <PreferencesProvider>
                <AppRoutes />
              </PreferencesProvider>
            </AccessibilityProvider>
          </OrganizationFeaturesProvider>
        </AuthProvider>
      </I18nProvider>
    </QueryClientProvider>
  )
}
