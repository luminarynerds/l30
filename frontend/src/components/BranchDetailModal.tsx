import { useState, useEffect } from 'react'
import { MapPin, Phone, Mail, Globe, Clock, Navigation2, Accessibility, Users, Wrench, Truck, Zap } from 'lucide-react'
import { Branch, getBranchHours, getBranchTypeLabel, formatBranchAddress, isBranchOpen } from '@/api/branch-api'
import { Modal } from './ui/Modal'

interface BranchDetailModalProps {
  branch: Branch
  isOpen: boolean
  onClose: () => void
}

export function BranchDetailModal({ branch, isOpen, onClose }: BranchDetailModalProps) {
  const [hours, setHours] = useState<any[] | null>(null)
  const [hoursLoading, setHoursLoading] = useState(false)
  const [isCurrentlyOpen, setIsCurrentlyOpen] = useState(false)

  useEffect(() => {
    if (!isOpen) {
      setHours(null)
      return
    }

    async function loadHours() {
      try {
        setHoursLoading(true)
        const branchHours = await getBranchHours(branch.id)
        setHours(branchHours)
        setIsCurrentlyOpen(isBranchOpen(branchHours))
      } catch (_err) {
        console.error('Failed to load branch hours:', _err)
        setHours([])
      } finally {
        setHoursLoading(false)
      }
    }

    loadHours()
  }, [isOpen, branch.id])

  const getDirectionsUrl = () => {
    if (branch.latitude && branch.longitude) {
      return `https://www.google.com/maps/dir/?api=1&destination=${branch.latitude},${branch.longitude}`
    }
    return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(formatBranchAddress(branch))}`
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'open':
        return 'bg-green-100 text-green-800'
      case 'closed':
        return 'bg-red-100 text-red-800'
      case 'renovating':
        return 'bg-yellow-100 text-yellow-800'
      case 'temporary_closed':
        return 'bg-orange-100 text-orange-800'
      case 'planned':
        return 'bg-blue-100 text-blue-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const formatStatus = (status: string) => {
    return status
      .split('_')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ')
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={branch.name}
      size="2xl"
      footer={
        <>
          <a
            href={getDirectionsUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors min-h-[44px] min-w-[44px]"
          >
            <Navigation2 className="w-4 h-4" />
            <span>Get Directions</span>
          </a>
          <button
            onClick={onClose}
            className="flex items-center justify-center px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors min-h-[44px] min-w-[44px]"
          >
            Close
          </button>
        </>
      }
    >
      {/* Branch type and status badges */}
      <div className="flex items-center gap-2 mb-6 flex-wrap">
        <span
          className={`px-3 py-1 text-sm font-medium rounded-full ${
            branch.branch_type === 'bookmobile'
              ? 'bg-purple-100 text-purple-800'
              : branch.branch_type === 'main'
                ? 'bg-blue-100 text-blue-800'
                : 'bg-gray-100 text-gray-800'
          }`}
        >
          {getBranchTypeLabel(branch.branch_type)}
        </span>
        <span className={`px-3 py-1 text-sm font-medium rounded-full ${getStatusColor(branch.status)}`}>
          {formatStatus(branch.status)}
        </span>
      </div>

      <div className="space-y-6">
        {/* Address */}
        <div>
          <div className="flex items-start gap-3">
            <MapPin className="w-5 h-5 text-gray-400 flex-shrink-0 mt-1" />
            <div>
              <p className="text-sm font-medium text-gray-500">Address</p>
              <p className="text-gray-900 mt-1">{formatBranchAddress(branch)}</p>
            </div>
          </div>
        </div>

        {/* Contact Information */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {branch.phone && (
            <div className="flex items-start gap-3">
              <Phone className="w-5 h-5 text-gray-400 flex-shrink-0 mt-1" />
              <div>
                <p className="text-sm font-medium text-gray-500">Phone</p>
                <a
                  href={`tel:${branch.phone}`}
                  className="text-blue-600 hover:underline mt-1 block"
                >
                  {branch.phone}
                </a>
              </div>
            </div>
          )}

          {branch.email && (
            <div className="flex items-start gap-3">
              <Mail className="w-5 h-5 text-gray-400 flex-shrink-0 mt-1" />
              <div>
                <p className="text-sm font-medium text-gray-500">Email</p>
                <a
                  href={`mailto:${branch.email}`}
                  className="text-blue-600 hover:underline mt-1 block break-all"
                >
                  {branch.email}
                </a>
              </div>
            </div>
          )}

          {branch.website && (
            <div className="flex items-start gap-3 sm:col-span-2">
              <Globe className="w-5 h-5 text-gray-400 flex-shrink-0 mt-1" />
              <div>
                <p className="text-sm font-medium text-gray-500">Website</p>
                <a
                  href={branch.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline mt-1 block break-all"
                >
                  {branch.website}
                </a>
              </div>
            </div>
          )}
        </div>

        {/* Hours */}
        {hours && hours.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Clock className="w-5 h-5 text-gray-400" />
              <p className="text-sm font-medium text-gray-500">Hours</p>
              {isCurrentlyOpen && (
                <span className="px-2 py-1 text-xs font-medium bg-green-100 text-green-800 rounded-full">
                  Open Now
                </span>
              )}
            </div>
            {hoursLoading ? (
              <p className="text-gray-600 text-sm">Loading hours...</p>
            ) : (
              <div className="space-y-1 text-sm text-gray-600">
                {hours.map((hour) => (
                  <div key={hour.id} className="flex justify-between">
                    <span className="capitalize">{hour.day_of_week}</span>
                    <span>
                      {hour.is_closed ? (
                        'Closed'
                      ) : hour.open_time && hour.close_time ? (
                        `${hour.open_time} - ${hour.close_time}`
                      ) : (
                        'Hours not available'
                      )}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Facilities & Amenities */}
        <div>
          <p className="text-sm font-medium text-gray-500 mb-3">Facilities & Amenities</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {branch.is_ada_accessible && (
              <div className="flex items-center gap-2 text-gray-700">
                <Accessibility className="w-4 h-4 text-blue-600" />
                <span className="text-sm">ADA Accessible</span>
              </div>
            )}
            {branch.has_meeting_rooms && (
              <div className="flex items-center gap-2 text-gray-700">
                <Users className="w-4 h-4 text-blue-600" />
                <span className="text-sm">Meeting Rooms</span>
              </div>
            )}
            {branch.has_makerspace && (
              <div className="flex items-center gap-2 text-gray-700">
                <Wrench className="w-4 h-4 text-blue-600" />
                <span className="text-sm">Makerspace</span>
              </div>
            )}
            {branch.has_computer_lab && (
              <div className="flex items-center gap-2 text-gray-700">
                <Zap className="w-4 h-4 text-blue-600" />
                <span className="text-sm">Computer Lab</span>
              </div>
            )}
            {branch.has_drive_through && (
              <div className="flex items-center gap-2 text-gray-700">
                <Truck className="w-4 h-4 text-blue-600" />
                <span className="text-sm">Drive-Through</span>
              </div>
            )}
            {branch.has_self_checkout && (
              <div className="flex items-center gap-2 text-gray-700">
                <Zap className="w-4 h-4 text-blue-600" />
                <span className="text-sm">Self-Checkout</span>
              </div>
            )}
            {branch.has_book_drop && (
              <div className="flex items-center gap-2 text-gray-700">
                <Navigation2 className="w-4 h-4 text-blue-600" />
                <span className="text-sm">Book Drop</span>
              </div>
            )}
          </div>
          {!branch.is_ada_accessible &&
            !branch.has_meeting_rooms &&
            !branch.has_makerspace &&
            !branch.has_computer_lab &&
            !branch.has_drive_through &&
            !branch.has_self_checkout &&
            !branch.has_book_drop && (
              <p className="text-gray-500 text-sm italic">No special amenities listed</p>
            )}
        </div>

        {/* Additional Info */}
        {(branch.square_footage || branch.parking_spaces) && (
          <div>
            <p className="text-sm font-medium text-gray-500 mb-3">Details</p>
            <div className="space-y-2 text-sm text-gray-600">
              {branch.square_footage && (
                <p>Square Footage: {branch.square_footage.toLocaleString()}</p>
              )}
              {branch.parking_spaces && <p>Parking Spaces: {branch.parking_spaces}</p>}
            </div>
          </div>
        )}
      </div>
    </Modal>
  )
}

export default BranchDetailModal
