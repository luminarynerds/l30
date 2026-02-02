import { useState, useEffect, useMemo } from 'react'
import { Outlet, Link, useLocation } from 'react-router-dom'
import { BookOpen, Calendar, Home, User, Monitor, Sparkles, GraduationCap, Sun, Moon, LogIn, Briefcase, Heart, MessageCircle, Library, Database, Settings, Compass, HelpCircle, Leaf } from 'lucide-react'
import { usePreferences } from '../contexts/PreferencesContext'
import { useAuth } from '../contexts/AuthContext'
import { useTranslation } from '../i18n/I18nContext'
import { useThemeToggle } from '../hooks/useThemeToggle'
import AuthModals from './AuthModals'
import MobileMoreMenu from './MobileMoreMenu'
import NavDropdown from './NavDropdown'
import Breadcrumbs from './Breadcrumbs'
import LanguageSwitcher from './LanguageSwitcher'
import NotificationsDropdown from './NotificationsDropdown'
import { clsx } from '../utils/helpers'

export default function Layout(): React.ReactElement {
  const location = useLocation()
  const { isAuthenticated } = useAuth()
  const { t } = useTranslation()
  const { isDark, toggleTheme } = useThemeToggle()
  const { preferences } = usePreferences()
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login')

  const isActive = (path: string, exact = false): boolean => {
    if (exact) return location.pathname === path
    return location.pathname.startsWith(path)
  }

  // Desktop navigation structure - using translations
  const exploreItems = useMemo(
    () => [
      { to: '/public-reading-lists', label: t('navigation.publicReadingLists'), icon: Heart },
      { to: '/indie', label: t('navigation.localAuthors'), icon: Heart },
      { to: '/digital', label: t('navigation.digitalResources'), icon: Monitor },
      { to: '/databases', label: t('navigation.databases'), icon: Database },
      { to: '/gutenberg', label: t('navigation.freeEbooks'), icon: Library },
      { to: '/seed-library', label: 'Seed Library', icon: Leaf },
    ],
    [t]
  )

  const helpItems = useMemo(
    () => [
      { to: '/ai', label: t('navigation.aiTools'), icon: Sparkles },
      { to: '/ask-librarian', label: t('navigation.askALibrarian'), icon: MessageCircle },
      { to: '/learn', label: t('navigation.learn'), icon: GraduationCap },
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

  // Mobile bottom nav - using translations
  const bottomNavItems = useMemo(
    () => [
      { to: '/', label: t('navigation.home'), icon: Home, exact: true },
      { to: '/catalog', label: t('navigation.catalog'), icon: BookOpen },
      { to: '/events', label: t('navigation.events'), icon: Calendar },
      { to: '/account', label: t('navigation.account'), icon: User },
    ],
    [t]
  )

  // Apply content density to document root
  useEffect(() => {
    const contentDensity = (preferences as Record<string, unknown>).content_density || 'comfortable'
    document.documentElement.setAttribute('data-content-density', String(contentDensity))
  }, [preferences])

  return (
    <div className="min-h-screen bg-lsc-cream dark:bg-lsc-dark flex flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-lsc-orange focus:text-white focus:rounded-2xl"
      >
        {t('navigation.skipToMainContent')}
      </a>

      <header className="bg-lsc-brown dark:bg-earth-950 text-white shadow-lg" role="banner">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Link to="/" className="flex items-center gap-3" aria-label={`${t('header.libraryFullName')} - ${t('navigation.home')}`}>
              <div className="w-10 h-10 rounded-2xl flex items-center justify-center" aria-hidden="true">
                <BookOpen aria-hidden="true" className="w-6 h-6 text-lsc-orange dark:text-lsc-orange-light" />
              </div>
              <div>
                <span className="text-lg font-serif font-bold leading-tight block">{t('header.libraryName')}</span>
                <span className="text-xs text-lsc-cream/60 block">{t('header.librarySubtitle')}</span>
              </div>
            </Link>

            <div className="hidden lg:flex items-center gap-2">
              <nav className="flex items-center gap-1" role="navigation" aria-label={t('navigation.mainNavigation')}>
                {/* Catalog - promoted to top-level */}
                <Link
                  to="/catalog"
                  className={clsx(
                    'flex items-center gap-2 px-3 py-2 rounded-2xl text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-orange',
                    isActive('/catalog')
                      ? 'bg-lsc-orange text-white'
                      : 'text-lsc-cream hover:bg-lsc-brown/80 hover:text-white'
                  )}
                  aria-current={isActive('/catalog') ? 'page' : undefined}
                >
                  <BookOpen aria-hidden="true" className="w-4 h-4" />
                  {t('navigation.catalog')}
                </Link>

                {/* Explore dropdown - discovery resources */}
                <NavDropdown
                  label={t('navigation.explore')}
                  icon={Compass}
                  items={exploreItems}
                  isActive={isActive}
                />

                {/* Programs & Events dropdown */}
                <NavDropdown
                  label={t('navigation.programsAndEvents')}
                  icon={Calendar}
                  items={programsEventsItems}
                  isActive={isActive}
                />

                {/* Help dropdown - assistance and learning */}
                <NavDropdown
                  label={t('navigation.help')}
                  icon={HelpCircle}
                  items={helpItems}
                  isActive={isActive}
                />

                {/* Staff link - only for authenticated users */}
                {isAuthenticated && (
                  <Link
                    to="/staff"
                    className={clsx(
                      'flex items-center gap-2 px-3 py-2 rounded-2xl text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-orange',
                      isActive('/staff')
                        ? 'bg-lsc-orange text-white'
                        : 'text-lsc-cream hover:bg-lsc-brown/80 hover:text-white'
                    )}
                    aria-current={isActive('/staff') ? 'page' : undefined}
                  >
                    <Briefcase aria-hidden="true" className="w-4 h-4" />
                    {t('navigation.staff')}
                  </Link>
                )}

                {/* My Account - direct link */}
                <Link
                  to="/account"
                  className={clsx(
                    'flex items-center gap-2 px-3 py-2 rounded-2xl text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-orange',
                    isActive('/account')
                      ? 'bg-lsc-orange text-white'
                      : 'text-lsc-cream hover:bg-lsc-brown/80 hover:text-white'
                  )}
                  aria-current={isActive('/account') ? 'page' : undefined}
                >
                  <User aria-hidden="true" className="w-4 h-4" />
                  {t('navigation.myAccount')}
                </Link>
              </nav>

              {!isAuthenticated && (
                <button
                  onClick={() => {
                    setAuthModalMode('login')
                    setAuthModalOpen(true)
                  }}
                  className="ml-3 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-2xl flex items-center gap-2 font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-cream"
                >
                  <LogIn aria-hidden="true" className="w-4 h-4" />
                  {t('navigation.login')}
                </button>
              )}

              {isAuthenticated && (
                <NotificationsDropdown className="ml-3" />
              )}

              {/* Settings dropdown - theme and language */}
              <NavDropdown
                label={t('navigation.settings')}
                icon={Settings}
                items={[]}
                isActive={() => false}
                customContent={
                  <div className="py-2">
                    <div className="px-3 py-2">
                      <span className="text-xs font-medium text-lsc-dark/60 dark:text-lsc-cream/60 uppercase tracking-wider">
                        {t('navigation.appearance')}
                      </span>
                    </div>
                    <button
                      onClick={toggleTheme}
                      className="w-full flex items-center gap-3 px-3 py-2 text-sm text-lsc-dark dark:text-lsc-cream hover:bg-lsc-orange/10 dark:hover:bg-lsc-orange/20 transition-colors"
                    >
                      {isDark ? <Sun aria-hidden="true" className="w-4 h-4" /> : <Moon aria-hidden="true" className="w-4 h-4" />}
                      {isDark ? t('header.switchToLightMode') : t('header.switchToDarkMode')}
                    </button>
                    <div className="my-2 border-t border-lsc-border dark:border-lsc-dark/30" />
                    <div className="px-3 py-2">
                      <span className="text-xs font-medium text-lsc-dark/60 dark:text-lsc-cream/60 uppercase tracking-wider">
                        {t('navigation.language')}
                      </span>
                    </div>
                    <div className="px-1">
                      <LanguageSwitcher inline />
                    </div>
                  </div>
                }
              />
            </div>

          </div>
        </div>
      </header>


      <main id="main-content" className="flex-1 max-w-7xl mx-auto px-4 py-8 w-full pb-24 lg:pb-8" role="main" tabIndex={-1}>
        <Breadcrumbs />
        <Outlet />
      </main>

      <footer className="bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream py-10" role="contentinfo">
        <div className="max-w-7xl mx-auto px-4">
          {/* Logo and tagline */}
          <div className="mb-8">
            <Link to="/" className="inline-flex items-center gap-3 mb-2">
              <BookOpen aria-hidden="true" className="w-6 h-6 text-lsc-orange" />
              <span className="text-lg font-serif font-bold">{t('header.libraryFullName')}</span>
            </Link>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{t('footer.tagline')}</p>
          </div>

          {/* Three-column grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
            {/* Contact */}
            <section aria-labelledby="footer-contact-heading">
              <h2 id="footer-contact-heading" className="text-sm font-semibold uppercase tracking-wider mb-3">{t('footer.contact')}</h2>
              <address className="not-italic space-y-2 text-sm">
                <p>{t('footer.address')}<br />{t('footer.city')}</p>
                <p>
                  <a href="tel:5551234567" className="hover:text-lsc-orange transition-colors">{t('footer.phone')}</a>
                </p>
                <p>
                  <a href="mailto:howdy@littleschitt.com" className="hover:text-lsc-orange transition-colors">{t('footer.email')}</a>
                </p>
              </address>
            </section>

            {/* Hours */}
            <section aria-labelledby="footer-hours-heading">
              <h2 id="footer-hours-heading" className="text-sm font-semibold uppercase tracking-wider mb-3">{t('footer.hours')}</h2>
              <dl className="space-y-1 text-sm">
                <div className="flex justify-between gap-4">
                  <dt>{t('footer.hoursMonThu')}</dt>
                  <dd>{t('footer.timesMonThu')}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt>{t('footer.hoursFriSat')}</dt>
                  <dd>{t('footer.timesFriSat')}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt>{t('footer.hoursSunday')}</dt>
                  <dd>{t('footer.timesSunday')}</dd>
                </div>
              </dl>
            </section>

            {/* Explore */}
            <nav role="navigation" aria-labelledby="footer-explore-heading">
              <h2 id="footer-explore-heading" className="text-sm font-semibold uppercase tracking-wider mb-3">{t('footer.explore')}</h2>
              <ul className="space-y-2 text-sm">
                <li><Link to="/catalog" className="hover:text-lsc-orange transition-colors">{t('navigation.catalog')}</Link></li>
                <li><Link to="/events" className="hover:text-lsc-orange transition-colors">{t('navigation.events')}</Link></li>
                <li><Link to="/digital" className="hover:text-lsc-orange transition-colors">{t('navigation.digitalResources')}</Link></li>
                <li><Link to="/about" className="hover:text-lsc-orange transition-colors">{t('common.about')}</Link></li>
                <li><Link to="/board" className="hover:text-lsc-orange transition-colors">{t('navigation.boardOfDirectors')}</Link></li>
                <li><Link to="/faq" className="hover:text-lsc-orange transition-colors">{t('navigation.faq')}</Link></li>
              </ul>
            </nav>
          </div>

          {/* Settings bar */}
          <div className="border-t border-lsc-border dark:border-lsc-dark/30 pt-6 pb-6">
            <div className="flex flex-wrap items-center justify-center gap-4">
              <Link
                to="/accessibility"
                className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-lsc-orange/10 hover:bg-lsc-orange/20 dark:bg-lsc-orange-light/20 dark:hover:bg-lsc-orange/30 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-orange text-sm"
                aria-label={t('header.accessibilitySettings')}
              >
                <User aria-hidden="true" className="w-4 h-4" />
                <span>{t('accessibility.title')}</span>
              </Link>
            </div>
          </div>

          {/* Copyright */}
          <div className="border-t border-lsc-border dark:border-lsc-dark/30 pt-6">
            <p className="text-xs text-center text-lsc-dark/60 dark:text-lsc-cream/60">{t('footer.copyright')}</p>
            <p className="text-xs text-center text-lsc-dark/50 dark:text-lsc-cream/50 mt-2">{t('footer.poweredBy')}</p>
          </div>
        </div>
      </footer>

      <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-lsc-cream dark:bg-lsc-brown border-t border-lsc-border dark:border-lsc-dark/30 z-40 shadow-lg" style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }} role="navigation" aria-label={t('navigation.mobileNavigation')}>
        <div className="flex justify-around items-stretch">
          {bottomNavItems.map(({ to, label, icon: Icon, exact }) => (
            <Link
              key={to}
              to={to}
              className={clsx(
                'flex flex-col items-center justify-center gap-1 px-3 py-3 min-w-[64px] min-h-[64px] flex-1 rounded-none transition-colors touch-manipulation',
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
          <MobileMoreMenu onOpenAuth={() => {
            setAuthModalMode('login')
            setAuthModalOpen(true)
          }} />
        </div>
      </nav>

      <AuthModals
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        initialMode={authModalMode}
      />
    </div>
  )
}
