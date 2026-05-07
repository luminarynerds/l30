/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import React from 'react'
import {
  Info,
  Loader2,
  MapPin,
  DollarSign,
  CheckCircle,
  Wrench,
} from 'lucide-react'
import { useTranslation } from '@/i18n'
import { getStatusBadge } from './utils'
import type { useMakerspace } from './useMakerspace'

type MakerspaceReturn = ReturnType<typeof useMakerspace>

interface EquipmentTabProps {
  resourcesData: MakerspaceReturn['resourcesData']
  resourcesLoading: MakerspaceReturn['resourcesLoading']
  hasResourceCertification: MakerspaceReturn['hasResourceCertification']
  setSelectedEquipment: MakerspaceReturn['setSelectedEquipment']
  setActiveTab: MakerspaceReturn['setActiveTab']
}

const EquipmentTab: React.FC<EquipmentTabProps> = ({
  resourcesData,
  resourcesLoading,
  hasResourceCertification,
  setSelectedEquipment,
  setActiveTab,
}) => {
  const { t } = useTranslation()

  return (
    <div>
      {/* Info Banner */}
      <div className="bg-lsc-cream dark:bg-earth-800/20 border border-lsc-border dark:border-earth-700 rounded-xl p-4 mb-6">
        <div className="flex items-start gap-3">
          <Info aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light mt-0.5" />
          <div>
            <p className="text-sm text-lsc-dark dark:text-lsc-cream">
              <strong>{t('makerspace.firstTimeUsingTheMakerspace')}</strong> Some equipment requires a brief certification course before use.
              Check the requirements below and sign up for a workshop to get certified!
            </p>
          </div>
        </div>
      </div>

      {/* Equipment Grid */}
      {resourcesLoading ? (
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-8 border border-lsc-border dark:border-earth-700 text-center">
          <Loader2 className="w-8 h-8 motion-safe:animate-spin mx-auto text-lsc-orange mb-2" />
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">Loading equipment...</p>
        </div>
      ) : resourcesData?.items && resourcesData.items.length > 0 ? (
        <div className="grid md:grid-cols-2 gap-4">
          {resourcesData.items.map((resource) => (
            <div
              key={resource.id}
              className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700"
            >
              <div className="flex justify-between items-start mb-3">
                <div>
                  <h3 className="font-serif font-semibold text-lg text-lsc-dark dark:text-earth-50">
                    {resource.name}
                  </h3>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                    {resource.resource_type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                  </p>
                </div>
                {getStatusBadge(resource.status)}
              </div>
              {resource.location && (
                <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mb-3 flex items-center gap-1">
                  <MapPin className="w-3 h-3" /> {resource.location}
                </p>
              )}
              {resource.hourly_cost && (
                <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mb-3 flex items-center gap-1">
                  <DollarSign className="w-3 h-3" /> ${resource.hourly_cost}/hour
                </p>
              )}
              <div className="flex items-center justify-between">
                {resource.requires_certification ? (
                  <span className="text-xs text-lsc-orange dark:text-lsc-orange-light flex items-center gap-1">
                    <Info aria-hidden="true" className="w-3 h-3" />
                    Certification required
                    {hasResourceCertification(resource.id) && (
                      <CheckCircle className="w-3 h-3 text-green-500 ml-1" />
                    )}
                  </span>
                ) : (
                  <span />
                )}
                <button
                  onClick={() => {
                    setSelectedEquipment(resource.id)
                    setActiveTab('booking')
                  }}
                  disabled={resource.status !== 'available'}
                  className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
                    resource.status === 'available'
                      ? 'bg-lsc-orange hover:bg-lsc-orange/90 text-white'
                      : 'bg-lsc-cream dark:bg-lsc-brown text-lsc-dark/70 dark:text-lsc-cream/70 cursor-not-allowed'
                  }`}
                >
                  Book Now
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-8 border border-lsc-border dark:border-earth-700 text-center">
          <Wrench className="w-12 h-12 mx-auto text-lsc-border dark:text-lsc-cream/70 mb-3" />
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
            No equipment available at this time.
          </p>
        </div>
      )}
    </div>
  )
}

export default EquipmentTab
