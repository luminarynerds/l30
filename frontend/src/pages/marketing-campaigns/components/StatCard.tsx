const colorClasses = {
  blue: 'bg-earth-100 text-brand-accent dark:text-brand-accent-light dark:bg-earth-800/30 dark:text-brand-accent-light',
  green: 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400',
  orange: 'bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400',
  red: 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400',
}

export default function StatCard({
  title,
  value,
  icon: Icon,
  color = 'blue',
  trend,
}: {
  title: string
  value: string | number
  icon: React.ElementType
  color?: 'blue' | 'green' | 'orange' | 'red'
  trend?: number
}): React.ReactElement {
  return (
    <div className="bg-white dark:bg-earth-800 rounded-xl p-4 border border-brand-border dark:border-earth-700">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70">{title}</p>
          <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream mt-1">{value}</p>
          {trend !== undefined && (
            <p className={`text-xs mt-1 ${trend >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {trend >= 0 ? '+' : ''}{trend.toFixed(1)}% from last month
            </p>
          )}
        </div>
        <div className={`p-3 rounded-full ${colorClasses[color]}`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
    </div>
  )
}
