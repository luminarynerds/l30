/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { afterEach, expect, it, vi } from 'vitest'
import { getFines, getPatronFineHistory, getPendingChecks, getReceipt, markCheckCleared } from '../fines-api'

afterEach(() => vi.unstubAllGlobals())

it('uses the staff routes for fines, patrons and payments', async () => {
  const request = vi.fn().mockResolvedValue({ ok: true, json: async () => ({}) })
  vi.stubGlobal('fetch', request)
  await getFines('demo', { unpaid_only: true })
  await getReceipt('demo', 23)
  await getPatronFineHistory('demo', 42)
  await getPendingChecks('demo')
  await markCheckCleared('demo', 12)
  expect(request.mock.calls.map(([url]) => String(url).split('/staff/')[1])).toEqual([
    'fines?unpaid_only=true', 'fines/23/receipt', 'patrons/42/fines/history',
    'payments/pending-checks', 'payments/12/check-cleared',
  ])
  expect(request.mock.calls[4]![1]).toMatchObject({ method: 'POST' })
})
