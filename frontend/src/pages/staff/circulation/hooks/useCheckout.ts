/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState } from "react"
import { staffCheckoutItem } from "@/api/api"
import { staffCheckItemHolds } from "@/api/staff-api/circulation"
import type { ItemHoldsCheckResponse } from "@/api/staff-api/circulation"
import toast from "react-hot-toast"
import { useTranslation } from "@/i18n"

export interface HoldAlert {
  itemId: number
  itemTitle: string
  totalHolds: number
  nextHoldPatronId: number
  nextHoldPatronName: string
  nextHoldId: number
}

interface UseCheckoutReturn {
  itemBarcode: string
  setItemBarcode: (barcode: string) => void
  isCheckingOut: boolean
  isCheckingHolds: boolean
  checkoutSuccess: boolean
  pendingBarcode: string
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  problemModal: any
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  setProblemModal: (problem: any) => void
  handleCheckout: (e: React.FormEvent, patronId: number, onComplete: (patronId: number) => void) => void
  handleRetryCheckout: (patronId: number, onComplete: (patronId: number) => void) => void
  clearProblemModal: () => void
  holdAlert: HoldAlert | null
  proceedWithCheckout: (patronId: number, onComplete: (patronId: number) => void) => void
  fulfillHold: (onComplete: (patronId: number) => void) => void
  dismissHoldAlert: () => void
}

export function useCheckout(token: string | null): UseCheckoutReturn {
  const { t } = useTranslation()
  const [itemBarcode, setItemBarcode] = useState("")
  const [isCheckingOut, setIsCheckingOut] = useState(false)
  const [isCheckingHolds, setIsCheckingHolds] = useState(false)
  const [checkoutSuccess, setCheckoutSuccess] = useState(false)
  const [pendingBarcode, setPendingBarcode] = useState("")
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [problemModal, setProblemModal] = useState<any>(null)
  const [holdAlert, setHoldAlert] = useState<HoldAlert | null>(null)

  const doCheckout = async (patronId: number, barcode: string, onComplete: (patronId: number) => void) => {
    setIsCheckingOut(true)
    setCheckoutSuccess(false)
    try {
      await staffCheckoutItem(token!, patronId, barcode)
      toast.success(t('staffCirculation.itemCheckedOut'))
      setCheckoutSuccess(true)
      setTimeout(() => setCheckoutSuccess(false), 1500)
      setItemBarcode("")
      setPendingBarcode("")
      setHoldAlert(null)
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

  const handleCheckout = async (e: React.FormEvent, patronId: number, onComplete: (patronId: number) => void) => {
    e.preventDefault()
    if (!token || !itemBarcode.trim()) return

    setPendingBarcode(itemBarcode)

    // Check for holds before proceeding
    setIsCheckingHolds(true)
    try {
      const holdsData: ItemHoldsCheckResponse = await staffCheckItemHolds(token, itemBarcode)
      if (holdsData.total_holds > 0) {
        const nextHold = holdsData.holds[0]
        // If the next hold is for this patron, just proceed normally (fulfills their own hold)
        if (nextHold.patron_id === patronId) {
          setIsCheckingHolds(false)
          await doCheckout(patronId, itemBarcode, onComplete)
          return
        }
        setHoldAlert({
          itemId: holdsData.item_id,
          itemTitle: holdsData.item_title,
          totalHolds: holdsData.total_holds,
          nextHoldPatronId: nextHold.patron_id,
          nextHoldPatronName: nextHold.patron_name,
          nextHoldId: nextHold.hold_id,
        })
        setIsCheckingHolds(false)
        return
      }
    } catch {
      // If hold check fails (e.g. 404), proceed with checkout anyway
    } finally {
      setIsCheckingHolds(false)
    }

    // No holds -- proceed normally
    await doCheckout(patronId, itemBarcode, onComplete)
  }

  const proceedWithCheckout = async (patronId: number, onComplete: (patronId: number) => void) => {
    if (!pendingBarcode) return
    setHoldAlert(null)
    await doCheckout(patronId, pendingBarcode, onComplete)
  }

  const fulfillHold = async (onComplete: (patronId: number) => void) => {
    if (!holdAlert || !pendingBarcode) return
    const holdPatronId = holdAlert.nextHoldPatronId
    setHoldAlert(null)
    // Checkout to the hold patron fulfills the hold via the existing backend logic
    await doCheckout(holdPatronId, pendingBarcode, onComplete)
  }

  const dismissHoldAlert = () => {
    setHoldAlert(null)
    setItemBarcode("")
    setPendingBarcode("")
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
    isCheckingHolds,
    checkoutSuccess,
    pendingBarcode,
    problemModal,
    setProblemModal,
    handleCheckout,
    handleRetryCheckout,
    clearProblemModal,
    holdAlert,
    proceedWithCheckout,
    fulfillHold,
    dismissHoldAlert,
  }
}
