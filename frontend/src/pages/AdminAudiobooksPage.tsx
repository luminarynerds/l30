/**
 * Admin Audiobooks Management Page
 * Comprehensive dashboard for audiobook management, analytics, and administration
 */

import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { API_BASE } from '@/api/types';
import {
  Loader2,
  AlertCircle,
  TrendingUp,
  Users,
  Music,
  Award,
  Download,
  Clock,
  Filter,
  BarChart3,
  Heart,
  Calendar,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

// Placeholder API functions
async function getAudiobooksStats() {
  const response = await fetch(`${API_BASE}/audiobooks/stats`)
  if (!response.ok) throw new Error('Failed to fetch stats')
  return response.json()
}

async function getAudiobooksList(filters?: any) {
  const params = new URLSearchParams(filters)
  const response = await fetch(`${API_BASE}/audiobooks?${params}`)
  if (!response.ok) throw new Error('Failed to fetch audiobooks')
  return response.json()
}

interface AudiobookStats {
  total_audiobooks: number
  published_audiobooks: number
  pending_review: number
  total_authors: number
  total_borrows: number
  active_borrows: number
  total_listeners: number
  avg_rating: number
  total_hours_listened: number
  revenue_generated: number
}

interface AdminAudiobook {
  id: number
  title: string
  author_pen_name: string
  status: string
  total_borrows: number
  average_rating: number
  rating_count: number
  created_at: string
  approved_at?: string
}

function StatCard({ icon, label, value, subtext, trend }: {
  icon: React.ReactNode
  label: string
  value: string | number
  subtext?: string
  trend?: { value: number; isPositive: boolean }
}) {
  return (
    <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 border border-brand-border dark:border-earth-700">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3 flex-1">
          <div className="p-2 bg-brand-cream dark:bg-brand-surface rounded-lg">
            {icon}
          </div>
          <div>
            <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">{label}</p>
            <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream">{value}</p>
            {subtext && (
              <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70 mt-1">{subtext}</p>
            )}
          </div>
        </div>
        {trend && (
          <div className={`text-sm font-semibold ${trend.isPositive ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
            {trend.isPositive ? '↑' : '↓'} {Math.abs(trend.value)}%
          </div>
        )}
      </div>
    </div>
  )
}

export default function AdminAudiobooksPage() {
  const [statusFilter, setStatusFilter] = useState<string | undefined>()
  const [sortBy, setSortBy] = useState('created_at')

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['audiobooks-admin-stats'],
    queryFn: getAudiobooksStats,
  })

  const { data: audiobooks, isLoading: audiobooksLoading } = useQuery({
    queryKey: ['audiobooks-admin-list', statusFilter, sortBy],
    queryFn: () => getAudiobooksList({ status: statusFilter, sort: sortBy }),
  })

  const isLoading = statsLoading || audiobooksLoading

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-brand-accent" />
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-4xl font-bold text-brand-dark dark:text-brand-cream mb-2">
          Audiobook Management
        </h1>
        <p className="text-brand-dark/60 dark:text-brand-cream/70">
          Monitor performance, manage content, and review statistics
        </p>
      </div>

      {/* Statistics Grid */}
      {stats && (
        <>
          <div>
            <h2 className="text-xl font-bold text-brand-dark dark:text-brand-cream mb-4">
              Overview
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard
                icon={<Music className="w-5 h-5 text-brand-accent" />}
                label="Total Audiobooks"
                value={stats.total_audiobooks}
                subtext={`${stats.published_audiobooks} published`}
              />
              <StatCard
                icon={<Clock className="w-5 h-5 text-brand-accent" />}
                label="Pending Review"
                value={stats.pending_review}
                subtext="Awaiting approval"
              />
              <StatCard
                icon={<Users className="w-5 h-5 text-brand-accent" />}
                label="Total Borrows"
                value={stats.total_borrows}
                subtext={`${stats.active_borrows} active now`}
              />
              <StatCard
                icon={<Award className="w-5 h-5 text-brand-accent" />}
                label="Avg Rating"
                value={stats.avg_rating?.toFixed(1) || '-'}
                subtext="Community feedback"
              />
            </div>
          </div>

          <div>
            <h2 className="text-xl font-bold text-brand-dark dark:text-brand-cream mb-4">
              Performance Metrics
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <StatCard
                icon={<TrendingUp className="w-5 h-5 text-brand-accent" />}
                label="Total Listeners"
                value={stats.total_listeners}
                trend={{ value: 12, isPositive: true }}
              />
              <StatCard
                icon={<Heart className="w-5 h-5 text-brand-accent" />}
                label="Hours Listened"
                value={(stats.total_hours_listened / 1000).toFixed(1) + 'k'}
                subtext="Total across platform"
              />
              <StatCard
                icon={<Download className="w-5 h-5 text-brand-accent" />}
                label="Revenue Generated"
                value={`$${stats.revenue_generated.toFixed(2)}`}
                subtext="Author earnings paid"
              />
            </div>
          </div>
        </>
      )}

      {/* Audiobooks List */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-brand-dark dark:text-brand-cream">
            All Audiobooks
          </h2>
          <div className="flex gap-2">
            <select
              value={statusFilter || ''}
              onChange={(e) => setStatusFilter(e.target.value || undefined)}
              className="px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-brand-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream text-sm"
            >
              <option value="">All Status</option>
              <option value="draft">Draft</option>
              <option value="submitted">Submitted</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-brand-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream text-sm"
            >
              <option value="created_at">Newest</option>
              <option value="total_borrows">Most Borrowed</option>
              <option value="average_rating">Top Rated</option>
              <option value="status">Status</option>
            </select>
          </div>
        </div>

        {audiobooks && audiobooks.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-brand-border dark:border-earth-700">
                  <th className="text-left py-3 px-4 font-semibold text-brand-dark dark:text-brand-cream">Title</th>
                  <th className="text-left py-3 px-4 font-semibold text-brand-dark dark:text-brand-cream">Author</th>
                  <th className="text-left py-3 px-4 font-semibold text-brand-dark dark:text-brand-cream">Status</th>
                  <th className="text-left py-3 px-4 font-semibold text-brand-dark dark:text-brand-cream">Borrows</th>
                  <th className="text-left py-3 px-4 font-semibold text-brand-dark dark:text-brand-cream">Rating</th>
                  <th className="text-left py-3 px-4 font-semibold text-brand-dark dark:text-brand-cream">Actions</th>
                </tr>
              </thead>
              <tbody>
                {audiobooks.map((audiobook: AdminAudiobook) => (
                  <tr key={audiobook.id} className="border-b border-brand-border dark:border-earth-700 hover:bg-brand-cream dark:hover:bg-earth-800/50 transition-colors">
                    <td className="py-4 px-4 text-brand-dark dark:text-brand-cream font-medium truncate">
                      {audiobook.title}
                    </td>
                    <td className="py-4 px-4 text-brand-dark/70 dark:text-brand-cream/70 text-sm">
                      {audiobook.author_pen_name}
                    </td>
                    <td className="py-4 px-4">
                      <span className={`px-2 py-1 rounded text-xs font-semibold ${
                        audiobook.status === 'approved' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-200' :
                        audiobook.status === 'rejected' ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-200' :
                        audiobook.status === 'submitted' ? 'bg-earth-100 text-earth-800 dark:bg-earth-800/30 dark:text-brand-accent-light/80' :
                        'bg-earth-100 text-earth-800 dark:bg-earth-900/30 dark:text-earth-200'
                      }`}>
                        {audiobook.status.charAt(0).toUpperCase() + audiobook.status.slice(1)}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-brand-dark dark:text-brand-cream text-sm">
                      {audiobook.total_borrows}
                    </td>
                    <td className="py-4 px-4 text-brand-dark dark:text-brand-cream text-sm">
                      {audiobook.average_rating ? audiobook.average_rating.toFixed(1) : '-'} ({audiobook.rating_count})
                    </td>
                    <td className="py-4 px-4">
                      <a href={`/admin/audiobooks/${audiobook.id}`} className="text-brand-accent hover:underline text-sm font-medium">
                        View
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Card>
            <CardContent className="text-center py-8">
              <Music className="w-12 h-12 mx-auto mb-3 text-brand-dark/20 dark:text-brand-cream/20" />
              <p className="text-brand-dark/70 dark:text-brand-cream/70">No audiobooks found</p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Recent Activities */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="w-5 h-5" />
            Recent Activity
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex items-center justify-between py-2 border-b border-brand-border dark:border-earth-700">
              <div>
                <p className="font-medium text-brand-dark dark:text-brand-cream text-sm">Audiobook Approved</p>
                <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70">The Midnight Library</p>
              </div>
              <span className="text-xs text-brand-dark/50 dark:text-brand-cream/70">2 hours ago</span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-brand-border dark:border-earth-700">
              <div>
                <p className="font-medium text-brand-dark dark:text-brand-cream text-sm">New Submission</p>
                <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70">The Seven Husbands</p>
              </div>
              <span className="text-xs text-brand-dark/50 dark:text-brand-cream/70">4 hours ago</span>
            </div>
            <div className="flex items-center justify-between py-2">
              <div>
                <p className="font-medium text-brand-dark dark:text-brand-cream text-sm">Revision Requested</p>
                <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70">The Silent Patient</p>
              </div>
              <span className="text-xs text-brand-dark/50 dark:text-brand-cream/70">1 day ago</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}