/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
export interface FAQItem {
  question: string
  answer: React.ReactNode
  quickAnswer?: string
}

export interface FAQCategory {
  id: string
  title: string
  icon: React.ReactNode
  description: string
  items: FAQItem[]
  /** When set, this category is only visible when the named feature flag is enabled. */
  featureFlag?: string
}
