import React, { useState } from 'react';
import { CheckCircle, AlertCircle, Archive, Share2 } from 'lucide-react';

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

export const PreVacationTaskTriage: React.FC<Props> = ({ vacationStart, vacationEnd, onTasksProcessed }) => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [completed, setCompleted] = useState(0);

  const daysBefore = Math.ceil((vacationStart.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));

  const updateTaskStatus = (taskId: string, newStatus: Task['status']) => {
    setTasks(prev => {
      const updated = prev.map(t => t.id === taskId ? { ...t, status: newStatus } : t);
      if (newStatus !== 'pending') {
        setCompleted(prev => prev + 1);
      }
      return updated;
    });
  };

  const getPriorityColor = (priority: string) => {
    const colors: Record<string, string> = {
      high: 'bg-red-100 border-red-300 text-red-700',
      medium: 'bg-yellow-100 border-yellow-300 text-yellow-700',
      low: 'bg-green-100 border-green-300 text-green-700',
    };
    return colors[priority] || colors.medium;
  };

  const getPriorityBadge = (priority: string) => {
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
    <div className="bg-white rounded-lg shadow-lg p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-earth-900 mb-2">Pre-Vacation Task Triage</h2>
        <p className="text-earth-600">
          You have <span className="font-semibold">{daysBefore}</span> days to prepare.
          Get organized and delegate strategically.
        </p>
      </div>

      {/* Timeline */}
      <div className="mb-6 p-4 bg-indigo-50 rounded-lg border border-indigo-200">
        <h3 className="font-semibold text-indigo-900 mb-3">Timeline</h3>
        <div className="grid grid-cols-3 gap-4">
          <div className="text-center">
            <p className="text-2xl font-bold text-indigo-600">{daysBefore}</p>
            <p className="text-xs text-indigo-700">Days to prepare</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-indigo-600">{vacationStart.toLocaleDateString()}</p>
            <p className="text-xs text-indigo-700">Vacation starts</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-indigo-600">Return refreshed</p>
            <p className="text-xs text-indigo-700">{vacationEnd.toLocaleDateString()}</p>
          </div>
        </div>
      </div>

      {/* Progress */}
      <div className="mb-6">
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm font-medium text-earth-700">Task Preparation</span>
          <span className="text-sm font-bold text-indigo-600">{completedCount}/{tasks.length}</span>
        </div>
        <div className="w-full bg-earth-200 rounded-full h-2">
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
          <h3 className="font-semibold text-earth-900 mb-3 flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-red-600" />
            Complete Before You Leave (Critical)
          </h3>
          <div className="space-y-2 bg-red-50 rounded-lg p-4 border border-red-200">
            <div className="text-sm text-red-700">
              <p className="font-medium mb-2">Examples:</p>
              <ul className="list-disc list-inside space-y-1 text-xs">
                <li>Submit critical reports or approvals</li>
                <li>Finalize project deliverables</li>
                <li>Close urgent client communications</li>
                <li>Ensure critical systems are running</li>
                <li>Brief coverage person on urgent items</li>
              </ul>
            </div>
            <input
              type="text"
              placeholder="Add a critical task..."
              className="w-full mt-3 px-3 py-2 border border-red-300 rounded text-sm focus:ring-2 focus:ring-red-500 focus:border-transparent"
            />
          </div>
        </div>

        {/* Delegate */}
        <div>
          <h3 className="font-semibold text-earth-900 mb-3 flex items-center gap-2">
            <Share2 className="w-5 h-5 text-blue-600" />
            Delegate (Auto-Assign to Coverage)
          </h3>
          <div className="space-y-2 bg-blue-50 rounded-lg p-4 border border-blue-200">
            <div className="text-sm text-blue-700">
              <p className="font-medium mb-2">Examples:</p>
              <ul className="list-disc list-inside space-y-1 text-xs">
                <li>Regular team meetings</li>
                <li>Non-critical project updates</li>
                <li>Routine client check-ins</li>
                <li>Standard administrative tasks</li>
                <li>Training or mentoring sessions</li>
              </ul>
            </div>
            <div className="flex gap-2 mt-3">
              <input
                type="text"
                placeholder="Task to delegate..."
                className="flex-1 px-3 py-2 border border-blue-300 rounded text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <select className="px-3 py-2 border border-blue-300 rounded text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                <option>Assign to...</option>
                <option>Coverage Manager</option>
              </select>
            </div>
          </div>
        </div>

        {/* Postpone */}
        <div>
          <h3 className="font-semibold text-earth-900 mb-3 flex items-center gap-2">
            <Archive className="w-5 h-5 text-purple-600" />
            Postpone (Until After Return)
          </h3>
          <div className="space-y-2 bg-purple-50 rounded-lg p-4 border border-purple-200">
            <div className="text-sm text-purple-700">
              <p className="font-medium mb-2">Examples:</p>
              <ul className="list-disc list-inside space-y-1 text-xs">
                <li>Long-term project planning</li>
                <li>Non-urgent strategy discussions</li>
                <li>Professional development activities</li>
                <li>Performance reviews (can wait)</li>
                <li>New initiatives or experiments</li>
              </ul>
            </div>
            <input
              type="text"
              placeholder="Add a postponable task..."
              className="w-full mt-3 px-3 py-2 border border-purple-300 rounded text-sm focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            />
          </div>
        </div>
      </div>

      {/* Quick Checklist */}
      <div className="mt-8 p-6 bg-green-50 border border-green-200 rounded-lg">
        <h3 className="font-semibold text-green-900 mb-4 flex items-center gap-2">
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
            <label key={idx} className="flex items-center gap-3 cursor-pointer hover:bg-white p-2 rounded transition-colors">
              <input type="checkbox" className="w-4 h-4 text-green-600 rounded" />
              <span className="text-sm text-green-900">{item}</span>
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
