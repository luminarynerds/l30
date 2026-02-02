import React from 'react'
import { X, Download, Printer } from 'lucide-react'
import type { MeetingMinutes } from './MinutesSection'

interface MinutesDetailModalProps {
  minutes: MeetingMinutes
  onClose: () => void
}

export default function MinutesDetailModal({
  minutes,
  onClose,
}: MinutesDetailModalProps): React.ReactElement {
  const handlePrint = () => {
    window.print()
  }

  const handleDownload = () => {
    const title = minutes.meeting_title || `Meeting #${minutes.meeting_id}`
    const attendees = minutes.members_present?.join(', ') || 'N/A'
    const content = `
${title}
Meeting Date: ${minutes.meeting_date ? new Date(minutes.meeting_date).toLocaleDateString() : 'N/A'}
Status: ${minutes.status}
Attendees: ${attendees}

MEETING MINUTES
===============
${minutes.notes || 'No notes recorded'}

Generated on: ${new Date().toLocaleDateString()}
    `.trim()

    const element = document.createElement('a')
    element.setAttribute('href', 'data:text/plain;charset=utf-8,' + encodeURIComponent(content))
    element.setAttribute('download', `${title.replace(/\s+/g, '_')}.txt`)
    element.style.display = 'none'
    document.body.appendChild(element)
    element.click()
    document.body.removeChild(element)
  }

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-earth-800 rounded-2xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white dark:bg-earth-800 border-b border-lsc-200 dark:border-earth-700 p-6 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
              {minutes.meeting_title || `Meeting #${minutes.meeting_id} Minutes`}
            </h2>
            <span
              className={`inline-block mt-2 px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(
                minutes.status
              )}`}
            >
              {minutes.status}
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-lg transition-colors"
          >
            <X className="w-6 h-6 text-lsc-dark dark:text-lsc-cream" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 bg-lsc-cream dark:bg-earth-700/50 rounded-lg">
            {minutes.meeting_title && (
              <div>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                  Meeting
                </p>
                <p className="font-semibold text-lsc-dark dark:text-lsc-cream">
                  {minutes.meeting_title}
                </p>
              </div>
            )}
            {minutes.meeting_date && (
              <div>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                  Date
                </p>
                <p className="font-semibold text-lsc-dark dark:text-lsc-cream">
                  {new Date(minutes.meeting_date).toLocaleDateString()}
                </p>
              </div>
            )}
            {minutes.members_present && minutes.members_present.length > 0 && (
              <div>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                  Attendees
                </p>
                <p className="font-semibold text-lsc-dark dark:text-lsc-cream">
                  {minutes.members_present.join(', ')}
                </p>
              </div>
            )}
          </div>

          {/* Minutes Content */}
          <div>
            <h3 className="text-lg font-bold text-lsc-dark dark:text-lsc-cream mb-3">
              Meeting Notes
            </h3>
            <div className="p-4 bg-lsc-cream dark:bg-earth-700/50 rounded-lg">
              <p className="text-lsc-dark dark:text-lsc-cream whitespace-pre-wrap font-mono text-sm leading-relaxed">
                {minutes.notes || 'No notes recorded'}
              </p>
            </div>
          </div>

          {/* Sections */}
          {minutes.sections && minutes.sections.length > 0 && (
            <div>
              <h3 className="text-lg font-bold text-lsc-dark dark:text-lsc-cream mb-3">
                Meeting Sections
              </h3>
              <div className="space-y-3">
                {minutes.sections.map((section: unknown, index: number) => (
                  <div key={section.id ?? `section-${section.title}-${index}`} className="p-4 bg-lsc-cream dark:bg-earth-700/50 rounded-lg">
                    <p className="font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                      {section.title || `Section ${index + 1}`}
                    </p>
                    <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-sm">
                      {section.content || section.notes || 'No content'}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Document Info */}
          <div className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60 pt-4 border-t border-lsc-200 dark:border-earth-700">
            <p>Created: {new Date(minutes.created_at).toLocaleDateString()}</p>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-4 border-t border-lsc-200 dark:border-earth-700">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-2 rounded-lg border border-lsc-200 dark:border-earth-700 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-earth-700 transition-colors font-medium"
            >
              Close
            </button>
            <button
              onClick={handleDownload}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 hover:bg-blue-200 dark:hover:bg-blue-900/50 rounded-lg font-medium transition-colors"
            >
              <Download className="w-4 h-4" />
              Download
            </button>
            <button
              onClick={handlePrint}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg font-medium transition-colors"
            >
              <Printer className="w-4 h-4" />
              Print
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function getStatusColor(status: string) {
  switch (status) {
    case 'PUBLISHED':
      return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
    case 'APPROVED':
      return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300'
    case 'DRAFT':
      return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300'
    default:
      return 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300'
  }
}
