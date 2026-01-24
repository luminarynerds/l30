import { describe, it, expect, vi, beforeEach } from "vitest"
import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { MemoryRouter } from "react-router-dom"
import Layout from "../../components/Layout"
import { AuthProvider } from "../../contexts/AuthContext"
import { PreferencesProvider } from "../../contexts/PreferencesContext"

// Mock the API module to prevent real API calls
vi.mock("../../services/api", () => ({
  default: {
    get: vi.fn().mockResolvedValue({ data: null }),
    put: vi.fn().mockResolvedValue({ data: null }),
  },
  getMe: vi.fn().mockResolvedValue(null),
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
  updateMe: vi.fn(),
  refreshAccessToken: vi.fn(),
}))

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(window.localStorage.getItem).mockReturnValue(null)
})

// Helper to render Layout with router, auth, and preferences providers
const renderLayout = (initialRoute = "/") => {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <AuthProvider>
        <PreferencesProvider>
          <Layout />
        </PreferencesProvider>
      </AuthProvider>
    </MemoryRouter>
  )
}

describe("Layout Component", () => {
  describe("Navigation Links", () => {
    it("should render direct navigation links and dropdown buttons in desktop nav", () => {
      renderLayout()

      // Check desktop navigation has direct links and dropdown buttons
      const desktopNav = screen.getByRole("navigation", { name: /main navigation/i })

      // Direct links
      expect(within(desktopNav).getByRole("link", { name: /home/i })).toBeInTheDocument()
      expect(within(desktopNav).getByRole("link", { name: /my account/i })).toBeInTheDocument()

      // Dropdown buttons
      expect(within(desktopNav).getByRole("button", { name: /browse/i })).toBeInTheDocument()
      expect(within(desktopNav).getByRole("button", { name: /programs & events/i })).toBeInTheDocument()
    })

    it("should render Home link pointing to root path", () => {
      renderLayout()

      const desktopNav = screen.getByRole("navigation", { name: /main navigation/i })
      const homeLink = within(desktopNav).getByRole("link", { name: /home/i })
      expect(homeLink).toHaveAttribute("href", "/")
    })

    it("should render Catalog link in Browse dropdown", async () => {
      const user = userEvent.setup()
      renderLayout()

      const desktopNav = screen.getByRole("navigation", { name: /main navigation/i })
      const browseButton = within(desktopNav).getByRole("button", { name: /browse/i })

      await user.click(browseButton)

      const catalogLink = screen.getByRole("menuitem", { name: /catalog/i })
      expect(catalogLink).toHaveAttribute("href", "/catalog")
    })

    it("should render Events link in Programs & Events dropdown", async () => {
      const user = userEvent.setup()
      renderLayout()

      const desktopNav = screen.getByRole("navigation", { name: /main navigation/i })
      const programsButton = within(desktopNav).getByRole("button", { name: /programs & events/i })

      await user.click(programsButton)

      const eventLink = screen.getByRole("menuitem", { name: /events/i })
      expect(eventLink).toHaveAttribute("href", "/events")
    })

    it("should render My Account link pointing to /account", () => {
      renderLayout()

      const desktopNav = screen.getByRole("navigation", { name: /main navigation/i })
      const accountLink = within(desktopNav).getByRole("link", { name: /my account/i })
      expect(accountLink).toHaveAttribute("href", "/account")
    })
  })

  describe("Header", () => {
    it("should render library name in header", () => {
      renderLayout()

      const header = screen.getByRole("banner")
      expect(within(header).getByText(/little schitt creek/i)).toBeInTheDocument()
    })

    it("should render library logo link to home", () => {
      renderLayout()

      const header = screen.getByRole("banner")
      const logoLink = within(header).getByRole("link", { name: /little schitt creek regional library.*home/i })
      expect(logoLink).toBeInTheDocument()
      expect(logoLink).toHaveAttribute("href", "/")
    })
  })

  describe("Footer", () => {
    it("should render footer with contact information", () => {
      renderLayout()

      const footer = screen.getByRole("contentinfo")

      // Check for phone number (actual: (613) 555-1234)
      expect(within(footer).getByText(/555-1234/i)).toBeInTheDocument()

      // Check for email (actual: howdy@littleschitt.com)
      expect(within(footer).getByText(/howdy@littleschitt.com/i)).toBeInTheDocument()
    })

    it("should render footer quick links section", () => {
      renderLayout()

      const footer = screen.getByRole("contentinfo")
      // Footer has its own catalog link (Browse Catalog)
      expect(within(footer).getByRole("link", { name: /browse catalog/i })).toBeInTheDocument()
    })

    it("should render copyright notice", () => {
      renderLayout()

      const footer = screen.getByRole("contentinfo")
      expect(within(footer).getByText(/2026 little schitt creek regional library/i)).toBeInTheDocument()
    })
  })

  describe("Accessibility", () => {
    it("should have skip to main content link", () => {
      renderLayout()

      const skipLink = screen.getByRole("link", { name: /skip to main content/i })
      expect(skipLink).toBeInTheDocument()
      expect(skipLink).toHaveAttribute("href", "#main-content")
    })

    it("should have main navigation with aria-label", () => {
      renderLayout()

      const mainNav = screen.getByRole("navigation", { name: /main navigation/i })
      expect(mainNav).toBeInTheDocument()
    })

    it("should have mobile navigation with aria-label", () => {
      renderLayout()

      const mobileNav = screen.getByRole("navigation", { name: /mobile navigation/i })
      expect(mobileNav).toBeInTheDocument()
    })

    it("should have main content area with id for skip link target", () => {
      renderLayout()

      const main = screen.getByRole("main")
      expect(main).toHaveAttribute("id", "main-content")
    })
  })

  describe("Active Link State", () => {
    it("should mark Home link as current when on home page", () => {
      renderLayout("/")

      const desktopNav = screen.getByRole("navigation", { name: /main navigation/i })
      const homeLink = within(desktopNav).getByRole("link", { name: /home/i })
      expect(homeLink).toHaveAttribute("aria-current", "page")
    })

    it("should highlight Browse dropdown when on catalog page", async () => {
      const user = userEvent.setup()
      renderLayout("/catalog")

      const desktopNav = screen.getByRole("navigation", { name: /main navigation/i })
      const browseButton = within(desktopNav).getByRole("button", { name: /browse/i })

      // Browse button should have active styling (contains bg-lsc-orange)
      expect(browseButton).toHaveClass("bg-lsc-orange")

      // Open dropdown and check catalog link is marked as current
      await user.click(browseButton)
      const catalogLink = screen.getByRole("menuitem", { name: /catalog/i })
      expect(catalogLink).toHaveAttribute("aria-current", "page")
    })

    it("should mark Account link as current when on account page", () => {
      renderLayout("/account")

      const desktopNav = screen.getByRole("navigation", { name: /main navigation/i })
      const accountLink = within(desktopNav).getByRole("link", { name: /my account/i })
      expect(accountLink).toHaveAttribute("aria-current", "page")
    })
  })

  describe("Responsive Design", () => {
    it("should render both desktop and mobile navigation", () => {
      renderLayout()

      // Both navigations should exist
      const desktopNav = screen.getByRole("navigation", { name: /main navigation/i })
      expect(desktopNav).toBeInTheDocument()

      const mobileNav = screen.getByRole("navigation", { name: /mobile navigation/i })
      expect(mobileNav).toBeInTheDocument()
    })

    it("should render core links in mobile bottom navigation", () => {
      renderLayout()

      const mobileNav = screen.getByRole("navigation", { name: /mobile navigation/i })

      // Check for core bottom nav links
      expect(within(mobileNav).getByRole("link", { name: /home/i })).toBeInTheDocument()
      expect(within(mobileNav).getByRole("link", { name: /catalog/i })).toBeInTheDocument()
      expect(within(mobileNav).getByRole("link", { name: /events/i })).toBeInTheDocument()
      expect(within(mobileNav).getByRole("link", { name: /programs/i })).toBeInTheDocument()

      // Check for More button
      expect(within(mobileNav).getByRole("button", { name: /more options/i })).toBeInTheDocument()
    })
  })
})
