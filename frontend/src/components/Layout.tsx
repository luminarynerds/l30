import { useState, useEffect, useMemo, useCallback, memo, Component, type ReactNode, type ErrorInfo } from 'react'
import { Outlet, Link, useLocation } from 'react-router-dom'
import { BookOpen, Calendar, Home, User, Sun, Moon, LogIn, Briefcase, MessageCircle, Library, Database, Compass, Leaf, Bell, CreditCard, LogOut, ChevronRight, Scale, ShoppingCart, Settings, GraduationCap, Sparkles, Monitor, ArrowRightLeft, Users, BookMarked, Feather, BookOpenCheck, GitBranch, Search, Bookmark, Gavel, Laptop, ShieldAlert, Megaphone } from 'lucide-react'
import { usePreferences } from '../contexts/PreferencesContext'
import { useOrganizationFeatures } from '../contexts/OrganizationFeaturesContext'
import { useAuth } from '../contexts/AuthContext'
import { useEssentialsMode } from '../contexts/EssentialsModeContext'
import { useTranslation } from '../i18n/I18nContext'
import { useThemeToggle } from '../hooks/useThemeToggle'
import { useAccessibility } from '../features/accessibility/hooks/useAccessibility'
import { useStickyHeader } from '../hooks/useStickyHeader'
import AuthModals from './AuthModals'
import MobileMoreMenu from './MobileMoreMenu'
import NavDropdown from './NavDropdown'
import Breadcrumbs from './Breadcrumbs'
import LanguageSwitcher from './LanguageSwitcher'
import NotificationsDropdown from './NotificationsDropdown'
import Footer from './Footer'
import HeaderSearch from './HeaderSearch'
import LibraryStatusBanner from './LibraryStatusBanner'
import SystemStatusBanner from './SystemStatusBanner'
import NavigationProgress from './NavigationProgress'
import AccessibilityQuickControls from './AccessibilityQuickControls'
import { PanicAlertSystem } from './PanicAlertSystem'
import HeaderSOSButton from './HeaderSOSButton'
import CommandPalette from './CommandPalette/CommandPalette'
import { clsx } from '../utils/helpers'

// Error boundary for panic alert system — prevents crashes from breaking the page
class PanicErrorBoundary extends Component<{children: ReactNode}, {hasError: boolean}> {
  state = { hasError: false }
  static getDerivedStateFromError() { return { hasError: true } }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[PanicAlertSystem] Crashed:', error, info.componentStack)
  }
  render() {
    if (this.state.hasError) return null
    return this.props.children
  }
}

// Memoized navigation link component
const NavLink = memo(function NavLink({
  to,
  isActive,
  icon: Icon,
  children
}: {
  to: string
  isActive: boolean
  icon: React.ElementType
  children: React.ReactNode
}) {
  return (
    <Link
      to={to}
      className={clsx(
        'flex items-center shrink-0 gap-1.5 px-2 xl:px-2.5 py-2 rounded-xl text-sm font-medium motion-safe:transition-all whitespace-nowrap',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-orange',
        isActive
          ? 'bg-white/20 dark:bg-earth-800/20 text-lsc-cream border-b-2 border-lsc-orange'
          : 'text-lsc-cream hover:bg-white/15 dark:hover:bg-earth-800/15 hover:text-white'
      )}
      aria-current={isActive ? 'page' : undefined}
    >
      <Icon aria-hidden="true" className="w-5 h-5 hidden 2xl:block" />
      {children}
    </Link>
  )
})

export default function Layout(): React.ReactElement {
  const location = useLocation()
  const { isAuthenticated, user, logout } = useAuth()
  const { t } = useTranslation()
  const { isDark, toggleTheme } = useThemeToggle()
  const { preferences } = usePreferences()
  const { isFeatureEnabled } = useOrganizationFeatures()
  const { isSticky, isVisible } = useStickyHeader(80)
  const { isEssentialsMode, toggleMode, isLoading } = useEssentialsMode()
  const { settings: accessibilitySettings, updateSetting: updateAccessibilitySetting } = useAccessibility()
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login')
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false)
  const isStaffUser = Boolean(user && ['STAFF', 'ADMIN', 'SUPER_ADMIN'].includes(user.role))

  const isActive = useCallback((path: string, exact = false): boolean => {
    if (exact) return location.pathname === path
    return location.pathname.startsWith(path)
  }, [location.pathname])

  // ─────────────────────────────────────────────────────────
  // CONSOLIDATED NAVIGATION STRUCTURE - ALTERNATIVE B
  // Reduced from 10 items → 4 (3 menus + 1 direct link)
  // Neurodivergent-friendly simplification:
  // - Task-based grouping (activities vs. resources vs. help)
  // - "Get Help" as direct link (one click, no dropdown)
  // - Cognitive load reduced from 7/10 → 4/10
  // ─────────────────────────────────────────────────────────

  // 1. "Programs" mega-menu - Learning and reading programs (Events promoted to top-level)
  const programsSections = useMemo(
    () => [
      {
        heading: t('navigation.happeningNow'),
        items: [
          ...(isFeatureEnabled('reading_programs_enabled') ? [{ to: '/programs', label: t('navigation.readingPrograms'), icon: Bookmark, description: t('navigation.readingProgramsDesc') }] : []),
          ...(isFeatureEnabled('learning_platform_enabled') ? [{ to: '/learn', label: t('navigation.learn'), icon: BookOpenCheck, description: t('navigation.learnDesc') }] : []),
        ],
      },
      {
        heading: t('navigation.learningOpportunities'),
        items: [
          ...(isFeatureEnabled('ai_tools_enabled') ? [{ to: '/ai', label: t('navigation.aiTools'), icon: Sparkles, description: t('navigation.aiToolsDesc') }] : []),
          ...(isFeatureEnabled('genealogy_enabled') ? [{ to: '/genealogy/training', label: t('navigation.genealogyResearch'), icon: GitBranch, description: t('navigation.genealogyResearchDesc') }] : []),
        ],
      },
    ],
    [t, isFeatureEnabled]
  )

  // 2. "Resources" mega-menu - Curated collections and community (Digital promoted to top-level)
  const resourcesSections = useMemo(
    () => [
      {
        heading: t('navigation.curatedCollections'),
        items: [
          { to: '/digital', label: t('navigation.digitalResources'), icon: Monitor, description: t('navigation.digitalResourcesDesc') },
          { to: '/catalog/search', label: t('navigation.discoverBooks'), icon: Search, description: t('navigation.discoverBooksDesc') },
          { to: '/public-reading-lists', label: t('navigation.publicReadingLists'), icon: BookMarked, description: t('navigation.publicReadingListsDesc') },
          { to: '/banned-books', label: t('navigation.bannedBooks'), icon: Scale, description: t('navigation.bannedBooksDesc') },
          ...(isFeatureEnabled('banned_books_tracking_enabled') ? [
            { to: '/ban-tracker', label: 'Ban Tracker', icon: ShieldAlert, description: 'Track book bans and challenges happening across the country.' },
            { to: '/advocacy', label: 'Take Action', icon: Megaphone, description: 'Find your representatives and advocate against book bans.' },
          ] : []),
          ...(isFeatureEnabled('indie_platform_enabled') ? [{ to: '/indie', label: t('navigation.localAuthors'), icon: Feather, description: t('navigation.localAuthorsDesc') }] : []),
        ],
      },
      {
        heading: t('navigation.community'),
        items: [
          { to: '/tech', label: t('navigation.techSupport'), icon: Laptop, description: t('navigation.techSupportDesc') },
          { to: '/databases', label: t('navigation.databases'), icon: Database, description: t('navigation.databasesDesc') },
          ...(isFeatureEnabled('board_features_enabled') ? [{ to: '/board/meetings', label: 'Board Meetings', icon: Gavel, description: 'View upcoming and past trustee meetings, agendas, and details.' }] : []),
          ...(isFeatureEnabled('free_ebooks_enabled') ? [{ to: '/gutenberg', label: t('navigation.freeEbooks'), icon: Library, description: t('navigation.freeEbooksDesc') }] : []),
          ...(isFeatureEnabled('community_features_enabled') ? [{ to: '/community', label: t('navigation.communityResources'), icon: Users, description: t('navigation.communityResourcesDesc') }] : []),
          ...(isFeatureEnabled('seed_library_enabled') ? [{ to: '/seed-library', label: t('navigation.seedLibrary'), icon: Leaf, description: t('navigation.seedLibraryDesc') }] : []),
        ],
      },
    ],
    [t, isFeatureEnabled]
  )

  // Mobile bottom nav - Account always visible; Staff accessible via More menu
  const bottomNavItems = useMemo(
    () => [
      { to: '/', label: t('navigation.home'), icon: Home, exact: true },
      { to: '/catalog', label: t('navigation.catalog'), icon: BookOpen },
      ...(isFeatureEnabled('events_enabled') ? [{ to: '/events', label: t('navigation.events'), icon: Calendar }] : []),
      { to: '/account', label: t('navigation.account'), icon: User },
    ],
    [t, isFeatureEnabled]
  )

  // Apply content density to document root
  useEffect(() => {
    const contentDensity = (preferences as Record<string, unknown>).content_density || 'comfortable'
    document.documentElement.setAttribute('data-content-density', String(contentDensity))
  }, [preferences])

  // Command palette keyboard shortcut (Cmd/Ctrl+K) for staff
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k' && isStaffUser) {
        e.preventDefault()
        setCommandPaletteOpen(prev => !prev)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isStaffUser])

  const handleOpenLogin = useCallback(() => {
    setAuthModalMode('login')
    setAuthModalOpen(true)
  }, [])

  const handleOpenRegister = useCallback(() => {
    setAuthModalMode('register')
    setAuthModalOpen(true)
  }, [])

  const handleCloseAuth = useCallback(() => {
    setAuthModalOpen(false)
  }, [])

  const isAdminRoute = location.pathname.startsWith('/admin')
  const isEssentialsHomeRoute = isEssentialsMode && location.pathname === '/'

  return (
    <div className={clsx(
      "bg-lsc-cream dark:bg-lsc-dark flex flex-col",
      isAdminRoute ? "h-screen overflow-hidden" : "min-h-screen"
    )}>
      {/* Panic Alert System - keyboard shortcut only */}
      {isStaffUser && (
        <PanicErrorBoundary>
          <PanicAlertSystem
            showButton={false}
            enableKeyboardShortcut={true}
          />
        </PanicErrorBoundary>
      )}

      {/* Skip links for accessibility - includes skip to navigation */}
      <div className="sr-only focus-within:not-sr-only focus-within:absolute focus-within:top-4 focus-within:left-4 focus-within:z-[60] focus-within:flex focus-within:gap-2">
        <a
          href="#main-navigation"
          className="sr-only focus:not-sr-only focus:px-4 focus:py-2 focus:bg-lsc-orange focus:text-white focus:rounded-xl focus:shadow-lg"
        >
          {t('navigation.skipToNavigation') || 'Skip to navigation'}
        </a>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:px-4 focus:py-2 focus:bg-lsc-orange focus:text-white focus:rounded-xl focus:shadow-lg"
        >
          {t('navigation.skipToMainContent')}
        </a>
        <a
          href="#footer"
          className="sr-only focus:not-sr-only focus:px-4 focus:py-2 focus:bg-lsc-orange focus:text-white focus:rounded-xl focus:shadow-lg"
        >
          {t('footer.skipToFooter')}
        </a>
      </div>

      {/* Sticky Header Container */}
      <div
        className={clsx(
          'sticky top-0 z-50',
          'motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out',
          isSticky && !isVisible && '-translate-y-full'
        )}
      >
        <header
          className={clsx(
            'relative text-white',
            isSticky
              ? 'bg-lsc-brown/95 dark:bg-earth-950/95 backdrop-blur-[12px] shadow-soft-lg'
              : 'bg-lsc-brown dark:bg-earth-950'
          )}
        >
          {/* Navigation progress indicator */}
          <NavigationProgress />

          <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-2">
            <div className="flex items-center justify-between gap-2 xl:gap-4">
              {/* Logo and branding */}
              <Link
                to="/"
                className="flex items-center gap-3 flex-shrink-0 rounded-xl px-2 py-1 -mx-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-orange"
                aria-label={`${t('header.libraryFullName')} - ${t('navigation.home')}`}
              >
                <img
                  src="/logo.svg"
                  alt=""
                  className="w-8 h-8 rounded-lg flex-shrink-0 object-contain"
                  aria-hidden="true"
                />
                <div className="hidden sm:block">
                  <span className="text-lg font-serif font-bold leading-tight block">
                    {t('header.libraryName')}
                  </span>
                  <span className="text-xs text-lsc-cream/60 block lg:hidden xl:block">
                    {t('header.librarySubtitle')}
                  </span>
                </div>
              </Link>

              {/* ─── Desktop Navigation ─── */}
              {/* Alternative B: 4 items (3 dropdowns + 1 direct link) for reduced cognitive load */}
              <nav
                id="main-navigation"
                className="hidden lg:flex items-center gap-1 xl:gap-1.5 flex-1 min-w-0 pl-4 overflow-hidden"
                aria-label={t('navigation.mainNavigation')}
              >
                {/* Catalog - primary action, always prominent */}
                <NavLink to="/catalog" isActive={isActive('/catalog')} icon={BookOpen}>
                  {t('navigation.catalog')}
                </NavLink>

                {/* Events - promoted to top-level (highest-traffic patron action) */}
                {isFeatureEnabled('events_enabled') && (
                  <NavLink to="/events" isActive={isActive('/events')} icon={Calendar}>
                    {t('navigation.events')}
                  </NavLink>
                )}

                {/* Programs - slimmed from "Events & Programs" (Events now top-level) */}
                <NavDropdown
                  label={t('navigation.programs') || 'Programs'}
                  icon={GraduationCap}
                  sections={programsSections}
                  isActive={isActive}
                  align="left"
                />

                {/* Resources - slimmed (Digital and Events removed since promoted) */}
                <NavDropdown
                  label={t('navigation.resources')}
                  icon={Compass}
                  sections={resourcesSections}
                  isActive={isActive}
                  align="center"
                />

                {/* Get Help - direct link, 2xl+ only (accessible via More menu otherwise) */}
                <div className="hidden 2xl:block">
                  <NavLink
                    to="/ask-librarian"
                    isActive={isActive('/ask-librarian')}
                    icon={MessageCircle}
                  >
                    {t('navigation.getHelp')}
                  </NavLink>
                </div>

                {/* Staff - conditional direct link, xl+ only (accessible via Account dropdown at lg) */}
                {isStaffUser && (
                  <div className="hidden 2xl:block">
                    <NavLink to="/staff" isActive={isActive('/staff')} icon={Briefcase}>
                      {t('navigation.staff')}
                    </NavLink>
                  </div>
                )}
              </nav>

              {/* Right side actions */}
              <div className="hidden lg:flex items-center gap-1.5 shrink-0">
                {isStaffUser && <HeaderSOSButton />}
                <HeaderSearch />

                <LanguageSwitcher />

                {/* Notifications (authenticated only) */}
                {isAuthenticated && <NotificationsDropdown />}

                {/* Get a Library Card CTA (non-authenticated) */}
                {!isAuthenticated && (
                  <button
                    onClick={handleOpenRegister}
                    className="hidden xl:flex items-center gap-2 px-3 py-2 bg-lsc-orange/20 hover:bg-lsc-orange/30 text-lsc-orange-light rounded-full text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-orange"
                  >
                    <CreditCard aria-hidden="true" className="w-4 h-4" />
                    {t('home.quickLinks.libraryCard.title')}
                  </button>
                )}

                {/* Account dropdown */}
                <NavDropdown
                  label={isAuthenticated ? (user?.first_name || t('navigation.account')) : t('navigation.account')}
                  icon={User}
                  isActive={() => isActive('/account') || isActive('/staff')}
                  align="right"
                  customContent={
                    <div className="py-2 w-full max-w-[240px]">
                      {isAuthenticated ? (
                        <>
                          {/* User info */}
                          <div className="px-4 py-3 border-b border-lsc-border dark:border-earth-700">
                            <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                              {user?.first_name} {user?.last_name}
                            </p>
                            <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 truncate">
                              {user?.email}
                            </p>
                          </div>

                          {/* Account links */}
                          <div className="py-1">
                            <Link
                              to="/account"
                              className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm text-lsc-dark dark:text-lsc-cream hover:bg-lsc-orange/10 dark:hover:bg-lsc-orange/20 transition-colors"
                            >
                              <span className="flex items-center gap-3">
                                <User aria-hidden="true" className="w-4 h-4" />
                                {t('navigation.myAccount')}
                              </span>
                              <ChevronRight aria-hidden="true" className="w-4 h-4 opacity-50" />
                            </Link>

                            <Link
                              to="/account/notifications"
                              className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm text-lsc-dark dark:text-lsc-cream hover:bg-lsc-orange/10 dark:hover:bg-lsc-orange/20 transition-colors"
                            >
                              <span className="flex items-center gap-3">
                                <Bell aria-hidden="true" className="w-4 h-4" />
                                {t('account.notifications')}
                              </span>
                              <ChevronRight aria-hidden="true" className="w-4 h-4 opacity-50" />
                            </Link>

                            {isStaffUser && (
                              <>
                                {/* Staff links */}
                                <Link
                                  to="/staff"
                                  className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm text-lsc-dark dark:text-lsc-cream hover:bg-lsc-orange/10 dark:hover:bg-lsc-orange/20 transition-colors"
                                >
                                  <span className="flex items-center gap-3">
                                    <Briefcase aria-hidden="true" className="w-4 h-4" />
                                    {t('navigation.staff')}
                                  </span>
                                  <ChevronRight aria-hidden="true" className="w-4 h-4 opacity-50" />
                                </Link>
                                <Link
                                  to="/staff/circulation"
                                  className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm text-lsc-dark dark:text-lsc-cream hover:bg-lsc-orange/10 dark:hover:bg-lsc-orange/20 transition-colors"
                                >
                                  <span className="flex items-center gap-3">
                                    <ArrowRightLeft aria-hidden="true" className="w-4 h-4" />
                                    {t('navigation.circulation')}
                                  </span>
                                  <ChevronRight aria-hidden="true" className="w-4 h-4 opacity-50" />
                                </Link>
                                {isFeatureEnabled('acquisition_enabled') && (
                                  <Link
                                    to="/staff/acquisition"
                                    className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm text-lsc-dark dark:text-lsc-cream hover:bg-lsc-orange/10 dark:hover:bg-lsc-orange/20 transition-colors"
                                  >
                                    <span className="flex items-center gap-3">
                                      <ShoppingCart aria-hidden="true" className="w-4 h-4" />
                                      {t('navigation.acquisitions')}
                                    </span>
                                    <ChevronRight aria-hidden="true" className="w-4 h-4 opacity-50" />
                                  </Link>
                                )}
                              </>
                            )}

                            {/* Admin links */}
                            {(user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN') && (
                              <>
                                <div className="border-t border-lsc-border dark:border-earth-700 py-1">
                                  <div className="px-4 py-2">
                                    <span className="text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase tracking-wider">
                                      {t('navigation.administration')}
                                    </span>
                                  </div>
                                  <Link
                                    to="/admin/features"
                                    className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm text-lsc-dark dark:text-lsc-cream hover:bg-lsc-orange/10 dark:hover:bg-lsc-orange/20 transition-colors"
                                  >
                                    <span className="flex items-center gap-3">
                                      <Settings aria-hidden="true" className="w-4 h-4" />
                                      {t('navigation.featureFlags')}
                                    </span>
                                    <ChevronRight aria-hidden="true" className="w-4 h-4 opacity-50" />
                                  </Link>
                                  <Link
                                    to="/admin/site-settings"
                                    className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm text-lsc-dark dark:text-lsc-cream hover:bg-lsc-orange/10 dark:hover:bg-lsc-orange/20 transition-colors"
                                  >
                                    <span className="flex items-center gap-3">
                                      <Monitor aria-hidden="true" className="w-4 h-4" />
                                      {t('navigation.siteSettings')}
                                    </span>
                                    <ChevronRight aria-hidden="true" className="w-4 h-4 opacity-50" />
                                  </Link>
                                  <Link
                                    to="/admin"
                                    className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm text-lsc-dark dark:text-lsc-cream hover:bg-lsc-orange/10 dark:hover:bg-lsc-orange/20 transition-colors"
                                  >
                                    <span className="flex items-center gap-3">
                                      <Briefcase aria-hidden="true" className="w-4 h-4" />
                                      {t('navigation.allAdminTools')}
                                    </span>
                                    <ChevronRight aria-hidden="true" className="w-4 h-4 opacity-50" />
                                  </Link>
                                </div>
                              </>
                            )}
                          </div>

                          {/* Settings section */}
                          <div className="border-t border-lsc-border dark:border-earth-700 py-1">
                            <div className="px-4 py-2">
                              <span className="text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase tracking-wider">
                                {t('navigation.settings')}
                              </span>
                            </div>
                            <button
                              onClick={toggleTheme}
                              className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-lsc-dark dark:text-lsc-cream hover:bg-lsc-orange/10 dark:hover:bg-lsc-orange/20 transition-colors"
                              aria-pressed={isDark}
                            >
                              {isDark ? (
                                <Sun aria-hidden="true" className="w-4 h-4" />
                              ) : (
                                <Moon aria-hidden="true" className="w-4 h-4" />
                              )}
                              {t('header.darkMode')}
                            </button>
                            <button
                              onClick={toggleMode}
                              disabled={isLoading}
                              className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-lsc-dark dark:text-lsc-cream hover:bg-lsc-orange/10 dark:hover:bg-lsc-orange/20 transition-colors disabled:opacity-50"
                              aria-pressed={isEssentialsMode}
                            >
                              <Sparkles aria-hidden="true" className="w-4 h-4" />
                              {isEssentialsMode ? (t('header.switchToFullMode') || 'Full mode') : (t('header.switchToEssentialsMode') || 'Calm mode')}
                            </button>
                          </div>

                          {/* Sign out */}
                          <div className="border-t border-lsc-border dark:border-earth-700 py-1">
                            <button
                              onClick={() => logout()}
                              className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:bg-red-900/20 dark:hover:bg-red-900/20 transition-colors"
                            >
                              <LogOut aria-hidden="true" className="w-4 h-4" />
                              {t('navigation.logout')}
                            </button>
                          </div>
                        </>
                      ) : (
                        <>
                          {/* Sign in prompt */}
                          <div className="px-4 py-3 border-b border-lsc-border dark:border-earth-700">
                            <p className="text-sm text-lsc-dark dark:text-lsc-cream">
                              {t('auth.signInToAccount')}
                            </p>
                          </div>

                          {/* Auth buttons */}
                          <div className="p-3 space-y-2">
                            <button
                              onClick={handleOpenLogin}
                              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl text-sm font-medium transition-colors"
                            >
                              <LogIn aria-hidden="true" className="w-4 h-4" />
                              {t('navigation.login')}
                            </button>
                            <button
                              onClick={handleOpenRegister}
                              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-lsc-cream dark:bg-earth-800 hover:bg-lsc-cream/80 dark:hover:bg-earth-700 text-lsc-dark dark:text-lsc-cream rounded-xl text-sm font-medium transition-colors border border-lsc-border dark:border-earth-500"
                            >
                              <CreditCard aria-hidden="true" className="w-4 h-4" />
                              {t('navigation.register')}
                            </button>
                          </div>

                          {/* Settings section (available even when logged out) */}
                          <div className="border-t border-lsc-border dark:border-earth-700 py-1">
                            <div className="px-4 py-2">
                              <span className="text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase tracking-wider">
                                {t('navigation.settings')}
                              </span>
                            </div>
                            <button
                              onClick={toggleTheme}
                              className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-lsc-dark dark:text-lsc-cream hover:bg-lsc-orange/10 dark:hover:bg-lsc-orange/20 transition-colors"
                              aria-pressed={isDark}
                            >
                              {isDark ? (
                                <Sun aria-hidden="true" className="w-4 h-4" />
                              ) : (
                                <Moon aria-hidden="true" className="w-4 h-4" />
                              )}
                              {t('header.darkMode')}
                            </button>
                            <button
                              onClick={toggleMode}
                              disabled={isLoading}
                              className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-lsc-dark dark:text-lsc-cream hover:bg-lsc-orange/10 dark:hover:bg-lsc-orange/20 transition-colors disabled:opacity-50"
                              aria-pressed={isEssentialsMode}
                            >
                              <Sparkles aria-hidden="true" className="w-4 h-4" />
                              {isEssentialsMode ? (t('header.switchToFullMode') || 'Full mode') : (t('header.switchToEssentialsMode') || 'Calm mode')}
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  }
                />
              </div>

              {/* Mobile: Search and Notifications only - account access via bottom nav More menu */}
              <div className="flex lg:hidden items-center gap-1">
                {isStaffUser && <HeaderSOSButton />}
                <HeaderSearch />
                {isAuthenticated && <NotificationsDropdown />}
              </div>
            </div>
          </div>
        </header>

        {/* System Status Banner - transparent health display */}
        <SystemStatusBanner />

        {/* Library Status Banner - shows below header */}
        <LibraryStatusBanner />

        {accessibilitySettings.blinders && (
          <div className="bg-lsc-orange border-t border-b border-lsc-orange/80">
            <div className="max-w-7xl mx-auto px-4 py-2 flex flex-wrap items-center gap-2 text-sm">
              <span className="font-medium text-white">Focus tunnel is on.</span>
              <span className="text-white/90">This narrows page width to reduce distractions.</span>
              <button
                type="button"
                onClick={() => updateAccessibilitySetting('blinders', false)}
                className="ml-auto underline underline-offset-2 text-white hover:no-underline focus-visible:outline-none"
              >
                Turn off
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Main Content */}
      <main
        id="main-content"
        className={clsx(
          "flex-1",
          isAdminRoute
            ? "overflow-auto min-h-0"
            : isEssentialsHomeRoute
              ? "w-full pb-24 lg:pb-8"
              : "max-w-7xl mx-auto px-4 py-8 w-full pb-24 lg:pb-8"
        )}
        tabIndex={-1}
      >
        {!isAdminRoute && !isEssentialsHomeRoute && <Breadcrumbs />}
        <Outlet />
      </main>

      {!isAdminRoute && <Footer />}
      {!isAdminRoute && <AccessibilityQuickControls />}

      {/* Mobile Bottom Navigation */}
      {!isAdminRoute && (
        <nav
          className="lg:hidden fixed bottom-0 left-0 right-0 bg-lsc-cream/95 dark:bg-lsc-brown/95 backdrop-blur-[12px] border-t border-lsc-border/60 dark:border-lsc-dark/20 z-40 shadow-soft-lg"
          style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
          aria-label={t('navigation.mobileNavigation')}
        >
          <div className="flex justify-around items-stretch gap-0.5">
            {bottomNavItems.map(({ to, label, icon: Icon, exact }) => (
              <Link
                key={to}
                to={to}
                className={clsx(
                  'flex flex-col items-center justify-center gap-1.5 px-2 sm:px-4 py-2.5 min-w-[56px] sm:min-w-[68px] min-h-[60px] flex-1 rounded-none transition-all duration-200 touch-manipulation relative',
                  isActive(to, exact)
                    ? 'text-lsc-orange dark:text-lsc-orange-light'
                    : 'text-lsc-dark hover:text-lsc-orange dark:text-lsc-cream dark:hover:text-lsc-orange active:bg-lsc-border/30 dark:active:bg-lsc-dark/30'
                )}
                aria-label={label}
                aria-current={isActive(to, exact) ? 'page' : undefined}
              >
                {/* Active indicator bar */}
                {isActive(to, exact) && (
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 w-12 h-0.5 bg-lsc-orange dark:bg-lsc-orange-light rounded-b-lg motion-safe:animate-scale-in" aria-hidden="true" />
                )}
                <div className="relative">
                  <Icon aria-hidden="true" className="w-6 h-6" />
                  {/* Notification badge for Account tab */}
                  {to === '/account' && isAuthenticated && (
                    <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full ring-2 ring-lsc-cream dark:ring-lsc-brown" aria-hidden="true" />
                  )}
                </div>
                <span className="text-xs whitespace-nowrap leading-tight">{label}</span>
              </Link>
            ))}
            <MobileMoreMenu
              onOpenAuth={handleOpenLogin}
            />
          </div>
        </nav>
      )}

      {/* Auth Modals */}
      <AuthModals
        isOpen={authModalOpen}
        onClose={handleCloseAuth}
        initialMode={authModalMode}
      />

      {/* Enhancement 3: Staff Command Palette (Cmd+K) */}
      <CommandPalette
        isOpen={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
      />
    </div>
  )
}
