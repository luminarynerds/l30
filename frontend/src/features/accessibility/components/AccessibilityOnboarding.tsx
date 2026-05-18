/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/* eslint-disable react-hooks/set-state-in-effect */
/* eslint-disable react-refresh/only-export-components */
/**
 * Accessibility Onboarding Wizard
 *
 * Guides new users through accessibility options with a friendly,
 * step-by-step wizard. Helps users discover features they might need.
 */

import { usePersistedState } from '@/hooks/usePersistedState'
import { useState, useCallback, useEffect } from 'react';
import FocusTrap from 'focus-trap-react';
import type { LucideIcon } from 'lucide-react';
import {
  ChevronRight,
  ChevronLeft,
  X,
  Check,
  Eye,
  BookOpen,
  Brain,
  Hand,
  Palette,
  Sparkles,
} from 'lucide-react';
import { useAccessibility } from '../hooks/useAccessibility';
import type { AccessibilitySettings } from '../types/accessibility.types';
import { t } from '@/i18n'

interface OnboardingStep {
  id: string;
  title: string;
  description: string;
  icon: LucideIcon;
  questions: OnboardingQuestion[];
}

interface OnboardingQuestion {
  id: string;
  question: string;
  helpText?: string;
  options: OnboardingOption[];
}

interface OnboardingOption {
  label: string;
  description?: string;
  settings: Partial<AccessibilitySettings>;
}

const ONBOARDING_STEPS: OnboardingStep[] = [
  {
    id: 'welcome',
    title: 'Welcome!',
    description: "Let's personalize your experience. This takes about 2 minutes.",
    icon: Sparkles,
    questions: [],
  },
  {
    id: 'vision',
    title: 'Vision & Display',
    description: 'How would you like text and colors to appear?',
    icon: Eye,
    questions: [
      {
        id: 'text-size',
        question: 'What text size works best for you?',
        options: [
          { label: 'Standard', settings: { fontSize: 'normal' } },
          { label: 'Larger', description: '12% bigger', settings: { fontSize: 'large' } },
          { label: 'Extra Large', description: '25% bigger', settings: { fontSize: 'xlarge' } },
        ],
      },
      {
        id: 'contrast',
        question: 'Do you need higher contrast?',
        helpText: 'High contrast makes text easier to read',
        options: [
          { label: 'Standard contrast', settings: { highContrast: false } },
          { label: 'High contrast', description: 'Sharper edges and colors', settings: { highContrast: true } },
        ],
      },
      {
        id: 'color-vision',
        question: 'Do you have color vision differences?',
        options: [
          { label: 'No adjustments needed', settings: { colorBlindMode: 'none' } },
          { label: 'Red-green (common)', settings: { colorBlindMode: 'deuteranopia' } },
          { label: 'Blue-yellow', settings: { colorBlindMode: 'tritanopia' } },
          { label: 'Monochrome', settings: { colorBlindMode: 'achromatopsia' } },
        ],
      },
    ],
  },
  {
    id: 'reading',
    title: 'Reading & Focus',
    description: 'Tools to help you read and stay focused.',
    icon: BookOpen,
    questions: [
      {
        id: 'dyslexia',
        question: 'Would a dyslexia-friendly font help?',
        helpText: 'Atkinson Hyperlegible font with extra letter spacing',
        options: [
          { label: 'Standard fonts', settings: { dyslexiaFont: false } },
          { label: 'Yes, use dyslexia font', settings: { dyslexiaFont: true, letterSpacingBody: 'wide' } },
        ],
      },
      {
        id: 'reading-tools',
        question: 'Would reading guides help you?',
        helpText: 'Visual aids to track your reading position',
        options: [
          { label: 'No guides needed', settings: { readingTool: 'none', lineFocusGuide: false } },
          { label: 'Line highlight', description: 'Highlights current line', settings: { lineFocusGuide: true, readingTool: 'guide' } },
          { label: 'Reading mask', description: 'Dims everything except current area', settings: { readingTool: 'mask' } },
        ],
      },
      {
        id: 'bionic',
        question: 'Try bionic reading?',
        helpText: 'Bolds the first part of words to guide your eyes',
        options: [
          { label: 'Standard text', settings: { bionicReading: false } },
          { label: 'Enable bionic reading', settings: { bionicReading: true } },
        ],
      },
    ],
  },
  {
    id: 'cognitive',
    title: 'Focus & Cognitive',
    description: 'Reduce distractions and cognitive load.',
    icon: Brain,
    questions: [
      {
        id: 'distractions',
        question: 'How do you feel about animations?',
        options: [
          { label: 'Animations are fine', settings: { reduceMotion: false } },
          { label: 'Reduce motion', description: 'Fewer animations', settings: { reduceMotion: true } },
          { label: 'Minimal everything', description: 'Quiet mode', settings: { reduceMotion: true, quietMode: true } },
        ],
      },
      {
        id: 'focus',
        question: 'Do you want a distraction-free mode?',
        helpText: 'Hides non-essential elements',
        options: [
          { label: 'Show everything', settings: { focusMode: false, blinders: false } },
          { label: 'Focus mode', description: 'Hide distractions', settings: { focusMode: true } },
          { label: 'Blinders', description: 'Narrow reading column', settings: { blinders: true } },
        ],
      },
      {
        id: 'breaks',
        question: 'Would you like break reminders?',
        helpText: 'Gentle reminders to take breaks',
        options: [
          { label: 'No reminders', settings: { breakReminders: false } },
          { label: 'Every 30 minutes', settings: { breakReminders: true, breakIntervalMinutes: 30 } },
          { label: 'Every hour', settings: { breakReminders: true, breakIntervalMinutes: 60 } },
        ],
      },
    ],
  },
  {
    id: 'interaction',
    title: 'Interaction Style',
    description: 'How you prefer to interact with the site.',
    icon: Hand,
    questions: [
      {
        id: 'voice',
        question: 'Would you like to use voice commands?',
        helpText: 'Navigate hands-free with your voice',
        options: [
          { label: 'Mouse/keyboard only', settings: { voiceControlEnabled: false } },
          { label: 'Enable voice control', settings: { voiceControlEnabled: true } },
        ],
      },
      {
        id: 'confirmations',
        question: 'How should we handle important actions?',
        options: [
          { label: 'Quick actions', description: 'Fewer confirmations', settings: { explicitConfirmations: false } },
          { label: 'Confirm important actions', settings: { explicitConfirmations: true, undoEnabled: true } },
        ],
      },
    ],
  },
  {
    id: 'anxiety',
    title: 'Comfort & Calm',
    description: 'Features to reduce stress and anxiety.',
    icon: Palette,
    questions: [
      {
        id: 'pressure',
        question: 'Remove time pressure indicators?',
        helpText: 'Hide "trending", "X people viewing", etc.',
        options: [
          { label: 'Show all indicators', settings: { removeTimePressure: false, noFOMO: false } },
          { label: 'Remove pressure elements', settings: { removeTimePressure: true, noFOMO: true } },
        ],
      },
      {
        id: 'colors',
        question: 'Would calmer colors help?',
        options: [
          { label: 'Standard colors', settings: { mutedColors: false } },
          { label: 'Muted/calm colors', description: 'Less saturated', settings: { mutedColors: true } },
        ],
      },
    ],
  },
  {
    id: 'complete',
    title: 'All Set!',
    description: "Your preferences have been saved. You can change these anytime in Settings.",
    icon: Check,
    questions: [],
  },
];

interface AccessibilityOnboardingProps {
  /** Called when onboarding is completed */
  onComplete?: () => void;
  /** Called when onboarding is skipped */
  onSkip?: () => void;
  /** Whether to show as modal or inline */
  variant?: 'modal' | 'inline';
  /** Additional CSS classes */
  className?: string;
}

export function AccessibilityOnboarding({
  onComplete,
  onSkip,
  variant = 'modal',
  className = '',
}: AccessibilityOnboardingProps) {
  const { updateSetting } = useAccessibility();
  const prefersReducedMotion = typeof window !== 'undefined'
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false;
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [selections, setSelections] = useState<Record<string, number>>({});

  const currentStep = ONBOARDING_STEPS[currentStepIndex]!;
  const isFirstStep = currentStepIndex === 0;
  const isLastStep = currentStepIndex === ONBOARDING_STEPS.length - 1;
  const progress = ((currentStepIndex + 1) / ONBOARDING_STEPS.length) * 100;

  /**
   * Handle option selection
   */
  const handleSelect = useCallback(
    (questionId: string, optionIndex: number, settings: Partial<AccessibilitySettings>) => {
      // Save selection
      setSelections((prev) => ({ ...prev, [questionId]: optionIndex }));

      // Apply settings immediately
      Object.entries(settings).forEach(([key, value]) => {
        updateSetting(key as keyof AccessibilitySettings, value as never);
      });
    },
    [updateSetting]
  );

  /**
   * Go to next step
   */
  const [, setOnboardingComplete] = usePersistedState<boolean>('a11y-onboarding-complete', false)

  const handleNext = useCallback(() => {
    if (isLastStep) {
      // Mark onboarding as complete
      setOnboardingComplete(true);
      onComplete?.();
    } else {
      setCurrentStepIndex((prev) => prev + 1);
    }
  }, [isLastStep, onComplete, setOnboardingComplete]);

  /**
   * Go to previous step
   */
  const handleBack = useCallback(() => {
    setCurrentStepIndex((prev) => Math.max(0, prev - 1));
  }, []);

  /**
   * Skip onboarding
   */
  const handleSkip = useCallback(() => {
    setOnboardingComplete(true);
    onSkip?.();
  }, [onSkip, setOnboardingComplete]);

  // Handle Escape key
  useEffect(() => {
    if (variant !== 'modal') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleSkip();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [variant, handleSkip]);

  // Lock body scroll when modal variant is open
  useEffect(() => {
    if (variant === 'modal') {
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [variant]);

  const Icon = currentStep.icon;

  const content = (
    <div className={`bg-lsc-white dark:bg-earth-900 rounded-xl overflow-hidden ${className}`}>
      {/* Progress bar */}
      <div className="h-1 bg-earth-100 dark:bg-earth-800">
        <div
          className={`h-full bg-status-warning-500 ${prefersReducedMotion ? '' : 'transition-all duration-300'}`}
          style={{ width: `${progress}%` }}
          role="progressbar"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
        />
      </div>

      {/* Header */}
      <div className="p-6 border-b border-earth-100 dark:border-earth-800">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-status-warning-100 dark:bg-status-warning-900/30 rounded-xl">
              <Icon className="w-6 h-6 text-status-warning-600 dark:text-status-warning-400" aria-hidden="true" />
            </div>
            <div>
              <h2 id="onboarding-title" className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
                {currentStep.title}
              </h2>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-0.5">
                {currentStep.description}
              </p>
            </div>
          </div>
          <button
            onClick={handleSkip}
            className="p-2 text-earth-600 hover:text-lsc-dark/70 dark:text-lsc-cream/70 dark:hover:text-earth-300 hover:bg-earth-100 dark:bg-earth-700 dark:hover:bg-earth-800 rounded-lg transition-colors"
            aria-label={t('aria.accessibility.skipOnboarding')}
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="p-6 min-h-[300px]">
        {currentStep.questions.length === 0 ? (
          // Welcome or completion step
          <div className="flex flex-col items-center justify-center h-full text-center py-8">
            <div className="p-4 bg-status-warning-100 dark:bg-status-warning-900/30 rounded-full mb-4">
              <Icon className="w-12 h-12 text-status-warning-600 dark:text-status-warning-400" aria-hidden="true" />
            </div>
            {isFirstStep && (
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70 max-w-md">
                We'll ask a few quick questions to customize your experience.
                You can skip any question or change settings later.
              </p>
            )}
            {isLastStep && (
              <div className="space-y-4">
                <p className="text-lsc-dark/70 dark:text-lsc-cream/70 max-w-md">
                  Your accessibility preferences have been saved.
                  You can adjust them anytime using the accessibility widget or settings page.
                </p>
                <div className="flex items-center justify-center gap-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                  <span>Press</span>
                  <kbd className="px-2 py-1 bg-earth-100 dark:bg-earth-800 rounded text-xs">?</kbd>
                  <span>for keyboard shortcuts</span>
                </div>
              </div>
            )}
          </div>
        ) : (
          // Questions
          <div className="space-y-8">
            {currentStep.questions.map((question) => (
              <div key={question.id}>
                <h3 className="font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  {question.question}
                </h3>
                {question.helpText && (
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">
                    {question.helpText}
                  </p>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {question.options.map((option, index) => {
                    const isSelected = selections[question.id] === index;
                    return (
                      <button
                        key={index}
                        onClick={() => handleSelect(question.id, index, option.settings)}
                        className={`
                          p-3 rounded-xl border-2 text-left ${prefersReducedMotion ? '' : 'transition-all'}
                          ${isSelected
                            ? 'border-status-warning-500 bg-status-warning-50 dark:bg-status-warning-900/20'
                            : 'border-lsc-border dark:border-earth-700 hover:border-lsc-border dark:hover:border-earth-600'
                          }
                        `}
                        aria-pressed={isSelected}
                      >
                        <div className="flex items-center gap-2">
                          <div
                            className={`
                              w-4 h-4 rounded-full border-2 flex items-center justify-center
                              ${isSelected
                                ? 'border-status-warning-500 bg-status-warning-500'
                                : 'border-lsc-border dark:border-earth-700'
                              }
                            `}
                          >
                            {isSelected && (
                              <Check className="w-3 h-3 text-white" aria-hidden="true" />
                            )}
                          </div>
                          <span className="font-medium text-sm text-lsc-dark dark:text-lsc-cream">
                            {option.label}
                          </span>
                        </div>
                        {option.description && (
                          <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1 ml-6">
                            {option.description}
                          </p>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="p-6 border-t border-earth-100 dark:border-earth-800 flex items-center justify-between">
        <button
          onClick={handleBack}
          disabled={isFirstStep}
          className={`
            flex items-center gap-2 px-4 py-2 rounded-lg transition-colors text-sm font-medium
            ${isFirstStep
              ? 'text-earth-300 dark:text-earth-300 cursor-not-allowed'
              : 'text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-earth-100 dark:bg-earth-700 dark:hover:bg-earth-800'
            }
          `}
          aria-label={t('aria.accessibility.goBack')}
        >
          <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          Back
        </button>

        <div className="flex items-center gap-2">
          <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
            {currentStepIndex + 1} / {ONBOARDING_STEPS.length}
          </span>
        </div>

        <button
          onClick={handleNext}
          className="flex items-center gap-2 px-4 py-2 bg-status-warning-500 hover:bg-status-warning-600 text-white rounded-lg transition-colors text-sm font-medium"
          aria-label={isLastStep ? 'Finish' : 'Continue'}
        >
          {isLastStep ? 'Finish' : 'Continue'}
          <ChevronRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );

  if (variant === 'modal') {
    return (
      <FocusTrap active={true} focusTrapOptions={{ escapeDeactivates: true }}>
      <div
        className={`fixed inset-0 z-[10002] flex items-center justify-center p-4 ${prefersReducedMotion ? 'bg-black/60' : 'bg-black/50 backdrop-blur-sm'}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="onboarding-title"
      >
        <div className="w-full max-w-2xl shadow-lg">{content}</div>
      </div>
      </FocusTrap>
    );
  }

  return content;
}

/**
 * Hook to check if onboarding should be shown
 */
export function useAccessibilityOnboarding() {
  const [shouldShow, setShouldShow] = useState(false);

  useEffect(() => {
    const completed = localStorage.getItem('a11y-onboarding-complete');
    setShouldShow(!completed);
  }, []);

  const markComplete = useCallback(() => {
    localStorage.setItem('a11y-onboarding-complete', 'true');
    setShouldShow(false);
  }, []);

  const reset = useCallback(() => {
    localStorage.removeItem('a11y-onboarding-complete');
    setShouldShow(true);
  }, []);

  return { shouldShow, markComplete, reset };
}

export default AccessibilityOnboarding;
