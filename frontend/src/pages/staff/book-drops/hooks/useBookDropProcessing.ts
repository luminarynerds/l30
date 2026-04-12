import * as Sentry from "@sentry/browser"
import { useState, useCallback } from "react"
import {
  listSessions,
  listActiveSessions,
  startCheckInSession,
  endSession,
  getSession,
  getSessionResults,
  checkInItem,
  CheckInSession,
  CheckInSessionSummary,
  CheckInResult,
} from "@/api/book-drop-api"
import toast from "react-hot-toast"
import { clean } from '@/lib/utils'

export interface SessionFormState {
  branch_location: string
  book_drop_id: number | undefined
  workstation_id: string
  backdate_to: string
}

export function useBookDropProcessing() {
  const [sessions, setSessions] = useState<CheckInSessionSummary[]>([])
  const [activeSessions, setActiveSessions] = useState<CheckInSession[]>([])
  const [currentSession, setCurrentSession] = useState<CheckInSession | null>(null)
  const [sessionResults, setSessionResults] = useState<CheckInResult[]>([])
  const [recentResults, setRecentResults] = useState<CheckInResult[]>([])
  const [barcodeInput, setBarcodeInput] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)

  const defaultSessionForm: SessionFormState = {
    branch_location: "",
    book_drop_id: undefined,
    workstation_id: "",
    backdate_to: "",
  }

  const [sessionForm, setSessionForm] = useState<SessionFormState>(defaultSessionForm)

  // Fetch sessions
  const fetchSessions = useCallback(async (token: string) => {
    setIsLoading(true)
    try {
      const [sessionList, active] = await Promise.all([
        listSessions(token, { limit: 50 }),
        listActiveSessions(token),
      ])
      setSessions(sessionList)
      setActiveSessions(active)
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Failed to load sessions")
    } finally {
      setIsLoading(false)
    }
  }, [])

  // Start session
  const handleStartSession = useCallback(
    async (token: string) => {
      if (!sessionForm.branch_location.trim()) {
        toast.error("Branch location is required")
        return false
      }
      setIsSaving(true)
      try {
        const session = await startCheckInSession(token, clean({
          branch_location: sessionForm.branch_location,
          book_drop_id: sessionForm.book_drop_id,
          ...(sessionForm.workstation_id ? { workstation_id: sessionForm.workstation_id } : {}),
          ...(sessionForm.backdate_to ? { backdate_to: sessionForm.backdate_to } : {}),
        }))
        toast.success(`Session ${session.session_code} started`)
        setCurrentSession(session)
        setSessionForm(defaultSessionForm)
        await fetchSessions(token)
        return true
      } catch (error: unknown) {
        toast.error(error instanceof Error ? error.message : "Failed to start session")
        return false
      } finally {
        setIsSaving(false)
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sessionForm, fetchSessions]
  )

  // End session
  const handleEndSession = useCallback(async (token: string, sessionId: number) => {
    try {
      await endSession(token, sessionId)
      toast.success("Session ended")
      if (currentSession?.id === sessionId) {
        setCurrentSession(null)
        setRecentResults([])
      }
      await fetchSessions(token)
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Failed to end session")
    }
  }, [currentSession, fetchSessions])

  // Select session
  const handleSelectSession = useCallback(async (token: string, session: CheckInSession) => {
    setCurrentSession(session)
    try {
      const results = await getSessionResults(token, session.id, { limit: 50 })
      setSessionResults(results)
      setRecentResults(results.slice(0, 10))
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
    }
  }, [])

  // Check in item
  const handleCheckIn = useCallback(
    async (e: React.FormEvent, token: string) => {
      e.preventDefault()
      if (!currentSession || !barcodeInput.trim()) return

      setIsProcessing(true)
      try {
        const result = await checkInItem(token, currentSession.id, {
          barcode: barcodeInput.trim(),
        })

        // Update recent results
        setRecentResults((prev) => [result, ...prev.slice(0, 9)])

        // Show appropriate toast
        if (result.status === "success") {
          toast.success(`Checked in: ${result.item_title || result.barcode}`)
        } else if (result.status === "hold_triggered") {
          toast.success(`Hold triggered for ${result.hold_patron_name}`, { icon: "📚" })
        } else if (result.status === "transit") {
          toast.success(`Transit to ${result.destination_branch}`, { icon: "🚚" })
        } else if (result.status === "exception") {
          toast.error(`Exception: ${result.exception_message}`)
        } else {
          toast.error(`Item not found: ${barcodeInput}`)
        }

        setBarcodeInput("")

        // Refresh session data
        const updatedSession = await getSession(token, currentSession.id)
        setCurrentSession(updatedSession)
      } catch (error: unknown) {
        toast.error(error instanceof Error ? error.message : "Check-in failed")
      } finally {
        setIsProcessing(false)
      }
    },
    [currentSession, barcodeInput]
  )

  return {
    // State
    sessions,
    activeSessions,
    currentSession,
    sessionResults,
    recentResults,
    barcodeInput,
    isLoading,
    isSaving,
    isProcessing,
    sessionForm,
    // State setters
    setCurrentSession,
    setRecentResults,
    setBarcodeInput,
    setSessionForm,
    // Handlers
    fetchSessions,
    handleStartSession,
    handleEndSession,
    handleSelectSession,
    handleCheckIn,
  }
}
