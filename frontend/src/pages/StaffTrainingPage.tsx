import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { StaffSidebar } from './StaffDashboardPage';
import { SkillsList } from '../components/training/SkillsList';
import { SkillCreate } from '../components/training/SkillCreate';
import { SkillEdit } from '../components/training/SkillEdit';
import { SkillAssessment } from '../components/training/SkillAssessment';
import { SkillUserProgress } from '../components/training/SkillUserProgress';
import type { Skill } from '../components/training/types';
import { Loader2, CheckCircle, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';

type View = 'list' | 'create' | 'edit' | 'assessment' | 'progress';

export default function StaffTrainingPage(): React.ReactElement {
  const { user, isLoading: authLoading, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [currentView, setCurrentView] = useState<View>('list');
  const [selectedSkill, setSelectedSkill] = useState<Skill | null>(null);
  const [listKey, setListKey] = useState(0);

  // Toast handler
  const showToast = (message: string, type: 'success' | 'error') => {
    if (type === 'success') {
      toast.success(message, {
        icon: <CheckCircle aria-hidden="true" className="w-5 h-5 text-lsc-orange" />,
        style: {
          background: '#F6F8F7',
          color: '#4A6B5D',
          border: '1px solid #7A8F85',
        },
      });
    } else {
      toast.error(message, {
        icon: <XCircle aria-hidden="true" className="w-5 h-5 text-red-600" />,
        style: {
          background: '#FFF5F5',
          color: '#991B1B',
          border: '1px solid #FECACA',
        },
      });
    }
  };

  // Handlers
  const handleAddClick = () => {
    setSelectedSkill(null);
    setCurrentView('create');
    setCurrentView('create');
  };

  const handleEditClick = (skill: Skill) => {
    setSelectedSkill(skill);
    setCurrentView('edit');
  };

  const handleViewClick = (skill: Skill) => {
    setSelectedSkill(skill);
    setCurrentView('progress');
  };

  const handleAssessmentClick = (skill: Skill) => {
    setSelectedSkill(skill);
    setCurrentView('assessment');
  };

  const handleCreateSuccess = () => {
    setListKey((prev) => prev + 1);
    setCurrentView('list');
  };

  const handleEditSuccess = () => {
    setListKey((prev) => prev + 1);
    setCurrentView('list');
  };

  const handleCloseModal = () => {
    setCurrentView('list');
    setSelectedSkill(null);
  };

  // Auth checks
  React.useEffect(() => {
    if (!authLoading && (!isAuthenticated || (user && user.role === 'PATRON'))) {
      toast.error('Staff access required');
      navigate('/account');
    }
  }, [authLoading, isAuthenticated, user, navigate]);

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-lsc-orange dark:text-lsc-orange" />
      </div>
    );
  }

  if (!isAuthenticated || !user || user.role === 'PATRON') {
    return <></>;
  }

  return (
    <div className="min-h-screen">
      <div className="flex flex-col lg:flex-row gap-6">
        <StaffSidebar activeTab="training" />

        <main className="flex-1 min-w-0">
          {/* Main Content */}
          {currentView === 'list' && (
            <SkillsList
              key={listKey}
              onAddClick={handleAddClick}
              onEditClick={handleEditClick}
              onViewClick={handleViewClick}
              onAssessmentClick={handleAssessmentClick}
            />
          )}

          {/* Create Modal */}
          <SkillCreate
            isOpen={currentView === 'create'}
            onClose={handleCloseModal}
            onSuccess={handleCreateSuccess}
            onShowToast={showToast}
          />

          {/* Edit Modal */}
          <SkillEdit
            isOpen={currentView === 'edit'}
            skill={selectedSkill}
            onClose={handleCloseModal}
            onSuccess={handleEditSuccess}
            onShowToast={showToast}
          />

          {/* Assessment Modal */}
          <SkillAssessment
            isOpen={currentView === 'assessment'}
            skillId={selectedSkill?.id || null}
            skillName={selectedSkill?.name || null}
            onClose={handleCloseModal}
            onSuccess={() => {
              setListKey((prev) => prev + 1);
              setCurrentView('list');
            }}
            onShowToast={showToast}
          />

          {/* User Progress Modal */}
          <SkillUserProgress
            isOpen={currentView === 'progress'}
            skillId={selectedSkill?.id || null}
            skillName={selectedSkill?.name || null}
            onClose={handleCloseModal}
            onShowToast={showToast}
          />
        </main>
      </div>
    </div>
  );
}
