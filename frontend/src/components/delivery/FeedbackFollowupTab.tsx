/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Star, CheckCircle, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  getFeedbackRequiringFollowup,
  completeFeedbackFollowup,
  type DeliveryFeedback,
} from '../../api/homeDeliveryApi';

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={`w-4 h-4 ${i <= rating ? 'text-status-warning-500 fill-yellow-500' : 'text-earth-300 dark:text-earth-600'}`}
        />
      ))}
    </div>
  );
}

function FollowupItem({
  feedback,
  onComplete,
  isSubmitting,
}: {
  feedback: DeliveryFeedback;
  onComplete: (id: number, notes: string) => void;
  isSubmitting: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const [notes, setNotes] = useState('');

  const handleSubmit = () => {
    if (!notes.trim()) {
      toast.error('Follow-up notes are required');
      return;
    }
    onComplete(feedback.id, notes.trim());
  };

  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 mb-2">
            <span className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">
              Delivery #{feedback.delivery_id}
            </span>
            <StarRating rating={feedback.overall_rating} />
            <span className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50">
              {new Date(feedback.submitted_at).toLocaleDateString()}
            </span>
          </div>
          {feedback.comments && (
            <p className="text-sm text-lsc-dark dark:text-lsc-cream mb-2">
              &ldquo;{feedback.comments}&rdquo;
            </p>
          )}
          {feedback.suggestions_for_next_delivery && (
            <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">
              Suggestion: {feedback.suggestions_for_next_delivery}
            </p>
          )}
        </div>
        {!expanded && (
          <button
            onClick={() => setExpanded(true)}
            className="flex items-center gap-2 px-3 py-1.5 text-sm bg-lsc-rose text-white rounded-lg hover:bg-lsc-rose/90 whitespace-nowrap"
          >
            <CheckCircle className="w-4 h-4" />
            Complete Follow-up
          </button>
        )}
      </div>

      {expanded && (
        <div className="mt-4 space-y-3">
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="What action was taken? (e.g., called patron, adjusted preferences, escalated to supervisor)"
            rows={3}
            className="w-full px-3 py-2 border border-earth-300 dark:border-earth-600 rounded-lg bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream placeholder:text-lsc-dark/40 dark:placeholder:text-lsc-cream/40 focus:outline-none focus:ring-2 focus:ring-status-warning-500 text-sm"
          />
          <div className="flex items-center gap-2">
            <button
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="flex items-center gap-2 px-4 py-2 text-sm bg-status-success-600 text-white rounded-lg hover:bg-status-success-700 disabled:opacity-50"
            >
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
              Save
            </button>
            <button
              onClick={() => { setExpanded(false); setNotes(''); }}
              disabled={isSubmitting}
              className="px-4 py-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function FeedbackFollowupTab() {
  const queryClient = useQueryClient();

  const { data: feedbackItems = [], isLoading, error } = useQuery({
    queryKey: ['feedback-followup'],
    queryFn: getFeedbackRequiringFollowup,
  });

  const mutation = useMutation({
    mutationFn: ({ id, notes }: { id: number; notes: string }) =>
      completeFeedbackFollowup(id, notes),
    onSuccess: (_data, variables) => {
      toast.success('Follow-up completed');
      queryClient.setQueryData<DeliveryFeedback[]>(['feedback-followup'], (old) =>
        old ? old.filter((f) => f.id !== variables.id) : []
      );
      queryClient.invalidateQueries({ queryKey: ['feedback-followup'] });
    },
    onError: () => {
      toast.error('Failed to complete follow-up');
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-lsc-rose" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-status-danger-50 dark:bg-status-danger-900/20 rounded-xl p-6 text-center">
        <p className="text-status-danger-600 dark:text-status-danger-400">Failed to load follow-up queue.</p>
      </div>
    );
  }

  if (feedbackItems.length === 0) {
    return (
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow p-12 text-center">
        <CheckCircle className="w-12 h-12 text-status-success-500 mx-auto mb-3" />
        <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-1">All caught up</h3>
        <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60">No deliveries need follow-up right now.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-2">
        <AlertTriangle className="w-5 h-5 text-status-danger-500" />
        <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
          {feedbackItems.length} {feedbackItems.length === 1 ? 'delivery needs' : 'deliveries need'} follow-up
        </h3>
      </div>
      {feedbackItems.map((feedback) => (
        <FollowupItem
          key={feedback.id}
          feedback={feedback}
          onComplete={(id, notes) => mutation.mutate({ id, notes })}
          isSubmitting={mutation.isPending && mutation.variables?.id === feedback.id}
        />
      ))}
    </div>
  );
}
