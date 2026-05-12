/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import * as Sentry from "@sentry/browser"
import { useState, useMemo, useCallback, memo, Component, type ReactNode, type ErrorInfo } from 'react'
import { Outlet, Link, useLocation } from 'react-router-dom'
import { BookOpen, Calendar, User, Sun, Moon, LogIn, Briefcase, MessageCircle, Compass, Bell, CreditCard, LogOut, ChevronRight, Scale, ShoppingCart, Settings, GraduationCap, Sparkles, Monitor, ArrowRightLeft, BookMarked, Feather, Search, Bookmark, Gavel, Laptop, DoorOpen, MapPin, Wrench, Truck, Heart, Phone as PhoneIcon, FileText, Bot, Printer, BookOpenCheck, ListChecks, Award, MessageCircleQuestion, Users } from 'lucide-react'
import { useBranding } from '../contexts/BrandingContext'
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
import { PanicAlertSystem } from './PanicAlertSystem'
import { QuickAccessibilityWidget } from '../features/accessibility/components/QuickAccessibilityWidget'
import { QuietModeToggle } from '@/components/neurodivergent/QuietModeToggle'
import HeaderSOSButton from './HeaderSOSButton'
import CommandPalette from './CommandPalette/CommandPalette'
import { clsx } from '../utils/helpers'

// Error boundary for panic alert system — prevents crashes from breaking the page
class PanicErrorBoundary extends Component<{children: ReactNode}, {hasError: boolean}> {
  state = { hasError: false }
  static getDerivedStateFromError() { return { hasError: true } }
  componentDidCatch(error: Error, _info: ErrorInfo) {
    Sentry.captureException(error)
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
        'flex items-center shrink-0 gap-1.5 px-2 xl:px-2.5 py-2 rounded-xl text-sm font-medium motion-safe:transition-all whitespace-normal',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-rose',
        isActive
          ? 'bg-lsc-rose/10 dark:bg-earth-800/20 text-lsc-rose dark:text-lsc-rose-light border-b-2 border-lsc-rose'
          : 'text-[#4D4D4A] dark:text-[#A8A8A2] hover:bg-[#F5F5F0] dark:hover:bg-earth-800/15 hover:text-[#111111] dark:hover:text-[#F5F5F0]'
      )}
      aria-current={isActive ? 'page' : undefined}
    >
      <Icon aria-hidden="true" className="w-5 h-5 hidden 2xl:block" />
      {children}
    </Link>
  )
})

interface LayoutProps {
  /**
   * When true, renders the staff shell: full-bleed main, no site footer,
   * no breadcrumbs, no mobile bottom nav, and `h-screen overflow-hidden` root
   * so the StaffLayout sidebar can scroll independently. Defaults to false
   * (patron site chrome). Set at the route level in AppRoutes.tsx — pages
   * that use <StaffLayout> must be mounted under a Layout with staffShell.
   */
  staffShell?: boolean
}

// eslint-disable-next-line complexity
export default function Layout({ staffShell = false }: LayoutProps = {}): React.ReactElement {
  const location = useLocation()
  const { isAuthenticated, user, logout } = useAuth()
  const { t } = useTranslation()
  const { isDark, toggleTheme } = useThemeToggle()
  const branding = useBranding()
  const { isFeatureEnabled } = useOrganizationFeatures()
  const { isSticky, isVisible } = useStickyHeader(80)
  const { isEssentialsMode, toggleMode, isLoading } = useEssentialsMode()
  const { settings: accessibilitySettings, updateSetting: updateAccessibilitySetting } = useAccessibility()
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login')
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false)
  const isStaffUser = Boolean(user && (['staff', 'admin', 'super_admin', 'director', 'legal', 'bookmobile', 'homebond'].includes(user.role) || user.is_board_member))

  const isActive = useCallback((path: string, exact = false): boolean => {
    if (exact) return location.pathname === path
    return location.pathname.startsWith(path)
  }, [location.pathname])

  // ─────────────────────────────────────────────────────────
  // NAVIGATION STRUCTURE — 5 top-level items
  // Based on accessibility & library UX research:
  // - Task-based grouping (what can I DO?)
  // - Max 5 items per dropdown (cognitive load research)
  // - Hours/Locations + Room Reservations now discoverable
  // - "Get Help" always visible (never breakpoint-gated)
  // - Essentials Mode shows 4 direct links, no dropdowns
  // ─────────────────────────────────────────────────────────

  // 1. "Services" dropdown - What can the library do for me?
  // Split into "Library Services" (patron-facing) and "Help & Support"
  const servicesSections = useMemo(
    () => [
      {
        heading: t('navigation.libraryServices'),
        items: [
          ...(isFeatureEnabled('front_desk_enabled') ? [{ to: '/get-started', label: t('navigation.getALibraryCard'), icon: CreditCard, description: t('navigation.getALibraryCardDesc') }] : []),
          ...(isFeatureEnabled('home_delivery_enabled') ? [{ to: '/home-delivery', label: t('navigation.homeDelivery'), icon: Truck, description: t('navigation.homeDeliveryDesc') }] : []),
          ...(isFeatureEnabled('meeting_rooms_enabled') ? [{ to: '/rooms', label: t('navigation.reserveARoom'), icon: DoorOpen, description: t('navigation.reserveARoomDesc') }] : []),
          { to: '/suggest-purchase', label: t('navigation.suggestPurchase'), icon: ShoppingCart, description: t('navigation.suggestPurchaseDesc') },
        ],
      },
      {
        heading: t('navigation.helpAndSupport'),
        items: [
          { to: '/contact', label: t('navigation.contactUs'), icon: PhoneIcon, description: t('navigation.contactUsDesc') },
          { to: '/get-help', label: t('navigation.getHelp'), icon: MessageCircle, description: t('components.layout.chatEmailOrCallFor') },
          ...(isFeatureEnabled('legal_services_enabled') ? [{ to: '/legal', label: t('navigation.legalHelp') || 'Legal Help', icon: Scale, description: t('navigation.legalHelpDesc') || 'Free legal resources, forms, and aid connections' }] : []),
          { to: '/tech', label: t('navigation.techSupport'), icon: Laptop, description: t('navigation.techSupportDesc') },
        ],
      },
    ],
    [t, isFeatureEnabled]
  )
  const filteredServicesSections = useMemo(
    () => servicesSections.map(s => ({ ...s, items: s.items.filter(Boolean) })).filter(s => s.items.length > 0),
    [servicesSections]
  )

  // 2. "Explore" dropdown - Browse, discover, learn
  const exploreSections = useMemo(
    () => [
      {
        heading: t('navigation.exploreReadAndDiscover'),
        items: [
          ...(isFeatureEnabled('community_features_enabled') ? [{ to: '/blog', label: 'Blog', icon: FileText, description: 'Insights on library technology and digital literacy' }] : []),
          ...(isFeatureEnabled('book_clubs_enabled') ? [{ to: '/book-clubs', label: t('navigation.bookClubs'), icon: BookOpen, description: t('navigation.bookClubsDesc') }] : []),
          ...(isFeatureEnabled('collection_management_enabled') ? [{ to: '/digital', label: t('navigation.digitalResources'), icon: Monitor, description: t('navigation.digitalResourcesDesc') }] : []),
          ...(isFeatureEnabled('collection_management_enabled') ? [{ to: '/discover', label: 'Discover', icon: Compass, description: 'Staff picks, new arrivals, and what your neighbors are reading' }] : []),
          ...(isFeatureEnabled('reading_programs_enabled') ? [{ to: '/programs', label: t('navigation.readingPrograms'), icon: Bookmark, description: t('navigation.readingProgramsDesc') }] : []),
        ],
      },
      {
        heading: t('navigation.exploreLearnAndCreate'),
        items: [
          ...(isFeatureEnabled('ai_tools_enabled') ? [{ to: '/ai', label: t('navigation.aiTools'), icon: Sparkles, description: t('navigation.aiToolsDesc') }] : []),
          ...(isFeatureEnabled('ai_tools_enabled') ? [{ to: '/ai/agents', label: t('navigation.aiAgents'), icon: Bot, description: t('navigation.aiAgentsDesc') }] : []),
          ...(isFeatureEnabled('banned_books_tracking_enabled') ? [{ to: '/banned-books', label: t('navigation.intellectualFreedom'), icon: Scale, description: t('navigation.intellectualFreedomDesc') }] : []),
          ...(isFeatureEnabled('learning_platform_enabled') ? [{ to: '/learn', label: t('navigation.learningAndClasses'), icon: GraduationCap, description: t('navigation.learningAndClassesDesc') }] : []),
          ...(isFeatureEnabled('indie_platform_enabled') ? [{ to: '/indie', label: t('navigation.localAuthors'), icon: Feather, description: t('navigation.localAuthorsDesc') }] : []),
        ],
      },
    ],
    [t, isFeatureEnabled]
  )
  const filteredExploreSections = useMemo(
    () => exploreSections.map(s => ({ ...s, items: s.items.filter(Boolean) })).filter(s => s.items.length > 0),
    [exploreSections]
  )

  // 3. "Visit" dropdown - Physical library information
  const visitSections = useMemo(
    () => [
      {
        heading: t('navigation.visit'),
        items: [
          ...(isFeatureEnabled('board_features_enabled') ? [{ to: '/board/meetings', label: t('navigation.boardAndGovernance'), icon: Gavel, description: t('navigation.boardAndGovernanceDesc') }] : []),
          { to: '/branches', label: t('navigation.hoursAndLocations'), icon: MapPin, description: t('navigation.hoursAndLocationsDesc') },
          ...(isFeatureEnabled('makerspace_enabled') ? [{ to: '/makerspace', label: t('navigation.makerspace'), icon: Wrench, description: t('navigation.makerspaceDesc') }] : []),
        ],
      },
    ],
    [t, isFeatureEnabled]
  )
  const filteredVisitSections = useMemo(
    () => visitSections.map(s => ({ ...s, items: s.items.filter(Boolean) })).filter(s => s.items.length > 0),
    [visitSections]
  )

  // 4. "For Teachers" dropdown - patron-side teacher portal (gated by feature flag + auth)
  // All /teacher/* routes use withFeature('learning_platform_enabled', withAuth(...))
  // so the dropdown only renders when both gates pass.
  const teacherSections = useMemo(
    () => [
      {
        heading: t('navigation.forTeachers'),
        items: [
          { to: '/teacher/reading-dashboard', label: t('navigation.teacherReadingDashboard'), icon: BookOpenCheck, description: t('navigation.teacherReadingDashboardDesc') },
          { to: '/teacher/reading-lists', label: t('navigation.teacherReadingLists'), icon: ListChecks, description: t('navigation.teacherReadingListsDesc') },
          { to: '/teacher/professional-development', label: t('navigation.professionalDevelopment'), icon: Award, description: t('navigation.professionalDevelopmentDesc') },
          { to: '/teacher/library-consultations', label: t('navigation.librarianConsultations'), icon: MessageCircleQuestion, description: t('navigation.librarianConsultationsDesc') },
          { to: '/teacher/family-challenges', label: t('navigation.familyReadingChallenges'), icon: Users, description: t('navigation.familyReadingChallengesDesc') },
          { to: '/teacher/library-visits', label: t('navigation.libraryVisitScheduling'), icon: Calendar, description: t('navigation.libraryVisitSchedulingDesc') },
        ],
      },
    ],
    [t]
  )
  const showTeacherNav = isAuthenticated && isFeatureEnabled('learning_platform_enabled')

  // Mobile bottom nav - Catalog prominent, Account always visible
  const bottomNavItems = useMemo(
    () => [
      ...(isFeatureEnabled('collection_management_enabled') ? [{ to: '/catalog', label: t('navigation.catalog'), icon: Search }] : []),
      ...(isFeatureEnabled('events_enabled') ? [{ to: '/events', label: t('navigation.events'), icon: Calendar }] : []),
      ...(isFeatureEnabled('meeting_rooms_enabled') ? [{ to: '/rooms', label: t('navigation.rooms'), icon: DoorOpen }] : []),
      ...(isFeatureEnabled('front_desk_enabled') ? [{ to: '/branches', label: t('navigation.hoursAndLocations'), icon: MapPin }] : []),
      { to: '/account', label: t('navigation.account'), icon: User },
    ],
    [t, isFeatureEnabled]
  )


  // Ctrl+K is handled by HeaderSearch — one unified search for all users.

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

  // Shell flag is declared at the route level (see AppRoutes.tsx) rather than inferred
  // from the URL. This lets pages outside /staff and /admin (e.g. /board/*,
  // /emergency-operations/*, /interlibrary-loan, /shift-swap) render with the
  // staff shell when they use <StaffLayout>.
  const isAdminRoute = staffShell
  const isEssentialsHomeRoute = isEssentialsMode && location.pathname === '/'

  return (
    <div className={clsx(
      "bg-lsc-cream dark:bg-lsc-dark flex flex-col",
      isAdminRoute ? "h-screen overflow-y-auto" : "min-h-screen"
    )}>
      {/* Skip links for accessibility — must be first focusable elements in the DOM */}
      <div className="contents">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-[100] focus:px-4 focus:py-2 focus:bg-lsc-rose focus:text-lsc-cream focus:rounded-lg focus:shadow-lg focus:ring-2 focus:ring-lsc-rose focus:ring-offset-2"
        >
          {t('a11y.skipToContent', 'Skip to main content')}
        </a>
        <a
          href="#main-navigation"
          className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-48 focus:z-[100] focus:px-4 focus:py-2 focus:bg-lsc-rose focus:text-lsc-cream focus:rounded-lg focus:shadow-lg focus:ring-2 focus:ring-lsc-rose focus:ring-offset-2"
        >
          {t('navigation.skipToNavigation', 'Skip to navigation')}
        </a>
        <a
          href="#footer"
          className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-80 focus:z-[100] focus:px-4 focus:py-2 focus:bg-lsc-rose focus:text-lsc-cream focus:rounded-lg focus:shadow-lg focus:ring-2 focus:ring-lsc-rose focus:ring-offset-2"
        >
          {t('footer.skipToFooter', 'Skip to footer')}
        </a>
      </div>

      {/* Panic Alert System - keyboard shortcut only */}
      {isStaffUser && (
        <PanicErrorBoundary>
          <PanicAlertSystem
            showButton={false}
            enableKeyboardShortcut={true}
          />
        </PanicErrorBoundary>
      )}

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
            'relative text-lsc-dark dark:text-lsc-cream',
            isSticky
              ? 'bg-lsc-white/95 dark:bg-earth-950/95 backdrop-blur-[12px] shadow-soft-lg border-b border-lsc-border dark:border-earth-700'
              : 'bg-lsc-white dark:bg-earth-950 border-b border-lsc-border dark:border-earth-700'
          )}
        >
          {/* Navigation progress indicator */}
          <NavigationProgress />

          <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-2">
            <div className="flex items-center justify-between gap-2 xl:gap-4 lg:min-h-[60px] min-h-0">
              {/* Library name — desktop only */}
              <Link
                to="/"
                className="hidden lg:flex items-center gap-2.5 shrink-0 text-lg font-bold text-lsc-dark dark:text-lsc-cream hover:text-lsc-rose dark:hover:text-lsc-rose-light transition-colors whitespace-normal"
              >
                <BookOpen className="w-5 h-5 text-lsc-rose" aria-hidden="true" />
                {branding.library_short_name}
              </Link>

              {/* ─── Desktop Navigation ─── */}
              {/* 5 items: 2 direct links + 3 dropdowns (max 5 items each) */}
              <nav
                id="main-navigation"
                className="hidden lg:flex items-center gap-1 xl:gap-1.5 flex-1 min-w-0 pl-4 overflow-hidden"
                aria-label={t('navigation.mainNavigation')}
              >
                {/* Essentials Mode: minimal nav — 4 direct links, no dropdowns */}
                {isEssentialsMode ? (
                  <>
                    {isFeatureEnabled('collection_management_enabled') && (
                    <NavLink to="/catalog" isActive={isActive('/catalog')} icon={BookOpen}>
                      {t('navigation.searchForBooks')}
                    </NavLink>
                    )}
                    {isFeatureEnabled('events_enabled') && (
                      <NavLink to="/events" isActive={isActive('/events')} icon={Calendar}>
                        {t('navigation.events')}
                      </NavLink>
                    )}
                    {isFeatureEnabled('front_desk_enabled') && (
                    <NavLink to="/branches" isActive={isActive('/branches')} icon={MapPin}>
                      {t('navigation.hoursAndLocations')}
                    </NavLink>
                    )}
                    {isFeatureEnabled('front_desk_enabled') && (
                    <NavLink to="/get-help" isActive={isActive('/get-help')} icon={MessageCircle}>
                      {t('navigation.getHelp')}
                    </NavLink>
                    )}
                  </>
                ) : (
                  <>
                    {/* Catalog - primary action, gated by collection */}
                    {isFeatureEnabled('collection_management_enabled') && (
                    <NavLink to="/catalog" isActive={isActive('/catalog')} icon={BookOpen}>
                      {t('navigation.catalog')}
                    </NavLink>
                    )}

                    {/* Events - direct link (highest-traffic patron action) */}
                    {isFeatureEnabled('events_enabled') && (
                      <NavLink to="/events" isActive={isActive('/events')} icon={Calendar}>
                        {t('navigation.events')}
                      </NavLink>
                    )}

                    {/* Services - What can the library do for me? */}
                    {filteredServicesSections.length > 0 && (
                    <NavDropdown
                      label={t('navigation.services')}
                      icon={Compass}
                      sections={filteredServicesSections}
                      isActive={isActive}
                      align="left"
                    />
                    )}

                    {/* Explore - Browse, discover, learn */}
                    {filteredExploreSections.length > 0 && (
                    <NavDropdown
                      label={t('navigation.explore')}
                      icon={BookMarked}
                      sections={filteredExploreSections}
                      isActive={isActive}
                      align="center"
                    />
                    )}

                    {/* For Teachers - patron-side teacher portal, auth + feature gated */}
                    {showTeacherNav && (
                    <NavDropdown
                      label={t('navigation.forTeachers')}
                      icon={GraduationCap}
                      sections={teacherSections}
                      isActive={isActive}
                      align="center"
                    />
                    )}

                    {/* Visit - Physical library information */}
                    {filteredVisitSections.length > 0 && (
                    <NavDropdown
                      label={t('navigation.visit')}
                      icon={MapPin}
                      sections={filteredVisitSections}
                      isActive={isActive}
                      align="center"
                    />
                    )}

                    {/* Ask a Librarian - gated by front desk */}
                    {isFeatureEnabled('front_desk_enabled') && (
                    <NavLink
                      to="/ask-librarian"
                      isActive={isActive('/ask-librarian')}
                      icon={MessageCircle}
                    >
                      {t('navigation.askALibrarian')}
                    </NavLink>
                    )}

                    {/* Staff - conditional, visible at 2xl+ */}
                    {isStaffUser && (
                      <div className="hidden 2xl:block">
                        <NavLink to="/staff" isActive={isActive('/staff')} icon={Briefcase}>
                          {t('navigation.staff')}
                        </NavLink>
                      </div>
                    )}
                  </>
                )}
              </nav>

              {/* Right side actions */}
              <div className="hidden lg:flex items-center gap-1.5 shrink-0">
                {isStaffUser && <HeaderSOSButton variant="desktop" />}
                <HeaderSearch variant="desktop" />

                <QuietModeToggle showLabel={false} className="!px-2 !py-2 !rounded-lg !border-0" />

                <LanguageSwitcher />

                {/* Notifications (authenticated only) */}
                {isAuthenticated && <NotificationsDropdown variant="desktop" />}

                {/* Donate CTA */}
                <Link
                  to="/donate"
                  className="hidden xl:flex items-center gap-1.5 px-3 py-2 text-lsc-rose dark:text-lsc-rose-light hover:bg-lsc-rose/10 dark:hover:bg-lsc-rose/10 rounded-full text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-rose"
                >
                  <Heart aria-hidden="true" className="w-4 h-4" />
                  {t('footer.donate')}
                </Link>

                {/* Get a Library Card CTA (non-authenticated) */}
                {!isAuthenticated && (
                  <button
                    onClick={handleOpenRegister}
                    className="hidden xl:flex items-center gap-2 px-3 py-2 bg-lsc-rose hover:bg-lsc-rose/90 text-white rounded-full text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-rose"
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
                            <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 truncate" title={user?.email}>
                              {user?.email}
                            </p>
                          </div>

                          {/* Account links */}
                          <div className="py-1">
                            <Link
                              to="/account"
                              className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm text-lsc-dark dark:text-lsc-cream hover:bg-lsc-rose/10 dark:hover:bg-lsc-rose/20 transition-colors"
                            >
                              <span className="flex items-center gap-3">
                                <User aria-hidden="true" className="w-4 h-4" />
                                {t('navigation.myAccount')}
                              </span>
                              <ChevronRight aria-hidden="true" className="w-4 h-4 opacity-50" />
                            </Link>

                            <Link
                              to="/account?tab=ebooks"
                              className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm text-lsc-dark dark:text-lsc-cream hover:bg-lsc-rose/10 dark:hover:bg-lsc-rose/20 transition-colors"
                            >
                              <span className="flex items-center gap-3">
                                <BookMarked aria-hidden="true" className="w-4 h-4" />
                                {t('navigation.myBooks')}
                              </span>
                              <ChevronRight aria-hidden="true" className="w-4 h-4 opacity-50" />
                            </Link>

                            <Link
                              to="/my-shelf"
                              className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm text-lsc-dark dark:text-lsc-cream hover:bg-lsc-rose/10 dark:hover:bg-lsc-rose/20 transition-colors"
                            >
                              <span className="flex items-center gap-3">
                                <BookOpen aria-hidden="true" className="w-4 h-4" />
                                {t('navigation.myShelf')}
                              </span>
                              <ChevronRight aria-hidden="true" className="w-4 h-4 opacity-50" />
                            </Link>

                            <Link
                              to="/ebooks/my"
                              className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm text-lsc-dark dark:text-lsc-cream hover:bg-lsc-rose/10 dark:hover:bg-lsc-rose/20 transition-colors"
                            >
                              <span className="flex items-center gap-3">
                                <Monitor aria-hidden="true" className="w-4 h-4" />
                                {t('navigation.myEbookCheckouts')}
                              </span>
                              <ChevronRight aria-hidden="true" className="w-4 h-4 opacity-50" />
                            </Link>

                            {isFeatureEnabled('printing_enabled') && (
                              <Link
                                to="/my-prints"
                                className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm text-lsc-dark dark:text-lsc-cream hover:bg-lsc-rose/10 dark:hover:bg-lsc-rose/20 transition-colors"
                              >
                                <span className="flex items-center gap-3">
                                  <Printer aria-hidden="true" className="w-4 h-4" />
                                  {t('navigation.myPrintJobs')}
                                </span>
                                <ChevronRight aria-hidden="true" className="w-4 h-4 opacity-50" />
                              </Link>
                            )}

                            <Link
                              to="/my-reports"
                              className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm text-lsc-dark dark:text-lsc-cream hover:bg-lsc-rose/10 dark:hover:bg-lsc-rose/20 transition-colors"
                            >
                              <span className="flex items-center gap-3">
                                <FileText aria-hidden="true" className="w-4 h-4" />
                                {t('navigation.myReports')}
                              </span>
                              <ChevronRight aria-hidden="true" className="w-4 h-4 opacity-50" />
                            </Link>

                            <Link
                              to="/account/notifications"
                              className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm text-lsc-dark dark:text-lsc-cream hover:bg-lsc-rose/10 dark:hover:bg-lsc-rose/20 transition-colors"
                            >
                              <span className="flex items-center gap-3">
                                <Bell aria-hidden="true" className="w-4 h-4" />
                                {t('account.notifications')}
                              </span>
                              <ChevronRight aria-hidden="true" className="w-4 h-4 opacity-50" />
                            </Link>

                            {user?.indie_author && isFeatureEnabled('indie_platform_enabled') && (
                              <Link
                                to="/indie/dashboard"
                                className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm text-lsc-dark dark:text-lsc-cream hover:bg-lsc-rose/10 dark:hover:bg-lsc-rose/20 transition-colors"
                              >
                                <span className="flex items-center gap-3">
                                  <Feather aria-hidden="true" className="w-4 h-4" />
                                  {t('navigation.authorDashboard')}
                                </span>
                                <ChevronRight aria-hidden="true" className="w-4 h-4 opacity-50" />
                              </Link>
                            )}

                            {isStaffUser && (
                              <>
                                {/* Staff links */}
                                <Link
                                  to="/staff"
                                  className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm text-lsc-dark dark:text-lsc-cream hover:bg-lsc-rose/10 dark:hover:bg-lsc-rose/20 transition-colors"
                                >
                                  <span className="flex items-center gap-3">
                                    <Briefcase aria-hidden="true" className="w-4 h-4" />
                                    {t('navigation.staff')}
                                  </span>
                                  <ChevronRight aria-hidden="true" className="w-4 h-4 opacity-50" />
                                </Link>
                                <Link
                                  to="/staff/circulation"
                                  className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm text-lsc-dark dark:text-lsc-cream hover:bg-lsc-rose/10 dark:hover:bg-lsc-rose/20 transition-colors"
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
                                    className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm text-lsc-dark dark:text-lsc-cream hover:bg-lsc-rose/10 dark:hover:bg-lsc-rose/20 transition-colors"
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
                            {(user?.role === 'admin' || user?.role === 'super_admin') && (
                              <>
                                <div className="border-t border-lsc-border dark:border-earth-700 py-1">
                                  <div className="px-4 py-2">
                                    <span className="text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase tracking-wider">
                                      {t('navigation.administration')}
                                    </span>
                                  </div>
                                  <Link
                                    to="/staff/admin/features"
                                    className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm text-lsc-dark dark:text-lsc-cream hover:bg-lsc-rose/10 dark:hover:bg-lsc-rose/20 transition-colors"
                                  >
                                    <span className="flex items-center gap-3">
                                      <Settings aria-hidden="true" className="w-4 h-4" />
                                      {t('navigation.featureFlags')}
                                    </span>
                                    <ChevronRight aria-hidden="true" className="w-4 h-4 opacity-50" />
                                  </Link>
                                  <Link
                                    to="/staff/admin/site-settings"
                                    className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm text-lsc-dark dark:text-lsc-cream hover:bg-lsc-rose/10 dark:hover:bg-lsc-rose/20 transition-colors"
                                  >
                                    <span className="flex items-center gap-3">
                                      <Monitor aria-hidden="true" className="w-4 h-4" />
                                      {t('navigation.siteSettings')}
                                    </span>
                                    <ChevronRight aria-hidden="true" className="w-4 h-4 opacity-50" />
                                  </Link>
                                  <Link
                                    to="/staff/admin"
                                    className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm text-lsc-dark dark:text-lsc-cream hover:bg-lsc-rose/10 dark:hover:bg-lsc-rose/20 transition-colors"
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
                              className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-lsc-dark dark:text-lsc-cream hover:bg-lsc-rose/10 dark:hover:bg-lsc-rose/20 transition-colors"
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
                              className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-lsc-dark dark:text-lsc-cream hover:bg-lsc-rose/10 dark:hover:bg-lsc-rose/20 transition-colors disabled:opacity-50"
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
                              className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-status-danger-600 dark:text-status-danger-400 hover:bg-status-danger-50 dark:bg-status-danger-900/20 dark:hover:bg-status-danger-900/20 transition-colors"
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
                              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-lsc-rose hover:bg-lsc-rose/90 text-white rounded-xl text-sm font-medium transition-colors"
                            >
                              <LogIn aria-hidden="true" className="w-4 h-4" />
                              {t('navigation.login')}
                            </button>
                            <button
                              onClick={handleOpenRegister}
                              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-lsc-cream dark:bg-earth-800 hover:bg-lsc-cream/80 dark:hover:bg-earth-700 text-lsc-dark dark:text-lsc-cream rounded-xl text-sm font-medium transition-colors border border-lsc-border dark:border-earth-700"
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
                              className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-lsc-dark dark:text-lsc-cream hover:bg-lsc-rose/10 dark:hover:bg-lsc-rose/20 transition-colors"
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
                              className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-lsc-dark dark:text-lsc-cream hover:bg-lsc-rose/10 dark:hover:bg-lsc-rose/20 transition-colors disabled:opacity-50"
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

              {/* Mobile: Library name + Search/Notifications */}
              <Link
                to="/"
                aria-label={t("errors.goHome")}
                className="lg:hidden flex items-center gap-2 shrink-0 text-base font-bold text-lsc-dark dark:text-lsc-cream whitespace-normal"
              >
                <BookOpen className="w-4 h-4 text-lsc-rose" aria-hidden="true" />
                <span className="hidden sm:inline">{t('components.layout.l30Library')}</span>
                <span className="sm:hidden">{branding.library_short_name}</span>
              </Link>
              <div className="flex lg:hidden items-center gap-1">
                {isStaffUser && <HeaderSOSButton variant="mobile" />}
                <HeaderSearch variant="mobile" />
                {isAuthenticated && <NotificationsDropdown variant="mobile" />}
              </div>
            </div>
          </div>
        </header>


        {/* System Status Banner - transparent health display */}
        <SystemStatusBanner />

        {/* Library Status Banner - shows below header */}
        <LibraryStatusBanner />

        {accessibilitySettings.blinders && (
          <div className="bg-lsc-rose border-t border-b border-lsc-rose/80">
            <div className="max-w-7xl mx-auto px-4 py-2 flex flex-wrap items-center gap-2 text-sm">
              <span className="font-medium text-white">{t('components.layout.focusTunnelIsOn')}</span>
              <span className="text-white/90">{t('components.layout.thisNarrowsPageWidthTo')}</span>
              <button
                type="button"
                onClick={() => updateAccessibilitySetting('blinders', false)}
                className="ml-auto underline underline-offset-2 text-white hover:no-underline focus-visible:outline-none"
              >
                {t('components.layout.turnOff')}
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

      {/* Mobile Bottom Navigation */}
      {!isAdminRoute && (
        <nav
          className="lg:hidden fixed bottom-0 left-0 right-0 bg-lsc-cream/95 dark:bg-lsc-brown/95 backdrop-blur-[12px] border-t border-lsc-border/60 dark:border-lsc-dark/20 z-40 shadow-soft-lg"
          style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
          aria-label={t('navigation.mobileNavigation')}
        >
          <div className="flex justify-around items-stretch gap-0.5">
            {bottomNavItems.map(({ to, label, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                className={clsx(
                  'flex flex-col items-center justify-center gap-1 sm:gap-1.5 px-1 sm:px-4 py-2.5 min-w-[48px] sm:min-w-[68px] min-h-[56px] sm:min-h-[60px] flex-1 rounded-none transition-all duration-200 touch-manipulation relative',
                  isActive(to)
                    ? 'text-lsc-rose dark:text-lsc-rose-light'
                    : 'text-lsc-dark hover:text-lsc-rose dark:text-lsc-cream dark:hover:text-lsc-rose active:bg-lsc-border/30 dark:active:bg-lsc-dark/30'
                )}
                aria-label={label}
                aria-current={isActive(to) ? 'page' : undefined}
              >
                {/* Active indicator bar */}
                {isActive(to) && (
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 w-12 h-0.5 bg-lsc-rose dark:bg-lsc-rose-light rounded-b-lg motion-safe:animate-scale-in" aria-hidden="true" />
                )}
                <div className="relative">
                  <Icon aria-hidden="true" className="w-6 h-6" />
                  {/* Notification badge for Account tab */}
                  {to === '/account' && isAuthenticated && (
                    <span className="absolute -top-1 -right-1 w-2 h-2 bg-status-danger-500 rounded-full ring-2 ring-lsc-cream dark:ring-lsc-brown" aria-hidden="true" />
                  )}
                </div>
                <span className="text-xs leading-tight max-w-[60px] sm:max-w-none whitespace-normal">{label}</span>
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

      {/* Floating Accessibility Widget */}
      {!isAdminRoute && (
        <QuickAccessibilityWidget
          position="bottom-right"
          onOpenSettings={() => window.location.href = '/accessibility'}
        />
      )}

      {/* Enhancement 3: Staff Command Palette (Cmd+K) */}
      <CommandPalette
        isOpen={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
      />
    </div>
  )
}
