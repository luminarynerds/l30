# Neurodivergent Accessibility Components

This directory contains examples and documentation for all 6 neurodivergent-first accessibility components.

## Components Overview

### 1. BreakReminder
Gentle break notifications for users who experience hyperfocus. Helps prevent burnout by reminding users to take regular breaks.

**Key Features:**
- Configurable interval (default: 30 minutes)
- Snooze functionality (5, 10 minutes)
- Respects quietMode and focusMode settings
- Shows session duration
- Beautiful toast notification design

**Usage:**
```tsx
<BreakReminder
  enabled={settings.breakReminders}
  intervalMinutes={settings.breakIntervalMinutes}
  onBreakTaken={() => console.log('Break taken')}
  onSnooze={(minutes) => console.log(`Snoozed for ${minutes} minutes`)}
/>
```

**Global Usage:**
Added to Layout.tsx for automatic functionality across the app.

---

### 2. ReadingRuler
Visual line that follows the cursor to help with reading focus and tracking. Particularly helpful for users with dyslexia or attention difficulties.

**Key Features:**
- Follows cursor position
- Keyboard shortcut toggle (Ctrl/Cmd + R)
- Configurable height and opacity
- Respects reduceMotion setting
- Auto-hides after 2 seconds of no movement (reduced distraction)

**Usage:**
```tsx
<ReadingRuler
  enabled={settings.readingGuide}
  height={60}
  opacity={30}
  position="center"
/>
```

**Hook Usage:**
```tsx
const { isEnabled, toggle, enable, disable } = useReadingRuler();
```

---

### 3. BlindersOverlay
Narrows the visible content area and dims the periphery. Reduces visual distraction for users with ADHD or sensory processing sensitivities.

**Key Features:**
- Configurable content width (default: 60ch)
- Optional blur effect on peripheral content
- Keyboard shortcut toggle (Ctrl/Cmd + B)
- Respects reduceMotion setting
- Visual focus mode indicator

**Usage:**
```tsx
<BlindersOverlay
  enabled={settings.blinders}
  contentWidth={60}
  maxWidth={800}
  dimOpacity={70}
  enableBlur={false}
/>
```

**Hook Usage:**
```tsx
const { isEnabled, toggle, enable, disable } = useBlinders();
```

---

### 4. TaskBreakdownForm
Converts complex multi-step forms into manageable chunks. Reduces cognitive load by showing one step at a time with clear progress tracking.

**Key Features:**
- Step-by-step progression
- Visual progress bar and step indicators
- Per-step validation
- Optional step skipping
- Mobile-friendly design
- Keyboard navigation support

**Usage:**
```tsx
<TaskBreakdownForm
  enabled={settings.taskBreakdown}
  steps={[
    {
      id: 'step1',
      title: 'Step 1',
      description: 'First step',
      content: <FormFields />,
      validate: () => validateStep1(),
      optional: false,
    },
    // More steps...
  ]}
  onSubmit={handleSubmit}
  submitButtonText="Submit"
  allowStepJumping={true}
/>
```

---

### 5. DecisionHelpHint
Provides contextual hints and guidance on form fields. Helps users with decision paralysis by offering recommendations and statistics.

**Key Features:**
- 5 hint types: info, recommendation, popular, tip, warning
- Expandable detailed explanations
- Usage statistics (e.g., "78% of users choose this")
- Recommended value badges
- Respects focusMode and simplifiedView settings

**Component Usage:**
```tsx
<DecisionHelpHint
  hint="Most users prefer email notifications"
  type="popular"
  popularityPercent={78}
  recommendedValue="Email"
  details="Email lets you manage notifications at your pace."
/>
```

**Field Wrapper Usage:**
```tsx
<FieldWithHint
  label="Contact Method"
  hint="Most users choose email"
  hintType="popular"
  popularityPercent={78}
  required
>
  <select>
    <option>Email</option>
    <option>Phone</option>
  </select>
</FieldWithHint>
```

---

### 6. PlainLanguageText
Transforms complex jargon and technical language into plain English at approximately 6th-grade reading level.

**Key Features:**
- Jargon to plain English dictionary (500+ terms)
- Automatic context-aware transformations
- Three components: PlainLanguageText, PlainLanguageHeading, PlainLanguageParagraph
- Higher-order component: withPlainLanguage
- Reading level estimation

**Usage:**
```tsx
<PlainLanguageText>
  Please authenticate your credentials
  {/* Displays: "Please log in with your username and password" */}
</PlainLanguageText>

<PlainLanguageHeading level={2}>
  System Configuration Complete
  {/* Displays: "Setup Complete" */}
</PlainLanguageHeading>

<PlainLanguageParagraph>
  Utilize the aforementioned interface to navigate.
  {/* Displays: "Use the above interface to go through the site." */}
</PlainLanguageParagraph>
```

**Hook Usage:**
```tsx
const { isEnabled, transform, getReadingLevel, shouldSimplify, explain } = usePlainLanguage();
const simplified = transform("Complex term");
const level = getReadingLevel(text);
const explanation = explain("term", "context");
```

---

## Integration Examples

See `NeurodivergentComponentsExample.tsx` for three complete examples:

1. **RegistrationFormExample** - Shows TaskBreakdownForm with DecisionHelpHint and PlainLanguageText
2. **AccessibilitySettingsPageExample** - Demonstrates all components on a settings page
3. **ReadingContentExample** - Shows reading assistance features together

---

## Settings Integration

All components respect the following settings from UnifiedAccessibilityContext:

- `breakReminders` - Enable/disable break reminder
- `breakIntervalMinutes` - Minutes between reminders (default: 30)
- `readingGuide` - Enable/disable reading ruler
- `blinders` - Enable/disable blinders overlay
- `taskBreakdown` - Enable/disable task breakdown form
- `plainLanguage` - Enable/disable plain language transformation
- `focusMode` - Hide distracting hints
- `simplifiedView` - Hide advanced options
- `reduceMotion` - Disable animations
- `quietMode` - Disable sounds

---

## Accessibility

All components are fully accessible:

- WCAG 2.2 AA compliant
- Keyboard navigation support
- Screen reader friendly
- Focus indicators visible
- Semantic HTML
- ARIA labels where appropriate

---

## Mobile Responsive

All components are designed mobile-first:

- Touch-friendly button sizes
- Responsive layouts
- Safe area insets respected
- Bottom sheet patterns for mobile
- Adaptive spacing and sizing

---

## Dark Mode Support

All components support light and dark themes:

- Automatic theme detection
- High contrast support
- Color blindness filters compatible
- Smooth theme transitions

---

## Performance

Components are optimized for performance:

- Memoized components reduce re-renders
- Efficient event handling
- Lazy animations (respect reduceMotion)
- Minimal DOM operations
- Debounced event handlers

---

## Testing

To test the neurodivergent components:

1. Enable settings in the accessibility panel
2. Try keyboard shortcuts:
   - `Ctrl/Cmd + R` - Toggle reading ruler
   - `Ctrl/Cmd + B` - Toggle blinders overlay
3. Test with screen readers
4. Verify keyboard navigation works
5. Check mobile responsiveness

---

## Resources

- [NEURODIVERGENT_COMPONENTS.md](../../../NEURODIVERGENT_COMPONENTS.md) - Full documentation
- [UnifiedAccessibilityContext](../context/UnifiedAccessibilityContext.tsx) - Settings management
- [plainLanguageTransformer](../utils/plainLanguageTransformer.ts) - Jargon dictionary
