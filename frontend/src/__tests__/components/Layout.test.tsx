import { describe, it, expect } from "vitest"
import { render, screen, within } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"
import Layout from "../../components/Layout"

// Helper to render Layout with router
const renderLayout = (initialRoute = "/") => {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <Layout />
    </MemoryRouter>
  )
}

describe("Layout Component", () => {
  describe("Navigation Links", () => {
    it("should render all main navigation links in desktop nav", () => {
      renderLayout()

      // Check desktop navigation has all required links
      const desktopNav = screen.getByRole("navigation", { name: /main navigation/i })
      
      expect(within(desktopNav).getByRole("link", { name: /home/i })).toBeInTheDocument()
      expect(within(desktopNav).getByRole("link", { name: /catalog/i })).toBeInTheDocument()
      expect(within(desktopNav).getByRole("link", { name: /events/i })).toBeInTheDocument()
      expect(within(desktopNav).getByRole("link", { name: /digital resources/i })).toBeInTheDocument()
      expect(within(desktopNav).getByRole("link", { name: /ai tools/i })).toBeInTheDocument()
      expect(within(desktopNav).getByRole("link", { name: /learn/i })).toBeInTheDocument()
      expect(within(desktopNav).getByRole("link", { name: /my account/i })).toBeInTheDocument()
    })

    it("should render Home link pointing to root path", () => {
      renderLayout()

      const desktopNav = screen.getByRole("navigation", { name: /main navigation/i })
      const homeLink = within(desktopNav).getByRole("link", { name: /home/i })
      expect(homeLink).toHaveAttribute("href", "/")
    })

    it("should render Catalog link pointing to /catalog", () => {
      renderLayout()

      const desktopNav = screen.getByRole("navigation", { name: /main navigation/i })
      const catalogLink = within(desktopNav).getByRole("link", { name: /catalog/i })
      expect(catalogLink).toHaveAttribute("href", "/catalog")
    })

    it("should render Events link pointing to /events", () => {
      renderLayout()

      const desktopNav = screen.getByRole("navigation", { name: /main navigation/i })
      const eventLink = within(desktopNav).getByRole("link", { name: /events/i })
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
      
      // Check for phone number
      expect(within(footer).getByText(/555-1234/i)).toBeInTheDocument()
      
      // Check for email
      expect(within(footer).getByText(/info@littleschitt.com/i)).toBeInTheDocument()
    })

    it("should render social media links", () => {
      renderLayout()

      const footer = screen.getByRole("contentinfo")
      
      expect(within(footer).getByRole("link", { name: /facebook/i })).toBeInTheDocument()
      expect(within(footer).getByRole("link", { name: /twitter/i })).toBeInTheDocument()
      expect(within(footer).getByRole("link", { name: /instagram/i })).toBeInTheDocument()
    })

    it("should render footer quick links section", () => {
      renderLayout()

      const footer = screen.getByRole("contentinfo")
      // Footer has its own catalog link
      expect(within(footer).getByRole("link", { name: /catalog/i })).toBeInTheDocument()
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

    it("should mark Catalog link as current when on catalog page", () => {
      renderLayout("/catalog")

      const desktopNav = screen.getByRole("navigation", { name: /main navigation/i })
      const catalogLink = within(desktopNav).getByRole("link", { name: /catalog/i })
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

      // Desktop nav has class hidden lg:flex
      const desktopNav = screen.getByRole("navigation", { name: /main navigation/i })
      expect(desktopNav).toHaveClass("hidden", "lg:flex")

      // Mobile nav has class lg:hidden
      const mobileNav = screen.getByRole("navigation", { name: /mobile navigation/i })
      expect(mobileNav).toHaveClass("lg:hidden")
    })

    it("should render limited links in mobile navigation", () => {
      renderLayout()

      const mobileNav = screen.getByRole("navigation", { name: /mobile navigation/i })
      const mobileLinks = within(mobileNav).getAllByRole("link")
      
      // Mobile nav shows first 5 links
      expect(mobileLinks.length).toBe(5)
    })
  })
})
