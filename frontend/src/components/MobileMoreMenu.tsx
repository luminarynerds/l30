import { useState, useEffect, useRef } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { MoreHorizontal, X, Sun, Moon, UserCircle, Sparkles, GraduationCap, User, LogIn, LogOut, Monitor, MessageCircle } from 'lucide-react'
import FocusTrap from 'focus-trap-react'
import { usePreferences } from '../contexts/PreferencesContext'
import { useAuth } from '../contexts/AuthContext'
import { clsx } from '@/utils/helpers'

interface MobileMoreMenuProps {
  onOpenAuth: () => void
}


export default function MobileMoreMenu({ onOpenAuth }: MobileMoreMenuProps): React.ReactElement {
  const [isOpen, setIsOpen] = useState(false)
  const location = useLocation()
  const { preferences, updatePreferences } = usePreferences()
  const { isAuthenticated, logout, user } = useAuth()
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const triggerButtonRef = useRef<HTMLButtonElement>(null)

  const isDark = preferences.theme === 'dark' ||
    (preferences.theme === 'system' && typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches)

  const toggleTheme = () => {
    updatePreferences({ theme: isDark ? 'light' : 'dark' })
  }

  // Close menu when route changes
  useEffect(() => {
    setIsOpen(false)
  }, [location.pathname])

  // Close menu on escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false)
    }
    if (isOpen) {
      document.addEventListener('keydown', handleEscape)
      return () => document.removeEventListener('keydown', handleEscape)
    }
  }, [isOpen])

  // Prevent body scroll when menu is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
      return () => {
        document.body.style.overflow = ''
      }
    }
  }, [isOpen])

  const isActive = (path: string): boolean => {
    return location.pathname.startsWith(path)
  }

  const menuItems = [
    { to: '/programs', label: 'Reading Programs', icon: GraduationCap },
    { to: '/digital', label: 'Digital Resources', icon: Monitor },
    { to: '/ai', label: 'AI Tools', icon: Sparkles },
    { to: '/ask-librarian', label: 'Ask a Librarian', icon: MessageCircle },
    { to: '/learn', label: 'Learn', icon: GraduationCap },
    { to: '/accessibility', label: 'Accessibility', icon: UserCircle },
  ]

  const handleSignIn = () => {
    setIsOpen(false)
    onOpenAuth()
  }

  const handleSignOut = () => {
    logout()
    setIsOpen(false)
  }

  return (
    <>
      {/* More button for bottom nav - Enhanced touch target */}
      <button
        ref={triggerButtonRef}
        onClick={() => setIsOpen(true)}
        className={clsx(
          'flex flex-col items-center justify-center gap-1 px-3 py-3 min-w-[64px] min-h-[64px] flex-1 rounded-none transition-colors touch-manipulation',
          isOpen
            ? 'text-lsc-orange dark:text-lsc-orange-light'
            : 'text-lsc-dark hover:text-lsc-orange dark:text-lsc-cream dark:hover:text-lsc-orange'
        )}
        aria-label="More options"
        aria-expanded={isOpen}
        aria-haspopup="dialog"
      >
        <MoreHorizontal aria-hidden="true" className="w-6 h-6" />
        <span className="text-xs whitespace-nowrap leading-tight">More</span>
      </button>

      {/* Focus-trapped modal content */}
      {isOpen && (
        <FocusTrap
          active={isOpen}
          focusTrapOptions={{
            initialFocus: () => closeButtonRef.current,
            allowOutsideClick: true,
            escapeDeactivates: false, // We handle Escape manually
            fallbackFocus: () => closeButtonRef.current || document.body,
            returnFocusOnDeactivate: true,
            onDeactivate: () => {
              // Return focus to trigger button when modal closes
              triggerButtonRef.current?.focus()
            },
          }}
        >
          <div>
            {/* Backdrop */}
            <div
              className="fixed inset-0 bg-black/50 z-40"
              onClick={() => setIsOpen(false)}
              aria-hidden="true"
            />

            {/* Bottom sheet menu */}
            <div
              className={clsx(
                'fixed left-0 right-0 bottom-0 bg-lsc-cream dark:bg-lsc-brown rounded-t-3xl z-50 transform',
                // Only animate slide-up when motion is safe
                'motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out',
                // Instant appearance when motion is reduced
                isOpen ? 'translate-y-0' : 'translate-y-full'
              )}
              style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
              role="dialog"
              aria-modal="true"
              aria-label="More options menu"
            >
              {/* Handle bar */}
              <div className="flex justify-center pt-3 pb-2">
                <div className="w-10 h-1 bg-lsc-border dark:bg-lsc-dark/30 rounded-full" />
              </div>

              {/* Header */}
              <div className="flex items-center justify-between px-4 pb-3 border-b border-lsc-border dark:border-lsc-dark/30">
                <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">More Options</h2>
                <button
                  ref={closeButtonRef}
                  onClick={() => setIsOpen(false)}
                  className="p-3 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full hover:bg-lsc-border dark:hover:bg-lsc-dark/30 transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-orange touch-manipulation"
                  aria-label="Close menu"
                >
                  <X aria-hidden="true" className="w-5 h-5 text-lsc-dark dark:text-lsc-cream" />
                </button>
              </div>

              {/* User info if authenticated */}
              {isAuthenticated && user && (
                <div className="px-4 py-3 border-b border-lsc-border dark:border-lsc-dark/30">
                  <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60">Signed in as</p>
                  <p className="font-medium text-lsc-dark dark:text-lsc-cream">{user.first_name} {user.last_name}</p>
                </div>
              )}

              {/* Menu items */}
              <nav className="px-2 py-2" role="navigation" aria-label="Additional navigation">
                {menuItems.map(({ to, label, icon: Icon }) => (
                  <Link
                    key={to}
                    to={to}
                    className={clsx(
                      'flex items-center gap-3 px-4 py-3 min-h-[48px] rounded-xl transition-colors touch-manipulation',
                      isActive(to)
                        ? 'bg-lsc-orange/10 text-lsc-orange'
                        : 'text-lsc-dark dark:text-lsc-cream hover:bg-lsc-border dark:hover:bg-lsc-dark/30'
                    )}
                    aria-current={isActive(to) ? 'page' : undefined}
                  >
                    <Icon aria-hidden="true" className="w-5 h-5" />
                    <span className="text-base">{label}</span>
                  </Link>
                ))}

                {/* Theme toggle */}
                <button
                  onClick={toggleTheme}
                  className="w-full flex items-center gap-3 px-4 py-3 min-h-[48px] rounded-xl text-lsc-dark dark:text-lsc-cream hover:bg-lsc-border dark:hover:bg-lsc-dark/30 transition-colors touch-manipulation"
                >
                  {isDark ? (
                    <Sun aria-hidden="true" className="w-5 h-5" />
                  ) : (
                    <Moon aria-hidden="true" className="w-5 h-5" />
                  )}
                  <span className="text-base">{isDark ? 'Light Mode' : 'Dark Mode'}</span>
                </button>
              </nav>

              {/* Auth action */}
              <div className="px-4 py-3 border-t border-lsc-border dark:border-lsc-dark/30">
                {isAuthenticated ? (
                  <button
                    onClick={handleSignOut}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-lsc-dark/10 dark:bg-lsc-cream/10 hover:bg-lsc-dark/20 dark:hover:bg-lsc-cream/20 text-lsc-dark dark:text-lsc-cream rounded-xl transition-colors"
                  >
                    <LogOut aria-hidden="true" className="w-5 h-5" />
                    <span className="font-medium">Sign Out</span>
                  </button>
                ) : (
                  <button
                    onClick={handleSignIn}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl transition-colors"
                  >
                    <LogIn aria-hidden="true" className="w-5 h-5" />
                    <span className="font-medium">Sign In</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </FocusTrap>
      )}
    </>
  )
}
