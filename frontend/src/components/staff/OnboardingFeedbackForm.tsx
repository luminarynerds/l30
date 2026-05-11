/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/Button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import toast from 'react-hot-toast';
import { onboardingApi } from '@/api/onboarding-api';
import type { FeedbackType } from '@/api/staff-api';
import { Loader2, MessageCircle, Star } from 'lucide-react';
import { useTranslation} from '@/i18n'

interface FeedbackItem {
  id: number
  feedback_type: string
  rating?: number
  comments?: string
  is_anonymous?: boolean
  submitted_at: string
  created_at?: string
}

interface SubmitFeedbackData {
  feedback_type: string
  rating: number
  comments: string
  is_anonymous: boolean
}

interface ApiError {
  response?: {
    data?: {
      detail?: string
    }
  }
  message?: string
}

interface OnboardingFeedbackFormProps {
  onboardingId: number;
  feedback: FeedbackItem[];
  availableTypes?: FeedbackType[];
  onSuccess?: () => void;
}

export const OnboardingFeedbackForm: React.FC<OnboardingFeedbackFormProps> = ({
  onboardingId,
  feedback,
  availableTypes = [],
  onSuccess,
}) => {
  const { t } = useTranslation()
  const [showForm, setShowForm] = useState(false);
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [formData, setFormData] = useState({
    feedback_type: 'general',
    rating: '3',
    comments: '',
  });

  const submitMutation = useMutation({
    mutationFn: (data: SubmitFeedbackData) =>
      onboardingApi.submitFeedback(onboardingId, data),
    onSuccess: () => {
      toast.success(t('components.staff.onboardingFeedbackForm.yourFeedbackHasBeenRecorded'));
      setFormData({
        feedback_type: 'general',
        rating: '3',
        comments: '',
      });
      setIsAnonymous(false);
      setShowForm(false);
      onSuccess?.();
    },
    onError: (error: ApiError) => {
      toast.error(error.response?.data?.detail || t('toast.staff.failedToSubmitFeedback'));
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.comments.trim()) {
      toast.error(t('components.staff.onboardingFeedbackForm.pleaseProvideFeedbackComments'));
      return;
    }

    submitMutation.mutate({
      feedback_type: formData.feedback_type,
      rating: parseInt(formData.rating),
      comments: formData.comments,
      is_anonymous: isAnonymous,
    });
  };

  const getRatingLabel = (rating: number) => {
    const labels = {
      1: 'Poor',
      2: 'Below Average',
      3: 'Average',
      4: 'Good',
      5: 'Excellent',
    };
    return labels[rating as keyof typeof labels] || 'Average';
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2">
          <MessageCircle className="w-5 h-5" />
          Feedback & Suggestions
        </CardTitle>
        <Button
          onClick={() => setShowForm(!showForm)}
          size="sm"
          variant={showForm ? 'secondary' : 'outline'}
        >
          {showForm ? 'Cancel' : 'Provide Feedback'}
        </Button>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Feedback Form */}
        {showForm && (
          <form onSubmit={handleSubmit} className="space-y-4 p-4 border rounded-lg bg-earth-50 dark:bg-earth-900">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="feedback_type" className="font-semibold">
                  Feedback Category
                </Label>
                <select
                  id="feedback_type"
                  value={formData.feedback_type}
                  onChange={(e) =>
                    setFormData({ ...formData, feedback_type: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-lsc-rose dark:focus:ring-lsc-rose-light"
                >
                  {availableTypes.length > 0 ? (
                    availableTypes.map((t) => (
                      <option key={t.key} value={t.key}>
                        {t.label}
                      </option>
                    ))
                  ) : (
                    <option value="" disabled>
                      No feedback types available
                    </option>
                  )}
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="rating" className="font-semibold">
                  Rating
                </Label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setFormData({ ...formData, rating: r.toString() })}
                      className={`p-2 rounded transition ${
                        parseInt(formData.rating) >= r
                          ? 'bg-status-warning-500 text-black'
                          : 'bg-earth-200 dark:bg-earth-600 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-earth-300 dark:hover:bg-earth-500'
                      }`}
                    >
                      <Star className="w-4 h-4 fill-current" />
                    </button>
                  ))}
                </div>
                <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                  {getRatingLabel(parseInt(formData.rating))}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="comments" className="font-semibold">
                Your Feedback *
              </Label>
              <Textarea
                id="comments"
                placeholder={t('components.staff.onboardingFeedbackForm.shareYourThoughtsSuggestionsOr')}
                value={formData.comments}
                onChange={(e) =>
                  setFormData({ ...formData, comments: e.target.value })
                }
                rows={4}
                required
              />
            </div>

            <div className="flex items-center gap-2">
              <Checkbox
                id="anonymous"
                checked={isAnonymous}
                onCheckedChange={(checked) =>
                  setIsAnonymous(checked as boolean)
                }
              />
              <Label htmlFor="anonymous" className="text-sm cursor-pointer">
                Submit anonymously
              </Label>
            </div>

            <div className="flex gap-2 justify-end pt-4 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={submitMutation.isPending}
                className="gap-2"
              >
                {submitMutation.isPending && (
                  <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                )}
                Submit Feedback
              </Button>
            </div>
          </form>
        )}

        {/* Feedback List */}
        <div className="space-y-3">
          {feedback && feedback.length > 0 ? (
            feedback.map((item) => (
              <div
                key={item.id}
                className="p-4 border rounded-lg bg-earth-50 dark:bg-earth-800/20 border-lsc-border dark:border-earth-700"
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <h3 className="font-serif font-semibold">
                      {availableTypes.find((ft: FeedbackType) => ft.key === item.feedback_type)
                        ?.label || item.feedback_type}
                    </h3>
                    {item.is_anonymous && (
                      <Badge variant="outline" className="text-xs">
                        Anonymous
                      </Badge>
                    )}
                  </div>
                  {item.rating && (
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map((r) => (
                        <Star
                          key={r}
                          className={`w-4 h-4 ${
                            r <= (item.rating ?? 0)
                              ? 'fill-yellow-400 text-status-warning-400'
                              : 'text-earth-300 dark:text-earth-600'
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </div>

                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-2">{item.comments}</p>

                <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                  {new Date(item.created_at ?? item.submitted_at).toLocaleDateString()} at{' '}
                  {new Date(item.created_at ?? item.submitted_at).toLocaleTimeString()}
                </p>
              </div>
            ))
          ) : (
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-center py-8">
              No feedback submitted yet
            </p>
          )}
        </div>

        {/* Feedback Stats */}
        {feedback && feedback.length > 0 && (
          <div className="mt-6 p-4 bg-earth-50 dark:bg-earth-900 rounded-lg">
            <h3 className="font-serif font-semibold mb-3">Feedback Summary</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-lsc-dark/70 dark:text-lsc-cream/70">Total Responses</p>
                <p className="text-2xl font-bold">{feedback.length}</p>
              </div>
              {feedback.filter((f) => f.rating).length > 0 && (
                <div>
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/70">Average Rating</p>
                  <p className="text-2xl font-bold">
                    {(
                      feedback
                        .filter((f) => f.rating)
                        .reduce((sum, f) => sum + (f.rating ?? 0), 0) /
                      feedback.filter((f) => f.rating).length
                    ).toFixed(1)}
                    /5
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
