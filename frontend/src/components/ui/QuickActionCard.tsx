import React from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'

export interface QuickActionCardProps {
  title: string
  description: string
  icon: React.ElementType
  to: string
  iconBgColor?: string
  badge?: string | number
  className?: string
}

export function QuickActionCard({
  title,
  description,
  icon: Icon,
  to,
  iconBgColor = 'bg-brand-accent',
  badge,
  className = '',
}: QuickActionCardProps) {
  return (
    <Link
      to={to}
      className={`flex items-center gap-3 p-4 bg-brand-cream dark:bg-brand-surface/20 hover:bg-brand-cream dark:hover:bg-brand-surface/30 rounded-xl transition-colors relative ${className}`}
    >
      <div className={`w-12 h-12 ${iconBgColor} rounded-2xl flex items-center justify-center flex-shrink-0`}>
        <Icon className="w-6 h-6 text-white" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-brand-dark dark:text-brand-cream">{title}</p>
        <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">{description}</p>
      </div>
      {badge != null && (
        <span className="absolute top-2 right-2 bg-red-500 text-white text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center">
          {badge}
        </span>
      )}
      <ChevronRight className="w-5 h-5 text-brand-dark/70 dark:text-brand-cream/70 ml-auto flex-shrink-0" />
    </Link>
  )
}
