<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Neurodivergent UX Implementation Guide

This guide shows you how to connect neurodivergent settings to any component in the app.

## Quick Start

### 1. Import the Hook

```tsx
import { useNeurodivergentUX } from '@/hooks/useNeurodivergentUX'
```

### 2. Use in Your Component

```tsx
function MyComponent() {
  const {
    focusMode,
    quietMode,
    shouldHideFOMO,
    getButtonClass
  } = useNeurodivergentUX()

  // Use the settings to adapt your UI
  return (
    <div>
      {!quietMode && <UrgencyBadge />}
      <button className={getButtonClass('primary')}>Click Me</button>
    </div>
  )
}
```

## Pattern Templates

### Pattern 1: Hiding FOMO/Urgency Content

```tsx
function EventCard({ event }) {
  const { shouldHideFOMO, shouldShowBadge } = useNeurodivergentUX()

  return (
    <div>
      <h3>{event.title}</h3>

      {/* Hide urgency indicators in quiet mode */}
      {!shouldHideFOMO && event.spotsRemaining < 5 && (
        <span className="text-red-600">Only {event.spotsRemaining} spots left!</span>
      )}

      {/* Conditionally show "new" badges */}
      {shouldShowBadge('new') && event.isNew && (
        <span className="badge">New!</span>
      )}
    </div>
  )
}
```

### Pattern 2: Adapting Layout Based on Focus Mode

```tsx
function PageLayout({ children }) {
  const { getHeaderMode, getSidebarMode, getContentWidth } = useNeurodivergentUX()

  const headerMode = getHeaderMode() // 'full' | 'minimal' | 'hidden'
  const sidebarMode = getSidebarMode() // 'full' | 'icons' | 'hidden'
  const contentWidth = getContentWidth() // 'narrow' | 'normal' | 'wide'

  return (
    <div>
      {headerMode !== 'hidden' && (
        <Header minimal={headerMode === 'minimal'} />
      )}

      <div className={`flex max-w-${contentWidth === 'narrow' ? '2xl' : contentWidth === 'normal' ? '4xl' : '7xl'} mx-auto`}>
        {sidebarMode !== 'hidden' && (
          <Sidebar iconsOnly={sidebarMode === 'icons'} />
        )}

        <main className="flex-1">
          {children}
        </main>
      </div>
    </div>
  )
}
```

### Pattern 3: Conditional Confirmations

```tsx
import { ConditionalConfirm } from '@/components/neurodivergent'

function DeleteButton({ itemId, onDelete }) {
  return (
    <ConditionalConfirm
      action="destructive"
      title="Delete this item?"
      message="This item will be permanently deleted."
      onConfirm={() => onDelete(itemId)}
    >
      <button className="btn-danger">Delete</button>
    </ConditionalConfirm>
  )
}
```

### Pattern 4: Simplified View

```tsx
function CatalogItemCard({ item }) {
  const {
    simplifiedView,
    shouldShowImages,
    getCardClass
  } = useNeurodivergentUX()

  return (
    <div className={getCardClass()}>
      {/* Only show cover image if not in simplified mode */}
      {shouldShowImages('decorative') && item.coverUrl && (
        <img src={item.coverUrl} alt="" />
      )}

      <h3>{item.title}</h3>
      <p>{item.author}</p>

      {/* Hide extra details in simplified view */}
      {!simplifiedView && (
        <div className="details">
          <p>{item.description}</p>
          <div className="badges">
            {item.tags.map(tag => <Badge key={tag}>{tag}</Badge>)}
          </div>
        </div>
      )}
    </div>
  )
}
```

### Pattern 5: Animation Control

```tsx
function AnimatedCard() {
  const {
    getAnimationClass,
    getTransitionClass,
    shouldShowAnimation
  } = useNeurodivergentUX()

  return (
    <div className={getCardClass()}>
      {/* Transition only if not reduced motion */}
      <button className={`btn ${getTransitionClass()}`}>
        Click Me
      </button>

      {/* Decorative animation - respects reduceMotion */}
      {shouldShowAnimation('decorative') && (
        <div className="sparkle-effect motion-safe:animate-pulse" />
      )}

      {/* Functional animation - always show */}
      {shouldShowAnimation('functional') && (
        <div className="loading-spinner" />
      )}
    </div>
  )
}
```

### Pattern 6: Task Breakdown

```tsx
function MultiStepForm() {
  const { shouldBreakdownTasks, shouldShowProgress } = useNeurodivergentUX()
  const [currentStep, setCurrentStep] = useState(1)
  const totalSteps = 4

  return (
    <div>
      {/* Show progress indicator if enabled */}
      {shouldShowProgress && (
        <div className="progress-bar">
          <span>Step {currentStep} of {totalSteps}</span>
          <div className="bar">
            <div style={{ width: `${(currentStep / totalSteps) * 100}%` }} />
          </div>
        </div>
      )}

      {/* Break down into clear steps if enabled */}
      {shouldBreakdownTasks ? (
        <div className="step-by-step">
          {currentStep === 1 && <Step1 onNext={() => setCurrentStep(2)} />}
          {currentStep === 2 && <Step2 onNext={() => setCurrentStep(3)} />}
          {currentStep === 3 && <Step3 onNext={() => setCurrentStep(4)} />}
          {currentStep === 4 && <Step4 onSubmit={handleSubmit} />}
        </div>
      ) : (
        <div className="all-at-once">
          <AllFieldsForm onSubmit={handleSubmit} />
        </div>
      )}
    </div>
  )
}
```

### Pattern 7: Decision Help

```tsx
function ChoiceSelector() {
  const {
    shouldSimplifyChoices,
    decisionHelp
  } = useNeurodivergentUX()

  const allOptions = [
    { id: 1, label: 'Option A', popular: true },
    { id: 2, label: 'Option B', popular: true },
    { id: 3, label: 'Option C', popular: false },
    { id: 4, label: 'Option D', popular: false },
    { id: 5, label: 'Option E', popular: false },
  ]

  // Show fewer options if simplified
  const options = shouldSimplifyChoices
    ? allOptions.filter(opt => opt.popular)
    : allOptions

  return (
    <div>
      <label>Choose an option:</label>

      {/* Show decision hints if enabled */}
      {decisionHelp && (
        <p className="helper-text">
          Most people choose Option A or B. Not sure? Option A is a safe choice.
        </p>
      )}

      <select>
        {options.map(opt => (
          <option key={opt.id} value={opt.id}>
            {opt.label}
            {decisionHelp && opt.popular && ' (Popular)'}
          </option>
        ))}
      </select>

      {/* Show "more options" link if simplified */}
      {shouldSimplifyChoices && (
        <button onClick={() => showAllOptions()}>
          Show all {allOptions.length} options
        </button>
      )}
    </div>
  )
}
```

### Pattern 8: Gentle Language

```tsx
function ErrorMessage({ error }) {
  const { shouldUseGentleLanguage } = useNeurodivergentUX()

  const message = shouldUseGentleLanguage
    ? error.message
        .replace(/failed/gi, 'did not complete')
        .replace(/error/gi, 'issue')
        .replace(/invalid/gi, 'not quite right')
    : error.message

  return (
    <div className="alert">
      <p>{message}</p>
      {shouldUseGentleLanguage && (
        <p className="helper">No worries! Let's try that again.</p>
      )}
    </div>
  )
}
```

### Pattern 9: Hide Deadlines

```tsx
function DueDateDisplay({ dueDate }) {
  const { shouldHideDeadlines, shouldUseGentleLanguage } = useNeurodivergentUX()

  if (shouldHideDeadlines) {
    return (
      <p className="text-muted">
        {shouldUseGentleLanguage
          ? 'Take your time!'
          : 'No rush'
        }
      </p>
    )
  }

  const daysUntilDue = calculateDaysUntil(dueDate)

  return (
    <p className={daysUntilDue < 3 ? 'text-red-600' : 'text-gray-600'}>
      Due: {formatDate(dueDate)}
      {daysUntilDue < 3 && !shouldUseGentleLanguage && ' (Soon!)'}
    </p>
  )
}
```

### Pattern 10: Using Reusable Components

```tsx
import {
  NeurodivergentCard,
  ConditionalConfirm,
  QuietModeToggle,
  FocusModeLayout
} from '@/components/neurodivergent'

function MyPage() {
  return (
    <FocusModeLayout>
      {/* Quick toggle for users on this page */}
      <div className="mb-4">
        <QuietModeToggle />
      </div>

      {/* Cards that respect settings */}
      <NeurodivergentCard>
        <h3>Card Title</h3>
        <p>Content automatically adapts to user settings</p>

        <ConditionalConfirm
          action="destructive"
          title="Delete this?"
          message="This will remove the item."
          onConfirm={handleDelete}
        >
          <button>Delete</button>
        </ConditionalConfirm>
      </NeurodivergentCard>
    </FocusModeLayout>
  )
}
```

## Component-Specific CSS Classes

The hook provides utility functions for consistent styling:

### Button Classes

```tsx
const { getButtonClass } = useNeurodivergentUX()

// Primary button
<button className={getButtonClass('primary')}>Save</button>

// Secondary button
<button className={getButtonClass('secondary')}>Cancel</button>

// Danger button (for destructive actions)
<button className={getButtonClass('danger')}>Delete</button>
```

### Card Classes

```tsx
const { getCardClass } = useNeurodivergentUX()

// Regular card
<div className={getCardClass()}>...</div>

// Elevated card (more prominent shadow)
<div className={getCardClass(true)}>...</div>
```

### Input Classes

```tsx
const { getInputClass } = useNeurodivergentUX()

<input
  type="text"
  className={getInputClass()}
  placeholder="Enter text..."
/>
```

## Available Settings

### From AccessibilityContext

- `focusMode` - Hide non-essential UI
- `quietMode` - Reduce urgency and animations
- `simplifiedView` - Minimize visual complexity
- `reduceMotion` - Disable animations
- `mutedColors` - Use calmer color palette
- `showImages` - Show/hide images
- `preferPagination` - Use pagination instead of infinite scroll
- `noFOMO` - Hide "trending" and urgency messages
- `blinders` - Narrow content width
- `breakReminders` - Show break reminders
- `undoEnabled` - Enable undo functionality
- `bionicReading` - Bold first part of words

### From NeurodivergentSettings

- `taskBreakdown` - Break tasks into steps
- `decisionHelp` - Show decision hints
- `simplifiedChoices` - Reduce number of options
- `confirmActions` - Confirm before major actions
- `previewChanges` - Preview before applying
- `hideDeadlines` - Don't show due dates prominently
- `gentleReminders` - Use soft reminder language
- `sessionResume` - Resume where you left off
- `anonymousBrowsing` - Browse privately

### Computed Helpers

- `shouldConfirm(action)` - Check if action needs confirmation
- `shouldShowUndo` - Show undo functionality
- `shouldHideFOMO` - Hide FOMO elements
- `shouldSimplifyChoices` - Reduce options
- `shouldBreakdownTasks` - Show step-by-step
- `shouldPreviewChanges` - Show preview before applying
- `shouldUseGentleLanguage` - Use calm language
- `shouldHideDeadlines` - Hide deadline pressure
- `shouldShowProgress` - Show progress indicators
- `getContentWidth()` - Get optimal content width
- `getHeaderMode()` - Get header display mode
- `getSidebarMode()` - Get sidebar display mode

## Testing Checklist

### Manual Testing

For each major page, test with these preset combinations:

#### 1. Focus Mode Preset
- [ ] Focus mode enabled
- [ ] Sidebar hidden or minimized
- [ ] Header simplified
- [ ] Content width narrowed
- [ ] Non-essential elements hidden

#### 2. Quiet Mode Preset
- [ ] Quiet mode enabled
- [ ] No urgency messages ("X spots left!")
- [ ] No "trending" or "popular" badges
- [ ] Animations disabled or minimal
- [ ] Muted color palette

#### 3. Simplified View Preset
- [ ] Simplified view enabled
- [ ] Decorative images hidden
- [ ] Extra details collapsed
- [ ] Clear borders on cards
- [ ] Reduced visual complexity

#### 4. Calm Preset (Anxiety Support)
- [ ] Hide deadlines enabled
- [ ] Gentle language used
- [ ] Confirmations on destructive actions
- [ ] Undo functionality visible
- [ ] No time pressure elements

### Automated Testing Patterns

```tsx
import { render, screen } from '@testing-library/react'
import { AccessibilityProvider } from '@/features/accessibility/context/AccessibilityContext'
import { NeurodivergentSettingsProvider } from '@/contexts/NeurodivergentSettingsContext'

function renderWithSettings(component, accessibilitySettings = {}, neuroSettings = {}) {
  return render(
    <AccessibilityProvider>
      <NeurodivergentSettingsProvider>
        {component}
      </NeurodivergentSettingsProvider>
    </AccessibilityProvider>
  )
}

describe('Component with Neurodivergent Support', () => {
  it('hides FOMO elements in quiet mode', () => {
    renderWithSettings(<MyComponent />, { quietMode: true })

    expect(screen.queryByText(/only \d+ spots left/i)).not.toBeInTheDocument()
  })

  it('shows confirmation for destructive actions', () => {
    renderWithSettings(
      <MyComponent />,
      {},
      { processing: { confirmActions: true } }
    )

    const deleteBtn = screen.getByText(/delete/i)
    deleteBtn.click()

    expect(screen.getByText(/are you sure/i)).toBeInTheDocument()
  })

  it('simplifies choices when enabled', () => {
    renderWithSettings(
      <MyComponent />,
      {},
      { executiveFunction: { simplifiedChoices: true } }
    )

    const options = screen.getAllByRole('option')
    expect(options.length).toBeLessThan(5) // Should have fewer options
  })
})
```

## Migration Guide for Existing Pages

### Step 1: Import the Hook

Add to your imports:
```tsx
import { useNeurodivergentUX } from '@/hooks/useNeurodivergentUX'
```

### Step 2: Extract Settings You Need

At the top of your component:
```tsx
const {
  focusMode,
  quietMode,
  shouldHideFOMO,
  getCardClass
} = useNeurodivergentUX()
```

### Step 3: Conditionally Render FOMO Elements

Find urgency messages and wrap them:
```tsx
// Before
<span className="urgent">Only 3 spots left!</span>

// After
{!shouldHideFOMO && <span className="urgent">Only 3 spots left!</span>}
```

### Step 4: Adapt Layout Based on Focus Mode

```tsx
// Before
<div className="max-w-7xl mx-auto">

// After
const contentWidth = getContentWidth()
<div className={`max-w-${contentWidth === 'narrow' ? '2xl' : '7xl'} mx-auto`}>
```

### Step 5: Replace Hardcoded Classes with Helpers

```tsx
// Before
<div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 hover:shadow-lg transition-all">

// After
<div className={getCardClass()}>
```

## Performance Considerations

The `useNeurodivergentUX` hook uses `useMemo` to prevent unnecessary recalculations. Settings are only recomputed when the underlying context values change.

```tsx
// This is efficient - helpers are memoized
const { shouldHideFOMO, getCardClass } = useNeurodivergentUX()

// Avoid calling the hook multiple times in the same component
// ❌ Bad
function MyComponent() {
  const { focusMode } = useNeurodivergentUX()
  // ...later in render
  const { quietMode } = useNeurodivergentUX() // Wasteful!
}

// ✅ Good
function MyComponent() {
  const { focusMode, quietMode } = useNeurodivergentUX()
}
```

## Estimated Implementation Effort

### Per Page Type:

- **Simple Content Page (e.g., About)**: 1-2 hours
  - Add hook import
  - Wrap FOMO elements
  - Apply layout helpers

- **List/Browse Page (e.g., Events, Catalog)**: 3-4 hours
  - Implement quiet mode filtering
  - Add focus mode layout
  - Update card components
  - Add QuietModeToggle

- **Form Page (e.g., Checkout, Registration)**: 4-5 hours
  - Add task breakdown support
  - Implement decision help
  - Add confirmations
  - Add progress indicators

- **Dashboard/Complex Page (e.g., Account)**: 5-6 hours
  - Multiple layout modes
  - Various confirmation dialogs
  - Undo support
  - Settings integration

### Total Project: 3-5 days
- Day 1: Core hooks and components (completed)
- Day 2: Major pages (Events, Catalog, Account)
- Day 3: Remaining pages (Home, Forms, Settings)
- Day 4: Testing and refinement
- Day 5: Documentation and team training

## Support and Questions

For questions or issues:
1. Check this guide first
2. Look at CatalogPage.tsx for a complete working example
3. Review the hook implementation in /hooks/useNeurodivergentUX.ts
4. Ask in #accessibility channel
