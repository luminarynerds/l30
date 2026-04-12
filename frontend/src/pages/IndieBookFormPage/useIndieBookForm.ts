import { useState, useEffect, useCallback, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useParams, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useAuth } from '@/contexts/AuthContext'
import { useAutoSave, type BookDraftData } from '@/hooks/useAutoSaveIndieDraft'
import {
  getMyAuthorProfile,
  getMyEbook,
  createEbook,
  updateMyEbook,
  uploadEbookFile,
  uploadEbookCover,
  submitEbookForReview,
  updateEbookLending,
  type ContentRating,
  type EbookSubmissionStatus,
  type EbookFormat,
} from '@/api/indie-api'
import { useTranslation } from '@/i18n'
import { clean } from '@/lib/utils'

const STATUS_CAN_EDIT: EbookSubmissionStatus[] = ['draft', 'returned', 'declined']
const STATUS_CAN_SUBMIT: EbookSubmissionStatus[] = ['draft', 'returned']

export function useIndieBookForm() {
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

  // Cover upload state
  const [selectedCover, setSelectedCover] = useState<File | null>(null)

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
  const canAutoSave = isNew || (ebook && ['draft', 'returned'].includes(ebook.submission_status))

  // Update ebook mutation (declared before autoSave since it's used in the callback)
  const updateMutation = useMutation({
    mutationFn: (data: Parameters<typeof updateMyEbook>[1]) => updateMyEbook(Number(id), data),
    onSuccess: () => {
      toast.success(t('indieBookForm.changesSaved'))
      queryClient.invalidateQueries({ queryKey: ['my-ebook', id] })
      queryClient.invalidateQueries({ queryKey: ['my-ebooks'] })
      setHasUnsavedChanges(false)
    },
    onError: (err: unknown) => {
      toast.error((err as Error).message || t('indieBookForm.failedToSaveChanges'))
    },
  })

  // Auto-save hook
  const autoSave = useAutoSave(autoSaveData, {
    ebookId: isNew ? null : (id || null),
    enabled: !!user && !!profile && !!canAutoSave,
    serverUpdatedAt: ebook?.updated_at || null,
    onAutoSaveToServer: useCallback(() => {
      // Only auto-save to server for existing drafts
      // Skip if a mutation is already in flight to prevent overwriting
      if (!isNew && ebook?.submission_status === 'draft' && title.trim() && description.trim() && !updateMutation.isPending) {
        updateMutation.mutate(clean({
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
        }))
      }
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
  // eslint-disable-next-line react-hooks/exhaustive-deps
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
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoSave])

  // Handle conflict resolution - use server version
  const handleUseServerVersion = useCallback(() => {
    autoSave.dismissConflict(false)
    setShowConflictDialog(false)
    toast.success(t('indieBookForm.usingServerVersion'))
  // eslint-disable-next-line react-hooks/exhaustive-deps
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
      toast.error((err as Error).message || t('indieBookForm.failedToCreateBook'))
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
      toast.error((err as Error).message || t('indieBookForm.failedToUploadFile'))
    },
  })

  // Cover upload mutation
  const coverUploadMutation = useMutation({
    mutationFn: (file: File) => uploadEbookCover(Number(id), file),
    onSuccess: (result) => {
      toast.success('Cover image uploaded')
      setCoverUrl(result.cover_url)
      setSelectedCover(null)
      queryClient.invalidateQueries({ queryKey: ['my-ebook', id] })
    },
    onError: (err: unknown) => {
      toast.error((err as Error).message || 'Failed to upload cover')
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
      toast.error((err as Error).message || t('indieBookForm.failedToSubmitForReview'))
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
      toast.error((err as Error).message || t('indieBookForm.failedToUpdateLending'))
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
  // eslint-disable-next-line react-hooks/exhaustive-deps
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

  // Handle cover upload
  const handleCoverUpload = () => {
    if (selectedCover) {
      coverUploadMutation.mutate(selectedCover)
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

  const canEdit = isNew || (ebook && STATUS_CAN_EDIT.includes(ebook.submission_status))
  const canSubmit = !isNew && ebook && STATUS_CAN_SUBMIT.includes(ebook.submission_status) && fileInfo

  return {
    // Route/auth
    user,
    isNew,
    ebook,
    profile,
    profileLoading,
    ebookLoading,
    ebookError,

    // Form fields
    title, setTitle,
    description, setDescription,
    genre, setGenre,
    subjects, setSubjects,
    subjectInput, setSubjectInput,
    language, setLanguage,
    isbn, setIsbn,
    publicationYear, setPublicationYear,
    contentRating, setContentRating,
    contentWarnings,
    coverUrl, setCoverUrl,
    purchaseUrl, setPurchaseUrl,

    // Lending settings
    lendingEnabled, setLendingEnabled,
    totalCopies, setTotalCopies,
    borrowDays, setBorrowDays,
    showLendingSettings, setShowLendingSettings,

    // File upload
    selectedFile,
    fileInfo,
    handleFileSelect,

    // Cover upload
    selectedCover,
    setSelectedCover,
    handleCoverUpload,
    isCoverUploading: coverUploadMutation.isPending,

    // Derived state
    canEdit,
    canSubmit,
    canAutoSave,
    hasUnsavedChanges,

    // Mutations pending state
    isSaving: createMutation.isPending || updateMutation.isPending,
    isUploading: uploadMutation.isPending,
    isSubmitting: submitMutation.isPending,
    isLendingSaving: lendingMutation.isPending,

    // Handlers
    handleSave,
    handleUpload,
    handleSubmitForReview,
    handleSaveLending,
    addSubject,
    toggleWarning,

    // Auto-save / dialogs
    autoSave,
    showDraftDialog,
    showConflictDialog,
    handleRestoreDraft,
    handleDiscardDraft,
    handleUseLocalVersion,
    handleUseServerVersion,
  }
}
