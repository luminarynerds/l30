/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, Clock, AlertCircle, User, Calendar } from 'lucide-react';
import { parseDate } from '@/utils/format-utils';

interface OnboardingProgressCardProps {
  onboarding: {
    id: number;
    user_id: number;
    user_name?: string;
    status: string;
    department: string;
    position: string;
    start_date: string;
    progress_percentage: number;
    expected_completion_date: string;
    all_policies_acknowledged: boolean;
    all_systems_provisioned: boolean;
    buddy_mentor_id?: number;
    probation_status: string;
  };
  onViewDetails?: (id: number) => void;
}

export const OnboardingProgressCard: React.FC<OnboardingProgressCardProps> = ({
  onboarding,
  onViewDetails,
}) => {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-status-success-100 dark:bg-status-success-900/30 text-status-success-800 dark:text-status-success-300';
      case 'in_progress':
        return 'bg-earth-100 dark:bg-earth-800/30 text-earth-800 dark:text-lsc-rose-light';
      case 'pending':
        return 'bg-status-warning-100 dark:bg-status-warning-900/30 text-status-warning-800 dark:text-status-warning-300';
      case 'on_hold':
        return 'bg-status-danger-100 dark:bg-status-danger-900/30 text-status-danger-800 dark:text-status-danger-300';
      default:
        return 'bg-earth-100 dark:bg-earth-700 text-earth-800 dark:text-earth-100';
    }
  };

  const getProbationColor = (status: string) => {
    switch (status) {
      case 'passed':
        return 'bg-status-success-100 dark:bg-status-success-900/30 text-status-success-800 dark:text-status-success-300';
      case 'failed':
        return 'bg-status-danger-100 dark:bg-status-danger-900/30 text-status-danger-800 dark:text-status-danger-300';
      case 'active':
        return 'bg-earth-100 dark:bg-earth-800/30 text-earth-800 dark:text-lsc-rose-light';
      default:
        return 'bg-earth-100 dark:bg-earth-700 text-earth-800 dark:text-earth-100';
    }
  };

  const isOverdue = new Date(onboarding.expected_completion_date) < new Date() &&
                    onboarding.status !== 'completed';

  return (
    <Card
      className="cursor-pointer hover:shadow-lg transition-shadow"
      onClick={() => onViewDetails?.(onboarding.id)}
    >
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start gap-4">
          <div className="flex-1">
            <CardTitle className="text-lg flex items-center gap-2">
              <User className="w-4 h-4" />
              {onboarding.user_name || `Staff Member ${onboarding.user_id}`}
            </CardTitle>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">{onboarding.position}</p>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{onboarding.department}</p>
          </div>
          <Badge className={getStatusColor(onboarding.status)}>
            {onboarding.status}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Progress Bar */}
        <div>
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-medium">Overall Progress</span>
            <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{onboarding.progress_percentage}%</span>
          </div>
          <Progress value={onboarding.progress_percentage} className="h-2" />
        </div>

        {/* Key Indicators */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 py-3 border-t border-b">
          <div className="flex items-center gap-2">
            {onboarding.all_policies_acknowledged ? (
              <CheckCircle2 className="w-4 h-4 text-status-success-600" />
            ) : (
              <AlertCircle className="w-4 h-4 text-status-warning-600" />
            )}
            <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">Policies</span>
          </div>
          <div className="flex items-center gap-2">
            {onboarding.all_systems_provisioned ? (
              <CheckCircle2 className="w-4 h-4 text-status-success-600" />
            ) : (
              <AlertCircle className="w-4 h-4 text-status-warning-600" />
            )}
            <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">Systems</span>
          </div>
        </div>

        {/* Timeline and Status */}
        <div className="space-y-2 text-sm">
          <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70">
            <Calendar className="w-4 h-4 flex-shrink-0" />
            <span>Started: {parseDate(onboarding.start_date)?.toLocaleDateString() ?? '-'}</span>
          </div>
          <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70">
            <Clock className="w-4 h-4 flex-shrink-0" />
            <span>Due: {parseDate(onboarding.expected_completion_date)?.toLocaleDateString() ?? '-'}</span>
            {isOverdue && <span className="text-status-danger-600 font-semibold">(Overdue)</span>}
          </div>
        </div>

        {/* Probation Status */}
        {onboarding.probation_status && (
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Probation:</span>
            <Badge className={getProbationColor(onboarding.probation_status)}>
              {onboarding.probation_status}
            </Badge>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
