/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useEffect, useState } from 'react'
import { fetchApi } from '@/lib/api-client'
import DemoBanner from './DemoBanner'

export default function DemoModeDetector() {
  const [demoState, setDemoState] = useState<{ active: boolean; isPublic: boolean } | null>(null)

  useEffect(() => {
    fetchApi('/setup/status')
      .then((data: any) => {
        if (data.demo_mode) {
          setDemoState({ active: true, isPublic: data.demo_public })
        }
      })
      .catch(() => {})
  }, [])

  if (!demoState?.active) return null
  return <DemoBanner isPublic={demoState.isPublic} />
}
