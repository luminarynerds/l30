/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import * as Sentry from "@/lib/sentry-lazy"
import { useState, useEffect } from 'react'
import { useTranslation} from '../i18n/I18nContext'
import toast from 'react-hot-toast'
import { API_BASE } from '@/api/types'
import { AdminShell } from '../components/shells/AdminShell'
import { ModalBackdrop } from '@/components/ui/ModalBackdrop'

interface PartnershipTier {
  name: string
  level: number
  benefits: string[]
  description: string
  pricing?: string
}

interface SchoolTier {
  schoolId: string
  schoolName: string
  currentTier: string
  tierLevel: number
  joinedAt: string
  benefits: string[]
}

interface UpgradeRequest {
  schoolId: string
  schoolName: string
  requestedTier: string
  status: 'pending' | 'approved' | 'rejected'
  requestDate: string
}

const TIER_COLORS: { [key: string]: string } = {
  BRONZE: 'bg-status-warning-100 dark:bg-status-warning-900/30 border-status-warning-300 dark:border-status-warning-700 text-status-warning-900 dark:text-status-warning-200',
  SILVER: 'bg-earth-100 dark:bg-earth-700 border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream',
  GOLD: 'bg-status-warning-100 dark:bg-status-warning-900/30 border-status-warning-300 dark:border-status-warning-700 text-status-warning-900 dark:text-status-warning-200',
  PLATINUM: 'bg-category-100 dark:bg-category-900/30 border-category-300 dark:border-category-700 text-category-900 dark:text-category-200',
}

export default function PartnershipTierManagementPage() {
  const { t } = useTranslation()
  const [loading, setLoading] = useState(true)
  const [tiers, setTiers] = useState<PartnershipTier[]>([])
  const [schools, setSchools] = useState<SchoolTier[]>([])
  const [upgradeRequests, setUpgradeRequests] = useState<UpgradeRequest[]>([])
  const [selectedSchool, setSelectedSchool] = useState<SchoolTier | null>(null)
  const [showUpgradeModal, setShowUpgradeModal] = useState(false)
  const [selectedNewTier, setSelectedNewTier] = useState('')
  const [view, setView] = useState<'tiers' | 'schools' | 'requests'>('tiers')

  useEffect(() => {
    fetchTiers()
    fetchSchools()
    fetchUpgradeRequests()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const fetchTiers = async () => {
    try {
      const response = await fetch(`${API_BASE}/partnership-tiers`)
      if (response.ok) {
        const data = await response.json()
        setTiers(data.tiers || [])
      }
    } catch (error) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
      toast.error(t('partnershipTierManagement.failedToLoadPartnershipTiers'))
    }
  }

  const fetchSchools = async () => {
    try {
      const response = await fetch(`${API_BASE}/school-partnerships/schools`)
      if (response.ok) {
        const data = await response.json()
        const list = Array.isArray(data) ? data : (data?.schools ?? [])
        setSchools(list)
      }
    } catch (error) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
      toast.error(t('partnershipTierManagement.failedToLoadSchools'))
    } finally {
      setLoading(false)
    }
  }

  const fetchUpgradeRequests = async () => {
    try {
      const response = await fetch(`${API_BASE}/school-partnerships/schools/upgrade-requests`)
      if (response.ok) {
        const data = await response.json()
        setUpgradeRequests(data.requests || [])
      }
    } catch (error) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
    }
  }

  const handleUpgradeTier = async () => {
    if (!selectedSchool || !selectedNewTier) return

    try {
      const response = await fetch(
        `${API_BASE}/school-partnerships/schools/${selectedSchool.schoolId}/upgrade-tier/${selectedNewTier}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        }
      )

      if (response.ok) {
        toast.success(t('toast.partnershipTierManagement.successfullyUpgradedSchoolnameToSelectednewtier', { schoolName: selectedSchool.schoolName, selectedNewTier: selectedNewTier }))
        setShowUpgradeModal(false)
        setSelectedSchool(null)
        setSelectedNewTier('')
        fetchSchools()
      } else {
        toast.error(t('partnershipTierManagement.failedToUpgradePartnershipTier'))
      }
    } catch (error) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
      toast.error(t('partnershipTierManagement.errorUpdatingPartnershipTier'))
    }
  }

  const handleApproveRequest = async (request: UpgradeRequest) => {
    try {
      const response = await fetch(
        `${API_BASE}/school-partnerships/schools/${request.schoolId}/upgrade-requests/${request.schoolId}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'approved' }),
        }
      )

      if (response.ok) {
        toast.success(t('toast.partnershipTierManagement.approvedUpgradeRequestForSchoolname', { schoolName: request.schoolName }))
        fetchUpgradeRequests()
        fetchSchools()
      }
    } catch (error) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
      toast.error(t('partnershipTierManagement.failedToApproveRequest'))
    }
  }

  const handleRejectRequest = async (request: UpgradeRequest) => {
    try {
      const response = await fetch(
        `${API_BASE}/school-partnerships/schools/${request.schoolId}/upgrade-requests/${request.schoolId}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'rejected' }),
        }
      )

      if (response.ok) {
        toast.success(t('toast.partnershipTierManagement.rejectedUpgradeRequestForSchoolname', { schoolName: request.schoolName }))
        fetchUpgradeRequests()
      }
    } catch (error) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
      toast.error(t('partnershipTierManagement.failedToRejectRequest'))
    }
  }

  return (

    <AdminShell title="Partnership Tier Management">    <div className="min-h-screen bg-earth-50 dark:bg-earth-900 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="font-serif text-4xl font-bold text-lsc-dark dark:text-lsc-cream mb-4">
            Partnership Tier Management
          </h1>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
            Manage school partnership tiers and benefits
          </p>
        </div>

        {/* View Tabs */}
        <div className="flex gap-4 mb-8">
          <button
            onClick={() => setView('tiers')}
            className={`px-6 py-3 rounded-lg font-medium transition ${
              view === 'tiers'
                ? 'bg-earth-600 text-white'
                : 'bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream hover:bg-earth-100 dark:hover:bg-earth-700'
            }`}
          >
            Partnership Tiers
          </button>
          <button
            onClick={() => setView('schools')}
            className={`px-6 py-3 rounded-lg font-medium transition ${
              view === 'schools'
                ? 'bg-earth-600 text-white'
                : 'bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream hover:bg-earth-100 dark:hover:bg-earth-700'
            }`}
          >
            Schools & Tiers
          </button>
          <button
            onClick={() => setView('requests')}
            className={`px-6 py-3 rounded-lg font-medium transition relative ${
              view === 'requests'
                ? 'bg-earth-600 text-white'
                : 'bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream hover:bg-earth-100 dark:hover:bg-earth-700'
            }`}
          >
            Upgrade Requests
            {upgradeRequests.filter((r) => r.status === 'pending').length > 0 && (
              <span className="absolute top-0 right-0 bg-status-danger-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                {upgradeRequests.filter((r) => r.status === 'pending').length}
              </span>
            )}
          </button>
        </div>

        {/* Partnership Tiers View */}
        {view === 'tiers' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              {tiers.map((tier) => (
                <div
                  key={tier.name}
                  className={`rounded-xl shadow-lg p-6 border-2 ${TIER_COLORS[tier.name]}`}
                >
                  <h3 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">{tier.name}</h3>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">{tier.description}</p>
                  {tier.pricing && (
                    <p className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">{tier.pricing}</p>
                  )}
                  <div className="space-y-2">
                    <h4 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-3">Benefits:</h4>
                    <ul className="space-y-1">
                      {tier.benefits.map((benefit, idx) => (
                        <li key={idx} className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 flex items-start">
                          <span className="mr-2">✓</span>
                          <span>{benefit}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Schools & Tiers View */}
        {view === 'schools' && (
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg overflow-hidden">
            {loading ? (
              <div className="p-8 text-center text-lsc-dark/70 dark:text-lsc-cream/70">Loading schools...</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-earth-100 dark:bg-earth-700 border-b border-lsc-border dark:border-earth-700">
                    <tr>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                        School Name
                      </th>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                        Current Tier
                      </th>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                        Joined
                      </th>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                        Benefits
                      </th>
                      <th className="px-6 py-3 text-right text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-earth-200 dark:divide-earth-700">
                    {schools.map((school) => (
                      <tr
                        key={school.schoolId}
                        className="hover:bg-earth-50 dark:hover:bg-earth-700 transition"
                      >
                        <td className="px-6 py-4 text-lsc-dark dark:text-lsc-cream">{school.schoolName}</td>
                        <td className="px-6 py-4">
                          <span className={`px-3 py-1 rounded-full text-sm font-semibold ${TIER_COLORS[school.currentTier]}`}>
                            {school.currentTier}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-lsc-dark/70 dark:text-lsc-cream/70 text-sm">
                          {new Date(school.joinedAt).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                          {school.benefits.length} benefits
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button
                            onClick={() => {
                              setSelectedSchool(school)
                              setShowUpgradeModal(true)
                            }}
                            className="px-4 py-2 bg-earth-600 text-white rounded-lg hover:bg-earth-700 transition text-sm"
                          >
                            Manage Tier
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Upgrade Requests View */}
        {view === 'requests' && (
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg overflow-hidden">
            {upgradeRequests.length === 0 ? (
              <div className="p-8 text-center text-lsc-dark/70 dark:text-lsc-cream/70">
                No upgrade requests at this time
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-earth-100 dark:bg-earth-700 border-b border-lsc-border dark:border-earth-700">
                    <tr>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                        School
                      </th>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                        Requested Tier
                      </th>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                        Date
                      </th>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                        Status
                      </th>
                      <th className="px-6 py-3 text-right text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-earth-200 dark:divide-earth-700">
                    {upgradeRequests.map((request) => (
                      <tr
                        key={request.schoolId}
                        className="hover:bg-earth-50 dark:hover:bg-earth-700 transition"
                      >
                        <td className="px-6 py-4 text-lsc-dark dark:text-lsc-cream">{request.schoolName}</td>
                        <td className="px-6 py-4">
                          <span className={`px-3 py-1 rounded-full text-sm font-semibold ${TIER_COLORS[request.requestedTier]}`}>
                            {request.requestedTier}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-lsc-dark/70 dark:text-lsc-cream/70 text-sm">
                          {new Date(request.requestDate).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`px-3 py-1 rounded-full text-sm font-semibold ${
                              request.status === 'pending'
                                ? 'bg-status-warning-200 dark:bg-status-warning-900/30 text-status-warning-900 dark:text-status-warning-200'
                                : request.status === 'approved'
                                  ? 'bg-status-success-200 dark:bg-status-success-900/40 text-status-success-900 dark:text-status-success-200'
                                  : 'bg-status-danger-200 dark:bg-status-danger-900/30 text-status-danger-900 dark:text-status-danger-200'
                            }`}
                          >
                            {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right space-x-2">
                          {request.status === 'pending' && (
                            <>
                              <button
                                onClick={() => handleApproveRequest(request)}
                                className="px-3 py-2 bg-status-success-600 text-white rounded-lg hover:bg-status-success-700 transition text-sm"
                              >
                                Approve
                              </button>
                              <button
                                onClick={() => handleRejectRequest(request)}
                                className="px-3 py-2 bg-status-danger-600 text-white rounded-lg hover:bg-status-danger-700 transition text-sm"
                              >
                                Reject
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Upgrade Modal */}
        {showUpgradeModal && selectedSchool && (
          <ModalBackdrop onClose={() => { setShowUpgradeModal(false); setSelectedSchool(null); setSelectedNewTier('') }} title="Upgrade Tier">
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg max-w-md w-full p-8">
              <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
                Upgrade Tier for {selectedSchool.schoolName}
              </h2>

              <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-6">
                Current tier: <span className="font-semibold">{selectedSchool.currentTier}</span>
              </p>

              <div className="mb-6">
                <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">
                  Select New Tier
                </label>
                <select
                  value={selectedNewTier}
                  onChange={(e) => setSelectedNewTier(e.target.value)}
                  className="w-full px-4 py-2 border border-lsc-border dark:border-earth-700 rounded-lg dark:bg-earth-700 dark:text-earth-100"
                >
                  <option value="">-- Choose a tier --</option>
                  {tiers.map((tier) => (
                    <option key={tier.name} value={tier.name}>
                      {tier.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex gap-4">
                <button
                  onClick={() => {
                    setShowUpgradeModal(false)
                    setSelectedSchool(null)
                    setSelectedNewTier('')
                  }}
                  className="flex-1 px-4 py-2 bg-earth-200 dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream rounded-lg hover:bg-earth-300 dark:hover:bg-earth-600 transition"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpgradeTier}
                  disabled={!selectedNewTier}
                  className="flex-1 px-4 py-2 bg-earth-600 text-white rounded-lg hover:bg-earth-700 disabled:bg-earth-400 transition"
                >
                  Update Tier
                </button>
              </div>
            </div>
          </ModalBackdrop>
        )}
      </div>
    </div>
  </AdminShell>
  )
}