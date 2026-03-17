/**
 * Indie Audiobook Form Page
 * Two-step form for authors to upload audiobooks
 */

import React, { useState } from 'react'
import { Loader2, AlertCircle, Upload, CheckCircle } from 'lucide-react'
import { useMutation } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import api from '@/api/api'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useTranslation } from '@/i18n'

type FormStep = 'metadata' | 'file' | 'success'
type ContentRating = 'general' | 'teen' | 'mature'

interface AudiobookFormData {
  title: string
  description: string
  narrator_name: string
  genre: string
  language: string
  content_rating: ContentRating
  content_warnings: string[]
  total_copies: number
  borrow_duration_days: number
}

const DEFAULT_FORM_DATA: AudiobookFormData = {
  title: '',
  description: '',
  narrator_name: '',
  genre: 'Fiction',
  language: 'en',
  content_rating: 'general',
  content_warnings: [],
  total_copies: 5,
  borrow_duration_days: 21,
}

export function IndieAudiobookFormPage() {
  const { t } = useTranslation()
  const [step, setStep] = useState<FormStep>('metadata')
  const [formData, setFormData] = useState<AudiobookFormData>(DEFAULT_FORM_DATA)
  const [audioFile, setAudioFile] = useState<File | null>(null)
  const [coverImage, setCoverImage] = useState<File | null>(null)
  const [audiobookId, setAudiobookId] = useState<number | null>(null)
  const [newWarning, setNewWarning] = useState('')

  // Create audiobook metadata
  const createMutation = useMutation({
    mutationFn: async (data: AudiobookFormData) => {
      return api.post('/api/v1/indie/audiobooks', {
        title: data.title,
        description: data.description,
        narrator_name: data.narrator_name || null,
        genre: data.genre,
        language: data.language,
        content_rating: data.content_rating,
        content_warnings: data.content_warnings,
        total_copies: data.total_copies,
        borrow_duration_days: data.borrow_duration_days,
      })
    },
    onSuccess: (response) => {
      setAudiobookId(response.id)
      setStep('file')
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to create audiobook')
    },
  })

  // Upload audio file
  const uploadFileMutation = useMutation({
    mutationFn: async (data: { file: File; coverId?: number }) => {
      const formDataObj = new FormData()
      formDataObj.append('file', data.file)
      if (audiobookId) {
        formDataObj.append('audiobook_id', audiobookId.toString())
      }
      return api.post('/api/v1/indie/audiobooks/upload', formDataObj, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      })
    },
    onSuccess: () => {
      toast.success('Audiobook uploaded successfully!')
      setStep('success')
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to upload audio file')
    },
  })

  const handleMetadataChange = (field: keyof AudiobookFormData, value: any) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }))
  }

  const addWarning = () => {
    if (newWarning.trim()) {
      setFormData((prev) => ({
        ...prev,
        content_warnings: [...prev.content_warnings, newWarning.trim()],
      }))
      setNewWarning('')
    }
  }

  const removeWarning = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      content_warnings: prev.content_warnings.filter((_, i) => i !== index),
    }))
  }

  const handleMetadataSubmit = () => {
    if (!formData.title.trim()) {
      toast.error('Title is required')
      return
    }
    if (!formData.description.trim()) {
      toast.error('Description is required')
      return
    }
    createMutation.mutate(formData)
  }

  const handleFileSubmit = () => {
    if (!audioFile) {
      toast.error(t('indieAudiobookForm.pleaseSelectAnAudioFile'))
      return
    }
    const maxSize = 500 * 1024 * 1024 // 500MB
    if (audioFile.size > maxSize) {
      toast.error(t('indieAudiobookForm.fileSizeMustBeLess'))
      return
    }
    const validFormats = ['audio/mpeg', 'audio/mp4', 'audio/aac', 'audio/ogg', 'audio/flac']
    if (!validFormats.includes(audioFile.type)) {
      toast.error(t('indieAudiobookForm.invalidAudioFormatSupportedMp'))
      return
    }
    uploadFileMutation.mutate({ file: audioFile })
  }

  return (
    <div className="min-h-screen bg-brand-white dark:bg-brand-dark">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-brand-dark dark:text-brand-cream mb-2">
            Upload Audiobook
          </h1>
          <p className="text-brand-dark/60 dark:text-brand-cream/70">
            Share your audiobook with our community
          </p>
        </div>

        {/* Progress Steps */}
        <div className="mb-8 flex items-center gap-4">
          <div
            className={`flex items-center justify-center w-10 h-10 rounded-full font-semibold ${
              ['metadata', 'file', 'success'].indexOf(step) >= 0
                ? 'bg-brand-accent text-white'
                : 'bg-brand-dark/10 dark:bg-earth-700 text-brand-dark/60 dark:text-brand-cream/70'
            }`}
          >
            1
          </div>
          <div className="flex-1 h-1 bg-brand-dark/10 dark:bg-earth-700" />
          <div
            className={`flex items-center justify-center w-10 h-10 rounded-full font-semibold ${
              ['file', 'success'].indexOf(step) >= 0
                ? 'bg-brand-accent text-white'
                : 'bg-brand-dark/10 dark:bg-earth-700 text-brand-dark/60 dark:text-brand-cream/70'
            }`}
          >
            2
          </div>
          <div className="flex-1 h-1 bg-brand-dark/10 dark:bg-earth-700" />
          <div
            className={`flex items-center justify-center w-10 h-10 rounded-full font-semibold ${
              step === 'success'
                ? 'bg-brand-accent text-white'
                : 'bg-brand-dark/10 dark:bg-earth-700 text-brand-dark/60 dark:text-brand-cream/70'
            }`}
          >
            3
          </div>
        </div>

        {/* Step 1: Metadata */}
        {step === 'metadata' && (
          <Card>
            <CardHeader>
              <CardTitle>Step 1: Audiobook Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Title */}
              <div>
                <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
                  Title *
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => handleMetadataChange('title', e.target.value)}
                  placeholder="Enter audiobook title"
                  className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-brand-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream placeholder-earth-500 dark:placeholder-earth-500 focus:outline-none focus:ring-2 focus:ring-brand-accent"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
                  Description *
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => handleMetadataChange('description', e.target.value)}
                  placeholder="Describe your audiobook"
                  maxLength={1000}
                  className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-brand-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream placeholder-earth-500 dark:placeholder-earth-500 focus:outline-none focus:ring-2 focus:ring-brand-accent resize-none h-32"
                />
                <div className="text-xs text-brand-dark/60 dark:text-brand-cream/70 mt-1">
                  {formData.description.length} / 1000
                </div>
              </div>

              {/* Narrator */}
              <div>
                <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
                  Narrator Name
                </label>
                <input
                  type="text"
                  value={formData.narrator_name}
                  onChange={(e) => handleMetadataChange('narrator_name', e.target.value)}
                  placeholder={t('indieAudiobookForm.professionalVoiceActorName')}
                  className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-brand-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream placeholder-earth-500 dark:placeholder-earth-500 focus:outline-none focus:ring-2 focus:ring-brand-accent"
                />
              </div>

              {/* Genre and Language */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
                    Genre
                  </label>
                  <input
                    type="text"
                    value={formData.genre}
                    onChange={(e) => handleMetadataChange('genre', e.target.value)}
                    placeholder="Fiction, Non-fiction, etc."
                    className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-brand-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream placeholder-earth-500 dark:placeholder-earth-500 focus:outline-none focus:ring-2 focus:ring-brand-accent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
                    Language
                  </label>
                  <select
                    value={formData.language}
                    onChange={(e) => handleMetadataChange('language', e.target.value)}
                    className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-brand-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream focus:outline-none focus:ring-2 focus:ring-brand-accent"
                  >
                    <option value="en">English</option>
                    <option value="es">Spanish</option>
                    <option value="fr">French</option>
                    <option value="de">German</option>
                    <option value="it">Italian</option>
                  </select>
                </div>
              </div>

              {/* Content Rating */}
              <div>
                <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
                  Content Rating
                </label>
                <select
                  value={formData.content_rating}
                  onChange={(e) => handleMetadataChange('content_rating', e.target.value)}
                  className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-brand-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream focus:outline-none focus:ring-2 focus:ring-brand-accent"
                >
                  <option value="general">General (All ages)</option>
                  <option value="teen">Teen (13+)</option>
                  <option value="mature">Mature (18+)</option>
                </select>
              </div>

              {/* Content Warnings */}
              <div>
                <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
                  Content Warnings
                </label>
                <div className="flex gap-2 mb-3">
                  <input
                    type="text"
                    value={newWarning}
                    onChange={(e) => setNewWarning(e.target.value)}
                    placeholder="e.g., Violence, Adult language"
                    className="flex-1 px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-brand-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream placeholder-earth-500 dark:placeholder-earth-500 focus:outline-none focus:ring-2 focus:ring-brand-accent"
                  />
                  <Button
                    onClick={addWarning}
                    variant="outline"
                    className="px-4"
                  >
                    Add
                  </Button>
                </div>
                {formData.content_warnings.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {formData.content_warnings.map((warning, idx) => (
                      <button
                        key={idx}
                        onClick={() => removeWarning(idx)}
                        className="inline-flex items-center gap-2 px-3 py-1 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-200 text-sm rounded-full hover:bg-yellow-200 dark:hover:bg-yellow-900/50 transition-colors"
                      >
                        {warning}
                        <span className="text-base leading-none">×</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Lending Config */}
              <div className="grid grid-cols-2 gap-4 p-4 bg-brand-cream dark:bg-earth-800 rounded-lg border border-brand-border dark:border-earth-700">
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
                    Total Copies
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={formData.total_copies}
                    onChange={(e) => handleMetadataChange('total_copies', parseInt(e.target.value))}
                    className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-brand-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream focus:outline-none focus:ring-2 focus:ring-brand-accent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
                    Borrow Period (days)
                  </label>
                  <input
                    type="number"
                    min="7"
                    max="90"
                    value={formData.borrow_duration_days}
                    onChange={(e) =>
                      handleMetadataChange('borrow_duration_days', parseInt(e.target.value))
                    }
                    className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-brand-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream focus:outline-none focus:ring-2 focus:ring-brand-accent"
                  />
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-6 border-t border-brand-border dark:border-earth-700">
                <a
                  href="/indie/dashboard"
                  className="flex-1 px-4 py-2 border border-brand-border dark:border-earth-700 rounded-lg text-center hover:bg-brand-cream dark:hover:bg-earth-800 transition-colors text-brand-dark dark:text-brand-cream"
                >
                  Cancel
                </a>
                <Button
                  onClick={handleMetadataSubmit}
                  disabled={createMutation.isPending}
                  className="flex-1 bg-brand-accent hover:bg-brand-accent/90 text-white"
                >
                  {createMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin mr-2 inline" />
                      Creating...
                    </>
                  ) : (
                    'Next: Upload Audio'
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 2: File Upload */}
        {step === 'file' && (
          <Card>
            <CardHeader>
              <CardTitle>{t('indieAudiobookForm.stepUploadAudioFile')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Audio File */}
              <div>
                <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-4">
                  Audio File (Max 500MB) *
                </label>
                <div className="border-2 border-dashed border-brand-accent/30 dark:border-brand-accent/20 rounded-lg p-8">
                  <div className="flex flex-col items-center gap-4">
                    <Upload className="w-12 h-12 text-brand-accent/60" />
                    <div className="text-center">
                      <p className="font-medium text-brand-dark dark:text-brand-cream">
                        {audioFile ? audioFile.name : 'Choose audio file or drag and drop'}
                      </p>
                      <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70 mt-1">
                        Supported: MP3, M4A, M4B, AAC, OGG, FLAC, Opus
                      </p>
                    </div>
                    <input
                      type="file"
                      accept="audio/mpeg,audio/mp4,audio/aac,audio/ogg,audio/flac,.m4b,.m4a,.mp3,.aac,.ogg,.flac,.opus"
                      onChange={(e) => setAudioFile(e.target.files?.[0] || null)}
                      className="hidden"
                      id="audio-input"
                    />
                    <Button
                      onClick={() => document.getElementById('audio-input')?.click()}
                      variant="outline"
                    >
                      Select File
                    </Button>
                  </div>
                </div>
              </div>

              {/* File Info */}
              {audioFile && (
                <div className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                  <div className="flex items-start gap-3">
                    <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 mt-0.5 flex-shrink-0" />
                    <div className="text-sm text-green-800 dark:text-green-200">
                      <p className="font-semibold">{audioFile.name}</p>
                      <p className="mt-1">
                        Size: {(audioFile.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3 pt-6 border-t border-brand-border dark:border-earth-700">
                <Button
                  onClick={() => setStep('metadata')}
                  variant="outline"
                  className="flex-1"
                >
                  Back
                </Button>
                <Button
                  onClick={handleFileSubmit}
                  disabled={uploadFileMutation.isPending}
                  className="flex-1 bg-brand-accent hover:bg-brand-accent/90 text-white"
                >
                  {uploadFileMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin mr-2 inline" />
                      Uploading...
                    </>
                  ) : (
                    'Complete Upload'
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 3: Success */}
        {step === 'success' && (
          <Card className="text-center">
            <CardContent className="py-12 space-y-6">
              <div className="flex justify-center">
                <CheckCircle className="w-16 h-16 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-brand-dark dark:text-brand-cream mb-2">
                  Upload Complete!
                </h2>
                <p className="text-brand-dark/60 dark:text-brand-cream/70">
                  Your audiobook has been uploaded successfully. It's now submitted for review.
                </p>
              </div>
              <div className="bg-brand-cream dark:bg-earth-800 p-4 rounded-lg border border-brand-border dark:border-earth-700">
                <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                  <strong>Next steps:</strong> Our team will review your audiobook for quality and
                  compliance. This typically takes 1-2 days. You'll be notified when it's approved.
                </p>
              </div>
              <div className="flex gap-3">
                <a
                  href="/indie/dashboard"
                  className="flex-1 px-6 py-3 border border-brand-border dark:border-earth-700 rounded-lg text-center hover:bg-brand-cream dark:hover:bg-earth-800 transition-colors font-medium text-brand-dark dark:text-brand-cream"
                >
                  Go to Dashboard
                </a>
                <Button
                  onClick={() => {
                    setStep('metadata')
                    setFormData(DEFAULT_FORM_DATA)
                    setAudioFile(null)
                    setAudiobookId(null)
                  }}
                  className="flex-1 bg-brand-accent hover:bg-brand-accent/90 text-white"
                >
                  Upload Another
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}

export default IndieAudiobookFormPage
