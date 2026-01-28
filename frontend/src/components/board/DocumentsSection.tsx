import React, { useState, useEffect, useCallback } from 'react'
import {
  Trash2,
  Archive,
  Download,
  Upload,
  Loader2,
  AlertCircle,
  FileIcon,
  Search,
} from 'lucide-react'
import toast from 'react-hot-toast'
import ConfirmDialog from '../ConfirmDialog'
import api from '../../services/api'

export interface BoardDocument {
  id: number
  filename: string
  file_type: string
  file_size: number
  category: string
  uploaded_by: string
  uploaded_date: string
  description?: string
  is_archived: boolean
  download_url?: string
}

interface DocumentsSectionProps {
  token: string | null
  userRole: string
}

const CATEGORIES = ['Board Policies', 'Financial Reports', 'Minutes', 'Strategic Plans', 'Other']

export default function DocumentsSection({
  token,
  userRole,
}: DocumentsSectionProps): React.ReactElement {
  const [documents, setDocuments] = useState<BoardDocument[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [filterCategory, setFilterCategory] = useState<string>('All')
  const [filterArchived, setFilterArchived] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState<{ id: number; filename: string } | null>(
    null
  )
  const [submitting, setSubmitting] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [selectedFiles, setSelectedFiles] = useState<FileList | null>(null)

  const isAdmin = ['ADMIN', 'SUPER_ADMIN'].includes(userRole)

  const fetchDocuments = useCallback(async () => {
    if (!token) return

    try {
      setLoading(true)
      setError(null)
      const data = await api.get(`/api/v1/board/documents`)
      if (data && typeof data === 'object') {
        const documents = Array.isArray(data) ? data : (data.documents || [])
        documents.sort(
          (a: any, b: any) => new Date(b.uploaded_date).getTime() - new Date(a.uploaded_date).getTime()
        )
        setDocuments(documents)
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch documents'
      setError(message)
      toast.error(message)
      setDocuments([])
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    fetchDocuments()
  }, [fetchDocuments])

  const handleUpload = async () => {
    if (!token || !selectedFiles || selectedFiles.length === 0) return

    try {
      setUploading(true)
      const formData = new FormData()
      for (let i = 0; i < selectedFiles.length; i++) {
        const file = selectedFiles[i]
        if (file) {
          formData.append('files', file)
        }
      }

      const res = await fetch(`/api/v1/board/documents/upload`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      })

      if (!res.ok) {
        throw new Error('Failed to upload documents')
      }

      toast.success(`${selectedFiles.length} document(s) uploaded successfully`)
      setSelectedFiles(null)
      await fetchDocuments()
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to upload documents'
      toast.error(message)
    } finally {
      setUploading(false)
    }
  }

  const handleDeleteDocument = async () => {
    if (!token || !deleteConfirm) return

    try {
      setSubmitting(true)
      await api.delete(`/api/v1/board/documents/${deleteConfirm.id}`)
      toast.success('Document deleted successfully')
      setDeleteConfirm(null)
      await fetchDocuments()
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to delete document'
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDownloadDocument = async (doc: BoardDocument) => {
    if (!token || !doc.download_url) {
      // Fallback download approach
      const link = document.createElement('a')
      link.href = `/api/v1/board/documents/${doc.id}/download`
      link.setAttribute('download', doc.filename)
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      return
    }

    try {
      const res = await fetch(doc.download_url, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) throw new Error('Failed to download')

      const blob = await res.blob()
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = doc.filename
      document.body.appendChild(link)
      link.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(link)
    } catch (err) {
      toast.error('Failed to download document')
    }
  }

  const filteredDocuments = documents.filter((doc) => {
    const matchesSearch =
      doc.filename.toLowerCase().includes(searchQuery.toLowerCase()) ||
      doc.description?.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesCategory = filterCategory === 'All' || doc.category === filterCategory
    const matchesArchived = doc.is_archived === filterArchived

    return matchesSearch && matchesCategory && matchesArchived
  })

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i]
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 text-lsc-orange motion-safe:animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream mb-1">
          Board Documents
        </h2>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
          Archive and retrieve important board documents
        </p>
      </div>

      {/* Upload Section */}
      {isAdmin && (
        <div className="bg-white dark:bg-earth-800 rounded-lg border border-lsc-200 dark:border-earth-700 p-6">
          <h3 className="font-bold text-lsc-dark dark:text-lsc-cream mb-4">Upload Documents</h3>
          <div className="space-y-4">
            <div className="relative">
              <input
                type="file"
                multiple
                onChange={(e) => setSelectedFiles(e.target.files)}
                disabled={uploading}
                className="w-full"
                accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt"
              />
              <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60 mt-2">
                Supported formats: PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX, TXT
              </p>
            </div>

            <div className="flex gap-3">
              {selectedFiles && selectedFiles.length > 0 && (
                <div className="flex-1 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                  {selectedFiles.length} file(s) selected
                </div>
              )}
              <button
                onClick={handleUpload}
                disabled={uploading || !selectedFiles || selectedFiles.length === 0}
                className="flex items-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg font-medium transition-colors disabled:opacity-50"
              >
                {uploading && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
                <Upload className="w-4 h-4" />
                {uploading ? 'Uploading...' : 'Upload'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Search and Filters */}
      <div className="space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-lsc-dark/50 dark:text-lsc-cream/50" />
          <input
            type="text"
            placeholder="Search documents..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-lsc-200 dark:border-earth-700 bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream placeholder-lsc-dark/50 dark:placeholder-lsc-cream/50 focus:outline-none focus:ring-2 focus:ring-lsc-orange"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <div>
            <label htmlFor="documents-category-filter" className="text-sm font-medium text-lsc-dark dark:text-lsc-cream mr-2">
              Category:
            </label>
            <select
              id="documents-category-filter"
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="px-3 py-1 rounded-lg border border-lsc-200 dark:border-earth-700 bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream text-sm"
            >
              <option>All</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={() => setFilterArchived(!filterArchived)}
            className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
              filterArchived
                ? 'bg-lsc-orange text-white'
                : 'bg-lsc-cream dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream/80 dark:hover:bg-earth-600'
            }`}
          >
            <Archive className="w-4 h-4 inline mr-1" />
            {filterArchived ? 'Archived' : 'Active'}
          </button>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/50 rounded-lg flex gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-800 dark:text-red-300">{error}</p>
        </div>
      )}

      {/* Documents List */}
      <div className="bg-white dark:bg-earth-800 rounded-lg border border-lsc-200 dark:border-earth-700 overflow-hidden">
        {filteredDocuments.length === 0 ? (
          <div className="p-8 text-center">
            <Archive className="w-12 h-12 text-lsc-dark/30 dark:text-lsc-cream/30 mx-auto mb-3" />
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
              {searchQuery ? 'No documents found' : 'No documents uploaded'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-lsc-cream dark:bg-earth-700/50 border-b border-lsc-200 dark:border-earth-700">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                    Filename
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                    Category
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                    Size
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                    Uploaded
                  </th>
                  <th className="px-6 py-3 text-right text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-lsc-200 dark:divide-earth-700">
                {filteredDocuments.map((doc) => (
                  <tr
                    key={doc.id}
                    className="hover:bg-lsc-cream/50 dark:hover:bg-earth-700/50 transition-colors"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <FileIcon className="w-5 h-5 text-lsc-orange flex-shrink-0" />
                        <div>
                          <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                            {doc.filename}
                          </p>
                          {doc.description && (
                            <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60">
                              {doc.description}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-lsc-dark dark:text-lsc-cream">
                      <span className="px-2 py-1 bg-lsc-cream dark:bg-earth-700 rounded text-xs font-medium">
                        {doc.category}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-lsc-dark dark:text-lsc-cream">
                      {formatFileSize(doc.file_size)}
                    </td>
                    <td className="px-6 py-4 text-sm text-lsc-dark dark:text-lsc-cream">
                      {new Date(doc.uploaded_date).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleDownloadDocument(doc)}
                          className="p-2 hover:bg-blue-100 dark:hover:bg-blue-900/30 rounded-lg transition-colors"
                          aria-label={`Download document ${doc.filename}`}
                        >
                          <Download className="w-4 h-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                        </button>
                        {isAdmin && (
                          <button
                            onClick={() =>
                              setDeleteConfirm({
                                id: doc.id,
                                filename: doc.filename,
                              })
                            }
                            className="p-2 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-lg transition-colors"
                            aria-label={`Delete document ${doc.filename}`}
                          >
                            <Trash2 className="w-4 h-4 text-red-600 dark:text-red-400" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deleteConfirm}
        title="Delete Document?"
        message={`Are you sure you want to delete "${deleteConfirm?.filename}"? This action cannot be undone.`}
        confirmText="Delete"
        cancelText="Cancel"
        confirmVariant="danger"
        onConfirm={handleDeleteDocument}
        onCancel={() => setDeleteConfirm(null)}
        loading={submitting}
      />
    </div>
  )
}
