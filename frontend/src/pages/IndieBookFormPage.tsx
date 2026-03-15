/**
 * Indie Ebook Form Page
 * Create or edit an ebook, upload files, and submit for review
 */
import { useState, useEffect, useCallback, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useParams, useNavigate, Link } from 'react-router-dom'
import {
  BookOpen,
  Upload,
  Save,
  Send,
  AlertCircle,
  CheckCircle,
  Loader2,
  ArrowLeft,
  FileText,
  X,
  Plus,
  Info,
  Settings,
  Cloud,
  CloudOff,
  RefreshCw,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { clsx } from '@/utils/helpers'
import { useAuth } from '@/contexts/AuthContext'
import { useAutoSave, type BookDraftData } from '@/hooks/useAutoSaveIndieDraft'
import {
  getMyAuthorProfile,
  getMyEbook,
  createEbook,
  updateMyEbook,
  uploadEbookFile,
  submitEbookForReview,
  updateEbookLending,
  type ContentRating,
  type EbookSubmissionStatus,
  type EbookFormat,
} from '@/api/indie-api'
import { useTranslation } from '@/i18n'

const GENRE_KEYS: { value: string; labelKey: string }[] = [
  { value: 'Fiction', labelKey: 'genreFiction' },
  { value: 'Mystery/Thriller', labelKey: 'genreMysteryThriller' },
  { value: 'Romance', labelKey: 'genreRomance' },
  { value: 'Science Fiction', labelKey: 'genreSciFi' },
  { value: 'Fantasy', labelKey: 'genreFantasy' },
  { value: 'Horror', labelKey: 'genreHorror' },
  { value: 'Literary Fiction', labelKey: 'genreLiteraryFiction' },
  { value: 'Historical Fiction', labelKey: 'genreHistoricalFiction' },
  { value: 'Non-Fiction', labelKey: 'genreNonFiction' },
  { value: 'Biography/Memoir', labelKey: 'genreBiographyMemoir' },
  { value: 'Self-Help', labelKey: 'genreSelfHelp' },
  { value: 'Business', labelKey: 'genreBusiness' },
  { value: 'History', labelKey: 'genreHistory' },
  { value: 'Science', labelKey: 'genreScience' },
  { value: 'Poetry', labelKey: 'genrePoetry' },
  { value: 'Humor', labelKey: 'genreHumor' },
  { value: 'Children\'s', labelKey: 'genreChildrens' },
  { value: 'Young Adult', labelKey: 'genreYoungAdult' },
  { value: 'Other', labelKey: 'genreOther' },
]

const CONTENT_RATING_KEYS: { value: ContentRating; labelKey: string; descKey: string }[] = [
  { value: 'general', labelKey: 'ratingGeneral', descKey: 'suitableForAllAges' },
  { value: 'teen', labelKey: 'ratingTeen', descKey: 'mayContainMildLanguageSome' },
  { value: 'mature', labelKey: 'ratingMature', descKey: 'adultContentExplicitThemes' },
]

const WARNING_KEYS: { value: string; labelKey: string }[] = [
  { value: 'Violence', labelKey: 'warningViolence' },
  { value: 'Strong language', labelKey: 'warningStrongLanguage' },
  { value: 'Sexual content', labelKey: 'warningSexualContent' },
  { value: 'Drug/alcohol use', labelKey: 'warningDrugAlcohol' },
  { value: 'Mental health themes', labelKey: 'warningMentalHealth' },
  { value: 'Death/grief', labelKey: 'warningDeathGrief' },
  { value: 'Abuse', labelKey: 'warningAbuse' },
  { value: 'Self-harm', labelKey: 'warningSelfHarm' },
]

const STATUS_CAN_EDIT: EbookSubmissionStatus[] = ['draft', 'revision_requested', 'rejected']
const STATUS_CAN_SUBMIT: EbookSubmissionStatus[] = ['draft', 'revision_requested']

// ==================== Helper Components ====================

/**
 * Auto-save status indicator
 * Shows subtle feedback about auto-save status
 */
function AutoSaveIndicator({
  lastSaved,
  isSaving,
  error,
  onSaveNow,
}: {
  lastSaved: Date | null
  isSaving: boolean
  error: string | null
  onSaveNow: () => void
}): React.ReactElement {
  const { t } = useTranslation()

  const formatTime = (date: Date) => {
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / 60000)

    if (diffMins < 1) return t('indieBookForm.justNow')
    if (diffMins === 1) return t('indieBookForm.oneMinAgo')
    if (diffMins < 60) return t('indieBookForm.minsAgo', { count: diffMins })
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  if (error) {
    return (
      <button
        onClick={onSaveNow}
        className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 rounded-full hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors"
        title={t('indieBookForm.clickToRetrySaving')}
      >
        <CloudOff className="w-3.5 h-3.5" />
        <span>{t('indieBookForm.saveFailed')}</span>
      </button>
    )
  }

  if (isSaving) {
    return (
      <div className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
        <Loader2 className="w-3.5 h-3.5 motion-safe:animate-spin" />
        <span>{t('indieBookForm.saving')}</span>
      </div>
    )
  }

  if (lastSaved) {
    return (
      <button
        onClick={onSaveNow}
        className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20 rounded-full hover:bg-green-100 dark:hover:bg-green-900/30 transition-colors"
        title={t('indieBookForm.draftSavedClickToSave')}
      >
        <Cloud className="w-3.5 h-3.5" />
        <span>{t('indieBookForm.savedTimeAgo', { time: formatTime(lastSaved) })}</span>
      </button>
    )
  }

  return (
    <div className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-lsc-dark/60 dark:text-lsc-cream/70">
      <Cloud className="w-3.5 h-3.5" />
      <span>{t('indieBookForm.autoSaveEnabled')}</span>
    </div>
  )
}

/**
 * Draft restoration dialog
 * Shown when an unsaved draft is detected on page load
 */
function DraftRestorationDialog({
  draft,
  onRestore,
  onDiscard,
}: {
  draft: { title: string; description: string; savedAt: number }
  onRestore: () => void
  onDiscard: () => void
}): React.ReactElement {
  const { t } = useTranslation()
  const savedDate = new Date(draft.savedAt)
  const formattedDate = savedDate.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 max-w-md w-full shadow-lg border border-lsc-border dark:border-earth-700">
        <div className="flex items-start gap-3 mb-4">
          <div className="p-2 bg-amber-100 dark:bg-amber-900/30 rounded-lg">
            <RefreshCw className="w-5 h-5 text-amber-600 dark:text-amber-400" />
          </div>
          <div>
            <h3 className="font-serif font-bold text-lg text-lsc-dark dark:text-lsc-cream">
              {t('indieBookForm.restoreYourDraft')}
            </h3>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
              {t('indieBookForm.unsavedDraftFound', { date: formattedDate })}
            </p>
          </div>
        </div>

        <div className="bg-lsc-cream/50 dark:bg-earth-700/50 rounded-lg p-3 mb-4">
          <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream truncate">
            {draft.title || t('indieBookForm.untitled')}
          </p>
          {draft.description && (
            <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1 line-clamp-2">
              {draft.description}
            </p>
          )}
        </div>

        <div className="flex gap-3">
          <button
            onClick={onDiscard}
            className="flex-1 px-4 py-2 text-sm border border-lsc-border dark:border-earth-500 text-lsc-dark dark:text-lsc-cream rounded-lg hover:bg-lsc-cream dark:hover:bg-earth-700 transition-colors"
          >
            {t('indieBookForm.discard')}
          </button>
          <button
            onClick={onRestore}
            className="flex-1 px-4 py-2 text-sm bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 transition-colors"
          >
            {t('indieBookForm.restoreDraft')}
          </button>
        </div>
      </div>
    </div>
  )
}

/**
 * Conflict resolution dialog
 * Shown when local draft conflicts with server data
 */
function ConflictResolutionDialog({
  localDraft,
  onUseLocal,
  onUseServer,
}: {
  localDraft: { title: string; savedAt: number }
  onUseLocal: () => void
  onUseServer: () => void
}): React.ReactElement {
  const { t } = useTranslation()
  const savedDate = new Date(localDraft.savedAt)
  const formattedDate = savedDate.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 max-w-md w-full shadow-lg border border-lsc-border dark:border-earth-700">
        <div className="flex items-start gap-3 mb-4">
          <div className="p-2 bg-amber-100 dark:bg-amber-900/30 rounded-lg">
            <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
          </div>
          <div>
            <h3 className="font-serif font-bold text-lg text-lsc-dark dark:text-lsc-cream">
              {t('indieBookForm.versionConflict')}
            </h3>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
              {t('indieBookForm.localDraftDiffers')}
            </p>
          </div>
        </div>

        <div className="space-y-3 mb-4">
          <div className="bg-earth-50 dark:bg-earth-800/20 rounded-lg p-3 border border-earth-200 dark:border-earth-700">
            <p className="text-xs font-medium text-lsc-orange dark:text-lsc-orange-light mb-1">
              {t('indieBookForm.yourLocalDraft')}
            </p>
            <p className="text-sm text-lsc-dark dark:text-lsc-cream truncate">
              {localDraft.title || t('indieBookForm.untitled')}
            </p>
            <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
              {t('indieBookForm.saved', { date: formattedDate })}
            </p>
          </div>

          <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-3 border border-green-200 dark:border-green-800">
            <p className="text-xs font-medium text-green-700 dark:text-green-300 mb-1">
              {t('indieBookForm.serverVersion')}
            </p>
            <p className="text-sm text-lsc-dark dark:text-lsc-cream">
              {t('indieBookForm.mostRecentlySaved')}
            </p>
          </div>
        </div>

        <div className="flex gap-3">
          <button
            onClick={onUseServer}
            className="flex-1 px-4 py-2 text-sm border border-lsc-border dark:border-earth-500 text-lsc-dark dark:text-lsc-cream rounded-lg hover:bg-lsc-cream dark:hover:bg-earth-700 transition-colors"
          >
            {t('indieBookForm.useServer')}
          </button>
          <button
            onClick={onUseLocal}
            className="flex-1 px-4 py-2 text-sm bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 transition-colors"
          >
            {t('indieBookForm.useLocalDraft')}
          </button>
        </div>
      </div>
    </div>
  )
}

// ==================== Main Component ====================

export default function IndieBookFormPage(): React.ReactElement {
  const { t } = useTranslation()
  const { id } = useParams<{ id: string }>()
  const isNew = !id || id === 'new'
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { user } = useAuth()

  // Form state
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [genre, setGenre] = useState('')
  const [subjects, setSubjects] = useState<string[]>([])
  const [subjectInput, setSubjectInput] = useState('')
  const [language, setLanguage] = useState('en')
  const [isbn, setIsbn] = useState('')
  const [publicationYear, setPublicationYear] = useState<number | ''>('')
  const [contentRating, setContentRating] = useState<ContentRating>('general')
  const [contentWarnings, setContentWarnings] = useState<string[]>([])
  const [coverUrl, setCoverUrl] = useState('')
  const [purchaseUrl, setPurchaseUrl] = useState('')

  // Lending settings
  const [lendingEnabled, setLendingEnabled] = useState(true)
  const [totalCopies, setTotalCopies] = useState(3)
  const [borrowDays, setBorrowDays] = useState(14)

  // File upload state
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [fileInfo, setFileInfo] = useState<{ format: EbookFormat; size: number; wordCount?: number } | null>(null)

  // UI state
  const [showLendingSettings, setShowLendingSettings] = useState(false)
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
  const [showDraftDialog, setShowDraftDialog] = useState(false)
  const [showConflictDialog, setShowConflictDialog] = useState(false)

  // Auto-save data object
  const autoSaveData = useMemo<BookDraftData>(() => ({
    title,
    description,
    genre,
    subjects,
    language,
    isbn,
    publicationYear,
    contentRating,
    contentWarnings,
    coverUrl,
    purchaseUrl,
  }), [title, description, genre, subjects, language, isbn, publicationYear, contentRating, contentWarnings, coverUrl, purchaseUrl])

  // Fetch author profile to check verification
  const { data: profile, isLoading: profileLoading } = useQuery({
    queryKey: ['author-profile'],
    queryFn: getMyAuthorProfile,
  })

  // Fetch existing ebook if editing
  const { data: ebook, isLoading: ebookLoading, error: ebookError } = useQuery({
    queryKey: ['my-ebook', id],
    queryFn: () => getMyEbook(Number(id)),
    enabled: !isNew && !!id,
  })

  // Determine if auto-save should be enabled
  const canAutoSave = isNew || (ebook && ['draft', 'revision_requested'].includes(ebook.submission_status))

  // Auto-save hook
  const autoSave = useAutoSave(autoSaveData, {
    ebookId: isNew ? null : (id || null),
    enabled: !!user && !!profile && canAutoSave,
    serverUpdatedAt: ebook?.updated_at || null,
    onAutoSaveToServer: useCallback(() => {
      // Only auto-save to server for existing drafts
      if (!isNew && ebook?.submission_status === 'draft' && title.trim() && description.trim()) {
        updateMutation.mutate({
          title: title.trim(),
          description: description.trim(),
          content_rating: contentRating,
          ...(genre ? { genre: genre } : {}),
          subjects: subjects.length ? subjects : undefined,
          ...(language ? { language: language } : {}),
          ...(isbn ? { isbn: isbn } : {}),
          ...(publicationYear ? { publication_year: publicationYear } : {}),
          content_warnings: contentWarnings.length ? contentWarnings : undefined,
          ...(coverUrl ? { cover_url: coverUrl } : {}),
          ...(purchaseUrl ? { purchase_url: purchaseUrl } : {}),
        })
      }
    }, [isNew, ebook?.submission_status, title, description, contentRating, genre, subjects, language, isbn, publicationYear, contentWarnings, coverUrl, purchaseUrl]),
  })

  // Show draft restoration dialog when pending draft is detected
  useEffect(() => {
    if (autoSave.state.hasPendingDraft && autoSave.state.pendingDraft) {
      setShowDraftDialog(true)
    }
  }, [autoSave.state.hasPendingDraft, autoSave.state.pendingDraft])

  // Show conflict dialog when conflict is detected
  useEffect(() => {
    if (autoSave.state.hasConflict && autoSave.state.conflictDraft) {
      setShowConflictDialog(true)
    }
  }, [autoSave.state.hasConflict, autoSave.state.conflictDraft])

  // Handle draft restoration
  const handleRestoreDraft = useCallback(() => {
    const draft = autoSave.restoreDraft()
    if (draft) {
      setTitle(draft.title)
      setDescription(draft.description)
      setGenre(draft.genre)
      setSubjects(draft.subjects)
      setLanguage(draft.language)
      setIsbn(draft.isbn)
      setPublicationYear(draft.publicationYear)
      setContentRating(draft.contentRating)
      setContentWarnings(draft.contentWarnings)
      setCoverUrl(draft.coverUrl)
      setPurchaseUrl(draft.purchaseUrl || '')
      toast.success(t('indieBookForm.draftRestored'))
    }
    autoSave.dismissPendingDraft(true)
    setShowDraftDialog(false)
  }, [autoSave])

  // Handle draft discard
  const handleDiscardDraft = useCallback(() => {
    autoSave.dismissPendingDraft(false)
    setShowDraftDialog(false)
  }, [autoSave])

  // Handle conflict resolution - use local version
  const handleUseLocalVersion = useCallback(() => {
    const draft = autoSave.state.conflictDraft
    if (draft) {
      setTitle(draft.title)
      setDescription(draft.description)
      setGenre(draft.genre)
      setSubjects(draft.subjects)
      setLanguage(draft.language)
      setIsbn(draft.isbn)
      setPublicationYear(draft.publicationYear)
      setContentRating(draft.contentRating)
      setContentWarnings(draft.contentWarnings)
      setCoverUrl(draft.coverUrl)
      setPurchaseUrl(draft.purchaseUrl || '')
      toast.success(t('indieBookForm.localDraftRestored'))
    }
    autoSave.dismissConflict(true)
    setShowConflictDialog(false)
  }, [autoSave])

  // Handle conflict resolution - use server version
  const handleUseServerVersion = useCallback(() => {
    autoSave.dismissConflict(false)
    setShowConflictDialog(false)
    toast.success(t('indieBookForm.usingServerVersion'))
  }, [autoSave])

  // Populate form when ebook loads
  useEffect(() => {
    if (ebook) {
      setTitle(ebook.title)
      setDescription(ebook.description)
      setGenre(ebook.genre || '')
      setSubjects(ebook.subjects || [])
      setLanguage(ebook.language)
      setIsbn(ebook.isbn || '')
      setPublicationYear(ebook.publication_year || '')
      setContentRating(ebook.content_rating)
      setContentWarnings(ebook.content_warnings || [])
      setCoverUrl(ebook.cover_url || '')
      setPurchaseUrl(ebook.purchase_url || '')
      setLendingEnabled(ebook.lending_enabled)
      setTotalCopies(ebook.total_copies)
      setBorrowDays(ebook.borrow_duration_days)
      if (ebook.file_format) {
        const info: { format: EbookFormat; size: number; wordCount?: number } = {
          format: ebook.file_format,
          size: ebook.file_size_bytes || 0,
        }
        if (ebook.word_count) info.wordCount = ebook.word_count
        setFileInfo(info)
      }
    }
  }, [ebook])

  // Track unsaved changes
  useEffect(() => {
    if (ebook) {
      const hasChanges =
        title !== ebook.title ||
        description !== ebook.description ||
        genre !== (ebook.genre || '') ||
        JSON.stringify(subjects) !== JSON.stringify(ebook.subjects || []) ||
        contentRating !== ebook.content_rating ||
        JSON.stringify(contentWarnings) !== JSON.stringify(ebook.content_warnings || [])
      setHasUnsavedChanges(hasChanges || selectedFile !== null)
    } else if (isNew) {
      setHasUnsavedChanges(title.length > 0 || description.length > 0 || selectedFile !== null)
    }
  }, [title, description, genre, subjects, contentRating, contentWarnings, selectedFile, ebook, isNew])

  // Create ebook mutation
  const createMutation = useMutation({
    mutationFn: createEbook,
    onSuccess: (newEbook) => {
      // Clear the new book draft since it's now saved to server
      autoSave.clearDraft()
      toast.success(t('indieBookForm.bookCreatedNowUploadYour'))
      queryClient.invalidateQueries({ queryKey: ['my-ebooks'] })
      navigate(`/indie/book/edit/${newEbook.id}`, { replace: true })
    },
    onError: (err: unknown) => {
      toast.error(err.message || t('indieBookForm.failedToCreateBook'))
    },
  })

  // Update ebook mutation
  const updateMutation = useMutation({
    mutationFn: (data: Parameters<typeof updateMyEbook>[1]) => updateMyEbook(Number(id), data),
    onSuccess: () => {
      toast.success(t('indieBookForm.changesSaved'))
      queryClient.invalidateQueries({ queryKey: ['my-ebook', id] })
      queryClient.invalidateQueries({ queryKey: ['my-ebooks'] })
      setHasUnsavedChanges(false)
    },
    onError: (err: unknown) => {
      toast.error(err.message || t('indieBookForm.failedToSaveChanges'))
    },
  })

  // Upload file mutation
  const uploadMutation = useMutation({
    mutationFn: (file: File) => uploadEbookFile(Number(id), file),
    onSuccess: (result) => {
      toast.success(t('indieBookForm.fileUploadedSuccessfully'))
      const info: { format: EbookFormat; size: number; wordCount?: number } = {
        format: result.file_format,
        size: result.file_size_bytes,
      }
      if (result.word_count) info.wordCount = result.word_count
      setFileInfo(info)
      setSelectedFile(null)
      queryClient.invalidateQueries({ queryKey: ['my-ebook', id] })
    },
    onError: (err: unknown) => {
      toast.error(err.message || t('indieBookForm.failedToUploadFile'))
    },
  })

  // Submit for review mutation
  const submitMutation = useMutation({
    mutationFn: () => submitEbookForReview(Number(id)),
    onSuccess: () => {
      // Clear the draft since book is now submitted
      autoSave.clearDraft()
      toast.success(t('indieBookForm.submittedForReview'))
      queryClient.invalidateQueries({ queryKey: ['my-ebook', id] })
      queryClient.invalidateQueries({ queryKey: ['my-ebooks'] })
      queryClient.invalidateQueries({ queryKey: ['author-dashboard'] })
      navigate('/indie/dashboard')
    },
    onError: (err: unknown) => {
      toast.error(err.message || t('indieBookForm.failedToSubmitForReview'))
    },
  })

  // Update lending settings mutation
  const lendingMutation = useMutation({
    mutationFn: (data: { lending_enabled?: boolean; total_copies?: number; borrow_duration_days?: number }) =>
      updateEbookLending(Number(id), data),
    onSuccess: () => {
      toast.success(t('indieBookForm.lendingSettingsUpdated'))
      queryClient.invalidateQueries({ queryKey: ['my-ebook', id] })
    },
    onError: (err: unknown) => {
      toast.error(err.message || t('indieBookForm.failedToUpdateLending'))
    },
  })

  // Handle file selection
  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      // Validate file size (100MB max)
      if (file.size > 100 * 1024 * 1024) {
        toast.error(t('indieBookForm.yourFileIsTooLarge'))
        return
      }
      // Validate file type
      const ext = file.name.split('.').pop()?.toLowerCase()
      if (!['pdf', 'epub', 'mobi', 'azw3'].includes(ext || '')) {
        toast.error(t('indieBookForm.thisFileFormatIsNot'))
        return
      }
      setSelectedFile(file)
    }
  }, [])

  // Handle subject add
  const addSubject = () => {
    const trimmed = subjectInput.trim()
    if (trimmed && !subjects.includes(trimmed) && subjects.length < 5) {
      setSubjects([...subjects, trimmed])
      setSubjectInput('')
    }
  }

  // Handle warning toggle
  const toggleWarning = (warning: string) => {
    if (contentWarnings.includes(warning)) {
      setContentWarnings(contentWarnings.filter(w => w !== warning))
    } else {
      setContentWarnings([...contentWarnings, warning])
    }
  }

  // Handle form submit
  const handleSave = () => {
    // Validate title
    const trimmedTitle = title.trim()
    if (!trimmedTitle) {
      toast.error(t('indieBookForm.pleaseEnterATitleFor'))
      return
    }
    if (trimmedTitle.length < 2) {
      toast.error(t('indieBookForm.titleMustBeAtLeast'))
      return
    }
    if (trimmedTitle.length > 500) {
      toast.error(t('indieBookForm.titleMustBeLessThan'))
      return
    }

    // Validate description
    const trimmedDescription = description.trim()
    if (!trimmedDescription) {
      toast.error(t('indieBookForm.pleaseEnterADescriptionFor'))
      return
    }
    if (trimmedDescription.length < 50) {
      toast.error(t('indieBookForm.descriptionNeedsAtLeastCharacters'))
      return
    }
    if (trimmedDescription.length > 10000) {
      toast.error(t('indieBookForm.descriptionIsTooLongMaximum'))
      return
    }

    // Validate ISBN format if provided
    if (isbn) {
      const isbnClean = isbn.replace(/[-\s]/g, '')
      const isValidIsbn10 = /^\d{9}[\dX]$/.test(isbnClean)
      const isValidIsbn13 = /^\d{13}$/.test(isbnClean)
      if (!isValidIsbn10 && !isValidIsbn13) {
        toast.error(t('indieBookForm.thisIsbnFormatDoesn'))
        return
      }
    }

    // Validate publication year if provided
    if (publicationYear) {
      const currentYear = new Date().getFullYear()
      if (publicationYear < 1900 || publicationYear > currentYear) {
        toast.error(t('indieBookForm.publicationYearRange', { year: currentYear }))
        return
      }
    }

    // Validate cover URL if provided
    if (coverUrl) {
      try {
        const url = new URL(coverUrl)
        if (!['http:', 'https:'].includes(url.protocol)) {
          toast.error(t('indieBookForm.coverImageUrlMustStart'))
          return
        }
      } catch {
        toast.error(t('indieBookForm.thisCoverImageUrlDoesn'))
        return
      }
    }

    // Validate purchase URL if provided
    if (purchaseUrl) {
      try {
        const url = new URL(purchaseUrl)
        if (!['http:', 'https:'].includes(url.protocol)) {
          toast.error(t('indieBookForm.purchaseUrlMustStartWith'))
          return
        }
      } catch {
        toast.error(t('indieBookForm.thisPurchaseUrlDoesn'))
        return
      }
    }

    if (isNew) {
      const data: Parameters<typeof createEbook>[0] = {
        title: trimmedTitle,
        description: trimmedDescription,
        content_rating: contentRating,
      }
      if (genre) data.genre = genre
      if (subjects.length) data.subjects = subjects
      if (language !== 'en') data.language = language
      if (isbn) data.isbn = isbn
      if (publicationYear) data.publication_year = publicationYear
      if (contentWarnings.length) data.content_warnings = contentWarnings
      if (purchaseUrl) data.purchase_url = purchaseUrl
      createMutation.mutate(data)
    } else {
      const data: Parameters<typeof updateMyEbook>[1] = {
        title: trimmedTitle,
        description: trimmedDescription,
        content_rating: contentRating,
      }
      if (genre) data.genre = genre
      if (subjects.length) data.subjects = subjects
      if (language) data.language = language
      if (isbn) data.isbn = isbn
      if (publicationYear) data.publication_year = publicationYear
      if (contentWarnings.length) data.content_warnings = contentWarnings
      if (coverUrl) data.cover_url = coverUrl
      if (purchaseUrl) data.purchase_url = purchaseUrl
      updateMutation.mutate(data)
    }
  }

  // Handle file upload
  const handleUpload = () => {
    if (selectedFile) {
      uploadMutation.mutate(selectedFile)
    }
  }

  // Handle submit for review
  const handleSubmitForReview = () => {
    if (!fileInfo) {
      toast.error(t('indieBookForm.pleaseUploadYourBookFile'))
      return
    }
    if (hasUnsavedChanges) {
      toast.error(t('indieBookForm.unsavedChangesWarning'))
      return
    }
    submitMutation.mutate()
  }

  // Handle lending settings save
  const handleSaveLending = () => {
    lendingMutation.mutate({
      lending_enabled: lendingEnabled,
      total_copies: totalCopies,
      borrow_duration_days: borrowDays,
    })
  }

  // Not logged in
  if (!user) {
    return (
      <div className="max-w-lg mx-auto text-center py-12">
        <AlertCircle className="w-16 h-16 mx-auto mb-4 text-amber-500" />
        <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          {t('indieBookForm.signInRequired')}
        </h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
          {t('indieBookForm.signInToManageBooks')}
        </p>
        <Link to="/login" className="inline-block px-6 py-3 bg-lsc-orange text-white rounded-lg">
          {t('indieBookForm.signIn')}
        </Link>
      </div>
    )
  }

  // Loading
  if (profileLoading || (!isNew && ebookLoading)) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
      </div>
    )
  }

  // Not an author
  if (!profile) {
    return (
      <div className="max-w-lg mx-auto text-center py-12">
        <BookOpen className="w-16 h-16 mx-auto mb-4 text-lsc-orange/50" />
        <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          {t('indieBookForm.becomeAuthorFirst')}
        </h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
          {t('indieBookForm.becomeAuthorDescription')}
        </p>
        <Link
          to="/indie/author/register"
          className="inline-block px-6 py-3 bg-lsc-orange text-white rounded-lg"
        >
          {t('indieBookForm.createAuthorAccount')}
        </Link>
      </div>
    )
  }

  // Not verified
  if (profile.verification_status !== 'verified') {
    return (
      <div className="max-w-lg mx-auto text-center py-12">
        <AlertCircle className="w-16 h-16 mx-auto mb-4 text-amber-500" />
        <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          {t('indieBookForm.verificationPending')}
        </h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
          {t('indieBookForm.verificationPendingDescription')}
        </p>
        <Link to="/indie/dashboard" className="inline-block px-6 py-3 bg-lsc-orange text-white rounded-lg">
          {t('indieBookForm.backToDashboard')}
        </Link>
      </div>
    )
  }

  // Ebook not found
  if (!isNew && ebookError) {
    return (
      <div className="max-w-lg mx-auto text-center py-12">
        <AlertCircle className="w-16 h-16 mx-auto mb-4 text-red-500" />
        <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          {t('indieBookForm.bookNotFound')}
        </h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
          {t('indieBookForm.bookNotFoundDescription')}
        </p>
        <Link to="/indie/dashboard" className="inline-block px-6 py-3 bg-lsc-orange text-white rounded-lg">
          {t('indieBookForm.backToDashboard')}
        </Link>
      </div>
    )
  }

  const canEdit = isNew || (ebook && STATUS_CAN_EDIT.includes(ebook.submission_status))
  const canSubmit = !isNew && ebook && STATUS_CAN_SUBMIT.includes(ebook.submission_status) && fileInfo

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link
          to="/indie/dashboard"
          className="p-2 hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-lg transition-colors"
        >
          <ArrowLeft className="w-5 h-5 text-lsc-dark dark:text-lsc-cream" />
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
            {isNew ? t('indieBookForm.addNewBook') : t('indieBookForm.editBook')}
          </h1>
          {!isNew && ebook && (
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              {t('indieBookForm.statusLabel', { status: ebook.submission_status.replace('_', ' ') })}
            </p>
          )}
        </div>
        {/* Auto-save status indicator */}
        {canAutoSave && (
          <AutoSaveIndicator
            lastSaved={autoSave.state.lastSaved}
            isSaving={autoSave.state.isSaving}
            error={autoSave.state.error}
            onSaveNow={autoSave.saveNow}
          />
        )}
      </div>

      {/* Can't edit warning */}
      {!canEdit && (
        <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-4 flex items-start gap-3">
          <Info className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="font-semibold text-amber-800 dark:text-amber-200">
              {t('indieBookForm.bookInReview')}
            </h3>
            <p className="text-sm text-amber-700 dark:text-amber-300">
              {t('indieBookForm.bookInReviewDescription')}
            </p>
          </div>
        </div>
      )}

      {/* Revision requested message */}
      {ebook?.submission_status === 'revision_requested' && ebook.staff_review_notes && (
        <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-4">
          <h3 className="font-semibold text-amber-800 dark:text-amber-200 mb-2 flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            {t('indieBookForm.revisionRequested')}
          </h3>
          <p className="text-sm text-amber-700 dark:text-amber-300">
            {ebook.staff_review_notes}
          </p>
        </div>
      )}

      {/* Main Form */}
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700 space-y-6">
        <h2 className="font-serif font-bold text-lg text-lsc-dark dark:text-lsc-cream">
          {t('indieBookForm.bookDetails')}
        </h2>

        {/* Title */}
        <div>
          <label htmlFor="title" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
            {t('indieBookForm.titleLabel')} <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            disabled={!canEdit}
            maxLength={500}
            className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-500 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent disabled:opacity-50"
            placeholder={t('indieBookForm.titlePlaceholder')}
          />
          <p className={clsx(
            "text-xs mt-1",
            title.length > 450 ? "text-amber-600" : "text-lsc-dark/70 dark:text-lsc-cream/70"
          )}>
            {t('indieBookForm.charactersCount', { count: title.length, max: 500 })}
          </p>
        </div>

        {/* Description */}
        <div>
          <label htmlFor="description" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
            {t('indieBookForm.descriptionLabel')} <span className="text-red-500">*</span>
          </label>
          <textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={!canEdit}
            rows={4}
            maxLength={10000}
            className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-500 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent disabled:opacity-50"
            placeholder={t('indieBookForm.tellPotentialReadersWhatYour')}
          />
          <div className="flex justify-between mt-1">
            <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
              {t('indieBookForm.descriptionHelp')}
            </p>
            <p className={clsx(
              "text-xs",
              description.length > 9000 ? "text-amber-600" : "text-lsc-dark/70 dark:text-lsc-cream/70"
            )}>
              {description.length}/10000
            </p>
          </div>
        </div>

        {/* Genre */}
        <div>
          <label htmlFor="genre" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
            {t('indieBookForm.genreLabel')}
          </label>
          <select
            id="genre"
            value={genre}
            onChange={(e) => setGenre(e.target.value)}
            disabled={!canEdit}
            className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-500 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent disabled:opacity-50"
          >
            <option value="">{t('indieBookForm.selectGenre')}</option>
            {GENRE_KEYS.map(g => (
              <option key={g.value} value={g.value}>{t(`indieBookForm.${g.labelKey}`)}</option>
            ))}
          </select>
        </div>

        {/* Subjects/Tags */}
        <div>
          <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
            {t('indieBookForm.tagsLabel')}
          </label>
          <div className="flex gap-2 mb-2 flex-wrap">
            {subjects.map(subject => (
              <span
                key={subject}
                className="px-2 py-1 bg-lsc-cream dark:bg-lsc-brown rounded-full text-sm text-lsc-dark dark:text-lsc-cream flex items-center gap-1"
              >
                {subject}
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => setSubjects(subjects.filter(s => s !== subject))}
                    className="hover:text-red-500"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </span>
            ))}
          </div>
          {canEdit && subjects.length < 5 && (
            <div className="flex gap-2">
              <input
                type="text"
                value={subjectInput}
                onChange={(e) => setSubjectInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addSubject())}
                placeholder={t('indieBookForm.addTag')}
                className="flex-1 px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-500 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
              />
              <button
                type="button"
                onClick={addSubject}
                className="px-3 py-2 bg-lsc-cream dark:bg-earth-600 rounded-lg hover:bg-lsc-cream/80"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Content Rating */}
        <div>
          <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
            {t('indieBookForm.contentRatingLabel')} <span className="text-red-500">*</span>
          </label>
          <div className="space-y-2">
            {CONTENT_RATING_KEYS.map(rating => (
              <label
                key={rating.value}
                className={clsx(
                  'flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors',
                  contentRating === rating.value
                    ? 'border-lsc-orange bg-lsc-orange/5'
                    : 'border-lsc-border dark:border-earth-500 hover:border-lsc-orange/50',
                  !canEdit && 'cursor-not-allowed opacity-50'
                )}
              >
                <input
                  type="radio"
                  name="contentRating"
                  value={rating.value}
                  checked={contentRating === rating.value}
                  onChange={(e) => setContentRating(e.target.value as ContentRating)}
                  disabled={!canEdit}
                  className="mt-1"
                />
                <div>
                  <p className="font-medium text-lsc-dark dark:text-lsc-cream">{t(`indieBookForm.${rating.labelKey}`)}</p>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{t(`indieBookForm.${rating.descKey}`)}</p>
                </div>
              </label>
            ))}
          </div>
        </div>

        {/* Content Warnings */}
        <div>
          <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
            {t('indieBookForm.contentWarningsLabel')}
          </label>
          <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">
            {t('indieBookForm.contentWarningsHelp')}
          </p>
          <div className="flex flex-wrap gap-2">
            {WARNING_KEYS.map(warning => (
              <button
                key={warning.value}
                type="button"
                onClick={() => canEdit && toggleWarning(warning.value)}
                disabled={!canEdit}
                className={clsx(
                  'px-3 py-1 rounded-full text-sm transition-colors',
                  contentWarnings.includes(warning.value)
                    ? 'bg-lsc-orange text-white'
                    : 'bg-lsc-cream dark:bg-earth-600 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-orange/20',
                  !canEdit && 'opacity-50 cursor-not-allowed'
                )}
              >
                {t(`indieBookForm.${warning.labelKey}`)}
              </button>
            ))}
          </div>
        </div>

        {/* Optional Fields */}
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="language" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
              {t('indieBookForm.languageLabel')}
            </label>
            <select
              id="language"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              disabled={!canEdit}
              className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-500 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent disabled:opacity-50"
            >
              <option value="en">{t('indieBookForm.langEnglish')}</option>
              <option value="es">{t('indieBookForm.langSpanish')}</option>
              <option value="fr">{t('indieBookForm.langFrench')}</option>
              <option value="de">{t('indieBookForm.langGerman')}</option>
              <option value="other">{t('indieBookForm.langOther')}</option>
            </select>
          </div>

          <div>
            <label htmlFor="year" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
              {t('indieBookForm.publicationYearLabel')}
            </label>
            <input
              type="number"
              id="year"
              value={publicationYear}
              onChange={(e) => setPublicationYear(e.target.value ? Number(e.target.value) : '')}
              disabled={!canEdit}
              min={1900}
              max={new Date().getFullYear()}
              className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-500 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent disabled:opacity-50"
              placeholder={String(new Date().getFullYear())}
            />
          </div>

          <div>
            <label htmlFor="isbn" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
              {t('indieBookForm.isbnLabel')}
            </label>
            <input
              type="text"
              id="isbn"
              value={isbn}
              onChange={(e) => setIsbn(e.target.value)}
              disabled={!canEdit}
              className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-500 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent disabled:opacity-50"
              placeholder={t('indieBookForm.isbnPlaceholder')}
            />
          </div>

          <div>
            <label htmlFor="cover" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
              {t('indieBookForm.coverImageUrlLabel')}
            </label>
            <input
              type="url"
              id="cover"
              value={coverUrl}
              onChange={(e) => setCoverUrl(e.target.value)}
              disabled={!canEdit}
              className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-500 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent disabled:opacity-50"
              placeholder="https://..."
            />
          </div>

          <div>
            <label htmlFor="purchaseUrl" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
              {t('indieBookForm.purchaseUrlLabel')}
            </label>
            <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 mb-1">
              {t('indieBookForm.purchaseUrlHelp')}
            </p>
            <input
              type="url"
              id="purchaseUrl"
              value={purchaseUrl}
              onChange={(e) => setPurchaseUrl(e.target.value)}
              disabled={!canEdit}
              className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-500 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent disabled:opacity-50"
              placeholder="https://www.amazon.com/dp/..."
            />
          </div>
        </div>

        {/* Save Button */}
        {canEdit && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleSave}
              disabled={createMutation.isPending || updateMutation.isPending}
              className="px-6 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 disabled:opacity-50 flex items-center gap-2"
            >
              {(createMutation.isPending || updateMutation.isPending) ? (
                <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              {isNew ? t('indieBookForm.createBook') : t('indieBookForm.saveChanges')}
            </button>
          </div>
        )}
      </div>

      {/* File Upload Section - Only show after book is created */}
      {!isNew && canEdit && (
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700 space-y-4">
          <h2 className="font-serif font-bold text-lg text-lsc-dark dark:text-lsc-cream">
            {t('indieBookForm.bookFile')}
          </h2>

          {fileInfo ? (
            <div className="flex items-center gap-4 p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
              <CheckCircle className="w-8 h-8 text-green-500" />
              <div>
                <p className="font-medium text-green-800 dark:text-green-200">
                  {t('indieBookForm.fileUploaded', { format: fileInfo.format.toUpperCase() })}
                </p>
                <p className="text-sm text-green-700 dark:text-green-300">
                  {fileInfo.wordCount
                    ? t('indieBookForm.fileSizeWithWords', { size: (fileInfo.size / 1024 / 1024).toFixed(2), words: fileInfo.wordCount.toLocaleString() })
                    : t('indieBookForm.fileSizeMB', { size: (fileInfo.size / 1024 / 1024).toFixed(2) })}
                </p>
              </div>
            </div>
          ) : (
            <div className="text-center py-8 border-2 border-dashed border-lsc-border dark:border-earth-500 rounded-lg">
              <Upload className="w-12 h-12 mx-auto mb-4 text-lsc-dark/30 dark:text-lsc-cream/30" />
              <p className="text-lsc-dark dark:text-lsc-cream mb-2">
                {t('indieBookForm.noFileUploaded')}
              </p>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                {t('indieBookForm.uploadInstructions')}
              </p>
            </div>
          )}

          <div className="flex items-center gap-4">
            <input
              type="file"
              id="file-upload"
              accept=".pdf,.epub,.mobi,.azw3"
              onChange={handleFileSelect}
              className="hidden"
            />
            <label
              htmlFor="file-upload"
              className="px-4 py-2 bg-lsc-cream dark:bg-earth-600 text-lsc-dark dark:text-lsc-cream rounded-lg cursor-pointer hover:bg-lsc-cream/80 flex items-center gap-2"
            >
              <FileText className="w-4 h-4" />
              {fileInfo ? t('indieBookForm.replaceFile') : t('indieBookForm.chooseFile')}
            </label>
            {selectedFile && (
              <>
                <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                  {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
                </span>
                <button
                  type="button"
                  onClick={handleUpload}
                  disabled={uploadMutation.isPending}
                  className="px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 disabled:opacity-50 flex items-center gap-2"
                >
                  {uploadMutation.isPending ? (
                    <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                  ) : (
                    <Upload className="w-4 h-4" />
                  )}
                  {t('indieBookForm.upload')}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Lending Settings - Only for approved/published books */}
      {!isNew && ebook?.submission_status === 'approved' && (
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700 space-y-4">
          <button
            type="button"
            onClick={() => setShowLendingSettings(!showLendingSettings)}
            className="flex items-center justify-between w-full"
          >
            <h2 className="font-serif font-bold text-lg text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
              <Settings className="w-5 h-5" />
              {t('indieBookForm.lendingSettings')}
            </h2>
            <span className="text-lsc-dark/70 dark:text-lsc-cream/70">
              {showLendingSettings ? '−' : '+'}
            </span>
          </button>

          {showLendingSettings && (
            <div className="space-y-4 pt-4 border-t border-lsc-border dark:border-earth-500">
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="lending-enabled"
                  checked={lendingEnabled}
                  onChange={(e) => setLendingEnabled(e.target.checked)}
                  className="rounded"
                />
                <label htmlFor="lending-enabled" className="text-lsc-dark dark:text-lsc-cream">
                  {t('indieBookForm.enableLending')}
                </label>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="copies" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    {t('indieBookForm.totalCopiesAvailable')}
                  </label>
                  <input
                    type="number"
                    id="copies"
                    value={totalCopies}
                    onChange={(e) => setTotalCopies(Number(e.target.value))}
                    min={1}
                    max={100}
                    className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-500 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                  />
                  <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                    {t('indieBookForm.moreCopiesHelp')}
                  </p>
                </div>

                <div>
                  <label htmlFor="borrow-days" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    {t('indieBookForm.borrowDuration')}
                  </label>
                  <input
                    type="number"
                    id="borrow-days"
                    value={borrowDays}
                    onChange={(e) => setBorrowDays(Number(e.target.value))}
                    min={1}
                    max={60}
                    className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-500 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleSaveLending}
                  disabled={lendingMutation.isPending}
                  className="px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 disabled:opacity-50 flex items-center gap-2"
                >
                  {lendingMutation.isPending ? (
                    <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  {t('indieBookForm.saveLendingSettings')}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Submit for Review Button */}
      {canSubmit && (
        <div className="bg-lsc-cream dark:bg-earth-800 rounded-xl p-6 border border-lsc-orange/30">
          <h3 className="font-serif font-bold text-lg text-lsc-dark dark:text-lsc-cream mb-2">
            {t('indieBookForm.readyToShare')}
          </h3>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
            {t('indieBookForm.submitDescription')}
          </p>
          <button
            type="button"
            onClick={handleSubmitForReview}
            disabled={submitMutation.isPending || hasUnsavedChanges}
            className="px-6 py-3 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 disabled:opacity-50 flex items-center gap-2"
          >
            {submitMutation.isPending ? (
              <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            {t('indieBookForm.submitForReview')}
          </button>
          {hasUnsavedChanges && (
            <p className="text-xs text-amber-600 mt-2">
              {t('indieBookForm.saveBeforeSubmitting')}
            </p>
          )}
        </div>
      )}

      {/* Draft Restoration Dialog */}
      {showDraftDialog && autoSave.state.pendingDraft && (
        <DraftRestorationDialog
          draft={autoSave.state.pendingDraft}
          onRestore={handleRestoreDraft}
          onDiscard={handleDiscardDraft}
        />
      )}

      {/* Conflict Resolution Dialog */}
      {showConflictDialog && autoSave.state.conflictDraft && (
        <ConflictResolutionDialog
          localDraft={autoSave.state.conflictDraft}
          onUseLocal={handleUseLocalVersion}
          onUseServer={handleUseServerVersion}
        />
      )}
    </div>
  )
}
