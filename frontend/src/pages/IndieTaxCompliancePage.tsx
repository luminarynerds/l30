/**
 * Indie Author Tax Compliance
 * Manage tax ID verification, W-9 signing, and 1099-NEC status
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  FileText,
  Shield,
  CheckCircle,
  AlertCircle,
  AlertTriangle,
  Clock,
  Loader2,
  ChevronLeft,
  Info,
} from 'lucide-react'
import { clsx } from '@/utils/helpers'
import { useAuth } from '@/contexts/AuthContext'
import {
  getTaxComplianceStatus,
  verifyTaxId,
  signW9Form,
  get1099Status,
  type TaxIdType,
} from '@/api/indie-api'
import { useTranslation } from '@/i18n'

const TAX_ID_LABELS: Record<TaxIdType, string> = {
  ssn: 'Social Security Number (SSN)',
  ein: 'Employer Identification Number (EIN)',
  itin: 'Individual Taxpayer Identification Number (ITIN)',
  foreign: 'Foreign Tax ID',
}

export default function IndieTaxCompliancePage(): React.ReactElement {
  const { t } = useTranslation()
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [taxIdType, setTaxIdType] = useState<TaxIdType>('ssn')
  const [taxIdValue, setTaxIdValue] = useState('')
  const [showTaxIdForm, setShowTaxIdForm] = useState(false)
  const [confirmW9, setConfirmW9] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const complianceQuery = useQuery({
    queryKey: ['indie', 'tax-compliance'],
    queryFn: getTaxComplianceStatus,
    enabled: !!user,
  })

  const status1099Query = useQuery({
    queryKey: ['indie', '1099-status'],
    queryFn: () => get1099Status(),
    enabled: !!user,
  })

  const verifyMutation = useMutation({
    mutationFn: ({ type, id }: { type: TaxIdType; id: string }) => verifyTaxId(type, id),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['indie', 'tax-compliance'] })
      setMessage({ type: 'success', text: data.message })
      setShowTaxIdForm(false)
      setTaxIdValue('')
      setTimeout(() => setMessage(null), 5000)
    },
    onError: (error: Error) => {
      setMessage({ type: 'error', text: error.message })
    },
  })

  const w9Mutation = useMutation({
    mutationFn: signW9Form,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['indie', 'tax-compliance'] })
      setMessage({ type: 'success', text: data.message })
      setConfirmW9(false)
      setTimeout(() => setMessage(null), 5000)
    },
    onError: (error: Error) => {
      setMessage({ type: 'error', text: error.message })
      setConfirmW9(false)
    },
  })

  function handleTaxIdSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!taxIdValue.trim()) return
    verifyMutation.mutate({ type: taxIdType, id: taxIdValue.trim() })
  }

  if (!user) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="text-center py-12">
          <AlertCircle className="w-12 h-12 mx-auto text-red-500 mb-4" />
          <h1 className="text-2xl font-bold text-brand-dark dark:text-brand-cream mb-2">Not Authenticated</h1>
          <p className="text-brand-dark/70 dark:text-brand-cream/70">{t('indieTaxCompliance.pleaseLogInToManage')}</p>
        </div>
      </div>
    )
  }

  const compliance = complianceQuery.data
  const status1099 = status1099Query.data
  const isLoading = complianceQuery.isLoading

  return (
    <div className="min-h-screen bg-brand-cream dark:bg-earth-900">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Back Link */}
        <Link
          to="/indie/settings"
          className="inline-flex items-center gap-1 text-sm text-brand-dark/60 dark:text-brand-cream/60 hover:text-brand-accent transition-colors mb-6"
        >
          <ChevronLeft className="w-4 h-4" />
          Back to Settings
        </Link>

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-brand-dark dark:text-brand-cream mb-2 flex items-center gap-3">
            <Shield className="w-8 h-8 text-brand-accent" />
            Tax Compliance
          </h1>
          <p className="text-brand-dark/70 dark:text-brand-cream/70">
            Manage your tax information for receiving earnings
          </p>
        </div>

        {/* Message */}
        {message && (
          <div
            className={clsx(
              'mb-6 p-4 rounded-xl flex items-center gap-3',
              message.type === 'success'
                ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 text-green-700 dark:text-green-300'
                : 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300'
            )}
          >
            {message.type === 'success' ? <CheckCircle className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
            {message.text}
          </div>
        )}

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent" />
          </div>
        ) : (
          <div className="space-y-6">
            {/* Overall Compliance Status */}
            {compliance && (
              <div
                className={clsx(
                  'rounded-xl p-5 flex items-start gap-4',
                  compliance.compliance_complete
                    ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800'
                    : 'bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800'
                )}
              >
                {compliance.compliance_complete ? (
                  <CheckCircle className="w-6 h-6 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-6 h-6 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                )}
                <div>
                  <h2 className={clsx(
                    'font-bold text-lg',
                    compliance.compliance_complete
                      ? 'text-green-800 dark:text-green-200'
                      : 'text-amber-800 dark:text-amber-200'
                  )}>
                    {compliance.compliance_complete ? 'Tax Compliance Complete' : 'Action Required'}
                  </h2>
                  <p className={clsx(
                    'text-sm mt-1',
                    compliance.compliance_complete
                      ? 'text-green-700 dark:text-green-300'
                      : 'text-amber-700 dark:text-amber-300'
                  )}>
                    {compliance.compliance_complete
                      ? 'Your tax information is up to date. You are eligible to receive payouts.'
                      : 'Please complete the steps below to receive payouts. Tax compliance is required for all authors earning royalties.'}
                  </p>
                </div>
              </div>
            )}

            {/* Step 1: Tax ID Verification */}
            <div className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 p-6">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-start gap-3">
                  <div className={clsx(
                    'w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0',
                    compliance?.tax_compliance.tax_id_verified
                      ? 'bg-green-100 dark:bg-green-900/30 text-green-600'
                      : 'bg-brand-accent/10 text-brand-accent'
                  )}>
                    {compliance?.tax_compliance.tax_id_verified ? <CheckCircle className="w-4 h-4" /> : '1'}
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-brand-dark dark:text-brand-cream">Tax ID Verification</h2>
                    <p className="text-sm text-brand-dark/60 dark:text-brand-cream/60 mt-0.5">
                      Verify your tax identification number
                    </p>
                  </div>
                </div>
                {compliance?.tax_compliance.tax_id_verified && (
                  <span className="px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded text-xs font-medium flex items-center gap-1">
                    <CheckCircle className="w-3 h-3" />
                    Verified
                  </span>
                )}
              </div>

              {compliance?.tax_compliance.tax_id_verified ? (
                <div className="ml-11 space-y-2">
                  <p className="text-sm text-brand-dark dark:text-brand-cream">
                    Type: <span className="font-medium">{TAX_ID_LABELS[compliance.tax_compliance.tax_id_type!] || compliance.tax_compliance.tax_id_type}</span>
                  </p>
                  {compliance.tax_compliance.tax_id_verified_date && (
                    <p className="text-sm text-brand-dark/60 dark:text-brand-cream/60">
                      Verified on {new Date(compliance.tax_compliance.tax_id_verified_date).toLocaleDateString()}
                    </p>
                  )}
                </div>
              ) : showTaxIdForm ? (
                <form onSubmit={handleTaxIdSubmit} className="ml-11 space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
                      Tax ID Type
                    </label>
                    <select
                      value={taxIdType}
                      onChange={(e) => setTaxIdType(e.target.value as TaxIdType)}
                      className="px-4 py-2 w-full max-w-sm border border-brand-border dark:border-earth-700 rounded-lg bg-brand-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream focus:border-brand-accent focus:outline-none"
                    >
                      {Object.entries(TAX_ID_LABELS).map(([value, label]) => (
                        <option key={value} value={value}>{label}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
                      Tax ID Number
                    </label>
                    <input
                      type="password"
                      value={taxIdValue}
                      onChange={(e) => setTaxIdValue(e.target.value)}
                      placeholder={taxIdType === 'ssn' ? 'XXX-XX-XXXX' : taxIdType === 'ein' ? 'XX-XXXXXXX' : 'Enter tax ID'}
                      className="px-4 py-2 w-full max-w-sm border border-brand-border dark:border-earth-700 rounded-lg bg-brand-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream focus:border-brand-accent focus:outline-none"
                    />
                    <p className="text-xs text-brand-dark/50 dark:text-brand-cream/50 mt-1 flex items-center gap-1">
                      <Shield className="w-3 h-3" />
                      Your tax ID is encrypted and never stored in plain text
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={!taxIdValue.trim() || verifyMutation.isPending}
                      className="px-4 py-2 bg-brand-accent text-white rounded-lg text-sm hover:bg-brand-accent/90 disabled:opacity-50 flex items-center gap-2"
                    >
                      {verifyMutation.isPending && <Loader2 className="w-3 h-3 animate-spin" />}
                      Verify Tax ID
                    </button>
                    <button
                      type="button"
                      onClick={() => { setShowTaxIdForm(false); setTaxIdValue('') }}
                      className="px-4 py-2 bg-brand-cream dark:bg-earth-700 text-brand-dark dark:text-brand-cream rounded-lg text-sm"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <div className="ml-11">
                  <button
                    onClick={() => setShowTaxIdForm(true)}
                    className="px-4 py-2 bg-brand-accent text-white rounded-lg text-sm hover:bg-brand-accent/90 transition-colors"
                  >
                    Verify Tax ID
                  </button>
                </div>
              )}
            </div>

            {/* Step 2: W-9 Form */}
            <div className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 p-6">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-start gap-3">
                  <div className={clsx(
                    'w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0',
                    compliance?.tax_compliance.w9_signed && compliance.tax_compliance.w9_is_valid
                      ? 'bg-green-100 dark:bg-green-900/30 text-green-600'
                      : 'bg-brand-accent/10 text-brand-accent'
                  )}>
                    {compliance?.tax_compliance.w9_signed && compliance.tax_compliance.w9_is_valid
                      ? <CheckCircle className="w-4 h-4" />
                      : '2'}
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-brand-dark dark:text-brand-cream">W-9 Form</h2>
                    <p className="text-sm text-brand-dark/60 dark:text-brand-cream/60 mt-0.5">
                      Required for US individuals and businesses receiving payments
                    </p>
                  </div>
                </div>
                {compliance?.tax_compliance.w9_signed && compliance.tax_compliance.w9_is_valid && (
                  <span className="px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded text-xs font-medium flex items-center gap-1">
                    <CheckCircle className="w-3 h-3" />
                    Signed
                  </span>
                )}
              </div>

              <div className="ml-11">
                {compliance?.tax_compliance.w9_signed ? (
                  <div className="space-y-2">
                    {compliance.tax_compliance.w9_signed_date && (
                      <p className="text-sm text-brand-dark dark:text-brand-cream">
                        Signed on {new Date(compliance.tax_compliance.w9_signed_date).toLocaleDateString()}
                      </p>
                    )}
                    {compliance.tax_compliance.w9_expires && (
                      <p className="text-sm text-brand-dark/60 dark:text-brand-cream/60">
                        {compliance.tax_compliance.w9_is_valid
                          ? `Valid until ${new Date(compliance.tax_compliance.w9_expires).toLocaleDateString()}`
                          : 'Expired - please sign again'}
                      </p>
                    )}
                    {!compliance.tax_compliance.w9_is_valid && (
                      <button
                        onClick={() => setConfirmW9(true)}
                        className="px-4 py-2 bg-brand-accent text-white rounded-lg text-sm hover:bg-brand-accent/90 transition-colors"
                      >
                        Re-sign W-9
                      </button>
                    )}
                  </div>
                ) : !compliance?.tax_compliance.tax_id_verified ? (
                  <div className="p-3 bg-brand-cream dark:bg-earth-700 rounded-lg">
                    <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 flex items-center gap-2">
                      <Info className="w-4 h-4 flex-shrink-0" />
                      Please verify your Tax ID first before signing the W-9 form.
                    </p>
                  </div>
                ) : confirmW9 ? (
                  <div className="space-y-4">
                    <div className="p-4 bg-brand-cream dark:bg-earth-700 rounded-lg border border-brand-border dark:border-earth-600">
                      <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-2">W-9 Certification</h3>
                      <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mb-3">
                        By signing electronically, I certify under penalties of perjury that:
                      </p>
                      <ol className="list-decimal list-inside text-sm text-brand-dark/70 dark:text-brand-cream/70 space-y-1">
                        <li>{t('indieTaxCompliance.theTaxpayerIdentificationNumberI')}</li>
                        <li>{t('indieTaxCompliance.iAmNotSubjectTo')}</li>
                        <li>{t('indieTaxCompliance.iAmAUS')}</li>
                      </ol>
                      <p className="text-xs text-brand-dark/50 dark:text-brand-cream/50 mt-3">
                        This W-9 is valid for 3 years from the date of signing.
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => w9Mutation.mutate()}
                        disabled={w9Mutation.isPending}
                        className="px-4 py-2 bg-brand-accent text-white rounded-lg text-sm hover:bg-brand-accent/90 disabled:opacity-50 flex items-center gap-2"
                      >
                        {w9Mutation.isPending && <Loader2 className="w-3 h-3 animate-spin" />}
                        Sign W-9 Electronically
                      </button>
                      <button
                        onClick={() => setConfirmW9(false)}
                        className="px-4 py-2 bg-brand-cream dark:bg-earth-700 text-brand-dark dark:text-brand-cream rounded-lg text-sm"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => setConfirmW9(true)}
                    className="px-4 py-2 bg-brand-accent text-white rounded-lg text-sm hover:bg-brand-accent/90 transition-colors"
                  >
                    Sign W-9 Form
                  </button>
                )}
              </div>
            </div>

            {/* Backup Withholding */}
            {compliance?.withholding.backup_withholding_required && (
              <div className="bg-amber-50 dark:bg-amber-900/20 rounded-xl border border-amber-200 dark:border-amber-800 p-6">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="w-6 h-6 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <h2 className="font-bold text-amber-800 dark:text-amber-200">Backup Withholding Active</h2>
                    <p className="text-sm text-amber-700 dark:text-amber-300 mt-1">
                      {compliance.withholding.withholding_rate * 100}% of your earnings are being withheld.
                    </p>
                    {compliance.withholding.reason && (
                      <p className="text-sm text-amber-700 dark:text-amber-300 mt-1">
                        Reason: {compliance.withholding.reason}
                      </p>
                    )}
                    <p className="text-sm text-amber-700 dark:text-amber-300 mt-2">
                      Complete your tax compliance steps above to potentially remove backup withholding.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* 1099-NEC Status */}
            <div className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 p-6">
              <div className="flex items-start gap-3 mb-4">
                <FileText className="w-6 h-6 text-brand-accent flex-shrink-0" />
                <div>
                  <h2 className="text-lg font-bold text-brand-dark dark:text-brand-cream">1099-NEC Reporting</h2>
                  <p className="text-sm text-brand-dark/60 dark:text-brand-cream/60 mt-0.5">
                    IRS reporting for non-employee compensation
                  </p>
                </div>
              </div>

              {compliance?.['1099_reporting'] && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div className="p-3 bg-brand-cream dark:bg-earth-700 rounded-lg text-center">
                      <p className="text-xs text-brand-dark/60 dark:text-brand-cream/60">Tax Year</p>
                      <p className="text-xl font-bold text-brand-dark dark:text-brand-cream mt-1">
                        {compliance['1099_reporting'].tax_year}
                      </p>
                    </div>
                    <div className="p-3 bg-brand-cream dark:bg-earth-700 rounded-lg text-center">
                      <p className="text-xs text-brand-dark/60 dark:text-brand-cream/60">YTD Earned</p>
                      <p className="text-xl font-bold text-brand-accent mt-1">
                        ${compliance['1099_reporting'].ytd_earned.toFixed(2)}
                      </p>
                    </div>
                    <div className="p-3 bg-brand-cream dark:bg-earth-700 rounded-lg text-center">
                      <p className="text-xs text-brand-dark/60 dark:text-brand-cream/60">Threshold</p>
                      <p className="text-xl font-bold text-brand-dark dark:text-brand-cream mt-1">
                        ${compliance['1099_reporting'].threshold.toFixed(2)}
                      </p>
                    </div>
                    <div className="p-3 bg-brand-cream dark:bg-earth-700 rounded-lg text-center">
                      <p className="text-xs text-brand-dark/60 dark:text-brand-cream/60">1099 Required</p>
                      <p className={clsx('text-xl font-bold mt-1', compliance['1099_reporting'].should_file_1099 ? 'text-amber-600' : 'text-green-600')}>
                        {compliance['1099_reporting'].should_file_1099 ? 'Yes' : 'No'}
                      </p>
                    </div>
                  </div>

                  {/* Progress toward threshold */}
                  {!compliance['1099_reporting'].should_file_1099 && (
                    <div>
                      <div className="flex justify-between text-xs text-brand-dark/60 dark:text-brand-cream/60 mb-1">
                        <span>${compliance['1099_reporting'].ytd_earned.toFixed(2)} earned</span>
                        <span>${compliance['1099_reporting'].threshold.toFixed(2)} threshold</span>
                      </div>
                      <div className="h-2 bg-brand-cream dark:bg-earth-700 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-brand-accent rounded-full transition-all"
                          style={{
                            width: `${Math.min(100, (compliance['1099_reporting'].ytd_earned / compliance['1099_reporting'].threshold) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  )}

                  {compliance['1099_reporting'].should_file_1099 && (
                    <div className="p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-800">
                      <p className="text-sm text-amber-700 dark:text-amber-300 flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                        You have exceeded the $600 threshold. A 1099-NEC form will be filed for this tax year.
                      </p>
                    </div>
                  )}
                </div>
              )}

              {status1099 && (
                <div className="mt-4 p-3 bg-brand-cream dark:bg-earth-700 rounded-lg">
                  <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 flex items-center gap-2">
                    <Clock className="w-4 h-4 flex-shrink-0" />
                    {status1099.message}
                  </p>
                </div>
              )}
            </div>

            {/* Info Section */}
            <div className="bg-brand-cream dark:bg-earth-800 rounded-xl p-6">
              <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-3 flex items-center gap-2">
                <Info className="w-5 h-5 text-brand-accent" />
                About Tax Compliance
              </h3>
              <div className="grid sm:grid-cols-2 gap-4 text-sm text-brand-dark/70 dark:text-brand-cream/70">
                <div>
                  <p className="font-medium text-brand-dark dark:text-brand-cream mb-1">{t('indieTaxCompliance.whyDoINeedThis')}</p>
                  <p>
                    The IRS requires tax identification for anyone receiving payments. This helps us report
                    your earnings correctly and ensures you receive your payouts without delay.
                  </p>
                </div>
                <div>
                  <p className="font-medium text-brand-dark dark:text-brand-cream mb-1">{t('indieTaxCompliance.isMyInformationSafe')}</p>
                  <p>
                    Your tax ID is encrypted using SHA-256 hashing and is never stored in plain text.
                    We follow IRS guidelines for secure handling of taxpayer information.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
