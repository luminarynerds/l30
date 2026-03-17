import React, { useState } from 'react'
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/card'
import { useComputerSessions } from './useComputerSessions'

export function ComputerKiosk() {
  const { startSession } = useComputerSessions()
  const [computerId, setComputerId] = useState('')
  const [duration, setDuration] = useState(60)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleLogin = async () => {
    if (!computerId) return
    setLoading(true)
    setError(null)
    try {
      await startSession(parseInt(computerId), duration)
    } catch (err: any) {
      setError(err.message || 'Failed to start session')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle className="text-center">Computer Login</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">Computer ID</label>
          <input
            type="text"
            value={computerId}
            onChange={(e) => setComputerId(e.target.value)}
            placeholder="Enter computer number"
            className="w-full p-3 border border-brand-border dark:border-earth-600 rounded-lg text-lg text-center"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Session Duration</label>
          <select value={duration} onChange={(e) => setDuration(parseInt(e.target.value))} className="w-full p-3 border border-brand-border dark:border-earth-600 rounded-lg">
            <option value={30}>30 minutes</option>
            <option value={60}>1 hour</option>
            <option value={120}>2 hours</option>
          </select>
        </div>
        {error && <div className="text-red-600 text-sm">{error}</div>}
        <button
          onClick={handleLogin}
          disabled={loading || !computerId}
          className="w-full py-3 bg-brand-accent text-white rounded-lg text-lg hover:bg-brand-accent/90 disabled:opacity-50"
        >
          {loading ? 'Starting...' : 'Start Session'}
        </button>
      </CardContent>
    </Card>
  )
}
