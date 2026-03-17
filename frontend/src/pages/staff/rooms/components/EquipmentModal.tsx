import { useState } from "react"
import { Loader2 } from "lucide-react"
import type { StaffEquipment, StaffEquipmentCreate } from "../../../../api/staff-rooms-api"

interface EquipmentModalProps {
  equipment: StaffEquipment | null | undefined
  onClose: () => void
  onSave: (data: StaffEquipmentCreate) => void
  isLoading: boolean
}

export function EquipmentModal({
  equipment,
  onClose,
  onSave,
  isLoading,
}: EquipmentModalProps) {
  const [formData, setFormData] = useState<StaffEquipmentCreate>(() => ({
    name: equipment?.name || "",
    equipment_code: equipment?.equipment_code || "",
    description: equipment?.description || "",
    category: equipment?.category || "",
    ...(equipment?.room_id ? { room_id: equipment.room_id } : {}),
    is_active: equipment?.is_active ?? true,
    requires_checkout: equipment?.requires_checkout ?? false,
  }))

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSave(formData)
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-brand-white dark:bg-earth-800 rounded-xl max-w-md w-full">
        <div className="p-6 border-b border-brand-border dark:border-earth-700">
          <h2 className="text-xl font-semibold text-brand-dark dark:text-brand-cream">
            {equipment ? "Edit Equipment" : "Add Equipment"}
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
              Equipment Name *
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={e => setFormData(prev => ({ ...prev, name: e.target.value }))}
              required
              className="w-full px-3 py-2 rounded-lg border border-brand-border dark:border-earth-500 bg-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream"
              placeholder="e.g., Projector, Whiteboard"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
              Equipment Code *
            </label>
            <input
              type="text"
              value={formData.equipment_code}
              onChange={e => setFormData(prev => ({ ...prev, equipment_code: e.target.value }))}
              required
              className="w-full px-3 py-2 rounded-lg border border-brand-border dark:border-earth-500 bg-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream"
              placeholder="e.g., PROJ-001"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
              Category
            </label>
            <input
              type="text"
              value={formData.category}
              onChange={e => setFormData(prev => ({ ...prev, category: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border border-brand-border dark:border-earth-500 bg-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream"
              placeholder="e.g., AV Equipment"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={e => setFormData(prev => ({ ...prev, description: e.target.value }))}
              rows={2}
              className="w-full px-3 py-2 rounded-lg border border-brand-border dark:border-earth-500 bg-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream"
            />
          </div>

          <div className="flex gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.requires_checkout}
                onChange={e => setFormData(prev => ({ ...prev, requires_checkout: e.target.checked }))}
                className="w-4 h-4 rounded border-brand-border text-brand-accent focus:ring-brand-accent"
              />
              <span className="text-sm text-brand-dark dark:text-brand-cream">Requires Checkout</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.is_active}
                onChange={e => setFormData(prev => ({ ...prev, is_active: e.target.checked }))}
                className="w-4 h-4 rounded border-brand-border text-brand-accent focus:ring-brand-accent"
              />
              <span className="text-sm text-brand-dark dark:text-brand-cream">Active</span>
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-brand-dark dark:text-brand-cream hover:bg-brand-cream dark:hover:bg-earth-700 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="flex items-center gap-2 px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-lg disabled:opacity-50"
            >
              {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
              {equipment ? "Update" : "Create"}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
