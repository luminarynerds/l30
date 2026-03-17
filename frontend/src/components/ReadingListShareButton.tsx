import * as Sentry from "@sentry/browser"
import React, { useState, useEffect, useRef } from 'react';
import { SUCCESS_FEEDBACK_DURATION_MS } from '@/constants/timeouts';
import { API_BASE } from '@/api/types';
import {
  Copy as CopyIcon,
  Share as ShareIcon,
  X as XIcon,
  Loader2,
  AlertTriangle,
  CheckCircle,
  Info,
} from 'lucide-react';
import { trackShare } from '@/api/share-service';

interface ReadingListShareButtonProps {
  listId: number;
  listName: string;
  isPublic: boolean;
  onShareTokenGenerated?: (token: string, url: string) => void;
}

export const ReadingListShareButton: React.FC<ReadingListShareButtonProps> = ({
  listId,
  listName,
  isPublic,
  onShareTokenGenerated,
}) => {
  const [openDialog, setOpenDialog] = useState(false);
  const [shareToken, setShareToken] = useState<string | null>(null);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [showTooltip, setShowTooltip] = useState(false);

  const dialogRef = useRef<HTMLDivElement>(null);

  const handleOpenDialog = () => {
    setOpenDialog(true);
    setError(null);
    setCopied(false);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
  };

  // Trap focus inside dialog and handle Escape
  useEffect(() => {
    if (!openDialog) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleCloseDialog();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [openDialog]);

  const generateShareToken = async () => {
    if (!isPublic) {
      setError('This list must be public to generate a share token.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(
        `${API_BASE}/lists/${listId}/share/generate-token`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.detail || 'Failed to generate share token'
        );
      }

      const data = await response.json();
      setShareToken(data.share_token);
      setShareUrl(data.share_url);

      // Callback for parent component
      if (onShareTokenGenerated) {
        onShareTokenGenerated(data.share_token, data.share_url);
      }
    } catch (_err) {
      const errorMessage =
        _err instanceof Error ? _err.message : 'Failed to generate share token';
      setError(errorMessage);
      Sentry.captureException(_err instanceof Error ? _err : new Error(String(_err)));
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = async () => {
    if (!shareUrl) return;

    try {
      // Create full URL
      const fullUrl = `${window.location.origin}${shareUrl}`;

      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);

      // Track the share event for analytics
      trackShare('reading_list', listId, 'copy_link').catch(() => {
        // Non-blocking — don't prevent sharing if tracking fails
      });

      // Reset copied indicator after feedback duration
      setTimeout(() => setCopied(false), SUCCESS_FEEDBACK_DURATION_MS);
    } catch (_err) {
      Sentry.captureException(_err instanceof Error ? _err : new Error(String(_err)));
      setError('Failed to copy to clipboard');
    }
  };

  // Disable button if list is not public
  const isDisabled = !isPublic;

  const tooltipText = isDisabled
    ? 'Make the list public to enable sharing'
    : 'Generate a public share link';

  return (
    <>
      {/* Share Button with Tooltip */}
      <div
        className="relative inline-block"
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
        onFocus={() => setShowTooltip(true)}
        onBlur={() => setShowTooltip(false)}
      >
        {showTooltip && (
          <div
            role="tooltip"
            className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-1.5 text-xs font-medium text-white bg-earth-700 dark:bg-earth-900 rounded-md shadow-soft-md whitespace-nowrap z-10 pointer-events-none"
          >
            {tooltipText}
            <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-px border-4 border-transparent border-t-earth-700 dark:border-t-earth-900" />
          </div>
        )}
        <button
          type="button"
          onClick={handleOpenDialog}
          disabled={isDisabled}
          className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium border border-earth-300 dark:border-earth-600 rounded-lg text-earth-700 dark:text-earth-200 bg-white dark:bg-earth-800 hover:bg-earth-50 dark:hover:bg-earth-700 focus-ring transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <ShareIcon size={18} aria-hidden="true" />
          Share
        </button>
      </div>

      {/* Dialog Overlay */}
      {openDialog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="share-dialog-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) handleCloseDialog();
          }}
        >
          <div
            ref={dialogRef}
            className="w-full max-w-lg bg-white dark:bg-earth-800 rounded-xl shadow-soft-xl animate-scale-in"
          >
            {/* Dialog Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-earth-200 dark:border-earth-700">
              <h2
                id="share-dialog-title"
                className="text-lg font-bold text-earth-700 dark:text-brand-cream"
              >
                Share Reading List: {listName}
              </h2>
              <button
                type="button"
                onClick={handleCloseDialog}
                className="p-1.5 rounded-lg text-earth-500 dark:text-earth-400 hover:bg-earth-100 dark:hover:bg-earth-700 focus-ring transition-colors"
                aria-label="Close dialog"
              >
                <XIcon size={20} aria-hidden="true" />
              </button>
            </div>

            {/* Dialog Content */}
            <div className="px-6 py-5 space-y-4">
              {/* Warning: list not public */}
              {!isPublic && (
                <div className="flex items-start gap-3 p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
                  <AlertTriangle size={18} className="text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="text-sm text-amber-800 dark:text-amber-200">
                    This list is not public yet. Make it public to generate a share link.
                  </p>
                </div>
              )}

              {/* Error alert */}
              {error && (
                <div className="flex items-start gap-3 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                  <AlertTriangle size={18} className="text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="text-sm text-red-800 dark:text-red-200">{error}</p>
                </div>
              )}

              {/* Share URL and Token (after generation) */}
              {shareToken && shareUrl ? (
                <div className="space-y-4">
                  {/* Success alert */}
                  <div className="flex items-start gap-3 p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                    <CheckCircle size={18} className="text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
                    <p className="text-sm text-green-800 dark:text-green-200">
                      Share link generated successfully!
                    </p>
                  </div>

                  {/* Share URL field */}
                  <div>
                    <label
                      htmlFor="share-url"
                      className="block text-sm font-medium text-earth-600 dark:text-earth-300 mb-1.5"
                    >
                      Share URL
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        id="share-url"
                        type="text"
                        readOnly
                        value={`${window.location.origin}${shareUrl}`}
                        className="flex-1 px-3 py-2 text-sm bg-earth-50 dark:bg-earth-900 border border-earth-300 dark:border-earth-600 rounded-lg text-earth-700 dark:text-earth-200 focus-ring select-all"
                        onClick={(e) => (e.target as HTMLInputElement).select()}
                      />
                      <div className="relative">
                        <button
                          type="button"
                          onClick={copyToClipboard}
                          className={`p-2 rounded-lg transition-colors focus-ring ${
                            copied
                              ? 'text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/30'
                              : 'text-earth-500 dark:text-earth-400 hover:bg-earth-100 dark:hover:bg-earth-700'
                          }`}
                          aria-label={copied ? 'Copied!' : 'Copy to clipboard'}
                        >
                          {copied ? (
                            <CheckCircle size={18} aria-hidden="true" />
                          ) : (
                            <CopyIcon size={18} aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Share Token field */}
                  <div>
                    <label
                      htmlFor="share-token"
                      className="block text-sm font-medium text-earth-600 dark:text-earth-300 mb-1.5"
                    >
                      Share Token
                    </label>
                    <input
                      id="share-token"
                      type="text"
                      readOnly
                      value={shareToken}
                      className="w-full px-3 py-2 text-sm bg-earth-50 dark:bg-earth-900 border border-earth-300 dark:border-earth-600 rounded-lg text-earth-700 dark:text-earth-200 focus-ring"
                      onClick={(e) => (e.target as HTMLInputElement).select()}
                    />
                    <p className="mt-1 text-xs text-earth-500 dark:text-earth-400">
                      Share this token to give access to your reading list
                    </p>
                  </div>

                  {/* Info alert */}
                  <div className="flex items-start gap-3 p-3 bg-earth-50 dark:bg-earth-800/20 border border-earth-200 dark:border-earth-700 rounded-lg">
                    <Info size={18} className="text-brand-accent dark:text-brand-accent-light flex-shrink-0 mt-0.5" aria-hidden="true" />
                    <p className="text-sm text-earth-800 dark:text-brand-accent-light/80">
                      Anyone with this link can view your public reading list and its contents. They do not need to log in.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-3 p-3 bg-earth-50 dark:bg-earth-800/20 border border-earth-200 dark:border-earth-700 rounded-lg">
                  <Info size={18} className="text-brand-accent dark:text-brand-accent-light flex-shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="text-sm text-earth-800 dark:text-brand-accent-light/80">
                    Click "Generate Share Link" to create a public, shareable link for this reading list.
                  </p>
                </div>
              )}
            </div>

            {/* Dialog Footer */}
            <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-earth-200 dark:border-earth-700">
              <button
                type="button"
                onClick={handleCloseDialog}
                className="px-4 py-2 text-sm font-medium rounded-lg text-earth-700 dark:text-earth-200 hover:bg-earth-100 dark:hover:bg-earth-700 focus-ring transition-colors"
              >
                Close
              </button>
              {!shareToken && (
                <button
                  type="button"
                  onClick={generateShareToken}
                  disabled={loading || isDisabled}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg text-white bg-brand-accent hover:bg-brand-accent/90 dark:bg-brand-accent-light dark:text-earth-900 dark:hover:bg-brand-accent-light/90 focus-ring transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <>
                      <Loader2 size={18} className="animate-spin" aria-hidden="true" />
                      Generating...
                    </>
                  ) : (
                    'Generate Share Link'
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ReadingListShareButton;