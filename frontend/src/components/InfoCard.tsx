import React from 'react'
import { Clock, MapPin } from 'lucide-react'
import { useAccessibility } from '../features/accessibility/hooks/useAccessibility'

interface InfoCardProps {
  type: 'hours' | 'location'
  isOpen?: boolean
}

const InfoCard: React.FC<InfoCardProps> = ({ type, isOpen = true }) => {
  // Access accessibility settings for reduce motion
  let reduceMotion = false
  try {
    const accessibility = useAccessibility()
    reduceMotion = accessibility.reduceMotion
  } catch {
    // If not wrapped in AccessibilityProvider, use browser preference
    reduceMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  }

  if (type === 'hours') {
    return (
      <div className="bg-white dark:bg-earth-800 p-8 rounded-xl shadow-sm border border-lsc-border dark:border-earth-700 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2 mb-4 text-lsc-dark/60 dark:text-lsc-cream/60">
            <Clock className="w-5 h-5" />
            <h2 className="text-sm font-bold uppercase tracking-wider font-serif text-lsc-dark dark:text-lsc-cream">
              When We're Open
            </h2>
          </div>
          <div className="space-y-2 text-sm text-lsc-dark dark:text-lsc-cream">
            <div className="flex justify-between border-b border-lsc-border dark:border-earth-700 pb-2">
              <span>Monday - Thursday</span>
              <span className="font-bold">9 AM - 8 PM</span>
            </div>
            <div className="flex justify-between border-b border-lsc-border dark:border-earth-700 pb-2">
              <span>Friday - Saturday</span>
              <span className="font-bold">10 AM - 6 PM</span>
            </div>
            <div className="flex justify-between">
              <span>Sunday</span>
              <span className="font-bold">1 PM - 5 PM</span>
            </div>
          </div>
        </div>
        <div className="mt-6 pt-4 border-t border-lsc-border dark:border-earth-700">
          {isOpen ? (
            <span className="inline-flex items-center gap-2 text-xs font-bold text-green-700 dark:text-green-400 bg-green-50 dark:bg-green-900/30 px-3 py-1 rounded-full">
              <span className={`w-2 h-2 rounded-full bg-green-600 dark:bg-green-400 ${reduceMotion ? '' : 'motion-safe:animate-pulse'}`} aria-hidden="true" />
              Open Now
            </span>
          ) : (
            <span className="inline-flex items-center gap-2 text-xs font-bold text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-900/30 px-3 py-1 rounded-full">
              <span className="w-2 h-2 rounded-full bg-red-600 dark:bg-red-400" />
              Closed
            </span>
          )}
        </div>
      </div>
    )
  }

  if (type === 'location') {
    return (
      <div className="bg-white dark:bg-earth-800 p-8 rounded-xl shadow-sm border border-lsc-border dark:border-earth-700">
        <div className="flex items-center gap-2 mb-4 text-lsc-dark/60 dark:text-lsc-cream/60">
          <MapPin className="w-5 h-5" />
          <h2 className="text-sm font-bold uppercase tracking-wider font-serif text-lsc-dark dark:text-lsc-cream">
            Where to Find Us
          </h2>
        </div>
        <address className="not-italic text-sm space-y-3">
          <p className="font-medium text-lsc-dark dark:text-lsc-cream">
            123 Main Street
            <br />
            Little Schitt Creek, ON K6A 1A0
          </p>
          <p>
            <a
              href="tel:6135551234"
              className="text-lsc-orange dark:text-lsc-orange-light font-bold hover:underline decoration-2"
            >
              (613) 555-1234
            </a>
          </p>
          <p>
            <a
              href="mailto:howdy@littleschitt.com"
              className="text-lsc-orange dark:text-lsc-orange-light font-bold hover:underline decoration-2"
            >
              howdy@littleschitt.com
            </a>
          </p>
        </address>
        <p className="mt-4 text-xs text-lsc-dark/70 dark:text-lsc-cream/80">
          Parking in back. Accessible entrance on Main St.
        </p>
      </div>
    )
  }

  return null
}

export default InfoCard
