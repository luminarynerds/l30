/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render } from '@testing-library/react'
import { waitFor } from '@testing-library/react'
import { TurnstileWidget } from '../TurnstileWidget'

function makeTurnstileMock() {
  return {
    render: vi.fn().mockReturnValue('w1'),
    remove: vi.fn(),
    reset: vi.fn(),
  } as unknown as Window['turnstile']
}

describe('TurnstileWidget', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_TURNSTILE_SITE_KEY', 'test-key')
    window.turnstile = makeTurnstileMock()
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    delete (window as Window & { turnstile?: Window['turnstile'] }).turnstile
    vi.clearAllMocks()
  })

  it('regression/default: calls ts.render with appearance "always" when no appearance prop given', async () => {
    const onVerify = vi.fn()
    render(<TurnstileWidget onVerify={onVerify} />)

    await waitFor(() => {
      expect(window.turnstile!.render).toHaveBeenCalled()
    })

    expect(window.turnstile!.render).toHaveBeenCalledWith(
      expect.any(HTMLElement),
      expect.objectContaining({ appearance: 'always' }),
    )
  })

  it('interaction-only forwarded: calls ts.render with appearance "interaction-only" when prop given', async () => {
    const onVerify = vi.fn()
    render(<TurnstileWidget onVerify={onVerify} appearance="interaction-only" />)

    await waitFor(() => {
      expect(window.turnstile!.render).toHaveBeenCalled()
    })

    expect(window.turnstile!.render).toHaveBeenCalledWith(
      expect.any(HTMLElement),
      expect.objectContaining({ appearance: 'interaction-only' }),
    )
  })
})
