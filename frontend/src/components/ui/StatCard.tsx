import React from 'react'

export type StatCardColor = 'blue' | 'green' | 'orange' | 'red' | 'purple'

export interface StatCardProps {
  title: string
  value: string | number
  icon: React.ElementType
  trend?: { value: number; label?: string }
  color?: StatCardColor
  className?: string
  onClick?: () => void
}

const iconColorClasses: Record<StatCardColor, string> = {
  blue: 'bg-earth-100 text-brand-accent dark:text-brand-accent-light dark:bg-earth-800/30 dark:text-brand-accent-light',
  green: 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400',
  orange: 'bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400',
  red: 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400',
  purple: 'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400',
}

export function StatCard({
  title,
  value,
  icon: Icon,
  trend,
  color = 'blue',
  className = '',
  onClick,
}: StatCardProps) {
  const Component = onClick ? 'button' : 'div'

  return (
    <Component
      className={`bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 border border-earth-200 dark:border-earth-700 text-left ${
        onClick ? 'cursor-pointer hover:shadow-md hover:border-brand-accent/50 transition-all' : ''
      } ${className}`}
      onClick={onClick}
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-earth-600 dark:text-earth-300">{title}</p>
          <p className="text-2xl font-bold text-earth-900 dark:text-earth-100 mt-1">{value}</p>
          {trend && (
            <p className={`text-xs mt-1 ${trend.value >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
              {trend.value >= 0 ? '+' : ''}{trend.value}%{trend.label ? ` ${trend.label}` : ''}
            </p>
          )}
        </div>
        <div className={`p-3 rounded-full ${iconColorClasses[color]}`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
    </Component>
  )
}
