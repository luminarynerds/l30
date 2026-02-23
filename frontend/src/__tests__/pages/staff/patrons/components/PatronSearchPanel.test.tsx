import { render, waitFor } from "@testing-library/react"
import { describe, it, expect, vi } from "vitest"
import { PatronSearchPanel } from "@/pages/staff/patrons/components/PatronSearchPanel"

function renderPanel(searchQuery = "") {
  const onDebouncedSearch = vi.fn()

  const utils = render(
    <PatronSearchPanel
      searchQuery={searchQuery}
      onSearchQueryChange={vi.fn()}
      statusFilter="all"
      onStatusFilterChange={vi.fn()}
      onSearch={vi.fn()}
      isSearching={false}
      onDebouncedSearch={onDebouncedSearch}
    />
  )

  return { ...utils, onDebouncedSearch }
}

describe("PatronSearchPanel", () => {
  it("does not call debounced search on initial mount", async () => {
    const { onDebouncedSearch } = renderPanel("")

    await new Promise((resolve) => setTimeout(resolve, 450))

    expect(onDebouncedSearch).not.toHaveBeenCalled()
  })

  it("calls debounced search when query changes after mount", async () => {
    const { onDebouncedSearch, rerender } = renderPanel("")

    rerender(
      <PatronSearchPanel
        searchQuery="alex"
        onSearchQueryChange={vi.fn()}
        statusFilter="all"
        onStatusFilterChange={vi.fn()}
        onSearch={vi.fn()}
        isSearching={false}
        onDebouncedSearch={onDebouncedSearch}
      />
    )

    await waitFor(() => {
      expect(onDebouncedSearch).toHaveBeenCalledWith("alex")
    }, { timeout: 1000 })
  })

  it("does not call debounced search when callback identity changes but query is unchanged", async () => {
    const initialCallback = vi.fn()
    const nextCallback = vi.fn()

    const { rerender } = render(
      <PatronSearchPanel
        searchQuery="alex"
        onSearchQueryChange={vi.fn()}
        statusFilter="all"
        onStatusFilterChange={vi.fn()}
        onSearch={vi.fn()}
        isSearching={false}
        onDebouncedSearch={initialCallback}
      />
    )

    rerender(
      <PatronSearchPanel
        searchQuery="alex"
        onSearchQueryChange={vi.fn()}
        statusFilter="all"
        onStatusFilterChange={vi.fn()}
        onSearch={vi.fn()}
        isSearching={false}
        onDebouncedSearch={nextCallback}
      />
    )

    await new Promise((resolve) => setTimeout(resolve, 450))

    expect(initialCallback).not.toHaveBeenCalled()
    expect(nextCallback).not.toHaveBeenCalled()
  })
})
