import { UserX } from "lucide-react"

interface EstateManagementPanelProps {
  patronId: number
  isDeceased: boolean
}

export function EstateManagementPanel({ patronId, isDeceased }: EstateManagementPanelProps) {
  if (!isDeceased) return null

  return (
    <div className="bg-earth-50 dark:bg-earth-800/50 rounded-xl p-6">
      <div className="flex items-center gap-3 mb-4">
        <UserX className="w-5 h-5 text-earth-600 dark:text-earth-400" />
        <h3 className="font-medium text-lsc-dark dark:text-lsc-cream">Estate Management</h3>
      </div>
      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
        Patron ID: {patronId} - Estate management features available
      </p>
    </div>
  )
}
