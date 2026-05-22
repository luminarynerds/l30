/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { Link } from 'react-router-dom'
import { Clock, MapPin, Phone, HelpCircle, Calendar } from 'lucide-react'
import type { TechHelpOption } from '@/api/tech-support-api'

/**
 * Always-visible "talk to a person" block.
 *
 * Source: existing `getTechHelpOptions()` API. The hotline option is
 * identified by the presence of a `phone` field (a stable signal)
 * rather than its display title. Drop-in vs Appointments are still
 * keyed by title here — finalizing that off-display-strings is
 * Agent 3's I7.
 */
interface TalkToAPersonProps {
  options: TechHelpOption[]
}

// TODO(Agent 3 / I7): replace these title-keyed maps with stable
// fields on TechHelpOption (e.g. option.kind: 'drop_in' | 'appointment' | 'hotline').
const titleIconMap: Record<string, React.ReactNode> = {
  'Drop-In Tech Help': <HelpCircle aria-hidden="true" className="w-6 h-6" />,
  'Tech Appointments': <Calendar aria-hidden="true" className="w-6 h-6" />,
}

function getIcon(option: TechHelpOption): React.ReactNode {
  if (option.phone) {
    return <Phone aria-hidden="true" className="w-6 h-6" />
  }
  return titleIconMap[option.title] ?? <HelpCircle aria-hidden="true" className="w-6 h-6" />
}

export default function TalkToAPerson({ options }: TalkToAPersonProps): React.ReactElement | null {
  if (!options || options.length === 0) {
    return null
  }

  return (
    <section
      aria-labelledby="tech-help-people-heading"
      className="mb-10 p-5 sm:p-6 bg-sage-50 dark:bg-sage-900/20 border border-sage-200 dark:border-sage-800 rounded-xl"
      data-testid="tech-talk-to-a-person"
    >
      <div className="flex items-center gap-2 mb-4">
        <HelpCircle aria-hidden="true" className="w-5 h-5 text-sage-700 dark:text-sage-300" />
        <h2
          id="tech-help-people-heading"
          className="font-serif text-lg font-semibold text-lsc-dark dark:text-earth-50"
        >
          Need to talk to a person?
        </h2>
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {options.map((option) => {
          const isHotline = Boolean(option.phone)
          return (
            <div
              key={option.title}
              className="flex flex-col bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700"
            >
              <div className="flex items-center gap-2 mb-2">
                <span className="text-lsc-rose dark:text-lsc-rose-light">{getIcon(option)}</span>
                <h3 className="font-serif font-semibold text-base text-lsc-dark dark:text-earth-50">
                  {option.title}
                </h3>
              </div>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">
                {option.description}
              </p>
              <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 space-y-1 mb-3">
                <p className="flex items-center gap-1.5">
                  <Clock aria-hidden="true" className="w-3.5 h-3.5" />
                  {option.schedule}
                </p>
                {option.location && (
                  <p className="flex items-center gap-1.5">
                    <MapPin aria-hidden="true" className="w-3.5 h-3.5" />
                    {option.location}
                  </p>
                )}
                {option.phone && (
                  <p className="flex items-center gap-1.5">
                    <Phone aria-hidden="true" className="w-3.5 h-3.5" />
                    {option.phone}
                  </p>
                )}
              </div>
              <div className="mt-auto">
                {isHotline && option.phone ? (
                  <a
                    href={`tel:${option.phone.replace(/[^\d+]/g, '')}`}
                    aria-label={`Call ${option.phone}`}
                    className="inline-flex items-center justify-center w-full min-h-[44px] px-4 py-2 bg-lsc-rose hover:bg-lsc-rose/90 text-white rounded-xl text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-rose focus-visible:ring-offset-2"
                    data-testid="tech-help-hotline-call"
                  >
                    <Phone aria-hidden="true" className="w-4 h-4 mr-1.5" />
                    Call Now
                  </a>
                ) : (
                  <Link
                    to={option.title === 'Tech Appointments' ? '/events' : '/guides'}
                    className="inline-flex items-center justify-center w-full min-h-[44px] px-4 py-2 bg-lsc-rose hover:bg-lsc-rose/90 text-white rounded-xl text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-rose focus-visible:ring-offset-2"
                    aria-label={option.title === 'Tech Appointments' ? undefined : `Learn more about ${option.title}`}
                  >
                    {option.title === 'Tech Appointments' ? 'Book Appointment' : 'Learn More'}
                  </Link>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
