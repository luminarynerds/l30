import React from 'react'
import { Save, Loader2, X, Plus } from 'lucide-react'
import { clsx } from '@/utils/helpers'
import { useTranslation } from '@/i18n'
import type { ContentRating } from '@/api/indie-api'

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

interface BookDetailsFormProps {
  title: string
  setTitle: (v: string) => void
  description: string
  setDescription: (v: string) => void
  genre: string
  setGenre: (v: string) => void
  subjects: string[]
  setSubjects: (v: string[]) => void
  subjectInput: string
  setSubjectInput: (v: string) => void
  language: string
  setLanguage: (v: string) => void
  isbn: string
  setIsbn: (v: string) => void
  publicationYear: number | ''
  setPublicationYear: (v: number | '') => void
  contentRating: ContentRating
  setContentRating: (v: ContentRating) => void
  contentWarnings: string[]
  coverUrl: string
  setCoverUrl: (v: string) => void
  purchaseUrl: string
  setPurchaseUrl: (v: string) => void
  canEdit: boolean
  isNew: boolean
  isSaving: boolean
  onSave: () => void
  addSubject: () => void
  toggleWarning: (warning: string) => void
}

export default function BookDetailsForm({
  title,
  setTitle,
  description,
  setDescription,
  genre,
  setGenre,
  subjects,
  setSubjects,
  subjectInput,
  setSubjectInput,
  language,
  setLanguage,
  isbn,
  setIsbn,
  publicationYear,
  setPublicationYear,
  contentRating,
  setContentRating,
  contentWarnings,
  coverUrl,
  setCoverUrl,
  purchaseUrl,
  setPurchaseUrl,
  canEdit,
  isNew,
  isSaving,
  onSave,
  addSubject,
  toggleWarning,
}: BookDetailsFormProps): React.ReactElement {
  const { t } = useTranslation()

  return (
    <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700 space-y-6">
      <h2 className="font-serif font-bold text-lg text-brand-dark dark:text-brand-cream">
        {t('indieBookForm.bookDetails')}
      </h2>

      {/* Title */}
      <div>
        <label htmlFor="title" className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
          {t('indieBookForm.titleLabel')} <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          id="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          disabled={!canEdit}
          maxLength={500}
          className="w-full px-4 py-2 rounded-lg border border-brand-border dark:border-earth-500 bg-brand-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent disabled:opacity-50"
          placeholder={t('indieBookForm.titlePlaceholder')}
        />
        <p className={clsx(
          "text-xs mt-1",
          title.length > 450 ? "text-amber-600" : "text-brand-dark/70 dark:text-brand-cream/70"
        )}>
          {t('indieBookForm.charactersCount', { count: title.length, max: 500 })}
        </p>
      </div>

      {/* Description */}
      <div>
        <label htmlFor="description" className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
          {t('indieBookForm.descriptionLabel')} <span className="text-red-500">*</span>
        </label>
        <textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          disabled={!canEdit}
          rows={4}
          maxLength={10000}
          className="w-full px-4 py-2 rounded-lg border border-brand-border dark:border-earth-500 bg-brand-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent disabled:opacity-50"
          placeholder={t('indieBookForm.tellPotentialReadersWhatYour')}
        />
        <div className="flex justify-between mt-1">
          <p className="text-xs text-brand-dark/70 dark:text-brand-cream/70">
            {t('indieBookForm.descriptionHelp')}
          </p>
          <p className={clsx(
            "text-xs",
            description.length > 9000 ? "text-amber-600" : "text-brand-dark/70 dark:text-brand-cream/70"
          )}>
            {description.length}/10000
          </p>
        </div>
      </div>

      {/* Genre */}
      <div>
        <label htmlFor="genre" className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
          {t('indieBookForm.genreLabel')}
        </label>
        <select
          id="genre"
          value={genre}
          onChange={(e) => setGenre(e.target.value)}
          disabled={!canEdit}
          className="w-full px-4 py-2 rounded-lg border border-brand-border dark:border-earth-500 bg-brand-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent disabled:opacity-50"
        >
          <option value="">{t('indieBookForm.selectGenre')}</option>
          {GENRE_KEYS.map(g => (
            <option key={g.value} value={g.value}>{t(`indieBookForm.${g.labelKey}`)}</option>
          ))}
        </select>
      </div>

      {/* Subjects/Tags */}
      <div>
        <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
          {t('indieBookForm.tagsLabel')}
        </label>
        <div className="flex gap-2 mb-2 flex-wrap">
          {subjects.map(subject => (
            <span
              key={subject}
              className="px-2 py-1 bg-brand-cream dark:bg-brand-surface rounded-full text-sm text-brand-dark dark:text-brand-cream flex items-center gap-1"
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
              className="flex-1 px-4 py-2 rounded-lg border border-brand-border dark:border-earth-500 bg-brand-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent"
            />
            <button
              type="button"
              onClick={addSubject}
              className="px-3 py-2 bg-brand-cream dark:bg-earth-600 rounded-lg hover:bg-brand-cream/80"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Content Rating */}
      <div>
        <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
          {t('indieBookForm.contentRatingLabel')} <span className="text-red-500">*</span>
        </label>
        <div className="space-y-2">
          {CONTENT_RATING_KEYS.map(rating => (
            <label
              key={rating.value}
              className={clsx(
                'flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors',
                contentRating === rating.value
                  ? 'border-brand-accent bg-brand-accent/5'
                  : 'border-brand-border dark:border-earth-500 hover:border-brand-accent/50',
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
                <p className="font-medium text-brand-dark dark:text-brand-cream">{t(`indieBookForm.${rating.labelKey}`)}</p>
                <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">{t(`indieBookForm.${rating.descKey}`)}</p>
              </div>
            </label>
          ))}
        </div>
      </div>

      {/* Content Warnings */}
      <div>
        <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
          {t('indieBookForm.contentWarningsLabel')}
        </label>
        <p className="text-xs text-brand-dark/70 dark:text-brand-cream/70 mb-3">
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
                  ? 'bg-brand-accent text-white'
                  : 'bg-brand-cream dark:bg-earth-600 text-brand-dark dark:text-brand-cream hover:bg-brand-accent/20',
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
          <label htmlFor="language" className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
            {t('indieBookForm.languageLabel')}
          </label>
          <select
            id="language"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            disabled={!canEdit}
            className="w-full px-4 py-2 rounded-lg border border-brand-border dark:border-earth-500 bg-brand-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent disabled:opacity-50"
          >
            <option value="en">{t('indieBookForm.langEnglish')}</option>
            <option value="es">{t('indieBookForm.langSpanish')}</option>
            <option value="fr">{t('indieBookForm.langFrench')}</option>
            <option value="de">{t('indieBookForm.langGerman')}</option>
            <option value="other">{t('indieBookForm.langOther')}</option>
          </select>
        </div>

        <div>
          <label htmlFor="year" className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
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
            className="w-full px-4 py-2 rounded-lg border border-brand-border dark:border-earth-500 bg-brand-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent disabled:opacity-50"
            placeholder={String(new Date().getFullYear())}
          />
        </div>

        <div>
          <label htmlFor="isbn" className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
            {t('indieBookForm.isbnLabel')}
          </label>
          <input
            type="text"
            id="isbn"
            value={isbn}
            onChange={(e) => setIsbn(e.target.value)}
            disabled={!canEdit}
            className="w-full px-4 py-2 rounded-lg border border-brand-border dark:border-earth-500 bg-brand-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent disabled:opacity-50"
            placeholder={t('indieBookForm.isbnPlaceholder')}
          />
        </div>

        <div>
          <label htmlFor="cover" className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
            {t('indieBookForm.coverImageUrlLabel')}
          </label>
          <input
            type="url"
            id="cover"
            value={coverUrl}
            onChange={(e) => setCoverUrl(e.target.value)}
            disabled={!canEdit}
            className="w-full px-4 py-2 rounded-lg border border-brand-border dark:border-earth-500 bg-brand-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent disabled:opacity-50"
            placeholder="https://..."
          />
        </div>

        <div>
          <label htmlFor="purchaseUrl" className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
            {t('indieBookForm.purchaseUrlLabel')}
          </label>
          <p className="text-xs text-brand-dark/60 dark:text-brand-cream/60 mb-1">
            {t('indieBookForm.purchaseUrlHelp')}
          </p>
          <input
            type="url"
            id="purchaseUrl"
            value={purchaseUrl}
            onChange={(e) => setPurchaseUrl(e.target.value)}
            disabled={!canEdit}
            className="w-full px-4 py-2 rounded-lg border border-brand-border dark:border-earth-500 bg-brand-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent disabled:opacity-50"
            placeholder="https://www.amazon.com/dp/..."
          />
        </div>
      </div>

      {/* Save Button */}
      {canEdit && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onSave}
            disabled={isSaving}
            className="px-6 py-2 bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90 disabled:opacity-50 flex items-center gap-2"
          >
            {isSaving ? (
              <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            {isNew ? t('indieBookForm.createBook') : t('indieBookForm.saveChanges')}
          </button>
        </div>
      )}
    </div>
  )
}
