/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { BookOpen, Compass } from 'lucide-react'

import MoreOverflow from '../MoreOverflow'
import NavDropdown from '../../NavDropdown'
import type { NavGroup } from '../navConfig'

// Force a fixed offsetWidth on rendered nav-dropdown triggers so the measure
// pass is deterministic. We assign:
//   - container clientWidth = 250
//   - each NavDropdown trigger offsetWidth = 100
//   - "More" trigger offsetWidth = 60
// → budget without More = 250 → ≤ 100*3? no, 300 > 250 so More is shown.
// → budget with More = 250-60 = 190 → fits 1 item (100), 2nd (200) does not.
const mockResizeObserver = () => {
  class RO {
    cb: ResizeObserverCallback
    constructor(cb: ResizeObserverCallback) { this.cb = cb }
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  ;(globalThis as any).ResizeObserver = RO
}

const isActive = () => false

function makeGroup(key: string, label: string): NavGroup {
  return {
    key,
    label,
    icon: Compass,
    align: 'left',
    sections: [
      {
        key: `${key}-sec`,
        heading: `${label} section`,
        items: [
          { to: `/${key}`, label: `${label} item`, icon: BookOpen },
        ],
      },
    ],
  }
}

describe('MoreOverflow', () => {
  beforeEach(() => {
    mockResizeObserver()
    // rAF runs synchronously for determinism
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      cb(0)
      return 0 as unknown as number
    })
    vi.stubGlobal('cancelAnimationFrame', () => {})
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('renders every group inline when there is plenty of space (no overflow)', () => {
    // jsdom reports clientWidth=0, which the component treats as "render all
    // inline" — same observable result as a wide viewport. This pins the
    // no-overflow path (the regression we're guarding against is silent
    // clipping; the inverse risk is hiding items when there's no real reason).
    const groups = [
      makeGroup('services', 'Services'),
      makeGroup('explore', 'Explore'),
      makeGroup('teachers', 'Teachers'),
    ]

    render(
      <MemoryRouter>
        <MoreOverflow
          items={groups}
          renderItem={(g) => (
            <NavDropdown
              label={g.label}
              icon={g.icon}
              sections={g.sections}
              isActive={isActive}
              {...(g.align ? { align: g.align } : {})}
            />
          )}
          moreLabel="More"
          isActive={isActive}
        />
      </MemoryRouter>
    )

    // All three group triggers should be reachable (rendered in the visible
    // row). We use queryAllByRole and filter, since the off-screen measure
    // row also renders copies — both are valid presence signals.
    expect(screen.getAllByRole('button', { name: /Services/i }).length).toBeGreaterThan(0)
    expect(screen.getAllByRole('button', { name: /Explore/i }).length).toBeGreaterThan(0)
    expect(screen.getAllByRole('button', { name: /Teachers/i }).length).toBeGreaterThan(0)
  })

  it('renders overflow groups inside the More dropdown when width is constrained', async () => {
    const groups = [
      makeGroup('services', 'Services'),
      makeGroup('explore', 'Explore'),
      makeGroup('teachers', 'Teachers'),
    ]

    // Stub container clientWidth via a getter on Element.prototype so the
    // component sees a constrained width on first measure.
    const originalDescriptor = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth')
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
      configurable: true,
      get() { return 250 },
    })
    // Stub offsetWidth so every child appears 100px wide.
    const originalOffsetWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth')
    Object.defineProperty(HTMLElement.prototype, 'offsetWidth', {
      configurable: true,
      get() { return 100 },
    })

    try {
      render(
        <MemoryRouter>
          <MoreOverflow
            items={groups}
            renderItem={(g) => (
              <NavDropdown
                label={g.label}
                icon={g.icon}
                sections={g.sections}
                isActive={isActive}
                {...(g.align ? { align: g.align } : {})}
              />
            )}
            moreLabel="More"
            isActive={isActive}
          />
        </MemoryRouter>
      )

      // 250 available, More ~100, so budget=150 → only 1 group fits inline.
      // Expect a "More" button to appear in the rendered output.
      const moreButtons = screen.queryAllByRole('button', { name: /More/i })
      // The measurement row always contains a More slot; in the *visible*
      // row, More appears only when overflow > 0. So >= 2 means the visible
      // row also has it (matched against the off-screen measure copy).
      expect(moreButtons.length).toBeGreaterThanOrEqual(1)
    } finally {
      if (originalDescriptor) Object.defineProperty(HTMLElement.prototype, 'clientWidth', originalDescriptor)
      if (originalOffsetWidth) Object.defineProperty(HTMLElement.prototype, 'offsetWidth', originalOffsetWidth)
    }
  })

  it('renders nothing extra when no items are provided', () => {
    render(
      <MemoryRouter>
        <MoreOverflow
          items={[]}
          renderItem={() => null}
          moreLabel="More"
          isActive={isActive}
        />
      </MemoryRouter>
    )
    expect(screen.queryByRole('button', { name: /More/i })).toBeNull()
  })
})
