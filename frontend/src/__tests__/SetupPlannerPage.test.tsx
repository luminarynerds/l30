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

  it('renders only the page title as an h1 (embedded steps do not leak their own h1)', () => {
    render(<SetupPlannerPage />)
    const h1s = screen.queryAllByRole('heading', { level: 1 })
    expect(h1s).toHaveLength(1)
    expect(h1s[0]).toHaveTextContent(/plan your library/i)
  })

  it('does not render stray wizard Back/Next nav buttons from embedded steps', () => {
    render(<SetupPlannerPage />)
    expect(screen.queryAllByRole('button', { name: /^(back|next)$/i })).toHaveLength(0)
  })
})
