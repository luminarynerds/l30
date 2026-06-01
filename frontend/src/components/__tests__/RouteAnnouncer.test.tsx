/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, it, expect, beforeEach } from 'vitest'
import { render, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Routes, Route, useNavigate } from 'react-router-dom'
import RouteAnnouncer from '../RouteAnnouncer'

function Nav() {
  const navigate = useNavigate()
  return (
    <button type="button" onClick={() => navigate('/second')}>
      go
    </button>
  )
}

function Harness() {
  return (
    <>
      <main id="main-content" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<Nav />} />
          <Route path="/second" element={<div>Second page</div>} />
        </Routes>
      </main>
      <RouteAnnouncer />
    </>
  )
}

describe('RouteAnnouncer main-content focus', () => {
  beforeEach(() => {
    document.title = ''
  })

  it('does not steal focus on initial mount', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <Harness />
      </MemoryRouter>,
    )
    const main = document.getElementById('main-content')
    expect(document.activeElement).not.toBe(main)
  })

  it('focuses #main-content on SPA route change', async () => {
    const { getByText } = render(
      <MemoryRouter initialEntries={['/']}>
        <Harness />
      </MemoryRouter>,
    )
    const user = userEvent.setup()
    await user.click(getByText('go'))
    const main = document.getElementById('main-content')
    await waitFor(() => expect(document.activeElement).toBe(main))
  })
})
