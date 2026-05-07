/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState } from "react"
import { staffCheckoutItem } from "@/api/api"
import toast from "react-hot-toast"
import { useTranslation } from "@/i18n"

interface UseCheckoutReturn {
  itemBarcode: string
  setItemBarcode: (barcode: string) => void
  isCheckingOut: boolean
  checkoutSuccess: boolean
  pendingBarcode: string
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  problemModal: any
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  setProblemModal: (problem: any) => void
  handleCheckout: (e: React.FormEvent, patronId: number, onComplete: (patronId: number) => void) => void
  handleRetryCheckout: (patronId: number, onComplete: (patronId: number) => void) => void
  clearProblemModal: () => void
}

export function useCheckout(token: string | null): UseCheckoutReturn {
  const { t } = useTranslation()
  const [itemBarcode, setItemBarcode] = useState("")
  const [isCheckingOut, setIsCheckingOut] = useState(false)
  const [checkoutSuccess, setCheckoutSuccess] = useState(false)
  const [pendingBarcode, setPendingBarcode] = useState("")
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [problemModal, setProblemModal] = useState<any>(null)

  const handleCheckout = async (e: React.FormEvent, patronId: number, onComplete: (patronId: number) => void) => {
    e.preventDefault()
    if (!token || !itemBarcode.trim()) return
    setIsCheckingOut(true)
    setCheckoutSuccess(false)
    setPendingBarcode(itemBarcode)
    try {
      await staffCheckoutItem(token, patronId, itemBarcode)
      toast.success(t('staffCirculation.itemCheckedOut'))
      setCheckoutSuccess(true)
      setTimeout(() => setCheckoutSuccess(false), 1500)
      setItemBarcode("")
      setPendingBarcode("")
      onComplete(patronId)
    } catch (err: unknown) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      if (err instanceof Error && (err as any).response) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const response = (err as any).response
        if (response.details && response.details[0]?.problem) {
          setProblemModal(response.details[0].problem)
          return
        }
      }
      toast.error(err instanceof Error ? err.message : t('staffCirculation.checkoutFailed'))
    } finally {
      setIsCheckingOut(false)
    }
  }

  const handleRetryCheckout = async (patronId: number, onComplete: (patronId: number) => void) => {
    if (!pendingBarcode) return
    setIsCheckingOut(true)
    try {
      await staffCheckoutItem(token!, patronId, pendingBarcode)
      toast.success(t('staffCirculation.itemCheckedOut'))
      setCheckoutSuccess(true)
      setTimeout(() => setCheckoutSuccess(false), 1500)
      setItemBarcode("")
      setPendingBarcode("")
      setProblemModal(null)
      onComplete(patronId)
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t('staffCirculation.checkoutFailed'))
    } finally {
      setIsCheckingOut(false)
    }
  }

  const clearProblemModal = () => {
    setProblemModal(null)
    setItemBarcode("")
    setPendingBarcode("")
  }

  return {
    itemBarcode,
    setItemBarcode,
    isCheckingOut,
    checkoutSuccess,
    pendingBarcode,
    problemModal,
    setProblemModal,
    handleCheckout,
    handleRetryCheckout,
    clearProblemModal,
  }
}
