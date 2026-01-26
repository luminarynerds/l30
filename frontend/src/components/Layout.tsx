import { useState } from 'react'
import { Outlet, Link, useLocation } from 'react-router-dom'
import { BookOpen, Calendar, Home, User, Monitor, Sparkles, GraduationCap, Clock, ChevronRight, Mail, Phone, MapPin, Sun, Moon, LogIn, UserCircle, Briefcase, Search } from 'lucide-react'
import { usePreferences } from '../contexts/PreferencesContext'
import { useAuth } from '../contexts/AuthContext'
import AuthModals from './AuthModals'
import MobileMoreMenu from './MobileMoreMenu'
import NavDropdown from './NavDropdown'
import { clsx } from '../utils/helpers'

// Desktop navigation structure - grouped for clarity
const browseItems = [
  { to: '/catalog', label: 'Catalog', icon: BookOpen },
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

      <header className="bg-lsc-brown dark:bg-earth-950 text-white shadow-lg">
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
              <nav className="flex items-center gap-1" aria-label="Main navigation">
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


      <main id="main-content" className="flex-1 max-w-7xl mx-auto px-4 py-8 w-full pb-24 lg:pb-8" tabIndex={-1}>
        <Outlet />
      </main>

      <footer className="bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream py-12">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 mb-8">
            {/* Left Column - ~40% */}
            <div className="lg:max-w-md">
              <Link to="/" className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-2xl flex items-center justify-center">
                  <BookOpen aria-hidden="true" className="w-6 h-6 text-lsc-orange" />
                </div>
                <div>
                  <span className="text-lg font-serif font-bold block">Little Schitt Creek</span>
                  <span className="text-xs text-lsc-dark/60 dark:text-lsc-cream/80 block">Regional Library</span>
                </div>
              </Link>
              <p className="text-sm mb-6">Serving our community since 1952. Free resources, programs, and services for all.</p>

              <div className="space-y-3">
                <div className="flex items-start gap-2">
                  <MapPin aria-hidden="true" className="w-4 h-4 text-lsc-orange mt-0.5 flex-shrink-0" />
                  <span className="text-sm">123 Main Street<br />Little Schitt Creek, ON K0A 1A0</span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone aria-hidden="true" className="w-4 h-4 text-lsc-orange flex-shrink-0" />
                  <a href="tel:6135551234" className="text-sm hover:text-lsc-orange transition-colors">(613) 555-1234</a>
                </div>
                <div className="flex items-center gap-2">
                  <Mail aria-hidden="true" className="w-4 h-4 text-lsc-orange flex-shrink-0" />
                  <a href="mailto:howdy@littleschitt.com" className="text-sm hover:text-lsc-orange transition-colors">howdy@littleschitt.com</a>
                </div>
              </div>
            </div>

            {/* Right Column - ~60% */}
            <div className="space-y-8">
              {/* Hours Section */}
              <section aria-labelledby="footer-hours-heading">
                <div className="flex items-center gap-2 mb-4">
                  <Clock aria-hidden="true" className="w-5 h-5 text-lsc-orange" />
                  <h2 id="footer-hours-heading" className="text-sm font-semibold uppercase tracking-wider">Hours</h2>
                </div>
                <dl className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <dt>Mon-Thu</dt>
                    <dd className="font-medium">9 AM - 8 PM</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt>Fri-Sat</dt>
                    <dd className="font-medium">10 AM - 6 PM</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt>Sunday</dt>
                    <dd className="font-medium">1 PM - 5 PM</dd>
                  </div>
                </dl>
              </section>

              {/* Quick Links */}
              <nav aria-labelledby="footer-quicklinks-heading">
                <h2 id="footer-quicklinks-heading" className="text-sm font-semibold uppercase tracking-wider mb-4">Quick Links</h2>
                <div className="grid sm:grid-cols-2 gap-x-8 gap-y-2">
                  <Link to="/catalog" className="text-sm hover:text-lsc-orange transition-colors flex items-center gap-1">
                    <ChevronRight aria-hidden="true" className="w-4 h-4" />
                    Browse Catalog
                  </Link>
                  <Link to="/events" className="text-sm hover:text-lsc-orange transition-colors flex items-center gap-1">
                    <ChevronRight aria-hidden="true" className="w-4 h-4" />
                    Events Calendar
                  </Link>
                  <Link to="/digital" className="text-sm hover:text-lsc-orange transition-colors flex items-center gap-1">
                    <ChevronRight aria-hidden="true" className="w-4 h-4" />
                    Digital Resources
                  </Link>
                  <Link to="/business" className="text-sm hover:text-lsc-orange transition-colors flex items-center gap-1">
                    <ChevronRight aria-hidden="true" className="w-4 h-4" />
                    Business Resources
                  </Link>
                  <Link to="/about" className="text-sm hover:text-lsc-orange transition-colors flex items-center gap-1">
                    <ChevronRight aria-hidden="true" className="w-4 h-4" />
                    About Us
                  </Link>
                  <Link to="/about/library" className="text-sm hover:text-lsc-orange transition-colors flex items-center gap-1">
                    <ChevronRight aria-hidden="true" className="w-4 h-4" />
                    Our Library
                  </Link>
                  <Link to="/contact" className="text-sm hover:text-lsc-orange transition-colors flex items-center gap-1">
                    <ChevronRight aria-hidden="true" className="w-4 h-4" />
                    Contact
                  </Link>
                  <Link to="/faq" className="text-sm hover:text-lsc-orange transition-colors flex items-center gap-1">
                    <ChevronRight aria-hidden="true" className="w-4 h-4" />
                    FAQ
                  </Link>
                </div>
              </nav>
            </div>
          </div>

          <div className="border-t border-lsc-border dark:border-lsc-dark/30 pt-8">
            <p className="text-sm text-center text-lsc-dark dark:text-lsc-cream">&copy; 2026 Little Schitt Creek Regional Library</p>
          </div>
        </div>
      </footer>

      {location.pathname !== '/ai' && (
        <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-lsc-cream dark:bg-lsc-brown border-t border-lsc-border dark:border-lsc-dark/30 z-40" style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }} aria-label="Mobile navigation">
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
      )}

      <AuthModals
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        initialMode={authModalMode}
      />
    </div>
  )
}
