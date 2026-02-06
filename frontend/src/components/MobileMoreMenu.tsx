import { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowRightLeft, Briefcase, MoreHorizontal, X, Sun, Moon, UserCircle, Sparkles, GraduationCap, LogIn, LogOut, Monitor, MessageCircle, Heart, Database, Library, BookOpen, Calendar, Compass, HelpCircle, Globe, User, ChevronRight, CreditCard, Scale, Laptop, ShoppingCart, Leaf, Trees } from 'lucide-react'
import FocusTrap from 'focus-trap-react'
import { useAuth } from '../contexts/AuthContext'
import { useOrganizationFeatures } from '../contexts/OrganizationFeaturesContext'
import { useThemeToggle } from '../hooks/useThemeToggle'
import { useTranslation } from '../i18n/I18nContext'
import LanguageSwitcher from './LanguageSwitcher'
import { clsx } from '@/utils/helpers'

interface MobileMoreMenuProps {
  onOpenAuth: () => void
}

// Swipe gesture hook for bottom sheet
function useSwipeToClose(onClose: () => void, threshold = 100) {
  const [touchStart, setTouchStart] = useState<number | null>(null)
  const [touchEnd, setTouchEnd] = useState<number | null>(null)
  const [translateY, setTranslateY] = useState(0)
  const [isDragging, setIsDragging] = useState(false)

  const onTouchStart = useCallback((e: React.TouchEvent) => {
    setTouchEnd(null)
    setTouchStart(e.targetTouches[0].clientY)
    setIsDragging(true)
  }, [])

  const onTouchMove = useCallback((e: React.TouchEvent) => {
    if (touchStart === null) return
    const currentTouch = e.targetTouches[0].clientY
    const diff = currentTouch - touchStart
    // Only allow dragging downward
    if (diff > 0) {
      setTranslateY(diff)
      setTouchEnd(currentTouch)
    }
  }, [touchStart])

  const onTouchEnd = useCallback(() => {
    setIsDragging(false)
    if (!touchStart || !touchEnd) {
      setTranslateY(0)
      return
    }
    const distance = touchEnd - touchStart
    if (distance > threshold) {
      onClose()
    }
    setTranslateY(0)
    setTouchStart(null)
    setTouchEnd(null)
  }, [touchStart, touchEnd, threshold, onClose])

  return { onTouchStart, onTouchMove, onTouchEnd, translateY, isDragging }
}

export default function MobileMoreMenu({ onOpenAuth }: MobileMoreMenuProps): React.ReactElement {
  const [isOpen, setIsOpen] = useState(false)
  const [showLanguages, setShowLanguages] = useState(false)
  const location = useLocation()
  const { isAuthenticated, logout, user } = useAuth()
  const { isFeatureEnabled } = useOrganizationFeatures()
  const { isDark, toggleTheme } = useThemeToggle()
  const { t } = useTranslation()
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const triggerButtonRef = useRef<HTMLButtonElement>(null)
  const sheetRef = useRef<HTMLDivElement>(null)

  const handleClose = useCallback(() => {
    setIsOpen(false)
    setShowLanguages(false)
  }, [])

  const { onTouchStart, onTouchMove, onTouchEnd, translateY, isDragging } = useSwipeToClose(handleClose)

  // Close menu when route changes
  useEffect(() => {
    // Use a microtask to avoid synchronous setState in effect
    Promise.resolve().then(() => {
      handleClose()
    })
  }, [location.pathname, handleClose])

  // Close menu on escape key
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

  // Explore section - curated collections
  const exploreItems = useMemo(
    () => [
      { to: '/public-reading-lists', label: t('navigation.publicReadingLists'), icon: Heart, description: 'Curated lists from staff and patrons' },
      { to: '/banned-books', label: 'Banned Books', icon: BookOpen, description: 'Challenged & banned titles collection' },
    ],
    [t]
  )

  // Collections section - resource types
  const collectionsItems = useMemo(
    () => [
      { to: '/digital', label: t('navigation.digitalResources'), icon: Monitor, description: 'E-books, audiobooks, and streaming' },
      { to: '/databases', label: t('navigation.databases'), icon: Database, description: 'Research databases and journals' },
      { to: '/gutenberg', label: t('navigation.freeEbooks'), icon: Library, description: 'Free public domain e-books' },
    ],
    [t]
  )

  // Programs section
  const programItems = useMemo(
    () => [
      { to: '/programs', label: t('navigation.readingPrograms'), icon: BookOpen, description: 'Reading challenges and programs' },
    ],
    [t]
  )

  // Genealogy section
  const genealogyItems = useMemo(
    () => [
      { to: '/genealogy/training', label: 'Research Training', icon: GraduationCap, description: 'Learn genealogy research methods' },
      { to: '/genealogy/ask-genealogist', label: 'Ask a Genealogist', icon: MessageCircle, description: 'Get expert family history help' },
      { to: '/genealogy/archives', label: 'Community Archives', icon: Library, description: 'Local history and records' },
    ],
    [t]
  )

  // Help section - support and assistance
  const helpItems = useMemo(
    () => [
      { to: '/ask-librarian', label: t('navigation.askALibrarian'), icon: MessageCircle, description: 'Chat with a librarian for help' },
      { to: '/tech', label: t('navigation.techSupport'), icon: Laptop, description: 'Computer and device help' },
    ],
    [t]
  )

  // Learn section - educational resources
  const learnItems = useMemo(
    () => [
      { to: '/learn', label: t('navigation.learn'), icon: GraduationCap, description: 'Courses, tutorials, and guides' },
      { to: '/ai', label: t('navigation.aiTools'), icon: Sparkles, description: 'AI-powered learning tools' },
    ],
    [t]
  )

  // Settings items
  const settingsItems = useMemo(
    () => [
      { to: '/accessibility', label: t('accessibility.title'), icon: UserCircle },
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
        aria-label={t('common.more')}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
      >
        <MoreHorizontal aria-hidden="true" className="w-6 h-6" />
        <span className="text-xs whitespace-nowrap leading-tight">{t('common.more')}</span>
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
              className={clsx(
                'fixed inset-0 bg-black/50 z-40',
                isDragging ? 'transition-none' : 'transition-opacity'
              )}
              style={{ opacity: isDragging ? Math.max(0, 1 - translateY / 300) : 1 }}
              onClick={handleClose}
              aria-hidden="true"
            />

            {/* Bottom sheet menu */}
            <div
              ref={sheetRef}
              className={clsx(
                'fixed left-0 right-0 bottom-0 bg-lsc-cream dark:bg-lsc-brown rounded-t-3xl z-50',
                // Only animate when not dragging
                !isDragging && 'motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out',
                // Instant appearance when motion is reduced
                isOpen && !translateY ? 'translate-y-0' : 'translate-y-full'
              )}
              style={{
                paddingBottom: 'env(safe-area-inset-bottom, 0px)',
                transform: translateY > 0 ? `translateY(${translateY}px)` : undefined
              }}
              role="dialog"
              aria-modal="true"
              aria-label="More options menu"
              onTouchStart={onTouchStart}
              onTouchMove={onTouchMove}
              onTouchEnd={onTouchEnd}
            >
              {/* Handle bar - swipe indicator */}
              <div className="flex justify-center pt-3 pb-2 cursor-grab active:cursor-grabbing">
                <div className="w-10 h-1 bg-lsc-border dark:bg-lsc-dark/30 rounded-full" />
              </div>

              {/* Header */}
              <div className="flex items-center justify-between px-4 pb-3 border-b border-lsc-border dark:border-lsc-dark/30">
                <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">{t('common.more')}</h2>
                <button
                  ref={closeButtonRef}
                  onClick={handleClose}
                  className="p-3 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full hover:bg-lsc-border dark:hover:bg-lsc-dark/30 transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-orange dark:focus:ring-amber-400 touch-manipulation"
                  aria-label={t('common.close')}
                >
                  <X aria-hidden="true" className="w-5 h-5 text-lsc-dark dark:text-lsc-cream" />
                </button>
              </div>

              {/* Quick Account Access Section */}
              {isAuthenticated && user ? (
                <div className="px-4 py-3 border-b border-lsc-border dark:border-lsc-dark/30">
                  <Link
                    to="/account"
                    className="flex items-center gap-3 p-3 -mx-1 rounded-xl hover:bg-lsc-border dark:hover:bg-lsc-dark/30 transition-colors"
                  >
                    <div className="w-10 h-10 rounded-full bg-lsc-orange/20 flex items-center justify-center">
                      <User aria-hidden="true" className="w-5 h-5 text-lsc-orange" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-lsc-dark dark:text-lsc-cream truncate">
                        {user.first_name} {user.last_name}
                      </p>
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{t('navigation.myAccount')}</p>
                    </div>
                    <ChevronRight aria-hidden="true" className="w-5 h-5 text-lsc-dark/40 dark:text-lsc-cream/40" />
                  </Link>
                </div>
              ) : (
                <div className="px-4 py-3 border-b border-lsc-border dark:border-lsc-dark/30 space-y-2">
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

              {/* Menu items - organized in sections */}
              <nav className="px-2 py-2 max-h-[60vh] overflow-y-auto" aria-label={t('navigation.mobileNavigation')}>
                {/* Explore Section */}
                <div className="mb-2">
                  <div className="flex items-center gap-2 px-4 py-2">
                    <Compass aria-hidden="true" className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/70" />
                    <span className="text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase tracking-wider">
                      {t('navigation.explore')}
                    </span>
                  </div>
                  {exploreItems.map(({ to, label, icon: Icon, description }) => (
                    <Link
                      key={to}
                      to={to}
                      className={clsx(
                        'flex items-start gap-3 px-4 py-3 min-h-[48px] rounded-xl transition-colors touch-manipulation',
                        isActive(to)
                          ? 'bg-lsc-orange/10 text-lsc-orange'
                          : 'text-lsc-dark dark:text-lsc-cream hover:bg-lsc-border dark:hover:bg-lsc-dark/30'
                      )}
                      aria-current={isActive(to) ? 'page' : undefined}
                    >
                      <Icon aria-hidden="true" className="w-5 h-5 flex-shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <span className="text-base block">{label}</span>
                        {description && (
                          <span className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 block mt-0.5">{description}</span>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>

                {/* Collections Section */}
                <div className="mb-2">
                  <div className="flex items-center gap-2 px-4 py-2">
                    <Library aria-hidden="true" className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/70" />
                    <span className="text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase tracking-wider">
                      Collections
                    </span>
                  </div>
                  {collectionsItems.map(({ to, label, icon: Icon, description }) => (
                    <Link
                      key={to}
                      to={to}
                      className={clsx(
                        'flex items-start gap-3 px-4 py-3 min-h-[48px] rounded-xl transition-colors touch-manipulation',
                        isActive(to)
                          ? 'bg-lsc-orange/10 text-lsc-orange'
                          : 'text-lsc-dark dark:text-lsc-cream hover:bg-lsc-border dark:hover:bg-lsc-dark/30'
                      )}
                      aria-current={isActive(to) ? 'page' : undefined}
                    >
                      <Icon aria-hidden="true" className="w-5 h-5 flex-shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <span className="text-base block">{label}</span>
                        {description && (
                          <span className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 block mt-0.5">{description}</span>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>

                {/* Community Section */}
                <div className="mb-2">
                  <div className="flex items-center gap-2 px-4 py-2">
                    <Heart aria-hidden="true" className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/70" />
                    <span className="text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase tracking-wider">
                      Community
                    </span>
                  </div>
                  <Link
                    to="/indie"
                    className={clsx(
                      'flex items-center gap-3 px-4 py-3 min-h-[48px] rounded-xl transition-colors touch-manipulation',
                      isActive('/indie')
                        ? 'bg-lsc-orange/10 text-lsc-orange'
                        : 'text-lsc-dark dark:text-lsc-cream hover:bg-lsc-border dark:hover:bg-lsc-dark/30'
                    )}
                    aria-current={isActive('/indie') ? 'page' : undefined}
                  >
                    <Heart aria-hidden="true" className="w-5 h-5" />
                    <span className="text-base">{t('navigation.localAuthors')}</span>
                  </Link>
                  {isFeatureEnabled('seed_library_enabled') && (
                    <Link
                      to="/seed-library"
                      className={clsx(
                        'flex items-center gap-3 px-4 py-3 min-h-[48px] rounded-xl transition-colors touch-manipulation',
                        isActive('/seed-library')
                          ? 'bg-lsc-orange/10 text-lsc-orange'
                          : 'text-lsc-dark dark:text-lsc-cream hover:bg-lsc-border dark:hover:bg-lsc-dark/30'
                      )}
                      aria-current={isActive('/seed-library') ? 'page' : undefined}
                    >
                      <Leaf aria-hidden="true" className="w-5 h-5" />
                      <span className="text-base">Seed Library</span>
                    </Link>
                  )}
                </div>

                {/* Programs Section */}
                <div className="mb-2">
                  <div className="flex items-center gap-2 px-4 py-2">
                    <Calendar aria-hidden="true" className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/70" />
                    <span className="text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase tracking-wider">
                      {t('navigation.programs')}
                    </span>
                  </div>
                  {programItems.map(({ to, label, icon: Icon, description }) => (
                    <Link
                      key={to}
                      to={to}
                      className={clsx(
                        'flex items-start gap-3 px-4 py-3 min-h-[48px] rounded-xl transition-colors touch-manipulation',
                        isActive(to)
                          ? 'bg-lsc-orange/10 text-lsc-orange'
                          : 'text-lsc-dark dark:text-lsc-cream hover:bg-lsc-border dark:hover:bg-lsc-dark/30'
                      )}
                      aria-current={isActive(to) ? 'page' : undefined}
                    >
                      <Icon aria-hidden="true" className="w-5 h-5 flex-shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <span className="text-base block">{label}</span>
                        {description && (
                          <span className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 block mt-0.5">{description}</span>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>

                {/* Genealogy Section */}
                <div className="mb-2">
                  <div className="flex items-center gap-2 px-4 py-2">
                    <Trees aria-hidden="true" className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/70" />
                    <span className="text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase tracking-wider">
                      Genealogy
                    </span>
                  </div>
                  {genealogyItems.map(({ to, label, icon: Icon, description }) => (
                    <Link
                      key={to}
                      to={to}
                      className={clsx(
                        'flex items-start gap-3 px-4 py-3 min-h-[48px] rounded-xl transition-colors touch-manipulation',
                        isActive(to)
                          ? 'bg-lsc-orange/10 text-lsc-orange'
                          : 'text-lsc-dark dark:text-lsc-cream hover:bg-lsc-border dark:hover:bg-lsc-dark/30'
                      )}
                      aria-current={isActive(to) ? 'page' : undefined}
                    >
                      <Icon aria-hidden="true" className="w-5 h-5 flex-shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <span className="text-base block">{label}</span>
                        {description && (
                          <span className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 block mt-0.5">{description}</span>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>

                {/* Learn Section */}
                <div className="mb-2">
                  <div className="flex items-center gap-2 px-4 py-2">
                    <GraduationCap aria-hidden="true" className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/70" />
                    <span className="text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase tracking-wider">
                      {t('navigation.learn')}
                    </span>
                  </div>
                  {learnItems.map(({ to, label, icon: Icon, description }) => (
                    <Link
                      key={to}
                      to={to}
                      className={clsx(
                        'flex items-start gap-3 px-4 py-3 min-h-[48px] rounded-xl transition-colors touch-manipulation',
                        isActive(to)
                          ? 'bg-lsc-orange/10 text-lsc-orange'
                          : 'text-lsc-dark dark:text-lsc-cream hover:bg-lsc-border dark:hover:bg-lsc-dark/30'
                      )}
                      aria-current={isActive(to) ? 'page' : undefined}
                    >
                      <Icon aria-hidden="true" className="w-5 h-5 flex-shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <span className="text-base block">{label}</span>
                        {description && (
                          <span className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 block mt-0.5">{description}</span>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>

                {/* Help Section */}
                <div className="mb-2">
                  <div className="flex items-center gap-2 px-4 py-2">
                    <HelpCircle aria-hidden="true" className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/70" />
                    <span className="text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase tracking-wider">
                      {t('navigation.help')}
                    </span>
                  </div>
                  {helpItems.map(({ to, label, icon: Icon, description }) => (
                    <Link
                      key={to}
                      to={to}
                      className={clsx(
                        'flex items-start gap-3 px-4 py-3 min-h-[48px] rounded-xl transition-colors touch-manipulation',
                        isActive(to)
                          ? 'bg-lsc-orange/10 text-lsc-orange'
                          : 'text-lsc-dark dark:text-lsc-cream hover:bg-lsc-border dark:hover:bg-lsc-dark/30'
                      )}
                      aria-current={isActive(to) ? 'page' : undefined}
                    >
                      <Icon aria-hidden="true" className="w-5 h-5 flex-shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <span className="text-base block">{label}</span>
                        {description && (
                          <span className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 block mt-0.5">{description}</span>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>

                {/* Legal Help */}
                <div className="mb-2">
                  <Link
                    to="/legal"
                    className={clsx(
                      'flex items-center gap-3 px-4 py-3 min-h-[48px] rounded-xl transition-colors touch-manipulation',
                      isActive('/legal')
                        ? 'bg-lsc-orange/10 text-lsc-orange'
                        : 'text-lsc-dark dark:text-lsc-cream hover:bg-lsc-border dark:hover:bg-lsc-dark/30'
                    )}
                    aria-current={isActive('/legal') ? 'page' : undefined}
                  >
                    <Scale aria-hidden="true" className="w-5 h-5" />
                    <span className="text-base">{t('navigation.legalHelp')}</span>
                  </Link>
                </div>

                {isStaffUser && (
                  <div className="mb-2 border-t border-lsc-border dark:border-lsc-dark/30 pt-2">
                    <div className="flex items-center gap-2 px-4 py-2">
                      <Briefcase aria-hidden="true" className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/70" />
                      <span className="text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase tracking-wider">
                        Staff
                      </span>
                    </div>
                    {[
                      { to: '/staff', label: t('navigation.staff'), icon: Briefcase },
                      { to: '/staff/circulation', label: 'Circulation', icon: ArrowRightLeft },
                      { to: '/staff/acquisition', label: 'Acquisitions', icon: ShoppingCart },
                    ].map(({ to, label, icon: Icon }) => (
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
                  </div>
                )}

                {/* Settings Section */}
                <div className="mb-2 border-t border-lsc-border dark:border-lsc-dark/30 pt-2">
                  <div className="flex items-center gap-2 px-4 py-2">
                    <span className="text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase tracking-wider">
                      {t('navigation.settings')}
                    </span>
                  </div>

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
                    <span className="text-base">{isDark ? t('header.switchToLightMode') : t('header.switchToDarkMode')}</span>
                  </button>

                  {/* Language toggle */}
                  <button
                    onClick={() => setShowLanguages(!showLanguages)}
                    className="w-full flex items-center gap-3 px-4 py-3 min-h-[48px] rounded-xl text-lsc-dark dark:text-lsc-cream hover:bg-lsc-border dark:hover:bg-lsc-dark/30 transition-colors touch-manipulation"
                    aria-expanded={showLanguages}
                  >
                    <Globe aria-hidden="true" className="w-5 h-5" />
                    <span className="text-base">{t('navigation.language')}</span>
                  </button>

                  {/* Language options (collapsible) */}
                  {showLanguages && (
                    <div className="px-2 py-2 bg-lsc-border/30 dark:bg-lsc-dark/20 rounded-xl mx-2 mb-2">
                      <LanguageSwitcher inline />
                    </div>
                  )}

                  {/* Accessibility link */}
                  {settingsItems.map(({ to, label, icon: Icon }) => (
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
                </div>
              </nav>

              {/* Auth action - only show sign out for authenticated users */}
              {isAuthenticated && (
                <div className="px-4 py-3 border-t border-lsc-border dark:border-lsc-dark/30">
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
          </div>
        </FocusTrap>
      )}
    </>
  )
}
