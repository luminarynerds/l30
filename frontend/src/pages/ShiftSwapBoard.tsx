/**
 * Shift Swap Board
 *
 * Main page for staff to post and claim shift swaps
 */

import React, { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { shiftSwapApi } from '../api/shift-swap-api'
import ShiftSwapBoardView from '../components/shift-swap/ShiftSwapBoardView'
import CreateListingModal from '../components/shift-swap/CreateListingModal'
import ListingDetailsModal from '../components/shift-swap/ListingDetailsModal'
import ShiftSwapNotifications from '../components/shift-swap/ShiftSwapNotifications'
import PreferencesPanel from '../components/shift-swap/PreferencesPanel'
import ReliabilityScore from '../components/shift-swap/ReliabilityScore'
import '../styles/shift-swap-board.css'

export interface Listing {
  id: number
  user_id: number
  branch_id: number
  listing_type: 'giving_away' | 'looking_for'
  shift_date: string
  shift_start_time: string
  shift_end_time: string
  shift_type: 'opening' | 'closing' | 'mid_day' | 'full_day' | 'partial'
  is_partial: boolean
  partial_description?: string
  status: 'open' | 'claimed' | 'completed' | 'withdrawn' | 'expired'
  description?: string
  created_at: string
  updated_at: string
  user_name?: string
  branch_name?: string
  claims_count?: number
  is_owner?: boolean
  has_claimed?: boolean
}

interface Notification {
  id: number
  user_id: number
  notification_type: string
  title: string
  message: string
  is_read: boolean
  created_at: string
}

export const ShiftSwapBoard: React.FC = () => {
  const { user } = useAuth()
  const [listings, setListings] = useState<Listing[]>([])
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [selectedListing, setSelectedListing] = useState<Listing | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showListingDetails, setShowListingDetails] = useState(false)
  const [showPreferences, setShowPreferences] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [tab, setTab] = useState<'board' | 'my-swaps' | 'matches'>('board')

  // Filter states
  const [filterBranch, setFilterBranch] = useState<number | null>(null)
  const [filterType, setFilterType] = useState<'giving_away' | 'looking_for' | null>(null)
  const [filterDateFrom, setFilterDateFrom] = useState<string>('')
  const [filterDateTo, setFilterDateTo] = useState<string>('')

  // Load listings
  useEffect(() => {
    loadListings()
    loadNotifications()
    const interval = setInterval(loadNotifications, 30000) // Refresh every 30 seconds
    return () => clearInterval(interval)
  }, [filterBranch, filterType, filterDateFrom, filterDateTo])

  const loadListings = async () => {
    try {
      setLoading(true)
      setError(null)
      const params: any = {}
      if (filterBranch) params.branch_id = filterBranch
      if (filterType) params.listing_type = filterType
      if (filterDateFrom) params.date_from = filterDateFrom
      if (filterDateTo) params.date_to = filterDateTo

      const response = await shiftSwapApi.getListings(params)
      setListings(response.listings)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load listings')
      console.error('Error loading listings:', err)
    } finally {
      setLoading(false)
    }
  }

  const loadNotifications = async () => {
    try {
      const response = await shiftSwapApi.getNotifications()
      setNotifications(response.notifications)
    } catch (err: unknown) {
      console.error('Error loading notifications:', err)
    }
  }

  const handleCreateListing = async (data: any) => {
    try {
      await shiftSwapApi.createListing(data)
      setShowCreateModal(false)
      loadListings()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create listing')
    }
  }

  const handleClaimShift = async (listingId: number, claimData: any) => {
    try {
      await shiftSwapApi.claimShift(listingId, claimData)
      setShowListingDetails(false)
      setSelectedListing(null)
      loadListings()
      loadNotifications()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to claim shift')
    }
  }

  const handleListingClick = (listing: Listing) => {
    setSelectedListing(listing)
    setShowListingDetails(true)
  }

  const myListings = listings.filter(l => l.is_owner && l.status !== 'completed')
  const availableListings = listings.filter(l => !l.is_owner && l.status === 'open')

  return (
    <div className="shift-swap-board">
      <header className="board-header">
        <h1>Shift Swap Board</h1>
        <div className="header-actions">
          {user && (
            <>
              <ReliabilityScore userId={user.id} />
              <ShiftSwapNotifications
                notifications={notifications}
                onNotificationClick={loadListings}
              />
              <button
                className="btn btn-primary"
                onClick={() => setShowCreateModal(true)}
              >
                + Post Shift
              </button>
              <button
                className="btn btn-secondary"
                onClick={() => setShowPreferences(!showPreferences)}
              >
                ⚙️ Preferences
              </button>
            </>
          )}
        </div>
      </header>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
          <button onClick={() => setError(null)} className="close">
            ×
          </button>
        </div>
      )}

      {showPreferences && <PreferencesPanel onClose={() => setShowPreferences(false)} />}

      <div className="board-tabs">
        <button
          className={`tab ${tab === 'board' ? 'active' : ''}`}
          onClick={() => setTab('board')}
        >
          All Shifts
        </button>
        <button
          className={`tab ${tab === 'my-swaps' ? 'active' : ''}`}
          onClick={() => setTab('my-swaps')}
        >
          My Swaps ({myListings.length})
        </button>
        <button
          className={`tab ${tab === 'matches' ? 'active' : ''}`}
          onClick={() => setTab('matches')}
        >
          Matches
        </button>
      </div>

      {tab === 'board' && (
        <>
          <div className="filters">
            <div className="filter-group">
              <label>Listing Type:</label>
              <select
                value={filterType || ''}
                onChange={(e) => setFilterType(e.target.value as any || null)}
              >
                <option value="">All</option>
                <option value="giving_away">Giving Away</option>
                <option value="looking_for">Looking For</option>
              </select>
            </div>

            <div className="filter-group">
              <label>Date From:</label>
              <input
                type="date"
                value={filterDateFrom}
                onChange={(e) => setFilterDateFrom(e.target.value)}
              />
            </div>

            <div className="filter-group">
              <label>Date To:</label>
              <input
                type="date"
                value={filterDateTo}
                onChange={(e) => setFilterDateTo(e.target.value)}
              />
            </div>

            <button className="btn btn-secondary" onClick={() => {
              setFilterBranch(null)
              setFilterType(null)
              setFilterDateFrom('')
              setFilterDateTo('')
            }}>
              Clear Filters
            </button>
          </div>

          {loading ? (
            <div className="loading">Loading shifts...</div>
          ) : availableListings.length === 0 ? (
            <div className="empty-state">
              <p>No shifts available for swapping</p>
              <p className="text-muted">Check back later or post your own shift!</p>
            </div>
          ) : (
            <ShiftSwapBoardView
              listings={availableListings}
              onListingClick={handleListingClick}
              isLoading={loading}
            />
          )}
        </>
      )}

      {tab === 'my-swaps' && (
        <div className="my-swaps-section">
          {myListings.length === 0 ? (
            <div className="empty-state">
              <p>You haven't posted any swaps yet</p>
              <button
                className="btn btn-primary"
                onClick={() => setShowCreateModal(true)}
              >
                Post Your First Shift
              </button>
            </div>
          ) : (
            <ShiftSwapBoardView
              listings={myListings}
              onListingClick={handleListingClick}
              isLoading={loading}
            />
          )}
        </div>
      )}

      {tab === 'matches' && (
        <div className="matches-section">
          <p className="text-muted">Automatic matches coming soon</p>
        </div>
      )}

      {showCreateModal && (
        <CreateListingModal
          onClose={() => setShowCreateModal(false)}
          onSubmit={handleCreateListing}
        />
      )}

      {showListingDetails && selectedListing && (
        <ListingDetailsModal
          listing={selectedListing}
          onClose={() => {
            setShowListingDetails(false)
            setSelectedListing(null)
          }}
          onClaim={handleClaimShift}
          onRefresh={loadListings}
        />
      )}
    </div>
  )
}

export default ShiftSwapBoard
