import React from 'react'
import type { EquipmentItem } from './useEquipmentLoans'

interface Props {
  item: EquipmentItem
  onCheckout: (id: number) => void
}

const CONDITION_COLORS: Record<string, string> = {
  excellent: 'text-green-600 dark:text-green-400',
  good: 'text-brand-accent dark:text-brand-accent-light',
  fair: 'text-yellow-600 dark:text-yellow-400',
  poor: 'text-red-600 dark:text-red-400',
}

export function EquipmentCard({ item, onCheckout }: Props) {
  return (
    <div className="p-4 border border-earth-200 dark:border-earth-700 rounded-lg hover:shadow-md transition-shadow">
      <div className="flex gap-4">
        {item.image_url ? (
          <img src={item.image_url} alt={item.name} className="w-20 h-20 object-cover rounded" />
        ) : (
          <div className="w-20 h-20 bg-earth-100 dark:bg-earth-800 rounded flex items-center justify-center text-earth-500 dark:text-earth-400 text-xs">No image</div>
        )}
        <div className="flex-1 min-w-0">
          <div className="font-medium truncate text-earth-900 dark:text-earth-50">{item.name}</div>
          <div className="text-sm text-earth-600 dark:text-earth-300 capitalize">{item.equipment_type.replace('_', ' ')}</div>
          <div className={`text-xs ${CONDITION_COLORS[item.condition] || 'text-earth-500 dark:text-earth-400'}`}>Condition: {item.condition}</div>
          {item.location && <div className="text-xs text-earth-500 dark:text-earth-400">{item.location}</div>}
          {item.description && <div className="text-xs text-earth-500 dark:text-earth-400 mt-1 line-clamp-2">{item.description}</div>}
        </div>
      </div>
      <div className="flex justify-between items-center mt-3 pt-3 border-t border-earth-200 dark:border-earth-700">
        <div className="text-xs text-earth-500 dark:text-earth-400">
          Max checkout: {item.max_checkout_days} days
          {item.requires_agreement && <span className="ml-2 text-yellow-600 dark:text-yellow-400">Agreement required</span>}
        </div>
        {item.status === 'available' ? (
          <button onClick={() => onCheckout(item.id)} className="px-3 py-1 bg-brand-accent text-white text-sm rounded hover:bg-brand-accent/90">
            Check Out
          </button>
        ) : (
          <span className="px-2 py-0.5 bg-earth-100 dark:bg-earth-700 text-earth-600 dark:text-earth-300 text-xs rounded">{item.status}</span>
        )}
      </div>
    </div>
  )
}
