import { useState } from 'react'
import { Outlet, Link, useLocation } from 'react-router-dom'
import { BookOpen, Calendar, Home, User, Monitor, Sparkles, GraduationCap, Clock, ChevronRight, Mail, Phone, MapPin, Sun, Moon, LogIn, UserCircle, Briefcase, Eye } from 'lucide-react'
import { usePreferences } from '../contexts/PreferencesContext'
import { useAuth } from '../contexts/AuthContext'
import AuthModals from './AuthModals'

const navLinks = [
  { to: '/', label: 'Home', icon: Home, exact: true },
  { to: '/catalog', label: 'Catalog', icon: BookOpen },
  { to: '/events', label: 'Events', icon: Calendar },
  { to: '/digital', label: 'Digital Resources', icon: Monitor },
  { to: '/ai', label: 'AI Tools', icon: Sparkles },
  { to: '/learn', label: 'Learn', icon: GraduationCap },
  { to: '/account', label: 'My Account', icon: User },
]

const staffNavLinks = [
  { to: '/', label: 'Home', icon: Home, exact: true },
  { to: '/catalog', label: 'Catalog', icon: BookOpen },
  { to: '/events', label: 'Events', icon: Calendar },
  { to: '/staff', label: 'Staff', icon: Briefcase },
  { to: '/ai', label: 'AI Tools', icon: Sparkles },
  { to: '/learn', label: 'Learn', icon: GraduationCap },
  { to: '/account', label: 'My Account', icon: User },
]

const bottomNavItems = navLinks.slice(0, 5)

function clsx(...classes: (string | boolean | undefined)[]): string {
  return classes.filter(Boolean).join(' ')
}

export default function Layout(): React.ReactElement {
  const location = useLocation()
  const { preferences, updatePreferences } = usePreferences()
  const { isAuthenticated, user } = useAuth()
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login')
  const [sensoryQuietMode, setSensoryQuietMode] = useState(false)

  const isDark = preferences.theme === 'dark' ||
    (preferences.theme === 'system' && typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches)

  const toggleTheme = () => {
    updatePreferences({ theme: isDark ? 'light' : 'dark' })
  }

  const toggleSensoryQuietMode = () => {
    setSensoryQuietMode(!sensoryQuietMode)
    if (typeof document !== 'undefined') {
      if (!sensoryQuietMode) {
        document.body.classList.add('sensory-quiet-mode')
      } else {
        document.body.classList.remove('sensory-quiet-mode')
      }
    }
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
                {(isAuthenticated ? staffNavLinks : navLinks).map(({ to, label, icon: Icon, exact }) => (
                  <Link
                    key={to}
                    to={to}
                    className={clsx(
                      'flex items-center gap-2 px-3 py-2 rounded-2xl text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-orange',
                      isActive(to, exact)
                        ? 'bg-lsc-orange text-white'
                        : 'text-lsc-cream hover:bg-lsc-brown/80 hover:text-white'
                    )}
                    aria-current={isActive(to, exact) ? 'page' : undefined}
                  >
                    <Icon aria-hidden="true" className="w-4 h-4" />
                    {label}
                  </Link>
                ))}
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
              <button
                onClick={toggleSensoryQuietMode}
                className={clsx(
                  'ml-2 p-2 rounded-2xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-cream',
                  sensoryQuietMode
                    ? 'bg-lsc-orange hover:bg-lsc-orange/90 text-white'
                    : 'bg-lsc-brown/80 hover:bg-lsc-brown text-lsc-cream dark:text-lsc-cream'
                )}
                title="Toggle Quiet Mode (High Contrast)"
                aria-label="Toggle Sensory Quiet Mode (High Contrast)"
              >
                <Eye aria-hidden="true" className="w-5 h-5 transition-colors" />
              </button>
              <Link
                to="/accessibility"
                className="ml-2 p-2 rounded-2xl bg-lsc-brown/80 hover:bg-lsc-brown text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-cream"
                aria-label="Accessibility settings"
              >
                <UserCircle aria-hidden="true" className="w-5 h-5" />
              </Link>
            </div>

            <div className="lg:hidden flex items-center gap-2">
              <button
                onClick={toggleTheme}
                className="p-2 rounded-2xl bg-lsc-brown/80 hover:bg-lsc-brown text-white transition-colors"
                aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              >
                {isDark ? <Sun aria-hidden="true" className="w-5 h-5" /> : <Moon aria-hidden="true" className="w-5 h-5" />}
              </button>
              <button
                onClick={toggleSensoryQuietMode}
                className={clsx(
                  'p-2 rounded-2xl transition-colors',
                  sensoryQuietMode
                    ? 'bg-lsc-orange hover:bg-lsc-orange/90 text-white'
                    : 'bg-lsc-brown/80 hover:bg-lsc-brown text-lsc-cream dark:text-lsc-cream'
                )}
                title="Toggle Quiet Mode (High Contrast)"
                aria-label="Toggle Sensory Quiet Mode (High Contrast)"
              >
                <Eye aria-hidden="true" className="w-5 h-5 transition-colors" />
              </button>
              <Link
                to="/accessibility"
                className="p-2 rounded-2xl bg-lsc-brown/80 hover:bg-lsc-brown text-white transition-colors"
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
                  <a href="mailto:info@lscpl.ca" className="text-sm hover:text-lsc-orange transition-colors">info@lscpl.ca</a>
                </div>
              </div>
            </div>

            {/* Right Column - ~60% */}
            <div className="space-y-8">
              {/* Hours Section */}
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <Clock aria-hidden="true" className="w-5 h-5 text-lsc-orange" />
                  <h2 className="text-sm font-semibold uppercase tracking-wider">Hours</h2>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>Mon-Thu</span>
                    <span className="font-medium">9 AM - 8 PM</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Fri-Sat</span>
                    <span className="font-medium">10 AM - 6 PM</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Sunday</span>
                    <span className="font-medium">1 PM - 5 PM</span>
                  </div>
                </div>
              </div>

              {/* Quick Links */}
              <div>
                <h2 className="text-sm font-semibold uppercase tracking-wider mb-4">Quick Links</h2>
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
                  <Link to="/contact" className="text-sm hover:text-lsc-orange transition-colors flex items-center gap-1">
                    <ChevronRight aria-hidden="true" className="w-4 h-4" />
                    Contact
                  </Link>
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-lsc-border dark:border-lsc-dark/30 pt-8">
            <p className="text-sm text-center text-lsc-dark dark:text-lsc-cream">&copy; 2026 Little Schitt Creek Regional Library</p>
          </div>
        </div>
      </footer>

      {location.pathname !== '/ai' && (<nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-lsc-cream dark:bg-lsc-brown border-t border-lsc-border dark:border-lsc-dark/30 z-40" style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }} aria-label="Mobile navigation">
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
        </div>
      </nav>)}

      <AuthModals
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        initialMode={authModalMode}
      />
    </div>
  )
}
