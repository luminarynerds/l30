import { useState, useEffect, useMemo, useCallback, memo } from 'react'
import { Outlet, Link, useLocation } from 'react-router-dom'
import { ArrowRightLeft, BookOpen, Calendar, Home, User, Monitor, Sparkles, GraduationCap, Sun, Moon, LogIn, Briefcase, Heart, MessageCircle, Library, Database, Compass, HelpCircle, Leaf, Bell, CreditCard, LogOut, ChevronRight, Scale, Laptop, ShoppingCart, Trees, Settings } from 'lucide-react'
import { usePreferences } from '../contexts/PreferencesContext'
import { useAuth } from '../contexts/AuthContext'
import { useTranslation } from '../i18n/I18nContext'
import { useThemeToggle } from '../hooks/useThemeToggle'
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
import NavigationProgress from './NavigationProgress'
import { PanicAlertSystem } from './PanicAlertSystem'
import { clsx } from '../utils/helpers'

// Memoized navigation link component for better performance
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
        'flex items-center gap-2 px-3 py-2 rounded-2xl text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-orange',
        isActive
          ? 'bg-lsc-orange text-white'
          : 'text-lsc-cream hover:bg-lsc-orange hover:text-white'
      )}
      aria-current={isActive ? 'page' : undefined}
    >
      <Icon aria-hidden="true" className="w-4 h-4" />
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
  const { isSticky, isVisible } = useStickyHeader(80)
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login')
  const isStaffUser = Boolean(user && ['STAFF', 'ADMIN', 'SUPER_ADMIN'].includes(user.role))

  // Memoized isActive function
  const isActive = useCallback((path: string, exact = false): boolean => {
    if (exact) return location.pathname === path
    return location.pathname.startsWith(path)
  }, [location.pathname])

  // Desktop navigation structure - using translations
  const exploreItems = useMemo(
    () => [
      { to: '/public-reading-lists', label: t('navigation.publicReadingLists'), icon: Heart },
      { to: '/banned-books', label: 'Banned Books', icon: BookOpen },
    ],
    [t]
  )

  const collectionsItems = useMemo(
    () => [
      { to: '/digital', label: t('navigation.digitalResources'), icon: Monitor },
      { to: '/databases', label: t('navigation.databases'), icon: Database },
      { to: '/gutenberg', label: t('navigation.freeEbooks'), icon: Library },
    ],
    [t]
  )

  const helpItems = useMemo(
    () => [
      { to: '/ask-librarian', label: t('navigation.askALibrarian'), icon: MessageCircle },
      { to: '/tech', label: t('navigation.techSupport'), icon: Laptop },
    ],
    [t]
  )

  const learnItems = useMemo(
    () => [
      { to: '/learn', label: t('navigation.learn'), icon: GraduationCap },
      { to: '/ai', label: t('navigation.aiTools'), icon: Sparkles },
    ],
    [t]
  )

  const programsEventsItems = useMemo(
    () => [
      { to: '/events', label: t('navigation.events'), icon: Calendar },
      { to: '/programs', label: t('navigation.readingPrograms'), icon: BookOpen },
    ],
    [t]
  )

  const genealogyItems = useMemo(
    () => [
      { to: '/genealogy/training', label: 'Research Training', icon: GraduationCap },
      { to: '/genealogy/ask-genealogist', label: 'Ask a Genealogist', icon: MessageCircle },
      { to: '/genealogy/archives', label: 'Community Archives', icon: Library },
    ],
    [t]
  )

  // Mobile bottom nav - using translations
  const bottomNavItems = useMemo(
    () => [
      { to: '/', label: t('navigation.home'), icon: Home, exact: true },
      { to: '/catalog', label: t('navigation.catalog'), icon: BookOpen },
      { to: '/events', label: t('navigation.events'), icon: Calendar },
    ],
    [t]
  )

  // Apply content density to document root
  useEffect(() => {
    const contentDensity = (preferences as Record<string, unknown>).content_density || 'comfortable'
    document.documentElement.setAttribute('data-content-density', String(contentDensity))
  }, [preferences])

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

  return (
    <div className="min-h-screen bg-lsc-cream dark:bg-lsc-dark flex flex-col">
      {/* Panic Alert System - discreet safety alert for staff */}
      {isStaffUser && <PanicAlertSystem />}

      {/* Skip links for accessibility */}
      <div className="sr-only focus-within:not-sr-only focus-within:absolute focus-within:top-4 focus-within:left-4 focus-within:z-[60] focus-within:flex focus-within:gap-2">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:px-4 focus:py-2 focus:bg-lsc-orange focus:text-white focus:rounded-2xl focus:shadow-lg"
        >
          {t('navigation.skipToMainContent')}
        </a>
        <a
          href="#footer"
          className="sr-only focus:not-sr-only focus:px-4 focus:py-2 focus:bg-lsc-orange focus:text-white focus:rounded-2xl focus:shadow-lg"
        >
          {t('footer.skipToFooter')}
        </a>
      </div>

      {/* Sticky Header Container */}
      <div
        className={clsx(
          'sticky top-0 z-50 transition-transform duration-300 ease-out',
          isSticky && !isVisible && '-translate-y-full'
        )}
      >
        <header
          className={clsx(
            'relative bg-lsc-brown dark:bg-earth-950 text-white',
            isSticky && 'shadow-lg'
          )}
          role="banner"
        >
          {/* Navigation progress indicator */}
          <NavigationProgress />

          <div className="max-w-7xl mx-auto px-4 py-3">
            <div className="flex items-center justify-between gap-4">
              {/* Logo and branding */}
              <Link
                to="/"
                className="flex items-center gap-3 flex-shrink-0"
                aria-label={`${t('header.libraryFullName')} - ${t('navigation.home')}`}
              >
                <img
                  src="/logo.svg"
                  alt=""
                  className="w-10 h-10 rounded-lg flex-shrink-0 object-contain"
                  aria-hidden="true"
                />
                <div className="hidden sm:block">
                  <span className="text-lg font-serif font-bold leading-tight block">
                    {t('header.libraryName')}
                  </span>
                  <span className="text-xs text-lsc-cream/60 block">
                    {t('header.librarySubtitle')}
                  </span>
                </div>
              </Link>

              {/* Desktop Navigation */}
              <div className="hidden lg:flex items-center gap-2 flex-1 justify-center">
                <nav
                  className="flex items-center gap-1"
                  role="navigation"
                  aria-label={t('navigation.mainNavigation')}
                >
                  {/* Catalog - promoted to top-level */}
                  <NavLink to="/catalog" isActive={isActive('/catalog')} icon={BookOpen}>
                    {t('navigation.catalog')}
                  </NavLink>

                  {/* Explore dropdown - curated collections */}
                  <NavDropdown
                    label={t('navigation.explore')}
                    icon={Compass}
                    items={exploreItems}
                    isActive={isActive}
                  />

                  {/* Collections dropdown - resource types and access methods */}
                  <NavDropdown
                    label="Collections"
                    icon={Library}
                    items={collectionsItems}
                    isActive={isActive}
                  />

                  {/* Local Authors - community spotlight */}
                  <NavLink
                    to="/indie"
                    isActive={isActive('/indie')}
                    icon={Heart}
                  >
                    {t('navigation.localAuthors')}
                  </NavLink>

                  {/* Seed Library - community program */}
                  <NavLink
                    to="/seed-library"
                    isActive={isActive('/seed-library')}
                    icon={Leaf}
                  >
                    Seed Library
                  </NavLink>

                  {/* Programs & Events dropdown */}
                  <NavDropdown
                    label={t('navigation.programsAndEvents')}
                    icon={Calendar}
                    items={programsEventsItems}
                    isActive={isActive}
                  />

                  {/* Genealogy dropdown - family history and local archives */}
                  <NavDropdown
                    label="Genealogy"
                    icon={Trees}
                    items={genealogyItems}
                    isActive={isActive}
                  />

                  {/* Learn dropdown - educational resources and tools */}
                  <NavDropdown
                    label={t('navigation.learn')}
                    icon={GraduationCap}
                    items={learnItems}
                    isActive={isActive}
                  />

                  {/* Help dropdown - support and assistance */}
                  <NavDropdown
                    label={t('navigation.help')}
                    icon={HelpCircle}
                    items={helpItems}
                    isActive={isActive}
                  />

                  {/* Legal Help - specialized service link */}
                  <NavLink
                    to="/legal"
                    isActive={isActive('/legal')}
                    icon={Scale}
                  >
                    {t('navigation.legalHelp')}
                  </NavLink>
                </nav>
              </div>

              {/* Right side actions */}
              <div className="hidden lg:flex items-center gap-2">
                {/* Search */}
                <HeaderSearch />

                {/* Dark mode quick toggle */}
                <button
                  onClick={toggleTheme}
                  className="flex items-center justify-center w-9 h-9 rounded-full text-lsc-cream hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-orange"
                  aria-label={isDark ? t('header.switchToLightMode') : t('header.switchToDarkMode')}
                >
                  {isDark ? (
                    <Sun aria-hidden="true" className="w-5 h-5" />
                  ) : (
                    <Moon aria-hidden="true" className="w-5 h-5" />
                  )}
                </button>

                {/* Quick Action CTA - Get a Library Card (for non-authenticated users) */}
                {!isAuthenticated && (
                  <button
                    onClick={handleOpenRegister}
                    className="hidden xl:flex items-center gap-2 px-3 py-2 bg-lsc-orange/20 hover:bg-lsc-orange/30 text-lsc-orange-light rounded-full text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-orange"
                  >
                    <CreditCard aria-hidden="true" className="w-4 h-4" />
                    {t('home.quickLinks.libraryCard.title')}
                  </button>
                )}

                {/* Notifications (authenticated only) */}
                {isAuthenticated && <NotificationsDropdown />}

                {/* Account dropdown - consolidated with settings */}
                <NavDropdown
                  label={isAuthenticated ? (user?.first_name || t('navigation.account')) : t('navigation.account')}
                  icon={User}
                  items={[]}
                  isActive={() => isActive('/account') || isActive('/staff')}
                  customContent={
                    <div className="py-2 min-w-[220px]">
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
                              className="flex items-center justify-between gap-3 px-4 py-2 text-sm text-lsc-dark dark:text-lsc-cream hover:bg-lsc-orange/10 dark:hover:bg-lsc-orange/20 transition-colors"
                            >
                              <span className="flex items-center gap-3">
                                <User aria-hidden="true" className="w-4 h-4" />
                                {t('navigation.myAccount')}
                              </span>
                              <ChevronRight aria-hidden="true" className="w-4 h-4 opacity-50" />
                            </Link>

                            <Link
                              to="/account/notifications"
                              className="flex items-center justify-between gap-3 px-4 py-2 text-sm text-lsc-dark dark:text-lsc-cream hover:bg-lsc-orange/10 dark:hover:bg-lsc-orange/20 transition-colors"
                            >
                              <span className="flex items-center gap-3">
                                <Bell aria-hidden="true" className="w-4 h-4" />
                                {t('account.notifications')}
                              </span>
                              <ChevronRight aria-hidden="true" className="w-4 h-4 opacity-50" />
                            </Link>

                            {/* Staff link (authenticated users only) */}
                            <Link
                              to="/staff"
                              className="flex items-center justify-between gap-3 px-4 py-2 text-sm text-lsc-dark dark:text-lsc-cream hover:bg-lsc-orange/10 dark:hover:bg-lsc-orange/20 transition-colors"
                            >
                              <span className="flex items-center gap-3">
                                <Briefcase aria-hidden="true" className="w-4 h-4" />
                                {t('navigation.staff')}
                              </span>
                              <ChevronRight aria-hidden="true" className="w-4 h-4 opacity-50" />
                            </Link>

                            {isStaffUser && (
                              <>
                                <Link
                                  to="/staff/circulation"
                                  className="flex items-center justify-between gap-3 px-4 py-2 text-sm text-lsc-dark dark:text-lsc-cream hover:bg-lsc-orange/10 dark:hover:bg-lsc-orange/20 transition-colors"
                                >
                                  <span className="flex items-center gap-3">
                                    <ArrowRightLeft aria-hidden="true" className="w-4 h-4" />
                                    Circulation
                                  </span>
                                  <ChevronRight aria-hidden="true" className="w-4 h-4 opacity-50" />
                                </Link>
                                <Link
                                  to="/staff/acquisition"
                                  className="flex items-center justify-between gap-3 px-4 py-2 text-sm text-lsc-dark dark:text-lsc-cream hover:bg-lsc-orange/10 dark:hover:bg-lsc-orange/20 transition-colors"
                                >
                                  <span className="flex items-center gap-3">
                                    <ShoppingCart aria-hidden="true" className="w-4 h-4" />
                                    Acquisitions
                                  </span>
                                  <ChevronRight aria-hidden="true" className="w-4 h-4 opacity-50" />
                                </Link>
                              </>
                            )}

                            {/* Admin links (ADMIN users only) */}
                            {user?.role === 'ADMIN' && (
                              <>
                                <div className="border-t border-lsc-border dark:border-earth-700 py-1">
                                  <div className="px-4 py-2">
                                    <span className="text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase tracking-wider">
                                      Administration
                                    </span>
                                  </div>
                                  <Link
                                    to="/admin/features"
                                    className="flex items-center justify-between gap-3 px-4 py-2 text-sm text-lsc-dark dark:text-lsc-cream hover:bg-lsc-orange/10 dark:hover:bg-lsc-orange/20 transition-colors"
                                  >
                                    <span className="flex items-center gap-3">
                                      <Settings aria-hidden="true" className="w-4 h-4" />
                                      Feature Flags
                                    </span>
                                    <ChevronRight aria-hidden="true" className="w-4 h-4 opacity-50" />
                                  </Link>
                                  <Link
                                    to="/admin/site-settings"
                                    className="flex items-center justify-between gap-3 px-4 py-2 text-sm text-lsc-dark dark:text-lsc-cream hover:bg-lsc-orange/10 dark:hover:bg-lsc-orange/20 transition-colors"
                                  >
                                    <span className="flex items-center gap-3">
                                      <Monitor aria-hidden="true" className="w-4 h-4" />
                                      Site Settings
                                    </span>
                                    <ChevronRight aria-hidden="true" className="w-4 h-4 opacity-50" />
                                  </Link>
                                  <Link
                                    to="/admin"
                                    className="flex items-center justify-between gap-3 px-4 py-2 text-sm text-lsc-dark dark:text-lsc-cream hover:bg-lsc-orange/10 dark:hover:bg-lsc-orange/20 transition-colors"
                                  >
                                    <span className="flex items-center gap-3">
                                      <Briefcase aria-hidden="true" className="w-4 h-4" />
                                      All Admin Tools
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
                              className="w-full flex items-center gap-3 px-4 py-2 text-sm text-lsc-dark dark:text-lsc-cream hover:bg-lsc-orange/10 dark:hover:bg-lsc-orange/20 transition-colors"
                            >
                              {isDark ? (
                                <Sun aria-hidden="true" className="w-4 h-4" />
                              ) : (
                                <Moon aria-hidden="true" className="w-4 h-4" />
                              )}
                              {isDark ? t('header.switchToLightMode') : t('header.switchToDarkMode')}
                            </button>
                            <div className="px-4 py-2">
                              <LanguageSwitcher inline />
                            </div>
                          </div>

                          {/* Sign out */}
                          <div className="border-t border-lsc-border dark:border-earth-700 py-1">
                            <button
                              onClick={() => logout()}
                              className="w-full flex items-center gap-3 px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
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
                              className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl text-sm font-medium transition-colors"
                            >
                              <LogIn aria-hidden="true" className="w-4 h-4" />
                              {t('navigation.login')}
                            </button>
                            <button
                              onClick={handleOpenRegister}
                              className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-lsc-cream dark:bg-earth-800 hover:bg-lsc-cream/80 dark:hover:bg-earth-700 text-lsc-dark dark:text-lsc-cream rounded-xl text-sm font-medium transition-colors border border-lsc-border dark:border-earth-600"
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
                              className="w-full flex items-center gap-3 px-4 py-2 text-sm text-lsc-dark dark:text-lsc-cream hover:bg-lsc-orange/10 dark:hover:bg-lsc-orange/20 transition-colors"
                            >
                              {isDark ? (
                                <Sun aria-hidden="true" className="w-4 h-4" />
                              ) : (
                                <Moon aria-hidden="true" className="w-4 h-4" />
                              )}
                              {isDark ? t('header.switchToLightMode') : t('header.switchToDarkMode')}
                            </button>
                            <div className="px-4 py-2">
                              <LanguageSwitcher inline />
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  }
                />
              </div>

              {/* Mobile: Search, Notifications, and Account icons */}
              <div className="flex lg:hidden items-center gap-1">
                <HeaderSearch />
                {isAuthenticated && <NotificationsDropdown />}
                <Link
                  to="/account"
                  className="flex items-center justify-center w-10 h-10 rounded-full text-lsc-cream hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-orange"
                  aria-label={t('navigation.myAccount')}
                >
                  <User aria-hidden="true" className="w-5 h-5" />
                </Link>
              </div>
            </div>
          </div>
        </header>

        {/* Library Status Banner - shows below header */}
        <LibraryStatusBanner />
      </div>

      {/* Main Content */}
      <main
        id="main-content"
        className="flex-1 max-w-7xl mx-auto px-4 py-8 w-full pb-24 lg:pb-8"
        role="main"
        tabIndex={-1}
      >
        <Breadcrumbs />
        <Outlet />
      </main>

      <Footer />

      {/* Mobile Bottom Navigation */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 bg-lsc-cream dark:bg-lsc-brown border-t border-lsc-border dark:border-lsc-dark/30 z-40 shadow-lg"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
        role="navigation"
        aria-label={t('navigation.mobileNavigation')}
      >
        <div className="flex justify-around items-stretch">
          {bottomNavItems.map(({ to, label, icon: Icon, exact }) => (
            <Link
              key={to}
              to={to}
              className={clsx(
                'flex flex-col items-center justify-center gap-1 px-3 py-3 min-w-[64px] min-h-[56px] flex-1 rounded-none transition-colors touch-manipulation active:scale-95',
                isActive(to, exact)
                  ? 'text-lsc-orange dark:text-lsc-orange-light'
                  : 'text-lsc-dark hover:text-lsc-orange dark:text-lsc-cream dark:hover:text-lsc-orange'
              )}
              aria-label={label}
              aria-current={isActive(to, exact) ? 'page' : undefined}
            >
              <Icon aria-hidden="true" className="w-6 h-6" />
              <span className="text-xs whitespace-nowrap leading-tight">{label}</span>
            </Link>
          ))}
          <MobileMoreMenu
            onOpenAuth={handleOpenLogin}
          />
        </div>
      </nav>

      {/* Auth Modals */}
      <AuthModals
        isOpen={authModalOpen}
        onClose={handleCloseAuth}
        initialMode={authModalMode}
      />
    </div>
  )
}
