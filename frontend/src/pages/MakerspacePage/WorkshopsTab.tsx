import React from 'react'
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  Loader2,
} from 'lucide-react'
import { useTranslation } from '@/i18n'
import type { Workshop } from '@/api/makerspace-api'
import type { Event } from '@/api/events-api'
import type { useMakerspace } from './useMakerspace'

type MakerspaceReturn = ReturnType<typeof useMakerspace>

interface WorkshopsTabProps {
  workshopsData: MakerspaceReturn['workshopsData']
  workshopsLoading: MakerspaceReturn['workshopsLoading']
  setSelectedEvent: MakerspaceReturn['setSelectedEvent']
}

const WorkshopsTab: React.FC<WorkshopsTabProps> = ({
  workshopsData,
  workshopsLoading,
  setSelectedEvent,
}) => {
  const { t } = useTranslation()

  return (
    <div className="space-y-4">
      <div className="bg-brand-cream dark:bg-brand-dark/20 border border-earth-200 dark:border-earth-800 rounded-xl p-4 mb-6">
        <p className="text-sm text-brand-dark dark:text-brand-accent-light/50">
          <strong>{t('makerspace.allWorkshopsAreFree')}</strong> Registration is required as space is limited.
          Some workshops provide certification for equipment use.
        </p>
      </div>

      {workshopsLoading ? (
        <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-8 border border-brand-border dark:border-earth-700 text-center">
          <Loader2 className="w-8 h-8 motion-safe:animate-spin mx-auto text-brand-accent mb-2" />
          <p className="text-brand-dark/70 dark:text-brand-cream/80">Loading workshops...</p>
        </div>
      ) : workshopsData?.items && workshopsData.items.length > 0 ? (
        workshopsData.items.map((event: Workshop) => (
          <div
            key={event.id}
            className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700"
          >
            <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <h3 className="font-semibold text-lg text-brand-dark dark:text-earth-50">
                    {event.title}
                  </h3>
                  {event.skill_level && (
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-medium capitalize ${
                        event.skill_level === 'beginner'
                          ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                          : event.skill_level === 'intermediate'
                          ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400'
                          : 'bg-earth-100 dark:bg-earth-800/30 text-brand-accent dark:text-brand-accent-light'
                      }`}
                    >
                      {event.skill_level}
                    </span>
                  )}
                </div>
                <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-3">{event.short_description || event.description}</p>
                <div className="flex flex-wrap gap-4 text-sm text-brand-dark/70 dark:text-brand-cream/80">
                  <span className="flex items-center gap-1">
                    <Calendar aria-hidden="true" className="w-4 h-4" />
                    {new Date(event.start_time).toLocaleDateString('en-US', {
                      weekday: 'long',
                      month: 'long',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock aria-hidden="true" className="w-4 h-4" />
                    {new Date(event.start_time).toLocaleTimeString('en-US', {
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                    {event.end_time && (
                      <>
                        {' - '}
                        {new Date(event.end_time).toLocaleTimeString('en-US', {
                          hour: 'numeric',
                          minute: '2-digit',
                        })}
                      </>
                    )}
                  </span>
                  {event.location && (
                    <span className="flex items-center gap-1">
                      <MapPin aria-hidden="true" className="w-4 h-4" />
                      {event.location}
                    </span>
                  )}
                  {event.spots_remaining !== null && (
                    <span className="flex items-center gap-1">
                      <Users aria-hidden="true" className="w-4 h-4" />
                      {event.spots_remaining > 0
                        ? `${event.spots_remaining} spots left`
                        : 'Waitlist available'}
                    </span>
                  )}
                </div>
              </div>
              {event.registration_required ? (
                <button
                  onClick={() => setSelectedEvent(event as unknown as Event)}
                  className="px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl text-sm font-medium transition-colors whitespace-nowrap"
                >
                  {event.spots_remaining === 0 ? 'Join Waitlist' : 'Register'}
                </button>
              ) : (
                <span className="px-4 py-2 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-xl text-sm font-medium whitespace-nowrap">
                  No Registration Required
                </span>
              )}
            </div>
          </div>
        ))
      ) : (
        <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-8 border border-brand-border dark:border-earth-700 text-center">
          <Calendar className="w-12 h-12 mx-auto text-brand-border dark:text-brand-cream/70 mb-3" />
          <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-2">
            No upcoming makerspace workshops scheduled.
          </p>
          <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70">
            Check back soon or contact us at (555) 867-5309 for more information.
          </p>
        </div>
      )}
    </div>
  )
}

export default WorkshopsTab
