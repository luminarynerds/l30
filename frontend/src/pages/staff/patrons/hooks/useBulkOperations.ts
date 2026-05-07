/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useCallback } from "react"
import toast from "react-hot-toast"
import { bulkBlockPatrons, bulkWaiveFines, exportPatrons } from "../../../../api/staff-api"
import { BulkOperationResult } from "../../../../components/staff"

interface UseBulkOperationsProps {
  token: string | null
  onOperationComplete?: () => void
}

interface UseBulkOperationsReturn {
  handleBulkBlock: (ids: number[]) => Promise<BulkOperationResult>
  handleBulkUnblock: (ids: number[]) => Promise<BulkOperationResult>
  handleBulkWaiveFines: (ids: number[]) => Promise<BulkOperationResult>
  handleBulkExport: (ids: number[]) => Promise<BulkOperationResult>
}

export function useBulkOperations({
  token,
  onOperationComplete,
}: UseBulkOperationsProps): UseBulkOperationsReturn {
  const handleBulkBlock = useCallback(
    async (ids: number[]): Promise<BulkOperationResult> => {
      if (!token) throw new Error("Not authenticated")
      const result = await bulkBlockPatrons(token, {
        patron_ids: ids,
        blocked: true,
        reason: "Bulk operation by staff",
      })
      if (result.success) {
        toast.success(result.message)
        onOperationComplete?.()
      }
      return {
        success: result.success,
        successCount: result.processed_count,
        failureCount: result.failed_ids.length,
        message: result.message,
        failedIds: result.failed_ids,
      }
    },
    [token, onOperationComplete]
  )

  const handleBulkUnblock = useCallback(
    async (ids: number[]): Promise<BulkOperationResult> => {
      if (!token) throw new Error("Not authenticated")
      const result = await bulkBlockPatrons(token, {
        patron_ids: ids,
        blocked: false,
      })
      if (result.success) {
        toast.success(result.message)
        onOperationComplete?.()
      }
      return {
        success: result.success,
        successCount: result.processed_count,
        failureCount: result.failed_ids.length,
        message: result.message,
        failedIds: result.failed_ids,
      }
    },
    [token, onOperationComplete]
  )

  const handleBulkWaiveFines = useCallback(
    async (ids: number[]): Promise<BulkOperationResult> => {
      if (!token) throw new Error("Not authenticated")
      const result = await bulkWaiveFines(token, {
        patron_ids: ids,
        reason: "Bulk waiver by staff",
      })
      if (result.success) {
        toast.success(`Waived ${result.fines_waived} fines totaling $${result.total_amount_waived.toFixed(2)}`)
        onOperationComplete?.()
      }
      return {
        success: result.success,
        successCount: result.patrons_processed,
        failureCount: result.failed_ids.length,
        message: result.message,
        failedIds: result.failed_ids,
      }
    },
    [token, onOperationComplete]
  )

  const handleBulkExport = useCallback(
    async (ids: number[]): Promise<BulkOperationResult> => {
      if (!token) throw new Error("Not authenticated")
      const blob = await exportPatrons(token, { patronIds: ids, format: "csv" })
      if (blob instanceof Blob) {
        const url = window.URL.createObjectURL(blob)
        const link = document.createElement("a")
        link.href = url
        link.download = `patrons-export-${new Date().toISOString().split("T")[0]}.csv`
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        window.URL.revokeObjectURL(url)
      }
      toast.success(`Exported ${ids.length} patrons`)
      return {
        success: true,
        successCount: ids.length,
        failureCount: 0,
        message: `Exported ${ids.length} patrons`,
      }
    },
    [token]
  )

  return {
    handleBulkBlock,
    handleBulkUnblock,
    handleBulkWaiveFines,
    handleBulkExport,
  }
}
