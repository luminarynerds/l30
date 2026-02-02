/**
 * PatronQuickActionsMenu Component
 *
 * A dropdown menu with quick actions for patron management.
 * Provides common actions without opening the full detail panel.
 */

import { useState, useRef, useEffect, useCallback } from 'react'
import {
  MoreHorizontal,
  ShoppingCart,
  Ban,
  CheckCircle,
  Bell,
  Copy,
  User,
  Star,
  StarOff,
  ExternalLink,
} from 'lucide-react'
import type { Patron } from '@/services/staff-api'
import toast from 'react-hot-toast'

// ==================== Types ====================

interface PatronQuickActionsMenuProps {
  patron: Patron
  isPinned: boolean
  onQuickCheckout: (patron: Patron) => void
  onBlockToggle: (patron: Patron) => void
  onSendNotification: (patron: Patron) => void
  onViewProfile: (patron: Patron) => void
  onTogglePin: (patronId: number) => void
  className?: string
}

// ==================== Component ====================

export default function PatronQuickActionsMenu({
  patron,
  isPinned,
  onQuickCheckout,
  onBlockToggle,
  onSendNotification,
  onViewProfile,
  onTogglePin,
  className = '',
}: PatronQuickActionsMenuProps): React.ReactElement {
  const [isOpen, setIsOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])

  // Handle keyboard navigation
  const handleKeyDown = useCallback((event: React.KeyboardEvent) => {
    if (event.key === 'Escape') {
      setIsOpen(false)
      buttonRef.current?.focus()
    }
  }, [])

  // Copy library card to clipboard
  const handleCopyLibraryCard = async () => {
    if (patron.library_card) {
      try {
        await navigator.clipboard.writeText(patron.library_card)
        toast.success('Library card number copied to clipboard')
      } catch {
        toast.error('Unable to copy to clipboard. Please try again.')
      }
    } else {
      toast.error('No library card number available')
    }
    setIsOpen(false)
  }

  // Action handlers that close the menu
  const handleQuickCheckout = () => {
    onQuickCheckout(patron)
    setIsOpen(false)
  }

  const handleBlockToggle = () => {
    onBlockToggle(patron)
    setIsOpen(false)
  }

  const handleSendNotification = () => {
    onSendNotification(patron)
    setIsOpen(false)
  }

  const handleViewProfile = () => {
    onViewProfile(patron)
    setIsOpen(false)
  }

  const handleTogglePin = () => {
    onTogglePin(patron.id)
    setIsOpen(false)
    toast.success(isPinned ? 'Patron unpinned successfully' : 'Patron pinned successfully')
  }

  return (
    <div className={`relative ${className}`} ref={menuRef}>
      <button
        ref={buttonRef}
        onClick={(e) => {
          e.stopPropagation()
          setIsOpen(!isOpen)
        }}
        className="p-1.5 rounded-lg text-lsc-dark/60 dark:text-lsc-cream/60 hover:text-lsc-dark dark:hover:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-lsc-brown/50 transition-colors"
        aria-label={`Actions for ${patron.first_name} ${patron.last_name}`}
        aria-expanded={isOpen}
        aria-haspopup="menu"
      >
        <MoreHorizontal className="w-5 h-5" aria-hidden="true" />
      </button>

      {isOpen && (
        <div
          role="menu"
          aria-label="Patron actions"
          onKeyDown={handleKeyDown}
          className="absolute right-0 top-full mt-1 w-52 bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg border border-lsc-border dark:border-earth-700 py-1 z-50"
        >
          {/* View Profile */}
          <button
            role="menuitem"
            onClick={handleViewProfile}
            className="w-full flex items-center gap-3 px-4 py-2.5 text-left text-sm text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-lsc-brown/50 transition-colors"
          >
            <User className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/70" aria-hidden="true" />
            <span>View Profile</span>
            <ExternalLink className="w-3 h-3 ml-auto text-lsc-dark/40 dark:text-lsc-cream/40" aria-hidden="true" />
          </button>

          {/* Quick Checkout */}
          <button
            role="menuitem"
            onClick={handleQuickCheckout}
            disabled={!patron.is_active}
            className="w-full flex items-center gap-3 px-4 py-2.5 text-left text-sm text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-lsc-brown/50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ShoppingCart className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" />
            <span>Quick Checkout</span>
            {!patron.is_active && (
              <span className="ml-auto text-xs text-red-500 dark:text-red-400">Blocked</span>
            )}
          </button>

          {/* Block/Unblock */}
          <button
            role="menuitem"
            onClick={handleBlockToggle}
            className="w-full flex items-center gap-3 px-4 py-2.5 text-left text-sm hover:bg-lsc-cream dark:hover:bg-lsc-brown/50 transition-colors"
          >
            {patron.is_active ? (
              <>
                <Ban className="w-4 h-4 text-red-500 dark:text-red-400" aria-hidden="true" />
                <span className="text-red-600 dark:text-red-400">Block Patron</span>
              </>
            ) : (
              <>
                <CheckCircle className="w-4 h-4 text-green-600 dark:text-green-400" aria-hidden="true" />
                <span className="text-green-600 dark:text-green-400">Unblock Patron</span>
              </>
            )}
          </button>

          {/* Divider */}
          <div className="my-1 border-t border-lsc-border dark:border-earth-700" role="separator" />

          {/* Send Notification */}
          <button
            role="menuitem"
            onClick={handleSendNotification}
            className="w-full flex items-center gap-3 px-4 py-2.5 text-left text-sm text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-lsc-brown/50 transition-colors"
          >
            <Bell className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/70" aria-hidden="true" />
            <span>Send Notification</span>
          </button>

          {/* Copy Library Card */}
          <button
            role="menuitem"
            onClick={handleCopyLibraryCard}
            disabled={!patron.library_card}
            className="w-full flex items-center gap-3 px-4 py-2.5 text-left text-sm text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-lsc-brown/50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Copy className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/70" aria-hidden="true" />
            <span>Copy Library Card</span>
          </button>

          {/* Divider */}
          <div className="my-1 border-t border-lsc-border dark:border-earth-700" role="separator" />

          {/* Pin/Unpin */}
          <button
            role="menuitem"
            onClick={handleTogglePin}
            className="w-full flex items-center gap-3 px-4 py-2.5 text-left text-sm text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-lsc-brown/50 transition-colors"
          >
            {isPinned ? (
              <>
                <StarOff className="w-4 h-4 text-amber-500" aria-hidden="true" />
                <span>Unpin Patron</span>
              </>
            ) : (
              <>
                <Star className="w-4 h-4 text-amber-500" aria-hidden="true" />
                <span>Pin to Favorites</span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  )
}
