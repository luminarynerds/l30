import React, { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import {
  DollarSign,
  Download,
  Filter,
  Calendar,
  AlertCircle,
  CheckCircle,
  Clock,
  TrendingUp,
  FileText,
  Loader2,
  Search,
  ChevronDown,
  Eye,
  Save,
  X,
  Lock,
  Zap,
  FileDown,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { listBillingRecords, getFinancialSummary, recordPayment, type ConsortiumBilling, type BillingStatus } from '../services/consortium-api'

type StatusFilter = 'all' | BillingStatus

interface FilterOptions {
  status: StatusFilter
  dateFrom: string
  dateTo: string
  consortiumId: string | null
}

interface PaymentModalState {
  isOpen: boolean
  billingId: number | null
  paymentReference: string
  isProcessing: boolean
}

// Status badge styles
const STATUS_STYLES: Record<BillingStatus | 'overdue', { bg: string; text: string; icon: React.ReactNode }> = {
  PENDING: {
    bg: 'bg-yellow-100 dark:bg-yellow-900/30',
    text: 'text-yellow-700 dark:text-yellow-400',
    icon: <Clock className="w-4 h-4" />,
  },
  INVOICED: {
    bg: 'bg-blue-100 dark:bg-blue-900/30',
    text: 'text-blue-700 dark:text-blue-400',
    icon: <FileText className="w-4 h-4" />,
  },
  PAID: {
    bg: 'bg-green-100 dark:bg-green-900/30',
    text: 'text-green-700 dark:text-green-400',
    icon: <CheckCircle className="w-4 h-4" />,
  },
  OVERDUE: {
    bg: 'bg-red-100 dark:bg-red-900/30',
    text: 'text-red-700 dark:text-red-400',
    icon: <AlertCircle className="w-4 h-4" />,
  },
  DISPUTED: {
    bg: 'bg-orange-100 dark:bg-orange-900/30',
    text: 'text-orange-700 dark:text-orange-400',
    icon: <AlertCircle className="w-4 h-4" />,
  },
  WRITTEN_OFF: {
    bg: 'bg-gray-100 dark:bg-gray-900/30',
    text: 'text-gray-700 dark:text-gray-400',
    icon: <CheckCircle className="w-4 h-4" />,
  },
}

const CONSORTIUM_OPTIONS = [
  { id: null, name: 'All Consortiums' },
  // These would be loaded from API
]

export default function TreasurerDashboardPage() {
  const { token, user } = useAuth()
  const [billingRecords, setBillingRecords] = useState<ConsortiumBilling[]>([])
  const [loading, setLoading] = useState(false)
  const [financialSummary, setFinancialSummary] = useState<any>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [filters, setFilters] = useState<FilterOptions>({
    status: 'all',
    dateFrom: '',
    dateTo: '',
    consortiumId: null,
  })
  const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set())
  const [downloadingId, setDownloadingId] = useState<number | null>(null)
  const [paymentModal, setPaymentModal] = useState<PaymentModalState>({
    isOpen: false,
    billingId: null,
    paymentReference: '',
    isProcessing: false,
  })

  // Check if user has permission to manage payments
  const canManagePayments = user && ['ADMIN', 'SUPER_ADMIN'].includes(user.role)
  const canDownload = user && ['ADMIN', 'STAFF', 'SUPER_ADMIN'].includes(user.role)

  // Check if user has permission to access this page
  if (!user || !['ADMIN', 'STAFF', 'SUPER_ADMIN'].includes(user.role)) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-lsc-cream to-lsc-cream/50 dark:from-earth-900 dark:to-earth-900/50 flex items-center justify-center">
        <div className="text-center">
          <Lock className="w-16 h-16 text-red-600 dark:text-red-400 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream mb-2">Access Denied</h1>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">You don't have permission to access this page.</p>
        </div>
      </div>
    )
  }

  // Load billing records
  useEffect(() => {
    if (!token) return

    const loadBillingData = async () => {
      try {
        setLoading(true)

        // Parse dates for API
        const fromDate = filters.dateFrom ? new Date(filters.dateFrom) : undefined
        const toDate = filters.dateTo ? new Date(filters.dateTo) : undefined

        // Get billing records
        const records = await listBillingRecords(
          token,
          filters.consortiumId || undefined,
          filters.status !== 'all' ? filters.status : undefined,
          fromDate,
          toDate,
        )

        setBillingRecords(records)

        // Get financial summary if a specific period is selected
        if (filters.consortiumId && fromDate && toDate) {
          const summary = await getFinancialSummary(token, parseInt(filters.consortiumId), fromDate, toDate)
          setFinancialSummary(summary)
        }
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to load billing data')
      } finally {
        setLoading(false)
      }
    }

    loadBillingData()
  }, [token, filters])

  // Download invoice
  const handleDownload = async (billingId: number, format: 'pdf' | 'csv') => {
    if (!token || !canDownload) {
      toast.error('You do not have permission to download invoices')
      return
    }

    try {
      setDownloadingId(billingId)
      const endpoint = `/consortiums/billing/${billingId}/export/${format}`

      const response = await fetch(`${import.meta.env.VITE_API_URL}${endpoint}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (!response.ok) {
        throw new Error('Failed to download invoice')
      }

      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url

      const record = billingRecords.find((r) => r.id === billingId)
      a.download = `invoice_${record?.invoice_number || billingId}.${format}`

      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)

      toast.success(`Invoice downloaded as ${format.toUpperCase()}`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to download invoice')
    } finally {
      setDownloadingId(null)
    }
  }

  // Bulk export all invoices as CSV
  const handleBulkExportCSV = async () => {
    if (!token || !canDownload) {
      toast.error('You do not have permission to export invoices')
      return
    }

    try {
      setDownloadingId(-1) // Use -1 for bulk export loading state
      const endpoint = `/consortiums/${filters.consortiumId || 1}/billing/export/csv-summary`

      const params = new URLSearchParams()
      if (filters.status !== 'all') params.append('status', filters.status)
      if (filters.dateFrom) params.append('from_date', filters.dateFrom)
      if (filters.dateTo) params.append('to_date', filters.dateTo)

      const response = await fetch(`${import.meta.env.VITE_API_URL}${endpoint}?${params.toString()}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (!response.ok) {
        throw new Error('Failed to export invoices')
      }

      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `invoices-export-${new Date().toISOString().split('T')[0]}.csv`

      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)

      toast.success(`Exported ${filteredRecords.length} invoices`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to export invoices')
    } finally {
      setDownloadingId(null)
    }
  }

  // Record payment
  const handleRecordPayment = async () => {
    if (!token || !canManagePayments) {
      toast.error('You do not have permission to record payments')
      return
    }

    if (!paymentModal.billingId) return

    try {
      setPaymentModal((prev) => ({ ...prev, isProcessing: true }))

      await recordPayment(token, paymentModal.billingId, paymentModal.paymentReference || undefined)

      toast.success('Payment recorded successfully')
      setPaymentModal({ isOpen: false, billingId: null, paymentReference: '', isProcessing: false })

      // Reload billing records
      const fromDate = filters.dateFrom ? new Date(filters.dateFrom) : undefined
      const toDate = filters.dateTo ? new Date(filters.dateTo) : undefined

      const records = await listBillingRecords(
        token,
        filters.consortiumId || undefined,
        filters.status !== 'all' ? filters.status : undefined,
        fromDate,
        toDate,
      )

      setBillingRecords(records)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to record payment')
    } finally {
      setPaymentModal((prev) => ({ ...prev, isProcessing: false }))
    }
  }

  // Open payment modal
  const openPaymentModal = (billingId: number) => {
    if (!canManagePayments) {
      toast.error('You do not have permission to record payments')
      return
    }
    setPaymentModal({ isOpen: true, billingId, paymentReference: '', isProcessing: false })
  }

  // Toggle row expansion
  const toggleRow = (billingId: number) => {
    const newExpanded = new Set(expandedRows)
    if (newExpanded.has(billingId)) {
      newExpanded.delete(billingId)
    } else {
      newExpanded.add(billingId)
    }
    setExpandedRows(newExpanded)
  }

  // Filter and search records
  const filteredRecords = billingRecords.filter((record) => {
    const searchLower = searchTerm.toLowerCase()
    return (
      record.invoice_number?.toLowerCase().includes(searchLower) ||
      record.description?.toLowerCase().includes(searchLower) ||
      record.billing_member?.library_system.name.toLowerCase().includes(searchLower) ||
      record.billed_member?.library_system.name.toLowerCase().includes(searchLower)
    )
  })

  // Calculate statistics
  const stats = {
    total: filteredRecords.length,
    pending: filteredRecords.filter((r) => r.status === 'PENDING').length,
    invoiced: filteredRecords.filter((r) => r.status === 'INVOICED').length,
    paid: filteredRecords.filter((r) => r.status === 'PAID').length,
    overdue: filteredRecords.filter((r) => r.status === 'OVERDUE').length,
    totalAmount: filteredRecords.reduce((sum, r) => sum + parseFloat(r.total_amount), 0),
    paidAmount: filteredRecords
      .filter((r) => r.status === 'PAID')
      .reduce((sum, r) => sum + parseFloat(r.total_amount), 0),
    outstandingAmount: filteredRecords
      .filter((r) => r.status === 'INVOICED' || r.status === 'OVERDUE')
      .reduce((sum, r) => sum + parseFloat(r.total_amount), 0),
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-lsc-cream to-lsc-cream/50 dark:from-earth-900 dark:to-earth-900/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream mb-2">
              Treasurer Dashboard
            </h1>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
              Manage consortium billing, invoices, and payments
            </p>
          </div>
          {canDownload && (
            <button
              onClick={handleBulkExportCSV}
              disabled={loading || downloadingId !== null}
              className="flex items-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {downloadingId === -1 ? (
                <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
              ) : (
                <FileDown className="w-4 h-4" />
              )}
              Export All
            </button>
          )}
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="bg-white dark:bg-earth-800 rounded-2xl border border-lsc-200 dark:border-earth-700 p-6">
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Total Invoiced</p>
              <DollarSign className="w-5 h-5 text-lsc-orange" />
            </div>
            <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
              ${stats.totalAmount.toLocaleString('en-US', { maximumFractionDigits: 2 })}
            </p>
            <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 mt-2">{stats.total} invoices</p>
          </div>

          <div className="bg-white dark:bg-earth-800 rounded-2xl border border-lsc-200 dark:border-earth-700 p-6">
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Paid</p>
              <CheckCircle className="w-5 h-5 text-green-600" />
            </div>
            <p className="text-2xl font-bold text-green-600 dark:text-green-400">
              ${stats.paidAmount.toLocaleString('en-US', { maximumFractionDigits: 2 })}
            </p>
            <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 mt-2">{stats.paid} paid invoices</p>
          </div>

          <div className="bg-white dark:bg-earth-800 rounded-2xl border border-lsc-200 dark:border-earth-700 p-6">
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Outstanding</p>
              <Clock className="w-5 h-5 text-amber-600" />
            </div>
            <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">
              ${stats.outstandingAmount.toLocaleString('en-US', { maximumFractionDigits: 2 })}
            </p>
            <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 mt-2">
              {stats.invoiced + stats.overdue} pending
            </p>
          </div>

          <div className="bg-white dark:bg-earth-800 rounded-2xl border border-lsc-200 dark:border-earth-700 p-6">
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Overdue</p>
              <AlertCircle className="w-5 h-5 text-red-600" />
            </div>
            <p className="text-2xl font-bold text-red-600 dark:text-red-400">{stats.overdue}</p>
            <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 mt-2">Requires action</p>
          </div>
        </div>

        {/* Filters and Search */}
        <div className="bg-white dark:bg-earth-800 rounded-2xl border border-lsc-200 dark:border-earth-700 p-6 mb-8">
          <div className="flex flex-col gap-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-lsc-dark/40 dark:text-lsc-cream/40" />
              <input
                type="text"
                placeholder="Search invoices, members..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-12 pr-4 py-2 bg-lsc-cream/50 dark:bg-earth-700 border border-lsc-200 dark:border-earth-600 rounded-xl text-lsc-dark dark:text-lsc-cream placeholder-lsc-dark/40 dark:placeholder-lsc-cream/40 focus:outline-none focus:ring-2 focus:ring-lsc-orange"
              />
            </div>

            {/* Filter Controls */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                  Status
                </label>
                <select
                  value={filters.status}
                  onChange={(e) => setFilters({ ...filters, status: e.target.value as StatusFilter })}
                  className="w-full px-4 py-2 bg-lsc-cream/50 dark:bg-earth-700 border border-lsc-200 dark:border-earth-600 rounded-xl text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange"
                >
                  <option value="all">All Statuses</option>
                  <option value="PENDING">Pending</option>
                  <option value="INVOICED">Invoiced</option>
                  <option value="PAID">Paid</option>
                  <option value="OVERDUE">Overdue</option>
                  <option value="DISPUTED">Disputed</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                  From Date
                </label>
                <input
                  type="date"
                  value={filters.dateFrom}
                  onChange={(e) => setFilters({ ...filters, dateFrom: e.target.value })}
                  className="w-full px-4 py-2 bg-lsc-cream/50 dark:bg-earth-700 border border-lsc-200 dark:border-earth-600 rounded-xl text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                  To Date
                </label>
                <input
                  type="date"
                  value={filters.dateTo}
                  onChange={(e) => setFilters({ ...filters, dateTo: e.target.value })}
                  className="w-full px-4 py-2 bg-lsc-cream/50 dark:bg-earth-700 border border-lsc-200 dark:border-earth-600 rounded-xl text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange"
                />
              </div>

              <div className="flex items-end">
                <button
                  onClick={() =>
                    setFilters({
                      status: 'all',
                      dateFrom: '',
                      dateTo: '',
                      consortiumId: null,
                    })
                  }
                  className="w-full px-4 py-2 bg-lsc-cream/50 dark:bg-earth-700 border border-lsc-200 dark:border-earth-600 rounded-xl text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-earth-600 transition-colors font-medium"
                >
                  Reset Filters
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Invoices Table */}
        <div className="bg-white dark:bg-earth-800 rounded-2xl border border-lsc-200 dark:border-earth-700 overflow-hidden">
          {loading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="w-8 h-8 text-lsc-orange motion-safe:animate-spin" />
            </div>
          ) : filteredRecords.length === 0 ? (
            <div className="p-12 text-center">
              <FileText className="w-16 h-16 text-lsc-dark/30 dark:text-lsc-cream/30 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-lsc-dark dark:text-lsc-cream mb-2">No invoices found</h3>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
                Adjust your filters or check back when invoices are generated.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-lsc-cream/50 dark:bg-earth-700/50 border-b border-lsc-200 dark:border-earth-700">
                    <th className="px-6 py-4 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                      Invoice
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                      Billing Period
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                      Member
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                      Amount
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                      Status
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                      Due Date
                    </th>
                    <th className="px-6 py-4 text-right text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRecords.map((record) => (
                    <React.Fragment key={record.id}>
                      <tr className="border-b border-lsc-200 dark:border-earth-700 hover:bg-lsc-cream/30 dark:hover:bg-earth-700/30 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                              {record.invoice_number || `INV-${record.id}`}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-lsc-dark dark:text-lsc-cream">
                          {new Date(record.billing_period_start).toLocaleDateString()} -{' '}
                          {new Date(record.billing_period_end).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 text-sm text-lsc-dark dark:text-lsc-cream">
                          <div>
                            <p className="font-medium">
                              {record.billed_member?.library_system.name || 'Unknown'}
                            </p>
                            <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                              Billed by {record.billing_member?.library_system.name || 'Unknown'}
                            </p>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                          ${parseFloat(record.total_amount).toFixed(2)}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            {STATUS_STYLES[record.status].icon}
                            <span
                              className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${STATUS_STYLES[record.status].bg} ${STATUS_STYLES[record.status].text}`}
                            >
                              {record.status}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-lsc-dark dark:text-lsc-cream">
                          {record.due_date ? new Date(record.due_date).toLocaleDateString() : '-'}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => toggleRow(record.id)}
                              className="p-2 hover:bg-lsc-cream/50 dark:hover:bg-earth-700 rounded-lg transition-colors"
                              title="View details"
                            >
                              <Eye className="w-4 h-4 text-lsc-dark dark:text-lsc-cream" />
                            </button>
                            {canDownload && (
                              <>
                                <button
                                  onClick={() => handleDownload(record.id, 'pdf')}
                                  disabled={downloadingId === record.id}
                                  className="p-2 hover:bg-lsc-cream/50 dark:hover:bg-earth-700 rounded-lg transition-colors disabled:opacity-50"
                                  title="Download PDF"
                                >
                                  {downloadingId === record.id ? (
                                    <Loader2 className="w-4 h-4 text-lsc-orange motion-safe:animate-spin" />
                                  ) : (
                                    <Download className="w-4 h-4 text-lsc-dark dark:text-lsc-cream" />
                                  )}
                                </button>
                                <button
                                  onClick={() => handleDownload(record.id, 'csv')}
                                  disabled={downloadingId === record.id}
                                  className="p-2 hover:bg-lsc-cream/50 dark:hover:bg-earth-700 rounded-lg transition-colors disabled:opacity-50 text-xs font-medium text-lsc-dark dark:text-lsc-cream"
                                  title="Download CSV"
                                >
                                  CSV
                                </button>
                              </>
                            )}
                            {canManagePayments && record.status === 'INVOICED' && (
                              <button
                                onClick={() => openPaymentModal(record.id)}
                                className="px-3 py-1 text-xs font-medium bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 hover:bg-green-200 dark:hover:bg-green-900/50 rounded-lg transition-colors"
                                title="Record payment"
                              >
                                <CheckCircle className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>

                      {/* Expanded Row Details */}
                      {expandedRows.has(record.id) && (
                        <tr className="bg-lsc-cream/30 dark:bg-earth-700/30 border-b border-lsc-200 dark:border-earth-700">
                          <td colSpan={7} className="px-6 py-4">
                            <div className="space-y-3">
                              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                <div>
                                  <p className="text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                                    Item Type
                                  </p>
                                  <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                                    {record.item_type.replace(/_/g, ' ')}
                                  </p>
                                </div>
                                <div>
                                  <p className="text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                                    Quantity
                                  </p>
                                  <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                                    {record.quantity}
                                  </p>
                                </div>
                                <div>
                                  <p className="text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                                    Unit Amount
                                  </p>
                                  <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                                    ${parseFloat(record.unit_amount).toFixed(2)}
                                  </p>
                                </div>
                                <div>
                                  <p className="text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                                    Invoiced At
                                  </p>
                                  <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                                    {record.invoiced_at ? new Date(record.invoiced_at).toLocaleDateString() : '-'}
                                  </p>
                                </div>
                              </div>
                              {record.description && (
                                <div>
                                  <p className="text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                                    Description
                                  </p>
                                  <p className="text-sm text-lsc-dark dark:text-lsc-cream">{record.description}</p>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Payment Recording Modal */}
        {paymentModal.isOpen && (
          <div className="fixed inset-0 bg-black/50 dark:bg-black/70 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-earth-800 rounded-2xl shadow-lg max-w-md w-full border border-lsc-200 dark:border-earth-700">
              <div className="flex items-center justify-between p-6 border-b border-lsc-200 dark:border-earth-700">
                <h2 className="text-xl font-bold text-lsc-dark dark:text-lsc-cream">Record Payment</h2>
                <button
                  onClick={() => setPaymentModal({ isOpen: false, billingId: null, paymentReference: '', isProcessing: false })}
                  className="p-1 hover:bg-lsc-cream/50 dark:hover:bg-earth-700 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5 text-lsc-dark dark:text-lsc-cream" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                {paymentModal.billingId && (
                  <div className="bg-blue-100 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-700 rounded-lg p-4">
                    <p className="text-sm text-blue-700 dark:text-blue-400">
                      Invoice #{billingRecords.find((r) => r.id === paymentModal.billingId)?.invoice_number || paymentModal.billingId}
                    </p>
                    <p className="text-lg font-bold text-lsc-dark dark:text-lsc-cream mt-2">
                      ${parseFloat(billingRecords.find((r) => r.id === paymentModal.billingId)?.total_amount || '0').toFixed(2)}
                    </p>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                    Payment Reference
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., Check #12345, Wire transfer ID, etc."
                    value={paymentModal.paymentReference}
                    onChange={(e) => setPaymentModal((prev) => ({ ...prev, paymentReference: e.target.value }))}
                    className="w-full px-4 py-2 bg-lsc-cream/50 dark:bg-earth-700 border border-lsc-200 dark:border-earth-600 rounded-xl text-lsc-dark dark:text-lsc-cream placeholder-lsc-dark/40 dark:placeholder-lsc-cream/40 focus:outline-none focus:ring-2 focus:ring-lsc-orange"
                  />
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => setPaymentModal({ isOpen: false, billingId: null, paymentReference: '', isProcessing: false })}
                    disabled={paymentModal.isProcessing}
                    className="flex-1 px-4 py-2 bg-lsc-cream/50 dark:bg-earth-700 border border-lsc-200 dark:border-earth-600 rounded-xl text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-earth-600 transition-colors font-medium disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleRecordPayment}
                    disabled={paymentModal.isProcessing}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-xl font-medium transition-colors disabled:opacity-50"
                  >
                    {paymentModal.isProcessing ? (
                      <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                    ) : (
                      <Save className="w-4 h-4" />
                    )}
                    Record Payment
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
