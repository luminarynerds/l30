import React, { useEffect, useState } from 'react'
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/card'
import { useEquipmentLoans } from './useEquipmentLoans'

const EQUIPMENT_TYPES = ['laptop', 'hotspot', 'e_reader', 'tablet', 'projector', 'camera']

export function EquipmentCatalog() {
  const { equipment, loading, fetchEquipment, checkoutEquipment } = useEquipmentLoans()
  const [typeFilter, setTypeFilter] = useState<string>('')

  useEffect(() => { fetchEquipment(typeFilter || undefined) }, [fetchEquipment, typeFilter])

  if (loading) return <div className="animate-pulse h-48 bg-earth-100 dark:bg-earth-800 rounded-lg" />

  return (
    <Card className="w-full">
      <CardHeader><CardTitle>Available Equipment</CardTitle></CardHeader>
      <CardContent>
        <div className="flex gap-2 mb-4 flex-wrap">
          <button onClick={() => setTypeFilter('')} className={`px-3 py-1 rounded text-sm ${!typeFilter ? 'bg-brand-accent text-white' : 'border border-earth-200 dark:border-earth-700 text-earth-700 dark:text-earth-200'}`}>All</button>
          {EQUIPMENT_TYPES.map((t) => (
            <button key={t} onClick={() => setTypeFilter(t)} className={`px-3 py-1 rounded text-sm ${typeFilter === t ? 'bg-brand-accent text-white' : 'border'}`}>{t.replace('_', ' ')}</button>
          ))}
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {equipment.map((item) => (
            <div key={item.id} className="p-4 border border-earth-200 dark:border-earth-700 rounded-lg">
              <div className="flex justify-between items-start">
                <div>
                  <div className="font-medium text-earth-900 dark:text-earth-50">{item.name}</div>
                  <div className="text-sm text-earth-600 dark:text-earth-300">{item.equipment_type.replace('_', ' ')} | {item.condition}</div>
                  {item.location && <div className="text-xs text-earth-500 dark:text-earth-400">{item.location}</div>}
                  <div className="text-xs text-earth-500 dark:text-earth-400 mt-1">Max: {item.max_checkout_days} days</div>
                </div>
                {item.status === 'available' && (
                  <button onClick={() => checkoutEquipment(item.id)} className="px-3 py-1 bg-brand-accent text-white text-sm rounded hover:bg-brand-accent/90">Check Out</button>
                )}
              </div>
            </div>
          ))}
        </div>
        {equipment.length === 0 && <p className="text-earth-600 dark:text-earth-300 text-center py-4">No equipment available</p>}
      </CardContent>
    </Card>
  )
}
