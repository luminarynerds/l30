/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { Moon, Sun, Zap } from 'lucide-react'
import { useTone } from '@/contexts/ToneContext'

type DashboardTone = 'calm' | 'standard' | 'full'

const TONE_ICONS: Record<DashboardTone, { icon: React.ReactNode; label: string; next: DashboardTone }> = {
  calm: { icon: <Moon className="w-4 h-4" aria-hidden="true" />, label: 'Calm view', next: 'standard' },
  standard: { icon: <Sun className="w-4 h-4" aria-hidden="true" />, label: 'Standard view', next: 'full' },
  full: { icon: <Zap className="w-4 h-4" aria-hidden="true" />, label: 'Full view', next: 'calm' },
}

export default function ToneToggle() {
  const { tone, setTone } = useTone()
  const current = TONE_ICONS[tone]

  return (
    <button
      onClick={() => setTone(current.next)}
      className="flex items-center gap-1.5 text-xs text-lsc-dark/50 dark:text-lsc-cream/50 hover:text-lsc-dark dark:hover:text-lsc-cream transition-colors"
      title={`${current.label} -- click to switch`}
    >
      {current.icon}
      <span>{current.label}</span>
    </button>
  )
}
