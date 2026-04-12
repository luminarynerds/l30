/* eslint-disable react-hooks/set-state-in-effect */
/**
 * MARCEditModal
 * Modal for editing LCSH subjects, call numbers, genres on a single ebook's MARC record.
 * Extracted from StaffIndieReviewPage.
 */
import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Library,
  X,
  Loader2,
  Plus,
  FileDown,
  Save,
} from 'lucide-react'
import toast from 'react-hot-toast'
import {
  getEbookMARCData,
  updateEbookMARCData,
  getExportMARCUrl,
} from '@/api/indie-api'
import { t } from '@/i18n'

export interface MARCEditModalProps {
  ebookId: number
  onClose: () => void
}

export function MARCEditModal({ ebookId, onClose }: MARCEditModalProps): React.ReactElement {
  const queryClient = useQueryClient()
  const [lcshSubjects, setLcshSubjects] = useState<string[]>([])
  const [newSubject, setNewSubject] = useState('')
  const [lcCallNumber, setLcCallNumber] = useState('')
  const [deweyNumber, setDeweyNumber] = useState('')
  const [exportFormat, setExportFormat] = useState<'marc21' | 'marcxml' | 'dublin_core'>('marc21')

  // Fetch existing MARC data
  const { data: marcData, isLoading } = useQuery({
    queryKey: ['marc-data', ebookId],
    queryFn: () => getEbookMARCData(ebookId),
    staleTime: 0,
  })

  // Initialize form when data loads
  useEffect(() => {
    if (marcData) {
      setLcshSubjects(marcData.lcsh_subjects || [])
      setLcCallNumber(marcData.lc_call_number || '')
      setDeweyNumber(marcData.dewey_number || '')
    }
  }, [marcData])

  const updateMutation = useMutation({
    mutationFn: () => {
      const data: Parameters<typeof updateEbookMARCData>[1] = {}
      if (lcshSubjects.length > 0) data.lcsh_subjects = lcshSubjects
      if (lcCallNumber) data.lc_call_number = lcCallNumber
      if (deweyNumber) data.dewey_number = deweyNumber
      return updateEbookMARCData(ebookId, data)
    },
    onSuccess: () => {
      toast.success(t('toast.staff.marcDataUpdated'))
      queryClient.invalidateQueries({ queryKey: ['marc-data', ebookId] })
      queryClient.invalidateQueries({ queryKey: ['pending-cataloging'] })
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : t('toast.staff.failedToUpdateMarcData'))
    },
  })

  const addSubject = () => {
    if (newSubject.trim() && !lcshSubjects.includes(newSubject.trim())) {
      setLcshSubjects([...lcshSubjects, newSubject.trim()])
      setNewSubject('')
    }
  }

  const removeSubject = (subject: string) => {
    setLcshSubjects(lcshSubjects.filter(s => s !== subject))
  }

  const handleExport = () => {
    const url = getExportMARCUrl(ebookId, exportFormat)
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-lsc-border dark:border-earth-700">
          <h2 className="text-xl font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
            <Library className="w-5 h-5 text-purple-500" />
            Edit MARC Data
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {isLoading ? (
          <div className="p-8 flex justify-center">
            <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
          </div>
        ) : marcData ? (
          <div className="p-6 space-y-6">
            {/* Book Info */}
            <div className="bg-lsc-cream/50 dark:bg-earth-700/50 rounded-lg p-4">
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">{marcData.title}</h3>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">by {marcData.author_pen_name}</p>
              <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1 font-mono">
                Control: {marcData.control_number}
              </p>
            </div>

            {/* LCSH Subjects */}
            <div>
              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                LCSH Subject Headings (650 fields)
              </label>
              <div className="flex flex-wrap gap-2 mb-2">
                {lcshSubjects.map((subject, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1 px-2 py-1 bg-purple-100 dark:bg-purple-900/50 text-purple-700 dark:text-purple-300 rounded text-sm"
                  >
                    {subject}
                    <button
                      onClick={() => removeSubject(subject)}
                      className="hover:text-purple-900 dark:text-purple-200 dark:hover:text-purple-100"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newSubject}
                  onChange={(e) => setNewSubject(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addSubject())}
                  placeholder={t('placeholder.staff.addLcshSubject')}
                  className="flex-1 px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-500 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                />
                <button
                  onClick={addSubject}
                  className="px-3 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                Enter Library of Congress Subject Headings for proper cataloging
              </p>
            </div>

            {/* Call Numbers */}
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  LC Call Number (050)
                </label>
                <input
                  type="text"
                  value={lcCallNumber}
                  onChange={(e) => setLcCallNumber(e.target.value)}
                  placeholder={t('placeholder.staff.egPs3557r489')}
                  className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-500 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream font-mono"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Dewey Decimal (082)
                </label>
                <input
                  type="text"
                  value={deweyNumber}
                  onChange={(e) => setDeweyNumber(e.target.value)}
                  placeholder={t('placeholder.staff.eg81354')}
                  className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-500 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream font-mono"
                />
              </div>
            </div>

            {/* Generated MARC Info (Read-only) */}
            <div className="bg-earth-100 dark:bg-earth-900 rounded-lg p-4">
              <h4 className="text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                Auto-Generated Fields
              </h4>
              <div className="space-y-2 text-xs font-mono text-lsc-dark/70 dark:text-lsc-cream/70">
                <div><span className="text-lsc-dark/70 dark:text-lsc-cream/70">Leader:</span> {marcData.leader}</div>
                <div><span className="text-lsc-dark/70 dark:text-lsc-cream/70">008:</span> {marcData.field_008}</div>
              </div>
            </div>

            {/* Export Options */}
            <div className="border-t border-lsc-border dark:border-earth-700 pt-4">
              <h4 className="text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                Export Record
              </h4>
              <div className="flex gap-2">
                <select
                  value={exportFormat}
                  onChange={(e) => setExportFormat(e.target.value as 'marc21' | 'marcxml' | 'dublin_core')}
                  className="px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-500 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                >
                  <option value="marc21">MARC21 Binary (.mrc)</option>
                  <option value="marcxml">MARCXML (.xml)</option>
                  <option value="dublin_core">Dublin Core (.xml)</option>
                </select>
                <button
                  onClick={handleExport}
                  className="px-4 py-2 border border-lsc-border dark:border-earth-500 text-lsc-dark dark:text-lsc-cream rounded-lg hover:bg-lsc-cream dark:hover:bg-earth-700 flex items-center gap-2"
                >
                  <FileDown className="w-4 h-4" />
                  Download
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-8 text-center text-lsc-dark/70 dark:text-lsc-cream/70">
            Failed to load MARC data
          </div>
        )}

        {/* Footer */}
        <div className="flex justify-end gap-3 p-4 border-t border-lsc-border dark:border-earth-700">
          <button
            onClick={onClose}
            className="px-4 py-2 border border-lsc-border dark:border-earth-500 rounded-lg text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-earth-700"
          >
            Cancel
          </button>
          <button
            onClick={() => updateMutation.mutate()}
            disabled={updateMutation.isPending}
            className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 flex items-center gap-2"
          >
            {updateMutation.isPending ? (
              <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            Save Changes
          </button>
        </div>
      </div>
    </div>
  )
}
