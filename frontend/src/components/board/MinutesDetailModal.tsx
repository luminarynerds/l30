import React from 'react'
import { Download, Printer } from 'lucide-react'
import type { MeetingMinutes } from './MinutesSection'
import { Modal } from '../ui/Modal'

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
    element.setAttribute('download', `${title.replace(/\+/g, '_')}.txt`)
    element.style.display = 'none'
    document.body.appendChild(element)
    element.click()
    document.body.removeChild(element)
  }

  const modalTitle = minutes.meeting_title || `Meeting #${minutes.meeting_id} Minutes`

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title={modalTitle}
      size="2xl"
    >
      {/* Status badge */}
      <div className="mb-4">
        <span
          className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(
            minutes.status
          )}`}
        >
          {minutes.status}
        </span>
      </div>

      {/* Content */}
      <div className="space-y-6">
          {/* Metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 bg-brand-cream dark:bg-earth-700/50 rounded-lg">
            {minutes.meeting_title && (
              <div>
                <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                  Meeting
                </p>
                <p className="font-semibold text-brand-dark dark:text-brand-cream">
                  {minutes.meeting_title}
                </p>
              </div>
            )}
            {minutes.meeting_date && (
              <div>
                <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                  Date
                </p>
                <p className="font-semibold text-brand-dark dark:text-brand-cream">
                  {new Date(minutes.meeting_date).toLocaleDateString()}
                </p>
              </div>
            )}
            {minutes.members_present && minutes.members_present.length > 0 && (
              <div>
                <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                  Attendees
                </p>
                <p className="font-semibold text-brand-dark dark:text-brand-cream">
                  {minutes.members_present.join(', ')}
                </p>
              </div>
            )}
          </div>

          {/* Minutes Content */}
          <div>
            <h3 className="text-lg font-bold text-brand-dark dark:text-brand-cream mb-3">
              Meeting Notes
            </h3>
            <div className="p-4 bg-brand-cream dark:bg-earth-700/50 rounded-lg">
              <p className="text-brand-dark dark:text-brand-cream whitespace-pre-wrap font-mono text-sm leading-relaxed">
                {minutes.notes || 'No notes recorded'}
              </p>
            </div>
          </div>

          {/* Sections */}
          {minutes.sections && minutes.sections.length > 0 && (
            <div>
              <h3 className="text-lg font-bold text-brand-dark dark:text-brand-cream mb-3">
                Meeting Sections
              </h3>
              <div className="space-y-3">
                {minutes.sections.map((section: unknown, index: number) => (
                  <div key={section.id ?? `section-${section.title}-${index}`} className="p-4 bg-brand-cream dark:bg-earth-700/50 rounded-lg">
                    <p className="font-medium text-brand-dark dark:text-brand-cream mb-1">
                      {section.title || `Section ${index + 1}`}
                    </p>
                    <p className="text-brand-dark/70 dark:text-brand-cream/70 text-sm">
                      {section.content || section.notes || 'No content'}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Document Info */}
          <div className="text-sm text-brand-dark/70 dark:text-brand-cream/70 pt-4 border-t border-earth-200 dark:border-earth-700">
            <p>Created: {new Date(minutes.created_at).toLocaleDateString()}</p>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-4 border-t border-earth-200 dark:border-earth-700">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-2 rounded-lg border border-earth-200 dark:border-earth-700 text-brand-dark dark:text-brand-cream hover:bg-brand-cream dark:hover:bg-earth-700 transition-colors font-medium"
            >
              Close
            </button>
            <button
              onClick={handleDownload}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-earth-100 dark:bg-earth-800/30 text-earth-800 dark:text-brand-accent-light hover:bg-earth-200 dark:hover:bg-earth-800/50 rounded-lg font-medium transition-colors"
            >
              <Download className="w-4 h-4" />
              Download
            </button>
            <button
              onClick={handlePrint}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-lg font-medium transition-colors"
            >
              <Printer className="w-4 h-4" />
              Print
            </button>
          </div>
      </div>
    </Modal>
  )
}

function getStatusColor(status: string) {
  switch (status) {
    case 'PUBLISHED':
      return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
    case 'APPROVED':
      return 'bg-earth-100 text-earth-800 dark:bg-earth-800/30 dark:text-brand-accent-light'
    case 'DRAFT':
      return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300'
    default:
      return 'bg-earth-100 text-earth-800 dark:bg-earth-900/30 dark:text-earth-300'
  }
}
