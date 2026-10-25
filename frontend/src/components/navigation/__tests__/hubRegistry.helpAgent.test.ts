/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, it, expect } from 'vitest'
import { buildHubRegistry } from '../hubRegistry'

const labels = (available: boolean) =>
  buildHubRegistry({ isFeatureEnabled: (flag) => (flag === 'help_agent_available' ? available : true) }).map(
    (e) => e.itemLabel,
  )

describe('hubRegistry Get help entry', () => {
  it('is linked when help_agent_available is true', () => {
    expect(labels(true)).toContain('Get help')
  })

  it('is hidden when help_agent_available is false (no hub, or an admin turned it off)', () => {
    expect(labels(false)).not.toContain('Get help')
  })
})
