/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useEffect, useState } from 'react'
import { logger } from '@/utils/logger'
import { usePrintJobs } from './usePrintJobs'

interface PrintCostEstimateProps {
  pages: number
  copies: number
  colorMode: string
  doubleSided: boolean
}

export function PrintCostEstimate({ pages, copies, colorMode, doubleSided }: PrintCostEstimateProps) {
  const { getCostEstimate } = usePrintJobs()
  const [estimate, setEstimate] = useState<{ total: number; subtotal: number; discount: number } | null>(null)

  useEffect(() => {
    if (pages > 0) {
      getCostEstimate({
        pages,
        copies,
        color_mode: colorMode,
        double_sided: doubleSided,
      }).then(setEstimate).catch((error) => {
        logger.error('Failed to fetch print cost estimate:', error)
      })
    }
  }, [pages, copies, colorMode, doubleSided, getCostEstimate])

  if (!estimate) return null

  return (
    <div className="bg-earth-50 border border-lsc-border rounded-lg p-4">
      <div className="text-sm font-medium text-earth-800">Cost Estimate</div>
      <div className="text-2xl font-bold text-earth-900">${estimate.total.toFixed(2)}</div>
      {estimate.discount > 0 && (
        <div className="text-xs text-lsc-orange dark:text-lsc-orange-light">
          Discount: -${estimate.discount.toFixed(2)}
        </div>
      )}
    </div>
  )
}
