/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useCallback, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import api from '@/lib/api-client'
import { API_BASE } from '@/api/types'
import { useOrganizationFeatures } from '../contexts/OrganizationFeaturesContext'

export interface ConfigurationSectionChange<T> {
  before: T[keyof T]
  after: T[keyof T]
}

export interface UseConfigurationSectionResult<T> {
  value: T
  initialValue: T
  setValue: React.Dispatch<React.SetStateAction<T>>
  setField: <K extends keyof T>(field: K, fieldValue: T[K]) => void
  loading: boolean
  saving: boolean
  dirty: boolean
  changedFields: Partial<Record<keyof T, ConfigurationSectionChange<T>>>
  save: (reason?: string, overridePayload?: Partial<Record<string, unknown>>) => Promise<void>
  reset: () => void
}

export function useConfigurationSection<T extends Record<string, unknown>>(
  key: string,
  defaults: T,
  options?: { successMessage?: string; errorMessage?: string; defaultReason?: string },
): UseConfigurationSectionResult<T> {
  const { features, loading, refetch } = useOrganizationFeatures()
  const [draft, setDraft] = useState<T | null>(null)
  const [saved, setSaved] = useState<{ source: unknown; value: T } | null>(null)
  const [saving, setSaving] = useState(false)

  const hydrated = useMemo(() => {
    if (!features?.configuration) return defaults
    const stored = (features.configuration as Record<string, unknown>)[key] as
      | Partial<T>
      | undefined
    return stored ? { ...defaults, ...stored } : defaults
  }, [defaults, features, key])

  const savedForSource = saved?.source === features ? saved.value : null
  const value = draft ?? savedForSource ?? hydrated
  const initialValue = savedForSource ?? hydrated

  const setValue = useCallback<React.Dispatch<React.SetStateAction<T>>>((next) => {
    setDraft((previous) => {
      const current = previous ?? hydrated
      return typeof next === 'function'
        ? (next as (current: T) => T)(current)
        : next
    })
  }, [hydrated])

  const setField = useCallback(
    <K extends keyof T>(field: K, fieldValue: T[K]) => {
      setDraft((previous) => ({ ...(previous ?? hydrated), [field]: fieldValue }))
    },
    [hydrated],
  )

  const changedFields = useMemo(() => {
    const changes: Partial<Record<keyof T, ConfigurationSectionChange<T>>> = {}
    for (const field of Object.keys(value) as Array<keyof T>) {
      if (value[field] !== initialValue[field]) {
        changes[field] = { before: initialValue[field], after: value[field] }
      }
    }
    return changes
  }, [value, initialValue])

  const dirty = Object.keys(changedFields).length > 0

  const save = useCallback(
    async (reason?: string, overridePayload?: Partial<Record<string, unknown>>) => {
      try {
        setSaving(true)
        const payload = {
          configuration: {
            ...((features?.configuration as Record<string, unknown>) || {}),
            [key]: value,
            ...(overridePayload || {}),
          },
          reason: reason || options?.defaultReason || `Admin update via ${key} settings UI`,
        }
        await api.patch(`${API_BASE}/organization-features`, payload)
        await refetch()
        setSaved({ source: features, value })
        setDraft(null)
        toast.success(options?.successMessage || 'Settings updated')
      } catch (error: unknown) {
        const err = error as { response?: { data?: string | { detail?: string } } }
        const detail = typeof err.response?.data === 'string' ? err.response.data : err.response?.data?.detail
        toast.error(
          detail ||
            options?.errorMessage ||
            'Failed to update settings',
        )
      } finally {
        setSaving(false)
      }
    },
    [features, key, options, refetch, value],
  )

  const reset = useCallback(() => {
    setDraft(null)
    setSaved(null)
  }, [])

  return {
    value,
    initialValue,
    setValue,
    setField,
    loading,
    saving,
    dirty,
    changedFields,
    save,
    reset,
  }
}
