import { useCallback, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import {
  copyCatalogPreview,
  copyCatalogCommit,
  type CopyCatalogPreview,
  type CopyCatalogCommitResult,
} from '@/api/copy-catalog-api'

export function useCopyCatalog() {
  const { token } = useAuth()
  const [loading, setLoading] = useState(false)
  const [preview, setPreview] = useState<CopyCatalogPreview | null>(null)
  const [notFound, setNotFound] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [committed, setCommitted] = useState<CopyCatalogCommitResult | null>(null)
  const [duplicateExistingId, setDuplicateExistingId] = useState<number | null>(null)

  const reset = useCallback(() => {
    setPreview(null)
    setNotFound(false)
    setError(null)
    setCommitted(null)
    setDuplicateExistingId(null)
  }, [])

  const runPreview = useCallback(
    async (isbn: string) => {
      reset()
      if (!token) {
        setError('Not signed in.')
        return
      }
      setLoading(true)
      try {
        const r = await copyCatalogPreview(token, isbn.trim())
        if (!r.found) {
          setNotFound(true)
        } else {
          setPreview(r)
        }
      } catch {
        setError('Lookup failed. Try again.')
      } finally {
        setLoading(false)
      }
    },
    [token, reset],
  )

  const runCommit = useCallback(
    async (fields: {
      barcode?: string
      location?: string
      call_number?: string
      item_type?: string
    }) => {
      if (!preview?.preview_id || !token) return
      setLoading(true)
      setError(null)
      setDuplicateExistingId(null)
      try {
        const r = await copyCatalogCommit(token, {
          preview_id: preview.preview_id,
          ...fields,
        })
        setCommitted(r)
      } catch (e: unknown) {
        const err = e as { status?: number; detail?: { existing_id?: number } }
        if (err?.status === 409 && err.detail?.existing_id != null) {
          setDuplicateExistingId(err.detail.existing_id)
        } else if (err?.status === 404) {
          setError('Preview expired. Re-scan the ISBN.')
        } else {
          setError('Could not add to catalog. Try again.')
        }
      } finally {
        setLoading(false)
      }
    },
    [token, preview],
  )

  return {
    loading,
    preview,
    notFound,
    error,
    committed,
    duplicateExistingId,
    runPreview,
    runCommit,
    reset,
  }
}
