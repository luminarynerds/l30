import React, { useState } from 'react';
import { Mail, AlertCircle, CheckCircle, MessageSquare } from 'lucide-react';

interface InboxPhase {
  phase: number;
  date: string;
  focus: string;
  percentage: number;
  emoji: string;
  description: string;
}

interface Props {
  returnDate: Date;
  vacationDays: number;
}

export const GradualInboxReturn: React.FC<Props> = ({ returnDate, vacationDays }) => {
  const [selectedPhase, setSelectedPhase] = useState<number>(1);

  const phases: InboxPhase[] = [
    {
      phase: 1,
      date: returnDate.toLocaleDateString(),
      focus: 'Critical & Urgent Only',
      percentage: 10,
      emoji: '🚨',
      description: 'Only fire-fighting emails and urgent blockers reach your inbox. Real emergencies only.',
    },
    {
      phase: 2,
      date: new Date(returnDate.getTime() + 24 * 60 * 60 * 1000).toLocaleDateString(),
      focus: 'Important + Follow-ups',
      percentage: 40,
      emoji: '⚠️',
      description: 'Important items and follow-ups to urgent matters are now visible.',
    },
    {
      phase: 3,
      date: new Date(returnDate.getTime() + 48 * 60 * 60 * 1000).toLocaleDateString(),
      focus: 'Everything',
      percentage: 100,
      emoji: '📬',
      description: 'Full inbox resumed. You\'re back to normal flow.',
    },
  ];

  const currentPhase = phases[selectedPhase - 1]!;

  return (
    <div className="bg-white dark:bg-earth-800 rounded-lg shadow-lg p-6">
      <div className="flex items-center gap-3 mb-6">
        <Mail className="w-6 h-6 text-indigo-600" />
        <div>
          <h2 className="text-2xl font-bold text-earth-900 dark:text-earth-50">Gradual Inbox Return</h2>
          <p className="text-sm text-earth-600 dark:text-earth-300">{'Ease back in without being buried'}</p>
        </div>
      </div>

      {/* Info Box */}
      <div className="mb-6 p-4 bg-earth-50 dark:bg-earth-800/20 border border-earth-200 dark:border-earth-700 rounded-lg">
        <p className="text-sm text-earth-900 dark:text-earth-200">
          After {vacationDays} wonderful days away, your messages are staggered to come in gradually over the next 3 days.
          No surprises. No overwhelm. Just smooth reintegration.
        </p>
      </div>

      {/* Phase Selector */}
      <div className="grid grid-cols-3 gap-3 mb-8">
        {phases.map(phase => (
          <button
            key={phase.phase}
            onClick={() => setSelectedPhase(phase.phase)}
            className={`p-4 rounded-lg border-2 transition-all ${
              selectedPhase === phase.phase
                ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-900/20'
                : 'border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-800 hover:border-indigo-300'
            }`}
          >
            <p className="text-2xl mb-1">{phase.emoji}</p>
            <p className="text-xs font-semibold text-earth-900 dark:text-earth-50">Day {phase.phase}</p>
            <p className="text-xs text-earth-600 dark:text-earth-300 mt-1">{phase.date}</p>
            <p className="text-xs font-medium text-indigo-600 mt-2">{phase.percentage}%</p>
          </button>
        ))}
      </div>

      {/* Current Phase Details */}
      <div className="mb-8 p-6 bg-gradient-to-br from-indigo-50 to-blue-50 dark:from-indigo-900/20 dark:to-blue-900/20 rounded-lg border-2 border-indigo-200 dark:border-indigo-800">
        <div className="flex items-start gap-4 mb-4">
          <div className="text-3xl">{currentPhase.emoji}</div>
          <div className="flex-1">
            <h3 className="text-lg font-bold text-earth-900 dark:text-earth-50 mb-1">Day {currentPhase.phase}: {currentPhase.focus}</h3>
            <p className="text-earth-700 dark:text-earth-200">{currentPhase.description}</p>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-4">
          <div className="flex justify-between mb-2">
            <span className="text-xs font-medium text-earth-700 dark:text-earth-200">Inbox Visibility</span>
            <span className="text-xs font-bold text-indigo-600">{currentPhase.percentage}%</span>
          </div>
          <div className="w-full bg-earth-200 dark:bg-earth-600 rounded-full h-3">
            <div
              className="bg-gradient-to-r from-indigo-500 to-blue-500 h-3 rounded-full transition-all"
              style={{ width: `${currentPhase.percentage}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* What You'll See */}
      <div className="space-y-4 mb-8">
        <h3 className="font-semibold text-earth-900 dark:text-earth-50">What You'll See on Day {currentPhase.phase}</h3>

        {selectedPhase === 1 && (
          <div className="space-y-3">
            <div className="p-3 bg-red-50 dark:bg-red-900/20 border-l-4 border-red-500 rounded">
              <p className="font-medium text-red-900 dark:text-red-100 flex items-center gap-2 mb-1">
                <AlertCircle className="w-4 h-4" /> Critical Infrastructure Issues
              </p>
              <p className="text-sm text-red-700 dark:text-red-300">{'System down alerts, security issues, production failures'}</p>
            </div>
            <div className="p-3 bg-orange-50 dark:bg-orange-900/20 border-l-4 border-orange-500 rounded">
              <p className="font-medium text-orange-900 dark:text-orange-100 flex items-center gap-2 mb-1">
                <AlertCircle className="w-4 h-4" /> Urgent Client Issues
              </p>
              <p className="text-sm text-orange-700 dark:text-orange-300">{'Major client escalations, lost deals, contract issues'}</p>
            </div>
            <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 border-l-4 border-yellow-500 rounded">
              <p className="font-medium text-yellow-900 dark:text-yellow-100 flex items-center gap-2 mb-1">
                <AlertCircle className="w-4 h-4" /> Executive Priorities
              </p>
              <p className="text-sm text-yellow-700 dark:text-yellow-300">{'Direct messages from leadership needing immediate attention'}</p>
            </div>
          </div>
        )}

        {selectedPhase === 2 && (
          <div className="space-y-3">
            <div className="p-3 bg-earth-50 dark:bg-earth-800/20 border-l-4 border-brand-accent/50 rounded">
              <p className="font-medium text-earth-900 dark:text-earth-200 flex items-center gap-2 mb-1">
                <CheckCircle className="w-4 h-4" /> Important Project Updates
              </p>
              <p className="text-sm text-brand-accent dark:text-brand-accent-light">{'Project status changes, milestone completions, deadline changes'}</p>
            </div>
            <div className="p-3 bg-purple-50 dark:bg-purple-900/20 border-l-4 border-purple-500 rounded">
              <p className="font-medium text-purple-900 dark:text-purple-100 flex items-center gap-2 mb-1">
                <MessageSquare className="w-4 h-4" /> Team Messages
              </p>
              <p className="text-sm text-purple-700 dark:text-purple-300">{'Follow-ups from urgent emails, team collaboration items'}</p>
            </div>
            <div className="p-3 bg-indigo-50 dark:bg-indigo-900/20 border-l-4 border-indigo-500 rounded">
              <p className="font-medium text-indigo-900 dark:text-indigo-100 flex items-center gap-2 mb-1">
                <CheckCircle className="w-4 h-4" /> Key Decisions Made
              </p>
              <p className="text-sm text-indigo-700 dark:text-indigo-300">{'Important decisions you should be aware of'}</p>
            </div>
          </div>
        )}

        {selectedPhase === 3 && (
          <div className="space-y-3">
            <div className="p-3 bg-green-50 dark:bg-green-900/20 border-l-4 border-green-500 rounded">
              <p className="font-medium text-green-900 dark:text-green-100 flex items-center gap-2 mb-1">
                <CheckCircle className="w-4 h-4" /> Full Inbox Restored
              </p>
              <p className="text-sm text-green-700 dark:text-green-300">{'All messages, notifications, and regular flow resume'}</p>
            </div>
            <div className="p-3 bg-green-50 dark:bg-green-900/20 border-l-4 border-green-500 rounded">
              <p className="font-medium text-green-900 dark:text-green-100 flex items-center gap-2 mb-1">
                <CheckCircle className="w-4 h-4" /> You're Back to Normal
              </p>
              <p className="text-sm text-green-700 dark:text-green-300">{'You\'ve eased back in smoothly and are fully caught up'}</p>
            </div>
          </div>
        )}
      </div>

      {/* Tips */}
      <div className="p-6 bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-lg border border-purple-200 dark:border-purple-800">
        <h3 className="font-semibold text-earth-900 dark:text-earth-50 mb-3">Return Tips</h3>
        <ul className="space-y-2 text-sm text-earth-700 dark:text-earth-200">
          <li className="flex gap-2">
            <span className="text-purple-600">✓</span>
            <span>{'Start your day with a quick team sync to get context'}</span>
          </li>
          <li className="flex gap-2">
            <span className="text-purple-600">✓</span>
            <span>{'Don\'t try to catch up on everything at once'}</span>
          </li>
          <li className="flex gap-2">
            <span className="text-purple-600">✓</span>
            <span>{'Prioritize critical items, skim lower-priority updates'}</span>
          </li>
          <li className="flex gap-2">
            <span className="text-purple-600">✓</span>
            <span>{'Take time to reconnect with colleagues'}</span>
          </li>
          <li className="flex gap-2">
            <span className="text-purple-600">✓</span>
            <span>{'Remember: You\'re still benefiting from your time off'}</span>
          </li>
        </ul>
      </div>

      {/* Celebration */}
      <div className="mt-6 p-4 text-center bg-gradient-to-r from-indigo-600 to-blue-600 text-white rounded-lg">
        <p className="font-bold text-lg mb-1">Welcome Back! 🎉</p>
        <p className="text-sm text-indigo-100">
          You're refreshed, the team handled things well, and you're easing back in smoothly.
          Welcome back to your better self.
        </p>
      </div>
    </div>
  );
};
