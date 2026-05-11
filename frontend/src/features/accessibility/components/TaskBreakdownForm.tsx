/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Task Breakdown Form Component
 *
 * Converts multi-step forms into a wizard-style interface with clear
 * step indicators and progress tracking. Reduces cognitive load by
 * showing only one step at a time.
 *
 * Features:
 * - Step-by-step progression
 * - Visual progress indicator
 * - Previous/Next navigation
 * - Step validation
 * - Mobile-friendly
 * - Keyboard navigation
 *
 * @module TaskBreakdownForm
 */

import { useState, useCallback, ReactNode, FormEvent } from 'react';
import { ChevronLeft, ChevronRight, Check } from 'lucide-react';
import { useAccessibility } from '../hooks/useAccessibility';
import { clsx } from '../../../utils/helpers';
import { t } from '@/i18n'

/**
 * Individual step configuration
 */
export interface FormStep {
  /** Unique step identifier */
  id: string;

  /** Step title */
  title: string;

  /** Step description (optional) */
  description?: string;

  /** Step content (form fields) */
  content: ReactNode;

  /** Validation function for this step */
  validate?: () => boolean | Promise<boolean>;

  /** Whether this step can be skipped */
  optional?: boolean;
}

/**
 * Props for TaskBreakdownForm component
 */
export interface TaskBreakdownFormProps {
  /** Whether task breakdown is enabled */
  enabled: boolean;

  /** Array of form steps */
  steps: FormStep[];

  /** Current step index (controlled) */
  currentStep?: number;

  /** Callback when step changes */
  onStepChange?: (stepIndex: number) => void;

  /** Callback when form is submitted */
  onSubmit: (e: FormEvent<HTMLFormElement>) => void | Promise<void>;

  /** Submit button text */
  submitButtonText?: string;

  /** Whether form is submitting */
  isSubmitting?: boolean;

  /** CSS classes for form container */
  className?: string;

  /** Whether to show step numbers */
  showStepNumbers?: boolean;

  /** Whether to allow jumping to completed steps */
  allowStepJumping?: boolean;
}

/**
 * Task Breakdown Form Component
 *
 * Transforms complex multi-step forms into manageable chunks.
 * Particularly helpful for neurodivergent users who may feel
 * overwhelmed by long forms.
 *
 * @example
 * ```tsx
 * <TaskBreakdownForm
 *   enabled={settings.taskBreakdown}
 *   steps={[
 *     { id: 'personal', title: 'Personal Info', content: <PersonalInfoFields /> },
 *     { id: 'preferences', title: 'Preferences', content: <PreferencesFields /> },
 *   ]}
 *   onSubmit={handleSubmit}
 * />
 * ```
 */
export function TaskBreakdownForm({
  enabled,
  steps,
  currentStep: controlledStep,
  onStepChange,
  onSubmit,
  submitButtonText = 'Submit',
  isSubmitting = false,
  className,
  showStepNumbers = true,
  allowStepJumping = false,
}: TaskBreakdownFormProps) {
  const { settings } = useAccessibility();
  const [internalStep, setInternalStep] = useState(0);
  const [completedSteps, setCompletedSteps] = useState<Set<number>>(new Set());
  const [validationErrors, setValidationErrors] = useState<Record<number, string>>({});

  // Use controlled or uncontrolled step state
  const currentStepIndex = controlledStep !== undefined ? controlledStep : internalStep;
  const setCurrentStepIndex = useCallback((index: number) => {
    if (controlledStep === undefined) {
      setInternalStep(index);
    }
    onStepChange?.(index);
  }, [controlledStep, onStepChange]);

  const currentStepData = steps[currentStepIndex]!;
  const isFirstStep = currentStepIndex === 0;
  const isLastStep = currentStepIndex === steps.length - 1;

  /**
   * Validate current step
   */
  const validateCurrentStep = useCallback(async (): Promise<boolean> => {
    const step = steps[currentStepIndex]!;

    if (!step.validate) {
      return true; // No validation required
    }

    try {
      const isValid = await step.validate();

      if (isValid) {
        setValidationErrors(prev => {
          const newErrors = { ...prev };
          delete newErrors[currentStepIndex];
          return newErrors;
        });
        return true;
      } else {
        setValidationErrors(prev => ({
          ...prev,
          [currentStepIndex]: 'Please complete all required fields',
        }));
        return false;
      }
    } catch (_error: unknown) {
      setValidationErrors(prev => ({
        ...prev,
        [currentStepIndex]: 'Validation error occurred',
      }));
      return false;
    }
  }, [steps, currentStepIndex]);

  /**
   * Go to next step
   */
  const handleNext = useCallback(async () => {
    // Validate current step before proceeding
    const isValid = await validateCurrentStep();

    if (!isValid && !currentStepData.optional) {
      return; // Don't proceed if validation fails
    }

    // Mark step as completed
    setCompletedSteps(prev => new Set(prev).add(currentStepIndex));

    // Move to next step
    if (!isLastStep) {
      setCurrentStepIndex(currentStepIndex + 1);

      // Announce step change to screen readers
      announceStepChange(currentStepIndex + 1);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [validateCurrentStep, currentStepData, currentStepIndex, isLastStep, setCurrentStepIndex]);

  /**
   * Go to previous step
   */
  const handlePrevious = useCallback(() => {
    if (!isFirstStep) {
      setCurrentStepIndex(currentStepIndex - 1);
      announceStepChange(currentStepIndex - 1);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFirstStep, currentStepIndex, setCurrentStepIndex]);

  /**
   * Jump to specific step (if allowed)
   */
  const handleStepClick = useCallback((stepIndex: number) => {
    if (!allowStepJumping) return;

    // Only allow jumping to completed steps or current step
    if (stepIndex <= currentStepIndex || completedSteps.has(stepIndex)) {
      setCurrentStepIndex(stepIndex);
      announceStepChange(stepIndex);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allowStepJumping, currentStepIndex, completedSteps, setCurrentStepIndex]);

  /**
   * Handle form submission
   */
  const handleSubmit = useCallback(async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    // Validate current (last) step
    const isValid = await validateCurrentStep();

    if (!isValid && !currentStepData.optional) {
      return;
    }

    // Mark last step as completed
    setCompletedSteps(prev => new Set(prev).add(currentStepIndex));

    // Call parent's onSubmit
    await onSubmit(e);
  }, [validateCurrentStep, currentStepData, currentStepIndex, onSubmit]);

  /**
   * Announce step change to screen readers
   */
  const announceStepChange = (stepIndex: number) => {
    const step = steps[stepIndex]!;
    const announcement = `Step ${stepIndex + 1} of ${steps.length}: ${step.title}`;

    // Create temporary live region for announcement
    const announcer = document.createElement('div');
    announcer.setAttribute('role', 'status');
    announcer.setAttribute('aria-live', 'polite');
    announcer.className = 'sr-only';
    announcer.textContent = announcement;
    document.body.appendChild(announcer);

    setTimeout(() => {
      document.body.removeChild(announcer);
    }, 1000);
  };

  // If not enabled, render children without step breakdown
  if (!enabled) {
    return (
      <form onSubmit={handleSubmit} className={className}>
        {steps.map(step => (
          <div key={step.id}>{step.content}</div>
        ))}
        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-4 px-6 py-3 bg-lsc-rose text-white rounded-xl font-medium hover:bg-lsc-rose/90 focus:outline-none focus:ring-2 focus:ring-lsc-rose focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {isSubmitting ? 'Submitting...' : submitButtonText}
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={handleSubmit} className={className}>
      {/* Progress indicator */}
      <div className="mb-8" role="region" aria-label={t('aria.accessibility.formProgress')}>
        {/* Step indicator dots */}
        <div className="flex items-center justify-center gap-2 mb-4">
          {steps.map((step, index) => {
            const isCompleted = completedSteps.has(index);
            const isCurrent = index === currentStepIndex;
            const isClickable = allowStepJumping && (index <= currentStepIndex || isCompleted);

            return (
              <button
                key={step.id}
                type="button"
                onClick={() => handleStepClick(index)}
                disabled={!isClickable}
                className={clsx(
                  'flex items-center justify-center w-10 h-10 rounded-full font-medium text-sm transition-all',
                  'focus:outline-none focus:ring-2 focus:ring-lsc-rose focus:ring-offset-2',
                  isCurrent && 'bg-lsc-rose text-white ring-4 ring-lsc-rose/20',
                  !isCurrent && isCompleted && 'bg-status-success-500 text-white',
                  !isCurrent && !isCompleted && 'bg-lsc-cream dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70',
                  isClickable && 'cursor-pointer hover:scale-110',
                  !isClickable && 'cursor-not-allowed'
                )}
                aria-label={`${step.title}${isCurrent ? ' (current)' : ''}${isCompleted ? ' (completed)' : ''}`}
                aria-current={isCurrent ? 'step' : undefined}
              >
                {isCompleted && !isCurrent ? (
                  <Check className="w-5 h-5" aria-hidden="true" />
                ) : showStepNumbers ? (
                  index + 1
                ) : (
                  <span className="w-3 h-3 rounded-full bg-current" />
                )}
              </button>
            );
          })}
        </div>

        {/* Progress bar */}
        <div className="w-full max-w-md mx-auto">
          <div className="h-2 bg-lsc-cream dark:bg-earth-700 rounded-full overflow-hidden">
            <div
              className={clsx(
                'h-full bg-lsc-rose transition-all',
                !settings.reduceMotion && 'duration-300 ease-out'
              )}
              style={{ width: `${((currentStepIndex + 1) / steps.length) * 100}%` }}
              role="progressbar"
              aria-valuenow={currentStepIndex + 1}
              aria-valuemin={1}
              aria-valuemax={steps.length}
              aria-label={t('aria.accessibility.formCompletionProgress')}
            />
          </div>
        </div>

        {/* Step title and description */}
        <div className="text-center mt-4">
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
            Step {currentStepIndex + 1} of {steps.length}
          </p>
          <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
            {currentStepData.title}
          </h2>
          {currentStepData.description && (
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
              {currentStepData.description}
            </p>
          )}
          {currentStepData.optional && (
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
              (Optional)
            </p>
          )}
        </div>
      </div>

      {/* Validation error */}
      {validationErrors[currentStepIndex] && (
        <div
          role="alert"
          className="mb-4 p-3 bg-status-danger-50 dark:bg-status-danger-900/20 border border-status-danger-200 dark:border-status-danger-800 rounded-xl text-status-danger-700 dark:text-status-danger-400 text-sm"
        >
          {validationErrors[currentStepIndex]}
        </div>
      )}

      {/* Current step content */}
      <div className="mb-6">{currentStepData.content}</div>

      {/* Navigation buttons */}
      <div className="flex items-center justify-between gap-4 pt-4 border-t border-lsc-border dark:border-earth-700">
        <button
          type="button"
          onClick={handlePrevious}
          disabled={isFirstStep}
          className={clsx(
            'flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium transition-colors',
            'focus:outline-none focus:ring-2 focus:ring-lsc-rose focus:ring-offset-2',
            isFirstStep
              ? 'invisible'
              : 'bg-lsc-cream dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream/80 dark:hover:bg-earth-600'
          )}
        >
          <ChevronLeft className="w-5 h-5" aria-hidden="true" />
          <span>Previous</span>
        </button>

        {isLastStep ? (
          <button
            type="submit"
            disabled={isSubmitting}
            className="flex items-center gap-2 px-6 py-2.5 bg-lsc-rose text-white rounded-xl font-medium hover:bg-lsc-rose/90 focus:outline-none focus:ring-2 focus:ring-lsc-rose focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <span>{isSubmitting ? 'Submitting...' : submitButtonText}</span>
            <Check className="w-5 h-5" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            onClick={handleNext}
            className="flex items-center gap-2 px-6 py-2.5 bg-lsc-rose text-white rounded-xl font-medium hover:bg-lsc-rose/90 focus:outline-none focus:ring-2 focus:ring-lsc-rose focus:ring-offset-2 transition-colors"
          >
            <span>Next</span>
            <ChevronRight className="w-5 h-5" aria-hidden="true" />
          </button>
        )}
      </div>
    </form>
  );
}

export default TaskBreakdownForm;
