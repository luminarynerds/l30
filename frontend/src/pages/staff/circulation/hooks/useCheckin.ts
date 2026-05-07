/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState } from "react"
import { staffCheckinItem } from "@/api/api"
import toast from "react-hot-toast"
import { useTranslation } from "@/i18n"

interface UseCheckinReturn {
  checkinBarcode: string
  setCheckinBarcode: (barcode: string) => void
  isCheckingIn: boolean
  checkinSuccess: boolean
  handleCheckin: (e: React.FormEvent, onComplete?: () => void) => void
}

export function useCheckin(token: string | null): UseCheckinReturn {
  const { t } = useTranslation()
  const [checkinBarcode, setCheckinBarcode] = useState("")
  const [isCheckingIn, setIsCheckingIn] = useState(false)
  const [checkinSuccess, setCheckinSuccess] = useState(false)

  const handleCheckin = async (e: React.FormEvent, onComplete?: () => void) => {
    e.preventDefault()
    if (!token || !checkinBarcode.trim()) return
    setIsCheckingIn(true)
    setCheckinSuccess(false)
    try {
      const result = await staffCheckinItem(token, checkinBarcode)
      toast.success(result.message || t('staffCirculation.itemCheckedIn'))
      setCheckinSuccess(true)
      setTimeout(() => setCheckinSuccess(false), 1500)
      setCheckinBarcode("")
      if (onComplete) onComplete()
    } catch (err: unknown) { toast.error(err instanceof Error ? err.message : t('staffCirculation.checkinFailed')) } finally { setIsCheckingIn(false) }
  }

  return {
    checkinBarcode,
    setCheckinBarcode,
    isCheckingIn,
    checkinSuccess,
    handleCheckin,
  }
}
