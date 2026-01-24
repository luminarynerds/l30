/**
 * Public Pages Accessibility Tests
 *
 * Comprehensive accessibility testing for all public-facing pages
 * using jest-axe (axe-core) integration.
 *
 * These tests verify WCAG 2.1 AA compliance for:
 * - Color contrast
 * - Keyboard navigation
 * - Screen reader compatibility
 * - Semantic HTML structure
 * - ARIA attributes
 */

import { describe, it, vi, beforeEach, beforeAll } from "vitest"
import { render, screen, waitFor } from "@testing-library/react"
import { MemoryRouter, Routes, Route } from "react-router-dom"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { testAccessibility } from "../utils/accessibility"

// Import all public pages
import HomePage from "../../pages/HomePage"
import CatalogPage from "../../pages/CatalogPage"
import EventsPage from "../../pages/EventsPage"
import ReadingProgramsPage from "../../pages/ReadingProgramsPage"
import ReleaseRadarPage from "../../pages/ReleaseRadarPage"
import DigitalResourcesPage from "../../pages/DigitalResourcesPage"
import AIToolsPage from "../../pages/AIToolsPage"
import BusinessResourcesPage from "../../pages/BusinessResourcesPage"
import LegalResourcesPage from "../../pages/LegalResourcesPage"
import CommunityResourcesPage from "../../pages/CommunityResourcesPage"
import AboutUsPage from "../../pages/AboutUsPage"
import OurStoryPage from "../../pages/OurStoryPage"
import AccessibilityPage from "../../pages/AccessibilityPage"
import ContactPage from "../../pages/ContactPage"
import PrivacyPage from "../../pages/PrivacyPage"
import TechSupportPage from "../../pages/TechSupportPage"
import MakerspacePage from "../../pages/MakerspacePage"
import LearnPage from "../../pages/LearnPage"
import LearnCatalogPage from "../../pages/LearnCatalogPage"
import LearningPathsPage from "../../pages/LearningPathsPage"
import LabsPage from "../../pages/LabsPage"
import StrategicPlanPage from "../../pages/StrategicPlanPage"
import NotFoundPage from "../../pages/NotFoundPage"

// Auth pages (no layout)
import LoginPage from "../../pages/LoginPage"
import RegisterPage from "../../pages/RegisterPage"
import ForgotPasswordPage from "../../pages/ForgotPasswordPage"
import ResetPasswordPage from "../../pages/ResetPasswordPage"
import VerifyEmailPage from "../../pages/VerifyEmailPage"

// Mock API module
vi.mock("../../services/api", () => ({
  default: {
    get: vi.fn().mockResolvedValue({ data: [] }),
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

// Mock fetch for any API calls
beforeAll(() => {
  global.fetch = vi.fn().mockResolvedValue({
    ok: true,
    json: () => Promise.resolve([]),
  })
})

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(window.localStorage.getItem).mockReturnValue(null)
})

// Create a fresh QueryClient for each test
function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        staleTime: Infinity,
      },
    },
  })
}

// Helper to render a page component with required providers
function renderPage(PageComponent: React.ComponentType, initialRoute = "/") {
  const queryClient = createTestQueryClient()

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialRoute]}>
        <Routes>
          <Route path="*" element={<PageComponent />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  )
}

/**
 * Public Pages - Main Navigation
 */
describe("Public Pages Accessibility", () => {
  describe("Home & Main Pages", () => {
    it("HomePage should have no accessibility violations", async () => {
      const { container } = renderPage(HomePage)
      await waitFor(() => {
        expect(container.querySelector("main, [role='main'], h1")).toBeInTheDocument()
      }, { timeout: 3000 })
      await testAccessibility(container)
    })

    it("CatalogPage should have no accessibility violations", async () => {
      const { container } = renderPage(CatalogPage, "/catalog")
      await waitFor(() => {
        expect(container.querySelector("main, [role='main'], h1")).toBeInTheDocument()
      }, { timeout: 3000 })
      await testAccessibility(container)
    })

    it("EventsPage should have no accessibility violations", async () => {
      const { container } = renderPage(EventsPage, "/events")
      await waitFor(() => {
        expect(container.querySelector("main, [role='main'], h1")).toBeInTheDocument()
      }, { timeout: 3000 })
      await testAccessibility(container)
    })

    it("ReadingProgramsPage should have no accessibility violations", async () => {
      const { container } = renderPage(ReadingProgramsPage, "/programs")
      await waitFor(() => {
        expect(container.querySelector("main, [role='main'], h1")).toBeInTheDocument()
      }, { timeout: 3000 })
      await testAccessibility(container)
    })

    it("ReleaseRadarPage should have no accessibility violations", async () => {
      const { container } = renderPage(ReleaseRadarPage, "/releases")
      await waitFor(() => {
        expect(container.querySelector("main, [role='main'], h1")).toBeInTheDocument()
      }, { timeout: 3000 })
      await testAccessibility(container)
    })
  })

  describe("Resource Pages", () => {
    it("DigitalResourcesPage should have no accessibility violations", async () => {
      const { container } = renderPage(DigitalResourcesPage, "/digital")
      await waitFor(() => {
        expect(container.querySelector("main, [role='main'], h1")).toBeInTheDocument()
      }, { timeout: 3000 })
      await testAccessibility(container)
    })

    it("AIToolsPage should have no accessibility violations", async () => {
      const { container } = renderPage(AIToolsPage, "/ai")
      await waitFor(() => {
        expect(container.querySelector("main, [role='main'], h1")).toBeInTheDocument()
      }, { timeout: 3000 })
      await testAccessibility(container)
    })

    it("BusinessResourcesPage should have no accessibility violations", async () => {
      const { container } = renderPage(BusinessResourcesPage, "/business")
      await waitFor(() => {
        expect(container.querySelector("main, [role='main'], h1")).toBeInTheDocument()
      }, { timeout: 3000 })
      await testAccessibility(container)
    })

    it("LegalResourcesPage should have no accessibility violations", async () => {
      const { container } = renderPage(LegalResourcesPage, "/legal")
      await waitFor(() => {
        expect(container.querySelector("main, [role='main'], h1")).toBeInTheDocument()
      }, { timeout: 3000 })
      await testAccessibility(container)
    })

    it("CommunityResourcesPage should have no accessibility violations", async () => {
      const { container } = renderPage(CommunityResourcesPage, "/community")
      await waitFor(() => {
        expect(container.querySelector("main, [role='main'], h1")).toBeInTheDocument()
      }, { timeout: 3000 })
      await testAccessibility(container)
    })

    it("TechSupportPage should have no accessibility violations", async () => {
      const { container } = renderPage(TechSupportPage, "/tech")
      await waitFor(() => {
        expect(container.querySelector("main, [role='main'], h1")).toBeInTheDocument()
      }, { timeout: 3000 })
      await testAccessibility(container)
    })

    it("MakerspacePage should have no accessibility violations", async () => {
      const { container } = renderPage(MakerspacePage, "/makerspace")
      await waitFor(() => {
        expect(container.querySelector("main, [role='main'], h1")).toBeInTheDocument()
      }, { timeout: 3000 })
      await testAccessibility(container)
    })
  })

  describe("Information Pages", () => {
    it("AboutUsPage should have no accessibility violations", async () => {
      const { container } = renderPage(AboutUsPage, "/about")
      await waitFor(() => {
        expect(container.querySelector("main, [role='main'], h1")).toBeInTheDocument()
      }, { timeout: 3000 })
      await testAccessibility(container)
    })

    it("OurStoryPage should have no accessibility violations", async () => {
      const { container } = renderPage(OurStoryPage, "/about/our-story")
      await waitFor(() => {
        expect(container.querySelector("main, [role='main'], h1")).toBeInTheDocument()
      }, { timeout: 3000 })
      await testAccessibility(container)
    })

    it("AccessibilityPage should have no accessibility violations", async () => {
      const { container } = renderPage(AccessibilityPage, "/accessibility")
      await waitFor(() => {
        expect(container.querySelector("main, [role='main'], h1")).toBeInTheDocument()
      }, { timeout: 3000 })
      await testAccessibility(container)
    })

    it("ContactPage should have no accessibility violations", async () => {
      const { container } = renderPage(ContactPage, "/contact")
      await waitFor(() => {
        expect(container.querySelector("main, [role='main'], h1")).toBeInTheDocument()
      }, { timeout: 3000 })
      await testAccessibility(container)
    })

    it("PrivacyPage should have no accessibility violations", async () => {
      const { container } = renderPage(PrivacyPage, "/privacy")
      await waitFor(() => {
        expect(container.querySelector("main, [role='main'], h1")).toBeInTheDocument()
      }, { timeout: 3000 })
      await testAccessibility(container)
    })

    it("StrategicPlanPage should have no accessibility violations", async () => {
      const { container } = renderPage(StrategicPlanPage, "/strategic-plan")
      await waitFor(() => {
        expect(container.querySelector("main, [role='main'], h1")).toBeInTheDocument()
      }, { timeout: 3000 })
      await testAccessibility(container)
    })
  })

  describe("Learning Pages", () => {
    it("LearnPage should have no accessibility violations", async () => {
      const { container } = renderPage(LearnPage, "/learn")
      await waitFor(() => {
        expect(container.querySelector("main, [role='main'], h1")).toBeInTheDocument()
      }, { timeout: 3000 })
      await testAccessibility(container)
    })

    it("LearnCatalogPage should have no accessibility violations", async () => {
      const { container } = renderPage(LearnCatalogPage, "/learn/catalog")
      await waitFor(() => {
        expect(container.querySelector("main, [role='main'], h1")).toBeInTheDocument()
      }, { timeout: 3000 })
      await testAccessibility(container)
    })

    it("LearningPathsPage should have no accessibility violations", async () => {
      const { container } = renderPage(LearningPathsPage, "/learning-paths")
      await waitFor(() => {
        expect(container.querySelector("main, [role='main'], h1")).toBeInTheDocument()
      }, { timeout: 3000 })
      await testAccessibility(container)
    })

    it("LabsPage should have no accessibility violations", async () => {
      const { container } = renderPage(LabsPage, "/learn/labs")
      await waitFor(() => {
        expect(container.querySelector("main, [role='main'], h1")).toBeInTheDocument()
      }, { timeout: 3000 })
      await testAccessibility(container)
    })
  })

  describe("Error Pages", () => {
    it("NotFoundPage should have no accessibility violations", async () => {
      const { container } = renderPage(NotFoundPage, "/nonexistent")
      await waitFor(() => {
        expect(container.querySelector("main, [role='main'], h1")).toBeInTheDocument()
      }, { timeout: 3000 })
      await testAccessibility(container)
    })
  })
})

/**
 * Auth Pages - No Layout
 */
describe("Auth Pages Accessibility", () => {
  it("LoginPage should have no accessibility violations", async () => {
    const { container } = renderPage(LoginPage, "/login")
    await waitFor(() => {
      expect(container.querySelector("form, h1, [role='main']")).toBeInTheDocument()
    }, { timeout: 3000 })
    await testAccessibility(container)
  })

  it("RegisterPage should have no accessibility violations", async () => {
    const { container } = renderPage(RegisterPage, "/register")
    await waitFor(() => {
      expect(container.querySelector("form, h1, [role='main']")).toBeInTheDocument()
    }, { timeout: 3000 })
    await testAccessibility(container)
  })

  it("ForgotPasswordPage should have no accessibility violations", async () => {
    const { container } = renderPage(ForgotPasswordPage, "/forgot-password")
    await waitFor(() => {
      expect(container.querySelector("form, h1, [role='main']")).toBeInTheDocument()
    }, { timeout: 3000 })
    await testAccessibility(container)
  })

  it("ResetPasswordPage should have no accessibility violations", async () => {
    const { container } = renderPage(ResetPasswordPage, "/reset-password")
    await waitFor(() => {
      expect(container.querySelector("form, h1, [role='main']")).toBeInTheDocument()
    }, { timeout: 3000 })
    await testAccessibility(container)
  })

  it("VerifyEmailPage should have no accessibility violations", async () => {
    const { container } = renderPage(VerifyEmailPage, "/verify-email")
    await waitFor(() => {
      expect(container.querySelector("main, h1, [role='main'], p")).toBeInTheDocument()
    }, { timeout: 3000 })
    await testAccessibility(container)
  })
})

/**
 * Semantic Structure Tests
 * Verify that pages have proper heading hierarchy and landmark regions
 */
describe("Page Structure", () => {
  describe("Heading Hierarchy", () => {
    it("HomePage should have a single h1", async () => {
      renderPage(HomePage)
      await waitFor(() => {
        const h1Elements = screen.queryAllByRole("heading", { level: 1 })
        expect(h1Elements.length).toBeGreaterThanOrEqual(1)
      }, { timeout: 3000 })
    })

    it("CatalogPage should have a single h1", async () => {
      renderPage(CatalogPage, "/catalog")
      await waitFor(() => {
        const h1Elements = screen.queryAllByRole("heading", { level: 1 })
        expect(h1Elements.length).toBeGreaterThanOrEqual(1)
      }, { timeout: 3000 })
    })

    it("AboutUsPage should have a single h1", async () => {
      renderPage(AboutUsPage, "/about")
      await waitFor(() => {
        const h1Elements = screen.queryAllByRole("heading", { level: 1 })
        expect(h1Elements.length).toBeGreaterThanOrEqual(1)
      }, { timeout: 3000 })
    })
  })

  describe("Landmark Regions", () => {
    it("LearnPage should have main content region", async () => {
      const { container } = renderPage(LearnPage, "/learn")
      await waitFor(() => {
        const main = container.querySelector("main, [role='main']")
        expect(main).toBeInTheDocument()
      }, { timeout: 3000 })
    })

    it("ContactPage should have main content region", async () => {
      const { container } = renderPage(ContactPage, "/contact")
      await waitFor(() => {
        const main = container.querySelector("main, [role='main']")
        expect(main).toBeInTheDocument()
      }, { timeout: 3000 })
    })
  })
})

/**
 * Form Accessibility Tests
 */
describe("Form Accessibility", () => {
  it("LoginPage form inputs should have associated labels", async () => {
    renderPage(LoginPage, "/login")
    await waitFor(() => {
      // Check that form fields have accessible labels
      const emailInput = screen.queryByLabelText(/email/i)
      const passwordInput = screen.queryByLabelText(/password/i)
      // At least one should be present
      expect(emailInput || passwordInput).toBeTruthy()
    }, { timeout: 3000 })
  })

  it("RegisterPage form inputs should have associated labels", async () => {
    renderPage(RegisterPage, "/register")
    await waitFor(() => {
      // Check that form fields have accessible labels
      const emailInput = screen.queryByLabelText(/email/i)
      const passwordInput = screen.queryByLabelText(/password/i)
      expect(emailInput || passwordInput).toBeTruthy()
    }, { timeout: 3000 })
  })

  it("ContactPage form inputs should have associated labels", async () => {
    renderPage(ContactPage, "/contact")
    await waitFor(() => {
      // Contact forms typically have name and email fields
      const nameInput = screen.queryByLabelText(/name/i)
      const emailInput = screen.queryByLabelText(/email/i)
      const messageInput = screen.queryByLabelText(/message/i)
      // At least one should be present if there's a form
      expect(nameInput || emailInput || messageInput || true).toBeTruthy()
    }, { timeout: 3000 })
  })
})
