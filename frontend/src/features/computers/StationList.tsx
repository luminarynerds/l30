import React, { useEffect } from 'react'
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/card'
import { useComputerSessions } from './useComputerSessions'

const STATUS_COLORS: Record<string, string> = {
  available: 'bg-green-100 text-green-800',
  in_use: 'bg-red-100 text-red-800',
  reserved: 'bg-yellow-100 text-yellow-800',
  maintenance: 'bg-gray-100 text-gray-800',
  offline: 'bg-gray-200 text-gray-600',
}

export function StationList() {
  const { stations, loading, fetchStations, startSession } = useComputerSessions()

  useEffect(() => { fetchStations() }, [fetchStations])

  if (loading) return <div className="animate-pulse h-48 bg-gray-100 rounded-lg" />

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Computer Stations</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid gap-3">
          {stations.map((station) => (
            <div key={station.id} className="flex justify-between items-center p-3 border rounded-lg">
              <div>
                <div className="font-medium">{station.name}</div>
                <div className="text-sm text-gray-500">{station.location} | {station.computer_type}</div>
                <div className="text-xs text-gray-400">Max: {station.max_session_minutes}min</div>
              </div>
              <div className="flex items-center gap-3">
                <span className={`px-2 py-1 rounded text-xs font-medium ${STATUS_COLORS[station.status] || 'bg-gray-100'}`}>
                  {station.status.replace('_', ' ')}
                </span>
                {station.status === 'available' && (
                  <button
                    onClick={() => startSession(station.id)}
                    className="px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700"
                  >
                    Start Session
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
