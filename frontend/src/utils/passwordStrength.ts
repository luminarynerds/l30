/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
export interface PasswordStrength {
  score: number
  label: string
  color: string
}

const LABELS = ['Weak', 'Fair', 'Good', 'Strong', 'Excellent']
const COLORS = [
  'bg-status-danger-500',
  'bg-status-warning-500',
  'bg-status-warning-500',
  'bg-status-success-500',
  'bg-status-success-600',
]

export function getPasswordStrength(password: string): PasswordStrength {
  if (!password) return { score: 0, label: '', color: '' }

  let score = 0
  if (password.length >= 8) score++
  if (password.length >= 12) score++
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++
  if (/\d/.test(password)) score++
  if (/[^a-zA-Z0-9]/.test(password)) score++

  score = Math.min(score, 4)

  return { score, label: LABELS[score] ?? '', color: COLORS[score] ?? '' }
}
