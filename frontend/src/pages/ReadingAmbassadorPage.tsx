import * as Sentry from "@sentry/browser"
import { useState, useEffect } from 'react'
import { useTranslation} from '../i18n/I18nContext'
import toast from 'react-hot-toast'
import { API_BASE } from '@/api/types'
import { AdminShell } from '../components/shells/AdminShell'

interface Certification {
  id: number
  teacher_name: string
  school_name: string
  certification_level: string
  certification_name: string
  certification_number: string | null
  date_earned: string | null
  expires_at: string | null
  required_modules_completed: number
  total_modules_required: number
  status: 'active' | 'expired' | 'pending'
}

const LEVEL_COLORS: { [key: string]: string } = {
  bronze: 'bg-amber-100 dark:bg-amber-900/30 text-amber-900 dark:text-amber-200',
  silver: 'bg-earth-100 dark:bg-earth-700 text-earth-900 dark:text-earth-50',
  gold: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-900 dark:text-yellow-200',
  platinum: 'bg-purple-100 dark:bg-purple-900/30 text-purple-900 dark:text-purple-200',
}

export default function ReadingAmbassadorPage() {
  const { t } = useTranslation()
  const [loading, setLoading] = useState(true)
  const [certifications, setCertifications] = useState<Certification[]>([])
  const [selectedSchoolId, setSelectedSchoolId] = useState<string>('')
  const [schools, setSchools] = useState<Array<{ id: string; name: string }>>([])
  const [filterLevel, setFilterLevel] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [selectedCert, setSelectedCert] = useState<Certification | null>(null)
  const [showCertModal, setShowCertModal] = useState(false)

  useEffect(() => {
    fetchSchools()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (selectedSchoolId) {
      fetchCertifications()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSchoolId])

  const fetchSchools = async () => {
    try {
      const response = await fetch(`${API_BASE}/school-partnerships/schools`)
      if (response.ok) {
        const data = await response.json()
        setSchools(data.schools || [])
        if (data.schools && data.schools.length > 0) {
          setSelectedSchoolId(data.schools[0].id)
        }
      }
    } catch (error) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
      toast.error(t('readingAmbassador.failedToLoadSchools'))
    }
  }

  const fetchCertifications = async () => {
    if (!selectedSchoolId) return
    setLoading(true)
    try {
      const response = await fetch(
        `${API_BASE}/school-partnerships/ambassador-certifications/${selectedSchoolId}`
      )
      if (response.ok) {
        const data = await response.json()
        setCertifications(data.certifications || [])
      }
    } catch (error) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
      toast.error(t('readingAmbassador.failedToLoadCertifications'))
    } finally {
      setLoading(false)
    }
  }

  const handleDownloadCertificate = async (certId: number) => {
    try {
      const response = await fetch(
        `${API_BASE}/school-partnerships/ambassador-certifications/${certId}/download`
      )
      if (response.ok) {
        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `reading-ambassador-certificate-${certId}.pdf`
        document.body.appendChild(a)
        a.click()
        window.URL.revokeObjectURL(url)
        document.body.removeChild(a)
        toast.success(t('toast.certificateVerification.certificateDownloaded'))
      }
    } catch (error) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
      toast.error(t('readingAmbassador.failedToDownloadCertificate'))
    }
  }

  const handleRenew = async (certId: number) => {
    try {
      const response = await fetch(
        `${API_BASE}/school-partnerships/ambassador-certifications/${certId}/renew`,
        { method: 'POST' }
      )
      if (response.ok) {
        toast.success('Certification renewed successfully')
        fetchCertifications()
      } else {
        toast.error('Failed to renew certification')
      }
    } catch (error) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
      toast.error('Failed to renew certification')
    }
  }

  const filteredCerts = certifications.filter((cert) => {
    return (
      (filterLevel === '' || cert.certification_level === filterLevel) &&
      (filterStatus === '' || cert.status === filterStatus)
    )
  })

  const levels = [...new Set(certifications.map((c) => c.certification_level))]
  const statuses = [...new Set(certifications.map((c) => c.status))]

  return (

    <AdminShell title="Reading Ambassadors">    <div className="min-h-screen bg-earth-50 dark:bg-earth-900 p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-earth-900 dark:text-earth-50 mb-4">
            Reading Ambassadors
          </h1>
          <p className="text-earth-600 dark:text-earth-300">
            Certified teachers leading reading initiatives in schools
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white dark:bg-earth-800 rounded-xl shadow-lg p-6">
            <h3 className="text-sm font-medium text-earth-600 dark:text-earth-300 mb-2">
              Total Ambassadors
            </h3>
            <p className="text-3xl font-bold text-earth-900 dark:text-earth-50">
              {certifications.length}
            </p>
          </div>
          <div className="bg-white dark:bg-earth-800 rounded-xl shadow-lg p-6">
            <h3 className="text-sm font-medium text-earth-600 dark:text-earth-300 mb-2">
              Active
            </h3>
            <p className="text-3xl font-bold text-green-600 dark:text-green-400">
              {certifications.filter((c) => c.status === 'active').length}
            </p>
          </div>
          <div className="bg-white dark:bg-earth-800 rounded-xl shadow-lg p-6">
            <h3 className="text-sm font-medium text-earth-600 dark:text-earth-300 mb-2">
              Pending
            </h3>
            <p className="text-3xl font-bold text-yellow-600 dark:text-yellow-400">
              {certifications.filter((c) => c.status === 'pending').length}
            </p>
          </div>
          <div className="bg-white dark:bg-earth-800 rounded-xl shadow-lg p-6">
            <h3 className="text-sm font-medium text-earth-600 dark:text-earth-300 mb-2">
              Expired
            </h3>
            <p className="text-3xl font-bold text-red-600 dark:text-red-400">
              {certifications.filter((c) => c.status === 'expired').length}
            </p>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white dark:bg-earth-800 rounded-xl shadow-lg p-6 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label htmlFor="school-filter" className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-2">
                School
              </label>
              <select
                id="school-filter"
                value={selectedSchoolId}
                onChange={(e) => setSelectedSchoolId(e.target.value)}
                className="w-full px-4 py-2 border border-earth-300 dark:border-earth-500 rounded-lg dark:bg-earth-700 dark:text-earth-100"
              >
                <option value="">-- Choose a school --</option>
                {schools.map((school) => (
                  <option key={school.id} value={school.id}>
                    {school.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="level-filter" className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-2">
                Level
              </label>
              <select
                id="level-filter"
                value={filterLevel}
                onChange={(e) => setFilterLevel(e.target.value)}
                className="w-full px-4 py-2 border border-earth-300 dark:border-earth-500 rounded-lg dark:bg-earth-700 dark:text-earth-100"
              >
                <option value="">-- All Levels --</option>
                {levels.map((level) => (
                  <option key={level} value={level}>
                    {level}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="status-filter" className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-2">
                Status
              </label>
              <select
                id="status-filter"
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full px-4 py-2 border border-earth-300 dark:border-earth-500 rounded-lg dark:bg-earth-700 dark:text-earth-100"
              >
                <option value="">-- All Status --</option>
                {statuses.map((status) => (
                  <option key={status} value={status}>
                    {status.charAt(0).toUpperCase() + status.slice(1)}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Certifications */}
        {loading ? (
          <div aria-live="polite" className="text-center py-12 text-earth-600 dark:text-earth-300">
            Loading certifications...
          </div>
        ) : filteredCerts.length === 0 ? (
          <div aria-live="polite" className="bg-white dark:bg-earth-800 rounded-xl shadow-lg p-12 text-center">
            <p className="text-earth-600 dark:text-earth-300">
              No reading ambassador certifications found.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCerts.map((cert) => (
              <div
                key={cert.id}
                className="bg-white dark:bg-earth-800 rounded-xl shadow-lg p-6 hover:shadow-lg transition"
              >
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-lg font-bold text-earth-900 dark:text-earth-50 mb-1">
                      {cert.teacher_name}
                    </h3>
                    <p className="text-sm text-earth-600 dark:text-earth-300">{cert.school_name}</p>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold ${LEVEL_COLORS[cert.certification_level.toLowerCase()] || 'bg-earth-100 dark:bg-earth-700 text-earth-900 dark:text-earth-50'}`}
                  >
                    {cert.certification_level}
                  </span>
                </div>

                <div className="space-y-2 mb-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-earth-600 dark:text-earth-300">Earned:</span>
                    <span className="font-semibold text-earth-900 dark:text-earth-50">
                      {cert.date_earned ? new Date(cert.date_earned).toLocaleDateString() : 'N/A'}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-earth-600 dark:text-earth-300">Expires:</span>
                    <span className="font-semibold text-earth-900 dark:text-earth-50">
                      {cert.expires_at ? new Date(cert.expires_at).toLocaleDateString() : 'N/A'}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-earth-600 dark:text-earth-300">Cert #:</span>
                    <span className="font-mono text-xs text-earth-900 dark:text-earth-50">
                      {cert.certification_number}
                    </span>
                  </div>
                  {cert.total_modules_required > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-earth-600 dark:text-earth-300">Training:</span>
                      <span className="font-semibold text-earth-900 dark:text-earth-50">
                        {cert.required_modules_completed}/{cert.total_modules_required} modules
                      </span>
                    </div>
                  )}
                </div>

                <div className="mb-4">
                  <span
                    className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
                      cert.status === 'active'
                        ? 'bg-green-100 dark:bg-green-900/30 text-green-900 dark:text-green-200'
                        : cert.status === 'pending'
                          ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-900 dark:text-yellow-200'
                          : 'bg-red-100 dark:bg-red-900/30 text-red-900 dark:text-red-200'
                    }`}
                  >
                    {cert.status.charAt(0).toUpperCase() + cert.status.slice(1)}
                  </span>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setSelectedCert(cert)
                      setShowCertModal(true)
                    }}
                    aria-label={`View certificate for ${cert.teacher_name}`}
                    className="flex-1 px-3 py-2 bg-earth-600 text-white rounded-lg hover:bg-earth-700 focus-visible:ring-2 focus-visible:ring-earth-500 focus-visible:ring-offset-2 transition text-sm font-medium"
                  >
                    View
                  </button>
                  <button
                    onClick={() => handleDownloadCertificate(cert.id)}
                    aria-label={`Download certificate for ${cert.teacher_name}`}
                    className="flex-1 px-3 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 focus-visible:ring-2 focus-visible:ring-lsc-orange focus-visible:ring-offset-2 transition text-sm font-medium"
                  >
                    Download
                  </button>
                  {cert.status === 'expired' && (
                    <button
                      onClick={() => handleRenew(cert.id)}
                      className="flex-1 px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 focus-visible:ring-2 focus-visible:ring-green-500 focus-visible:ring-offset-2 transition text-sm font-medium"
                    >
                      Renew
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Certificate Detail Modal */}
        {showCertModal && selectedCert && (
          <div
            className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 overflow-y-auto"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cert-modal-title"
            onKeyDown={(e) => { if (e.key === 'Escape') setShowCertModal(false) }}
          >
            <div className="bg-white dark:bg-earth-800 rounded-xl shadow-lg max-w-2xl w-full p-8 my-8">
              <h2 id="cert-modal-title" className="text-3xl font-bold text-earth-900 dark:text-earth-50 mb-8 text-center">
                Reading Ambassador Certificate
              </h2>

              <div className="border-4 border-yellow-400 rounded-lg p-8 bg-yellow-50 dark:bg-yellow-900/10 text-center space-y-6 mb-8">
                <div>
                  <p className="text-sm text-earth-600 dark:text-earth-300 mb-2">This certifies that</p>
                  <p className="text-3xl font-bold text-earth-900 dark:text-earth-50">
                    {selectedCert.teacher_name}
                  </p>
                </div>

                <div>
                  <p className="text-earth-600 dark:text-earth-300 mb-2">has achieved the status of</p>
                  <p className="text-2xl font-bold text-earth-900 dark:text-earth-50 uppercase">
                    {selectedCert.certification_level} Reading Ambassador
                  </p>
                </div>

                <div>
                  <p className="text-sm text-earth-600 dark:text-earth-300 mb-2">
                    for exceptional service to reading programs
                  </p>
                  <p className="text-sm text-earth-700 dark:text-earth-300">
                    at {selectedCert.school_name}
                  </p>
                </div>

                <div className="border-t-2 border-earth-300 dark:border-earth-500 pt-6">
                  <p className="text-sm text-earth-600 dark:text-earth-300">Date Earned</p>
                  <p className="text-lg font-semibold text-earth-900 dark:text-earth-50">
                    {selectedCert.date_earned ? new Date(selectedCert.date_earned).toLocaleDateString() : 'N/A'}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-earth-600 dark:text-earth-300">Certificate Number</p>
                  <p className="text-sm font-mono text-earth-900 dark:text-earth-50">
                    {selectedCert.certification_number}
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <button
                  onClick={() => setShowCertModal(false)}
                  className="flex-1 px-4 py-2 bg-earth-200 dark:bg-earth-700 text-earth-900 dark:text-earth-50 rounded-lg hover:bg-earth-300 dark:hover:bg-earth-600 transition"
                >
                  Close
                </button>
                <button
                  onClick={() => {
                    handleDownloadCertificate(selectedCert.id)
                    setShowCertModal(false)
                  }}
                  className="flex-1 px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 transition"
                >
                  Download PDF
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  </AdminShell>
  )
}