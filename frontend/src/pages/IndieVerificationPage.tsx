/**
 * Author Identity Verification Dashboard
 * View verification level, submit evidence, track progress
 */
import { useState, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import {
  ShieldCheck,
  Shield,
  Upload,
  FileCheck,
  CheckCircle,
  Circle,
  Clock,
  AlertCircle,
  Loader2,
  ChevronLeft,
  ExternalLink,
  File,
  Info,
} from 'lucide-react'
import { clsx } from '@/utils/helpers'
import { useAuth } from '@/contexts/AuthContext'
import {
  getMyLevel,
  getMyEvidence,
  submitEvidence,
  uploadEvidenceFile,
  type EvidenceType,
  type EvidenceResponse,
  type EvidenceStatus,
} from '@/api/verification-api'
import { useTranslation } from '@/i18n'
import { clean } from '@/lib/utils'
import { StaffLayout } from '../components/staff/StaffLayout'

const LEVEL_NAMES = [
  'Unverified',
  'Identity Verified',
  'Payment Ready',
  'Trusted Author',
]

const LEVEL_DESCRIPTIONS = [
  'Submit identity evidence to begin verification.',
  'Your identity has been confirmed. You can now publish eBooks.',
  'Tax and payment information verified. You can receive payouts.',
  'Fully trusted author with expedited review and higher limits.',
]

const EVIDENCE_TYPE_LABELS: Record<EvidenceType, string> = {
  government_id: 'Government ID',
  social_profile: 'Social Profile',
  publication_link: 'Publication Link',
}

const STATUS_CONFIG: Record<EvidenceStatus, { label: string; color: string; icon: React.ReactNode }> = {
  pending: { label: 'Pending Review', color: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-200', icon: <Clock className="w-3 h-3" /> },
  approved: { label: 'Approved', color: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200', icon: <CheckCircle className="w-3 h-3" /> },
  rejected: { label: 'Returned', color: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-200', icon: <AlertCircle className="w-3 h-3" /> },
  additional_needed: { label: 'More Info Needed', color: 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-200', icon: <AlertCircle className="w-3 h-3" /> },
}

export default function IndieVerificationPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [evidenceType, setEvidenceType] = useState<EvidenceType>('social_profile')
  const [url, setUrl] = useState('')
  const [notes, setNotes] = useState('')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const levelQuery = useQuery({
    queryKey: ['indie', 'verification-level'],
    queryFn: getMyLevel,
    enabled: !!user,
  })

  const evidenceQuery = useQuery({
    queryKey: ['indie', 'my-evidence'],
    queryFn: getMyEvidence,
    enabled: !!user,
  })

  const submitMutation = useMutation({
    mutationFn: () => submitEvidence(clean({ evidence_type: evidenceType, url, notes: notes || undefined })),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['indie'] })
      setUrl('')
      setNotes('')
      setMessage({ type: 'success', text: t('verification.evidenceSubmitted', 'Evidence submitted successfully.') })
      setTimeout(() => setMessage(null), 5000)
    },
    onError: (err: Error) => setMessage({ type: 'error', text: err.message }),
  })

  const uploadMutation = useMutation({
    mutationFn: () => uploadEvidenceFile(selectedFile!, evidenceType, notes || undefined),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['indie'] })
      setSelectedFile(null)
      setNotes('')
      if (fileInputRef.current) fileInputRef.current.value = ''
      setMessage({ type: 'success', text: t('verification.fileUploaded', 'File uploaded successfully.') })
      setTimeout(() => setMessage(null), 5000)
    },
    onError: (err: Error) => setMessage({ type: 'error', text: err.message }),
  })

  const level = levelQuery.data ?? {
    current_level: 0,
    level_name: '',
    requirements_met: [],
    requirements_remaining: [],
    next_level_requirements: []
  }
  const evidence = evidenceQuery.data ?? []
  const isFileType = evidenceType === 'government_id'
  const isSubmitting = submitMutation.isPending || uploadMutation.isPending

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (isFileType) {
      if (!selectedFile) return
      uploadMutation.mutate()
    } else {
      if (!url.trim()) return
      submitMutation.mutate()
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-8">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link to="/indie/dashboard" className="text-lsc-dark/50 dark:text-lsc-cream/50 hover:text-lsc-dark dark:hover:text-lsc-cream">
          <ChevronLeft className="w-5 h-5" />
        </Link>
        <ShieldCheck className="w-6 h-6 text-lsc-green dark:text-lsc-green" />
        <h1 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
          {t('verification.title', 'Identity Verification')}
        </h1>
      </div>

      {/* Message */}
      {message && (
        <div className={clsx(
          'p-3 rounded-lg text-sm',
          message.type === 'success' ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200' : 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-200',
        )}>
          {message.text}
        </div>
      )}

      {/* Loading */}
      {levelQuery.isLoading && (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-dark/50 dark:text-lsc-cream/50" />
        </div>
      )}

      {/* Error */}
      {levelQuery.error && (
        <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-700 dark:text-red-300">
          <AlertCircle className="w-5 h-5 inline mr-2" />
          Failed to load verification data. Please try again.
        </div>
      )}

      {!levelQuery.isLoading && level && (
        <>
          {/* Level Progress */}
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
            <div className="flex items-center gap-2 mb-4">
              <Shield className="w-5 h-5 text-lsc-green" />
              <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
                {t('verification.currentLevel', 'Current Level')}: {level.level_name}
              </h2>
            </div>

            {/* Progress bar */}
            <div className="flex items-center gap-1 mb-4">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="flex-1 flex items-center gap-1">
                  <div className={clsx(
                    'h-2 flex-1 rounded-full',
                    i <= level.current_level
                      ? 'bg-lsc-green'
                      : 'bg-earth-200 dark:bg-earth-600',
                  )} />
                </div>
              ))}
            </div>

            {/* Level labels */}
            <div className="flex justify-between text-xs text-lsc-dark/60 dark:text-lsc-cream/60 mb-6">
              {LEVEL_NAMES.map((name, i) => (
                <span key={i} className={clsx(i === level.current_level && 'font-bold text-lsc-dark dark:text-lsc-cream')}>
                  {name}
                </span>
              ))}
            </div>

            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
              {LEVEL_DESCRIPTIONS[level.current_level]}
            </p>

            {/* Requirements */}
            <div className="space-y-2">
              {level.requirements_met.map((req, i) => (
                <div key={`met-${i}`} className="flex items-center gap-2 text-sm">
                  <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0" />
                  <span className="text-lsc-dark/80 dark:text-lsc-cream/80">{req}</span>
                </div>
              ))}
              {level.requirements_remaining.map((req, i) => (
                <div key={`rem-${i}`} className="flex items-center gap-2 text-sm">
                  <Circle className="w-4 h-4 text-earth-300 dark:text-earth-600 flex-shrink-0" />
                  <span className="text-lsc-dark/50 dark:text-lsc-cream/50">{req}</span>
                </div>
              ))}
            </div>

            {level.next_level_requirements.length > 0 && (
              <div className="mt-4 p-3 bg-lsc-cream/50 dark:bg-earth-700 rounded-lg">
                <p className="text-xs font-medium text-lsc-dark/60 dark:text-lsc-cream/60 mb-1">
                  {t('verification.nextLevelNeeds', 'To reach the next level:')}
                </p>
                {level.next_level_requirements.map((req, i) => (
                  <p key={i} className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">- {req}</p>
                ))}
              </div>
            )}
          </div>

          {/* What each level unlocks */}
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
            <div className="flex items-center gap-2 mb-4">
              <Info className="w-5 h-5 text-lsc-blue dark:text-lsc-blue" />
              <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
                {t('verification.whatLevelsUnlock', 'What Each Level Unlocks')}
              </h2>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { level: 1, label: 'Identity Verified', desc: 'Publish eBooks, appear in search results, basic author profile.' },
                { level: 2, label: 'Payment Ready', desc: 'Receive payouts, set custom pricing, access sales analytics.' },
                { level: 3, label: 'Trusted Author', desc: 'Expedited content review, higher upload limits, featured placement eligibility.' },
              ].map((item) => (
                <div key={item.level} className="p-3 rounded-lg bg-lsc-cream/30 dark:bg-earth-700/50">
                  <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                    {t(`verification.level${item.level}Label`, `Level ${item.level}: ${item.label}`)}
                  </p>
                  <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 mt-1">
                    {t(`verification.level${item.level}Desc`, item.desc)}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Submit Evidence */}
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
            <div className="flex items-center gap-2 mb-4">
              <Upload className="w-5 h-5 text-lsc-orange" />
              <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
                {t('verification.submitEvidence', 'Submit Evidence')}
              </h2>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Evidence type */}
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  {t('verification.evidenceType', 'Evidence Type')}
                </label>
                <select
                  value={evidenceType}
                  onChange={(e) => {
                    setEvidenceType(e.target.value as EvidenceType)
                    setUrl('')
                    setSelectedFile(null)
                    if (fileInputRef.current) fileInputRef.current.value = ''
                  }}
                  className="w-full rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream px-3 py-2 text-sm"
                >
                  <option value="social_profile">{EVIDENCE_TYPE_LABELS.social_profile}</option>
                  <option value="publication_link">{EVIDENCE_TYPE_LABELS.publication_link}</option>
                  <option value="government_id">{EVIDENCE_TYPE_LABELS.government_id}</option>
                </select>
              </div>

              {/* URL or file input */}
              {isFileType ? (
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    {t('verification.uploadFile', 'Upload File')}
                  </label>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*,.pdf"
                    onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
                    className="w-full text-sm text-lsc-dark dark:text-lsc-cream file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-lsc-cream file:text-lsc-dark dark:file:bg-earth-700 dark:file:text-lsc-cream"
                  />
                  {selectedFile && (
                    <p className="mt-1 text-xs text-lsc-dark/60 dark:text-lsc-cream/60 flex items-center gap-1">
                      <File className="w-3 h-3" /> {selectedFile.name}
                    </p>
                  )}
                </div>
              ) : (
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    {t('verification.url', 'URL')}
                  </label>
                  <input
                    type="url"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder={evidenceType === 'social_profile' ? 'https://twitter.com/yourname' : 'https://publisher.com/your-book'}
                    className="w-full rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream px-3 py-2 text-sm placeholder:text-lsc-dark/30 dark:placeholder:text-lsc-cream/30"
                    required
                  />
                </div>
              )}

              {/* Notes */}
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  {t('verification.notes', 'Notes')} <span className="text-lsc-dark/40 dark:text-lsc-cream/60">({t('common.optional', 'optional')})</span>
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                  className="w-full rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream px-3 py-2 text-sm placeholder:text-lsc-dark/30 dark:placeholder:text-lsc-cream/30"
                  placeholder={t('verification.notesPlaceholder', 'Any additional context for reviewers...')}
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting || (isFileType ? !selectedFile : !url.trim())}
                className={clsx(
                  'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors',
                  'bg-lsc-green text-white hover:bg-lsc-green/90',
                  'disabled:opacity-50 disabled:cursor-not-allowed',
                )}
              >
                {isSubmitting ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <Upload className="w-4 h-4" />}
                {t('verification.submit', 'Submit Evidence')}
              </button>
            </form>
          </div>

          {/* Submitted Evidence */}
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
            <div className="flex items-center gap-2 mb-4">
              <FileCheck className="w-5 h-5 text-lsc-blue dark:text-lsc-blue" />
              <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
                {t('verification.submittedEvidence', 'Submitted Evidence')}
              </h2>
            </div>

            {evidenceQuery.isLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="w-5 h-5 motion-safe:animate-spin text-lsc-dark/50 dark:text-lsc-cream/50" />
              </div>
            ) : evidence.length === 0 ? (
              <p className="text-sm text-lsc-dark/50 dark:text-lsc-cream/50 py-4 text-center">
                {t('verification.noEvidence', 'No evidence submitted yet. Use the form above to get started.')}
              </p>
            ) : (
              <div className="space-y-3">
                {evidence.map((item: EvidenceResponse) => {
                  const statusCfg = STATUS_CONFIG[item.status]
                  return (
    <StaffLayout title="Identity Verification">
                    <div key={item.id} className="p-3 rounded-lg border border-lsc-border dark:border-earth-700">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                            {EVIDENCE_TYPE_LABELS[item.evidence_type]}
                          </span>
                          <span className={clsx('inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium', statusCfg.color)}>
                            {statusCfg.icon} {statusCfg.label}
                          </span>
                        </div>
                        <span className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50">
                          {new Date(item.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      {item.url && (
                        <a href={item.url} target="_blank" rel="noopener noreferrer" className="text-xs text-lsc-blue hover:underline flex items-center gap-1 mt-1">
                          <ExternalLink className="w-3 h-3" /> {item.url}
                        </a>
                      )}
                      {item.has_file && (
                        <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 mt-1 flex items-center gap-1">
                          <File className="w-3 h-3" /> {t('verification.fileAttached', 'File attached')}
                        </p>
                      )}
                      {item.notes && (
                        <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 mt-1">{item.notes}</p>
                      )}
                      {item.reviewer_notes && (
                        <div className="mt-2 p-2 bg-lsc-cream/30 dark:bg-earth-700/50 rounded text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                          <span className="font-medium">{t('verification.reviewerNotes', 'Reviewer')}:</span> {item.reviewer_notes}
                        </div>
                      )}
                    </div>
                  </StaffLayout>
  )
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
