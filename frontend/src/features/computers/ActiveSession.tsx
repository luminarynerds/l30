/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useEffect, useState } from 'react'
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/card'
import { useComputerSessions } from './useComputerSessions'

export function ActiveSession() {
  const { currentSession, loading, fetchCurrentSession, extendSession, endSession } = useComputerSessions()
  const [timeLeft, setTimeLeft] = useState<string>('')
  const [isLowTime, setIsLowTime] = useState(false)

  useEffect(() => { fetchCurrentSession() }, [fetchCurrentSession])

  useEffect(() => {
    if (!currentSession) return
    const update = () => {
      const end = new Date(currentSession.extended_until || currentSession.reserved_end_time)
      const diff = end.getTime() - Date.now()
      setIsLowTime(diff < 5 * 60000)
      if (diff <= 0) {
        setTimeLeft('Expired')
      } else {
        const mins = Math.floor(diff / 60000)
        const secs = Math.floor((diff % 60000) / 1000)
        setTimeLeft(`${mins}:${secs.toString().padStart(2, '0')}`)
      }
    }
    update()
    const timer = setInterval(update, 1000)
    return () => clearInterval(timer)
  }, [currentSession])

  if (loading) return <div className="motion-safe:animate-pulse h-24 bg-earth-100 dark:bg-earth-800 rounded-lg" />
  if (!currentSession) return null

  return (
    <Card className={`w-full ${isLowTime ? 'border-status-warning-400' : ''}`}>
      <CardHeader>
        <CardTitle>Active Session</CardTitle>
      </CardHeader>
      <CardContent>
        <div className={`text-3xl font-mono font-bold mb-3 ${isLowTime ? 'text-status-warning-600 dark:text-status-warning-400' : 'text-lsc-dark dark:text-lsc-cream'}`}>
          {timeLeft}
        </div>
        {isLowTime && (
          <div className="text-sm text-status-warning-600 dark:text-status-warning-400 mb-3">Session ending soon!</div>
        )}
        <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
          Extensions used: {currentSession.extensions_used}
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => extendSession(30)}
            className="px-4 py-2 bg-lsc-rose text-white rounded hover:bg-lsc-rose/90"
          >
            Extend 30 min
          </button>
          <button
            onClick={endSession}
            className="px-4 py-2 border border-status-danger-300 dark:border-status-danger-700 text-status-danger-600 dark:text-status-danger-400 rounded hover:bg-status-danger-50 dark:hover:bg-status-danger-900/20"
          >
            End Session
          </button>
        </div>
      </CardContent>
    </Card>
  )
}
