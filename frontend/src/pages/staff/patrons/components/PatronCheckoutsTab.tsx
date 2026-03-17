import { BookOpen } from "lucide-react"
import type { PatronCheckout } from "../../../../api/api"

interface PatronCheckoutsTabProps {
  checkouts: PatronCheckout[]
}

export function PatronCheckoutsTab({ checkouts }: PatronCheckoutsTabProps) {
  if (!checkouts || checkouts.length === 0) {
    return (
      <div className="text-center py-12 text-brand-dark/70 dark:text-brand-cream/70">
        <BookOpen className="w-12 h-12 mx-auto mb-3 opacity-50" />
        <p>No active checkouts</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {checkouts.map((checkout) => (
        <div
          key={checkout.id}
          className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 border border-brand-border dark:border-earth-700"
        >
          <h4 className="font-medium text-brand-dark dark:text-brand-cream">{checkout.item_title}</h4>
          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mt-1">
            Due: {new Date(checkout.due_date).toLocaleDateString()}
          </p>
        </div>
      ))}
    </div>
  )
}
