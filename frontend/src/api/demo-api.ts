/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
const API_BASE = '/api/v1'

export interface DemoSignupRequest {
  library_name: string
  admin_name: string
  admin_email: string
  library_size: 'small' | 'medium' | 'large'
}

export interface DemoSignupResponse {
  demo_url: string
  admin_email: string
  demo_token: string
  expires_at: string
  library_name: string
  access_token?: string
  demo_password?: string
}

export interface DemoFeatures {
  [tier: string]: {
    enabled: boolean
    locked: boolean
    label?: string
    features: { [key: string]: boolean }
  }
}

export interface DemoStatus {
  library_name: string
  days_remaining: number
  expires_at: string
  active_features_count: number
  total_features_count: number
  feature_flags: DemoFeatures
}

export async function demoSignup(data: DemoSignupRequest): Promise<DemoSignupResponse> {
  const res = await fetch(`${API_BASE}/demo/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Signup failed' }))
    throw new Error(err.detail || 'Signup failed')
  }
  return res.json()
}

export async function getDemoFeatures(token: string): Promise<DemoStatus> {
  const res = await fetch(`${API_BASE}/demo/features?demo_token=${token}`)
  if (!res.ok) throw new Error('Failed to load features')
  return res.json()
}

export async function toggleDemoFeature(
  token: string,
  tier: string,
  data: { enabled?: boolean; feature?: string }
): Promise<DemoFeatures> {
  const res = await fetch(`${API_BASE}/demo/features/${tier}?demo_token=${token}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  if (!res.ok) throw new Error('Failed to toggle feature')
  return res.json()
}
