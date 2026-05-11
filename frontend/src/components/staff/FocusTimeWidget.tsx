/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import React from 'react'
import { useQuery } from '@tanstack/react-query'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/badge'
import { getFocusTimeBlocks, getPendingFocusTimeApprovals } from '@/api/focus-time-api'
import { Clock, AlertCircle, ArrowRight } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from '@/i18n'

/**
 * Compact widget for staff dashboard showing focus time status
 */
export const FocusTimeWidget: React.FC = () => {
  const { t } = useTranslation()
  const navigate = useNavigate()

  // Fetch current blocks
  const { data: blocksData } = useQuery({
    queryKey: ['focusTimeBlocks'],
    queryFn: () => getFocusTimeBlocks(),
    staleTime: 1000 * 60,
  })

  // Fetch pending approvals for managers
  const { data: approvalsData } = useQuery({
    queryKey: ['pendingFocusTimeApprovals'],
    queryFn: () => getPendingFocusTimeApprovals(),
    staleTime: 1000 * 60 * 2,
  })

  const blocks = blocksData?.blocks || []
  const approvals = approvalsData?.pending_approvals || []

  // Get today's blocks
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const tomorrow = new Date(today)
  tomorrow.setDate(tomorrow.getDate() + 1)

  const todayBlocks = blocks.filter((b) => {
    const blockDate = new Date(b.start_time)
    blockDate.setHours(0, 0, 0, 0)
    return blockDate.getTime() === today.getTime()
  })

  const nextBlock = blocks.find((b) => new Date(b.start_time) > new Date() && b.status !== 'cancelled')

  if (blocks.length === 0 && approvals.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Clock className="w-5 h-5" />
            Focus Time
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{t('components.staff.focusTimeWidget.noFocusTimeBlocksScheduled')}</p>
          <Button
            size="sm"
            variant="outline"
            onClick={() => navigate('/staff')}
            className="w-full"
          >
            Schedule Focus Time <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Clock className="w-5 h-5" />
          Focus Time Status
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Today's Blocks */}
        {todayBlocks.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">Today</h4>
            {todayBlocks.map((block) => (
              <div key={block.id} className="text-sm p-2 bg-earth-50 dark:bg-earth-800/20 rounded border border-lsc-border dark:border-earth-700">
                <div className="font-semibold text-earth-900 dark:text-lsc-rose-light/80">
                  {block.work_type.replace(/_/g, ' ')}
                </div>
                <div className="text-xs text-earth-800 dark:text-lsc-rose-light mt-1">
                  {new Date(block.start_time).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}{' '}
                  -{' '}
                  {new Date(block.end_time).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </div>
                <div className="mt-1 flex gap-1">
                  {block.status === 'approved' && (
                    <Badge variant="outline" className="text-xs">
                      ✓ Approved
                    </Badge>
                  )}
                  {block.status === 'PENDING_APPROVAL' && (
                    <Badge variant="secondary" className="text-xs">
                      ⏳ Pending
                    </Badge>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Next Upcoming Block */}
        {nextBlock && (
          <div className="space-y-2">
            <h4 className="text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">Upcoming</h4>
            <div className="text-sm p-2 bg-status-success-50 dark:bg-status-success-900/20 rounded border border-status-success-200 dark:border-status-success-800">
              <div className="font-semibold text-status-success-900 dark:text-status-success-200">{nextBlock.work_type.replace(/_/g, ' ')}</div>
              <div className="text-xs text-status-success-800 dark:text-status-success-300 mt-1">
                {new Date(nextBlock.start_time).toLocaleDateString()} at{' '}
                {new Date(nextBlock.start_time).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </div>
              {nextBlock.status === 'approved' && (
                <Badge variant="outline" className="text-xs mt-1">
                  ✓ Approved
                </Badge>
              )}
            </div>
          </div>
        )}

        {/* Pending Approvals Alert */}
        {approvals.length > 0 && (
          <div className="bg-status-warning-50 dark:bg-status-warning-900/20 border border-status-warning-200 dark:border-status-warning-800 rounded p-2">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-status-warning-600 mt-0.5 flex-shrink-0" />
              <div className="text-xs">
                <strong className="text-status-warning-900 dark:text-status-warning-200">
                  {approvals.length} Approval{approvals.length > 1 ? 's' : ''}
                </strong>
                <p className="text-status-warning-800 dark:text-status-warning-300">Pending your review</p>
              </div>
            </div>
          </div>
        )}

        {/* Action Button */}
        <Button
          size="sm"
          variant="outline"
          onClick={() => navigate('/staff')}
          className="w-full"
        >
          Manage Focus Time <ArrowRight className="w-4 h-4 ml-2" />
        </Button>
      </CardContent>
    </Card>
  )
}
