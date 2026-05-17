/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import * as Sentry from "@/lib/sentry-lazy"
import { useState, useMemo, useCallback, useEffect, useRef, memo, Component, type ReactNode, type ErrorInfo } from 'react'
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom'
import { BookOpen, Calendar, User, Briefcase, MessageCircle, Compass, CreditCard, Scale, ShoppingCart, GraduationCap, Sparkles, Monitor, BookMarked, Feather, Search, Bookmark, Gavel, Laptop, DoorOpen, MapPin, Wrench, Truck, Phone as PhoneIcon, FileText, Bot, BookOpenCheck, ListChecks, Award, MessageCircleQuestion, Users, MoreHorizontal, HelpCircle } from 'lucide-react'
import { useBranding } from '../contexts/BrandingContext'
import { useOrganizationFeatures } from '../contexts/OrganizationFeaturesContext'
import { useAuth } from '../contexts/AuthContext'
import { useEssentialsMode } from '../contexts/EssentialsModeContext'
import { useTranslation } from '../i18n/I18nContext'
import { useAccessibility } from '../features/accessibility/hooks/useAccessibility'
import { useStickyHeader } from '../hooks/useStickyHeader'
import AuthModals from './AuthModals'
import MobileMoreMenu from './MobileMoreMenu'
import NavDropdown from './NavDropdown'
import AccountDropdown from './AccountDropdown'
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
import { isActive as isActiveShared } from '../utils/nav'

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
          ? 'nav-active bg-lsc-rose/10 dark:bg-earth-800/20 text-lsc-rose dark:text-lsc-rose-light font-bold'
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

export default function Layout({ staffShell = false }: LayoutProps = {}): React.ReactElement {
  const location = useLocation()
  const navigate = useNavigate()
  const { isAuthenticated, user } = useAuth()
  const { t } = useTranslation()
  const branding = useBranding()
  const { isFeatureEnabled } = useOrganizationFeatures()
  const { isSticky, isVisible } = useStickyHeader(80)
  const { isEssentialsMode, toggleMode: toggleEssentialsMode, isLoading: isEssentialsLoading } = useEssentialsMode()
  const { settings: accessibilitySettings, updateSetting: updateAccessibilitySetting } = useAccessibility()
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login')
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false)
  const [shortcutHelpOpen, setShortcutHelpOpen] = useState(false)
  const isStaffUser = Boolean(user && (['staff', 'admin', 'super_admin', 'director', 'legal', 'bookmobile', 'homebond'].includes(user.role) || user.is_board_member))

  // Track whether we're at lg+ width — skip-link targets differ between
  // desktop (`#main-navigation`) and mobile (`#mobile-bottom-nav`), and the
  // desktop nav is `hidden lg:flex` so the link otherwise lands on a hidden
  // element below the breakpoint.
  const [isLargeScreen, setIsLargeScreen] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches
  )
  useEffect(() => {
    if (typeof window === 'undefined') return
    const mq = window.matchMedia('(min-width: 1024px)')
    const handler = (e: MediaQueryListEvent) => setIsLargeScreen(e.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])

  // Global staff keyboard shortcuts (Cmd/Ctrl+K, g-prefixed nav, ? help)
  // Skip when focus is in an input/textarea/contenteditable
  const gPrefixRef = useRef<number | null>(null)
  useEffect(() => {
    if (!isStaffUser) return
    const isEditable = (el: EventTarget | null): boolean => {
      if (!(el instanceof HTMLElement)) return false
      const tag = el.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true
      if (el.isContentEditable) return true
      return false
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setCommandPaletteOpen(true)
        gPrefixRef.current = null
        return
      }
      if (isEditable(e.target)) return
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === '?' && !e.repeat) {
        e.preventDefault()
        setShortcutHelpOpen((prev) => !prev)
        gPrefixRef.current = null
        return
      }
      if (e.key === 'g' && !e.repeat) {
        gPrefixRef.current = Date.now()
        return
      }
      if (gPrefixRef.current && Date.now() - gPrefixRef.current < 1000) {
        const target: Record<string, string> = {
          c: '/staff/circulation',
          h: '/staff/holds/shelf',
          p: '/staff/patrons',
          r: '/staff/book-drop',
        }
        const dest = target[e.key.toLowerCase()]
        if (dest) {
          e.preventDefault()
          navigate(dest)
          gPrefixRef.current = null
          return
        }
        gPrefixRef.current = null
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isStaffUser, navigate])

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
          ...(isFeatureEnabled('tech_services_enabled') ? [{ to: '/computers', label: t('navigation.reserveAComputer', 'Reserve a Computer'), icon: Monitor, description: t('navigation.reserveAComputerDesc', 'Book a session on a public-use computer') }] : []),
          { to: '/suggest-purchase', label: t('navigation.suggestPurchase'), icon: ShoppingCart, description: t('navigation.suggestPurchaseDesc') },
        ],
      },
      {
        heading: t('navigation.helpAndSupport'),
        items: [
          { to: '/contact', label: t('navigation.contactUs'), icon: PhoneIcon, description: t('navigation.contactUsDesc') },
          { to: '/get-help', label: t('navigation.getHelp'), icon: MessageCircle, description: t('components.layout.chatEmailOrCallFor') },
          ...(isFeatureEnabled('legal_services_enabled') ? [{ to: '/legal', label: t('navigation.legalHelp', 'Legal Help'), icon: Scale, description: t('navigation.legalHelpDesc', 'Free legal resources, forms, and aid connections') }] : []),
          { to: '/tech', label: t('navigation.techSupport'), icon: Laptop, description: t('navigation.techSupportDesc') },
        ],
      },
      {
        heading: t('navigation.inTheBuilding', 'In the building'),
        items: [
          ...(isFeatureEnabled('board_features_enabled') ? [{ to: '/board/meetings', label: t('navigation.boardAndGovernance'), icon: Gavel, description: t('navigation.boardAndGovernanceDesc') }] : []),
          { to: '/branches', label: t('navigation.hoursAndLocations'), icon: MapPin, description: t('navigation.hoursAndLocationsDesc') },
          ...(isFeatureEnabled('makerspace_enabled') ? [{ to: '/makerspace', label: t('navigation.makerspace'), icon: Wrench, description: t('navigation.makerspaceDesc') }] : []),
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
          ...(isFeatureEnabled('community_features_enabled') ? [{ to: '/blog', label: t('navigation.blog', 'Blog'), icon: FileText, description: t('navigation.blogDesc', 'Insights on library technology and digital literacy') }] : []),
          ...(isFeatureEnabled('book_clubs_enabled') ? [{ to: '/book-clubs', label: t('navigation.bookClubs'), icon: BookOpen, description: t('navigation.bookClubsDesc') }] : []),
          ...(isFeatureEnabled('collection_management_enabled') ? [{ to: '/digital', label: t('navigation.digitalResources'), icon: Monitor, description: t('navigation.digitalResourcesDesc') }] : []),
          ...(isFeatureEnabled('collection_management_enabled') ? [{ to: '/discover', label: t('navigation.discover', 'Discover'), icon: Compass, description: t('navigation.discoverDesc', 'Staff picks, new arrivals, and what your neighbors are reading') }] : []),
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

  // 3. "Visit" — folded into Services as "In the building" section (PR B).

  // 4. "For Teachers" dropdown - patron-side teacher portal (gated by feature flag + auth)
  // All /teacher/* routes use withFeature('for_teachers_enabled', withAuth(...))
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
  const showTeacherNav = isAuthenticated && isFeatureEnabled('for_teachers_enabled')

  // "More" mega-menu used at lg (1024-1279px) where right-side CTAs leave too
  // little room for Services / Explore / Teachers / Visit / Ask a Librarian to
  // render inline. At xl (>=1280px) these render inline as before and the
  // More dropdown is hidden. Fixes the silent truncation where "Visit" and
  // "Ask a Librarian" were clipped by the parent nav's `overflow-hidden`.
  const moreSections = useMemo(() => {
    const sections: Array<{ heading: string; items: Array<{ to: string; label: string; icon: React.ElementType; description?: string }> }> = []
    if (filteredServicesSections.length > 0) sections.push(...filteredServicesSections)
    if (filteredExploreSections.length > 0) sections.push(...filteredExploreSections)
    if (showTeacherNav && teacherSections.length > 0) sections.push(...teacherSections)
    return sections
  }, [filteredServicesSections, filteredExploreSections, teacherSections, showTeacherNav])

  // Track viewport width to drop the lowest-priority mobile tile on tiny phones (<360px).
  const [isTinyPhone, setIsTinyPhone] = useState<boolean>(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(max-width: 359px)').matches
      : false,
  )
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
    const mq = window.matchMedia('(max-width: 359px)')
    const handler = (e: MediaQueryListEvent) => setIsTinyPhone(e.matches)
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', handler)
      return () => mq.removeEventListener('change', handler)
    }
    // Safari < 14 fallback
    mq.addListener(handler)
    return () => mq.removeListener(handler)
  }, [])

  // Mobile bottom nav — Search prominent, Account always visible.
  // Lowest-priority tile (Hours) drops into MobileMoreMenu on <360px screens.
  const bottomNavItems = useMemo(
    () => [
      ...(isFeatureEnabled('collection_management_enabled') ? [{ to: '/catalog', label: t('navigation.search'), icon: Search }] : []),
      ...(isFeatureEnabled('events_enabled') ? [{ to: '/events', label: t('navigation.events'), icon: Calendar }] : []),
      ...(isFeatureEnabled('collection_management_enabled') ? [{ to: '/discover', label: t('navigation.browse'), icon: Compass }] : []),
      ...(!isTinyPhone && isFeatureEnabled('front_desk_enabled') ? [{ to: '/branches', label: t('navigation.hoursAndLocations'), icon: MapPin }] : []),
      { to: '/account', label: t('navigation.account'), icon: User },
    ],
    [t, isFeatureEnabled, isTinyPhone]
  )

  // Longest-prefix-aware isActive shared across desktop nav + dropdowns + bottom nav.
  // Built from every section we render so prefix collisions (e.g. /staff vs
  // /staff/circulation) get resolved correctly.
  const knownNavPaths = useMemo(() => {
    const fromSections = (
      sections: { items: { to: string }[] }[],
    ): string[] => sections.flatMap((s) => s.items.map((i) => i.to))
    return [
      '/catalog',
      '/events',
      '/discover',
      '/branches',
      '/account',
      '/ask-librarian',
      '/get-help',
      '/staff',
      ...fromSections(filteredServicesSections),
      ...fromSections(filteredExploreSections),
      ...fromSections(teacherSections),
    ]
  }, [filteredServicesSections, filteredExploreSections, teacherSections])

  const isActive = useCallback(
    (path: string, exact = false): boolean =>
      isActiveShared(location.pathname, path, { exact, knownPaths: knownNavPaths }),
    [location.pathname, knownNavPaths],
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
      {/* Skip links — must be first focusable elements in the DOM. Wrapped as a
          navigation landmark so screen-reader users can land here via landmark
          navigation. Targets are conditional: the desktop nav (#main-navigation)
          is `hidden lg:flex`, so below lg we point at the mobile bottom nav
          instead. The footer link is suppressed in the staff shell, which does
          not render <Footer />. */}
      <nav aria-label={t('a11y.skipLinks', 'Skip links')}>
        <div className="absolute left-4 top-4 z-[100] flex gap-2 focus-within:pointer-events-auto pointer-events-none">
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:px-4 focus:py-2 focus:bg-lsc-rose focus:text-lsc-cream focus:rounded-lg focus:shadow-lg focus:ring-2 focus:ring-lsc-rose focus:ring-offset-2"
          >
            {t('a11y.skipToContent', 'Skip to main content')}
          </a>
          {isLargeScreen ? (
            <a
              href="#main-navigation"
              className="sr-only focus:not-sr-only focus:px-4 focus:py-2 focus:bg-lsc-rose focus:text-lsc-cream focus:rounded-lg focus:shadow-lg focus:ring-2 focus:ring-lsc-rose focus:ring-offset-2"
            >
              {t('navigation.skipToNavigation', 'Skip to navigation')}
            </a>
          ) : (
            !staffShell && (
              <a
                href="#mobile-bottom-nav"
                className="sr-only focus:not-sr-only focus:px-4 focus:py-2 focus:bg-lsc-rose focus:text-lsc-cream focus:rounded-lg focus:shadow-lg focus:ring-2 focus:ring-lsc-rose focus:ring-offset-2"
              >
                {t('navigation.skipToMobileMenu', 'Skip to mobile menu')}
              </a>
            )
          )}
          {!staffShell && (
            <a
              href="#footer"
              className="sr-only focus:not-sr-only focus:px-4 focus:py-2 focus:bg-lsc-rose focus:text-lsc-cream focus:rounded-lg focus:shadow-lg focus:ring-2 focus:ring-lsc-rose focus:ring-offset-2"
            >
              {t('footer.skipToFooter', 'Skip to footer')}
            </a>
          )}
        </div>
      </nav>

      {/* Panic Alert System - keyboard shortcut only */}
      {isStaffUser && (
        <PanicErrorBoundary>
          <PanicAlertSystem
            showButton={false}
            enableKeyboardShortcut={true}
          />
        </PanicErrorBoundary>
      )}

      {/* Status banners — rendered ABOVE the sticky header so they persist
          when the header collapses on scroll-down (PR B). */}
      <SystemStatusBanner />
      <LibraryStatusBanner />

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
              {/* lg (1024-1279px): Catalog + Events + "More" mega-menu (Services/Explore/Teachers/Visit/Ask).
                  xl+ (>=1280px):    Catalog + Events + Services + Explore + Teachers + Visit + Ask inline. */}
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
                    <button
                      type="button"
                      onClick={() => toggleEssentialsMode()}
                      disabled={isEssentialsLoading}
                      className="ml-auto inline-flex items-center gap-1.5 shrink-0 px-2.5 py-2 rounded-xl text-sm font-medium text-lsc-rose dark:text-lsc-rose-light border border-lsc-rose/40 dark:border-lsc-rose-light/40 hover:bg-lsc-rose/10 dark:hover:bg-lsc-rose-light/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-rose motion-safe:transition-colors disabled:opacity-50"
                      aria-label={t('header.switchToFullMode', 'Switch to full view')}
                    >
                      <Sparkles aria-hidden="true" className="w-4 h-4" />
                      <span>{t('header.switchToFullMode', 'Full view')}</span>
                    </button>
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

                    {/* lg-only: collapsed "More" mega-menu containing Services / Explore /
                        Teachers (auth-gated) / Visit / Ask a Librarian. Hidden at xl+ where
                        these render inline below. */}
                    {moreSections.length > 0 && (
                      <div className="flex xl:hidden">
                        <NavDropdown
                          label={t('navigation.more', 'More')}
                          icon={MoreHorizontal}
                          sections={moreSections}
                          isActive={isActive}
                          align="left"
                        />
                      </div>
                    )}

                    {/* xl+ inline nav: Services / Explore / Teachers / Visit / Ask a Librarian.
                        At lg these are folded into the "More" dropdown above. */}
                    <div className="hidden xl:flex items-center gap-1 xl:gap-1.5">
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

                      {/* Visit — folded into Services as "In the building" section (PR B). */}
                      {/* Ask a Librarian — demoted to icon button beside HeaderSearch (PR B). */}
                    </div>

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
              {/* Calm-mode toggle removed from header CTAs (was here, ~140px wide).
                  It is still discoverable via AccountDropdown's settings group
                  (desktop) and MobileMoreMenu (mobile). Removing it gives the
                  main nav the breathing room it needed at lg (1024-1279px). */}
              <div className="hidden lg:flex items-center gap-1.5 shrink-0">
                {isStaffUser && <HeaderSOSButton variant="desktop" />}
                <HeaderSearch variant="desktop" />

                {/* Ask a Librarian — icon button (PR B: demoted from inline nav). */}
                {isFeatureEnabled('front_desk_enabled') && (
                  <Link
                    to="/ask-librarian"
                    aria-label={t('navigation.askALibrarian', 'Ask a librarian')}
                    title={t('navigation.askALibrarian', 'Ask a librarian')}
                    className="inline-flex items-center justify-center p-2 rounded-lg text-lsc-dark dark:text-lsc-cream hover:bg-lsc-rose/10 dark:hover:bg-lsc-rose-light/10 hover:text-lsc-rose dark:hover:text-lsc-rose-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-rose motion-safe:transition-colors"
                  >
                    <HelpCircle aria-hidden="true" className="w-5 h-5" />
                  </Link>
                )}

                <QuietModeToggle showLabel={false} className="!px-2 !py-2 !rounded-lg !border-0" />

                <LanguageSwitcher />

                {/* Notifications (authenticated only) */}
                {isAuthenticated && <NotificationsDropdown variant="desktop" />}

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
                <AccountDropdown
                  onOpenLogin={handleOpenLogin}
                  onOpenRegister={handleOpenRegister}
                />
              </div>

              {/* Mobile: Library name + Search/Notifications */}
              <Link
                to="/"
                aria-label={t("errors.goHome")}
                className="lg:hidden flex items-center gap-2 shrink-0 text-base font-bold text-lsc-dark dark:text-lsc-cream whitespace-normal"
              >
                <BookOpen className="w-4 h-4 text-lsc-rose" aria-hidden="true" />
                <span className="hidden sm:inline">{t('components.layout.l30Library', 'L30 Library')}</span>
                <span className="sm:hidden">{branding.library_short_name}</span>
              </Link>
              <div className="flex lg:hidden items-center gap-1">
                {isStaffUser && <HeaderSOSButton variant="mobile" />}
                <HeaderSearch variant="mobile" />
                {isFeatureEnabled('front_desk_enabled') && (
                  <Link
                    to="/ask-librarian"
                    aria-label={t('navigation.askALibrarian', 'Ask a librarian')}
                    title={t('navigation.askALibrarian', 'Ask a librarian')}
                    className="inline-flex items-center justify-center p-2 rounded-lg text-lsc-dark dark:text-lsc-cream hover:bg-lsc-rose/10 dark:hover:bg-lsc-rose-light/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-rose"
                  >
                    <HelpCircle aria-hidden="true" className="w-5 h-5" />
                  </Link>
                )}
                <LanguageSwitcher />
                {isAuthenticated && <NotificationsDropdown variant="mobile" />}
              </div>
            </div>
          </div>
        </header>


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
          id="mobile-bottom-nav"
          tabIndex={-1}
          className="lg:hidden fixed bottom-0 left-0 right-0 bg-lsc-cream/95 dark:bg-lsc-brown/95 backdrop-blur-[12px] border-t border-lsc-border/60 dark:border-lsc-dark/20 z-40 shadow-soft-lg"
          style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
          aria-label={t('navigation.mobileNavigation')}
        >
          <div className="flex justify-around items-stretch gap-1">
            {bottomNavItems.map(({ to, label, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                className={clsx(
                  'flex flex-col items-center justify-center gap-1 px-1 sm:px-4 py-2.5 min-w-[64px] min-h-[48px] sm:min-h-[60px] flex-1 rounded-none transition-all duration-200 touch-manipulation relative',
                  isActive(to)
                    ? 'nav-active text-lsc-rose dark:text-lsc-rose-light font-bold'
                    : 'text-lsc-dark hover:text-lsc-rose dark:text-lsc-cream dark:hover:text-lsc-rose active:bg-lsc-border/30 dark:active:bg-lsc-dark/30'
                )}
                aria-current={isActive(to) ? 'page' : undefined}
              >
                {/* Active indicator bar (absolute — no layout shift) */}
                {isActive(to) && (
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 w-12 h-0.5 bg-lsc-rose dark:bg-lsc-rose-light rounded-b-lg motion-safe:animate-scale-in" aria-hidden="true" />
                )}
                <Icon aria-hidden="true" className="w-6 h-6" />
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

      {/* Staff keyboard shortcut help overlay (?) */}
      {shortcutHelpOpen && isStaffUser && (
        <div
          className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center motion-safe:animate-fade-in"
          onClick={() => setShortcutHelpOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Keyboard shortcuts"
        >
          <div
            className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg border border-lsc-border dark:border-earth-700 max-w-md w-full mx-4 p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">Keyboard Shortcuts</h2>
            <dl className="space-y-2 text-sm">
              {[
                ['⌘K / Ctrl+K', 'Open command palette'],
                ['g c', 'Go to Circulation'],
                ['g h', 'Go to Holds Shelf'],
                ['g p', 'Go to Patrons'],
                ['g r', 'Go to Book Drop'],
                ['?', 'Toggle this help'],
                ['Esc', 'Close dialogs'],
              ].map(([keys, desc]) => (
                <div key={keys} className="flex items-center justify-between gap-3 py-1">
                  <span className="text-lsc-dark/80 dark:text-lsc-cream/80">{desc}</span>
                  <kbd className="px-2 py-1 text-xs font-mono bg-lsc-cream dark:bg-earth-900 rounded border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream">{keys}</kbd>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-xs text-lsc-dark/60 dark:text-lsc-cream/60">
              Shortcuts skip when focus is in an input field.
            </p>
            <button
              onClick={() => setShortcutHelpOpen(false)}
              className="mt-4 w-full px-4 py-2 bg-lsc-rose text-white rounded-lg hover:bg-lsc-rose/90 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
