import { Bookmark } from "lucide-react"
import type { Hold } from "../../../../api/api"

interface PatronHoldsTabProps {
  holds: Hold[]
}

export function PatronHoldsTab({ holds }: PatronHoldsTabProps) {
  if (!holds || holds.length === 0) {
    return (
      <div className="text-center py-12 text-brand-dark/70 dark:text-brand-cream/70">
        <Bookmark className="w-12 h-12 mx-auto mb-3 opacity-50" />
        <p>No active holds</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {holds.map((hold) => (
        <div
          key={hold.id}
          className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 border border-brand-border dark:border-earth-700"
        >
          <h4 className="font-medium text-brand-dark dark:text-brand-cream">{hold.item_title}</h4>
          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mt-1">
            Status: {hold.status} • Placed: {new Date(hold.placed_at).toLocaleDateString()}
          </p>
        </div>
      ))}
    </div>
  )
}
