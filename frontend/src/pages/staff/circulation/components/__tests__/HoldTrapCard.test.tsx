/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, it, expect, vi } from "vitest"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { HoldTrapCard } from "../HoldTrapCard"
import type { NextHoldInfo } from "@/api/staff-api/circulation"

function makeHold(overrides: Partial<NextHoldInfo> = {}): NextHoldInfo {
  return {
    hold_id: 42,
    patron_first_name: "Felicity",
    patron_last_initial: "T.",
    shelf_slot: "A-12",
    expires_at: "2026-06-01T00:00:00Z",
    item_title: "A Confederacy of Dunces",
    ...overrides,
  }
}

describe("HoldTrapCard", () => {
  it("renders patron initials and slot when shelf slot is assigned", () => {
    render(<HoldTrapCard nextHold={makeHold()} onDismiss={() => {}} />)
    const card = screen.getByTestId("hold-trap-card")
    expect(card).toBeInTheDocument()
    expect(card.textContent).toContain("Place on hold shelf for Felicity T. — slot A-12")
    expect(card.textContent).toContain("A Confederacy of Dunces")
  })

  it("falls back gracefully when shelf_slot is null", () => {
    render(<HoldTrapCard nextHold={makeHold({ shelf_slot: null })} onDismiss={() => {}} />)
    const card = screen.getByTestId("hold-trap-card")
    expect(card.textContent).toContain("Place on hold shelf for Felicity T.")
    // No "— slot X" suffix when shelf_slot is null
    expect(card.textContent).not.toContain("— slot")
    expect(card.textContent).toContain("Shelf slot not yet assigned")
  })

  it("calls onDismiss when dismiss button is clicked", async () => {
    const onDismiss = vi.fn()
    render(<HoldTrapCard nextHold={makeHold()} onDismiss={onDismiss} />)
    await userEvent.click(screen.getByRole("button", { name: /Dismiss hold trap card/i }))
    expect(onDismiss).toHaveBeenCalledOnce()
  })

  it("invokes window.print when Print Hold Slip is clicked with no onPrint", async () => {
    const original = window.print
    const printMock = vi.fn()
    window.print = printMock
    try {
      render(<HoldTrapCard nextHold={makeHold()} onDismiss={() => {}} />)
      await userEvent.click(screen.getByTestId("hold-trap-print"))
      expect(printMock).toHaveBeenCalledOnce()
    } finally {
      window.print = original
    }
  })

  it("calls onPrint instead of window.print when onPrint is provided", async () => {
    const onPrint = vi.fn()
    const original = window.print
    const printMock = vi.fn()
    window.print = printMock
    try {
      render(<HoldTrapCard nextHold={makeHold()} onDismiss={() => {}} onPrint={onPrint} />)
      await userEvent.click(screen.getByTestId("hold-trap-print"))
      expect(onPrint).toHaveBeenCalledOnce()
      expect(printMock).not.toHaveBeenCalled()
    } finally {
      window.print = original
    }
  })
})
