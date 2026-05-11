/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * PatronWelcomeWizard - Multi-step welcome wizard for new library patrons
 *
 * Features:
 * - 5-step guided introduction to library services
 * - Skippable at any point
 * - Accessible (WCAG 2.1 AA compliant)
 * - Responsive design
 * - Progress indicator
 */
import { useState, useCallback, useEffect } from 'react';
import FocusTrap from 'focus-trap-react';
import { useNavigate } from 'react-router-dom';
import {
  X,
  ChevronRight,
  ChevronLeft,
  Book,
  Search,
  Bell,
  CheckCircle,
  Sparkles,
} from 'lucide-react';
import { useOnboarding } from '../../contexts/OnboardingContext';
import clsx from 'clsx';
import { t } from '@/i18n'

interface WizardStep {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  features: string[];
  action?: {
    label: string;
    route: string;
  };
}

const WIZARD_STEPS: WizardStep[] = [
  {
    id: 'welcome',
    title: 'Welcome to the Library!',
    description: 'Your library card opens doors to thousands of books, movies, music, and more. Let\'s take a quick tour of what you can do.',
    icon: <Sparkles className="w-12 h-12" />,
    features: [
      'Borrow books, audiobooks, and eBooks',
      'Stream movies and music',
      'Access digital resources and databases',
      'Attend free programs and events',
    ],
  },
  {
    id: 'catalog',
    title: 'Explore Our Collection',
    description: 'Search our catalog to discover materials on any topic. Filter by format, availability, and more.',
    icon: <Search className="w-12 h-12" />,
    features: [
      'Search by title, author, or subject',
      'Filter by format: books, DVDs, audiobooks',
      'See real-time availability at all branches',
      'Read reviews and recommendations',
    ],
    action: {
      label: 'Search the Catalog',
      route: '/catalog',
    },
  },
  {
    id: 'holds',
    title: 'Place Holds & Reserves',
    description: 'Can\'t find what you want on the shelf? Place a hold and we\'ll notify you when it\'s ready for pickup.',
    icon: <Book className="w-12 h-12" />,
    features: [
      'Reserve items that are checked out',
      'Get email or text notifications',
      'Pick up at any branch location',
      'Manage holds from your account',
    ],
    action: {
      label: 'Learn About Holds',
      route: '/help/holds',
    },
  },
  {
    id: 'notifications',
    title: 'Stay Informed',
    description: 'Set your notification preferences to never miss a due date or hold pickup.',
    icon: <Bell className="w-12 h-12" />,
    features: [
      'Due date reminders before items are late',
      'Hold pickup notifications',
      'Newsletter with new arrivals',
      'Event announcements for your interests',
    ],
    action: {
      label: 'Set Preferences',
      route: '/account',
    },
  },
  {
    id: 'complete',
    title: 'You\'re All Set!',
    description: 'You\'re ready to start exploring. Check out the getting started checklist on your dashboard for more tips.',
    icon: <CheckCircle className="w-12 h-12" />,
    features: [
      'Complete your profile for personalized recommendations',
      'Create reading lists to track books',
      'Join a book club or program',
      'Follow your favorite authors',
    ],
  },
];

interface PatronWelcomeWizardProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export default function PatronWelcomeWizard({ isOpen: controlledIsOpen, onClose }: PatronWelcomeWizardProps): React.ReactElement | null {
  const navigate = useNavigate();
  const { showWelcomeWizard, completeWelcomeWizard, skipWelcomeWizard, welcomeWizardCompleted } = useOnboarding();
  const [currentStep, setCurrentStep] = useState(0);

  // Use controlled or uncontrolled mode
  const isOpen = controlledIsOpen !== undefined ? controlledIsOpen : (showWelcomeWizard && !welcomeWizardCompleted);

  const totalSteps = WIZARD_STEPS.length;
  const step = WIZARD_STEPS[currentStep]!;
  const isFirstStep = currentStep === 0;
  const isLastStep = currentStep === totalSteps - 1;

  // Handle keyboard navigation
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleSkip();
      } else if (e.key === 'ArrowRight' && !isLastStep) {
        handleNext();
      } else if (e.key === 'ArrowLeft' && !isFirstStep) {
        handleBack();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, currentStep, isFirstStep, isLastStep]);

  // Trap focus in modal
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  const handleNext = useCallback(() => {
    if (isLastStep) {
      completeWelcomeWizard();
      onClose?.();
    } else {
      setCurrentStep(prev => prev + 1);
    }
  }, [isLastStep, completeWelcomeWizard, onClose]);

  const handleBack = useCallback(() => {
    if (!isFirstStep) {
      setCurrentStep(prev => prev - 1);
    }
  }, [isFirstStep]);

  const handleSkip = useCallback(() => {
    skipWelcomeWizard();
    onClose?.();
  }, [skipWelcomeWizard, onClose]);

  const handleAction = useCallback(() => {
    if (step.action) {
      completeWelcomeWizard();
      onClose?.();
      navigate(step.action.route);
    }
  }, [step, completeWelcomeWizard, onClose, navigate]);

  if (!isOpen) return null;

  return (
    <FocusTrap active={isOpen} focusTrapOptions={{ escapeDeactivates: true }}>
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wizard-title"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={handleSkip}
        aria-hidden="true"
      />

      {/* Modal */}
      <div className="relative w-full max-w-2xl bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg overflow-hidden">
        {/* Skip button */}
        <button
          onClick={handleSkip}
          className="absolute top-4 right-4 p-2 text-lsc-dark/70 hover:text-lsc-dark dark:text-lsc-cream/70 dark:hover:text-lsc-cream rounded-full hover:bg-lsc-cream dark:hover:bg-lsc-brown transition-colors z-10"
          aria-label={t('aria.onboarding.skipWelcomeTour')}
        >
          <X className="w-5 h-5" />
        </button>

        {/* Progress bar */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-lsc-cream dark:bg-lsc-brown">
          <div
            className="h-full bg-lsc-rose transition-all duration-300"
            style={{ width: `${((currentStep + 1) / totalSteps) * 100}%` }}
            role="progressbar"
            aria-valuenow={currentStep + 1}
            aria-valuemin={1}
            aria-valuemax={totalSteps}
            aria-label={`Step ${currentStep + 1} of ${totalSteps}`}
          />
        </div>

        {/* Content */}
        <div className="p-8 pt-12">
          {/* Icon */}
          <div className="flex justify-center mb-6">
            <div className={clsx(
              'p-4 rounded-full',
              isLastStep
                ? 'bg-status-success-100 dark:bg-status-success-900/30 text-status-success-600 dark:text-status-success-400'
                : 'bg-lsc-cream dark:bg-lsc-brown text-lsc-rose dark:text-lsc-rose-light'
            )}>
              {step.icon}
            </div>
          </div>

          {/* Title and description */}
          <h2
            id="wizard-title"
            className="text-2xl font-serif font-bold text-center text-lsc-dark dark:text-lsc-cream mb-3"
          >
            {step.title}
          </h2>
          <p className="text-center text-lsc-dark/70 dark:text-lsc-cream/70 mb-6 max-w-md mx-auto">
            {step.description}
          </p>

          {/* Features list */}
          <ul className="space-y-3 mb-8 max-w-md mx-auto">
            {step.features.map((feature, index) => (
              <li key={index} className="flex items-start gap-3">
                <CheckCircle className="w-5 h-5 text-lsc-rose dark:text-lsc-rose-light flex-shrink-0 mt-0.5" />
                <span className="text-lsc-dark dark:text-lsc-cream">{feature}</span>
              </li>
            ))}
          </ul>

          {/* Action button (if available) */}
          {step.action && !isLastStep && (
            <div className="flex justify-center mb-6">
              <button
                onClick={handleAction}
                className="px-6 py-2 bg-lsc-rose/10 dark:bg-lsc-rose/20 text-lsc-rose dark:text-lsc-rose-light rounded-full font-medium hover:bg-lsc-rose/20 dark:hover:bg-lsc-rose/30 transition-colors"
              >
                {step.action.label}
              </button>
            </div>
          )}

          {/* Step indicators */}
          <div className="flex justify-center gap-2 mb-6" role="tablist" aria-label={t('aria.onboarding.wizardSteps')}>
            {WIZARD_STEPS.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentStep(index)}
                className={clsx(
                  'w-2.5 h-2.5 rounded-full transition-all',
                  index === currentStep
                    ? 'bg-lsc-rose w-8'
                    : index < currentStep
                    ? 'bg-lsc-rose/50'
                    : 'bg-lsc-border dark:bg-earth-600'
                )}
                role="tab"
                aria-selected={index === currentStep}
                aria-label={`Go to step ${index + 1}: ${WIZARD_STEPS[index]!.title}`}
              />
            ))}
          </div>

          {/* Navigation buttons */}
          <div className="flex justify-between items-center">
            <button
              onClick={handleBack}
              disabled={isFirstStep}
              className={clsx(
                'flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors',
                isFirstStep
                  ? 'text-lsc-dark/70 dark:text-lsc-cream/70 cursor-not-allowed'
                  : 'text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-lsc-brown'
              )}
              aria-disabled={isFirstStep}
            >
              <ChevronLeft className="w-5 h-5" />
              Back
            </button>

            <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              {currentStep + 1} of {totalSteps}
            </span>

            <button
              onClick={handleNext}
              className="flex items-center gap-2 px-6 py-2 bg-lsc-rose hover:bg-lsc-rose/90 text-white rounded-lg font-medium transition-colors"
            >
              {isLastStep ? 'Get Started' : 'Next'}
              {!isLastStep && <ChevronRight className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Skip text */}
        <div className="px-8 pb-6 text-center">
          <button
            onClick={handleSkip}
            className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream underline"
          >
            Skip tour, I'll explore on my own
          </button>
        </div>
      </div>
    </div>
    </FocusTrap>
  );
}
