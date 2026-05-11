/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import React from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/Button';
import { Progress } from '@/components/ui/progress';
import { CheckCircle2, AlertCircle, Eye } from 'lucide-react'
import { useTranslation } from '@/i18n'

interface StaffMember {
  id: number;
  name: string;
  position: string;
  department: string;
  email: string;
}

interface OnboardingData {
  id: number;
  user_id: number;
  status: string;
  progress_percentage: number;
  position: string;
  department: string;
  start_date: string;
  expected_completion_date: string;
  all_policies_acknowledged: boolean;
  all_systems_provisioned: boolean;
  buddy_mentor_id?: number;
  probation_status: string;
}

interface StaffListWithOnboardingStatusProps {
  staffMembers: StaffMember[];
  onboardingData: Map<number, OnboardingData>;
  onViewOnboarding?: (onboardingId: number) => void;
  isLoading?: boolean;
}

export const StaffListWithOnboardingStatus: React.FC<StaffListWithOnboardingStatusProps> = ({
  staffMembers,
  onboardingData,
  onViewOnboarding,
  isLoading = false,
}) => {
  const { t } = useTranslation()
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-status-success-100 text-status-success-800 dark:bg-status-success-900/20 dark:text-status-success-300';
      case 'in_progress':
        return 'bg-earth-100 text-earth-800 dark:bg-earth-800/20 dark:text-lsc-rose-light';
      case 'pending':
        return 'bg-status-warning-100 text-status-warning-800 dark:bg-status-warning-900/20 dark:text-status-warning-300';
      case 'on_hold':
        return 'bg-status-danger-100 text-status-danger-800 dark:bg-status-danger-900/20 dark:text-status-danger-300';
      default:
        return 'bg-earth-100 dark:bg-earth-700 text-earth-800 dark:text-earth-100';
    }
  };

  const getProbationColor = (status: string) => {
    switch (status) {
      case 'passed':
        return 'text-status-success-600';
      case 'failed':
        return 'text-status-danger-600';
      case 'active':
        return 'text-lsc-rose dark:text-lsc-rose-light';
      case 'extended':
        return 'text-status-warning-600';
      default:
        return 'text-lsc-dark/70 dark:text-lsc-cream/70';
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="motion-safe:animate-spin rounded-full h-8 w-8 border-b-2 border-earth-900 dark:border-earth-50"></div>
      </div>
    );
  }

  return (
    <div className="border rounded-lg overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="bg-earth-50 dark:bg-earth-900">
            <TableHead>Staff Member</TableHead>
            <TableHead>Position</TableHead>
            <TableHead>Onboarding Status</TableHead>
            <TableHead>Progress</TableHead>
            <TableHead className="text-center">Policies</TableHead>
            <TableHead className="text-center">Systems</TableHead>
            <TableHead>Probation</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {staffMembers.map((staff) => {
            const onboarding = onboardingData.get(staff.id);

            return (
              <TableRow key={staff.id} className={!onboarding ? 'opacity-60' : ''}>
                <TableCell>
                  <div>
                    <p className="font-medium">{staff.name}</p>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{staff.email}</p>
                  </div>
                </TableCell>
                <TableCell>
                  <div>
                    <p className="text-sm font-medium">{staff.position}</p>
                    <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">{staff.department}</p>
                  </div>
                </TableCell>
                <TableCell>
                  {onboarding ? (
                    <Badge className={getStatusColor(onboarding.status)}>
                      {onboarding.status}
                    </Badge>
                  ) : (
                    <Badge variant="outline">Not Started</Badge>
                  )}
                </TableCell>
                <TableCell>
                  {onboarding ? (
                    <div className="flex items-center gap-2">
                      <Progress value={onboarding.progress_percentage} className="h-2 w-24" />
                      <span className="text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 whitespace-nowrap">
                        {onboarding.progress_percentage}%
                      </span>
                    </div>
                  ) : (
                    <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">-</span>
                  )}
                </TableCell>
                <TableCell className="text-center">
                  {onboarding ? (
                    onboarding.all_policies_acknowledged ? (
                      <span title="All policies acknowledged"><CheckCircle2 className="w-5 h-5 text-status-success-600 mx-auto" /></span>
                    ) : (
                      <span title="Pending policies"><AlertCircle className="w-5 h-5 text-status-warning-600 mx-auto" /></span>
                    )
                  ) : (
                    <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">-</span>
                  )}
                </TableCell>
                <TableCell className="text-center">
                  {onboarding ? (
                    onboarding.all_systems_provisioned ? (
                      <span title="All systems provisioned"><CheckCircle2 className="w-5 h-5 text-status-success-600 mx-auto" /></span>
                    ) : (
                      <span title="Pending system access"><AlertCircle className="w-5 h-5 text-status-warning-600 mx-auto" /></span>
                    )
                  ) : (
                    <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">-</span>
                  )}
                </TableCell>
                <TableCell>
                  {onboarding && onboarding.probation_status && (
                    <Badge
                      variant="outline"
                      className={`${getProbationColor(onboarding.probation_status)} border-current`}
                    >
                      {onboarding.probation_status}
                    </Badge>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  {onboarding && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onViewOnboarding?.(onboarding.id)}
                      className="gap-2"
                    >
                      <Eye className="w-4 h-4" />
                      View
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      {staffMembers.length === 0 && (
        <div className="text-center py-12">
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">{t('components.staff.staffListWithOnboardingStatus.noStaffMembersFound')}</p>
        </div>
      )}
    </div>
  );
};
