# Guidance Components - Implementation Guide

## Quick Start

### Installation

All components are already created and ready to use. They're located in `/opt/lsc/frontend/src/components/`:

1. **StepByStepGuide.tsx** (8.4 KB) - Core step display component
2. **WorkflowCard.tsx** (5.4 KB) - Card wrapper with collapsible interface
3. **ContextualHelp.tsx** (5.8 KB) - Help callout alerts
4. **GuidanceComponents.ts** (365 B) - Central export file
5. **GuidanceComponentsExample.tsx** (11 KB) - Full working example
6. **GUIDANCE_COMPONENTS_README.md** - Complete API documentation

### Basic Import

```tsx
import {
  StepByStepGuide,
  WorkflowCard,
  ContextualHelp,
} from '@/components/GuidanceComponents'

import type { Step, WorkflowPriority, ContextualHelpType } from '@/components/GuidanceComponents'
```

---

## Step-by-Step Integration

### Step 1: Define Your Steps

```tsx
const steps: Step[] = [
  {
    id: 'step-1',
    actionTitle: 'Verb-first action title',
    instruction: 'Detailed instruction text explaining what to do',
    expectedResult: 'What the user should see when they complete this step',
    actionUrl: 'https://example.com',      // Optional
    actionLabel: 'Click Here',              // Optional
  },
  {
    id: 'step-2',
    actionTitle: 'Next action',
    instruction: 'More detailed instructions...',
    expectedResult: 'Expected outcome...',
  },
]
```

### Step 2: Create State for Tracking Progress

```tsx
const [completedSteps, setCompletedSteps] = useState<string[]>([])

const handleMarkComplete = (stepId: string) => {
  setCompletedSteps((prev) => [...prev, stepId])
}
```

### Step 3: Render the Component

```tsx
// Simple standalone component
<StepByStepGuide
  steps={steps}
  markedComplete={completedSteps}
  onMarkComplete={handleMarkComplete}
/>

// With card wrapper
<WorkflowCard
  id="my-workflow"
  title="My Workflow Title"
  description="Brief description of what this workflow does"
  priority="essential"  // or 'recommended' or 'optional'
  estimatedTime="15-20 minutes"
  steps={steps}
  markedComplete={completedSteps}
  onMarkComplete={handleMarkComplete}
/>

// With contextual help
<ContextualHelp
  type="info"  // 'stuck', 'info', 'success', or 'tip'
  title="Help Title"
  message="Help message content"
  actionLabel="Get Help"
  actionUrl="/contact"
/>
```

---

## Real-World Examples

### Example 1: Standalone Step Guide

```tsx
import { StepByStepGuide } from '@/components/GuidanceComponents'
import type { Step } from '@/components/GuidanceComponents'

export function AccountSetupGuide() {
  const [completed, setCompleted] = useState<string[]>([])

  const steps: Step[] = [
    {
      id: 'create-account',
      actionTitle: 'Create Your Library Account',
      instruction:
        'Click the "Sign Up" button in the top right. Fill in your email address, name, and password.',
      expectedResult:
        'You will receive a confirmation email and be logged into your new account.',
      actionLabel: 'Go to Sign Up',
      actionUrl: '/signup',
    },
    {
      id: 'verify-email',
      actionTitle: 'Verify Your Email Address',
      instruction:
        'Check your email inbox for a message from the library. Click the verification link in that email.',
      expectedResult:
        'Your email will be verified and you can now access all library features.',
    },
    {
      id: 'set-preferences',
      actionTitle: 'Customize Your Preferences',
      instruction:
        'Go to Settings > Preferences. Choose your communication settings, display preferences, and reading interests.',
      expectedResult:
        'Your preferences will be saved and personalized content will appear on your dashboard.',
      actionUrl: '/settings/preferences',
      actionLabel: 'Go to Settings',
    },
  ]

  return (
    <div className="max-w-3xl mx-auto p-6">
      <h1 className="text-2xl font-bold mb-6">Get Started with Your Library Account</h1>
      <StepByStepGuide
        steps={steps}
        markedComplete={completed}
        onMarkComplete={(stepId) => setCompleted([...completed, stepId])}
      />
    </div>
  )
}
```

### Example 2: Workflow with Priority Levels

```tsx
import { WorkflowCard } from '@/components/GuidanceComponents'
import type { Step } from '@/components/GuidanceComponents'

export function PrivacyGuidePage() {
  const [completedSteps, setCompletedSteps] = useState<string[]>([])

  const essentialSteps: Step[] = [
    // Google removal steps...
  ]

  const recommendedSteps: Step[] = [
    // Bing removal steps...
  ]

  const optionalSteps: Step[] = [
    // DuckDuckGo steps...
  ]

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <h1 className="text-3xl font-bold">Privacy Protection Guide</h1>

      <WorkflowCard
        id="google-removal"
        title="Remove Data from Google"
        description="Most important - Google indexes the most personal information"
        priority="essential"
        estimatedTime="15-20 minutes"
        steps={essentialSteps}
        markedComplete={completedSteps}
        onMarkComplete={(id) => setCompletedSteps([...completedSteps, id])}
      />

      <WorkflowCard
        id="bing-removal"
        title="Remove Data from Bing"
        description="Clear your information from Microsoft's search engine"
        priority="recommended"
        estimatedTime="10 minutes"
        steps={recommendedSteps}
        markedComplete={completedSteps}
        onMarkComplete={(id) => setCompletedSteps([...completedSteps, id])}
      />

      <WorkflowCard
        id="duckduckgo-removal"
        title="Remove Data from DuckDuckGo"
        description="Optional: Check privacy-focused search engines too"
        priority="optional"
        estimatedTime="5 minutes"
        steps={optionalSteps}
        markedComplete={completedSteps}
        onMarkComplete={(id) => setCompletedSteps([...completedSteps, id])}
      />
    </div>
  )
}
```

### Example 3: With Help Callouts

```tsx
import {
  StepByStepGuide,
  WorkflowCard,
  ContextualHelp,
} from '@/components/GuidanceComponents'
import type { Step } from '@/components/GuidanceComponents'

export function GuidedTutorial() {
  const [completed, setCompleted] = useState<string[]>([])
  const [workflowExpanded, setWorkflowExpanded] = useState(false)

  const steps: Step[] = [
    // ... define steps ...
  ]

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <section>
        <h1 className="text-3xl font-bold mb-4">Digital Privacy Tutorial</h1>
        <p className="text-lg text-gray-600 mb-6">
          Learn how to protect your personal information online
        </p>
      </section>

      {/* Intro help message */}
      <ContextualHelp
        type="info"
        title="What You'll Learn"
        message="This tutorial will show you how to remove personal information from search engines and protect your online privacy."
        isDismissible={true}
      />

      {/* Main workflow */}
      <WorkflowCard
        id="privacy-tutorial"
        title="Privacy Protection Workflow"
        description="Complete guide to removing your data from the internet"
        priority="essential"
        estimatedTime="45 minutes"
        steps={steps}
        markedComplete={completed}
        onMarkComplete={(id) => setCompleted([...completed, id])}
        isExpanded={workflowExpanded}
        onExpandedChange={setWorkflowExpanded}
      />

      {/* Contextual help for users stuck */}
      {workflowExpanded && (
        <ContextualHelp
          type="stuck"
          title="Getting stuck?"
          message="Our digital literacy team is here to help. You can chat with a librarian or schedule a one-on-one session."
          actionLabel="Get Help from a Librarian"
          actionUrl="/contact?service=digital-literacy"
        />
      )}

      {/* Progress-based help */}
      {completed.length > 0 && completed.length < steps.length && (
        <ContextualHelp
          type="tip"
          title="Keep going!"
          message={`You're ${Math.round((completed.length / steps.length) * 100)}% done with this tutorial.`}
          isDismissible={true}
        />
      )}

      {/* Completion celebration */}
      {completed.length === steps.length && steps.length > 0 && (
        <ContextualHelp
          type="success"
          title="Tutorial Complete!"
          message="You've taken important steps to protect your digital privacy. Great job!"
        />
      )}
    </div>
  )
}
```

---

## Styling & Customization

### Using with Existing Pages

```tsx
// In your page component
import { WorkflowCard } from '@/components/GuidanceComponents'

export default function ResourcePage() {
  return (
    <main className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-12">
        <h1 className="text-3xl font-bold mb-4">Public Library Resources</h1>
        <p className="text-lg text-gray-600">Learn how to use our services</p>
      </div>

      {/* Your content */}
      <section className="space-y-8">
        <WorkflowCard
          id="library-card-application"
          title="Apply for a Library Card"
          description="Get your library card online in just a few minutes"
          priority="essential"
          estimatedTime="5 minutes"
          steps={libraryCardSteps}
        />

        {/* More sections... */}
      </section>
    </main>
  )
}
```

### Dark Mode

All components automatically support dark mode using Tailwind's `dark:` prefix. No additional configuration needed.

```tsx
// The components will respect the user's dark mode preference automatically
// Dark mode colors are already built in:
// - dark:bg-earth-800 for backgrounds
// - dark:text-lsc-cream for text
// - dark:border-lsc-brown for borders
```

---

## Advanced Usage

### Controlled Component State

```tsx
import { useState } from 'react'
import { StepByStepGuide } from '@/components/GuidanceComponents'

export function ControlledStepGuide() {
  const [currentStep, setCurrentStep] = useState(0)
  const [completedSteps, setCompletedSteps] = useState<string[]>([])

  return (
    <StepByStepGuide
      steps={steps}
      currentStep={currentStep}
      onStepChange={setCurrentStep}
      markedComplete={completedSteps}
      onMarkComplete={(stepId) => {
        setCompletedSteps([...completedSteps, stepId])
        // Track analytics
        analytics.track('step_completed', { stepId })
      }}
    />
  )
}
```

### Dynamic Step Content

```tsx
export function DynamicWorkflow() {
  const [userLevel, setUserLevel] = useState<'beginner' | 'advanced'>('beginner')

  const beginnerSteps: Step[] = [
    // Simplified steps...
  ]

  const advancedSteps: Step[] = [
    // More technical steps...
  ]

  return (
    <WorkflowCard
      id="adaptive-workflow"
      title="Privacy Protection"
      description="Customized for your level"
      priority="essential"
      estimatedTime="20 minutes"
      steps={userLevel === 'beginner' ? beginnerSteps : advancedSteps}
    />
  )
}
```

### Combining Multiple Workflows

```tsx
export function MultipleWorkflows() {
  const [allCompleted, setAllCompleted] = useState<string[]>([])

  const workflows = [
    {
      id: 'workflow-1',
      title: 'First Workflow',
      steps: stepsA,
    },
    {
      id: 'workflow-2',
      title: 'Second Workflow',
      steps: stepsB,
    },
  ]

  return (
    <div className="space-y-6">
      {workflows.map((workflow) => (
        <WorkflowCard
          key={workflow.id}
          id={workflow.id}
          title={workflow.title}
          description="Complete this workflow"
          priority="essential"
          estimatedTime="10 minutes"
          steps={workflow.steps}
          markedComplete={allCompleted}
          onMarkComplete={(stepId) => setAllCompleted([...allCompleted, stepId])}
        />
      ))}
    </div>
  )
}
```

---

## Accessibility Checklist

When implementing these components, ensure:

- [ ] All external links open in new tabs (already built in)
- [ ] Steps are numbered sequentially starting at 1
- [ ] Action titles are verb-first (e.g., "Click the button")
- [ ] Expected results are clear and concrete
- [ ] Color is not the only indicator (we use icons + text)
- [ ] Component has proper `role` and `aria-label` attributes
- [ ] Focus indicators are visible (already styled)
- [ ] Keyboard navigation works (already implemented)
- [ ] Screen reader announces progress updates (uses `aria-live`)
- [ ] Touch targets are at least 44x44px (already implemented)

---

## Performance Tips

1. **Memoize Step Arrays**: If creating new arrays on each render, memoize them:

```tsx
const steps = useMemo(() => [
  { id: 'step-1', /* ... */ },
  { id: 'step-2', /* ... */ },
], [])
```

2. **Use useCallback for Handlers**: Prevents unnecessary re-renders:

```tsx
const handleMarkComplete = useCallback((stepId: string) => {
  setCompletedSteps([...completedSteps, stepId])
}, [completedSteps])
```

3. **Lazy Load if Many Components**: For pages with many workflows:

```tsx
const WorkflowCard = lazy(() => import('@/components/WorkflowCard'))
```

---

## Testing

### Unit Testing Example

```tsx
import { render, screen, fireEvent } from '@testing-library/react'
import { StepByStepGuide } from '@/components/GuidanceComponents'

describe('StepByStepGuide', () => {
  const steps = [
    {
      id: 'step-1',
      actionTitle: 'First Step',
      instruction: 'Do this',
      expectedResult: 'You will see this',
    },
  ]

  it('renders all steps', () => {
    render(<StepByStepGuide steps={steps} />)
    expect(screen.getByText('First Step')).toBeInTheDocument()
  })

  it('marks steps as complete', () => {
    const onMarkComplete = jest.fn()
    render(
      <StepByStepGuide
        steps={steps}
        onMarkComplete={onMarkComplete}
      />
    )

    fireEvent.click(screen.getByLabelText(/mark step 1 as complete/i))
    expect(onMarkComplete).toHaveBeenCalledWith('step-1')
  })
})
```

---

## Troubleshooting

### "Component not rendering"

Make sure you're importing from the correct path:

```tsx
// Correct
import { WorkflowCard } from '@/components/GuidanceComponents'

// Incorrect
import { WorkflowCard } from '@/components/WorkflowCard' // Missing index
```

### "TypeScript errors on Step array"

Make sure to import the Step type:

```tsx
import { StepByStepGuide, type Step } from '@/components/GuidanceComponents'

const steps: Step[] = [
  // ...
]
```

### "Colors not showing in dark mode"

Check that your HTML element has the `dark` class when dark mode is active:

```tsx
// In your Layout or root component
<html className={isDarkMode ? 'dark' : ''}>
  {/* ... */}
</html>
```

---

## API Reference Summary

### StepByStepGuide

| Prop             | Type                      | Default | Required |
| ---------------- | ------------------------- | ------- | -------- |
| steps            | Step[]                    | -       | Yes      |
| currentStep      | number                    | 0       | No       |
| onStepChange     | (index: number) => void   | -       | No       |
| markedComplete   | string[]                  | []      | No       |
| onMarkComplete   | (stepId: string) => void  | -       | No       |

### WorkflowCard

| Prop              | Type                           | Default       | Required |
| ----------------- | ------------------------------ | ------------- | -------- |
| id                | string                         | -             | Yes      |
| title             | string                         | -             | Yes      |
| description       | string                         | -             | Yes      |
| steps             | Step[]                         | -             | Yes      |
| priority          | 'essential' \| 'recommended' \| 'optional' | 'optional' | No       |
| estimatedTime     | string                         | -             | Yes      |
| onStepChange      | (index: number) => void        | -             | No       |
| markedComplete    | string[]                       | []            | No       |
| onMarkComplete    | (stepId: string) => void       | -             | No       |
| isExpanded        | boolean                        | false         | No       |
| onExpandedChange  | (expanded: boolean) => void    | -             | No       |

### ContextualHelp

| Prop        | Type                                     | Default   | Required |
| ----------- | ---------------------------------------- | --------- | -------- |
| type        | 'stuck' \| 'info' \| 'success' \| 'tip' | 'info'    | No       |
| title       | string                                   | -         | Yes      |
| message     | string                                   | -         | Yes      |
| actionLabel | string                                   | 'Get Help' | No       |
| actionUrl   | string                                   | -         | No       |
| onAction    | () => void                               | -         | No       |
| onClose     | () => void                               | -         | No       |
| isDismissible | boolean                                | true      | No       |
| ariaLive    | 'polite' \| 'assertive'                  | 'polite'  | No       |

---

## Need Help?

Refer to:
1. **GUIDANCE_COMPONENTS_README.md** - Full API documentation
2. **GuidanceComponentsExample.tsx** - Working example
3. Component JSDoc comments in the source files
