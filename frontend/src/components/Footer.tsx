import { useState, useEffect, useMemo, useCallback } from 'react'
import { ChevronUp } from 'lucide-react'
import { useTranslation } from '../i18n/I18nContext'
import { FooterLayer1, FooterLayer2, FooterLayer3 } from './footer'

// Library hours configuration
const LIBRARY_HOURS = {
  // 0 = Sunday, 1 = Monday, etc.
  0: { open: 13, close: 17 }, // Sunday: 1 PM - 5 PM
  1: { open: 9, close: 20 },  // Monday: 9 AM - 8 PM
  2: { open: 9, close: 20 },  // Tuesday: 9 AM - 8 PM
  3: { open: 9, close: 20 },  // Wednesday: 9 AM - 8 PM
  4: { open: 9, close: 20 },  // Thursday: 9 AM - 8 PM
  5: { open: 10, close: 18 }, // Friday: 10 AM - 6 PM
  6: { open: 10, close: 18 }, // Saturday: 10 AM - 6 PM
}

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

function formatTime(hour: number): string {
  const h = hour > 12 ? hour - 12 : hour
  const period = hour >= 12 ? 'PM' : 'AM'
  return `${h} ${period}`
}

function getLibraryStatus(): { isOpen: boolean; statusText: string; statusKey: string; statusParams: Record<string, string> } {
  const now = new Date()
  const day = now.getDay()
  const hour = now.getHours()
  const hours = LIBRARY_HOURS[day as keyof typeof LIBRARY_HOURS]

  if (hour >= hours.open && hour < hours.close) {
    const time = formatTime(hours.close)
    return {
      isOpen: true,
      statusText: `Open until ${time}`,
      statusKey: 'footer.openUntil',
      statusParams: { time },
    }
  } else {
    // Check if library opens later today
    if (hour < hours.open) {
      const time = formatTime(hours.open)
      return {
        isOpen: false,
        statusText: `Opens at ${time}`,
        statusKey: 'footer.opensAt',
        statusParams: { time },
      }
    }

    // Find next day library is open
    const nextDay = (day + 1) % 7
    const nextHours = LIBRARY_HOURS[nextDay as keyof typeof LIBRARY_HOURS]
    const time = formatTime(nextHours.open)

    if (nextDay === (day + 1) % 7) {
      return {
        isOpen: false,
        statusText: `Opens tomorrow at ${time}`,
        statusKey: 'footer.opensTomorrow',
        statusParams: { time },
      }
    }

    return {
      isOpen: false,
      statusText: `Opens ${DAY_NAMES[nextDay]} at ${time}`,
      statusKey: 'footer.opensOnDay',
      statusParams: { day: DAY_NAMES[nextDay], time },
    }
  }
}

// Enhanced focus ring style for better visibility (4px ring)
const focusRingClass = 'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-lsc-orange focus-visible:ring-offset-4 focus-visible:ring-offset-lsc-cream dark:focus-visible:ring-offset-lsc-brown'

export default function Footer() {
  const { t } = useTranslation()

  const [showBackToTop, setShowBackToTop] = useState(false)

  // Get current library status
  const libraryStatus = useMemo(() => getLibraryStatus(), [])

  // Show back to top button when scrolled down
  useEffect(() => {
    const handleScroll = () => {
      setShowBackToTop(window.scrollY > 400)
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const scrollToTop = useCallback(() => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    })
  }, [])

  // Static text and contrast classes
  const textSizeClass = 'text-sm'
  const smallTextSizeClass = 'text-xs'
  const headingTextSizeClass = 'text-base'
  const contrastClass = 'text-lsc-dark dark:text-lsc-cream'
  const mutedContrastClass = 'text-lsc-dark/80 dark:text-lsc-cream/80'

  return (
    <>
      <footer
        id="footer"
        className={`bg-lsc-cream dark:bg-lsc-brown ${contrastClass} py-10`}
        role="contentinfo"
        aria-label={t('footer.footerNavigation')}
      >
        <div className="max-w-7xl mx-auto px-4">
          {/* Layer 1: Primary content - Logo, Newsletter, Contact, CTA */}
          <FooterLayer1
            focusRingClass={focusRingClass}
            textSizeClass={textSizeClass}
            headingTextSizeClass={headingTextSizeClass}
            smallTextSizeClass={smallTextSizeClass}
            contrastClass={contrastClass}
            mutedContrastClass={mutedContrastClass}
          />

          {/* Visual separator */}
          <div className="border-t border-lsc-border dark:border-lsc-dark/30 my-10" />

          {/* Layer 2: Main navigation - Hours, Explore, Services */}
          <FooterLayer2
            libraryStatus={libraryStatus}
            focusRingClass={focusRingClass}
            textSizeClass={textSizeClass}
            smallTextSizeClass={smallTextSizeClass}
            mutedContrastClass={mutedContrastClass}
          />

          {/* Visual separator */}
          <div className="border-t border-lsc-border dark:border-lsc-dark/30 my-8" />

          {/* Layer 3: Secondary/utility - Quick Actions, Social, Copyright */}
          <FooterLayer3
            focusRingClass={focusRingClass}
            textSizeClass={textSizeClass}
            smallTextSizeClass={smallTextSizeClass}
            mutedContrastClass={mutedContrastClass}
          />
        </div>
      </footer>

      {/* Back to Top Button */}
      <button
        onClick={scrollToTop}
        className={`fixed bottom-20 lg:bottom-8 right-4 p-3 rounded-full bg-lsc-orange text-white shadow-lg z-30 ${focusRingClass} transition-all duration-300 ${
          showBackToTop
            ? 'opacity-100 translate-y-0'
            : 'opacity-0 translate-y-4 pointer-events-none'
        }`}
        aria-label={t('footer.backToTop')}
      >
        <ChevronUp aria-hidden className="w-5 h-5" />
      </button>
    </>
  )
}
