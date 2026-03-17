import {
  Filter, Loader2, AlertTriangle, Wrench,
} from "lucide-react"
import type { DamagedItemRecord } from "../../api/staff-api"
import { getDamagedStatusColor, getSeverityColor } from "../../utils/status-colors"
import { formatStatus, formatDate, formatCurrency } from "../../utils/format-utils"
import { useTranslation } from '@/i18n'

interface DamagedItemsTabProps {
  damagedItemsData: { items: DamagedItemRecord[]; total: number } | undefined
  damagedLoading: boolean
  damagedStatusFilter: string
  setDamagedStatusFilter: (v: string) => void
  setSelectedDamagedItem: (item: DamagedItemRecord) => void
  setShowMendingModal: (v: boolean) => void
}

export function DamagedItemsTab({
  damagedItemsData,
  damagedLoading,
  damagedStatusFilter,
  setDamagedStatusFilter,
  setSelectedDamagedItem,
  setShowMendingModal,
}: DamagedItemsTabProps): React.ReactElement {
  const { t } = useTranslation()
  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap gap-4 items-center bg-brand-white dark:bg-earth-800 rounded-xl p-4 border border-brand-border dark:border-earth-700">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-brand-dark/70 dark:text-brand-cream/70" />
          <span className="text-sm font-medium text-brand-dark dark:text-brand-cream">Filters:</span>
        </div>
        <select
          value={damagedStatusFilter}
          onChange={(e) => setDamagedStatusFilter(e.target.value)}
          className="px-3 py-1.5 text-sm border border-brand-border dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream"
        >
          <option value="">All Statuses</option>
          <option value="reported">Reported</option>
          <option value="assessing">Assessing</option>
          <option value="in_mending">In Mending</option>
          <option value="repaired">Repaired</option>
          <option value="withdrawn">Withdrawn</option>
        </select>
      </div>

      {/* Damaged Items Table */}
      <div className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 overflow-hidden">
        {damagedLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-6 h-6 motion-safe:animate-spin text-brand-accent" />
          </div>
        ) : damagedItemsData?.items && damagedItemsData.items.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-brand-cream/50 dark:bg-earth-700/50">
                <tr className="text-left text-sm text-brand-dark/70 dark:text-brand-cream/80">
                  <th className="px-4 py-3 font-medium">Item</th>
                  <th className="px-4 py-3 font-medium">Patron</th>
                  <th className="px-4 py-3 font-medium">Severity</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Damage Types</th>
                  <th className="px-4 py-3 font-medium">Est. Repair</th>
                  <th className="px-4 py-3 font-medium">Reported</th>
                  <th className="px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border dark:divide-earth-700">
                {damagedItemsData.items.map((item) => (
                  <tr key={item.id} className="hover:bg-brand-cream/30 dark:hover:bg-earth-700/30 transition-colors">
                    <td className="px-4 py-3">
                      <div className="font-medium text-brand-dark dark:text-brand-cream truncate max-w-xs">
                        {item.item_title || `Item #${item.item_copy_id}`}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-brand-dark/80 dark:text-brand-cream/80">
                      {item.patron_name || "-"}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${getSeverityColor(item.severity)}`}>
                        {formatStatus(item.severity)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${getDamagedStatusColor(item.status)}`}>
                        {formatStatus(item.status)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-brand-dark/80 dark:text-brand-cream/80">
                      {item.damage_types?.join(", ") || "-"}
                    </td>
                    <td className="px-4 py-3 text-sm font-medium text-brand-dark dark:text-brand-cream">
                      {formatCurrency(item.estimated_repair_cost)}
                    </td>
                    <td className="px-4 py-3 text-sm text-brand-dark/80 dark:text-brand-cream/80">
                      {formatDate(item.reported_at)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {(item.status === "reported" || item.status === "assessing") && (
                          <button
                            onClick={() => { setSelectedDamagedItem(item); setShowMendingModal(true) }}
                            className="p-1.5 text-purple-600 hover:bg-purple-100 dark:bg-purple-900/30 dark:hover:bg-purple-900/30 rounded-lg transition-colors"
                            title="Send to Mending"
                          >
                            <Wrench className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-12 text-brand-dark/70 dark:text-brand-cream/80">
            <AlertTriangle className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>{t('components.staffLostDamaged.damagedItemsTab.noDamagedItemsFound')}</p>
          </div>
        )}
      </div>
      {damagedItemsData && (
        <div className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
          Showing {damagedItemsData.items.length} of {damagedItemsData.total} items
        </div>
      )}
    </div>
  )
}
