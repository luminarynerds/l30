import { describe, it, expect, vi, beforeEach } from "vitest"
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { BrowserRouter } from "react-router-dom"
import { ReactNode } from "react"
import AccountPage from "../pages/AccountPage"
import { AuthProvider } from "../contexts/AuthContext"

// Mock the API module
vi.mock("../services/api", () => ({
  getMyCheckouts: vi.fn().mockResolvedValue([]),
  getMyHolds: vi.fn().mockResolvedValue([]),
  renewCheckout: vi.fn(),
  cancelHold: vi.fn(),
  login: vi.fn(),
  register: vi.fn(),
  getMe: vi.fn(),
  updateMe: vi.fn(),
}))

// Mock react-hot-toast
vi.mock("react-hot-toast", () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

// Create a wrapper with all providers
const AllProviders = ({ children }: { children: ReactNode }) => (
  <BrowserRouter>
    <AuthProvider>{children}</AuthProvider>
  </BrowserRouter>
)

const renderWithProviders = (ui: React.ReactElement) => {
  return render(ui, { wrapper: AllProviders })
}

describe("AccountPage", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // Clear localStorage mock
    vi.mocked(window.localStorage.getItem).mockReturnValue(null)
    vi.mocked(window.localStorage.setItem).mockClear()
    vi.mocked(window.localStorage.removeItem).mockClear()
  })

  describe("When not authenticated", () => {
    it("should render page title", async () => {
      renderWithProviders(<AccountPage />)

      await waitFor(() => {
        expect(screen.getByRole("heading", { name: /my account/i })).toBeInTheDocument()
      })
    })

    it("should render sign in buttons", async () => {
      renderWithProviders(<AccountPage />)

      await waitFor(() => {
        // There are two Sign In buttons - one tab toggle and one submit
        const signInButtons = screen.getAllByRole("button", { name: /sign in/i })
        expect(signInButtons.length).toBe(2)
      })
    })

    it("should render register tab button", async () => {
      renderWithProviders(<AccountPage />)

      await waitFor(() => {
        // Register button is the tab toggle
        const registerButtons = screen.getAllByRole("button", { name: /register/i })
        expect(registerButtons.length).toBeGreaterThanOrEqual(1)
      })
    })

    it("should show email input in login form", async () => {
      renderWithProviders(<AccountPage />)

      await waitFor(() => {
        const emailInput = screen.getByPlaceholderText(/your@email.com/i)
        expect(emailInput).toBeInTheDocument()
        expect(emailInput).toHaveAttribute("type", "email")
      })
    })

    it("should show password input in login form", async () => {
      renderWithProviders(<AccountPage />)

      await waitFor(() => {
        // Get password input by type since label is not properly associated
        const passwordInputs = document.querySelectorAll("input[type=password]")
        expect(passwordInputs.length).toBeGreaterThan(0)
      })
    })

    it("should switch to register form when clicking register button", async () => {
      const user = userEvent.setup()
      renderWithProviders(<AccountPage />)

      await waitFor(() => {
        const registerButtons = screen.getAllByRole("button", { name: /register/i })
        expect(registerButtons.length).toBeGreaterThanOrEqual(1)
      })

      // Click the first register button (tab toggle)
      const registerButtons = screen.getAllByRole("button", { name: /register/i })
      await user.click(registerButtons[0]!)

      await waitFor(() => {
        // Register form should have First Name label
        expect(screen.getByText(/first name/i)).toBeInTheDocument()
      })
    })

    it("should show additional fields in register form", async () => {
      const user = userEvent.setup()
      renderWithProviders(<AccountPage />)

      await waitFor(() => {
        const registerButtons = screen.getAllByRole("button", { name: /register/i })
        expect(registerButtons.length).toBeGreaterThanOrEqual(1)
      })

      const registerButtons = screen.getAllByRole("button", { name: /register/i })
      await user.click(registerButtons[0]!)

      await waitFor(() => {
        expect(screen.getByText(/first name/i)).toBeInTheDocument()
        expect(screen.getByText(/last name/i)).toBeInTheDocument()
        expect(screen.getByText(/confirm password/i)).toBeInTheDocument()
      })
    })

    it("should require email field", async () => {
      renderWithProviders(<AccountPage />)

      await waitFor(() => {
        const emailInput = screen.getByPlaceholderText(/your@email.com/i)
        expect(emailInput).toHaveAttribute("required")
      })
    })
  })

  describe("Form validation", () => {
    it("should have email input with correct type", async () => {
      renderWithProviders(<AccountPage />)

      await waitFor(() => {
        const emailInput = screen.getByPlaceholderText(/your@email.com/i)
        expect(emailInput).toHaveAttribute("type", "email")
      })
    })

    it("should have submit button with type submit", async () => {
      renderWithProviders(<AccountPage />)

      await waitFor(() => {
        // The submit button has type="submit"
        const submitButtons = document.querySelectorAll("button[type=submit]")
        expect(submitButtons.length).toBe(1)
      })
    })
  })

  describe("UI Elements", () => {
    it("should render the page heading", async () => {
      renderWithProviders(<AccountPage />)

      await waitFor(() => {
        expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument()
      })
    })

    it("should show sign in and register toggle buttons", async () => {
      renderWithProviders(<AccountPage />)

      await waitFor(() => {
        const signInButtons = screen.getAllByRole("button", { name: /sign in/i })
        const registerButtons = screen.getAllByRole("button", { name: /register/i })
        expect(signInButtons.length).toBeGreaterThanOrEqual(1)
        expect(registerButtons.length).toBeGreaterThanOrEqual(1)
      })
    })

    it("should show descriptive text for sign in", async () => {
      renderWithProviders(<AccountPage />)

      await waitFor(() => {
        expect(screen.getByText(/sign in to access your account/i)).toBeInTheDocument()
      })
    })
  })

  describe("Tab switching", () => {
    it("should switch between login and register modes", async () => {
      const user = userEvent.setup()
      renderWithProviders(<AccountPage />)

      // Initially should show login description
      await waitFor(() => {
        expect(screen.getByText(/sign in to access your account/i)).toBeInTheDocument()
      })

      // Click register button (first one is the tab toggle)
      const registerButtons = screen.getAllByRole("button", { name: /register/i })
      await user.click(registerButtons[0]!)

      // Should now show register description
      await waitFor(() => {
        expect(screen.getByText(/create a new library account/i)).toBeInTheDocument()
      })

      // Click sign in button to go back (first one is the tab toggle)
      const signInButtons = screen.getAllByRole("button", { name: /sign in/i })
      await user.click(signInButtons[0]!)

      // Should be back to login description
      await waitFor(() => {
        expect(screen.getByText(/sign in to access your account/i)).toBeInTheDocument()
      })
    })
  })
})
