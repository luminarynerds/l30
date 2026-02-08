import React from 'react'
import { Calendar, Clock, MapPin, FileText, Edit2 } from 'lucide-react'
import type { BoardMeeting } from './MeetingsSection'
import { Modal } from '../ui/Modal'

interface MeetingDetailModalProps {
  meeting: BoardMeeting
  onClose: () => void
  onEdit?: () => void
  userRole: string
}

export default function MeetingDetailModal({
  meeting,
  onClose,
  onEdit,
  userRole,
}: MeetingDetailModalProps): React.ReactElement {
  const isAdmin = ['ADMIN', 'SUPER_ADMIN'].includes(userRole)

  const footerContent = (
    <>
      <button
        onClick={onClose}
        className="flex-1 px-4 py-2 rounded-lg border border-lsc-200 dark:border-earth-700 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-earth-700 transition-colors font-medium"
      >
        Close
      </button>
      {isAdmin && onEdit && (
        <button
          onClick={onEdit}
          className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg font-medium transition-colors"
        >
          <Edit2 className="w-4 h-4" />
          Edit
        </button>
      )}
    </>
  )

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title="Meeting Details"
      size="lg"
      footer={footerContent}
    >
      <div className="space-y-6">
        {/* Title and Status */}
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h3 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
              {meeting.title}
            </h3>
            <span
              className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(
                meeting.status
              )}`}
            >
              {meeting.status.replace('_', ' ')}
            </span>
          </div>
          {meeting.description && (
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70">{meeting.description}</p>
          )}
        </div>

        {/* Details Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 bg-lsc-cream dark:bg-earth-700/50 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <Calendar className="w-5 h-5 text-lsc-orange" />
              <span className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">
                Date
              </span>
            </div>
            <p className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
              {new Date(meeting.scheduled_date).toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </p>
          </div>

          <div className="p-4 bg-lsc-cream dark:bg-earth-700/50 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <Clock className="w-5 h-5 text-lsc-orange" />
              <span className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">
                Time
              </span>
            </div>
            <p className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
              {meeting.start_time}
              {meeting.end_time && ` - ${meeting.end_time}`}
            </p>
          </div>
        </div>

        {/* Location */}
        {meeting.location && (
          <div className="p-4 bg-lsc-cream dark:bg-earth-700/50 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <MapPin className="w-5 h-5 text-lsc-orange" />
              <span className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">
                Location
              </span>
            </div>
            <p className="text-lsc-dark dark:text-lsc-cream">{meeting.location}</p>
          </div>
        )}

        {/* Agenda */}
        {meeting.agenda && (
          <div>
            <div className="flex items-center gap-2 mb-3">
              <FileText className="w-5 h-5 text-lsc-orange" />
              <span className="font-medium text-lsc-dark dark:text-lsc-cream">Agenda</span>
            </div>
            <div className="p-4 bg-lsc-cream dark:bg-earth-700/50 rounded-lg">
              <p className="text-lsc-dark dark:text-lsc-cream whitespace-pre-wrap">
                {meeting.agenda}
              </p>
            </div>
          </div>
        )}

        {/* Additional Info */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-lsc-200 dark:border-earth-700">
          {meeting.attendees && (
            <div>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                Attendees
              </p>
              <p className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
                {meeting.attendees}
              </p>
            </div>
          )}
          {meeting.meeting_minutes_id && (
            <div>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                Meeting Minutes
              </p>
              <span className="inline-block px-3 py-1 bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 rounded-full text-sm font-medium">
                Published
              </span>
            </div>
          )}
        </div>
      </div>
    </Modal>
  )
}

function getStatusColor(status: string) {
  switch (status) {
    case 'COMPLETED':
      return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
    case 'IN_PROGRESS':
      return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300'
    case 'SCHEDULED':
      return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300'
    case 'CANCELLED':
      return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
    default:
      return 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300'
  }
}
