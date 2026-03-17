import { useState, useCallback } from "react"
import {
  listExceptions,
  resolveException,
  CheckInException,
  ExceptionType,
} from "@/api/book-drop-api"
import toast from "react-hot-toast"
import { clean } from '@/lib/utils'

export interface UseBookDropExceptionsReturn {
  exceptions: CheckInException[]
  isLoading: boolean
  filter: ExceptionType | "all"
  page: number
  pageSize: number
  setFilter: (filter: ExceptionType | "all") => void
  setPage: (page: number) => void
  fetchExceptions: (token: string) => Promise<void>
  handleResolveException: (token: string, exceptionId: number, action: string) => Promise<boolean>
}

export function useBookDropExceptions(): UseBookDropExceptionsReturn {
  const [exceptions, setExceptions] = useState<CheckInException[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [filter, setFilter] = useState<ExceptionType | "all">("all")
  const [page, setPage] = useState(1)
  const pageSize = 20

  const fetchExceptions = useCallback(
    async (token: string) => {
      setIsLoading(true)
      try {
        const exceptionType = filter === "all" ? undefined : filter
        const exceptionsList = await listExceptions(token, clean({
          exception_type: exceptionType,
          resolved: false,
          limit: pageSize,
          offset: (page - 1) * pageSize,
        }))
        setExceptions(exceptionsList)
      } catch (error: unknown) {
        toast.error(error instanceof Error ? error.message : "Failed to load exceptions")
      } finally {
        setIsLoading(false)
      }
    },
    [filter, page, pageSize]
  )

  const handleResolveException = useCallback(
    async (token: string, exceptionId: number, action: string): Promise<boolean> => {
      if (!action.trim()) {
        toast.error("Please enter the action taken")
        return false
      }

      try {
        await resolveException(token, exceptionId, { action_taken: action })
        toast.success("Exception resolved")
        await fetchExceptions(token)
        return true
      } catch (error: unknown) {
        toast.error(error instanceof Error ? error.message : "Failed to resolve exception")
        return false
      }
    },
    [fetchExceptions]
  )

  return {
    exceptions,
    isLoading,
    filter,
    page,
    pageSize,
    setFilter,
    setPage,
    fetchExceptions,
    handleResolveException,
  }
}
