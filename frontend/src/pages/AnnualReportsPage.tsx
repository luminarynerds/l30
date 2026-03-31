import * as Sentry from "@sentry/browser"
import { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { FileText, Plus, RotateCcw, CheckCircle, AlertCircle, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import {
  listAnnualReports,
  generateAnnualReport,
  AnnualReport,
} from '../api/annual-reports-api'
import GenerateReportModal from '../components/annual-reports/GenerateReportModal'
import ReportsList from '../components/annual-reports/ReportsList'
import { useTranslation } from '@/i18n'
import { StaffLayout } from '../components/staff/StaffLayout'

const STATES = [
  { code: 'CA', name: 'California' },
  { code: 'TX', name: 'Texas' },
  { code: 'NY', name: 'New York' },
  { code: 'FL', name: 'Florida' },
  { code: 'IL', name: 'Illinois' },
]

const currentYear = new Date().getFullYear()
const FISCAL_YEARS = Array.from({ length: 10 }, (_, i) => currentYear - i)

export default function AnnualReportsPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user, token } = useAuth()
  const [reports, setReports] = useState<AnnualReport[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [showGenerateModal, setShowGenerateModal] = useState(false)
  const [filterFiscalYear, setFilterFiscalYear] = useState<number | undefined>()
  const [filterStateCode, setFilterStateCode] = useState<string | undefined>()
  const [refreshing, setRefreshing] = useState(false)

  // Check authentication
  useEffect(() => {
    if (!user) {
      toast.error('Authentication required')
      return
    }

    if (!['ADMIN', 'SUPER_ADMIN', 'STAFF', 'DIRECTOR'].includes(user.role)) {
      toast.error('Staff access required')
      return
    }

    loadReports()
  }, [user])

  const loadReports = async () => {
    if (!token) return

    setIsLoading(true)
    try {
      const data = await listAnnualReports(token, filterFiscalYear, filterStateCode)
      setReports(data.reports || [])
    } catch (err: unknown) {
      Sentry.captureException(err instanceof Error ? err : new Error(String(err)))
      toast.error(t('annualReports.failedToLoadAnnualReports'))
      setReports([])
    } finally {
      setIsLoading(false)
    }
  }

  const handleGenerateReport = async (
    fiscalYear: number,
    stateCode: string,
    libraryName: string
  ) => {
    if (!token) {
      toast.error('Authentication required')
      return
    }

    setRefreshing(true)
    try {
      await generateAnnualReport(token, {
        fiscal_year: fiscalYear,
        state_code: stateCode,
        library_name: libraryName,
      })

      toast.success(`Annual report generated for FY${fiscalYear}`)
      setShowGenerateModal(false)

      // Refresh the list
      await loadReports()
    } catch (err: unknown) {
      Sentry.captureException(err instanceof Error ? err : new Error(String(err)))
      toast.error(t('annualReports.failedToGenerateAnnualReport'))
    } finally {
      setRefreshing(false)
    }
  }

  const handleFilterChange = () => {
    loadReports()
  }

  return (

    <StaffLayout title="State Annual Reports">    <div className="min-h-screen bg-earth-50 dark:bg-earth-900 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <FileText className="w-8 h-8 text-lsc-orange dark:text-lsc-orange-light" />
              <h1 className="text-3xl font-bold text-earth-900 dark:text-earth-50">State Annual Reports</h1>
            </div>
            <button
              onClick={() => setShowGenerateModal(true)}
              className="flex items-center gap-2 bg-lsc-orange text-white px-4 py-2 rounded-lg hover:bg-lsc-orange/90 transition"
            >
              <Plus className="w-5 h-5" />
              Generate Report
            </button>
          </div>
          <p className="text-earth-600 dark:text-earth-300">
            Automated state annual report generation with pre-populated statistical data
          </p>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <div className="bg-white dark:bg-earth-800 rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-earth-600 dark:text-earth-300">Total Reports</p>
                <p className="text-3xl font-bold text-earth-900 dark:text-earth-50">{reports.length}</p>
              </div>
              <FileText className="w-8 h-8 text-lsc-orange dark:text-lsc-orange-light" />
            </div>
          </div>
          <div className="bg-white dark:bg-earth-800 rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-earth-600 dark:text-earth-300">Validated</p>
                <p className="text-3xl font-bold text-green-600">
                  {reports.filter((r) => r.is_validated).length}
                </p>
              </div>
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
          </div>
          <div className="bg-white dark:bg-earth-800 rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-earth-600 dark:text-earth-300">Needs Review</p>
                <p className="text-3xl font-bold text-yellow-600">
                  {reports.filter((r) => !r.is_validated).length}
                </p>
              </div>
              <AlertCircle className="w-8 h-8 text-yellow-600" />
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow p-4 mb-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-2">
                Fiscal Year
              </label>
              <select
                value={filterFiscalYear || ''}
                onChange={(e) => {
                  setFilterFiscalYear(e.target.value ? parseInt(e.target.value) : undefined)
                }}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-lsc-orange"
              >
                <option value="">All Years</option>
                {FISCAL_YEARS.map((year) => (
                  <option key={year} value={year}>
                    FY{year}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex-1">
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-2">State</label>
              <select
                value={filterStateCode || ''}
                onChange={(e) => setFilterStateCode(e.target.value || undefined)}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-lsc-orange"
              >
                <option value="">All States</option>
                {STATES.map((state) => (
                  <option key={state.code} value={state.code}>
                    {state.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-end gap-2">
              <button
                onClick={handleFilterChange}
                className="flex items-center gap-2 bg-earth-600 text-white px-4 py-2 rounded-lg hover:bg-earth-700 transition"
              >
                <RotateCcw className="w-4 h-4" />
                Apply Filters
              </button>
            </div>
          </div>
        </div>

        {/* Reports List */}
        {isLoading ? (
          <div className="bg-white dark:bg-earth-800 rounded-lg shadow p-8 text-center">
            <Loader2 className="w-8 h-8 text-lsc-orange dark:text-lsc-orange-light motion-safe:animate-spin mx-auto mb-4" />
            <p className="text-earth-600 dark:text-earth-300">Loading reports...</p>
          </div>
        ) : reports.length > 0 ? (
          <ReportsList reports={reports} onRefresh={loadReports} />
        ) : (
          <div className="bg-white dark:bg-earth-800 rounded-lg shadow p-8 text-center">
            <FileText className="w-12 h-12 text-earth-500 dark:text-earth-300 mx-auto mb-4" />
            <p className="text-earth-600 dark:text-earth-300 mb-4">{t('annualReports.noAnnualReportsFound')}</p>
            <button
              onClick={() => setShowGenerateModal(true)}
              className="inline-flex items-center gap-2 bg-lsc-orange text-white px-4 py-2 rounded-lg hover:bg-lsc-orange/90 transition"
            >
              <Plus className="w-4 h-4" />
              Create First Report
            </button>
          </div>
        )}
      </div>

      {/* Generate Report Modal */}
      {showGenerateModal && (
        <GenerateReportModal
          onClose={() => setShowGenerateModal(false)}
          onGenerate={handleGenerateReport}
          isLoading={refreshing}
          states={STATES}
          fiscalYears={FISCAL_YEARS}
        />
      )}
    </div>
  </StaffLayout>
  )
}
