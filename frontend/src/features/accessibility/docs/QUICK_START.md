<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Neurodivergent Components - Quick Start Guide

Get started with the 6 new neurodivergent-friendly accessibility components in under 5 minutes.

## Installation

These components are already included in the `/opt/l30/frontend` codebase. No installation needed!

## Quick Setup (3 Steps)

### Step 1: Add Global Components to Layout

Add these to your main `Layout.tsx`:

```tsx
import { BreakReminder, ReadingRuler, BlindersOverlay } from '@/features/accessibility';
import { useAccessibility } from '@/features/accessibility/hooks';

function Layout() {
  const { settings } = useAccessibility();

  return (
    <>
      {/* Add these three global overlays */}
      <BreakReminder
        enabled={settings.breakReminders}
        intervalMinutes={settings.breakIntervalMinutes}
      />
      <ReadingRuler enabled={settings.readingGuide} />
      <BlindersOverlay enabled={settings.blinders} />

      {/* Your existing layout */}
      <Header />
      <main className="blinders-content">
        <Outlet />
      </main>
      <Footer />
    </>
  );
}
```

**Done!** Break reminders, reading ruler, and blinders are now active site-wide.

### Step 2: Convert a Form to Step-by-Step

Transform any multi-field form:

```tsx
import { TaskBreakdownForm, FormStep } from '@/features/accessibility';

function MyForm() {
  const { settings } = useAccessibility();

  // Define your steps
  const steps: FormStep[] = [
    {
      id: 'step1',
      title: 'Personal Info',
      content: <YourFormFields />,
      validate: () => validateStep1(),
    },
    {
      id: 'step2',
      title: 'Contact',
      content: <MoreFields />,
    },
  ];

  return (
    <TaskBreakdownForm
      enabled={settings.showStepIndicators}
      steps={steps}
      onSubmit={handleSubmit}
    />
  );
}
```

### Step 3: Add Help Hints to Fields

Enhance form fields with contextual help:

```tsx
import { FieldWithHint } from '@/features/accessibility';

function SettingsForm() {
  return (
    <FieldWithHint
      label="Email Notifications"
      hint="Most users prefer email notifications"
      hintType="popular"
      popularityPercent={78}
    >
      <input type="checkbox" />
    </FieldWithHint>
  );
}
```

**That's it!** You now have neurodivergent-friendly forms.

## Bonus: Plain Language

Transform jargon-heavy text:

```tsx
import { PlainLanguageText } from '@/features/accessibility';

function Page() {
  return (
    <PlainLanguageText>
      Please authenticate your credentials to access the circulation system.
    </PlainLanguageText>
  );
}
// When enabled: "Please log in with your username and password to access the borrowing system."
```

## Enable in Settings

Users can enable these features in their accessibility settings:

```tsx
// In AccessibilityPanel or SettingsSection
<ToggleSwitch
  label="Break Reminders"
  checked={settings.breakReminders}
  onChange={(value) => updateSetting('breakReminders', value)}
/>

<ToggleSwitch
  label="Reading Ruler"
  checked={settings.readingGuide}
  onChange={(value) => updateSetting('readingGuide', value)}
/>

<ToggleSwitch
  label="Focus Blinders"
  checked={settings.blinders}
  onChange={(value) => updateSetting('blinders', value)}
/>

<ToggleSwitch
  label="Step-by-Step Forms"
  checked={settings.showStepIndicators}
  onChange={(value) => updateSetting('showStepIndicators', value)}
/>

<ToggleSwitch
  label="Plain Language"
  checked={settings.plainLanguage}
  onChange={(value) => updateSetting('plainLanguage', value)}
/>
```

## Keyboard Shortcuts

Built-in shortcuts (no configuration needed):

- **Ctrl/Cmd + R** - Toggle reading ruler
- **Ctrl/Cmd + B** - Toggle blinders

## Component Reference

### BreakReminder
Gentle periodic reminders to take breaks
- **Settings**: `breakReminders`, `breakIntervalMinutes`
- **Respects**: `quietMode`, `reduceMotion`, `focusMode`

### ReadingRuler
Visual line that highlights reading position
- **Settings**: `readingGuide`
- **Keyboard**: Ctrl/Cmd + R
- **Respects**: `reduceMotion`

### BlindersOverlay
Narrows focus area, dims periphery
- **Settings**: `blinders`
- **Keyboard**: Ctrl/Cmd + B
- **Respects**: `reduceMotion`

### TaskBreakdownForm
Multi-step form wizard with progress
- **Settings**: `showStepIndicators`
- **Features**: Validation, step jumping, mobile-friendly

### DecisionHelpHint
Contextual help for form fields
- **Types**: info, recommendation, popular, tip, warning
- **Respects**: `focusMode`, `simplifiedView`

### PlainLanguageTransformer
Simplifies jargon to 6th-grade level
- **Settings**: `plainLanguage`
- **Features**: 500+ term dictionary, reading level estimation

## Testing

Quick manual test:

1. Enable "Break Reminders" in settings
2. Wait 30 seconds
3. Should see gentle notification
4. Press Ctrl/Cmd + R
5. Move mouse - should see ruler
6. Press Ctrl/Cmd + B
7. Content should narrow with dimmed edges

## Need Help?

See full documentation: `NEURODIVERGENT_COMPONENTS.md`

Examples: `/src/features/accessibility/examples/NeurodivergentComponentsExample.tsx`

## Next Steps

- [ ] Add components to your Layout
- [ ] Convert one form to step-by-step
- [ ] Add hints to complex form fields
- [ ] Test with real users
- [ ] Gather feedback and iterate

---

Built for neurodivergent users with ADHD, Autism, and Dyslexia in mind. 💙
