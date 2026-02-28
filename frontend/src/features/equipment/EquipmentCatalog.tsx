import React, { useEffect, useState } from 'react'
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/card'
import { useEquipmentLoans } from './useEquipmentLoans'

const EQUIPMENT_TYPES = ['laptop', 'hotspot', 'e_reader', 'tablet', 'projector', 'camera']

export function EquipmentCatalog() {
  const { equipment, loading, fetchEquipment, checkoutEquipment } = useEquipmentLoans()
  const [typeFilter, setTypeFilter] = useState<string>('')

  useEffect(() => { fetchEquipment(typeFilter || undefined) }, [fetchEquipment, typeFilter])

  if (loading) return <div className="animate-pulse h-48 bg-gray-100 rounded-lg" />

  return (
    <Card className="w-full">
      <CardHeader><CardTitle>Available Equipment</CardTitle></CardHeader>
      <CardContent>
        <div className="flex gap-2 mb-4 flex-wrap">
          <button onClick={() => setTypeFilter('')} className={`px-3 py-1 rounded text-sm ${!typeFilter ? 'bg-blue-600 text-white' : 'border'}`}>All</button>
          {EQUIPMENT_TYPES.map((t) => (
            <button key={t} onClick={() => setTypeFilter(t)} className={`px-3 py-1 rounded text-sm ${typeFilter === t ? 'bg-blue-600 text-white' : 'border'}`}>{t.replace('_', ' ')}</button>
          ))}
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {equipment.map((item) => (
            <div key={item.id} className="p-4 border rounded-lg">
              <div className="flex justify-between items-start">
                <div>
                  <div className="font-medium">{item.name}</div>
                  <div className="text-sm text-gray-500">{item.equipment_type.replace('_', ' ')} | {item.condition}</div>
                  {item.location && <div className="text-xs text-gray-400">{item.location}</div>}
                  <div className="text-xs text-gray-400 mt-1">Max: {item.max_checkout_days} days</div>
                </div>
                {item.status === 'available' && (
                  <button onClick={() => checkoutEquipment(item.id)} className="px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700">Check Out</button>
                )}
              </div>
            </div>
          ))}
        </div>
        {equipment.length === 0 && <p className="text-gray-500 text-center py-4">No equipment available</p>}
      </CardContent>
    </Card>
  )
}
