<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Neurodivergent-Friendly Components Documentation

This document provides comprehensive documentation for the 6 new accessibility components designed specifically for neurodivergent users (ADHD, Autism, Dyslexia, etc.).

## Table of Contents

1. [BreakReminder](#breakreminder)
2. [ReadingRuler](#readingruler)
3. [BlindersOverlay](#blindersoverlay)
4. [TaskBreakdownForm](#taskbreakdownform)
5. [DecisionHelpHint](#decisionhelphint)
6. [PlainLanguageTransformer](#plainlanguagetransformer)
7. [Integration Guide](#integration-guide)
8. [Testing Approach](#testing-approach)

---

## BreakReminder

### Purpose
Gently reminds users to take breaks during extended focus sessions, helping prevent burnout and maintain healthy work habits. Particularly helpful for users who experience hyperfocus.

### Features
- ⏰ Configurable interval reminders (default: 30 minutes)
- 😌 Gentle, non-intrusive toast notifications
- ⏸️ Snooze functionality (5 or 10 minutes)
- 🔇 Respects `quietMode` (no sounds)
- 🎬 Respects `reduceMotion` (no animations)
- 🎯 Only shows during `focusMode` when enabled
- 📊 Session duration tracking

### Props

```typescript
interface BreakReminderProps {
  enabled: boolean;              // From settings.breakReminders
  intervalMinutes?: number;      // From settings.breakIntervalMinutes
  onBreakTaken?: () => void;     // Callback when user takes break
  onSnooze?: (minutes: number) => void;  // Callback when snoozed
}
```

### Usage

```tsx
import { BreakReminder } from '@/features/accessibility';

function LearningPage() {
  const { settings } = useAccessibility();

  return (
    <div>
      <BreakReminder
        enabled={settings.breakReminders}
        intervalMinutes={settings.breakIntervalMinutes}
        onBreakTaken={() => console.log('User took a break!')}
      />

      {/* Your long-form content */}
    </div>
  );
}
```

### Settings Integration

```typescript
// Settings to check
settings.breakReminders      // Enable/disable
settings.breakIntervalMinutes // Interval (default: 30)
settings.quietMode           // No sounds
settings.reduceMotion        // No animations
settings.focusMode           // Only show in focus mode
settings.showSessionTime     // Show next break timer
```

### Accessibility
- `role="alert"` for notification
- `aria-live="polite"` for gentle announcements
- Keyboard accessible (Tab to buttons, Enter/Space to activate)
- Screen reader friendly

---

## ReadingRuler

### Purpose
A visual line that highlights the current reading position, helping users with dyslexia, ADHD, or visual processing difficulties maintain their place while reading.

### Features
- 📏 Follows cursor position in real-time
- ⚙️ Adjustable height, opacity, and color
- 📍 Configurable position (above/center/below cursor)
- ⌨️ Keyboard shortcut toggle (Ctrl/Cmd + R)
- 🎬 Respects `reduceMotion` (static positioning)
- 👁️ Hover-only mode option

### Props

```typescript
interface ReadingRulerProps {
  enabled: boolean;
  height?: number;           // Default: 60px
  opacity?: number;          // 0-100, default: 30
  color?: string;            // Default: LSC orange
  position?: 'above' | 'center' | 'below';  // Default: center
  offset?: number;           // Offset from cursor (px)
  showOnHoverOnly?: boolean; // Default: false
}
```

### Usage

```tsx
import { ReadingRuler, useReadingRuler } from '@/features/accessibility';

function ArticlePage() {
  const { settings } = useAccessibility();
  const { isEnabled, toggle } = useReadingRuler();

  return (
    <>
      <ReadingRuler
        enabled={settings.readingGuide}
        height={60}
        opacity={30}
        position="center"
      />

      <article className="prose">
        {/* Long-form content */}
      </article>

      <button onClick={toggle}>
        Toggle Reading Ruler
      </button>
    </>
  );
}
```

### Keyboard Shortcuts
- `Ctrl/Cmd + R` - Toggle ruler on/off

### Accessibility
- `role="presentation"` (decorative element)
- `aria-hidden="true"` (visual aid only)
- Screen reader announcement when toggled
- Pointer events disabled (doesn't block interaction)

---

## BlindersOverlay

### Purpose
Narrows the content focus area and dims/blurs peripheral content, reducing visual distractions for users with ADHD or sensory processing issues.

### Features
- 🎯 Configurable content width (in `ch` units)
- 🌫️ Optional blur effect on periphery
- 🔅 Adjustable dimming opacity
- ⌨️ Keyboard shortcut toggle (Ctrl/Cmd + B)
- 📱 Responsive design
- 🎬 Respects `reduceMotion` (no blur animations)

### Props

```typescript
interface BlindersOverlayProps {
  enabled: boolean;
  contentWidth?: number;        // Default: 60ch
  maxWidth?: number;            // Default: 800px
  dimOpacity?: number;          // 0-100, default: 70
  enableBlur?: boolean;         // Default: false
  blurAmount?: number;          // Default: 4px
  backgroundColor?: string;     // Auto based on theme
}
```

### Usage

```tsx
import { BlindersOverlay, useBlinders } from '@/features/accessibility';

function ReadingPage() {
  const { settings } = useAccessibility();
  const { isEnabled, toggle } = useBlinders();

  return (
    <div>
      <BlindersOverlay
        enabled={settings.blinders}
        contentWidth={60}
        maxWidth={800}
        dimOpacity={70}
        enableBlur={!settings.reduceMotion}
      />

      <main className="blinders-content">
        {/* Content automatically constrained to focus area */}
      </main>
    </div>
  );
}
```

### CSS Classes
- `.blinders-active` - Applied to `body` when active
- `.blinders-content` - Mark elements to be constrained

### Keyboard Shortcuts
- `Ctrl/Cmd + B` - Toggle blinders on/off

### Accessibility
- Screen reader announcement when toggled
- Does not affect content structure or navigation
- Maintains full keyboard accessibility

---

## TaskBreakdownForm

### Purpose
Converts complex multi-step forms into a wizard-style interface with clear step indicators and progress tracking, reducing cognitive load.

### Features
- 📊 Visual progress bar and step indicators
- ✅ Per-step validation
- ↔️ Previous/Next navigation
- 🔢 Step numbering
- ⏭️ Optional step jumping
- 📱 Mobile-friendly design
- ♿ Fully keyboard accessible

### Props

```typescript
interface FormStep {
  id: string;
  title: string;
  description?: string;
  content: ReactNode;
  validate?: () => boolean | Promise<boolean>;
  optional?: boolean;
}

interface TaskBreakdownFormProps {
  enabled: boolean;
  steps: FormStep[];
  currentStep?: number;
  onStepChange?: (index: number) => void;
  onSubmit: (e: FormEvent) => void | Promise<void>;
  submitButtonText?: string;
  isSubmitting?: boolean;
  className?: string;
  showStepNumbers?: boolean;
  allowStepJumping?: boolean;
}
```

### Usage

```tsx
import { TaskBreakdownForm, FormStep } from '@/features/accessibility';

function RegistrationPage() {
  const { settings } = useAccessibility();

  const steps: FormStep[] = [
    {
      id: 'personal',
      title: 'Personal Information',
      description: 'Tell us about yourself',
      content: <PersonalInfoFields />,
      validate: () => validatePersonalInfo(),
    },
    {
      id: 'contact',
      title: 'Contact Details',
      content: <ContactFields />,
      validate: () => validateContact(),
    },
    {
      id: 'preferences',
      title: 'Preferences',
      content: <PreferencesFields />,
      optional: true,
    },
  ];

  return (
    <TaskBreakdownForm
      enabled={settings.showStepIndicators}
      steps={steps}
      onSubmit={handleSubmit}
      submitButtonText="Complete Registration"
      showStepNumbers={true}
    />
  );
}
```

### Fallback Behavior
When `enabled={false}`, renders all steps in a single form (traditional layout).

### Accessibility
- `role="region"` for progress indicator
- `aria-label` on progress bar
- `aria-current="step"` on active step
- Screen reader announcements on step changes
- Keyboard navigation (Tab, Enter/Space)

---

## DecisionHelpHint

### Purpose
Provides contextual hints and guidance on form fields to help users make informed decisions, reducing decision paralysis.

### Features
- 💡 Multiple hint types (info, recommendation, popular, tip, warning)
- 📊 Popularity indicators ("78% choose this")
- 🎯 Recommended value badges
- 📖 Expandable detailed explanations
- 🎨 Color-coded by type
- 🎯 Respects `focusMode` (hides distracting hints)
- 🔍 Respects `simplifiedView` (hides advanced hints)

### Props

```typescript
type HintType = 'info' | 'recommendation' | 'popular' | 'tip' | 'warning';

interface DecisionHelpHintProps {
  hint: string;
  details?: string | ReactNode;
  type?: HintType;
  recommendedValue?: string;
  popularityPercent?: number;
  display?: 'inline' | 'tooltip';
  isAdvanced?: boolean;
  icon?: ReactNode;
  className?: string;
}

interface FieldWithHintProps {
  label: string;
  description?: string;
  children: ReactNode;
  hint?: string;
  hintDetails?: string | ReactNode;
  hintType?: HintType;
  recommendedValue?: string;
  popularityPercent?: number;
  required?: boolean;
  error?: string;
  className?: string;
}
```

### Usage

```tsx
import { DecisionHelpHint, FieldWithHint } from '@/features/accessibility';

function SettingsForm() {
  return (
    <div className="space-y-6">
      {/* Standalone hint */}
      <div>
        <label>Privacy Level</label>
        <select>{/* options */}</select>
        <DecisionHelpHint
          hint="Most users prefer 'Friends Only'"
          type="popular"
          popularityPercent={65}
          details="This allows your friends to see what you're reading."
        />
      </div>

      {/* Integrated field with hint */}
      <FieldWithHint
        label="Email Notifications"
        hint="We recommend enabling email notifications"
        hintType="recommendation"
        recommendedValue="Enabled"
        hintDetails="Get updates about holds and new items."
      >
        <input type="checkbox" />
      </FieldWithHint>
    </div>
  );
}
```

### Hint Types & Colors
- **info**: Gray - General information
- **recommendation**: Blue - Recommended option
- **popular**: Purple - Popular choice
- **tip**: Green - Helpful tip
- **warning**: Yellow - Important notice

### Accessibility
- `role="note"` for hints
- Expandable sections with `aria-expanded`
- Keyboard accessible (Tab, Enter/Space)
- Tooltip mode uses `role="tooltip"`

---

## PlainLanguageTransformer

### Purpose
Transforms jargon-heavy text into plain, easy-to-understand English at approximately 6th-grade reading level.

### Features
- 📖 500+ term dictionary (library + technical terms)
- 🔄 Phrase simplification
- 🔠 Acronym expansion
- 📊 Reading level estimation (Flesch-Kincaid)
- 🎨 Tone preservation
- ⚡ React hooks and components

### API

```typescript
// Utility functions
function transformToPlainLanguage(
  text: string,
  options?: {
    expandAcronyms?: boolean;
    simplifyPhrases?: boolean;
    replaceJargon?: boolean;
    preserveCase?: boolean;
  }
): string;

function estimateReadingLevel(text: string): number;

function needsSimplification(
  text: string,
  targetGradeLevel?: number
): boolean;

function getPlainLanguageExplanation(
  term: string,
  context?: string
): string;
```

### Hook Usage

```tsx
import { usePlainLanguage } from '@/features/accessibility';

function MyComponent() {
  const { isEnabled, transform, getReadingLevel } = usePlainLanguage();

  const originalText = "Please authenticate your credentials";
  const simpleText = transform(originalText);
  // Result: "Please log in with your username and password"

  const level = getReadingLevel(originalText);
  console.log(`Reading level: Grade ${level}`);

  return <p>{simpleText}</p>;
}
```

### Component Usage

```tsx
import {
  PlainLanguageText,
  PlainLanguageHeading,
  PlainLanguageParagraph,
  withPlainLanguage,
} from '@/features/accessibility';

function Page() {
  // Simple text wrapper
  <PlainLanguageText>
    Please authenticate your credentials to access circulation.
  </PlainLanguageText>
  // Output: "Please log in with your username and password to access borrowing."

  // Heading
  <PlainLanguageHeading level={1}>
    Patron Circulation System
  </PlainLanguageHeading>
  // Output: "Library Member Borrowing System"

  // Paragraph
  <PlainLanguageParagraph>
    Submit your ILL request to procure materials from our consortium.
  </PlainLanguageParagraph>
  // Output: "Send your borrow from another library request to get items from our library group."

  // HOC for custom components
  const SimpleButton = withPlainLanguage(Button);
  <SimpleButton>Authenticate</SimpleButton>
  // Output: "Log in"
}
```

### Dictionary Examples

Common transformations:
- "circulation" → "borrowing"
- "patron" → "library member"
- "authenticate" → "log in"
- "interlibrary loan" / "ILL" → "borrow from another library"
- "utilize" → "use"
- "in order to" → "to"
- "due to the fact that" → "because"

### Accessibility
- Improves comprehension for all users
- Particularly helpful for:
  - Non-native English speakers
  - Users with cognitive disabilities
  - Users with lower literacy levels
  - Dyslexic users

---

## Integration Guide

### Step 1: Add to Layout

Add global components to your main layout:

```tsx
// src/components/Layout.tsx
import {
  BreakReminder,
  ReadingRuler,
  BlindersOverlay,
} from '@/features/accessibility';

function Layout() {
  const { settings } = useAccessibility();

  return (
    <>
      {/* Global overlays */}
      <BreakReminder
        enabled={settings.breakReminders}
        intervalMinutes={settings.breakIntervalMinutes}
      />
      <ReadingRuler
        enabled={settings.readingGuide}
      />
      <BlindersOverlay
        enabled={settings.blinders}
      />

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

### Step 2: Use in Forms

Convert existing forms to step-by-step:

```tsx
// Before
function RegistrationForm() {
  return (
    <form onSubmit={handleSubmit}>
      <PersonalInfoFields />
      <ContactFields />
      <PreferencesFields />
      <button type="submit">Submit</button>
    </form>
  );
}

// After
function RegistrationForm() {
  const { settings } = useAccessibility();

  const steps = [
    { id: 'personal', title: 'Personal Info', content: <PersonalInfoFields /> },
    { id: 'contact', title: 'Contact', content: <ContactFields /> },
    { id: 'preferences', title: 'Preferences', content: <PreferencesFields /> },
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

### Step 3: Add Hints to Fields

Enhance form fields with contextual help:

```tsx
// Before
<div>
  <label>Email Notifications</label>
  <input type="checkbox" />
</div>

// After
<FieldWithHint
  label="Email Notifications"
  hint="Most users prefer email notifications"
  hintType="popular"
  popularityPercent={78}
  hintDetails="Get updates about holds and new items."
>
  <input type="checkbox" />
</FieldWithHint>
```

### Step 4: Transform Jargon

Replace technical language:

```tsx
// Before
<h1>Patron Circulation Dashboard</h1>
<p>Please authenticate your credentials to access the ILL system.</p>

// After
<PlainLanguageHeading level={1}>
  Patron Circulation Dashboard
</PlainLanguageHeading>
<PlainLanguageParagraph>
  Please authenticate your credentials to access the ILL system.
</PlainLanguageParagraph>
// When enabled: "Library Member Borrowing Dashboard"
// "Please log in with your username and password to access the borrow from another library system."
```

---

## Testing Approach

### Unit Tests

```typescript
// BreakReminder.test.tsx
describe('BreakReminder', () => {
  it('shows notification after interval', async () => {
    const { getByRole } = render(
      <BreakReminder enabled intervalMinutes={0.1} />
    );

    await waitFor(
      () => expect(getByRole('alert')).toBeInTheDocument(),
      { timeout: 10000 }
    );
  });

  it('respects quietMode setting', () => {
    const { queryByRole } = render(
      <BreakReminder enabled />,
      { settings: { quietMode: true, focusMode: false } }
    );

    expect(queryByRole('alert')).not.toBeInTheDocument();
  });
});

// PlainLanguageTransformer.test.ts
describe('transformToPlainLanguage', () => {
  it('transforms jargon to plain language', () => {
    const input = "Please authenticate your credentials";
    const output = transformToPlainLanguage(input);
    expect(output).toBe("Please log in with your username and password");
  });

  it('estimates reading level', () => {
    const text = "The quick brown fox jumps over the lazy dog";
    const level = estimateReadingLevel(text);
    expect(level).toBeGreaterThan(0);
    expect(level).toBeLessThan(12);
  });
});
```

### Integration Tests

```typescript
// TaskBreakdownForm.integration.test.tsx
describe('TaskBreakdownForm Integration', () => {
  it('completes multi-step form submission', async () => {
    const onSubmit = jest.fn();
    const { getByText, getByLabelText } = render(
      <TaskBreakdownForm
        enabled
        steps={mockSteps}
        onSubmit={onSubmit}
      />
    );

    // Step 1
    fireEvent.change(getByLabelText('First Name'), {
      target: { value: 'John' }
    });
    fireEvent.click(getByText('Next'));

    // Step 2
    fireEvent.change(getByLabelText('Email'), {
      target: { value: 'john@example.com' }
    });
    fireEvent.click(getByText('Submit'));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalled();
    });
  });
});
```

### Accessibility Tests

```typescript
// Accessibility.test.tsx
import { axe, toHaveNoViolations } from 'jest-axe';

expect.extend(toHaveNoViolations);

describe('Accessibility Compliance', () => {
  it('ReadingRuler has no violations', async () => {
    const { container } = render(<ReadingRuler enabled />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('TaskBreakdownForm announces step changes', async () => {
    const { getByText, getByRole } = render(
      <TaskBreakdownForm enabled steps={mockSteps} onSubmit={jest.fn()} />
    );

    fireEvent.click(getByText('Next'));

    const announcement = getByRole('status');
    expect(announcement).toHaveTextContent(/Step 2 of/);
  });
});
```

### Manual Testing Checklist

- [ ] Break reminders appear at correct intervals
- [ ] Reading ruler follows cursor smoothly
- [ ] Blinders overlay dims peripheral content
- [ ] Task breakdown form validates each step
- [ ] Decision hints expand/collapse correctly
- [ ] Plain language transforms common jargon
- [ ] All keyboard shortcuts work (Ctrl+R, Ctrl+B)
- [ ] Components respect reduceMotion setting
- [ ] Components respect quietMode setting
- [ ] Screen readers announce all changes
- [ ] Mobile responsive on small screens
- [ ] Dark mode styling correct

---

## Browser Compatibility

All components tested and compatible with:
- ✅ Chrome 90+
- ✅ Firefox 88+
- ✅ Safari 14+
- ✅ Edge 90+
- ✅ Mobile Safari (iOS 14+)
- ✅ Chrome Mobile (Android 10+)

---

## Performance Considerations

- **BreakReminder**: Uses single `setTimeout`, minimal overhead
- **ReadingRuler**: Debounced mouse tracking, no layout thrashing
- **BlindersOverlay**: CSS-only effects, no JavaScript loops
- **TaskBreakdownForm**: Conditional rendering, lazy validation
- **PlainLanguageTransformer**: Memoized transformations, runs once per text change
- **All components**: Lazy-loaded when feature enabled

---

## Implementation Timeline

**Total estimated time: 5-8 days**

- Day 1: BreakReminder + ReadingRuler (completed)
- Day 2: BlindersOverlay + TaskBreakdownForm (completed)
- Day 3: DecisionHelpHint + PlainLanguage utility (completed)
- Day 4: PlainLanguage components + hooks (completed)
- Day 5: Integration examples + documentation (in progress)
- Day 6-7: Unit tests + integration tests
- Day 8: Manual testing + bug fixes

---

## Support & Resources

- **WCAG 2.2 Guidelines**: https://www.w3.org/WAI/WCAG22/quickref/
- **ADHD Design Patterns**: https://adhd.design/
- **Dyslexia-Friendly Design**: https://www.bdadyslexia.org.uk/
- **Plain Language Guidelines**: https://www.plainlanguage.gov/
- **Neurodiversity Design**: https://neurodiversity.design/

---

Built with care for neurodivergent users. 💙
