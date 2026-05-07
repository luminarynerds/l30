/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState } from 'react'
import { BarChart3, DollarSign, FolderOpen, FileText } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { DashboardTab } from '@/components/material-costs/DashboardTab'
import { CostEntriesTab } from '@/components/material-costs/CostEntriesTab'
import { CategoriesTab } from '@/components/material-costs/CategoriesTab'
import { ReportsTab } from '@/components/material-costs/ReportsTab'
import { SectionShell } from '../ai-settings/SectionShell'

const TABS = [
  { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
  { id: 'costs', label: 'Cost Entries', icon: DollarSign },
  { id: 'categories', label: 'Categories', icon: FolderOpen },
  { id: 'reports', label: 'Reports', icon: FileText },
] as const

interface MaterialCostsSectionProps {
  onBack: () => void
}

export function MaterialCostsSection({ onBack }: MaterialCostsSectionProps) {
  const { user } = useAuth()
  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<number | ''>('')
  const [showInactive, setShowInactive] = useState(false)

  const isAdmin = user?.role === 'admin' || user?.role === 'super_admin'

  return (
    <SectionShell
      title="Material Costs"
      description="Replacement costs and processing fees for the public transparency tool. What materials actually cost."
      tabs={[...TABS]}
      defaultTab="dashboard"
      backLabel="Back to Circulation & Policy"
      onBack={onBack}
    >
      {(activeTab) => (
        <>
          {activeTab === 'dashboard' && <DashboardTab />}
          {activeTab === 'costs' && (
            <CostEntriesTab
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              categoryFilter={categoryFilter}
              setCategoryFilter={setCategoryFilter}
              showInactive={showInactive}
              setShowInactive={setShowInactive}
              isAdmin={isAdmin}
            />
          )}
          {activeTab === 'categories' && <CategoriesTab isAdmin={isAdmin} />}
          {activeTab === 'reports' && <ReportsTab />}
        </>
      )}
    </SectionShell>
  )
}
