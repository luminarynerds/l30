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
import { Loader2, Plus, Calendar, Clock, MapPin } from 'lucide-react';
import { useTranslation } from '@/i18n'
import { clean } from '@/lib/utils'

interface OrientationItem {
  id: number
  activity_title: string
  description?: string
  scheduled_time: string
  duration_minutes: number
  location?: string
  facilitator_id?: number
  status?: string
  completed_at?: string
}

interface CreateOrientationData {
  activity_title: string
  description?: string
  scheduled_time: string
  duration_minutes: number
  location?: string
  facilitator_id?: number
}

interface ApiError {
  response?: {
    data?: {
      detail?: string
    }
  }
  message?: string
}

interface OrientationSchedulingFormProps {
  onboardingId: number;
  items: OrientationItem[];
  onSuccess?: () => void;
}

export const OrientationSchedulingForm: React.FC<OrientationSchedulingFormProps> = ({
  onboardingId,
  items,
  onSuccess,
}) => {
  const { t } = useTranslation()
  const [showNewForm, setShowNewForm] = useState(false);
  const [formData, setFormData] = useState({
    activity_title: '',
    description: '',
    scheduled_time: '',
    duration_minutes: '60',
    location: '',
    facilitator_id: '',
  });

  const createMutation = useMutation({
    mutationFn: (data: CreateOrientationData) =>
      onboardingApi.createOrientationItem(onboardingId, data),
    onSuccess: () => {
      toast.success('Orientation activity scheduled');
      setFormData({
        activity_title: '',
        description: '',
        scheduled_time: '',
        duration_minutes: '60',
        location: '',
        facilitator_id: '',
      });
      setShowNewForm(false);
      onSuccess?.();
    },
    onError: (error: ApiError) => {
      toast.error(error.response?.data?.detail || 'Failed to schedule activity');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.activity_title || !formData.scheduled_time || !formData.duration_minutes) {
      toast.error(t('components.staff.orientationSchedulingForm.pleaseFillInRequiredFields'));
      return;
    }

    createMutation.mutate(clean({
      activity_title: formData.activity_title,
      ...(formData.description ? { description: formData.description } : {}),
      scheduled_time: formData.scheduled_time,
      duration_minutes: parseInt(formData.duration_minutes),
      ...(formData.location ? { location: formData.location } : {}),
      facilitator_id: formData.facilitator_id ? parseInt(formData.facilitator_id) : undefined,
    }));
  };

  const formatDateTime = (dateTime: string) => {
    try {
      return new Date(dateTime).toLocaleString();
    } catch {
      return dateTime;
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>{t('components.staff.orientationSchedulingForm.dayOneOrientationSchedule')}</CardTitle>
        <Button
          onClick={() => setShowNewForm(!showNewForm)}
          size="sm"
          variant={showNewForm ? 'secondary' : 'outline'}
          className="gap-2"
        >
          <Plus className="w-4 h-4" />
          Add Activity
        </Button>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* New Activity Form */}
        {showNewForm && (
          <form onSubmit={handleSubmit} className="space-y-4 p-4 border rounded-lg bg-earth-50 dark:bg-earth-900">
            <div className="space-y-2">
              <Label htmlFor="activity_title" className="font-semibold">
                Activity Title *
              </Label>
              <Input
                id="activity_title"
                placeholder="e.g., Welcome & Onboarding Overview"
                value={formData.activity_title}
                onChange={(e) =>
                  setFormData({ ...formData, activity_title: e.target.value })
                }
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                placeholder={t('components.staff.orientationSchedulingForm.activityDetailsAndAgenda')}
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                rows={2}
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="scheduled_time" className="font-semibold">
                  Date & Time *
                </Label>
                <Input
                  id="scheduled_time"
                  type="datetime-local"
                  value={formData.scheduled_time}
                  onChange={(e) =>
                    setFormData({ ...formData, scheduled_time: e.target.value })
                  }
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="duration_minutes" className="font-semibold">
                  Duration (minutes) *
                </Label>
                <Input
                  id="duration_minutes"
                  type="number"
                  placeholder="60"
                  value={formData.duration_minutes}
                  onChange={(e) =>
                    setFormData({ ...formData, duration_minutes: e.target.value })
                  }
                  min="5"
                  max="480"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="location">Location</Label>
                <Input
                  id="location"
                  placeholder="e.g., Conference Room A"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="facilitator_id">Facilitator ID (Optional)</Label>
              <Input
                id="facilitator_id"
                type="number"
                placeholder={t('components.staff.orientationSchedulingForm.staffMemberLeadingThisActivity')}
                value={formData.facilitator_id}
                onChange={(e) =>
                  setFormData({ ...formData, facilitator_id: e.target.value })
                }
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
                disabled={createMutation.isPending}
                className="gap-2"
              >
                {createMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                Schedule Activity
              </Button>
            </div>
          </form>
        )}

        {/* Schedule List */}
        <div className="space-y-3">
          {items && items.length > 0 ? (
            items
              .sort(
                (a, b) =>
                  new Date(a.scheduled_time).getTime() -
                  new Date(b.scheduled_time).getTime()
              )
              .map((item, index) => (
                <div
                  key={item.id}
                  className="p-4 border rounded-lg hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-800 transition"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <Badge variant="outline" className="text-xs">
                          #{index + 1}
                        </Badge>
                        <h3 className="font-semibold text-lg">{item.activity_title}</h3>
                      </div>

                      {item.description && (
                        <p className="text-sm text-earth-600 dark:text-earth-300 mb-3">{item.description}</p>
                      )}

                      <div className="flex flex-wrap gap-4 text-sm">
                        <div className="flex items-center gap-2 text-earth-700 dark:text-earth-200">
                          <Calendar className="w-4 h-4" />
                          {formatDateTime(item.scheduled_time)}
                        </div>
                        <div className="flex items-center gap-2 text-earth-700 dark:text-earth-200">
                          <Clock className="w-4 h-4" />
                          {item.duration_minutes} minutes
                        </div>
                        {item.location && (
                          <div className="flex items-center gap-2 text-earth-700 dark:text-earth-200">
                            <MapPin className="w-4 h-4" />
                            {item.location}
                          </div>
                        )}
                      </div>
                    </div>

                    {item.status === 'completed' ? (
                      <Badge className="bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300">Completed</Badge>
                    ) : (
                      <Badge variant="outline" className="text-orange-700 dark:text-orange-300 border-orange-300 dark:border-orange-700">
                        Pending
                      </Badge>
                    )}
                  </div>
                </div>
              ))
          ) : (
            <p className="text-earth-600 dark:text-earth-300 text-center py-8">{t('components.staff.orientationSchedulingForm.noActivitiesScheduledYet')}</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
