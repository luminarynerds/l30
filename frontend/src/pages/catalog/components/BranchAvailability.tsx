import { useState, useEffect } from "react"
import { ChevronDown, ChevronUp, MapPin } from "lucide-react"
import { fetchApi } from "@/lib/api-client"

interface BranchAvailabilityData {
  branch_id: number | null
  branch_name: string
  total_copies: number
  available: number
  call_number: string | null
}

interface BranchAvailabilityProps {
  itemId: number
}

export function BranchAvailability({ itemId }: BranchAvailabilityProps) {
  const [branches, setBranches] = useState<BranchAvailabilityData[]>([])
  const [isOpen, setIsOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!isOpen) return
    setIsLoading(true)
    setError(null)
    fetchApi<BranchAvailabilityData[]>(`/catalog/items/${itemId}/availability`)
      .then((data) => setBranches(data))
      .catch(() => setError("Could not load branch availability"))
      .finally(() => setIsLoading(false))
  }, [isOpen, itemId])

  if (branches.length === 0 && !isOpen) {
    // Render collapsed toggle; data loads on expand
  }

  return (
    <div className="mb-6">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 text-sm font-medium text-lsc-dark dark:text-lsc-cream hover:text-lsc-rose dark:hover:text-lsc-rose transition-colors"
        aria-expanded={isOpen}
      >
        <MapPin className="w-4 h-4" aria-hidden="true" />
        Check other locations
        {isOpen ? (
          <ChevronUp className="w-4 h-4" aria-hidden="true" />
        ) : (
          <ChevronDown className="w-4 h-4" aria-hidden="true" />
        )}
      </button>

      {isOpen && (
        <div className="mt-3 p-4 bg-lsc-cream/60 dark:bg-lsc-dark/60 border border-lsc-border dark:border-earth-700 rounded-xl">
          {isLoading && (
            <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60">Loading...</p>
          )}
          {error && (
            <p className="text-sm text-status-danger-600 dark:text-status-danger-400">{error}</p>
          )}
          {!isLoading && !error && branches.length === 0 && (
            <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60">No copy information available.</p>
          )}
          {!isLoading && !error && branches.length > 0 && (
            <table className="min-w-full text-sm text-left">
              <caption className="sr-only">Copy availability by branch</caption>
              <thead className="text-xs uppercase text-lsc-dark/70 dark:text-lsc-cream/70">
                <tr>
                  <th scope="col" className="px-3 py-2">Location</th>
                  <th scope="col" className="px-3 py-2">Copies</th>
                  <th scope="col" className="px-3 py-2">Status</th>
                  <th scope="col" className="px-3 py-2">Call number</th>
                </tr>
              </thead>
              <tbody>
                {branches.map((b) => (
                  <tr
                    key={b.branch_id ?? b.branch_name}
                    className="border-t border-lsc-border dark:border-earth-700"
                  >
                    <td className="px-3 py-2 font-medium text-lsc-dark dark:text-lsc-cream">
                      {b.branch_name}
                    </td>
                    <td className="px-3 py-2 text-lsc-dark/80 dark:text-lsc-cream/80">
                      {b.available}/{b.total_copies}
                    </td>
                    <td className="px-3 py-2">
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className={`w-2 h-2 rounded-full ${
                            b.available > 0
                              ? "bg-status-success-500"
                              : "bg-status-danger-500"
                          }`}
                          aria-hidden="true"
                        />
                        <span className="text-lsc-dark/80 dark:text-lsc-cream/80">
                          {b.available > 0 ? "Available" : "Checked out"}
                        </span>
                      </span>
                    </td>
                    <td className="px-3 py-2 text-lsc-dark/60 dark:text-lsc-cream/60 font-mono text-xs">
                      {b.call_number ?? "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  )
}
