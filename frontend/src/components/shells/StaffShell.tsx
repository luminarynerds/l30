import React from 'react'
import { Loader2 } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { StaffSidebar } from '../../pages/StaffDashboardPage'
import type { StaffTab } from '../../pages/StaffDashboardPage'

interface StaffShellProps {
  activeTab: StaffTab
  title: string
  subtitle?: string
  actions?: React.ReactNode
  loading?: boolean
  children: React.ReactNode
}

export type { StaffTab }

export function StaffShell({
  activeTab,
  title,
  subtitle,
  actions,
  loading = false,
  children,
}: StaffShellProps) {
  const { user, isLoading: authLoading } = useAuth()

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent dark:text-brand-accent-light" />
      </div>
    )
  }

  if (!user || user.role === 'PATRON') {
    return null
  }

  return (
    <div className="min-h-screen">
      <div className="flex flex-col lg:flex-row gap-6">
        <StaffSidebar activeTab={activeTab} />
        <section className="flex-1 min-w-0 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-serif font-bold text-brand-dark dark:text-brand-cream">
                {title}
              </h1>
              {subtitle && (
                <p className="text-brand-dark/70 dark:text-brand-cream/70">
                  {subtitle}
                </p>
              )}
            </div>
            {actions && <div className="flex items-center gap-2">{actions}</div>}
          </div>
          {loading ? (
            <div className="flex items-center justify-center min-h-[400px]">
              <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent dark:text-brand-accent-light" />
            </div>
          ) : (
            children
          )}
        </section>
      </div>
    </div>
  )
}
