/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { clsx } from '@/utils/helpers'
import type { LibraryAgent } from '../../api/library-agents-api'
import { getAvatarStyles, getAgentIcon } from './patron-agents-data'

const sizeClasses = {
  sm: 'w-8 h-8',
  md: 'w-12 h-12',
  lg: 'w-16 h-16',
  xl: 'w-20 h-20',
}

const iconSizes = {
  sm: 'w-4 h-4',
  md: 'w-6 h-6',
  lg: 'w-8 h-8',
  xl: 'w-10 h-10',
}

export default function AgentAvatar({ agent, size = 'md' }: { agent: LibraryAgent; size?: 'sm' | 'md' | 'lg' | 'xl' }) {
  const styles = getAvatarStyles(agent)
  const Icon = getAgentIcon(agent)
  return (
    <div
      className={clsx(
        'rounded-full flex items-center justify-center flex-shrink-0',
        styles.bg, styles.text, sizeClasses[size]
      )}
      aria-hidden="true"
    >
      <Icon className={iconSizes[size]} strokeWidth={1.75} />
    </div>
  )
}
