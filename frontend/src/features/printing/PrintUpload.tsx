import React, { useState, useCallback } from 'react'
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/card'
import { usePrintJobs } from './usePrintJobs'

const ALLOWED_TYPES = ['.pdf', '.doc', '.docx', '.txt', '.png', '.jpg']

export function PrintUpload() {
  const { submitJob } = usePrintJobs()
  const [dragOver, setDragOver] = useState(false)
  const [fileName, setFileName] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const validateAndSetFile = (file: File) => {
    const ext = '.' + file.name.split('.').pop()?.toLowerCase()
    if (!ALLOWED_TYPES.includes(ext)) {
      setError(`File type ${ext} not supported. Allowed: ${ALLOWED_TYPES.join(', ')}`)
      return
    }
    setFileName(file.name)
    setError(null)
  }

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file) validateAndSetFile(file)
  }, [])

  const handleSubmit = async () => {
    if (!fileName) return
    setSubmitting(true)
    setError(null)
    try {
      await submitJob({ job_name: fileName, pages: 1 })
      setSuccess(true)
      setFileName('')
      setTimeout(() => setSuccess(false), 3000)
    } catch (err: any) {
      setError(err.message || 'Failed to submit print job')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Print a Document</CardTitle>
      </CardHeader>
      <CardContent>
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
            dragOver ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' : 'border-earth-300 dark:border-earth-600 hover:border-earth-400 dark:hover:border-earth-500'
          }`}
        >
          <div className="text-earth-600 dark:text-earth-300">
            {fileName ? (
              <span className="text-blue-600 dark:text-blue-400 font-medium">{fileName}</span>
            ) : (
              <>
                <p className="text-lg mb-1">Drag & drop your file here</p>
                <p className="text-sm">or click to browse</p>
                <p className="text-xs mt-2">Supported: {ALLOWED_TYPES.join(', ')}</p>
              </>
            )}
          </div>
        </div>

        {error && <div className="text-red-600 dark:text-red-400 text-sm mt-2">{error}</div>}
        {success && <div className="text-green-600 dark:text-green-400 text-sm mt-2">Print job submitted successfully!</div>}

        {fileName && (
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="mt-4 w-full px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
          >
            {submitting ? 'Submitting...' : 'Submit Print Job'}
          </button>
        )}
      </CardContent>
    </Card>
  )
}
