/**
 * Shift Swap Board View
 *
 * Displays shift swap listings in a grid
 */

import React from 'react'
import { Listing } from '../../pages/ShiftSwapBoard'

interface Props {
  listings: Listing[]
  onListingClick: (listing: Listing) => void
  isLoading?: boolean
}

export const ShiftSwapBoardView: React.FC<Props> = ({
  listings,
  onListingClick,
  isLoading = false,
}) => {
  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }

  const formatTime = (timeStr: string) => {
    const [hours, minutes] = timeStr.split(':')
    const hour = parseInt(hours)
    const ampm = hour >= 12 ? 'PM' : 'AM'
    const displayHour = hour % 12 || 12
    return `${displayHour}:${minutes} ${ampm}`
  }

  const getShiftTypeColor = (type: string) => {
    switch (type) {
      case 'opening': return '#FF6B6B'
      case 'closing': return '#4ECDC4'
      case 'mid_day': return '#95E1D3'
      case 'partial': return '#FFE66D'
      default: return '#999'
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'open': return <span className="badge badge-green">Open</span>
      case 'claimed': return <span className="badge badge-yellow">Claimed</span>
      case 'completed': return <span className="badge badge-blue">Completed</span>
      case 'withdrawn': return <span className="badge badge-gray">Withdrawn</span>
      case 'expired': return <span className="badge badge-red">Expired</span>
      default: return null
    }
  }

  return (
    <div className="shift-swap-board-view">
      <div className="listings-grid">
        {listings.map((listing) => (
          <div
            key={listing.id}
            className="listing-card"
            onClick={() => onListingClick(listing)}
            role="button"
            tabIndex={0}
            onKeyPress={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                onListingClick(listing)
              }
            }}
          >
            <div className="card-header">
              <div className="shift-type-badge" style={{ backgroundColor: getShiftTypeColor(listing.shift_type) }}>
                {listing.shift_type.toUpperCase()}
              </div>
              <div className="listing-type-badge">
                {listing.listing_type === 'giving_away' ? '📤 Offering' : '📥 Seeking'}
              </div>
            </div>

            <div className="card-body">
              <div className="date-time">
                <span className="date">{formatDate(listing.shift_date)}</span>
                <span className="time">
                  {formatTime(listing.shift_start_time)} - {formatTime(listing.shift_end_time)}
                </span>
              </div>

              {listing.is_partial && listing.partial_description && (
                <div className="partial-info">
                  <small>Partial: {listing.partial_description}</small>
                </div>
              )}

              <div className="branch-info">
                <span className="branch-name">{listing.branch_name || 'Branch'}</span>
              </div>

              {listing.description && (
                <p className="description">{listing.description.substring(0, 100)}</p>
              )}

              <div className="staff-info">
                <span className="staff-name">{listing.user_name || 'Staff Member'}</span>
              </div>
            </div>

            <div className="card-footer">
              <div className="status">
                {getStatusBadge(listing.status)}
              </div>
              {listing.listing_type === 'giving_away' && listing.status === 'open' && (
                <button className="btn btn-sm btn-primary">
                  I'll Take It
                </button>
              )}
              {listing.listing_type === 'looking_for' && listing.status === 'open' && (
                <button className="btn btn-sm btn-secondary">
                  I Can Help
                </button>
              )}
              {listing.claims_count && listing.claims_count > 0 && (
                <span className="claims-badge">{listing.claims_count} claim{listing.claims_count > 1 ? 's' : ''}</span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default ShiftSwapBoardView
