/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/Button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import toast from 'react-hot-toast';
import { onboardingApi } from '@/api/onboarding-api';
import { Loader2, Plus, CheckCircle2, AlertCircle, BookOpen } from 'lucide-react';
import type { TrainingModule } from '@/api/staff-api';
import { useTranslation} from '@/i18n'
import { parseDate } from '@/utils/format-utils';

interface TrainingAssignment {
  id: number
  training_module_id: number
  training_module?: TrainingModule
  due_date: string
  status: string
  score?: number
  passed?: boolean
  completed_at?: string
  verified_by_id?: number
  verified_at?: string
  notes?: string
}

interface AssignTrainingData {
  training_module_id: number
  due_date: string
}

interface ApiError {
  response?: {
    data?: {
      detail?: string
    }
  }
  message?: string
}

interface TrainingAssignmentFormProps {
  onboardingId: number;
  assignments: TrainingAssignment[];
  availableModules?: TrainingModule[];
  onSuccess?: () => void;
}

export const TrainingAssignmentForm: React.FC<TrainingAssignmentFormProps> = ({
  onboardingId,
  assignments,
  availableModules = [],
  onSuccess,
}) => {
  const { t } = useTranslation()
  const [showNewForm, setShowNewForm] = useState(false);
  const [selectedModuleId, setSelectedModuleId] = useState('');
  const [dueDate, setDueDate] = useState('');

  const assignMutation = useMutation({
    mutationFn: (data: AssignTrainingData) =>
      onboardingApi.assignTrainingModule(onboardingId, data),
    onSuccess: () => {
      toast.success(t('toast.staff.trainingModuleAssigned'));
      setSelectedModuleId('');
      setDueDate('');
      setShowNewForm(false);
      onSuccess?.();
    },
    onError: (error: ApiError) => {
      toast.error(error.response?.data?.detail || t('toast.staff.failedToAssignTraining'));
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedModuleId || !dueDate) {
      toast.error(t('components.staff.trainingAssignmentForm.pleaseSelectAModuleAnd'));
      return;
    }

    assignMutation.mutate({
      training_module_id: parseInt(selectedModuleId),
      due_date: dueDate,
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'text-status-success-600';
      case 'in_progress':
        return 'text-lsc-rose dark:text-lsc-rose-light';
      case 'overdue':
        return 'text-status-danger-600';
      default:
        return 'text-status-warning-600';
    }
  };

  const getDaysRemaining = (dueDate: string) => {
    const due = new Date(dueDate);
    const today = new Date();
    const daysLeft = Math.ceil((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    return daysLeft;
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2">
          <BookOpen className="w-5 h-5" />
          Training Module Assignments
        </CardTitle>
        <Button
          onClick={() => setShowNewForm(!showNewForm)}
          size="sm"
          variant={showNewForm ? 'secondary' : 'outline'}
          className="gap-2"
        >
          <Plus className="w-4 h-4" />
          Assign Module
        </Button>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* New Assignment Form */}
        {showNewForm && (
          <form onSubmit={handleSubmit} className="space-y-4 p-4 border rounded-lg bg-earth-50 dark:bg-earth-900">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="module_select" className="font-semibold">
                  Training Module *
                </Label>
                <Select
                  value={selectedModuleId}
                  onValueChange={setSelectedModuleId}
                >
                  <SelectTrigger id="module_select">
                    <SelectValue placeholder={t('placeholder.staff.selectAModule')} />
                  </SelectTrigger>
                  <SelectContent>
                    {availableModules.length > 0 ? (
                      availableModules.map((module) => (
                        <SelectItem key={module.id} value={module.id.toString()}>
                          {module.title} ({module.duration_minutes} min)
                        </SelectItem>
                      ))
                    ) : (
                      <SelectItem value="" aria-disabled="true" className="opacity-50 pointer-events-none">
                        No modules available
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="due_date" className="font-semibold">
                  Due Date *
                </Label>
                <input
                  id="due_date"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  required
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-lsc-rose dark:focus:ring-lsc-rose-light dark:bg-earth-900 dark:text-earth-50"
                />
              </div>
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
                disabled={assignMutation.isPending}
                className="gap-2"
              >
                {assignMutation.isPending && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
                Assign Module
              </Button>
            </div>
          </form>
        )}

        {/* Assignments List */}
        <div className="space-y-3">
          {assignments && assignments.length > 0 ? (
            assignments.map((assignment) => {
              const daysLeft = getDaysRemaining(assignment.due_date);
              const isOverdue = daysLeft < 0 && assignment.status !== 'completed';

              return (
                <div
                  key={assignment.id}
                  className="p-4 border rounded-lg hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-800 transition"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-serif font-semibold">
                          {assignment.training_module?.title || 'Training Module'}
                        </h3>
                        <Badge
                          variant="outline"
                          className={getStatusColor(assignment.status)}
                        >
                          {assignment.status}
                        </Badge>
                      </div>
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                        Duration: {assignment.training_module?.duration_minutes} minutes
                      </p>
                    </div>

                    {assignment.status === 'completed' ? (
                      <CheckCircle2 className="w-6 h-6 text-status-success-600 flex-shrink-0" />
                    ) : isOverdue ? (
                      <AlertCircle className="w-6 h-6 text-status-danger-600 flex-shrink-0" />
                    ) : (
                      <AlertCircle className="w-6 h-6 text-status-warning-600 flex-shrink-0" />
                    )}
                  </div>

                  <div className="space-y-2">
                    {assignment.status === 'completed' && assignment.score && (
                      <div>
                        <div className="flex justify-between items-center mb-1">
                          <span className="text-sm font-medium">Score</span>
                          <span className="text-sm font-semibold">{assignment.score}/100</span>
                        </div>
                        <Progress value={assignment.score} className="h-2" />
                      </div>
                    )}

                    <div className="flex items-center justify-between text-sm">
                      <span className="text-lsc-dark/70 dark:text-lsc-cream/70">
                        Due: {parseDate(assignment.due_date)?.toLocaleDateString() ?? '-'}
                      </span>
                      {!assignment.completed_at && (
                        <span
                          className={`font-medium ${
                            isOverdue
                              ? 'text-status-danger-600'
                              : daysLeft <= 7
                                ? 'text-status-warning-600'
                                : 'text-lsc-dark/70 dark:text-lsc-cream/70'
                          }`}
                        >
                          {isOverdue
                            ? `${Math.abs(daysLeft)} days overdue`
                            : `${daysLeft} days remaining`}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-center py-8">{t('components.staff.trainingAssignmentForm.noTrainingModulesAssignedYet')}</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
