/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { getMarketingDashboard, MarketingDashboardData } from '@/api/staff-api/marketing-dashboard'
import MarketingInFlight from '../panels/MarketingInFlight'
import MarketingMetrics from '../panels/MarketingMetrics'
import MarketingQuickActions from '../panels/MarketingQuickActions'
import MarketingNeedsPromo from '../panels/MarketingNeedsPromo'
import StaffMessages from '../panels/StaffMessages'
import MyCourses from '../panels/MyCourses'

export default function MarketingDashboard() {
  const { token } = useAuth()
  const [data, setData] = useState<MarketingDashboardData | null>(null)

  useEffect(() => {
    if (!token) return
    getMarketingDashboard(token).then(setData).catch(() => {})
  }, [token])

  if (!data) return null

  return (
    <div className="space-y-6">
      <MarketingQuickActions />
      <MarketingInFlight data={data.in_flight} />
      <MarketingMetrics data={data.last_30_days} />
      <MarketingNeedsPromo programs={data.needs_promo} />
      <StaffMessages />
      <MyCourses />
    </div>
  )
}
