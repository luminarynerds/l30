import React from 'react'
import { Upload, CheckCircle, FileText, Loader2 } from 'lucide-react'
import { useTranslation } from '@/i18n'
import type { EbookFormat } from '@/api/indie-api'

interface FileUploadCardProps {
  selectedFile: File | null
  fileInfo: { format: EbookFormat; size: number; wordCount?: number } | null
  onFileSelect: (e: React.ChangeEvent<HTMLInputElement>) => void
  onUpload: () => void
  isUploading: boolean
}

export default function FileUploadCard({
  selectedFile,
  fileInfo,
  onFileSelect,
  onUpload,
  isUploading,
}: FileUploadCardProps): React.ReactElement {
  const { t } = useTranslation()

  return (
    <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700 space-y-4">
      <h2 className="font-serif font-bold text-lg text-brand-dark dark:text-brand-cream">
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
        <div className="text-center py-8 border-2 border-dashed border-brand-border dark:border-earth-500 rounded-lg">
          <Upload className="w-12 h-12 mx-auto mb-4 text-brand-dark/30 dark:text-brand-cream/30" />
          <p className="text-brand-dark dark:text-brand-cream mb-2">
            {t('indieBookForm.noFileUploaded')}
          </p>
          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
            {t('indieBookForm.uploadInstructions')}
          </p>
        </div>
      )}

      <div className="flex items-center gap-4">
        <input
          type="file"
          id="file-upload"
          accept=".pdf,.epub,.mobi,.azw3"
          onChange={onFileSelect}
          className="hidden"
        />
        <label
          htmlFor="file-upload"
          className="px-4 py-2 bg-brand-cream dark:bg-earth-600 text-brand-dark dark:text-brand-cream rounded-lg cursor-pointer hover:bg-brand-cream/80 flex items-center gap-2"
        >
          <FileText className="w-4 h-4" />
          {fileInfo ? t('indieBookForm.replaceFile') : t('indieBookForm.chooseFile')}
        </label>
        {selectedFile && (
          <>
            <span className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
              {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
            </span>
            <button
              type="button"
              onClick={onUpload}
              disabled={isUploading}
              className="px-4 py-2 bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90 disabled:opacity-50 flex items-center gap-2"
            >
              {isUploading ? (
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
  )
}
