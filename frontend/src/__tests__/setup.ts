import { vi, expect } from "vitest"

// Mock window.matchMedia before other imports
Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
})

// Mock IntersectionObserver (not available in jsdom)
class MockIntersectionObserver {
  observe = vi.fn()
  unobserve = vi.fn()
  disconnect = vi.fn()
  constructor(callback: IntersectionObserverCallback) {
    // Immediately trigger with isIntersecting: true so elements become visible
    setTimeout(() => {
      callback(
        [{ isIntersecting: true, target: document.createElement('div') } as unknown as IntersectionObserverEntry],
        this as unknown as IntersectionObserver,
      )
    }, 0)
  }
}
Object.defineProperty(window, 'IntersectionObserver', { value: MockIntersectionObserver })

// Mock localStorage before other imports
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
}
Object.defineProperty(window, "localStorage", { value: localStorageMock })

// Mock fetch globally before other imports
global.fetch = vi.fn()

// Now import testing libraries that depend on mocks
import "@testing-library/jest-dom"
import { toHaveNoViolations } from "jest-axe"

// Extend Vitest expect with jest-axe matchers
expect.extend(toHaveNoViolations)

// Augment Vitest types to include jest-axe matchers
declare module "vitest" {
  interface Assertion {
    toHaveNoViolations(): void
  }
}
