import { describe, it, expect, vi } from 'vitest'
import { render, screen } from './utils/test-utils'
import SetupPlannerPage from '@/pages/SetupPlannerPage'

vi.mock('@/lib/api-client', () => ({ fetchApi: vi.fn(async () => ({})) }))

describe('SetupPlannerPage', () => {
  it('renders all four sections and a download action', () => {
    render(<SetupPlannerPage />)
    expect(screen.getByRole('heading', { level: 2, name: /library basics|branding/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: /features/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: /current system|conversion/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: /system prompt|AI/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /download plan/i })).toBeInTheDocument()
  })
})
