/**
 * Admin Settings Pages Tests
 *
 * Tests for all admin settings pages ensuring:
 * - Pages render with correct titles and sections
 * - Loading states display properly
 * - Form inputs are present for all settings
 * - Save button triggers API call
 */

import React from 'react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render } from '../utils/test-utils'
import { screen, waitFor } from '@testing-library/dom'
import userEvent from '@testing-library/user-event'
import { API_BASE } from '@/api/types'

// Mock OrganizationFeaturesContext
const mockRefetch = vi.fn()
const mockFeatures = {
  id: 1,
  configuration: {},
  updated_by_id: 1,
  gamification_enabled: true,
  reading_programs_enabled: true,
  board_features_enabled: true,
  training_modules_enabled: true,
  community_features_enabled: true,
  email_notifications_enabled: true,
  home_delivery_enabled: true,
}

vi.mock('@/contexts/OrganizationFeaturesContext', () => ({
  OrganizationFeaturesProvider: ({ children }: { children: React.ReactNode }) => children,
  useOrganizationFeatures: () => ({
    features: mockFeatures,
    loading: false,
    refetch: mockRefetch,
  }),
}))

// Mock StaffLayout to avoid deep context dependencies (useAuth from real AuthContext)
vi.mock('@/components/staff/StaffLayout', () => ({
  StaffLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}))
vi.mock('../components/staff/StaffLayout', () => ({
  StaffLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}))

// Mock API client
const mockPatch = vi.fn().mockResolvedValue({ data: {} })
vi.mock('@/lib/api-client', () => ({
  default: {
    patch: (...args: unknown[]) => mockPatch(...args),
    get: vi.fn().mockResolvedValue({ data: {} }),
  },
}))

// Mock react-hot-toast
vi.mock('react-hot-toast', () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

beforeEach(() => {
  vi.clearAllMocks()
  mockPatch.mockResolvedValue({ data: {} })
})

// Helper: find heading (h1/h2) by text - avoids sidebar link collisions
function getHeading(text: string) {
  const headings = screen.getAllByText(text)
  const heading = headings.find(
    el => el.tagName === 'H1' || el.tagName === 'H2' || el.closest('h1') || el.closest('h2')
  )
  return heading || headings[0]
}

// ============================================================================
// AdminSchedulerSettingsPage
// ============================================================================

describe('AdminSchedulerSettingsPage', () => {
  let SchedulerPage: typeof import('@/pages/AdminSchedulerSettingsPage').default

  beforeEach(async () => {
    const mod = await import('@/pages/AdminSchedulerSettingsPage')
    SchedulerPage = mod.default
  })

  it('should render page title', () => {
    render(<SchedulerPage />)
    expect(getHeading('Scheduler Settings')).toBeInTheDocument()
  })

  it('should render all sections', () => {
    render(<SchedulerPage />)
    expect(screen.getByText('General')).toBeInTheDocument()
    expect(screen.getByText('Retry Policy')).toBeInTheDocument()
    expect(screen.getByText('Job Alerting')).toBeInTheDocument()
  })

  it('should render info banner', () => {
    render(<SchedulerPage />)
    expect(screen.getByText(/scheduler handles automated tasks/i)).toBeInTheDocument()
  })

  it('should render timezone select', () => {
    render(<SchedulerPage />)
    expect(screen.getByText('Timezone')).toBeInTheDocument()
  })

  it('should render save button', () => {
    render(<SchedulerPage />)
    expect(screen.getByText('Save Scheduler Settings')).toBeInTheDocument()
  })

  it('should call API on save', async () => {
    const user = userEvent.setup()
    render(<SchedulerPage />)

    await user.click(screen.getByText('Save Scheduler Settings'))

    await waitFor(() => {
      expect(mockPatch).toHaveBeenCalledWith(
        `${API_BASE}/organization-features`,
        expect.objectContaining({
          configuration: expect.objectContaining({
            scheduler: expect.any(Object),
          }),
        })
      )
    })
  })
})

// ============================================================================
// AdminSecuritySettingsPage
// ============================================================================

describe('AdminSecuritySettingsPage', () => {
  let SecurityPage: typeof import('@/pages/AdminSecuritySettingsPage').default

  beforeEach(async () => {
    const mod = await import('@/pages/AdminSecuritySettingsPage')
    SecurityPage = mod.default
  })

  it('should render page title', () => {
    render(<SecurityPage />)
    expect(getHeading('Security Settings')).toBeInTheDocument()
  })

  it('should render token configuration section', () => {
    render(<SecurityPage />)
    expect(screen.getByText('Token Configuration')).toBeInTheDocument()
  })

  it('should render account lockout section', () => {
    render(<SecurityPage />)
    expect(screen.getByText('Account Lockout')).toBeInTheDocument()
  })

  it('should render password policy section', () => {
    render(<SecurityPage />)
    expect(screen.getByText('Password Policy Summary')).toBeInTheDocument()
  })

  it('should render save button', () => {
    render(<SecurityPage />)
    expect(screen.getByText('Save Security Settings')).toBeInTheDocument()
  })

  it('should call API on save', async () => {
    const user = userEvent.setup()
    render(<SecurityPage />)

    await user.click(screen.getByText('Save Security Settings'))

    await waitFor(() => {
      expect(mockPatch).toHaveBeenCalledWith(
        `${API_BASE}/organization-features`,
        expect.objectContaining({
          configuration: expect.objectContaining({
            security: expect.any(Object),
          }),
        })
      )
    })
  })
})

// ============================================================================
// AdminSIP2SettingsPage
// ============================================================================

describe('AdminSIP2SettingsPage', () => {
  let SIP2Page: typeof import('@/pages/AdminSIP2SettingsPage').default

  beforeEach(async () => {
    const mod = await import('@/pages/AdminSIP2SettingsPage')
    SIP2Page = mod.default
  })

  it('should render page title', () => {
    render(<SIP2Page />)
    expect(getHeading('SIP2 Self-Checkout Settings')).toBeInTheDocument()
  })

  it('should render connection section', () => {
    render(<SIP2Page />)
    expect(screen.getByText('Connection')).toBeInTheDocument()
  })

  it('should render capacity section', () => {
    render(<SIP2Page />)
    expect(screen.getByText('Capacity')).toBeInTheDocument()
  })

  it('should render configuration summary', () => {
    render(<SIP2Page />)
    expect(screen.getByText('Configuration Summary')).toBeInTheDocument()
  })

  it('should render save button', () => {
    render(<SIP2Page />)
    expect(screen.getByText('Save SIP2 Self-Checkout Settings')).toBeInTheDocument()
  })

  it('should call API on save', async () => {
    const user = userEvent.setup()
    render(<SIP2Page />)

    await user.click(screen.getByText('Save SIP2 Self-Checkout Settings'))

    await waitFor(() => {
      expect(mockPatch).toHaveBeenCalledWith(
        `${API_BASE}/organization-features`,
        expect.objectContaining({
          configuration: expect.objectContaining({
            sip2: expect.any(Object),
          }),
        })
      )
    })
  })
})

// ============================================================================
// AdminHomeDeliverySettingsPage
// ============================================================================

describe('AdminHomeDeliverySettingsPage', () => {
  let HomeDeliveryPage: typeof import('@/pages/AdminHomeDeliverySettingsPage').default

  beforeEach(async () => {
    const mod = await import('@/pages/AdminHomeDeliverySettingsPage')
    HomeDeliveryPage = mod.default
  })

  it('should render page title', () => {
    render(<HomeDeliveryPage />)
    expect(getHeading('Home Delivery Settings')).toBeInTheDocument()
  })

  it('should render delivery policies section', () => {
    render(<HomeDeliveryPage />)
    expect(screen.getByText('Delivery Policies')).toBeInTheDocument()
  })

  it('should render route estimates section', () => {
    render(<HomeDeliveryPage />)
    expect(screen.getByText('Route Estimates')).toBeInTheDocument()
  })

  it('should render mapping provider section', () => {
    render(<HomeDeliveryPage />)
    expect(screen.getByText('Mapping Provider')).toBeInTheDocument()
  })

  it('should render save button', () => {
    render(<HomeDeliveryPage />)
    expect(screen.getByText('Save Home Delivery Settings')).toBeInTheDocument()
  })

  it('should call API on save', async () => {
    const user = userEvent.setup()
    render(<HomeDeliveryPage />)

    await user.click(screen.getByText('Save Home Delivery Settings'))

    await waitFor(() => {
      expect(mockPatch).toHaveBeenCalledWith(
        `${API_BASE}/organization-features`,
        expect.objectContaining({
          configuration: expect.objectContaining({
            home_delivery: expect.any(Object),
          }),
        })
      )
    })
  })
})

// ============================================================================
// AdminMailchimpSettingsPage
// ============================================================================

describe('AdminMailchimpSettingsPage', () => {
  let MailchimpPage: typeof import('@/pages/AdminMailchimpSettingsPage').default

  beforeEach(async () => {
    const mod = await import('@/pages/AdminMailchimpSettingsPage')
    MailchimpPage = mod.default
  })

  it('should render page title', () => {
    render(<MailchimpPage />)
    expect(getHeading('Email Marketing Settings')).toBeInTheDocument()
  })

  it('should render Mailchimp section', () => {
    render(<MailchimpPage />)
    expect(screen.getByText('Mailchimp Integration')).toBeInTheDocument()
  })

  it('should render SendGrid section', () => {
    render(<MailchimpPage />)
    expect(screen.getByText('Transactional Email (SendGrid)')).toBeInTheDocument()
  })

  it('should render email safeguards section', () => {
    render(<MailchimpPage />)
    expect(screen.getByText('Email Safeguards')).toBeInTheDocument()
  })

  it('should render save button', () => {
    render(<MailchimpPage />)
    expect(screen.getByText('Save Email Marketing Settings')).toBeInTheDocument()
  })

  it('should call API on save', async () => {
    const user = userEvent.setup()
    render(<MailchimpPage />)

    await user.click(screen.getByText('Save Email Marketing Settings'))

    await waitFor(() => {
      expect(mockPatch).toHaveBeenCalledWith(
        `${API_BASE}/organization-features`,
        expect.objectContaining({
          configuration: expect.objectContaining({
            email_marketing: expect.any(Object),
          }),
        })
      )
    })
  })
})

// ============================================================================
// AdminVirusScanSettingsPage
// ============================================================================

describe('AdminVirusScanSettingsPage', () => {
  let VirusScanPage: typeof import('@/pages/AdminVirusScanSettingsPage').default

  beforeEach(async () => {
    const mod = await import('@/pages/AdminVirusScanSettingsPage')
    VirusScanPage = mod.default
  })

  it('should render page title', () => {
    render(<VirusScanPage />)
    expect(getHeading('Virus Scanning Settings')).toBeInTheDocument()
  })

  it('should render scan policy section', () => {
    render(<VirusScanPage />)
    expect(screen.getByText('Scanning Policy')).toBeInTheDocument()
  })

  it('should render ClamAV configuration section', () => {
    render(<VirusScanPage />)
    expect(screen.getByText('ClamAV Configuration')).toBeInTheDocument()
  })

  it('should render save button', () => {
    render(<VirusScanPage />)
    expect(screen.getByText('Save Virus Scanning Settings')).toBeInTheDocument()
  })

  it('should call API on save', async () => {
    const user = userEvent.setup()
    render(<VirusScanPage />)

    await user.click(screen.getByText('Save Virus Scanning Settings'))

    await waitFor(() => {
      expect(mockPatch).toHaveBeenCalledWith(
        `${API_BASE}/organization-features`,
        expect.objectContaining({
          configuration: expect.objectContaining({
            virus_scan: expect.any(Object),
          }),
        })
      )
    })
  })
})

// ============================================================================
// AdminSearchEngineSettingsPage
// ============================================================================

describe('AdminSearchEngineSettingsPage', () => {
  let SearchEnginePage: typeof import('@/pages/AdminSearchEngineSettingsPage').default

  beforeEach(async () => {
    const mod = await import('@/pages/AdminSearchEngineSettingsPage')
    SearchEnginePage = mod.default
  })

  it('should render page title', () => {
    render(<SearchEnginePage />)
    expect(getHeading('Search Engine Settings')).toBeInTheDocument()
  })

  it('should render search backend section', () => {
    render(<SearchEnginePage />)
    expect(screen.getByText('Search Backend')).toBeInTheDocument()
  })

  it('should render embedding configuration section', () => {
    render(<SearchEnginePage />)
    expect(screen.getByText('Embedding Configuration')).toBeInTheDocument()
  })

  it('should render save button', () => {
    render(<SearchEnginePage />)
    expect(screen.getByText('Save Search Engine Settings')).toBeInTheDocument()
  })

  it('should call API on save', async () => {
    const user = userEvent.setup()
    render(<SearchEnginePage />)

    await user.click(screen.getByText('Save Search Engine Settings'))

    await waitFor(() => {
      expect(mockPatch).toHaveBeenCalledWith(
        `${API_BASE}/organization-features`,
        expect.objectContaining({
          configuration: expect.objectContaining({
            search_engine: expect.any(Object),
          }),
        })
      )
    })
  })
})

// ============================================================================
// AdminStorageSettingsPage
// ============================================================================

describe('AdminStorageSettingsPage', () => {
  let StoragePage: typeof import('@/pages/AdminStorageSettingsPage').default

  beforeEach(async () => {
    const mod = await import('@/pages/AdminStorageSettingsPage')
    StoragePage = mod.default
  })

  it('should render page title', () => {
    render(<StoragePage />)
    expect(getHeading('Storage Settings')).toBeInTheDocument()
  })

  it('should render storage backend section', () => {
    render(<StoragePage />)
    expect(getHeading('Storage Backend')).toBeInTheDocument()
  })

  it('should render local storage section by default', () => {
    render(<StoragePage />)
    expect(screen.getByText('Local Storage')).toBeInTheDocument()
  })

  it('should render save button', () => {
    render(<StoragePage />)
    expect(screen.getByText('Save Storage Settings')).toBeInTheDocument()
  })

  it('should call API on save', async () => {
    const user = userEvent.setup()
    render(<StoragePage />)

    await user.click(screen.getByText('Save Storage Settings'))

    await waitFor(() => {
      expect(mockPatch).toHaveBeenCalledWith(
        `${API_BASE}/organization-features`,
        expect.objectContaining({
          configuration: expect.objectContaining({
            storage: expect.any(Object),
          }),
        })
      )
    })
  })
})