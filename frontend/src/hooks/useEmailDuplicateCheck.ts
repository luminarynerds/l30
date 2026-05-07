/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useEffect, useState } from 'react'
import { checkDuplicate } from '@/api/auth-api'

interface UseEmailDuplicateCheckArgs {
  email: string
  phone: string
  emailFieldError?: string | undefined
  phoneFieldError?: string | undefined
  emailDebounceMs?: number
  phoneDebounceMs?: number
}

interface UseEmailDuplicateCheckResult {
  duplicateError: string | null
  duplicateChecking: boolean
}

export function useEmailDuplicateCheck({
  email,
  phone,
  emailFieldError,
  phoneFieldError,
  emailDebounceMs = 800,
  phoneDebounceMs = 1000,
}: UseEmailDuplicateCheckArgs): UseEmailDuplicateCheckResult {
  const [duplicateError, setDuplicateError] = useState<string | null>(null)
  const [duplicateChecking, setDuplicateChecking] = useState(false)

  useEffect(() => {
    if (!email || emailFieldError) {
      setDuplicateError(null)
      return
    }

    const timer = setTimeout(async () => {
      setDuplicateChecking(true)
      try {
        await checkDuplicate(email)
        setDuplicateError(null)
      } catch (err) {
        if (err instanceof Error) {
          setDuplicateError(err.message)
        }
      } finally {
        setDuplicateChecking(false)
      }
    }, emailDebounceMs)

    return () => clearTimeout(timer)
  }, [email, emailFieldError, emailDebounceMs])

  useEffect(() => {
    if (!phone || phoneFieldError) {
      return
    }

    const timer = setTimeout(async () => {
      try {
        await checkDuplicate(undefined, phone)
      } catch {
        // Phone duplicates are less critical, don't show error
      }
    }, phoneDebounceMs)

    return () => clearTimeout(timer)
  }, [phone, phoneFieldError, phoneDebounceMs])

  return { duplicateError, duplicateChecking }
}
