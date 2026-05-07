/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { clsx, safeInitial } from '@/utils/helpers'
import type { LibraryAgent } from '../../api/library-agents-api'
import { getAvatarStyles } from './patron-agents-data'

export default function AgentAvatar({ agent, size = 'md' }: { agent: LibraryAgent; size?: 'sm' | 'md' | 'lg' | 'xl' }) {
  const styles = getAvatarStyles(agent)
  const sizeClasses = {
    sm: 'w-8 h-8 text-sm',
    md: 'w-12 h-12 text-lg',
    lg: 'w-16 h-16 text-2xl',
    xl: 'w-20 h-20 text-3xl',
  }
  return (
    <div className={clsx(
      'rounded-full flex items-center justify-center flex-shrink-0 font-bold',
      styles.bg, styles.text, sizeClasses[size]
    )}>
      {agent.emoji || agent.initials || safeInitial(agent.name)}
    </div>
  )
}
