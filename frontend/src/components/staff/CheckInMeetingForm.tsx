import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import toast from 'react-hot-toast';
import { onboardingApi } from '@/api/onboarding-api';
import type { CheckInPeriod } from '@/api/staff-api';
import {
  Loader2,
  Plus,
  Calendar,
  Clock,
  Users,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { useTranslation } from '@/i18n'
import { clean } from '@/lib/utils'

interface CheckInMeeting {
  id: number
  period: string
  scheduled_date: string
  scheduled_time?: string
  scheduled_with_id?: number
  topics?: string[]
  completed_at?: string
  meeting_notes?: string
  feedback_from_new_hire?: string
  feedback_from_manager?: string
  action_items?: string[]
}

interface ScheduleMeetingData {
  period: string
  scheduled_date: string
  scheduled_time?: string
  scheduled_with_id?: number
  topics?: string[]
}

interface CompleteMeetingData {
  meetingId: number
  updates: {
    completed_at: string
    meeting_notes?: string
    feedback_from_new_hire?: string
    feedback_from_manager?: string
    action_items?: string[]
  }
}

interface ApiError {
  response?: {
    data?: {
      detail?: string
    }
  }
  message?: string
}

interface CheckInMeetingFormProps {
  onboardingId: number;
  meetings: CheckInMeeting[];
  availablePeriods?: CheckInPeriod[];
  onSuccess?: () => void;
}

export const CheckInMeetingForm: React.FC<CheckInMeetingFormProps> = ({
  onboardingId,
  meetings,
  availablePeriods = [],
  onSuccess,
}) => {
  const { t } = useTranslation()
  const [showNewForm, setShowNewForm] = useState(false);
  const [editingMeetingId, setEditingMeetingId] = useState<number | null>(null);

  const [formData, setFormData] = useState({
    period: 'thirty_day',
    scheduled_date: '',
    scheduled_time: '',
    scheduled_with_id: '',
    topics: '',
  });

  const [completionData, setCompletionData] = useState({
    meeting_notes: '',
    feedback_from_new_hire: '',
    feedback_from_manager: '',
    action_items: '',
  });

  const scheduleMutation = useMutation({
    mutationFn: (data: ScheduleMeetingData) =>
      onboardingApi.scheduleCheckInMeeting(onboardingId, data),
    onSuccess: () => {
      toast.success('Check-in meeting scheduled');
      setFormData({
        period: '30_day',
        scheduled_date: '',
        scheduled_time: '',
        scheduled_with_id: '',
        topics: '',
      });
      setShowNewForm(false);
      onSuccess?.();
    },
    onError: (error: ApiError) => {
      toast.error(error.response?.data?.detail || 'Failed to schedule meeting');
    },
  });

  const completeMutation = useMutation({
    mutationFn: (data: CompleteMeetingData) =>
      onboardingApi.completeCheckInMeeting(onboardingId, data.meetingId, data.updates),
    onSuccess: () => {
      toast.success(t('components.staff.checkInMeetingForm.meetingMarkedAsCompleted'));
      setEditingMeetingId(null);
      setCompletionData({
        meeting_notes: '',
        feedback_from_new_hire: '',
        feedback_from_manager: '',
        action_items: '',
      });
      onSuccess?.();
    },
    onError: (error: ApiError) => {
      toast.error(error.response?.data?.detail || 'Failed to complete meeting');
    },
  });

  const handleSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.period || !formData.scheduled_date) {
      toast.error(t('components.staff.checkInMeetingForm.pleaseFillInRequiredFields'));
      return;
    }

    scheduleMutation.mutate(clean({
      period: formData.period,
      scheduled_date: formData.scheduled_date,
      ...(formData.scheduled_time ? { scheduled_time: formData.scheduled_time } : {}),
      scheduled_with_id: formData.scheduled_with_id
        ? parseInt(formData.scheduled_with_id)
        : undefined,
      topics: formData.topics ? formData.topics.split('\n').filter((t) => t) : [],
    }));
  };

  const handleCompleteMeeting = (meetingId: number) => {
    completeMutation.mutate({
      meetingId,
      updates: {
        completed_at: new Date().toISOString(),
        ...(completionData.meeting_notes ? { meeting_notes: completionData.meeting_notes } : {}),
        ...(completionData.feedback_from_new_hire ? { feedback_from_new_hire: completionData.feedback_from_new_hire } : {}),
        ...(completionData.feedback_from_manager ? { feedback_from_manager: completionData.feedback_from_manager } : {}),
        action_items: completionData.action_items
          ? completionData.action_items.split('\n').filter((a) => a)
          : [],
      },
    });
  };

  const getPeriodLabel = (period: string) => {
    return availablePeriods.find((p: CheckInPeriod) => p.value === period)?.label || period;
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2">
          <Calendar className="w-5 h-5" />
          Check-in Meetings
        </CardTitle>
        <Button
          onClick={() => setShowNewForm(!showNewForm)}
          size="sm"
          variant={showNewForm ? 'secondary' : 'outline'}
          className="gap-2"
        >
          <Plus className="w-4 h-4" />
          Schedule Meeting
        </Button>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* New Meeting Form */}
        {showNewForm && (
          <form onSubmit={handleSchedule} className="space-y-4 p-4 border rounded-lg bg-earth-50 dark:bg-earth-900">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="period" className="font-semibold">
                  Meeting Type *
                </Label>
                <select
                  id="period"
                  value={formData.period}
                  onChange={(e) => setFormData({ ...formData, period: e.target.value })}
                  className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-lsc-orange dark:focus:ring-lsc-orange-light"
                  required
                >
                  {availablePeriods.length > 0 ? (
                    availablePeriods.map((p) => (
                      <option key={p.key} value={p.key}>
                        {p.label}
                      </option>
                    ))
                  ) : (
                    <option value="" disabled>
                      No periods available
                    </option>
                  )}
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="scheduled_date" className="font-semibold">
                  Date *
                </Label>
                <input
                  id="scheduled_date"
                  type="date"
                  value={formData.scheduled_date}
                  onChange={(e) =>
                    setFormData({ ...formData, scheduled_date: e.target.value })
                  }
                  required
                  className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-lsc-orange dark:focus:ring-lsc-orange-light"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="scheduled_time">Time</Label>
                <input
                  id="scheduled_time"
                  type="time"
                  value={formData.scheduled_time}
                  onChange={(e) =>
                    setFormData({ ...formData, scheduled_time: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-lsc-orange dark:focus:ring-lsc-orange-light"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="scheduled_with_id">Manager ID (Optional)</Label>
                <Input
                  id="scheduled_with_id"
                  type="number"
                  placeholder="Staff member ID"
                  value={formData.scheduled_with_id}
                  onChange={(e) =>
                    setFormData({ ...formData, scheduled_with_id: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="topics">{t('components.staff.checkInMeetingForm.topicsOnePerLine')}</Label>
              <Textarea
                id="topics"
                placeholder={t('components.staff.checkInMeetingForm.topicsToDiscussPerformanceGoals')}
                value={formData.topics}
                onChange={(e) => setFormData({ ...formData, topics: e.target.value })}
                rows={3}
              />
            </div>

            <div className="flex gap-2 justify-end pt-4 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowNewForm(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={scheduleMutation.isPending}
                className="gap-2"
              >
                {scheduleMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                Schedule Meeting
              </Button>
            </div>
          </form>
        )}

        {/* Meetings List */}
        <div className="space-y-3">
          {meetings && meetings.length > 0 ? (
            meetings
              .sort(
                (a, b) =>
                  availablePeriods.findIndex((p: CheckInPeriod) => p.value === a.period) -
                  availablePeriods.findIndex((p: CheckInPeriod) => p.value === b.period)
              )
              .map((meeting) => (
                <div
                  key={meeting.id}
                  className={`p-4 border rounded-lg transition ${
                    meeting.completed_at
                      ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
                      : 'hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-800'
                  }`}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="font-semibold">
                          {getPeriodLabel(meeting.period)} Check-in
                        </h3>
                        {meeting.completed_at ? (
                          <Badge className="bg-green-100 dark:bg-green-900/40 text-green-800 dark:text-green-200">
                            Completed
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-orange-700 dark:text-orange-300">
                            Scheduled
                          </Badge>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-4 text-sm">
                        <div className="flex items-center gap-1 text-earth-700 dark:text-earth-200">
                          <Calendar className="w-4 h-4" />
                          {new Date(meeting.scheduled_date).toLocaleDateString()}
                        </div>
                        {meeting.scheduled_time && (
                          <div className="flex items-center gap-1 text-earth-700 dark:text-earth-200">
                            <Clock className="w-4 h-4" />
                            {new Date(meeting.scheduled_time).toLocaleTimeString()}
                          </div>
                        )}
                      </div>

                      {meeting.topics && meeting.topics.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {meeting.topics.map((topic, i) => (
                            <Badge key={i} variant="outline" className="text-xs">
                              {topic}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex-shrink-0">
                      {meeting.completed_at ? (
                        <CheckCircle2 className="w-6 h-6 text-green-600" />
                      ) : (
                        <AlertCircle className="w-6 h-6 text-orange-600" />
                      )}
                    </div>
                  </div>

                  {/* Completion Form */}
                  {!meeting.completed_at && editingMeetingId === meeting.id && (
                    <div className="mt-4 pt-4 border-t space-y-3 bg-earth-50 dark:bg-earth-900 -m-4 p-4">
                      <h4 className="font-semibold text-sm">Complete Meeting</h4>

                      <Textarea
                        placeholder="Meeting notes..."
                        value={completionData.meeting_notes}
                        onChange={(e) =>
                          setCompletionData({
                            ...completionData,
                            meeting_notes: e.target.value,
                          })
                        }
                        rows={2}
                      />

                      <Textarea
                        placeholder="New hire feedback..."
                        value={completionData.feedback_from_new_hire}
                        onChange={(e) =>
                          setCompletionData({
                            ...completionData,
                            feedback_from_new_hire: e.target.value,
                          })
                        }
                        rows={2}
                      />

                      <Textarea
                        placeholder="Manager feedback..."
                        value={completionData.feedback_from_manager}
                        onChange={(e) =>
                          setCompletionData({
                            ...completionData,
                            feedback_from_manager: e.target.value,
                          })
                        }
                        rows={2}
                      />

                      <Textarea
                        placeholder={t('components.staff.checkInMeetingForm.actionItemsOnePerLine')}
                        value={completionData.action_items}
                        onChange={(e) =>
                          setCompletionData({
                            ...completionData,
                            action_items: e.target.value,
                          })
                        }
                        rows={2}
                      />

                      <div className="flex gap-2 pt-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setEditingMeetingId(null)}
                        >
                          Cancel
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => handleCompleteMeeting(meeting.id)}
                          disabled={completeMutation.isPending}
                          className="gap-2"
                        >
                          {completeMutation.isPending && (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          )}
                          Save & Complete
                        </Button>
                      </div>
                    </div>
                  )}

                  {!meeting.completed_at && editingMeetingId !== meeting.id && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setEditingMeetingId(meeting.id)}
                      className="mt-3 gap-2"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Complete Meeting
                    </Button>
                  )}
                </div>
              ))
          ) : (
            <p className="text-earth-600 dark:text-earth-300 text-center py-8">{t('components.staff.checkInMeetingForm.noMeetingsScheduledYet')}</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
