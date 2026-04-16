import { useState } from 'react'
import { DollarSign, BarChart3, FolderOpen, FileText } from 'lucide-react'
import { AdminShell } from '../components/shells'
import { useAuth } from '../contexts/AuthContext'
import { DashboardTab } from '../components/material-costs/DashboardTab'
import { CostEntriesTab } from '../components/material-costs/CostEntriesTab'
import { CategoriesTab } from '../components/material-costs/CategoriesTab'
import { ReportsTab } from '../components/material-costs/ReportsTab'

type TabType = 'dashboard' | 'costs' | 'categories' | 'reports'

export default function AdminMaterialCostsPage(): React.ReactElement {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState<TabType>('dashboard')
  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<number | ''>('')
  const [showInactive, setShowInactive] = useState(false)

  const isAdmin = user?.role === 'admin' || user?.role === 'super_admin'

  const tabs = [
    { id: 'dashboard' as TabType, label: 'Dashboard', icon: BarChart3 },
    { id: 'costs' as TabType, label: 'Cost Entries', icon: DollarSign },
    { id: 'categories' as TabType, label: 'Categories', icon: FolderOpen },
    { id: 'reports' as TabType, label: 'Reports', icon: FileText },
  ]

  return (
    <AdminShell
      title="Material Cost Administration"
      subtitle="Manage material cost data for the public transparency tool."
      icon={<DollarSign className="h-8 w-8 text-amber-600" />}
    >
      <div className="border-b border-earth-200 dark:border-earth-700 mb-6">
        <nav className="flex gap-4">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-3 font-medium text-sm border-b-2 transition-colors ${
                activeTab === tab.id
                  ? 'border-amber-600 text-amber-600'
                  : 'border-transparent text-earth-600 hover:text-earth-700 dark:text-earth-300 dark:hover:text-earth-200'
              }`}
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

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
    </AdminShell>
  )
}
