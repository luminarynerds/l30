/**
 * Bulk operation handler utilities for patron management
 */

import toast from "react-hot-toast"
import {
  bulkBlockPatrons,
  bulkWaiveFines,
  exportPatrons,
} from "../../../../api/staff-api"
import { BulkOperationResult } from "../../../../components/staff"

export async function executeBulkBlock(
  token: string,
  ids: number[],
  onRefresh: () => void
): Promise<BulkOperationResult> {
  if (!token) throw new Error("Not authenticated")
  const result = await bulkBlockPatrons(token, {
    patron_ids: ids,
    blocked: true,
    reason: "Bulk operation by staff",
  })
  if (result.success) {
    toast.success(result.message)
    onRefresh() // Refresh patron list
  }
  return {
    success: result.success,
    successCount: result.processed_count,
    failureCount: result.failed_ids.length,
    message: result.message,
    failedIds: result.failed_ids,
  }
}

export async function executeBulkUnblock(
  token: string,
  ids: number[],
  onRefresh: () => void
): Promise<BulkOperationResult> {
  if (!token) throw new Error("Not authenticated")
  const result = await bulkBlockPatrons(token, {
    patron_ids: ids,
    blocked: false,
  })
  if (result.success) {
    toast.success(result.message)
    onRefresh()
  }
  return {
    success: result.success,
    successCount: result.processed_count,
    failureCount: result.failed_ids.length,
    message: result.message,
    failedIds: result.failed_ids,
  }
}

export async function executeBulkWaiveFines(
  token: string,
  ids: number[],
  onRefresh: () => void
): Promise<BulkOperationResult> {
  if (!token) throw new Error("Not authenticated")
  const result = await bulkWaiveFines(token, {
    patron_ids: ids,
    reason: "Bulk waiver by staff",
  })
  if (result.success) {
    toast.success(
      `Waived ${result.fines_waived} fines totaling $${result.total_amount_waived.toFixed(2)}`
    )
    onRefresh()
  }
  return {
    success: result.success,
    successCount: result.patrons_processed,
    failureCount: result.failed_ids.length,
    message: result.message,
    failedIds: result.failed_ids,
  }
}

export async function executeBulkExport(
  token: string,
  ids: number[]
): Promise<BulkOperationResult> {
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
    message: `Exported ${ids.length} patrons to CSV`,
  }
}
