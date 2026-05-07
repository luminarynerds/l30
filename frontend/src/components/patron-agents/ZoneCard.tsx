/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { ChevronDown } from 'lucide-react'
import { clsx } from '@/utils/helpers'
import type { LibraryAgent } from '../../api/library-agents-api'
import type { LibraryZone } from './types'
import AgentAvatar from './AgentAvatar'

interface ZoneCardProps {
  zone: LibraryZone
  agents: LibraryAgent[]
  isSelected: boolean
  onSelect: () => void
}

export default function ZoneCard({ zone, agents, isSelected, onSelect }: ZoneCardProps) {
  const Icon = zone.icon
  if (agents.length === 0) return null

  return (
    <button
      onClick={onSelect}
      className={clsx(
        'group w-full text-left rounded-xl border-2 transition-all duration-200 p-5',
        zone.gridClass,
        isSelected
          ? clsx(zone.colors.accent, zone.colors.bg, 'shadow-soft-lg')
          : 'border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 hover:shadow-soft-md hover:-translate-y-0.5'
      )}
      aria-pressed={isSelected}
      aria-label={`${zone.name} — ${agents.map(a => a.name).join(', ')}`}
    >
      <div className="flex items-start justify-between mb-3">
        <div className={clsx('w-10 h-10 rounded-xl flex items-center justify-center', zone.colors.iconBg)}>
          <Icon className={clsx('w-5 h-5', zone.colors.iconText)} aria-hidden="true" />
        </div>
        <ChevronDown
          className={clsx(
            'w-4 h-4 transition-transform duration-200',
            isSelected ? 'rotate-180 text-lsc-orange' : 'text-earth-600 dark:text-earth-600'
          )}
          aria-hidden="true"
        />
      </div>

      <h3 className="font-serif font-bold text-earth-700 dark:text-lsc-cream mb-1">
        {zone.name}
      </h3>
      <p className="text-sm text-earth-600 dark:text-earth-400 mb-4">
        {zone.description}
      </p>

      <div className="flex items-center gap-2">
        <div className="flex -space-x-2">
          {agents.map(agent => (
            <div key={agent.id} className="ring-2 ring-lsc-white dark:ring-earth-800 rounded-full">
              <AgentAvatar agent={agent} size="sm" />
            </div>
          ))}
        </div>
        <div className="flex flex-col ml-1">
          {agents.map(a => (
            <span key={a.id} className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 font-medium leading-tight">
              {a.name}
            </span>
          ))}
        </div>
      </div>
    </button>
  )
}
