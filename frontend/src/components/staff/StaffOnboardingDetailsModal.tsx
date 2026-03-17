import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  CheckCircle2,
  Clock,
  AlertCircle,
  FileText,
  Users,
  Settings,
  MessageCircle,
  Calendar,
  User,
} from 'lucide-react';
import { onboardingApi } from '@/api/onboarding-api';
import toast from 'react-hot-toast';
import { useTranslation } from '@/i18n'

interface CheckInMeeting {
  id: number
  period: string
  scheduled_date: string
  scheduled_time?: string
  completed_at?: string
  topics?: string[]
}

interface PreArrivalChecklistItem {
  id: number
  title: string
  category: string
  status: string
  completed_at?: string
  description?: string
}

interface OrientationItem {
  id: number
  activity_title: string
  description?: string
  scheduled_time: string
  duration_minutes: number
  location?: string
  status?: string
}

interface TrainingModule {
  id: number
  title: string
  duration_minutes: number
  category?: string
}

interface TrainingAssignment {
  id: number
  training_module_id: number
  training_module?: TrainingModule
  due_date: string
  status: string
  score?: number
  passed?: boolean
  completed_at?: string
}

interface Policy {
  id: number
  title: string
  version?: string
}

interface PolicyAcknowledgment {
  id: number
  policy_id: number
  policy?: Policy
  acknowledged_at: string
  acknowledged_by_id: number
}

interface SystemAccess {
  id: number
  system_name: string
  access_type: string
  description?: string
}

interface SystemProvisioning {
  id: number
  system_access_id: number
  system_access?: SystemAccess
  status: string
  provisioned_at?: string
  credentials_provided?: boolean
}

interface OnboardingDetails {
  id: number
  user_id: number
  user_name?: string
  position: string
  department: string
  start_date: string
  status: string
  buddy_mentor_id?: number
  check_in_meetings?: CheckInMeeting[]
  pre_arrival_checklist?: PreArrivalChecklistItem[]
  orientation_schedule?: OrientationItem[]
  training_assignments?: TrainingAssignment[]
  policy_acknowledgments?: PolicyAcknowledgment[]
  system_access_provisioning?: SystemProvisioning[]
}

interface ApiError {
  response?: {
    data?: {
      detail?: string
    }
  }
  message?: string
}

interface StaffOnboardingDetailsModalProps {
  onboarding: OnboardingDetails;
  isOpen: boolean;
  onClose: () => void;
}

export const StaffOnboardingDetailsModal: React.FC<StaffOnboardingDetailsModalProps> = ({
  onboarding,
  isOpen,
  onClose,
}) => {
  const { t } = useTranslation()
  const [_isLoading, setIsLoading] = useState(false);

  const _acknowledgePolicy = async (policyId: number) => {
    try {
      setIsLoading(true);
      await onboardingApi.acknowledgePolicy(onboarding.id, policyId);
      toast.success('Policy acknowledged successfully');
      // Refresh onboarding data
    } catch (error: unknown) {
      const apiError = error as ApiError;
      toast.error(apiError.response?.data?.detail || 'Failed to acknowledge policy');
    } finally {
      setIsLoading(false);
    }
  };

  if (!onboarding) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl flex items-center gap-2">
            <User className="w-5 h-5" />
            Onboarding Details: {onboarding.user_name || `Staff #${onboarding.user_id}`}
          </DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="overview" className="w-full">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="checklist">Checklist</TabsTrigger>
            <TabsTrigger value="training">Training</TabsTrigger>
            <TabsTrigger value="policies">Policies</TabsTrigger>
            <TabsTrigger value="systems">Systems</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-earth-50 dark:bg-earth-900 p-4 rounded-lg">
                <p className="text-sm font-medium text-earth-600 dark:text-earth-300">Position</p>
                <p className="text-lg font-semibold">{onboarding.position}</p>
              </div>
              <div className="bg-earth-50 dark:bg-earth-900 p-4 rounded-lg">
                <p className="text-sm font-medium text-earth-600 dark:text-earth-300">Department</p>
                <p className="text-lg font-semibold">{onboarding.department}</p>
              </div>
              <div className="bg-earth-50 dark:bg-earth-900 p-4 rounded-lg">
                <p className="text-sm font-medium text-earth-600 dark:text-earth-300">Start Date</p>
                <p className="text-lg font-semibold">
                  {new Date(onboarding.start_date).toLocaleDateString()}
                </p>
              </div>
              <div className="bg-earth-50 dark:bg-earth-900 p-4 rounded-lg">
                <p className="text-sm font-medium text-earth-600 dark:text-earth-300">Status</p>
                <Badge className="mt-2">{onboarding.status}</Badge>
              </div>
            </div>

            <div className="border-t pt-4">
              <h3 className="font-semibold mb-3 flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                Check-in Meetings
              </h3>
              {onboarding.check_in_meetings && onboarding.check_in_meetings.length > 0 ? (
                <div className="space-y-2">
                  {onboarding.check_in_meetings.map((meeting) => (
                    <div
                      key={meeting.id}
                      className="flex items-center justify-between p-2 bg-earth-50 dark:bg-earth-900 rounded"
                    >
                      <div>
                        <p className="font-medium capitalize">{meeting.period}</p>
                        <p className="text-sm text-earth-600 dark:text-earth-300">
                          {new Date(meeting.scheduled_date).toLocaleDateString()}
                        </p>
                      </div>
                      <div>
                        {meeting.completed_at ? (
                          <CheckCircle2 className="w-5 h-5 text-green-600" />
                        ) : (
                          <Clock className="w-5 h-5 text-orange-600" />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-earth-600 dark:text-earth-300">{t('components.staff.staffOnboardingDetails.noCheckInMeetingsScheduled')}</p>
              )}
            </div>

            {onboarding.buddy_mentor_id && (
              <div className="border-t pt-4">
                <h3 className="font-semibold mb-2 flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  Buddy/Mentor Assigned
                </h3>
                <p className="text-earth-700 dark:text-earth-200">Mentor ID: {onboarding.buddy_mentor_id}</p>
              </div>
            )}
          </TabsContent>

          {/* Checklist Tab */}
          <TabsContent value="checklist" className="space-y-3">
            <h3 className="font-semibold">Pre-Arrival Checklist</h3>
            {onboarding.pre_arrival_checklist && onboarding.pre_arrival_checklist.length > 0 ? (
              <div className="space-y-2">
                {onboarding.pre_arrival_checklist.map((item) => (
                  <div key={item.id} className="flex items-center gap-3 p-2 border rounded">
                    {item.status === 'completed' ? (
                      <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0" />
                    ) : (
                      <AlertCircle className="w-5 h-5 text-orange-600 flex-shrink-0" />
                    )}
                    <div className="flex-1">
                      <p className="font-medium">{item.title}</p>
                      <p className="text-sm text-earth-600 dark:text-earth-300">{item.category}</p>
                    </div>
                    <Badge variant="outline">{item.status}</Badge>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-earth-600 dark:text-earth-300">No checklist items</p>
            )}

            <div className="pt-4 border-t">
              <h3 className="font-semibold mb-3">Orientation Schedule</h3>
              {onboarding.orientation_schedule && onboarding.orientation_schedule.length > 0 ? (
                <div className="space-y-2">
                  {onboarding.orientation_schedule.map((item) => (
                    <div key={item.id} className="p-3 border rounded bg-earth-50 dark:bg-earth-900">
                      <p className="font-medium">{item.activity_title}</p>
                      <p className="text-sm text-earth-600 dark:text-earth-300 mt-1">{item.description}</p>
                      <div className="flex justify-between items-center mt-2 text-sm">
                        <span className="text-earth-600 dark:text-earth-300">
                          {new Date(item.scheduled_time).toLocaleString()}
                        </span>
                        <span className="text-earth-600 dark:text-earth-300">{item.duration_minutes} min</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-earth-600 dark:text-earth-300">No orientation scheduled</p>
              )}
            </div>
          </TabsContent>

          {/* Training Tab */}
          <TabsContent value="training" className="space-y-3">
            {onboarding.training_assignments && onboarding.training_assignments.length > 0 ? (
              <div className="space-y-3">
                {onboarding.training_assignments.map((assignment) => (
                  <div key={assignment.id} className="p-4 border rounded">
                    <div className="flex justify-between items-start mb-2">
                      <h4 className="font-semibold">{assignment.training_module?.title}</h4>
                      <Badge
                        variant={
                          assignment.status === 'completed'
                            ? 'default'
                            : assignment.status === 'in_progress'
                              ? 'secondary'
                              : 'outline'
                        }
                      >
                        {assignment.status}
                      </Badge>
                    </div>
                    <div className="grid grid-cols-3 gap-3 text-sm">
                      <div>
                        <p className="text-earth-600 dark:text-earth-300">Due Date</p>
                        <p className="font-medium">
                          {new Date(assignment.due_date).toLocaleDateString()}
                        </p>
                      </div>
                      <div>
                        <p className="text-earth-600 dark:text-earth-300">Score</p>
                        <p className="font-medium">{assignment.score ?? 'Not taken'}</p>
                      </div>
                      <div>
                        <p className="text-earth-600 dark:text-earth-300">Duration</p>
                        <p className="font-medium">
                          {assignment.training_module?.duration_minutes} min
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-earth-600 dark:text-earth-300">No training assignments</p>
            )}
          </TabsContent>

          {/* Policies Tab */}
          <TabsContent value="policies" className="space-y-3">
            {onboarding.policy_acknowledgments && onboarding.policy_acknowledgments.length > 0 ? (
              <div className="space-y-2">
                {onboarding.policy_acknowledgments.map((ack) => (
                  <div key={ack.id} className="flex items-center justify-between p-3 border rounded">
                    <div className="flex items-center gap-3">
                      <CheckCircle2 className="w-5 h-5 text-green-600" />
                      <div>
                        <p className="font-medium">{ack.policy?.title}</p>
                        <p className="text-sm text-earth-600 dark:text-earth-300">
                          Acknowledged: {new Date(ack.acknowledged_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-earth-600 dark:text-earth-300">{t('components.staff.staffOnboardingDetails.noPoliciesAcknowledgedYet')}</p>
            )}
          </TabsContent>

          {/* Systems Tab */}
          <TabsContent value="systems" className="space-y-3">
            {onboarding.system_access_provisioning && onboarding.system_access_provisioning.length > 0 ? (
              <div className="space-y-2">
                {onboarding.system_access_provisioning.map((access) => (
                  <div key={access.id} className="p-3 border rounded">
                    <div className="flex justify-between items-start mb-2">
                      <p className="font-semibold">{access.system_access?.system_name}</p>
                      <Badge
                        variant={
                          access.status === 'provisioned'
                            ? 'default'
                            : access.status === 'requested'
                              ? 'secondary'
                              : 'outline'
                        }
                      >
                        {access.status}
                      </Badge>
                    </div>
                    <p className="text-sm text-earth-600 dark:text-earth-300">{access.system_access?.description}</p>
                    {access.credentials_provided && (
                      <p className="text-sm text-green-600 mt-2">✓ Credentials provided</p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-earth-600 dark:text-earth-300">{t('components.staff.staffOnboardingDetails.noSystemAccessProvisioned')}</p>
            )}
          </TabsContent>
        </Tabs>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
