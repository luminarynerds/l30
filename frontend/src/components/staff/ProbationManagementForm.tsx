import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import toast from 'react-hot-toast';
import { onboardingApi } from '@/api/onboarding-api';
import {
  Loader2,
  CheckCircle2,
  AlertCircle,
  Calendar,
  User,
  FileText,
} from 'lucide-react';
import { useTranslation } from '@/i18n'

interface OnboardingForProbation {
  id: number
  probation_status?: string
  probation_start_date?: string
  probation_end_date?: string
  notes?: string
}

interface ProbationUpdateData {
  probation_status: string
  notes?: string
}

interface ApiError {
  response?: {
    data?: {
      detail?: string
    }
  }
  message?: string
}

interface ProbationManagementFormProps {
  onboarding: OnboardingForProbation;
  onSuccess?: () => void;
}

export const ProbationManagementForm: React.FC<ProbationManagementFormProps> = ({
  onboarding,
  onSuccess,
}) => {
  const { t } = useTranslation()
  const [showOutcomeForm, setShowOutcomeForm] = useState(false);
  const [outcome, setOutcome] = useState<'passed' | 'failed' | 'extended' | null>(null);
  const [notes, setNotes] = useState('');

  const updateMutation = useMutation({
    mutationFn: (data: ProbationUpdateData) =>
      onboardingApi.updateOnboarding(onboarding.id, data),
    onSuccess: () => {
      toast.success('Probation outcome recorded');
      setShowOutcomeForm(false);
      setOutcome(null);
      setNotes('');
      onSuccess?.();
    },
    onError: (error: ApiError) => {
      toast.error(error.response?.data?.detail || 'Failed to update probation');
    },
  });

  const handleSubmitOutcome = (e: React.FormEvent) => {
    e.preventDefault();
    if (!outcome) {
      toast.error(t('components.staff.probationManagementForm.pleaseSelectAnOutcome'));
      return;
    }

    updateMutation.mutate({
      probation_status: outcome,
      ...(notes ? { notes: notes } : {}),
    });
  };

  const isProbationActive = onboarding.probation_status === 'active';
  const daysRemaining = onboarding.probation_end_date
    ? Math.ceil(
        (new Date(onboarding.probation_end_date).getTime() - new Date().getTime()) /
          (1000 * 60 * 60 * 24)
      )
    : 0;
  const isProbationOverdue =
    daysRemaining < 0 && onboarding.probation_status === 'active';

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'passed':
        return 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300';
      case 'failed':
        return 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300';
      case 'active':
        return 'bg-earth-100 dark:bg-earth-800/30 text-earth-800 dark:text-lsc-orange-light';
      case 'extended':
        return 'bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-300';
      case 'exempted':
        return 'bg-earth-100 dark:bg-earth-700 text-earth-800 dark:text-earth-100';
      default:
        return 'bg-earth-100 dark:bg-earth-700 text-earth-800 dark:text-earth-100';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'passed':
        return <CheckCircle2 className="w-6 h-6 text-green-600" />;
      case 'failed':
        return <AlertCircle className="w-6 h-6 text-red-600" />;
      case 'active':
        return <AlertCircle className="w-6 h-6 text-lsc-orange dark:text-lsc-orange-light" />;
      default:
        return <FileText className="w-6 h-6 text-earth-600 dark:text-earth-300" />;
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <User className="w-5 h-5" />
          Probation Period Management
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Probation Timeline */}
        <div className="p-4 bg-earth-50 dark:bg-earth-900 rounded-lg space-y-3">
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <p className="text-xs text-earth-600 dark:text-earth-300">Start Date</p>
              <p className="font-semibold">
                {onboarding.probation_start_date
                  ? new Date(onboarding.probation_start_date).toLocaleDateString()
                  : 'N/A'}
              </p>
            </div>
            <div>
              <p className="text-xs text-earth-600 dark:text-earth-300">Current Status</p>
              <Badge className={getStatusColor(onboarding.probation_status ?? '')}>
                {onboarding.probation_status}
              </Badge>
            </div>
            <div>
              <p className="text-xs text-earth-600 dark:text-earth-300">End Date</p>
              <p className="font-semibold">
                {onboarding.probation_end_date
                  ? new Date(onboarding.probation_end_date).toLocaleDateString()
                  : 'N/A'}
              </p>
            </div>
          </div>
        </div>

        {/* Probation Status */}
        {isProbationActive && (
          <div className="space-y-3">
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium">Probation Duration</span>
                <span className="text-sm text-earth-600 dark:text-earth-300">
                  {Math.max(daysRemaining, 0)} days remaining
                </span>
              </div>
              <Progress
                value={
                  daysRemaining < 0
                    ? 100
                    : Math.max(
                        0,
                        100 -
                          (daysRemaining /
                            90) *
                            100
                      )
                }
                className="h-2"
              />
            </div>

            {isProbationOverdue && (
              <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-red-600" />
                  <p className="text-sm font-medium text-red-800 dark:text-red-300">
                    Probation end date has passed. Please record the outcome.
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Current Status Overview */}
        <div className="flex items-center justify-between p-4 border rounded-lg bg-earth-50 dark:bg-earth-900">
          <div className="flex items-center gap-3">
            {getStatusIcon(onboarding.probation_status ?? '')}
            <div>
              <p className="font-semibold capitalize">
                {onboarding.probation_status === 'active'
                  ? 'Currently on Probation'
                  : `Probation ${(onboarding.probation_status ?? '').charAt(0).toUpperCase() + (onboarding.probation_status ?? '').slice(1)}`}
              </p>
              {onboarding.probation_status === 'active' && (
                <p className="text-sm text-earth-600 dark:text-earth-300">
                  {daysRemaining > 0
                    ? `${daysRemaining} days remaining`
                    : 'Probation period has ended'}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Outcome Recording Form */}
        {isProbationActive && (
          <>
            {!showOutcomeForm && (
              <Button
                onClick={() => setShowOutcomeForm(true)}
                className="w-full"
              >
                Record Probation Outcome
              </Button>
            )}

            {showOutcomeForm && (
              <form
                onSubmit={handleSubmitOutcome}
                className="space-y-4 p-4 border rounded-lg bg-earth-50 dark:bg-earth-900"
              >
                <h3 className="font-semibold">Record Probation Outcome</h3>

                <div className="space-y-3">
                  <Label className="font-semibold">Outcome *</Label>
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => setOutcome('passed')}
                      className={`w-full text-left p-3 border rounded-lg transition ${
                        outcome === 'passed'
                          ? 'bg-green-50 dark:bg-green-900/20 border-green-300 dark:border-green-700'
                          : 'hover:bg-earth-100 dark:bg-earth-700 dark:hover:bg-earth-700 border-earth-300 dark:border-earth-500'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <CheckCircle2 className="w-5 h-5 text-green-600" />
                        <div>
                          <p className="font-medium">Probation Passed</p>
                          <p className="text-xs text-earth-600 dark:text-earth-300">
                            Staff member has successfully completed probation
                          </p>
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setOutcome('failed')}
                      className={`w-full text-left p-3 border rounded-lg transition ${
                        outcome === 'failed'
                          ? 'bg-red-50 dark:bg-red-900/20 border-red-300 dark:border-red-700'
                          : 'hover:bg-earth-100 dark:bg-earth-700 dark:hover:bg-earth-700 border-earth-300 dark:border-earth-500'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <AlertCircle className="w-5 h-5 text-red-600" />
                        <div>
                          <p className="font-medium">Probation Failed</p>
                          <p className="text-xs text-earth-600 dark:text-earth-300">
                            Staff member did not meet probation requirements
                          </p>
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setOutcome('extended')}
                      className={`w-full text-left p-3 border rounded-lg transition ${
                        outcome === 'extended'
                          ? 'bg-orange-50 dark:bg-orange-900/20 border-orange-300 dark:border-orange-700'
                          : 'hover:bg-earth-100 dark:bg-earth-700 dark:hover:bg-earth-700 border-earth-300 dark:border-earth-500'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Calendar className="w-5 h-5 text-orange-600" />
                        <div>
                          <p className="font-medium">Extend Probation</p>
                          <p className="text-xs text-earth-600 dark:text-earth-300">
                            Additional time needed for evaluation
                          </p>
                        </div>
                      </div>
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="notes">Notes (Optional)</Label>
                  <Textarea
                    id="notes"
                    placeholder={t('components.staff.probationManagementForm.documentReasoningForTheOutcome')}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={4}
                  />
                </div>

                <div className="flex gap-2 justify-end pt-4 border-t">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setShowOutcomeForm(false);
                      setOutcome(null);
                      setNotes('');
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={updateMutation.isPending || !outcome}
                    className="gap-2"
                  >
                    {updateMutation.isPending && (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    )}
                    Record Outcome
                  </Button>
                </div>
              </form>
            )}
          </>
        )}

        {/* Completed Probation Information */}
        {!isProbationActive && onboarding.probation_status !== 'exempted' && (
          <div className={`p-4 rounded-lg border ${
            onboarding.probation_status === 'passed'
              ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
              : 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
          }`}>
            <div className="flex items-center gap-3 mb-2">
              {getStatusIcon(onboarding.probation_status ?? '')}
              <h4 className="font-semibold">
                {onboarding.probation_status === 'passed'
                  ? 'Probation Completed Successfully'
                  : onboarding.probation_status === 'extended'
                    ? 'Probation Extended'
                    : 'Probation Not Passed'}
              </h4>
            </div>
            {onboarding.notes && (
              <div className="mt-3 p-2 bg-white/50 dark:bg-earth-800/50 rounded text-sm text-earth-700 dark:text-earth-200">
                <p className="font-medium mb-1">Notes:</p>
                <p>{onboarding.notes}</p>
              </div>
            )}
          </div>
        )}

        {onboarding.probation_status === 'exempted' && (
          <div className="p-4 bg-earth-50 dark:bg-earth-900 border border-earth-200 dark:border-earth-700 rounded-lg">
            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-earth-600 dark:text-earth-300" />
              <p className="text-sm font-medium text-earth-800 dark:text-earth-100">
                Probation period exempted for this staff member
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
