/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import { render } from '@testing-library/react'
import { I18nProvider } from '@/i18n'
import { BrandingProvider } from '@/contexts/BrandingContext'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useAuth } from '@/contexts/AuthContext'
import { createMockAuth } from '../utils/auth-fixtures'
import * as api from '@/api/marketing-hub-api'
import AIContentGenerator from '@/components/marketing/AIContentGenerator'

vi.mock('@/contexts/AuthContext', () => ({ useAuth: vi.fn() }))
vi.mock('@/api/marketing-hub-api', async (importOriginal) => ({
  ...await importOriginal<typeof import('@/api/marketing-hub-api')>(),
  checkAIStatus: vi.fn(),
  getPrograms: vi.fn(),
  getEvents: vi.fn(),
  generateContent: vi.fn(),
}))

describe('AIContentGenerator integration', () => {
  beforeEach(() => {
    vi.mocked(useAuth).mockReturnValue(createMockAuth({ token: 'test-token', isAuthenticated: true }))
    vi.mocked(api.checkAIStatus).mockResolvedValue({ available: true, models: ['test-model'] })
    vi.mocked(api.getPrograms).mockResolvedValue([])
    vi.mocked(api.getEvents).mockResolvedValue([])
    vi.mocked(localStorage.getItem).mockReturnValue(null)
    vi.mocked(api.generateContent).mockResolvedValue({
      success: true, generated_text: 'Join us on Saturday!', content_type: 'social_post',
      model_used: 'test-model', generation_time_ms: 12, context_data: null, error: null,
    })
  })

  it('applies a template, focuses instructions, and generates from the edited input', async () => {
    const onContentGenerated = vi.fn()
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const { unmount } = render(
      <BrandingProvider><I18nProvider><QueryClientProvider client={client}>
        <AIContentGenerator onContentGenerated={onContentGenerated} />
      </QueryClientProvider></I18nProvider></BrandingProvider>,
    )
    const instructions = screen.getByRole('textbox', { name: 'Instructions *' })
    fireEvent.click(screen.getByRole('button', { name: 'Use template: Quick event reminder' }))
    await waitFor(() => expect(instructions).toHaveFocus())
    expect(instructions).toHaveValue('Write a friendly reminder post for an upcoming library event. Include the date, time, location, and a clear call to action.')
    expect((instructions as HTMLTextAreaElement).selectionStart).toBe((instructions as HTMLTextAreaElement).value.length)

    fireEvent.change(instructions, { target: { value: 'Invite families to Saturday story time.' } })
    fireEvent.click(screen.getByRole('radio', { name: 'Warm' }))
    fireEvent.click(screen.getByRole('button', { name: 'Generate Content' }))
    await waitFor(() => expect(api.generateContent).toHaveBeenCalledWith('test-token', {
      content_type: 'social_post', instructions: 'Invite families to Saturday story time.',
      tone: 'warm', temperature: 0.7,
    }))
    expect(await screen.findByText('Join us on Saturday!')).toBeInTheDocument()
    expect(onContentGenerated).toHaveBeenCalledWith('Join us on Saturday!', 'social_post')
    unmount()
    client.clear()
  })

  it('focuses the template name input when saving instructions as a template', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const { unmount } = render(<BrandingProvider><I18nProvider><QueryClientProvider client={client}><AIContentGenerator /></QueryClientProvider></I18nProvider></BrandingProvider>)
    fireEvent.change(screen.getByRole('textbox', { name: 'Instructions *' }), { target: { value: 'A reusable invitation' } })
    fireEvent.click(screen.getByRole('button', { name: /save current prompt as template/i }))
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'New template label' })).toHaveFocus())
    unmount()
    client.clear()
  })
})
