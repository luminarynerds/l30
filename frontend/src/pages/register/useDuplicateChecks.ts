import { useEffect, useState } from 'react'
import { checkDuplicate } from '@/api/auth-api'

interface Options {
  email: string
  emailError: string | undefined
  phone: string
  phoneError: string | undefined
}

export function useDuplicateChecks({ email, emailError, phone, phoneError }: Options) {
  const [duplicateChecking, setDuplicateChecking] = useState(false)
  const [duplicateError, setDuplicateError] = useState<string | null>(null)

  // Email duplicate check (debounced)
  useEffect(() => {
    if (!email || emailError) {
      setDuplicateError(null)
      return
    }

    const timer = setTimeout(async () => {
      setDuplicateChecking(true)
      try {
        await checkDuplicate(email)
        setDuplicateError(null)
      } catch (err) {
        if (err instanceof Error) setDuplicateError(err.message)
      } finally {
        setDuplicateChecking(false)
      }
    }, 800)

    return () => clearTimeout(timer)
  }, [email, emailError])

  // Phone duplicate check (debounced, silent failure)
  useEffect(() => {
    if (!phone || phoneError) return

    const timer = setTimeout(async () => {
      try {
        await checkDuplicate(undefined, phone)
      } catch {
        // Phone duplicates are less critical, don't show error
      }
    }, 1000)

    return () => clearTimeout(timer)
  }, [phone, phoneError])

  return { duplicateChecking, duplicateError }
}
