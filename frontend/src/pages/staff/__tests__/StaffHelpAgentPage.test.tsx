/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axe } from 'jest-axe'
import { MemoryRouter } from 'react-router-dom'

const mockFetchApi = vi.fn()

vi.mock('@/lib/api-client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api-client')>()
  return { ...actual, fetchApi: (...args: unknown[]) => mockFetchApi(...args) }
})

// Real English strings; the full I18nProvider needs BrandingProvider, which these tests don't exercise.
vi.mock('@/i18n', async () => {
  const { getTranslation } = await import('@/i18n/translations')
  return {
    useTranslation: () => ({
      t: (key: string, p?: Record<string, unknown> | string) =>
        getTranslation(key, 'en', typeof p === 'object' ? p : undefined, typeof p === 'string' ? p : undefined),
    }),
  }
})

vi.mock('@/components/shells/AdminShell', () => ({
  AdminShell: ({ title, children }: { title: string; children: React.ReactNode }) => (
    <main>
      <h1>{title}</h1>
      {children}
    </main>
  ),
}))

vi.mock('@/api/staff-api/patrons', () => ({
  searchPatronsSuggestions: vi.fn(async () => [
    { id: 77, first_name: 'Jane', last_name: 'Smith', email: null, library_card: null },
  ]),
}))

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: { id: 1, role: 'staff' }, token: 'test-token', isLoading: false }),
}))

import { ApiError } from '@/lib/api-client'
import StaffHelpAgentPage from '../StaffHelpAgentPage'
import en from '@/i18n/translations/en.json'
import es from '@/i18n/translations/es.json'

type Outcome = {
  conversation_id: string | null
  status: string
  text: string | null
  proposals: unknown[]
  ticket_public_id: string | null
  blocked_reason: string | null
}

const outcome = (over: Partial<Outcome> = {}): Outcome => ({
  conversation_id: 'conv-1',
  status: 'reply',
  text: 'Try clearing the cache.',
  proposals: [],
  ticket_public_id: null,
  blocked_reason: null,
  ...over,
})

const proposal = {
  proposal_id: 'prop-1',
  policy_id: 3,
  field: 'loan_period_days',
  old_value: 14,
  new_value: 21,
  reason: 'Patrons asked for longer loans.',
}

function stateResponse(state: string, isAdmin = true) {
  return { state, is_admin: isAdmin, support_email: 'help@luminarynerds.com' }
}

/** Route mock: map "METHOD /path" to a value or a function. */
function routes(map: Record<string, unknown>) {
  mockFetchApi.mockImplementation(async (path: string, init?: { method?: string; body?: unknown }) => {
    const key = `${init?.method ?? 'GET'} ${path}`
    const hit = Object.entries(map).find(([k]) => key === k || (k.endsWith('*') && key.startsWith(k.slice(0, -1))))
    if (!hit) throw new Error(`unmocked ${key}`)
    const value = hit[1]
    if (typeof value === 'function') return value(init)
    if (value instanceof Error) throw value
    return value
  })
}

function renderPage() {
  return render(
    <MemoryRouter>
      <StaffHelpAgentPage />
    </MemoryRouter>,
  )
}

const BLOCKED_COPY =
  "That message names a patron, so it wasn't sent. Describe the problem without the name, or use Ask about a patron."

async function ask(user: ReturnType<typeof userEvent.setup>, text: string) {
  await user.type(await screen.findByLabelText('Your question'), text)
  await user.click(screen.getByRole('button', { name: 'Send' }))
}

function bodyOf(callIndexPath: string): Record<string, unknown> | undefined {
  const call = mockFetchApi.mock.calls.find((c) => c[0] === callIndexPath)
  return call?.[1]?.body as Record<string, unknown> | undefined
}

async function expectNoViolations(container: HTMLElement) {
  expect(await axe(container)).toHaveNoViolations()
}

beforeEach(() => {
  mockFetchApi.mockReset()
})

describe('StaffHelpAgentPage', () => {
  it('shows the notice with Turn on for admins when state is NEEDS_NOTICE', async () => {
    const user = userEvent.setup()
    routes({
      'GET /help-agent/state': stateResponse('needs_notice'),
      'POST /help-agent/acknowledge': { state: 'on' },
    })
    const { container } = renderPage()

    expect(
      await screen.findByText(/Get help sends your staff's help chats to Luminary Nerds support/),
    ).toBeInTheDocument()
    expect(screen.getByText(/It never sends patron records\. Patron names are blocked before anything leaves this server\./)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Not now' })).toBeInTheDocument()
    await expectNoViolations(container)

    routes({
      'GET /help-agent/state': stateResponse('on'),
      'POST /help-agent/acknowledge': { state: 'on' },
    })
    await user.click(screen.getByRole('button', { name: 'Turn on' }))
    expect(await screen.findByRole('log')).toBeInTheDocument()
    expect(mockFetchApi).toHaveBeenCalledWith('/help-agent/acknowledge', { method: 'POST' })
  })

  it('tells non-admins an admin must turn it on', async () => {
    routes({ 'GET /help-agent/state': stateResponse('needs_notice', false) })
    const { container } = renderPage()

    expect(await screen.findByText('An admin needs to turn on Get help.')).toBeInTheDocument()
    expect(screen.getByText(/help@luminarynerds\.com/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Turn on' })).not.toBeInTheDocument()
    await expectNoViolations(container)
  })

  it('tells staff when an admin has turned it off', async () => {
    routes({ 'GET /help-agent/state': stateResponse('off_by_admin', false) })
    renderPage()
    expect(await screen.findByText('An admin needs to turn on Get help.')).toBeInTheDocument()
  })

  it("says it isn't set up when there is no hub", async () => {
    routes({ 'GET /help-agent/state': stateResponse('off_no_hub') })
    const { container } = renderPage()
    expect(
      await screen.findByText("Get help isn't set up on this library's server."),
    ).toBeInTheDocument()
    await expectNoViolations(container)
  })

  it('shows the blocked-name message and keeps the typed text in the box', async () => {
    const user = userEvent.setup()
    routes({
      'GET /help-agent/state': stateResponse('on'),
      'POST /help-agent/turn': outcome({ status: 'blocked', text: null, conversation_id: null, blocked_reason: 'patron_name' }),
    })
    const { container } = renderPage()
    await ask(user, 'Jane Smith cannot log in')

    expect(await screen.findByText(BLOCKED_COPY)).toBeInTheDocument()
    expect(screen.getByLabelText('Your question')).toHaveValue('Jane Smith cannot log in')
    await expectNoViolations(container)
  })

  it('hides Yes on proposals for non-admins', async () => {
    const user = userEvent.setup()
    routes({
      'GET /help-agent/state': stateResponse('on', false),
      'POST /help-agent/turn': outcome({ proposals: [proposal] }),
    })
    const { container } = renderPage()
    await ask(user, 'Loans are too short')

    expect(await screen.findByText('Patrons asked for longer loans.')).toBeInTheDocument()
    expect(screen.getByText('14 → 21')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Yes, change it' })).not.toBeInTheDocument()
    expect(screen.getByText('An admin can approve this')).toBeInTheDocument()
    await expectNoViolations(container)
  })

  it('lets an admin approve a proposal and links Undo to the audit reversal page', async () => {
    const user = userEvent.setup()
    routes({
      'GET /help-agent/state': stateResponse('on'),
      'POST /help-agent/turn': outcome({ proposals: [proposal] }),
      'POST /help-agent/proposals/prop-1/decide': outcome({ text: 'Done, loans are now 21 days.' }),
    })
    const { container } = renderPage()
    await ask(user, 'Loans are too short')
    await user.click(await screen.findByRole('button', { name: 'Yes, change it' }))

    expect(await screen.findByText('Done, loans are now 21 days.')).toBeInTheDocument()
    expect(mockFetchApi).toHaveBeenCalledWith('/help-agent/proposals/prop-1/decide', {
      method: 'POST',
      body: { approve: true },
    })
    expect(screen.getByRole('link', { name: 'Undo' })).toHaveAttribute('href', '/staff/audit-reversal')
    expect(screen.queryByRole('button', { name: 'Yes, change it' })).not.toBeInTheDocument()
    await expectNoViolations(container)
  })

  it('keeps Talk to a human visible when the cap is reached', async () => {
    const user = userEvent.setup()
    routes({
      'GET /help-agent/state': stateResponse('on'),
      'POST /help-agent/turn': outcome({ status: 'cap_reached', text: null }),
    })
    const { container } = renderPage()
    expect(await screen.findByRole('button', { name: 'Talk to a human' })).toBeInTheDocument()
    await ask(user, 'Help please')

    expect(
      await screen.findByText("This month's help chats are used up. Talk to a human still works."),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Talk to a human' })).toBeVisible()
    await expectNoViolations(container)
  })

  it('announces new replies in a polite live region', async () => {
    const user = userEvent.setup()
    routes({
      'GET /help-agent/state': stateResponse('on'),
      'POST /help-agent/turn': outcome(),
    })
    const { container } = renderPage()
    await ask(user, 'How do I clear the cache?')

    const log = await screen.findByRole('log')
    expect(log).toHaveAttribute('aria-live', 'polite')
    expect(await within(log).findByText('Try clearing the cache.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'That fixed it' })).toBeInTheDocument()
    await expectNoViolations(container)
  })

  it('shows the help-unreachable message with the support email', async () => {
    const user = userEvent.setup()
    routes({
      'GET /help-agent/state': stateResponse('on'),
      'POST /help-agent/turn': outcome({ status: 'hub_unavailable', text: null }),
    })
    const { container } = renderPage()
    await ask(user, 'Help please')

    expect(await screen.findByText(/The help service isn't reachable right now\./)).toBeInTheDocument()
    expect(screen.getByText(/help@luminarynerds\.com/)).toBeInTheDocument()
    await expectNoViolations(container)
  })

  it('disables Ask about a patron until a conversation exists', async () => {
    const user = userEvent.setup()
    routes({
      'GET /help-agent/state': stateResponse('on'),
      'POST /help-agent/turn': outcome(),
    })
    renderPage()
    const button = await screen.findByRole('button', { name: 'Ask about a patron' })
    expect(button).toBeDisabled()
    expect(button).toHaveAccessibleDescription('Send your question first, then pick the patron.')

    await ask(user, 'Hold question')
    await waitFor(() => expect(screen.getByRole('button', { name: 'Ask about a patron' })).toBeEnabled())
  })

  it('inserts the patron ref and never sends the picked name', async () => {
    const user = userEvent.setup()
    routes({
      'GET /help-agent/state': stateResponse('on'),
      'POST /help-agent/turn': outcome(),
      'POST /help-agent/patron-ref': { patron_ref: 'p_abc123' },
    })
    const { container } = renderPage()
    await ask(user, 'Hold question')
    await screen.findByText('Try clearing the cache.')

    await user.click(screen.getByRole('button', { name: 'Ask about a patron' }))
    await user.type(screen.getByLabelText('Search for a patron'), 'Jane')
    await user.click(await screen.findByRole('button', { name: /Jane Smith/ }))

    await waitFor(() => expect(screen.getByLabelText('Your question')).toHaveValue('[patron:p_abc123] '))
    expect(bodyOf('/help-agent/patron-ref')).toEqual({ conversation_id: 'conv-1', patron_user_id: 77 })
    expect(screen.getByText(/Asking about Jane Smith/)).toBeInTheDocument()
    await expectNoViolations(container)

    await user.type(screen.getByLabelText('Your question'), 'can she place holds?')
    await user.click(screen.getByRole('button', { name: 'Send' }))
    await waitFor(() =>
      expect(mockFetchApi.mock.calls.filter((c) => c[0] === '/help-agent/turn')).toHaveLength(2),
    )
    const everyBody = JSON.stringify(mockFetchApi.mock.calls.map((c) => c[1]?.body ?? null))
    expect(everyBody).not.toMatch(/Jane|Smith/)
  })

  it('shows the support email when Talk to a human gets a 503', async () => {
    const user = userEvent.setup()
    routes({
      'GET /help-agent/state': stateResponse('on'),
      'POST /help-agent/human': new ApiError('down', 503, 'down', undefined, { support_email: 'help@luminarynerds.com' }),
    })
    const { container } = renderPage()
    await user.click(await screen.findByRole('button', { name: 'Talk to a human' }))
    await user.type(screen.getByLabelText('Summary'), 'Printer down')
    await user.type(screen.getByLabelText('Details'), 'The receipt printer will not print.')
    await user.click(screen.getByRole('button', { name: 'Send to a human' }))

    expect(await screen.findByText(/The help service isn't reachable right now\./)).toBeInTheDocument()
    expect(screen.getByText(/help@luminarynerds\.com/)).toBeInTheDocument()
    await expectNoViolations(container)
  })

  it('shows the blocked-name message when Talk to a human gets a 422', async () => {
    const user = userEvent.setup()
    routes({
      'GET /help-agent/state': stateResponse('on'),
      'POST /help-agent/human': new ApiError('blocked', 422, 'blocked', undefined, { reason: 'patron_name' }),
    })
    renderPage()
    await user.click(await screen.findByRole('button', { name: 'Talk to a human' }))
    await user.type(screen.getByLabelText('Summary'), 'Jane Smith issue')
    await user.type(screen.getByLabelText('Details'), 'Jane Smith cannot log in.')
    await user.click(screen.getByRole('button', { name: 'Send to a human' }))

    expect(await screen.findByText(BLOCKED_COPY)).toBeInTheDocument()
  })

  it('shows the ticket reference after Talk to a human succeeds', async () => {
    const user = userEvent.setup()
    routes({
      'GET /help-agent/state': stateResponse('on'),
      'POST /help-agent/human': { public_id: 'T-42' },
    })
    renderPage()
    await user.click(await screen.findByRole('button', { name: 'Talk to a human' }))
    await user.type(screen.getByLabelText('Summary'), 'Printer down')
    await user.type(screen.getByLabelText('Details'), 'The receipt printer will not print.')
    await user.click(screen.getByRole('button', { name: 'Send to a human' }))

    expect(await screen.findByText(/T-42/)).toBeInTheDocument()
  })
})

describe('keyboard', () => {
  it('reaches the log, message box and every action with Tab alone, and approves with Enter', async () => {
    const user = userEvent.setup()
    routes({
      'GET /help-agent/state': stateResponse('on'),
      'POST /help-agent/turn': outcome({ proposals: [proposal] }),
      'POST /help-agent/proposals/prop-1/decide': outcome({ text: 'Done.' }),
    })
    renderPage()
    await ask(user, 'Loans are too short')
    const yes = await screen.findByRole('button', { name: 'Yes, change it' })

    const reached: string[] = []
    for (let i = 0; i < 12 && document.activeElement !== yes; i++) {
      await user.tab()
      reached.push(document.activeElement?.getAttribute('role') ?? document.activeElement?.tagName ?? '')
    }
    expect(document.activeElement).toBe(yes)
    expect(reached).toContain('log')

    await user.tab()
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'No' }))
    await user.tab()
    expect(document.activeElement).toBe(screen.getByLabelText('Your question'))
    // Send is disabled while the box is empty, so Tab skips it.
    await user.tab()
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Ask about a patron' }))
    await user.tab()
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'That fixed it' }))
    await user.tab()
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Talk to a human' }))

    yes.focus()
    await user.keyboard('{Enter}')
    expect(await screen.findByText('Done.')).toBeInTheDocument()
  })
})

describe('helpAgent translations', () => {
  const leaves = (obj: Record<string, unknown>, prefix = ''): Record<string, string> =>
    Object.entries(obj).reduce<Record<string, string>>((acc, [k, v]) => {
      const key = prefix ? `${prefix}.${k}` : k
      return typeof v === 'string' ? { ...acc, [key]: v } : { ...acc, ...leaves(v as Record<string, unknown>, key) }
    }, {})

  it('has a real Spanish string for every English key', () => {
    const enLeaves = leaves(en.helpAgent)
    const esLeaves = leaves(es.helpAgent)
    expect(Object.keys(esLeaves).sort()).toEqual(Object.keys(enLeaves).sort())
    const copies = Object.keys(enLeaves).filter((k) => esLeaves[k] === enLeaves[k] && (enLeaves[k] ?? '').length > 3)
    // "No" and similar short words may legitimately match; anything longer is an untranslated copy.
    expect(copies).toEqual([])
  })
})
