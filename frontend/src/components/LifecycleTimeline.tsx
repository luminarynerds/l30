import { useState } from 'react'
import {
  Package,
  PackageCheck,
  FileText,
  CheckCircle,
  PlusCircle,
  BookOpen,
  ArrowUpFromLine,
  RefreshCw,
  Bookmark,
  Wrench,
  AlertTriangle,
  Settings,
  Clipboard,
  HelpCircle,
  Search,
  Tag,
  Check,
  X,
  Recycle,
  Trash2,
  MapPin,
  ArrowLeftRight,
  Pin,
  FileQuestion,
  type LucideIcon,
} from 'lucide-react'
import { LifecycleEvent, LifecycleEventType } from '../api/api'

interface LifecycleTimelineProps {
  events: LifecycleEvent[]
  loading?: boolean
}

const eventTypeLabels: Record<LifecycleEventType, string> = {
  ordered: 'Ordered',
  received: 'Received',
  cataloging_started: 'Cataloging Started',
  cataloged: 'Cataloged',
  copy_created: 'Copy Created',
  shelved: 'Shelved',
  checked_out: 'Checked Out',
  returned: 'Returned',
  renewed: 'Renewed',
  hold_placed: 'Hold Placed',
  hold_filled: 'Hold Filled',
  condition_changed: 'Condition Changed',
  damaged: 'Damaged',
  repaired: 'Repaired',
  inventoried: 'Inventoried',
  missing: 'Missing',
  found: 'Found',
  marked_for_weeding: 'Marked for Weeding',
  weeding_approved: 'Weeding Approved',
  weeding_rejected: 'Weeding Rejected',
  weeded: 'Weeded',
  disposed: 'Disposed',
  location_changed: 'Location Changed',
  transferred: 'Transferred',
  note_added: 'Note Added',
  other: 'Other',
}

const eventTypeColors: Record<LifecycleEventType, string> = {
  ordered: 'bg-blue-100 text-blue-800',
  received: 'bg-blue-100 text-blue-800',
  cataloging_started: 'bg-purple-100 text-purple-800',
  cataloged: 'bg-purple-100 text-purple-800',
  copy_created: 'bg-green-100 text-green-800',
  shelved: 'bg-green-100 text-green-800',
  checked_out: 'bg-yellow-100 text-yellow-800',
  returned: 'bg-green-100 text-green-800',
  renewed: 'bg-yellow-100 text-yellow-800',
  hold_placed: 'bg-orange-100 text-orange-800',
  hold_filled: 'bg-orange-100 text-orange-800',
  condition_changed: 'bg-earth-100 text-earth-800',
  damaged: 'bg-red-100 text-red-800',
  repaired: 'bg-blue-100 text-blue-800',
  inventoried: 'bg-indigo-100 text-indigo-800',
  missing: 'bg-red-100 text-red-800',
  found: 'bg-green-100 text-green-800',
  marked_for_weeding: 'bg-orange-100 text-orange-800',
  weeding_approved: 'bg-red-100 text-red-800',
  weeding_rejected: 'bg-green-100 text-green-800',
  weeded: 'bg-red-100 text-red-800',
  disposed: 'bg-red-100 text-red-800',
  location_changed: 'bg-earth-100 text-earth-800',
  transferred: 'bg-earth-100 text-earth-800',
  note_added: 'bg-earth-100 text-earth-800',
  other: 'bg-earth-100 text-earth-800',
}

const eventTypeIcons: Record<LifecycleEventType, LucideIcon> = {
  ordered: Package,
  received: PackageCheck,
  cataloging_started: FileText,
  cataloged: CheckCircle,
  copy_created: PlusCircle,
  shelved: BookOpen,
  checked_out: ArrowUpFromLine,
  returned: PackageCheck,
  renewed: RefreshCw,
  hold_placed: Bookmark,
  hold_filled: CheckCircle,
  condition_changed: Wrench,
  damaged: AlertTriangle,
  repaired: Settings,
  inventoried: Clipboard,
  missing: HelpCircle,
  found: Search,
  marked_for_weeding: Tag,
  weeding_approved: Check,
  weeding_rejected: X,
  weeded: Recycle,
  disposed: Trash2,
  location_changed: MapPin,
  transferred: ArrowLeftRight,
  note_added: Pin,
  other: FileQuestion,
}

export function LifecycleTimeline({ events, loading = false }: LifecycleTimelineProps) {
  const [expandedEvents, setExpandedEvents] = useState<Set<number>>(new Set())

  const toggleEvent = (eventId: number) => {
    setExpandedEvents(prev => {
      const newSet = new Set(prev)
      if (newSet.has(eventId)) {
        newSet.delete(eventId)
      } else {
        newSet.add(eventId)
      }
      return newSet
    })
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  if (loading) {
    return (
      <div className="motion-safe:animate-pulse space-y-4">
        <div className="h-20 bg-earth-200 rounded"></div>
        <div className="h-20 bg-earth-200 rounded"></div>
        <div className="h-20 bg-earth-200 rounded"></div>
      </div>
    )
  }

  if (!events || events.length === 0) {
    return (
      <div className="text-center py-8 text-earth-600">
        <p>No lifecycle events recorded yet.</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-earth-900 mb-4">
        Item Lifecycle History ({events.length} event{events.length !== 1 ? 's' : ''})
      </h3>

      <div className="relative border-l-2 border-earth-300 pl-6 space-y-6">
        {events.map((event, _index) => {
          const isExpanded = expandedEvents.has(event.id)
          const hasMetadata = event.metadata && Object.keys(event.metadata).length > 0

          return (
            <div key={event.id} className="relative">
              {/* Timeline dot */}
              <div className="absolute -left-[1.6rem] top-1 w-6 h-6 rounded-full bg-white border-2 border-earth-400 flex items-center justify-center">
                {(() => {
                  const IconComponent = eventTypeIcons[event.event_type]
                  return <IconComponent className="w-3 h-3" aria-hidden="true" />
                })()}
              </div>

              {/* Event card */}
              <div className="bg-white border border-earth-200 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${eventTypeColors[event.event_type]}`}>
                        {eventTypeLabels[event.event_type]}
                      </span>
                      <span className="text-xs text-earth-600">
                        {formatDate(event.created_at)}
                      </span>
                    </div>

                    {event.description && (
                      <p className="text-sm text-earth-700 mb-2">{event.description}</p>
                    )}

                    {event.performed_by_name && (
                      <p className="text-xs text-earth-600">
                        By: {event.performed_by_name}
                      </p>
                    )}
                  </div>

                  {hasMetadata && (
                    <button
                      onClick={() => toggleEvent(event.id)}
                      className="ml-4 text-sm text-blue-600 hover:text-blue-800"
                    >
                      {isExpanded ? 'Hide details' : 'Show details'}
                    </button>
                  )}
                </div>

                {/* Expanded metadata */}
                {isExpanded && hasMetadata && (
                  <div className="mt-3 pt-3 border-t border-earth-200">
                    <p className="text-xs font-semibold text-earth-700 mb-2">Details:</p>
                    <div className="bg-earth-50 rounded p-2">
                      <pre className="text-xs text-earth-600 overflow-x-auto">
                        {JSON.stringify(event.metadata, null, 2)}
                      </pre>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
