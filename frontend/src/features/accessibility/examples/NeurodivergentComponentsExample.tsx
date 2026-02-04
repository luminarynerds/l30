/**
 * Neurodivergent Accessibility Components - Integration Examples
 *
 * This file demonstrates how to use all 6 neurodivergent-first components
 * working together in real-world scenarios.
 *
 * Components demonstrated:
 * 1. BreakReminder - Gentle break notifications every N minutes
 * 2. ReadingRuler - Visual line following cursor for reading assistance
 * 3. BlindersOverlay - Narrows content focus area and dims periphery
 * 4. TaskBreakdownForm - Multi-step form wrapper with progress tracking
 * 5. DecisionHelpHint - Contextual field hints with 5 hint types
 * 6. PlainLanguageText - Transforms jargon to plain language
 */

import { useState, FormEvent } from 'react';
import { useAccessibility } from '../hooks/useAccessibility';
import {
  BreakReminder,
  ReadingRuler,
  BlindersOverlay,
  TaskBreakdownForm,
  DecisionHelpHint,
  FieldWithHint,
  PlainLanguageText,
  PlainLanguageHeading,
  PlainLanguageParagraph,
} from '../components';
import type { FormStep } from '../components/TaskBreakdownForm';

/**
 * Example 1: Registration Form with Task Breakdown
 */
export function RegistrationFormExample() {
  const { settings } = useAccessibility();
  const [step, setStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    preferredContact: 'email',
    notificationFrequency: 'weekly',
  });

  const steps: FormStep[] = [
    {
      id: 'personal-info',
      title: 'Personal Information',
      description: 'Let us know who you are',
      content: (
        <div className="space-y-4">
          <FieldWithHint
            label="First Name"
            required
            hint="Your given name"
            hintType="info"
          >
            <input
              type="text"
              value={formData.firstName}
              onChange={(e) => setFormData(prev => ({ ...prev, firstName: e.target.value }))}
              className="w-full px-4 py-2 border border-lsc-border rounded-lg focus:ring-2 focus:ring-lsc-orange"
              placeholder="John"
            />
          </FieldWithHint>

          <FieldWithHint
            label="Last Name"
            required
            hint="Your family name"
            hintType="info"
          >
            <input
              type="text"
              value={formData.lastName}
              onChange={(e) => setFormData(prev => ({ ...prev, lastName: e.target.value }))}
              className="w-full px-4 py-2 border border-lsc-border rounded-lg focus:ring-2 focus:ring-lsc-orange"
              placeholder="Doe"
            />
          </FieldWithHint>
        </div>
      ),
      validate: () => !!(formData.firstName && formData.lastName),
    },
    {
      id: 'contact-info',
      title: 'Contact Information',
      description: 'How we can reach you',
      content: (
        <div className="space-y-4">
          <FieldWithHint
            label="Email Address"
            required
            hint="We will use this to send you updates"
            hintType="popular"
            popularityPercent={95}
          >
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
              className="w-full px-4 py-2 border border-lsc-border rounded-lg focus:ring-2 focus:ring-lsc-orange"
              placeholder="john@example.com"
            />
          </FieldWithHint>

          <FieldWithHint
            label="Phone Number"
            required={false}
            hint="Optional - helps us call with library updates"
            hintType="tip"
            hintDetails="Having a phone number helps us contact you quickly."
          >
            <input
              type="tel"
              value={formData.phone}
              onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
              className="w-full px-4 py-2 border border-lsc-border rounded-lg focus:ring-2 focus:ring-lsc-orange"
              placeholder="(555) 123-4567"
            />
          </FieldWithHint>
        </div>
      ),
      validate: () => !!(formData.email && formData.email.includes('@')),
    },
  ];

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    await new Promise(resolve => setTimeout(resolve, 1000));
    console.log('Form submitted:', formData);
    setIsSubmitting(false);
  };

  return (
    <div className="space-y-6">
      <div>
        <PlainLanguageHeading level={2}>
          Create Your Library Account
        </PlainLanguageHeading>
        <PlainLanguageParagraph>
          Tell us about yourself. You can change these settings anytime.
        </PlainLanguageParagraph>
      </div>

      <TaskBreakdownForm
        enabled={settings.taskBreakdown ?? true}
        steps={steps}
        currentStep={step}
        onStepChange={setStep}
        onSubmit={handleSubmit}
        isSubmitting={isSubmitting}
        submitButtonText="Create Account"
      />
    </div>
  );
}

/**
 * Example 2: Accessibility Settings Page
 */
export function AccessibilitySettingsPageExample() {
  const { settings } = useAccessibility();

  return (
    <div className="space-y-8">
      <PlainLanguageHeading level={1}>
        Accessibility Settings
      </PlainLanguageHeading>

      <section className="space-y-4 p-6 bg-lsc-cream/20 dark:bg-earth-700/20 rounded-xl">
        <h2 className="text-xl font-semibold">
          <PlainLanguageText>Break Reminders</PlainLanguageText>
        </h2>

        <DecisionHelpHint
          hint="Many users experience hyperfocus and forget breaks"
          type="recommendation"
        />
      </section>

      <section className="space-y-4 p-6 bg-lsc-cream/20 dark:bg-earth-700/20 rounded-xl">
        <h2 className="text-xl font-semibold">
          <PlainLanguageText>Reading Help</PlainLanguageText>
        </h2>

        <DecisionHelpHint
          hint="Use Ctrl/Cmd + R for reading ruler"
          type="tip"
        />
      </section>
    </div>
  );
}

export const NeurodivergentExamples = {
  RegistrationFormExample,
  AccessibilitySettingsPageExample,
};

export default NeurodivergentExamples;
