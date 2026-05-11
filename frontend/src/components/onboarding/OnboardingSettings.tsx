/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * OnboardingSettings - Settings panel for managing onboarding preferences
 *
 * Features:
 * - Toggle tooltips on/off
 * - Toggle feature highlights
 * - Reset/restart welcome tour
 * - Reset getting started checklist
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  RotateCcw,
  Lightbulb,
  Sparkles,
  CheckCircle,
  HelpCircle,
  AlertTriangle,
  PlayCircle,
} from 'lucide-react';
import { useOnboarding } from '../../contexts/OnboardingContext';
import api from '@/lib/api-client';
import clsx from 'clsx';

interface OnboardingSettingsProps {
  className?: string;
}

export default function OnboardingSettings({ className }: OnboardingSettingsProps): React.ReactElement {
  const {
    showTooltips,
    toggleTooltips,
    showFeatureHighlights,
    toggleFeatureHighlights,
    welcomeWizardCompleted,
    welcomeWizardSkipped,
    resetWelcomeWizard,
    checklistDismissed,
    checklistItems,
    resetChecklist,
    resetAllOnboarding,
    resetTooltips,
  } = useOnboarding();

  const navigate = useNavigate();
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const completedChecklistItems = checklistItems.filter(item => item.completed).length;
  const hasStartedWelcome = welcomeWizardCompleted || welcomeWizardSkipped;

  const handleRedoSetup = async () => {
    try {
      await api.post('/api/v1/patrons/me/onboarding/reset');
    } catch {
      // Continue even if server reset fails
    }
    resetAllOnboarding();
    navigate('/onboarding/welcome');
  };

  return (
    <div className={clsx('space-y-6', className)}>
      {/* Tooltips Section */}
      <div className="p-6 bg-cream dark:bg-earth-800 rounded-xl">
        <div className="flex items-start gap-4">
          <div className="p-2 bg-lsc-rose/10 dark:bg-lsc-rose/20 rounded-lg">
            <Lightbulb className="w-6 h-6 text-lsc-rose dark:text-lsc-rose-light" />
          </div>
          <div className="flex-1">
            <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-1">
              Helpful Tips
            </h3>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
              Show contextual tips and hints throughout the application to help you discover features.
            </p>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={showTooltips}
                onChange={(e) => toggleTooltips(e.target.checked)}
                className="w-5 h-5 text-lsc-rose border-lsc-border dark:border-earth-700 rounded focus:ring-lsc-rose"
              />
              <span className="text-sm text-lsc-dark dark:text-lsc-cream">
                Show helpful tips and tooltips
              </span>
            </label>
            {!showTooltips && (
              <button
                onClick={() => {
                  toggleTooltips(true);
                  resetTooltips();
                }}
                className="mt-3 text-sm text-lsc-rose dark:text-lsc-rose-light hover:underline flex items-center gap-1"
              >
                <RotateCcw className="w-4 h-4" />
                Reset and show all tips again
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Feature Highlights Section */}
      <div className="p-6 bg-cream dark:bg-earth-800 rounded-xl">
        <div className="flex items-start gap-4">
          <div className="p-2 bg-lsc-rose/10 dark:bg-lsc-rose/20 rounded-lg">
            <Sparkles className="w-6 h-6 text-lsc-rose dark:text-lsc-rose-light" />
          </div>
          <div className="flex-1">
            <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-1">
              Feature Highlights
            </h3>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
              Show announcements when new features are added or updated.
            </p>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={showFeatureHighlights}
                onChange={(e) => toggleFeatureHighlights(e.target.checked)}
                className="w-5 h-5 text-lsc-rose border-lsc-border dark:border-earth-700 rounded focus:ring-lsc-rose"
              />
              <span className="text-sm text-lsc-dark dark:text-lsc-cream">
                Show new feature highlights
              </span>
            </label>
          </div>
        </div>
      </div>

      {/* Welcome Tour Section */}
      <div className="p-6 bg-cream dark:bg-earth-800 rounded-xl">
        <div className="flex items-start gap-4">
          <div className="p-2 bg-lsc-rose/10 dark:bg-lsc-rose/20 rounded-lg">
            <HelpCircle className="w-6 h-6 text-lsc-rose dark:text-lsc-rose-light" />
          </div>
          <div className="flex-1">
            <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-1">
              Welcome Tour
            </h3>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
              The welcome tour introduces you to the library's main features and services.
            </p>

            {hasStartedWelcome ? (
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm">
                  {welcomeWizardCompleted ? (
                    <>
                      <CheckCircle className="w-4 h-4 text-status-success-600 dark:text-status-success-400" />
                      <span className="text-status-success-700 dark:text-status-success-400">Tour completed</span>
                    </>
                  ) : (
                    <>
                      <span className="text-lsc-dark/70 dark:text-lsc-cream/70">Tour skipped</span>
                    </>
                  )}
                </div>
                <button
                  onClick={resetWelcomeWizard}
                  className="flex items-center gap-2 px-4 py-2 text-sm bg-lsc-rose/10 dark:bg-lsc-rose/20 text-lsc-rose dark:text-lsc-rose-light rounded-lg hover:bg-lsc-rose/20 dark:hover:bg-lsc-rose/30 transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                  Take the tour again
                </button>
              </div>
            ) : (
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                The welcome tour will appear when you next visit.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Getting Started Checklist Section */}
      <div className="p-6 bg-cream dark:bg-earth-800 rounded-xl">
        <div className="flex items-start gap-4">
          <div className="p-2 bg-lsc-rose/10 dark:bg-lsc-rose/20 rounded-lg">
            <CheckCircle className="w-6 h-6 text-lsc-rose dark:text-lsc-rose-light" />
          </div>
          <div className="flex-1">
            <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-1">
              Getting Started Checklist
            </h3>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
              Track your progress through essential first-time actions.
            </p>

            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm">
                <span className="text-lsc-dark/70 dark:text-lsc-cream/70">
                  Progress: {completedChecklistItems} of {checklistItems.length} completed
                </span>
              </div>

              {/* Progress bar */}
              <div className="h-2 bg-lsc-border dark:bg-earth-600 rounded-full overflow-hidden">
                <div
                  className="h-full bg-lsc-rose transition-all duration-300"
                  style={{ width: `${(completedChecklistItems / checklistItems.length) * 100}%` }}
                />
              </div>

              {checklistDismissed && (
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                  The checklist has been dismissed from your dashboard.
                </p>
              )}

              <button
                onClick={resetChecklist}
                className="flex items-center gap-2 px-4 py-2 text-sm bg-lsc-rose/10 dark:bg-lsc-rose/20 text-lsc-rose dark:text-lsc-rose-light rounded-lg hover:bg-lsc-rose/20 dark:hover:bg-lsc-rose/30 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                Reset checklist
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Redo Setup Wizard Section */}
      <div className="p-6 bg-cream dark:bg-earth-800 rounded-xl">
        <div className="flex items-start gap-4">
          <div className="p-2 bg-lsc-rose/10 dark:bg-lsc-rose/20 rounded-lg">
            <PlayCircle className="w-6 h-6 text-lsc-rose dark:text-lsc-rose-light" />
          </div>
          <div className="flex-1">
            <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-1">
              Redo Setup
            </h3>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
              Re-run the setup wizard to update your reading preferences, home branch, and get a fresh tour of the library.
            </p>
            <button
              onClick={handleRedoSetup}
              className="flex items-center gap-2 px-4 py-2 text-sm bg-lsc-rose text-white rounded-lg hover:bg-lsc-rose/90 transition-colors"
            >
              <PlayCircle className="w-4 h-4" />
              Redo setup wizard
            </button>
          </div>
        </div>
      </div>

      {/* Reset All Section */}
      <div className="p-6 bg-status-danger-50 dark:bg-status-danger-900/20 border border-status-danger-200 dark:border-status-danger-800 rounded-xl">
        <div className="flex items-start gap-4">
          <div className="p-2 bg-status-danger-100 dark:bg-status-danger-900/30 rounded-lg">
            <AlertTriangle className="w-6 h-6 text-status-danger-600 dark:text-status-danger-400" />
          </div>
          <div className="flex-1">
            <h3 className="font-serif font-semibold text-status-danger-800 dark:text-status-danger-200 mb-1">
              Reset All Onboarding
            </h3>
            <p className="text-sm text-status-danger-700 dark:text-status-danger-300 mb-4">
              This will reset all onboarding progress, including the welcome tour, checklist, and all dismissed tips.
            </p>

            {showResetConfirm ? (
              <div className="flex items-center gap-3">
                <button
                  onClick={() => {
                    resetAllOnboarding();
                    setShowResetConfirm(false);
                  }}
                  className="px-4 py-2 text-sm bg-status-danger-600 text-white rounded-lg hover:bg-status-danger-700 transition-colors"
                >
                  Yes, reset everything
                </button>
                <button
                  onClick={() => setShowResetConfirm(false)}
                  className="px-4 py-2 text-sm text-status-danger-700 dark:text-status-danger-300 hover:bg-status-danger-100 dark:bg-status-danger-900/30 dark:hover:bg-status-danger-900/30 rounded-lg transition-colors"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                onClick={() => setShowResetConfirm(true)}
                className="flex items-center gap-2 px-4 py-2 text-sm text-status-danger-700 dark:text-status-danger-300 border border-status-danger-300 dark:border-status-danger-700 rounded-lg hover:bg-status-danger-100 dark:bg-status-danger-900/30 dark:hover:bg-status-danger-900/30 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                Reset all onboarding
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
