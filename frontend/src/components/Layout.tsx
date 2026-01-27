import { useState } from 'react'
import { Outlet, Link, useLocation } from 'react-router-dom'
import { BookOpen, Calendar, Home, User, Monitor, Sparkles, GraduationCap, Sun, Moon, LogIn, UserCircle, Briefcase, Search, Heart } from 'lucide-react'
import { usePreferences } from '../contexts/PreferencesContext'
import { useAuth } from '../contexts/AuthContext'
import AuthModals from './AuthModals'
import MobileMoreMenu from './MobileMoreMenu'
import NavDropdown from './NavDropdown'
import { clsx } from '../utils/helpers'

// Desktop navigation structure - grouped for clarity
const browseItems = [
  { to: '/catalog', label: 'Catalog', icon: BookOpen },
  { to: '/indie', label: 'Local Authors', icon: Heart },
  { to: '/digital', label: 'Digital Resources', icon: Monitor },
  { to: '/ai', label: 'AI Tools', icon: Sparkles },
  { to: '/learn', label: 'Learn', icon: GraduationCap },
]

const programsEventsItems = [
  { to: '/events', label: 'Events', icon: Calendar },
  { to: '/programs', label: 'Reading Programs', icon: BookOpen },
]

// Mobile bottom nav - keep flat for simplicity
const bottomNavItems = [
  { to: '/', label: 'Home', icon: Home, exact: true },
  { to: '/catalog', label: 'Catalog', icon: BookOpen },
  { to: '/events', label: 'Events', icon: Calendar },
  { to: '/programs', label: 'Programs', icon: BookOpen },
]

export default function Layout(): React.ReactElement {
  const location = useLocation()
  const { preferences, updatePreferences } = usePreferences()
  const { isAuthenticated } = useAuth()
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login')

  const isDark = preferences.theme === 'dark' ||
    (preferences.theme === 'system' && typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches)

  const toggleTheme = () => {
    updatePreferences({ theme: isDark ? 'light' : 'dark' })
  }

  const isActive = (path: string, exact = false): boolean => {
    if (exact) return location.pathname === path
    return location.pathname.startsWith(path)
  }


  return (
    <div className="min-h-screen bg-lsc-cream dark:bg-lsc-dark flex flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-lsc-orange focus:text-white focus:rounded-2xl"
      >
        Skip to main content
      </a>

      <header className="bg-lsc-brown dark:bg-earth-950 text-white shadow-lg" role="banner">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Link to="/" className="flex items-center gap-3" aria-label="Little Schitt Creek Regional Library - Home">
              <div className="w-10 h-10 rounded-2xl flex items-center justify-center" aria-hidden="true">
                <BookOpen aria-hidden="true" className="w-6 h-6 text-lsc-orange dark:text-lsc-orange" />
              </div>
              <div>
                <span className="text-lg font-serif font-bold leading-tight block">Little Schitt Creek</span>
                <span className="text-xs text-lsc-cream/60 block">Regional Library</span>
              </div>
            </Link>

            <div className="hidden lg:flex items-center gap-2">
              <nav className="flex items-center gap-1" role="navigation" aria-label="Main navigation">
                {/* Home - direct link */}
                <Link
                  to="/"
                  className={clsx(
                    'flex items-center gap-2 px-3 py-2 rounded-2xl text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-orange',
                    isActive('/', true)
                      ? 'bg-lsc-orange text-white'
                      : 'text-lsc-cream hover:bg-lsc-brown/80 hover:text-white'
                  )}
                  aria-current={isActive('/', true) ? 'page' : undefined}
                >
                  <Home aria-hidden="true" className="w-4 h-4" />
                  Home
                </Link>

                {/* Browse dropdown */}
                <NavDropdown
                  label="Browse"
                  icon={Search}
                  items={browseItems}
                  isActive={isActive}
                />

                {/* Programs & Events dropdown */}
                <NavDropdown
                  label="Programs & Events"
                  icon={Calendar}
                  items={programsEventsItems}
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
                    Staff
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
                  My Account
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
                  Sign In
                </button>
              )}

              <button
                onClick={toggleTheme}
                className="ml-2 p-2 rounded-2xl bg-lsc-brown/80 hover:bg-lsc-brown text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-cream"
                aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              >
                {isDark ? <Sun aria-hidden="true" className="w-5 h-5" /> : <Moon aria-hidden="true" className="w-5 h-5" />}
              </button>
              <Link
                to="/accessibility"
                className="ml-2 p-2 rounded-2xl bg-lsc-brown/80 hover:bg-lsc-brown text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-cream"
                aria-label="Accessibility settings"
              >
                <UserCircle aria-hidden="true" className="w-5 h-5" />
              </Link>
            </div>

          </div>
        </div>
      </header>


      <main id="main-content" className="flex-1 max-w-7xl mx-auto px-4 py-8 w-full pb-24 lg:pb-8" role="main" tabIndex={-1}>
        <Outlet />
      </main>

      <footer className="bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream py-10" role="contentinfo">
        <div className="max-w-7xl mx-auto px-4">
          {/* Logo and tagline */}
          <div className="mb-8">
            <Link to="/" className="inline-flex items-center gap-3 mb-2">
              <BookOpen aria-hidden="true" className="w-6 h-6 text-lsc-orange" />
              <span className="text-lg font-serif font-bold">Little Schitt Creek Regional Library</span>
            </Link>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Serving our community since 1952</p>
          </div>

          {/* Three-column grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
            {/* Contact */}
            <section aria-labelledby="footer-contact-heading">
              <h2 id="footer-contact-heading" className="text-sm font-semibold uppercase tracking-wider mb-3">Contact</h2>
              <address className="not-italic space-y-2 text-sm">
                <p>123 Main Street<br />Little Schitt Creek, ON K0A 1A0</p>
                <p>
                  <a href="tel:6135551234" className="hover:text-lsc-orange transition-colors">(613) 555-1234</a>
                </p>
                <p>
                  <a href="mailto:howdy@littleschitt.com" className="hover:text-lsc-orange transition-colors">howdy@littleschitt.com</a>
                </p>
              </address>
            </section>

            {/* Hours */}
            <section aria-labelledby="footer-hours-heading">
              <h2 id="footer-hours-heading" className="text-sm font-semibold uppercase tracking-wider mb-3">Hours</h2>
              <dl className="space-y-1 text-sm">
                <div className="flex justify-between gap-4">
                  <dt>Mon–Thu</dt>
                  <dd>9 AM – 8 PM</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt>Fri–Sat</dt>
                  <dd>10 AM – 6 PM</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt>Sunday</dt>
                  <dd>1 PM – 5 PM</dd>
                </div>
              </dl>
            </section>

            {/* Explore */}
            <nav role="navigation" aria-labelledby="footer-explore-heading">
              <h2 id="footer-explore-heading" className="text-sm font-semibold uppercase tracking-wider mb-3">Explore</h2>
              <ul className="space-y-2 text-sm">
                <li><Link to="/catalog" className="hover:text-lsc-orange transition-colors">Catalog</Link></li>
                <li><Link to="/events" className="hover:text-lsc-orange transition-colors">Events</Link></li>
                <li><Link to="/digital" className="hover:text-lsc-orange transition-colors">Digital Resources</Link></li>
                <li><Link to="/about" className="hover:text-lsc-orange transition-colors">About</Link></li>
                <li><Link to="/faq" className="hover:text-lsc-orange transition-colors">FAQ</Link></li>
              </ul>
            </nav>
          </div>

          {/* Copyright */}
          <div className="border-t border-lsc-border dark:border-lsc-dark/30 pt-6">
            <p className="text-xs text-center text-lsc-dark/60 dark:text-lsc-cream/60">&copy; 2026 Little Schitt Creek Regional Library</p>
          </div>
        </div>
      </footer>

      <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-lsc-cream dark:bg-lsc-brown border-t border-lsc-border dark:border-lsc-dark/30 z-40" style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }} role="navigation" aria-label="Mobile navigation">
        <div className="flex justify-around">
          {bottomNavItems.map(({ to, label, icon: Icon, exact }) => (
            <Link
              key={to}
              to={to}
              className={clsx(
                'flex flex-col items-center gap-1 px-4 py-3 min-h-[56px] flex-1 rounded-none transition-colors',
                isActive(to, exact)
                  ? 'text-lsc-orange dark:text-lsc-orange'
                  : 'text-lsc-dark hover:text-lsc-orange dark:text-lsc-cream dark:hover:text-lsc-orange'
              )}
              aria-label={label}
              aria-current={isActive(to, exact) ? 'page' : undefined}
            >
              <Icon aria-hidden="true" className="w-6 h-6" />
              <span className="text-xs whitespace-nowrap">{label}</span>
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
