import React, { useEffect, useState } from 'react'
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/card'
import { useComputerSessions } from './useComputerSessions'

export function ActiveSession() {
  const { currentSession, loading, fetchCurrentSession, extendSession, endSession } = useComputerSessions()
  const [timeLeft, setTimeLeft] = useState<string>('')

  useEffect(() => { fetchCurrentSession() }, [fetchCurrentSession])

  useEffect(() => {
    if (!currentSession) return
    const timer = setInterval(() => {
      const end = new Date(currentSession.extended_until || currentSession.reserved_end_time)
      const now = new Date()
      const diff = end.getTime() - now.getTime()
      if (diff <= 0) {
        setTimeLeft('Expired')
      } else {
        const mins = Math.floor(diff / 60000)
        const secs = Math.floor((diff % 60000) / 1000)
        setTimeLeft(`${mins}:${secs.toString().padStart(2, '0')}`)
      }
    }, 1000)
    return () => clearInterval(timer)
  }, [currentSession])

  if (loading) return <div className="animate-pulse h-24 bg-earth-100 dark:bg-earth-800 rounded-lg" />
  if (!currentSession) return null

  const isLowTime = (() => {
    const end = new Date(currentSession.extended_until || currentSession.reserved_end_time)
    return (end.getTime() - Date.now()) < 5 * 60000
  })()

  return (
    <Card className={`w-full ${isLowTime ? 'border-amber-400' : ''}`}>
      <CardHeader>
        <CardTitle>Active Session</CardTitle>
      </CardHeader>
      <CardContent>
        <div className={`text-3xl font-mono font-bold mb-3 ${isLowTime ? 'text-amber-600 dark:text-amber-400' : 'text-earth-900 dark:text-earth-50'}`}>
          {timeLeft}
        </div>
        {isLowTime && (
          <div className="text-sm text-amber-600 dark:text-amber-400 mb-3">Session ending soon!</div>
        )}
        <div className="text-sm text-earth-600 dark:text-earth-300 mb-4">
          Extensions used: {currentSession.extensions_used}
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => extendSession(30)}
            className="px-4 py-2 bg-brand-accent text-white rounded hover:bg-brand-accent/90"
          >
            Extend 30 min
          </button>
          <button
            onClick={endSession}
            className="px-4 py-2 border border-red-300 dark:border-red-700 text-red-600 dark:text-red-400 rounded hover:bg-red-50 dark:hover:bg-red-900/20"
          >
            End Session
          </button>
        </div>
      </CardContent>
    </Card>
  )
}
