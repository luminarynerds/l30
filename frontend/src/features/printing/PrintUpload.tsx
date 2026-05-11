/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import React, { useState, useCallback, useRef } from 'react'
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/card'
import { usePrintJobs } from './usePrintJobs'

const ALLOWED_EXTENSIONS = ['.pdf', '.png', '.jpg', '.jpeg', '.gif', '.webp']
const MAX_FILE_SIZE = 25 * 1024 * 1024 // 25MB

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function PrintUpload() {
  const { submitJob } = usePrintJobs()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [dragOver, setDragOver] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<{ pages: number; cost: number; release_code: string | null } | null>(null)

  const validateAndSetFile = useCallback((f: File) => {
    setError(null)
    setResult(null)

    const ext = '.' + f.name.split('.').pop()?.toLowerCase()
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      setError(`File type ${ext} not supported. Allowed: ${ALLOWED_EXTENSIONS.join(', ')}`)
      return
    }
    if (f.size > MAX_FILE_SIZE) {
      setError(`File too large (${formatFileSize(f.size)}). Maximum: ${formatFileSize(MAX_FILE_SIZE)}`)
      return
    }
    setFile(f)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const f = e.dataTransfer.files[0]
    if (f) validateAndSetFile(f)
  }, [validateAndSetFile])

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (f) validateAndSetFile(f)
    // Reset input so same file can be re-selected
    e.target.value = ''
  }, [validateAndSetFile])

  const handleSubmit = async () => {
    if (!file) return
    setSubmitting(true)
    setError(null)
    try {
      const res = await submitJob({ file, job_name: file.name })
      setResult({ pages: res.pages, cost: res.cost, release_code: res.release_code })
      setFile(null)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to submit print job')
    } finally {
      setSubmitting(false)
    }
  }

  const handleClear = () => {
    setFile(null)
    setError(null)
    setResult(null)
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Print a Document</CardTitle>
      </CardHeader>
      <CardContent>
        <input
          ref={fileInputRef}
          type="file"
          accept={ALLOWED_EXTENSIONS.join(',')}
          onChange={handleFileInput}
          className="hidden"
        />

        {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events */}
        <div
          onClick={() => !file && fileInputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
            file ? 'border-earth-400 bg-earth-50 dark:bg-earth-800/20' :
            dragOver ? 'border-lsc-rose/50 bg-earth-50 dark:bg-earth-800/20 cursor-pointer' :
            'border-lsc-border dark:border-earth-600 hover:border-earth-400 dark:hover:border-earth-500 cursor-pointer'
          }`}
        >
          {file ? (
            <div className="space-y-1">
              <p className="text-lsc-rose dark:text-lsc-rose-light font-medium">{file.name}</p>
              <p className="text-sm text-earth-600 dark:text-earth-400">
                {formatFileSize(file.size)} &middot; {file.type || 'Unknown type'}
              </p>
              <button
                onClick={(e) => { e.stopPropagation(); handleClear() }}
                className="text-sm text-status-danger-500 hover:text-status-danger-700 mt-1"
              >
                Remove file
              </button>
            </div>
          ) : (
            <div className="text-lsc-dark/70 dark:text-lsc-cream/70">
              <p className="text-lg mb-1">Drag & drop your file here</p>
              <p className="text-sm">or click to browse</p>
              <p className="text-xs mt-2">Supported: PDF, PNG, JPG, GIF, WebP (max 25MB)</p>
            </div>
          )}
        </div>

        {error && <div className="text-status-danger-600 dark:text-status-danger-400 text-sm mt-2">{error}</div>}

        {result && (
          <div className="bg-status-success-50 dark:bg-status-success-900/20 border border-status-success-200 dark:border-status-success-800 rounded-lg p-4 mt-3">
            <p className="text-status-success-700 dark:text-status-success-300 font-medium">Print job submitted!</p>
            <div className="text-sm text-status-success-600 dark:text-status-success-400 mt-1 space-y-1">
              <p>Pages: {result.pages} &middot; Cost: ${result.cost.toFixed(2)}</p>
              {result.release_code && (
                <p>Release Code: <span className="font-mono font-bold">{result.release_code}</span></p>
              )}
            </div>
          </div>
        )}

        {file && !result && (
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="mt-4 w-full px-4 py-2 bg-lsc-rose text-white rounded hover:bg-lsc-rose/90 disabled:opacity-50"
          >
            {submitting ? 'Uploading...' : 'Submit Print Job'}
          </button>
        )}
      </CardContent>
    </Card>
  )
}
