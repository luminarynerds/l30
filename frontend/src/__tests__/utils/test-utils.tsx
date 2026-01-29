/**
 * Test Utilities
 *
 * Provides common test wrappers and utilities for rendering components
 * with all required providers (Router, Auth, Preferences, etc.)
 */

import { ReactElement, ReactNode } from "react"
import { render, RenderOptions } from "@testing-library/react"
import { MemoryRouter, MemoryRouterProps } from "react-router-dom"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { vi } from "vitest"
import { I18nProvider } from "../../i18n/I18nContext"
import { AuthProvider } from "../../contexts/AuthContext"
import { PreferencesProvider } from "../../contexts/PreferencesContext"
import { OrganizationFeaturesProvider } from "../../contexts/OrganizationFeaturesContext"

// Create a fresh QueryClient for each test
function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        staleTime: 0,
      },
    },
  })
}

// Mock providers to avoid complex context setup
const _MockAuthProvider = ({ children }: { children: ReactNode }) => <>{children}</>

const MockAccessibilityProvider = ({ children }: { children: ReactNode }) => <>{children}</>


interface AllProvidersProps {
  children: ReactNode
  routerProps?: MemoryRouterProps
}

/**
 * Wrapper component that provides all necessary providers for testing
 */
function AllProviders({ children, routerProps }: AllProvidersProps) {
  const queryClient = createTestQueryClient()

  return (
    <I18nProvider>
      <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <OrganizationFeaturesProvider>
          <MockAccessibilityProvider>
            <PreferencesProvider>
              <MemoryRouter {...routerProps}>
                {children}
              </MemoryRouter>
            </PreferencesProvider>
          </MockAccessibilityProvider>
        </OrganizationFeaturesProvider>
      </AuthProvider>
    </QueryClientProvider>
    </I18nProvider>
  )
}

interface CustomRenderOptions extends Omit<RenderOptions, "wrapper"> {
  routerProps?: MemoryRouterProps
}

/**
 * Custom render function that wraps components with all providers
 */
function customRender(
  ui: ReactElement,
  options?: CustomRenderOptions
) {
  const { routerProps, ...renderOptions } = options || {}

  return render(ui, {
    wrapper: ({ children }) => (
      <AllProviders {...(routerProps ? { routerProps } : {})}>{children}</AllProviders>
    ),
    ...renderOptions,
  })
}

// Re-export everything from testing-library
export * from "@testing-library/react"
export { customRender as render }

/**
 * Setup common mocks for page testing
 */
export function setupPageMocks() {
  // Mock API module
  vi.mock("../../services/api", () => ({
    default: {
      get: vi.fn().mockResolvedValue({ data: null }),
      post: vi.fn().mockResolvedValue({ data: null }),
      put: vi.fn().mockResolvedValue({ data: null }),
      delete: vi.fn().mockResolvedValue({ data: null }),
    },
    getMe: vi.fn().mockResolvedValue(null),
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    updateMe: vi.fn(),
    refreshAccessToken: vi.fn(),
  }))

  // Mock localStorage
  vi.mocked(window.localStorage.getItem).mockReturnValue(null)
}

/**
 * List of public page routes for testing
 */
export const PUBLIC_PAGE_ROUTES = [
  { path: "/", name: "HomePage" },
  { path: "/catalog", name: "CatalogPage" },
  { path: "/events", name: "EventsPage" },
  { path: "/programs", name: "ReadingProgramsPage" },
  { path: "/releases", name: "ReleaseRadarPage" },
  { path: "/digital", name: "DigitalResourcesPage" },
  { path: "/ai", name: "AIToolsPage" },
  { path: "/business", name: "BusinessResourcesPage" },
  { path: "/legal", name: "LegalResourcesPage" },
  { path: "/community", name: "CommunityResourcesPage" },
  { path: "/about", name: "AboutUsPage" },
  { path: "/about/our-story", name: "OurStoryPage" },
  { path: "/accessibility", name: "AccessibilityPage" },
  { path: "/contact", name: "ContactPage" },
  { path: "/privacy", name: "PrivacyPage" },
  { path: "/tech", name: "TechSupportPage" },
  { path: "/makerspace", name: "MakerspacePage" },
  { path: "/learn", name: "LearnPage" },
  { path: "/learn/catalog", name: "LearnCatalogPage" },
  { path: "/learning-paths", name: "LearningPathsPage" },
  { path: "/learn/labs", name: "LabsPage" },
  { path: "/strategic-plan", name: "StrategicPlanPage" },
] as const

/**
 * Auth page routes (no layout)
 */
export const AUTH_PAGE_ROUTES = [
  { path: "/login", name: "LoginPage" },
  { path: "/register", name: "RegisterPage" },
  { path: "/forgot-password", name: "ForgotPasswordPage" },
  { path: "/reset-password", name: "ResetPasswordPage" },
  { path: "/verify-email", name: "VerifyEmailPage" },
] as const
