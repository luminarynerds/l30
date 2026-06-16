/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useEffect } from 'react'
import { AccessibilitySettingsSection } from '../components/account/AccessibilitySettingsSection'

export default function AccessibilitySettingsPage(): JSX.Element {
  useEffect(() => {
    document.title = 'Accessibility Settings'
  }, [])

  return (
    <main className="max-w-3xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="sr-only">Accessibility Settings</h1>
      <AccessibilitySettingsSection />
    </main>
  )
}
