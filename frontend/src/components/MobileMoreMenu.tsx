import { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  ArrowRightLeft,
  Briefcase,
  MoreHorizontal,
  X,
  Sun,
  Moon,
  UserCircle,
  Sparkles,
  GraduationCap,
  LogIn,
  LogOut,
  Monitor,
  MessageCircle,
  Heart,
  Database,
  BookOpen,
  Laptop,
  Globe,
  CreditCard,
  ShoppingCart,
  Users,
  BookMarked,
  Feather,
  BookOpenCheck,
} from 'lucide-react'
import FocusTrap from 'focus-trap-react'
import { useAuth } from '../contexts/AuthContext'
import { useThemeToggle } from '../hooks/useThemeToggle'
import { useTranslation } from '../i18n/I18nContext'
import { useHapticFeedback } from '../hooks/useHapticFeedback'
import LanguageSwitcher from './LanguageSwitcher'
import { clsx } from '@/utils/helpers'

interface MobileMoreMenuProps {
  onOpenAuth: () => void
}

export default function MobileMoreMenu({ onOpenAuth }: MobileMoreMenuProps): React.ReactElement {
  const [isOpen, setIsOpen] = useState(false)
  const [showLanguages, setShowLanguages] = useState(false)
  const location = useLocation()
  const { isAuthenticated, logout, user } = useAuth()
  const { isDark, toggleTheme } = useThemeToggle()
  const { t } = useTranslation()
  const haptic = useHapticFeedback()
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const triggerButtonRef = useRef<HTMLButtonElement>(null)
  const touchStartY = useRef<number>(0)
  const touchEndY = useRef<number>(0)

  const handleClose = useCallback(() => {
    setIsOpen(false)
    setShowLanguages(false)
  }, [])

  // Swipe down to close gesture
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartY.current = e.touches[0].clientY
  }, [])

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    touchEndY.current = e.touches[0].clientY
  }, [])

  const handleTouchEnd = useCallback(() => {
    const swipeDistance = touchEndY.current - touchStartY.current
    const swipeThreshold = 100 // Minimum swipe distance in pixels

    // If swiped down more than threshold, close the menu
    if (swipeDistance > swipeThreshold) {
      haptic.light()
      handleClose()
    }
  }, [handleClose, haptic])

  // Close menu when route changes
  useEffect(() => {
    Promise.resolve().then(() => {
      handleClose()
    })
  }, [location.pathname, handleClose])

  // Close on escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose()
    }
    if (isOpen) {
      document.addEventListener('keydown', handleEscape)
      return () => document.removeEventListener('keydown', handleEscape)
    }
  }, [isOpen, handleClose])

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
  const isStaffUser = Boolean(user && ['STAFF', 'ADMIN', 'SUPER_ADMIN'].includes(user.role))

  // ─────────────────────────────────────────────────────────
  // 3 consolidated sections matching desktop navigation
  // Neurodivergent-friendly: ~8 items across 3 task-based groups
  // Items already in bottom nav (Home, Catalog, Events) are excluded
  // ─────────────────────────────────────────────────────────

  const eventsProgramsItems = useMemo(
    () => [
      { to: '/programs', label: t('navigation.readingPrograms'), icon: BookOpen },
      { to: '/learn', label: t('navigation.learn'), icon: BookOpenCheck },
      { to: '/ai', label: t('navigation.aiTools'), icon: Sparkles },
    ],
    [t]
  )

  const resourcesItems = useMemo(
    () => [
      { to: '/digital', label: t('navigation.digitalResources'), icon: Monitor },
      { to: '/databases', label: t('navigation.databases'), icon: Database },
      { to: '/public-reading-lists', label: t('navigation.publicReadingLists'), icon: BookMarked },
    ],
    [t]
  )

  const getHelpItems = useMemo(
    () => [
      { to: '/ask-librarian', label: t('navigation.askALibrarian'), icon: MessageCircle },
      { to: '/tech', label: t('navigation.techSupport'), icon: Laptop },
    ],
    [t]
  )

  const handleSignIn = () => {
    handleClose()
    onOpenAuth()
  }

  const handleSignOut = () => {
    logout()
    handleClose()
  }

  // Shared link styles
  const linkClasses = (path: string) =>
    clsx(
      'flex items-center gap-3 px-3 py-3 min-h-[48px] rounded-xl transition-colors touch-manipulation',
      isActive(path)
        ? 'bg-lsc-orange/10 text-lsc-orange'
        : 'text-lsc-dark dark:text-lsc-cream hover:bg-lsc-border dark:hover:bg-lsc-dark/30'
    )

  return (
    <>
      {/* More button in bottom nav */}
      <button
        ref={triggerButtonRef}
        onClick={() => {
          haptic.light()
          setIsOpen(true)
        }}
        className={clsx(
          'flex flex-col items-center justify-center gap-1.5 px-4 py-2.5 min-w-[68px] min-h-[60px] flex-1 rounded-none transition-colors touch-manipulation',
          isOpen
            ? 'text-lsc-orange dark:text-lsc-orange-light'
            : 'text-lsc-dark hover:text-lsc-orange dark:text-lsc-cream dark:hover:text-lsc-orange'
        )}
        aria-label={t('common.more')}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
      >
        <MoreHorizontal aria-hidden="true" className="w-6 h-6" />
        <span className="text-xs whitespace-nowrap leading-tight">{t('common.more')}</span>
      </button>

      {/* Full-screen navigation overlay */}
      {isOpen && (
        <FocusTrap
          active={isOpen}
          focusTrapOptions={{
            initialFocus: () => closeButtonRef.current,
            allowOutsideClick: true,
            escapeDeactivates: false,
            fallbackFocus: () => closeButtonRef.current || document.body,
            returnFocusOnDeactivate: true,
            onDeactivate: () => {
              triggerButtonRef.current?.focus()
            },
          }}
        >
          <div
            className="fixed inset-0 z-50 bg-lsc-cream dark:bg-lsc-brown flex flex-col motion-safe:animate-slide-up"
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          >
            {/* Header - includes swipe indicator */}
            <div className="flex flex-col">
              {/* Swipe indicator */}
              <div className="flex items-center justify-center py-2" aria-hidden="true">
                <div className="w-12 h-1 bg-lsc-dark/20 dark:bg-lsc-cream/20 rounded-full" />
              </div>
              <div className="flex items-center justify-between px-4 py-3 border-b border-lsc-border dark:border-lsc-dark/30">
                <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
                  {t('common.more')}
                </h2>
                <button
                  ref={closeButtonRef}
                  onClick={() => {
                    haptic.light()
                    handleClose()
                  }}
                  className="p-3 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full hover:bg-lsc-border dark:hover:bg-lsc-dark/30 transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-orange dark:focus:ring-amber-400 touch-manipulation"
                  aria-label={t('common.close')}
                >
                  <X aria-hidden="true" className="w-5 h-5 text-lsc-dark dark:text-lsc-cream" />
                </button>
              </div>
            </div>

            {/* Scrollable content */}
            <nav
              className="flex-1 overflow-y-auto px-4 py-4 space-y-6"
              aria-label={t('navigation.mobileNavigation')}
            >
              {/* Auth section - sign-in prompt for unauthenticated users */}
              {!isAuthenticated && (
                <div className="space-y-2 pb-2">
                  <button
                    onClick={handleSignIn}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl transition-colors"
                  >
                    <LogIn aria-hidden="true" className="w-5 h-5" />
                    <span className="font-medium">{t('navigation.login')}</span>
                  </button>
                  <button
                    onClick={() => {
                      handleClose()
                      onOpenAuth()
                    }}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-lsc-border dark:bg-lsc-dark/30 text-lsc-dark dark:text-lsc-cream rounded-xl transition-colors"
                  >
                    <CreditCard aria-hidden="true" className="w-5 h-5" />
                    <span className="font-medium">{t('home.quickLinks.libraryCard.title')}</span>
                  </button>
                </div>
              )}

              {/* Events & Programs */}
              <div>
                <h3 className="text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase tracking-wider px-3 mb-1">
                  Events &amp; Programs
                </h3>
                {eventsProgramsItems.map(({ to, label, icon: Icon }) => (
                  <Link
                    key={to}
                    to={to}
                    className={linkClasses(to)}
                    aria-current={isActive(to) ? 'page' : undefined}
                  >
                    <Icon aria-hidden="true" className="w-5 h-5" />
                    <span className="text-base">{label}</span>
                  </Link>
                ))}
              </div>

              {/* Resources */}
              <div>
                <h3 className="text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase tracking-wider px-3 mb-1">
                  Resources
                </h3>
                {resourcesItems.map(({ to, label, icon: Icon }) => (
                  <Link
                    key={to}
                    to={to}
                    className={linkClasses(to)}
                    aria-current={isActive(to) ? 'page' : undefined}
                  >
                    <Icon aria-hidden="true" className="w-5 h-5" />
                    <span className="text-base">{label}</span>
                  </Link>
                ))}
              </div>

              {/* Get Help */}
              <div>
                <h3 className="text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase tracking-wider px-3 mb-1">
                  Get Help
                </h3>
                {getHelpItems.map(({ to, label, icon: Icon }) => (
                  <Link
                    key={to}
                    to={to}
                    className={linkClasses(to)}
                    aria-current={isActive(to) ? 'page' : undefined}
                  >
                    <Icon aria-hidden="true" className="w-5 h-5" />
                    <span className="text-base">{label}</span>
                  </Link>
                ))}
              </div>

              {/* Staff - only visible to staff/admin users */}
              {isStaffUser && (
                <div className="border-t border-lsc-border dark:border-lsc-dark/30 pt-4">
                  <h3 className="text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase tracking-wider px-3 mb-1">
                    Staff
                  </h3>
                  {[
                    { to: '/staff', label: t('navigation.staff'), icon: Briefcase },
                    { to: '/staff/circulation', label: 'Circulation', icon: ArrowRightLeft },
                    { to: '/staff/acquisition', label: 'Acquisitions', icon: ShoppingCart },
                  ].map(({ to, label, icon: Icon }) => (
                    <Link
                      key={to}
                      to={to}
                      className={linkClasses(to)}
                      aria-current={isActive(to) ? 'page' : undefined}
                    >
                      <Icon aria-hidden="true" className="w-5 h-5" />
                      <span className="text-base">{label}</span>
                    </Link>
                  ))}
                </div>
              )}

              {/* Settings */}
              <div className="border-t border-lsc-border dark:border-lsc-dark/30 pt-4">
                <h3 className="text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase tracking-wider px-3 mb-1">
                  {t('navigation.settings')}
                </h3>

                <button
                  onClick={() => {
                    haptic.medium()
                    toggleTheme()
                  }}
                  className="w-full flex items-center gap-3 px-3 py-3 min-h-[48px] rounded-xl text-lsc-dark dark:text-lsc-cream hover:bg-lsc-border dark:hover:bg-lsc-dark/30 transition-colors touch-manipulation"
                >
                  {isDark ? (
                    <Sun aria-hidden="true" className="w-5 h-5" />
                  ) : (
                    <Moon aria-hidden="true" className="w-5 h-5" />
                  )}
                  <span className="text-base">
                    {isDark ? t('header.switchToLightMode') : t('header.switchToDarkMode')}
                  </span>
                </button>

                <button
                  onClick={() => setShowLanguages(!showLanguages)}
                  className="w-full flex items-center gap-3 px-3 py-3 min-h-[48px] rounded-xl text-lsc-dark dark:text-lsc-cream hover:bg-lsc-border dark:hover:bg-lsc-dark/30 transition-colors touch-manipulation"
                  aria-expanded={showLanguages}
                >
                  <Globe aria-hidden="true" className="w-5 h-5" />
                  <span className="text-base">{t('navigation.language')}</span>
                </button>

                {showLanguages && (
                  <div className="px-2 py-2 bg-lsc-border/30 dark:bg-lsc-dark/20 rounded-xl mx-2 mb-2">
                    <LanguageSwitcher inline />
                  </div>
                )}

                <Link
                  to="/accessibility"
                  className={linkClasses('/accessibility')}
                  aria-current={isActive('/accessibility') ? 'page' : undefined}
                >
                  <UserCircle aria-hidden="true" className="w-5 h-5" />
                  <span className="text-base">{t('accessibility.title')}</span>
                </Link>
              </div>
            </nav>

            {/* Sign out - pinned to bottom for authenticated users */}
            {isAuthenticated && (
              <div
                className="px-4 py-3 border-t border-lsc-border dark:border-lsc-dark/30"
                style={{ paddingBottom: 'env(safe-area-inset-bottom, 12px)' }}
              >
                <button
                  onClick={handleSignOut}
                  className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-red-50 dark:bg-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/30 text-red-600 dark:text-red-400 rounded-xl transition-colors"
                >
                  <LogOut aria-hidden="true" className="w-5 h-5" />
                  <span className="font-medium">{t('navigation.logout')}</span>
                </button>
              </div>
            )}
          </div>
        </FocusTrap>
      )}
    </>
  )
}
