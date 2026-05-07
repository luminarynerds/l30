/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import React from 'react'

export interface PTORequestData {
  start_date: string
  end_date: string
  pto_type: string
  reason?: string
}

interface PTORequestFormProps {
  onSubmit: (data: PTORequestData) => void
  isLoading: boolean
  onCancel: () => void
  userBalance: Record<string, number>
  teamCoverage: Array<{ user_name: string; start_date: string; end_date: string; pto_type: string }>
}

export function PTORequestForm(_props: PTORequestFormProps): React.ReactElement {
  return <div>PTO Request Form (stub)</div>
}
