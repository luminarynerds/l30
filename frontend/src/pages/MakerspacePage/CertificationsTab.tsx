/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import React from 'react'
import {
  Loader2,
  CheckCircle,
  Award,
} from 'lucide-react'
import type { useMakerspace } from './useMakerspace'

type MakerspaceReturn = ReturnType<typeof useMakerspace>

interface CertificationsTabProps {
  myCertsData: MakerspaceReturn['myCertsData']
  myCertsLoading: MakerspaceReturn['myCertsLoading']
  certTypesData: MakerspaceReturn['certTypesData']
  certTypesLoading: MakerspaceReturn['certTypesLoading']
  enrollMutation: MakerspaceReturn['enrollMutation']
}

const CertificationsTab: React.FC<CertificationsTabProps> = ({
  myCertsData,
  myCertsLoading,
  certTypesData,
  certTypesLoading,
  enrollMutation,
}) => {
  return (
    <div>
      {/* Info Banner */}
      <div className="bg-lsc-cream dark:bg-earth-800/20 border border-lsc-border dark:border-earth-700 rounded-xl p-4 mb-6">
        <div className="flex items-start gap-3">
          <Award aria-hidden="true" className="w-5 h-5 text-lsc-rose dark:text-lsc-rose-light mt-0.5" />
          <div>
            <p className="text-sm text-lsc-dark dark:text-lsc-cream">
              <strong>Certifications</strong> are required for certain equipment. Complete the training and get certified to unlock access!
            </p>
          </div>
        </div>
      </div>

      {/* My Certifications */}
      <div className="mb-8">
        <h3 className="font-serif font-semibold text-lg text-lsc-dark dark:text-earth-50 mb-4">
          Your Certifications
        </h3>
        {myCertsLoading ? (
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-8 border border-lsc-border dark:border-earth-700 text-center">
            <Loader2 className="w-8 h-8 motion-safe:animate-spin mx-auto text-lsc-rose mb-2" />
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70">Loading certifications...</p>
          </div>
        ) : myCertsData && myCertsData.length > 0 ? (
          <div className="grid md:grid-cols-2 gap-4">
            {myCertsData.map((cert) => (
              <div
                key={cert.id}
                className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-medium text-lsc-dark dark:text-earth-50">
                      {cert.certification_type_name || 'Certification'}
                    </h4>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                      {cert.status === 'active' ? (
                        <span className="flex items-center gap-1 text-status-success-600 dark:text-status-success-400">
                          <CheckCircle className="w-4 h-4" /> Active
                          {cert.expires_at && ` until ${new Date(cert.expires_at).toLocaleDateString()}`}
                        </span>
                      ) : (
                        <span className="capitalize">{cert.status}</span>
                      )}
                    </p>
                  </div>
                  {cert.status === 'active' && (
                    <Award className="w-6 h-6 text-lsc-rose" />
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-8 border border-lsc-border dark:border-earth-700 text-center">
            <Award className="w-12 h-12 mx-auto text-lsc-border dark:text-lsc-cream/70 mb-3" />
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
              You don't have any certifications yet. Enroll below to get started!
            </p>
          </div>
        )}
      </div>

      {/* Available Certifications */}
      <div>
        <h3 className="font-serif font-semibold text-lg text-lsc-dark dark:text-earth-50 mb-4">
          Available Certification Programs
        </h3>
        {certTypesLoading ? (
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-8 border border-lsc-border dark:border-earth-700 text-center">
            <Loader2 className="w-8 h-8 motion-safe:animate-spin mx-auto text-lsc-rose mb-2" />
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70">Loading certification types...</p>
          </div>
        ) : certTypesData && certTypesData.length > 0 ? (
          <div className="grid md:grid-cols-2 gap-4">
            {certTypesData.map((certType) => {
              const isEnrolled = myCertsData?.some(c => c.certification_type_id === certType.id)
              return (
                <div
                  key={certType.id}
                  className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700"
                >
                  <h4 className="font-serif font-semibold text-lsc-dark dark:text-earth-50 mb-2">
                    {certType.name}
                  </h4>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
                    {certType.description}
                  </p>
                  {certType.training_duration_hours && (
                    <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">
                      Duration: ~{certType.training_duration_hours} hour{Number(certType.training_duration_hours) > 1 ? 's' : ''}
                    </p>
                  )}
                  <button
                    onClick={() => enrollMutation.mutate(certType.id)}
                    disabled={isEnrolled || enrollMutation.isPending}
                    className={`w-full px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
                      isEnrolled
                        ? 'bg-status-success-100 dark:bg-status-success-900/30 text-status-success-700 dark:text-status-success-400 cursor-not-allowed'
                        : 'bg-lsc-rose hover:bg-lsc-rose/90 text-white'
                    }`}
                  >
                    {isEnrolled ? 'Already Enrolled' : 'Enroll Now'}
                  </button>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-8 border border-lsc-border dark:border-earth-700 text-center">
            <Award className="w-12 h-12 mx-auto text-lsc-border dark:text-lsc-cream/70 mb-3" />
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
              No certification programs available at this time.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

export default CertificationsTab
