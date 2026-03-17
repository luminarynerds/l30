import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Users, Search, Loader2 } from 'lucide-react'
import {
  getSubscribers,
  getStatusLabel,
  getStatusColor,
  getFrequencyLabel,
} from '@/api/marketing-api'
import { useTranslation } from '@/i18n'

export default function SubscribersTab({ token }: { token: string }): React.ReactElement {
  const { t } = useTranslation()
  const [searchQuery, setSearchQuery] = useState('')
  const [filterStatus, setFilterStatus] = useState<string>('all')

  const { data: subscriberData, isLoading } = useQuery({
    queryKey: ['marketing-subscribers', filterStatus, searchQuery],
    queryFn: () => getSubscribers(token, {
      status: filterStatus !== 'all' ? filterStatus as any : undefined,
      ...(searchQuery ? { search: searchQuery } : {}),
    }),
  })

  const subscribers = subscriberData?.subscribers ?? []

  return (
    <div className="space-y-6">
      {/* Search & Filter */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-dark/50 dark:text-brand-cream/70" />
          <input
            type="text"
            placeholder={t('subscribersTab.searchByEmailOrName')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent"
          />
        </div>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="pending">Pending</option>
          <option value="unsubscribed">Unsubscribed</option>
          <option value="bounced">Bounced</option>
        </select>
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-earth-800 rounded-xl p-4 border border-brand-border dark:border-earth-700">
          <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70">Total Subscribers</p>
          <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream">
            {subscriberData?.total.toLocaleString() ?? '-'}
          </p>
        </div>
        <div className="bg-white dark:bg-earth-800 rounded-xl p-4 border border-brand-border dark:border-earth-700">
          <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70">Active</p>
          <p className="text-2xl font-bold text-green-600 dark:text-green-400">
            {subscribers.filter((s) => s.status === 'active').length}
          </p>
        </div>
        <div className="bg-white dark:bg-earth-800 rounded-xl p-4 border border-brand-border dark:border-earth-700">
          <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70">Pending</p>
          <p className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">
            {subscribers.filter((s) => s.status === 'pending').length}
          </p>
        </div>
        <div className="bg-white dark:bg-earth-800 rounded-xl p-4 border border-brand-border dark:border-earth-700">
          <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70">Unsubscribed</p>
          <p className="text-2xl font-bold text-earth-600 dark:text-earth-300">
            {subscribers.filter((s) => s.status === 'unsubscribed').length}
          </p>
        </div>
      </div>

      {/* Subscribers Table */}
      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent" />
        </div>
      ) : subscribers.length === 0 ? (
        <div className="bg-white dark:bg-earth-800 rounded-xl p-8 text-center">
          <Users className="w-12 h-12 text-brand-dark/30 dark:text-brand-cream/30 mx-auto mb-4" />
          <p className="text-brand-dark/70 dark:text-brand-cream/80">No subscribers found</p>
        </div>
      ) : (
        <div className="bg-white dark:bg-earth-800 rounded-xl overflow-hidden border border-brand-border dark:border-earth-700">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-brand-cream dark:bg-brand-surface">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-brand-dark dark:text-brand-cream">Subscriber</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-brand-dark dark:text-brand-cream">Status</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-brand-dark dark:text-brand-cream">Frequency</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-brand-dark dark:text-brand-cream">Subscribed</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-brand-dark dark:text-brand-cream">Interests</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border dark:divide-earth-700">
                {subscribers.map((subscriber) => (
                  <tr key={subscriber.id} className="hover:bg-brand-cream/50 dark:hover:bg-brand-surface/30 transition-colors">
                    <td className="px-4 py-3">
                      <div>
                        <p className="font-medium text-brand-dark dark:text-brand-cream">
                          {subscriber.first_name} {subscriber.last_name}
                        </p>
                        <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70">{subscriber.email}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(subscriber.status)}`}>
                        {getStatusLabel(subscriber.status)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-brand-dark/70 dark:text-brand-cream/80">
                      {getFrequencyLabel(subscriber.frequency)}
                    </td>
                    <td className="px-4 py-3 text-sm text-brand-dark/70 dark:text-brand-cream/80">
                      {new Date(subscriber.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {subscriber.interests.slice(0, 3).map((interest) => (
                          <span
                            key={interest.id}
                            className="px-2 py-0.5 bg-brand-cream dark:bg-brand-surface text-xs rounded-full text-brand-dark dark:text-brand-cream"
                          >
                            {interest.name}
                          </span>
                        ))}
                        {subscriber.interests.length > 3 && (
                          <span className="px-2 py-0.5 text-xs text-brand-dark/60 dark:text-brand-cream/70">
                            +{subscriber.interests.length - 3} more
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
