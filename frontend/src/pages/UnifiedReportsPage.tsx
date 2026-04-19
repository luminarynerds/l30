import * as Sentry from "@sentry/browser"
import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '../contexts/AuthContext'
import {
  BarChart3, Download, FileText, Loader2, RefreshCw,
  TrendingUp, DollarSign, Users, BookOpen, Shield,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { useTranslation} from '@/i18n'
import {
  getReportTypes,
  generateReport,
  downloadReport,
  invalidateReportCache,
  type ReportType,
  type OutputFormat,
} from '@/api/unified-reports-api'
const REPORT_TYPE_CONFIG: Record<ReportType, { label: string; icon: React.ElementType; description: string }> = {
  circulation: { label: 'Circulation', icon: BookOpen, description: 'Checkouts, returns, holds, and overdue items' },
  financial: { label: 'Financial', icon: DollarSign, description: 'Revenue, fines, payments, and budgets' },
  patron_activity: { label: 'Patron Activity', icon: Users, description: 'Registration, engagement, and demographics' },
  collection: { label: 'Collection', icon: BarChart3, description: 'Inventory, acquisitions, and collection health' },
  compliance: { label: 'Compliance', icon: Shield, description: 'State-mandated and regulatory reports' },
}

const FORMAT_OPTIONS: { value: OutputFormat; label: string }[] = [
  { value: 'json', label: 'View (JSON)' },
  { value: 'csv', label: 'CSV' },
  { value: 'excel', label: 'Excel' },
  { value: 'pdf', label: 'PDF' },
]

export default function UnifiedReportsPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user } = useAuth()
  const [availableTypes, setAvailableTypes] = useState<ReportType[]>([])
  const [selectedType, setSelectedType] = useState<ReportType>('circulation')
  const [selectedFormat, setSelectedFormat] = useState<OutputFormat>('json')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [branchId, setBranchId] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isTypesLoading, setIsTypesLoading] = useState(true)
  const [reportData, setReportData] = useState<Record<string, unknown> | null>(null)

  useEffect(() => {
    loadTypes()
  }, [])

  const loadTypes = async () => {
    try {
      const result = await getReportTypes()
      setAvailableTypes(result.report_types)
    } catch (error) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
      // Fallback to all types
      setAvailableTypes(['circulation', 'financial', 'patron_activity', 'collection', 'compliance'])
    } finally {
      setIsTypesLoading(false)
    }
  }

  const handleGenerate = useCallback(async () => {
    setIsLoading(true)
    setReportData(null)
    try {
      const params = {
        report_type: selectedType,
        format: selectedFormat,
        ...(startDate ? { start_date: startDate } : {}),
        ...(endDate ? { end_date: endDate } : {}),
        ...(branchId ? { branch_id: parseInt(branchId, 10) } : {}),
      }

      if (selectedFormat === 'json') {
        const data = await generateReport(params)
        setReportData(data as Record<string, unknown>)
        toast.success(t('toast.unifiedReports.reportGenerated'))
      } else {
        await downloadReport(params)
        toast.success(t('toast.unifiedReports.touppercaseDownloadStarted', { toUpperCase: selectedFormat.toUpperCase() }))
      }
    } catch (error) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
      toast.error(error instanceof Error ? error.message : t('toast.unifiedReports.failedToGenerateReport'))
    } finally {
      setIsLoading(false)
    }
  }, [selectedType, selectedFormat, startDate, endDate, branchId, t])

  const handleClearCache = useCallback(async () => {
    try {
      const result = await invalidateReportCache(selectedType)
      toast.success(t('toast.unifiedReports.clearedInvalidatedCachedEntries', { invalidated: result.invalidated }))
    } catch (error) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
      toast.error(t('toast.unifiedReports.failedToClearCache'))
    }
  }, [selectedType, t])

  if (!user || !['staff', 'admin', 'super_admin', 'director'].includes(user.role)) {
    return (
      <div className="p-8 text-center">
        <p className="text-earth-600 dark:text-earth-400">Staff access required.</p>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-earth-900 dark:text-earth-100 flex items-center gap-3">
            <FileText className="w-8 h-8 text-library-600" />
            {t('unifiedReports.title', 'Unified Reports')}
          </h1>
          <p className="text-earth-600 dark:text-earth-400 mt-1">
            {t('unifiedReports.subtitle', 'Generate, export, and analyze reports across all library operations')}
          </p>
        </div>
        <button
          onClick={handleClearCache}
          className="flex items-center gap-2 px-3 py-2 text-sm rounded-lg border border-earth-300 dark:border-earth-600 text-earth-600 dark:text-earth-400 hover:bg-earth-100 dark:hover:bg-earth-800 transition-colors"
          title="Clear cached reports"
        >
          <RefreshCw className="w-4 h-4" />
          Clear Cache
        </button>
      </div>

      {/* Report Type Selection */}
      <div role="radiogroup" aria-label={t('aria.unifiedReports.reportType')} className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-8">
        {(isTypesLoading ? Object.keys(REPORT_TYPE_CONFIG) as ReportType[] : availableTypes).map((type) => {
          const config = REPORT_TYPE_CONFIG[type]
          if (!config) return null
          const Icon = config.icon
          const isSelected = type === selectedType

          return (
            <button
              key={type}
              role="radio"
              aria-checked={isSelected}
              onClick={() => setSelectedType(type)}
              className={`p-4 rounded-xl border-2 transition-all text-left ${
                isSelected
                  ? 'border-library-500 bg-library-50 dark:bg-library-900/20'
                  : 'border-earth-200 dark:border-earth-700 hover:border-library-300'
              }`}
            >
              <Icon className={`w-6 h-6 mb-2 ${isSelected ? 'text-library-600' : 'text-earth-600'}`} />
              <h2 className={`font-semibold text-sm ${isSelected ? 'text-library-700 dark:text-library-300' : 'text-earth-700 dark:text-earth-300'}`}>
                {config.label}
              </h2>
              <p className="text-xs text-earth-600 dark:text-earth-400 mt-1">{config.description}</p>
            </button>
  )
        })}
      </div>

      {/* Filters & Format */}
      <form
        onSubmit={(e) => { e.preventDefault(); handleGenerate() }}
        className="bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700 p-6 mb-8"
        aria-label={t('aria.unifiedReports.reportFilters')}
      >
        <h2 className="text-lg font-semibold text-earth-900 dark:text-earth-100 mb-4">
          {t('unifiedReports.filters', 'Report Filters')}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div>
            <label htmlFor="report-start-date" className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">Start Date</label>
            <input
              id="report-start-date"
              type="date"
              value={startDate}
              max={endDate || undefined}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full rounded-lg border border-earth-300 dark:border-earth-600 bg-white dark:bg-earth-900 px-3 py-2 text-sm text-earth-900 dark:text-earth-100"
            />
          </div>
          <div>
            <label htmlFor="report-end-date" className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">End Date</label>
            <input
              id="report-end-date"
              type="date"
              value={endDate}
              min={startDate || undefined}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full rounded-lg border border-earth-300 dark:border-earth-600 bg-white dark:bg-earth-900 px-3 py-2 text-sm text-earth-900 dark:text-earth-100"
            />
          </div>
          <div>
            <label htmlFor="report-branch-id" className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">Branch ID</label>
            <input
              id="report-branch-id"
              type="number"
              value={branchId}
              onChange={(e) => setBranchId(e.target.value)}
              placeholder={t('placeholder.unifiedReports.allBranches')}
              min={1}
              step={1}
              className="w-full rounded-lg border border-earth-300 dark:border-earth-600 bg-white dark:bg-earth-900 px-3 py-2 text-sm text-earth-900 dark:text-earth-100"
            />
          </div>
          <div>
            <label htmlFor="report-format" className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">Format</label>
            <select
              id="report-format"
              value={selectedFormat}
              onChange={(e) => setSelectedFormat(e.target.value as OutputFormat)}
              className="w-full rounded-lg border border-earth-300 dark:border-earth-600 bg-white dark:bg-earth-900 px-3 py-2 text-sm text-earth-900 dark:text-earth-100"
            >
              {FORMAT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-library-600 hover:bg-library-700 text-white rounded-lg transition-colors disabled:opacity-50"
            >
              {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              {isLoading ? 'Generating...' : 'Generate'}
            </button>
          </div>
        </div>
      </form>

      {/* Quick Export Bar */}
      <div className="bg-earth-50 dark:bg-earth-900 rounded-xl border border-earth-200 dark:border-earth-700 p-4 mb-8">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <span className="text-sm font-medium text-earth-700 dark:text-earth-300">
            Quick Export: {REPORT_TYPE_CONFIG[selectedType]?.label}
          </span>
          <div className="flex gap-2">
            {(['csv', 'excel', 'pdf'] as OutputFormat[]).map((fmt) => (
              <button
                key={fmt}
                onClick={() => {
                  setSelectedFormat(fmt)
                  downloadReport({ report_type: selectedType, format: fmt, ...(startDate ? { start_date: startDate } : {}), ...(endDate ? { end_date: endDate } : {}) })
                    .then(() => toast.success(t('toast.unifiedReports.touppercaseDownloadStarted', { toUpperCase: fmt.toUpperCase() })))
                    .catch((err) => {
                      Sentry.captureException(err instanceof Error ? err : new Error(String(err)))
                      toast.error(t('toast.unifiedReports.failedToExportTouppercase', { toUpperCase: fmt.toUpperCase() }))
                    })
                }}
                className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg bg-white dark:bg-earth-800 border border-earth-300 dark:border-earth-600 text-earth-700 dark:text-earth-300 hover:bg-earth-100 dark:hover:bg-earth-700 transition-colors"
              >
                <Download className="w-3 h-3" />
                {fmt.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Report Data Display */}
      {reportData && (
        <div className="bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700 p-6">
          <h2 className="text-lg font-semibold text-earth-900 dark:text-earth-100 mb-4 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-library-600" />
            Report Results
          </h2>
          <pre className="bg-earth-50 dark:bg-earth-900 rounded-lg p-4 overflow-auto max-h-[600px] text-sm text-earth-800 dark:text-earth-200 font-mono">
            {JSON.stringify(reportData, null, 2)}
          </pre>
        </div>
      )}
    </div>
  )
}
