import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import api from '@/lib/api-client'
import { API_BASE } from '@/api/types'
import { useOrganizationFeatures } from '../contexts/OrganizationFeaturesContext'

export interface UseConfigurationSectionResult<T> {
  value: T
  setValue: React.Dispatch<React.SetStateAction<T>>
  setField: <K extends keyof T>(field: K, fieldValue: T[K]) => void
  loading: boolean
  saving: boolean
  save: (reason?: string) => Promise<void>
}

/**
 * Load/save a named section under `features.configuration[key]`. Hydrates
 * from the shared OrganizationFeatures context, merges with provided
 * defaults, and patches back via `PATCH /organization-features` on save.
 *
 * Replaces the hand-rolled useState + useEffect + handleSave pattern that
 * lived in most /staff/admin/* settings pages.
 */
export function useConfigurationSection<T extends Record<string, unknown>>(
  key: string,
  defaults: T,
  options?: { successMessage?: string; errorMessage?: string; defaultReason?: string },
): UseConfigurationSectionResult<T> {
  const { features, loading, refetch } = useOrganizationFeatures()
  const [value, setValue] = useState<T>(defaults)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!features?.configuration) return
    const stored = (features.configuration as Record<string, unknown>)[key] as
      | Partial<T>
      | undefined
    if (stored) {
      setValue({ ...defaults, ...stored })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [features, key])

  const setField = useCallback(
    <K extends keyof T>(field: K, fieldValue: T[K]) => {
      setValue((prev) => ({ ...prev, [field]: fieldValue }))
    },
    [],
  )

  const save = useCallback(
    async (reason?: string) => {
      try {
        setSaving(true)
        const payload = {
          configuration: {
            ...((features?.configuration as Record<string, unknown>) || {}),
            [key]: value,
          },
          reason: reason || options?.defaultReason || `Admin update via ${key} settings UI`,
        }
        await api.patch(`${API_BASE}/organization-features`, payload)
        await refetch()
        toast.success(options?.successMessage || 'Settings updated')
      } catch (error: unknown) {
        const err = error as { response?: { data?: { detail?: string } } }
        toast.error(
          err.response?.data?.detail ||
            options?.errorMessage ||
            'Failed to update settings',
        )
      } finally {
        setSaving(false)
      }
    },
    [features, key, value, refetch, options],
  )

  return { value, setValue, setField, loading, saving, save }
}
