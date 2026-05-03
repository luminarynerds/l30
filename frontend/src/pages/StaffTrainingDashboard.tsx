/**
 * Staff Training Dashboard - Consolidated training hub.
 *
 * Thin shell after the Wave 0 split: handles auth gating, URL-driven tab
 * state, and the WAI-ARIA tablist + tabpanel scaffolding. Tab content lives
 * in `components/training/tabs/`.
 */
import React, { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2, BookOpen, Award } from 'lucide-react';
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
  type TrainingTabDescriptor,
  type TrainingTab,
} from '../components/training';

export default function StaffTrainingDashboard(): React.ReactElement {
  const { t } = useTranslation();
  const { user, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const activeTab = (searchParams.get('tab') as TrainingTab) || 'courses';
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
    </AdminShell>
  );
}
