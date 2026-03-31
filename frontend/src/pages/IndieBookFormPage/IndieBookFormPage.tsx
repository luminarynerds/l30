/**
 * Indie Ebook Form Page — Thin Orchestrator
 * Create or edit an ebook, upload files, and submit for review
 */
import React from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, AlertCircle, Loader2, ArrowLeft, Info } from 'lucide-react'
import { useTranslation } from '@/i18n'
import { useIndieBookForm } from './useIndieBookForm'
import AutoSaveIndicator from './AutoSaveIndicator'
import DraftRestorationDialog from './DraftRestorationDialog'
import ConflictResolutionDialog from './ConflictResolutionDialog'
import BookDetailsForm from './BookDetailsForm'
import FileUploadCard from './FileUploadCard'
import CoverUploadCard from './CoverUploadCard'
import LendingSettingsCard from './LendingSettingsCard'
import SubmitForReviewCard from './SubmitForReviewCard'

export default function IndieBookFormPage(): React.ReactElement {
  const { t } = useTranslation()
  const form = useIndieBookForm()

  // Not logged in
  if (!form.user) {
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
  if (form.profileLoading || (!form.isNew && form.ebookLoading)) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
      </div>
    )
  }

  // Not an author
  if (!form.profile) {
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
  if (form.profile.verification_status !== 'verified') {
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
  if (!form.isNew && form.ebookError) {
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
            {form.isNew ? t('indieBookForm.addNewBook') : t('indieBookForm.editBook')}
          </h1>
          {!form.isNew && form.ebook && (
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              {t('indieBookForm.statusLabel', { status: form.ebook.submission_status.replace('_', ' ') })}
            </p>
          )}
        </div>
        {/* Auto-save status indicator */}
        {form.canAutoSave && (
          <AutoSaveIndicator
            lastSaved={form.autoSave.state.lastSaved}
            isSaving={form.autoSave.state.isSaving}
            error={form.autoSave.state.error}
            onSaveNow={form.autoSave.saveNow}
          />
        )}
      </div>

      {/* Can't edit warning */}
      {!form.canEdit && (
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
      {form.ebook?.submission_status === 'revision_requested' && form.ebook.staff_review_notes && (
        <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-4">
          <h3 className="font-semibold text-amber-800 dark:text-amber-200 mb-2 flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            {t('indieBookForm.revisionRequested')}
          </h3>
          <p className="text-sm text-amber-700 dark:text-amber-300">
            {form.ebook.staff_review_notes}
          </p>
        </div>
      )}

      {/* Main Form */}
      <BookDetailsForm
        title={form.title}
        setTitle={form.setTitle}
        description={form.description}
        setDescription={form.setDescription}
        genre={form.genre}
        setGenre={form.setGenre}
        subjects={form.subjects}
        setSubjects={form.setSubjects}
        subjectInput={form.subjectInput}
        setSubjectInput={form.setSubjectInput}
        language={form.language}
        setLanguage={form.setLanguage}
        isbn={form.isbn}
        setIsbn={form.setIsbn}
        publicationYear={form.publicationYear}
        setPublicationYear={form.setPublicationYear}
        contentRating={form.contentRating}
        setContentRating={form.setContentRating}
        contentWarnings={form.contentWarnings}
        coverUrl={form.coverUrl}
        setCoverUrl={form.setCoverUrl}
        purchaseUrl={form.purchaseUrl}
        setPurchaseUrl={form.setPurchaseUrl}
        canEdit={!!form.canEdit}
        isNew={form.isNew}
        isSaving={form.isSaving}
        onSave={form.handleSave}
        addSubject={form.addSubject}
        toggleWarning={form.toggleWarning}
      />

      {/* File Upload Section - Only show after book is created */}
      {!form.isNew && form.canEdit && (
        <FileUploadCard
          selectedFile={form.selectedFile}
          fileInfo={form.fileInfo}
          onFileSelect={form.handleFileSelect}
          onUpload={form.handleUpload}
          isUploading={form.isUploading}
        />
      )}

      {/* Cover Image Upload - Only show after book is created */}
      {!form.isNew && form.canEdit && (
        <CoverUploadCard
          currentCoverUrl={form.coverUrl || null}
          selectedCover={form.selectedCover}
          onCoverSelect={form.setSelectedCover}
          onCoverClear={() => form.setSelectedCover(null)}
          onUpload={form.handleCoverUpload}
          isUploading={form.isCoverUploading}
        />
      )}

      {/* Lending Settings - Only for approved/published books */}
      {!form.isNew && form.ebook?.submission_status === 'approved' && (
        <LendingSettingsCard
          lendingEnabled={form.lendingEnabled}
          setLendingEnabled={form.setLendingEnabled}
          totalCopies={form.totalCopies}
          setTotalCopies={form.setTotalCopies}
          borrowDays={form.borrowDays}
          setBorrowDays={form.setBorrowDays}
          showLendingSettings={form.showLendingSettings}
          setShowLendingSettings={form.setShowLendingSettings}
          onSave={form.handleSaveLending}
          isSaving={form.isLendingSaving}
        />
      )}

      {/* Submit for Review */}
      {form.canSubmit && (
        <SubmitForReviewCard
          onSubmit={form.handleSubmitForReview}
          isSubmitting={form.isSubmitting}
          hasUnsavedChanges={form.hasUnsavedChanges}
        />
      )}

      {/* Draft Restoration Dialog */}
      {form.showDraftDialog && form.autoSave.state.pendingDraft && (
        <DraftRestorationDialog
          draft={form.autoSave.state.pendingDraft}
          onRestore={form.handleRestoreDraft}
          onDiscard={form.handleDiscardDraft}
        />
      )}

      {/* Conflict Resolution Dialog */}
      {form.showConflictDialog && form.autoSave.state.conflictDraft && (
        <ConflictResolutionDialog
          localDraft={form.autoSave.state.conflictDraft}
          onUseLocal={form.handleUseLocalVersion}
          onUseServer={form.handleUseServerVersion}
        />
      )}
    </div>
  )
}
