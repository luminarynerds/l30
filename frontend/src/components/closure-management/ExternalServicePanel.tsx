/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import React, { useState } from 'react'
import {
  Globe,
  Phone,
  MessageSquare,
  MapPin,
  ExternalLink,
  CheckCircle,
  Clock,
  AlertCircle,
} from 'lucide-react'
import { useTranslation } from '@/i18n'

interface ExternalServicePanelProps {
  closureId: number
  website: boolean
  phoneMessage: boolean
  socialMedia: boolean
  googleMaps: boolean
  appleMaps: boolean
  onUpdate: (services: {
    website: boolean
    phoneMessage: boolean
    socialMedia: boolean
    googleMaps: boolean
    appleMaps: boolean
  }) => Promise<void>
}

interface ServiceItem {
  key: keyof Omit<ExternalServicePanelProps, 'closureId' | 'onUpdate'>
  label: string
  description: string
  icon: React.ReactNode
  link?: string
  linkLabel?: string
}

export const ExternalServicePanel: React.FC<ExternalServicePanelProps> = ({
  closureId: _closureId,
  website,
  phoneMessage,
  socialMedia,
  googleMaps,
  appleMaps,
  onUpdate,
}) => {
  const { t } = useTranslation()
  const [isUpdating, setIsUpdating] = useState(false)
  const [expandedService, setExpandedService] = useState<string | null>(null)

  const services: ServiceItem[] = [
    {
      key: 'website',
      label: 'Website',
      description: t('components.closureManagement.externalServicePanel.updateHomepageAndLocationPage'),
      icon: <Globe className="w-6 h-6" />,
      link: 'https://example.com/admin',
      linkLabel: 'Edit Website',
    },
    {
      key: 'phoneMessage',
      label: 'Phone Message',
      description: t('components.closureManagement.externalServicePanel.updateIvrVoicemailMessage'),
      icon: <Phone className="w-6 h-6" />,
      link: 'https://phone.example.com/ivr',
      linkLabel: 'Update Message',
    },
    {
      key: 'socialMedia',
      label: 'Social Media',
      description: t('components.closureManagement.externalServicePanel.postOnBlueskyMastodon'),
      icon: <MessageSquare className="w-6 h-6" />,
      link: 'https://bsky.app/profile/library2030.org',
      linkLabel: 'Post Update',
    },
    {
      key: 'googleMaps',
      label: 'Google Maps',
      description: t('components.closureManagement.externalServicePanel.updateGoogleBusinessProfile'),
      icon: <MapPin className="w-6 h-6" />,
      link: 'https://business.google.com',
      linkLabel: 'Google Business',
    },
    {
      key: 'appleMaps',
      label: 'Apple Maps',
      description: t('components.closureManagement.externalServicePanel.updateAppleMapsHours'),
      icon: <MapPin className="w-6 h-6" />,
      link: 'https://maps.apple.com',
      linkLabel: 'Apple Maps',
    },
  ]

  const getStatusByKey = (key: ServiceItem['key']): boolean => {
    return (
      {
        website,
        phoneMessage,
        socialMedia,
        googleMaps,
        appleMaps,
      }[key] || false
    )
  }

  const handleToggle = async (key: ServiceItem['key']) => {
    setIsUpdating(true)
    try {
      const updates = {
        website,
        phoneMessage,
        socialMedia,
        googleMaps,
        appleMaps,
        [key]: !getStatusByKey(key),
      }
      await onUpdate(updates)
    } finally {
      setIsUpdating(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="bg-earth-50 dark:bg-earth-800/20 border border-lsc-border dark:border-earth-700 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-lsc-rose dark:text-lsc-rose-light flex-shrink-0 mt-0.5" />
          <div className="text-sm text-earth-800 dark:text-lsc-rose-light">
            <p className="font-medium">{t('components.closureManagement.externalServicePanel.updateAllExternalServices')}</p>
            <p className="mt-1">
              Click on each service to open it in a new window. Mark as complete when done.
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {services.map((service) => {
          const isCompleted = getStatusByKey(service.key)

          return (
            <div
              key={service.key}
              className={`border rounded-lg transition ${
                isCompleted
                  ? 'bg-status-success-50 dark:bg-status-success-900/20 border-status-success-200 dark:border-status-success-800'
                  : 'bg-lsc-white dark:bg-earth-800 border-lsc-border dark:border-earth-700 hover:border-lsc-border dark:hover:border-earth-600'
              }`}
            >
              <button
                onClick={() =>
                  setExpandedService(
                    expandedService === service.key ? null : service.key
                  )
                }
                className="w-full p-4 flex items-start justify-between"
              >
                <div className="flex items-start gap-4 flex-1">
                  <div
                    className={`p-2 rounded ${
                      isCompleted
                        ? 'bg-status-success-100 dark:bg-status-success-900/30 text-status-success-600'
                        : 'bg-earth-100 dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70'
                    }`}
                  >
                    {service.icon}
                  </div>
                  <div className="text-left">
                    <h3 className="font-medium text-lsc-dark dark:text-lsc-cream">
                      {service.label}
                    </h3>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                      {service.description}
                    </p>
                  </div>
                </div>

                {isCompleted ? (
                  <CheckCircle className="w-6 h-6 text-status-success-600 flex-shrink-0" />
                ) : (
                  <Clock className="w-6 h-6 text-status-warning-600 flex-shrink-0" />
                )}
              </button>

              {expandedService === service.key && (
                <div className="bg-earth-50 dark:bg-earth-900 border-t border-lsc-border dark:border-earth-700 p-4 space-y-3">
                  {service.link && (
                    <a
                      href={service.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 bg-lsc-rose hover:bg-lsc-rose/90 text-white rounded font-medium transition"
                    >
                      {service.linkLabel}
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}

                  <div className="bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded p-4 text-sm">
                    <p className="font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                      Suggested message:
                    </p>
                    <p className="text-lsc-dark/70 dark:text-lsc-cream/70 italic">
                      "{new Date().toLocaleDateString()} - {new Date().toLocaleTimeString()}: {
                        'We are temporarily closed today due to an unexpected closure.'
                      }"
                    </p>
                  </div>

                  <button
                    onClick={() => handleToggle(service.key)}
                    disabled={isUpdating}
                    className={`w-full py-2 rounded font-medium transition ${
                      isCompleted
                        ? 'bg-earth-200 dark:bg-earth-600 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-earth-300 dark:hover:bg-earth-500'
                        : 'bg-status-success-600 text-white hover:bg-status-success-700'
                    } disabled:opacity-50`}
                  >
                    {isCompleted ? '✓ Completed' : 'Mark as Complete'}
                  </button>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Summary */}
      <div className="bg-earth-50 dark:bg-earth-900 border border-lsc-border dark:border-earth-700 rounded-lg p-4">
        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
          <strong>Progress:</strong>{' '}
          {[website, phoneMessage, socialMedia, googleMaps, appleMaps].filter(Boolean)
            .length}/{services.length}{' '}
          services updated
        </p>
        <div className="mt-3 h-2 bg-earth-200 dark:bg-earth-600 rounded-full overflow-hidden">
          <div
            className="h-full bg-status-success-600 rounded-full transition-all"
            style={{
              width: `${
                ([website, phoneMessage, socialMedia, googleMaps, appleMaps].filter(
                  Boolean
                ).length /
                  services.length) *
                100
              }%`,
            }}
          />
        </div>
      </div>
    </div>
  )
}
