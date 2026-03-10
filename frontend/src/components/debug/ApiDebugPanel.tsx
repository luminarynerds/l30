/**
 * API Debug Panel Component
 *
 * Shows API connectivity, authentication status, and recent requests
 * Only visible in development mode with debug flag enabled
 */

import React, { useState, useEffect } from 'react'
import { AlertCircle, CheckCircle, Clock, Settings, X, RefreshCw } from 'lucide-react'
import {
  checkApiHealth,
  checkAuthStatus,
  testListsApiCall,
  isDebugEnabled,
  runFullDiagnostics,
} from '@/lib/debug-utils'

interface ApiStatus {
  apiBase: string
  isConnected: boolean
  error?: string
}

interface AuthStatus {
  hasToken: boolean
  tokenPreview?: string
  tokenExpiry?: number
  isValid: boolean
}

export const ApiDebugPanel: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false)
  const [apiStatus, setApiStatus] = useState<ApiStatus | null>(null)
  const [authStatus, setAuthStatus] = useState<AuthStatus | null>(null)
  const [isChecking, setIsChecking] = useState(false)
  const [lastUpdate, setLastUpdate] = useState<string | null>(null)

  // Only show in development and when debug mode is enabled
  if (!import.meta.env.DEV || !isDebugEnabled()) {
    return null
  }

  const updateStatus = async () => {
    setIsChecking(true)
    try {
      const api = await checkApiHealth()
      setApiStatus(api)
      setAuthStatus(checkAuthStatus())
      setLastUpdate(new Date().toLocaleTimeString())
    } finally {
      setIsChecking(false)
    }
  }

  useEffect(() => {
    updateStatus()
  }, [])

  const handleTestApi = async () => {
    setIsChecking(true)
    try {
      const result = await testListsApiCall()
      console.log('Lists API test result:', result)
    } finally {
      setIsChecking(false)
    }
  }

  const handleRunDiagnostics = async () => {
    setIsChecking(true)
    try {
      const diagnostics = await runFullDiagnostics()
      console.table(diagnostics)
      alert('Diagnostics complete. Check console for details.')
    } finally {
      setIsChecking(false)
    }
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 font-mono text-sm">
      {isOpen ? (
        <div className="bg-lsc-dark/95 dark:bg-earth-900/95 text-lsc-cream border border-lsc-orange rounded-lg shadow-lg max-w-md">
          {/* Header */}
          <div className="flex items-center justify-between p-3 border-b border-lsc-orange/30">
            <h3 className="font-bold text-lsc-orange flex items-center gap-2">
              <Settings className="w-4 h-4" />
              API Debug Panel
            </h3>
            <button
              onClick={() => setIsOpen(false)}
              className="text-lsc-cream/70 hover:text-lsc-cream transition-colors"
              aria-label="Close debug panel"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Content */}
          <div className="p-3 space-y-3 max-h-96 overflow-y-auto">
            {/* API Status */}
            {apiStatus && (
              <div className="space-y-2">
                <h4 className="text-lsc-orange font-semibold">API Status</h4>
                <div className="bg-earth-800/50 p-2 rounded space-y-1 text-xs">
                  <div className="flex items-center gap-2">
                    {apiStatus.isConnected ? (
                      <CheckCircle className="w-4 h-4 text-green-400" aria-hidden="true" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-red-400" aria-hidden="true" />
                    )}
                    <span>{apiStatus.isConnected ? 'Connected' : 'Disconnected'}</span>
                  </div>
                  <div className="text-lsc-cream/70">Base URL: {apiStatus.apiBase}</div>
                  {apiStatus.error && <div className="text-red-300">Error: {apiStatus.error}</div>}
                </div>
              </div>
            )}

            {/* Auth Status */}
            {authStatus && (
              <div className="space-y-2">
                <h4 className="text-lsc-orange font-semibold">Auth Status</h4>
                <div className="bg-earth-800/50 p-2 rounded space-y-1 text-xs">
                  <div className="flex items-center gap-2">
                    {authStatus.isValid ? (
                      <CheckCircle className="w-4 h-4 text-green-400" aria-hidden="true" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-red-400" aria-hidden="true" />
                    )}
                    <span>{authStatus.isValid ? 'Valid' : authStatus.hasToken ? 'Expired' : 'No Token'}</span>
                  </div>
                  {authStatus.tokenPreview && (
                    <div className="text-lsc-cream/70">Token: {authStatus.tokenPreview}</div>
                  )}
                  {authStatus.tokenExpiry && (
                    <div className="text-lsc-cream/70 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      Expires: {new Date(authStatus.tokenExpiry).toLocaleString()}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Last Update */}
            {lastUpdate && (
              <div className="text-xs text-lsc-cream/60">Last checked: {lastUpdate}</div>
            )}
          </div>

          {/* Actions */}
          <div className="p-3 border-t border-lsc-orange/30 space-y-2">
            <button
              onClick={updateStatus}
              disabled={isChecking}
              className="w-full px-3 py-2 bg-lsc-orange/20 text-lsc-orange hover:bg-lsc-orange/30 rounded text-xs font-semibold disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
            >
              <RefreshCw className={`w-3 h-3 ${isChecking ? 'animate-spin' : ''}`} aria-hidden="true" />
              Refresh Status
            </button>
            <button
              onClick={handleTestApi}
              disabled={isChecking}
              className="w-full px-3 py-2 bg-earth-500/20 text-earth-300 hover:bg-lsc-orange/80/30 rounded text-xs font-semibold disabled:opacity-50 transition-colors"
            >
              Test Lists API
            </button>
            <button
              onClick={handleRunDiagnostics}
              disabled={isChecking}
              className="w-full px-3 py-2 bg-purple-500/20 text-purple-300 hover:bg-purple-500/30 rounded text-xs font-semibold disabled:opacity-50 transition-colors"
            >
              Run Diagnostics
            </button>
          </div>
        </div>
      ) : (
        /* Collapsed Button */
        <button
          onClick={() => setIsOpen(true)}
          className="bg-lsc-orange text-white px-3 py-2 rounded-lg shadow-lg hover:bg-lsc-orange/90 transition-colors flex items-center gap-2 font-semibold text-sm"
          aria-label="Open debug panel"
        >
          <Settings className="w-4 h-4" />
          Debug
        </button>
      )}
    </div>
  )
}
