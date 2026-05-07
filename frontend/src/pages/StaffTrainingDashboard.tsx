/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Staff Training Dashboard - Consolidated training hub.
 *
 * Thin shell after the Wave 0 split: handles auth gating, URL-driven tab
 * state, and the WAI-ARIA tablist + tabpanel scaffolding. Tab content lives
 * in `components/training/tabs/`.
 *
 * Wave 2: adds a manager-only "Team" tab, surfaced only when the current
 * user has at least one direct report linked via StaffOnboarding.manager_id.
 * Non-managers never see the tab; if they navigate to ?tab=team directly,
 * we fall back to the Courses tab.
 */
import React, { useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2, BookOpen, Award, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import { useTranslation } from '@/i18n';
import { useAuth } from '../contexts/AuthContext';
import { AdminShell } from '../components/shells/AdminShell';
import {
  TrainingTabNav,
  tabIdFor,
  panelIdFor,
  CoursesTab,
  SkillsTab,
  TeamTab,
  useTeamMembership,
  type TrainingTabDescriptor,
  type TrainingTab,
} from '../components/training';

export default function StaffTrainingDashboard(): React.ReactElement {
  const { t } = useTranslation();
  const { user, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const isStaff = !!user && user.role !== 'patron';

  // Only fetch team progress for staff users — patrons would 403 (handled in
  // the API client by returning [], but we skip the request entirely to be tidy).
  const { hasReports, isLoading: teamLoading } = useTeamMembership(isStaff);

  const requestedTab = (searchParams.get('tab') as TrainingTab) || 'courses';

  // If a non-manager tries to deep-link ?tab=team, fall back to courses.
  // While teamLoading is true we don't yet know — keep the requested tab
  // tentatively so the panel renders once data arrives, but never resolve to
  // 'team' if hasReports turns out false.
  const activeTab: TrainingTab = useMemo(() => {
    if (requestedTab !== 'team') return requestedTab;
    if (teamLoading) return 'team';
    return hasReports ? 'team' : 'courses';
  }, [requestedTab, hasReports, teamLoading]);

  // Sync the URL when we forcibly redirect away from ?tab=team for a non-manager.
  useEffect(() => {
    if (
      requestedTab === 'team' &&
      !teamLoading &&
      !hasReports &&
      activeTab !== 'team'
    ) {
      setSearchParams({ tab: activeTab }, { replace: true });
    }
  }, [requestedTab, teamLoading, hasReports, activeTab, setSearchParams]);

  const setActiveTab = (tab: TrainingTab) => {
    setSearchParams({ tab });
  };

  useEffect(() => {
    if (!authLoading && (!user || user.role === 'patron')) {
      toast.error(t('toast.acquisitionManagement.staffAccessRequired'));
      navigate('/account');
    }
  }, [authLoading, user, navigate, t]);

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange dark:text-lsc-orange-light" />
      </div>
    );
  }

  if (!user || user.role === 'patron') {
    return <></>;
  }

  const tabs: TrainingTabDescriptor[] = [
    { id: 'courses', label: 'Course Training', icon: BookOpen },
    { id: 'skills', label: 'Skills Training', icon: Award },
    ...(hasReports
      ? [{ id: 'team' as const, label: 'Team', icon: Users }]
      : []),
  ];

  return (
    <AdminShell title="Training Center" subtitle={t('staffTrainingDashboard.manageYourTrainingAndSkill')}>
      <TrainingTabNav activeTab={activeTab} onTabChange={setActiveTab} tabs={tabs} />

      {activeTab === 'courses' && (
        <div
          role="tabpanel"
          id={panelIdFor('courses')}
          aria-labelledby={tabIdFor('courses')}
          tabIndex={0}
          className="space-y-6 focus:outline-none"
        >
          <CoursesTab />
        </div>
      )}

      {activeTab === 'skills' && (
        <div
          role="tabpanel"
          id={panelIdFor('skills')}
          aria-labelledby={tabIdFor('skills')}
          tabIndex={0}
          className="space-y-6 focus:outline-none"
        >
          <SkillsTab />
        </div>
      )}

      {activeTab === 'team' && hasReports && (
        <div
          role="tabpanel"
          id={panelIdFor('team')}
          aria-labelledby={tabIdFor('team')}
          tabIndex={0}
          className="space-y-6 focus:outline-none"
        >
          <TeamTab />
        </div>
      )}
    </AdminShell>
  );
}
