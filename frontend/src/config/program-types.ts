/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { BookOpen, Sun, Snowflake, PartyPopper, type LucideIcon } from 'lucide-react'

export interface ProgramTypeConfig {
  value: string
  label: string
  icon: LucideIcon
  bgColor: string
  textColor: string
}

export const PROGRAM_TYPES: ProgramTypeConfig[] = [
  { value: 'summer', label: 'Summer Reading', icon: Sun, bgColor: 'bg-amber-100 dark:bg-amber-900/30', textColor: 'text-amber-600 dark:text-amber-400' },
  { value: 'winter', label: 'Winter Reading', icon: Snowflake, bgColor: 'bg-earth-100 dark:bg-earth-800/30', textColor: 'text-lsc-orange dark:text-lsc-orange-light' },
  { value: 'year_round', label: 'Year-Round', icon: BookOpen, bgColor: 'bg-green-100 dark:bg-green-900/30', textColor: 'text-green-800 dark:text-green-400' },
  { value: 'special', label: 'Special Challenge', icon: PartyPopper, bgColor: 'bg-purple-100 dark:bg-purple-900/30', textColor: 'text-purple-600 dark:text-purple-400' },
]

const FALLBACK: ProgramTypeConfig = { value: '', label: '', icon: BookOpen, bgColor: 'bg-lsc-cream dark:bg-lsc-brown/30', textColor: 'text-lsc-orange dark:text-lsc-orange-light' }

export function getProgramTypeConfig(type: string): ProgramTypeConfig {
  return PROGRAM_TYPES.find((t) => t.value === type) || { ...FALLBACK, value: type, label: type }
}
