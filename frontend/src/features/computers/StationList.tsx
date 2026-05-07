/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useEffect } from 'react'
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/card'
import { useComputerSessions } from './useComputerSessions'

const STATUS_COLORS: Record<string, string> = {
  available: 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300',
  in_use: 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300',
  reserved: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300',
  maintenance: 'bg-earth-100 dark:bg-earth-700 text-earth-800 dark:text-earth-200',
  offline: 'bg-earth-200 dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70',
}

export function StationList() {
  const { stations, loading, fetchStations, startSession } = useComputerSessions()

  useEffect(() => { fetchStations() }, [fetchStations])

  if (loading) return <div className="motion-safe:animate-pulse h-48 bg-earth-100 dark:bg-earth-800 rounded-lg" />

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Computer Stations</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid gap-3">
          {stations.map((station) => (
            <div key={station.id} className="flex justify-between items-center p-3 border border-lsc-border dark:border-earth-700 rounded-lg">
              <div>
                <div className="font-medium text-lsc-dark dark:text-lsc-cream">{station.name}</div>
                <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{station.location} | {station.computer_type}</div>
                <div className="text-xs text-earth-600 dark:text-earth-400">Max: {station.max_session_minutes}min</div>
              </div>
              <div className="flex items-center gap-3">
                <span className={`px-2 py-1 rounded text-xs font-medium ${STATUS_COLORS[station.status] || 'bg-earth-100 dark:bg-earth-700'}`}>
                  {station.status.replace('_', ' ')}
                </span>
                {station.status === 'available' && (
                  <button
                    onClick={() => startSession(station.id)}
                    className="px-3 py-1 bg-lsc-orange text-white text-sm rounded hover:bg-lsc-orange/90"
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
