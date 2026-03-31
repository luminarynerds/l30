import React, { useRef } from 'react'
import { ImagePlus, CheckCircle, Loader2, X } from 'lucide-react'

interface CoverUploadCardProps {
  currentCoverUrl: string | null
  selectedCover: File | null
  onCoverSelect: (file: File) => void
  onCoverClear: () => void
  onUpload: () => void
  isUploading: boolean
}

export default function CoverUploadCard({
  currentCoverUrl,
  selectedCover,
  onCoverSelect,
  onCoverClear,
  onUpload,
  isUploading,
}: CoverUploadCardProps): React.ReactElement {
  const inputRef = useRef<HTMLInputElement>(null)
  const previewUrl = selectedCover ? URL.createObjectURL(selectedCover) : currentCoverUrl

  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700 space-y-4">
      <h2 className="font-serif font-bold text-lg text-lsc-dark dark:text-lsc-cream">
        Cover Image
      </h2>

      <div className="flex gap-6 items-start">
        {/* Preview */}
        <div className="flex-shrink-0 w-32 h-44 bg-lsc-cream dark:bg-earth-700 rounded-lg overflow-hidden border border-lsc-border dark:border-earth-500 flex items-center justify-center">
          {previewUrl ? (
            <img src={previewUrl} alt="Cover preview" className="w-full h-full object-cover" />
          ) : (
            <ImagePlus className="w-10 h-10 text-lsc-dark/20 dark:text-lsc-cream/20" />
          )}
        </div>

        {/* Controls */}
        <div className="flex-1 space-y-3">
          {currentCoverUrl && !selectedCover && (
            <div className="flex items-center gap-2 text-sm text-green-700 dark:text-green-300">
              <CheckCircle className="w-4 h-4" />
              Cover image set
            </div>
          )}

          {selectedCover && (
            <div className="flex items-center gap-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              <span>{selectedCover.name} ({(selectedCover.size / 1024 / 1024).toFixed(2)} MB)</span>
              <button onClick={onCoverClear} className="text-lsc-dark/40 hover:text-lsc-dark dark:text-lsc-cream/60 dark:hover:text-lsc-cream">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) onCoverSelect(f)
            }}
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="px-4 py-2 bg-lsc-cream dark:bg-earth-600 text-lsc-dark dark:text-lsc-cream rounded-lg hover:bg-lsc-cream/80 flex items-center gap-2 text-sm"
            >
              <ImagePlus className="w-4 h-4" />
              {currentCoverUrl ? 'Replace cover' : 'Choose image'}
            </button>
            {selectedCover && (
              <button
                type="button"
                onClick={onUpload}
                disabled={isUploading}
                className="px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 disabled:opacity-50 flex items-center gap-2 text-sm"
              >
                {isUploading ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : null}
                Upload
              </button>
            )}
          </div>
          <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50">
            JPEG, PNG, WebP or GIF · Max 10MB
          </p>
        </div>
      </div>
    </div>
  )
}
