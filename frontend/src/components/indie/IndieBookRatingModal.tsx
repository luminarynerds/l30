import * as Sentry from "@sentry/browser"
import React, { useState } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '@/components/ui/Button';
import api from '@/api/api';
import { Star, AlertCircle, CheckCircle } from 'lucide-react';
import { API_BASE } from '@/api/types'
import { useTranslation } from '@/i18n'

interface IndieBookRatingModalProps {
  isOpen: boolean;
  onClose: () => void;
  ebookId: number;
  bookTitle: string;
  onSuccess?: () => void;
}

export const IndieBookRatingModal: React.FC<IndieBookRatingModalProps> = ({
  isOpen,
  onClose,
  ebookId,
  bookTitle,
  onSuccess,
}) => {
  const { t } = useTranslation()
  const [rating, setRating] = useState<number | null>(null);
  const [reviewText, setReviewText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleRating = (value: number) => {
    setRating(value);
  };

  const handleSubmit = async () => {
    if (rating === null) {
      setError('Please select a rating');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      await api.post(`${API_BASE}/indie/books/${ebookId}/rate`, {
        rating,
        review_text: reviewText || undefined,
      });

      setSuccess(true);
      onSuccess?.();

      // Close modal after 2 seconds
      setTimeout(() => {
        setRating(null);
        setReviewText('');
        setSuccess(false);
        onClose();
      }, 2000);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to submit rating';
      setError(errorMessage);
      if (import.meta.env.DEV) {
        Sentry.captureException(err instanceof Error ? err : new Error(String(err)));
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Rate This Book" size="md">
      <div className="space-y-6">
        <div>
          <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">{bookTitle}</h3>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
            Share your thoughts to help other readers discover great indie books
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="flex items-start gap-3 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 rounded-lg" role="alert">
            <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
          </div>
        )}

        {/* Success Message */}
        {success && (
          <div className="flex items-start gap-3 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-700 rounded-lg" role="status" aria-live="polite">
            <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-green-700 dark:text-green-300">
              Thank you! Your rating has been submitted.
            </p>
          </div>
        )}

        {/* Star Rating */}
        <div>
          <label className="block text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-3">
            Rate this book
          </label>
          <div className="flex gap-4">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                onClick={() => handleRating(value)}
                disabled={isLoading}
                className="focus:outline-none focus-visible:ring-2 focus-visible:ring-lsc-orange focus-visible:ring-offset-2 dark:focus-visible:ring-offset-earth-800 rounded"
                aria-label={`Rate ${value} stars`}
              >
                <Star
                  className={`w-10 h-10 transition-all ${
                    rating && value <= rating
                      ? 'fill-yellow-500 text-yellow-500'
                      : 'text-lsc-dark/40 dark:text-lsc-cream/70 hover:text-yellow-500'
                  } ${isLoading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                />
              </button>
            ))}
          </div>
          {rating && (
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-2">
              You rated this {rating} {rating === 1 ? 'star' : 'stars'}
            </p>
          )}
        </div>

        {/* Review Text */}
        <div>
          <label htmlFor="review-text" className="block text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
            Write a review (optional)
          </label>
          <textarea
            id="review-text"
            value={reviewText}
            onChange={(e) => setReviewText(e.target.value)}
            disabled={isLoading}
            placeholder={t('components.indie.indieBookRating.shareYourThoughtsAboutThis')}
            maxLength={5000}
            className="w-full px-4 py-3 rounded-lg border border-lsc-border dark:border-earth-700 bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream placeholder-earth-500 dark:placeholder-earth-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-lsc-orange focus-visible:ring-offset-2 dark:focus-visible:ring-offset-earth-800 disabled:opacity-50 disabled:cursor-not-allowed"
            rows={4}
          />
          <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/70 mt-2">
            {reviewText.length}/5000 characters
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 pt-4 border-t border-lsc-border dark:border-earth-700">
          <Button
            onClick={onClose}
            disabled={isLoading}
            variant="outline"
            className="flex-1"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={isLoading || rating === null}
            className="flex-1 bg-lsc-orange hover:bg-lsc-orange/90"
          >
            {isLoading ? 'Submitting...' : 'Submit Rating'}
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default IndieBookRatingModal;