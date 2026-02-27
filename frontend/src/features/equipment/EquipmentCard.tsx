import React from 'react'
import type { EquipmentItem } from './useEquipmentLoans'

interface Props {
  item: EquipmentItem
  onCheckout: (id: number) => void
}

const CONDITION_COLORS: Record<string, string> = {
  excellent: 'text-green-600',
  good: 'text-blue-600',
  fair: 'text-yellow-600',
  poor: 'text-red-600',
}

export function EquipmentCard({ item, onCheckout }: Props) {
  return (
    <div className="p-4 border rounded-lg hover:shadow-md transition-shadow">
      <div className="flex gap-4">
        {item.image_url ? (
          <img src={item.image_url} alt={item.name} className="w-20 h-20 object-cover rounded" />
        ) : (
          <div className="w-20 h-20 bg-gray-100 rounded flex items-center justify-center text-gray-400 text-xs">No image</div>
        )}
        <div className="flex-1 min-w-0">
          <div className="font-medium truncate">{item.name}</div>
          <div className="text-sm text-gray-500 capitalize">{item.equipment_type.replace('_', ' ')}</div>
          <div className={`text-xs ${CONDITION_COLORS[item.condition] || 'text-gray-500'}`}>Condition: {item.condition}</div>
          {item.location && <div className="text-xs text-gray-400">{item.location}</div>}
          {item.description && <div className="text-xs text-gray-400 mt-1 line-clamp-2">{item.description}</div>}
        </div>
      </div>
      <div className="flex justify-between items-center mt-3 pt-3 border-t">
        <div className="text-xs text-gray-500">
          Max checkout: {item.max_checkout_days} days
          {item.requires_agreement && <span className="ml-2 text-yellow-600">Agreement required</span>}
        </div>
        {item.status === 'available' ? (
          <button onClick={() => onCheckout(item.id)} className="px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700">
            Check Out
          </button>
        ) : (
          <span className="px-2 py-0.5 bg-gray-100 text-gray-500 text-xs rounded">{item.status}</span>
        )}
      </div>
    </div>
  )
}
