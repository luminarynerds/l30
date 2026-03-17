import React, { useState } from 'react';
import { CheckCircle, AlertCircle, Archive, Share2 } from 'lucide-react';
import { useTranslation } from '@/i18n'

interface Task {
  id: string;
  title: string;
  priority: 'high' | 'medium' | 'low';
  status: 'pending' | 'completed' | 'delegated' | 'postponed';
  dueDate?: string;
  assignee?: string;
}

interface Props {
  vacationStart: Date;
  vacationEnd: Date;
  onTasksProcessed?: (processed: Task[]) => void;
}

export const PreVacationTaskTriage: React.FC<Props> = ({ vacationStart, vacationEnd, onTasksProcessed: _onTasksProcessed }) => {
  const { t } = useTranslation()
  const [tasks, setTasks] = useState<Task[]>([]);
  const [_completed, setCompleted] = useState(0);

  const daysBefore = Math.ceil((vacationStart.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));

  const _updateTaskStatus = (taskId: string, newStatus: Task['status']) => {
    setTasks(prev => {
      const updated = prev.map(t => t.id === taskId ? { ...t, status: newStatus } : t);
      if (newStatus !== 'pending') {
        setCompleted(prev => prev + 1);
      }
      return updated;
    });
  };

  const _getPriorityColor = (priority: string) => {
    const colors: Record<string, string> = {
      high: 'bg-red-100 dark:bg-red-900/30 border-red-300 dark:border-red-700 text-red-700 dark:text-red-300',
      medium: 'bg-yellow-100 dark:bg-yellow-900/30 border-yellow-300 dark:border-yellow-700 text-yellow-700 dark:text-yellow-300',
      low: 'bg-green-100 dark:bg-green-900/30 border-green-300 dark:border-green-700 text-green-700 dark:text-green-300',
    };
    return colors[priority] || colors.medium;
  };

  const _getPriorityBadge = (priority: string) => {
    const icons: Record<string, string> = {
      high: '🔴',
      medium: '🟡',
      low: '🟢',
    };
    return icons[priority] || '🟡';
  };

  const completedCount = tasks.filter(t => t.status !== 'pending').length;
  const completionPercent = tasks.length > 0 ? (completedCount / tasks.length) * 100 : 0;

  return (
    <div className="bg-white dark:bg-earth-800 rounded-lg shadow-lg p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-earth-900 dark:text-earth-50 mb-2">Pre-Vacation Task Triage</h2>
        <p className="text-earth-600 dark:text-earth-300">
          You have <span className="font-semibold">{daysBefore}</span> days to prepare.
          Get organized and delegate strategically.
        </p>
      </div>

      {/* Timeline */}
      <div className="mb-6 p-4 bg-indigo-50 dark:bg-indigo-900/20 rounded-lg border border-indigo-200 dark:border-indigo-800">
        <h3 className="font-semibold text-indigo-900 dark:text-indigo-200 mb-3">Timeline</h3>
        <div className="grid grid-cols-3 gap-4">
          <div className="text-center">
            <p className="text-2xl font-bold text-indigo-600">{daysBefore}</p>
            <p className="text-xs text-indigo-700 dark:text-indigo-300">Days to prepare</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-indigo-600">{vacationStart.toLocaleDateString()}</p>
            <p className="text-xs text-indigo-700 dark:text-indigo-300">Vacation starts</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-indigo-600">Return refreshed</p>
            <p className="text-xs text-indigo-700 dark:text-indigo-300">{vacationEnd.toLocaleDateString()}</p>
          </div>
        </div>
      </div>

      {/* Progress */}
      <div className="mb-6">
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm font-medium text-earth-700 dark:text-earth-200">Task Preparation</span>
          <span className="text-sm font-bold text-indigo-600">{completedCount}/{tasks.length}</span>
        </div>
        <div className="w-full bg-earth-200 dark:bg-earth-600 rounded-full h-2">
          <div
            className="bg-gradient-to-r from-indigo-500 to-blue-500 h-2 rounded-full transition-all"
            style={{ width: `${Math.min(completionPercent, 100)}%` }}
          ></div>
        </div>
      </div>

      {/* Task Categories */}
      <div className="space-y-6">
        {/* Before You Go - High Priority */}
        <div>
          <h3 className="font-semibold text-earth-900 dark:text-earth-50 mb-3 flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-red-600" />
            Complete Before You Leave (Critical)
          </h3>
          <div className="space-y-2 bg-red-50 dark:bg-red-900/20 rounded-lg p-4 border border-red-200 dark:border-red-800">
            <div className="text-sm text-red-700 dark:text-red-300">
              <p className="font-medium mb-2">Examples:</p>
              <ul className="list-disc list-inside space-y-1 text-xs">
                <li>{t('components.pto.preVacationTaskTriage.submitCriticalReportsOrApprovals')}</li>
                <li>Finalize project deliverables</li>
                <li>{t('components.pto.preVacationTaskTriage.closeUrgentClientCommunications')}</li>
                <li>{t('components.pto.preVacationTaskTriage.ensureCriticalSystemsAreRunning')}</li>
                <li>{t('components.pto.preVacationTaskTriage.briefCoveragePersonOnUrgent')}</li>
              </ul>
            </div>
            <input
              type="text"
              placeholder={t('components.pto.preVacationTaskTriage.addACriticalTask')}
              className="w-full mt-3 px-3 py-2 border border-red-300 dark:border-red-700 rounded text-sm focus:ring-2 focus:ring-red-500 focus:border-transparent placeholder-earth-400 dark:placeholder-earth-500"
            />
          </div>
        </div>

        {/* Delegate */}
        <div>
          <h3 className="font-semibold text-earth-900 dark:text-earth-50 mb-3 flex items-center gap-2">
            <Share2 className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
            Delegate (Auto-Assign to Coverage)
          </h3>
          <div className="space-y-2 bg-earth-50 dark:bg-earth-800/20 rounded-lg p-4 border border-earth-200 dark:border-earth-700">
            <div className="text-sm text-lsc-orange dark:text-lsc-orange-light">
              <p className="font-medium mb-2">Examples:</p>
              <ul className="list-disc list-inside space-y-1 text-xs">
                <li>Regular team meetings</li>
                <li>Non-critical project updates</li>
                <li>Routine client check-ins</li>
                <li>Standard administrative tasks</li>
                <li>{t('components.pto.preVacationTaskTriage.trainingOrMentoringSessions')}</li>
              </ul>
            </div>
            <div className="flex gap-2 mt-3">
              <input
                type="text"
                placeholder="Task to delegate..."
                className="flex-1 px-3 py-2 border border-earth-300 dark:border-earth-500 rounded text-sm focus:ring-2 focus:ring-lsc-orange dark:focus:ring-lsc-orange-light focus:border-transparent placeholder-earth-400 dark:placeholder-earth-500"
              />
              <select className="px-3 py-2 border border-earth-300 dark:border-earth-500 rounded text-sm focus:ring-2 focus:ring-lsc-orange dark:focus:ring-lsc-orange-light focus:border-transparent placeholder-earth-400 dark:placeholder-earth-500">
                <option>Assign to...</option>
                <option>Coverage Manager</option>
              </select>
            </div>
          </div>
        </div>

        {/* Postpone */}
        <div>
          <h3 className="font-semibold text-earth-900 dark:text-earth-50 mb-3 flex items-center gap-2">
            <Archive className="w-5 h-5 text-purple-600" />
            Postpone (Until After Return)
          </h3>
          <div className="space-y-2 bg-purple-50 dark:bg-purple-900/20 rounded-lg p-4 border border-purple-200 dark:border-purple-800">
            <div className="text-sm text-purple-700 dark:text-purple-300">
              <p className="font-medium mb-2">Examples:</p>
              <ul className="list-disc list-inside space-y-1 text-xs">
                <li>Long-term project planning</li>
                <li>Non-urgent strategy discussions</li>
                <li>Professional development activities</li>
                <li>{t('components.pto.preVacationTaskTriage.performanceReviewsCanWait')}</li>
                <li>{t('components.pto.preVacationTaskTriage.newInitiativesOrExperiments')}</li>
              </ul>
            </div>
            <input
              type="text"
              placeholder={t('components.pto.preVacationTaskTriage.addAPostponableTask')}
              className="w-full mt-3 px-3 py-2 border border-purple-300 dark:border-purple-700 rounded text-sm focus:ring-2 focus:ring-purple-500 focus:border-transparent placeholder-earth-400 dark:placeholder-earth-500"
            />
          </div>
        </div>
      </div>

      {/* Quick Checklist */}
      <div className="mt-8 p-6 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
        <h3 className="font-semibold text-green-900 dark:text-green-200 mb-4 flex items-center gap-2">
          <CheckCircle className="w-5 h-5 text-green-600" />
          Final Pre-Vacation Checklist
        </h3>
        <div className="space-y-3">
          {[
            'Set out-of-office auto-reply with return date',
            'Forward urgent calls/emails to coverage person',
            'Document access credentials needed for emergencies',
            'Leave contact info for real emergencies only',
            'Clear your desk and secure any sensitive documents',
            'Set laptop to "away" and disable notifications',
            'Remind team of your return date',
            'Set reminder to read gradual inbox return messages',
          ].map((item, idx) => (
            <label key={idx} className="flex items-center gap-3 cursor-pointer hover:bg-white dark:bg-earth-800 dark:hover:bg-earth-800 p-2 rounded transition-colors">
              <input type="checkbox" className="w-4 h-4 text-green-600 rounded" />
              <span className="text-sm text-green-900 dark:text-green-200">{item}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Encouragement */}
      <div className="mt-6 p-4 bg-gradient-to-r from-indigo-600 to-blue-600 text-white rounded-lg">
        <p className="font-medium mb-1">Ready to Disconnect?</p>
        <p className="text-sm text-indigo-100">
          You've prepared your team, delegated smartly, and postponed what can wait.
          You're ready to truly unplug. Enjoy your well-deserved time off! 🎉
        </p>
      </div>
    </div>
  );
};
