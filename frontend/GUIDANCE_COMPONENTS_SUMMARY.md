# Guidance Components - Summary

## Overview

Three production-ready React components for displaying step-by-step guides and workflows in the LSC public library resource website. Built with TypeScript, React, Tailwind CSS, and lucide-react icons. Fully accessible and neurodivergent-friendly.

## Files Created

```
/opt/lsc/frontend/src/components/
├── StepByStepGuide.tsx              (8.4 KB)  - Numbered steps with progress
├── WorkflowCard.tsx                 (5.4 KB)  - Collapsible card container
├── ContextualHelp.tsx               (5.8 KB)  - Alert-style help callouts
├── GuidanceComponents.ts            (365 B)   - Central export file
├── GuidanceComponentsExample.tsx     (11 KB)   - Full working example
├── GUIDANCE_COMPONENTS_README.md     - Complete API documentation
└── IMPLEMENTATION_GUIDE.md          - Integration guide with examples
```

## Component Overview

### 1. StepByStepGuide

Displays numbered sequential steps with visual progress indicators.

```tsx
<StepByStepGuide
  steps={[
    {
      id: "step-1",
      actionTitle: "Open Google Search",
      instruction: "Search for your name or address",
      expectedResult: "You'll see your personal information",
      actionUrl: "https://google.com",
      actionLabel: "Start Search"
    },
    // ... more steps
  ]}
  markedComplete={completedSteps}
  onMarkComplete={(stepId) => { /* ... */ }}
/>
```

**Features:**
- Numbered circular indicators (changes color on completion)
- Visual connector lines between steps
- Progress bar showing completion percentage
- Action buttons with external link support
- "Mark Done" buttons for user tracking
- Expected outcome section for each step
- Semantic `<ol>` and `<li>` HTML
- Full ARIA labels for accessibility

### 2. WorkflowCard

Container for multi-step processes with priority levels and time estimates.

```tsx
<WorkflowCard
  id="google-removal"
  title="Remove Your Data from Google"
  description="Delete personal information like your phone number and address"
  priority="essential"          // or 'recommended' or 'optional'
  estimatedTime="15-20 minutes"
  steps={googleRemovalSteps}
/>
```

**Features:**
- Collapsible/expandable card design
- Time estimate with clock icon
- Priority badge ("Start Here" for essential)
- Orange accent border for essential workflows
- Nested StepByStepGuide inside
- Smooth expand/collapse animations
- Touch-friendly expand button

### 3. ContextualHelp

Alert-style callouts for providing just-in-time help.

```tsx
<ContextualHelp
  type="stuck"    // 'stuck' | 'info' | 'success' | 'tip'
  title="Need help with this step?"
  message="We can walk you through this process."
  actionLabel="Get Help"
  actionUrl="/contact?context=google-removal"
/>
```

**Features:**
- Four help types with distinct colors and icons
- Left-side colored border accent
- Optional action button/link
- Dismissible with X button
- Semantic ARIA roles (alert, status, region)
- Live region announcements
- Color-coded for different contexts

## Design Principles

### Neurodivergent Accessibility
- Clear, verb-first action titles
- Progressive disclosure (start with summary, expand for details)
- Visual progress indicators reduce cognitive load
- Consistent spacing and visual hierarchy
- Optional progress tracking

### Visual Design
- Uses LSC color palette
- Full dark mode support
- 44x44px minimum touch targets (WCAG 2.2 AAA)
- High contrast text
- Smooth animations (respects prefers-reduced-motion)

### Accessibility
- Semantic HTML structure
- Comprehensive ARIA labels
- Keyboard navigation throughout
- Screen reader friendly
- Clear focus indicators
- Live regions for dynamic updates

## Color Scheme

**Help Type Colors:**

| Type    | Color   | Icon           | Use Case                 |
| ------- | ------- | -------------- | ------------------------ |
| stuck   | Amber   | AlertCircle    | User confused/stuck      |
| info    | Blue    | Info           | General information      |
| success | Green   | CheckCircle    | Celebration/completion   |
| tip     | Violet  | HelpCircle     | Helpful tips/tricks      |

**LSC Colors Used:**
- lsc-orange (primary action)
- lsc-dark (text on light backgrounds)
- lsc-cream (light background)
- lsc-brown (dark backgrounds)
- earth-800 (dark mode)

## Icons Used (lucide-react)

- ArrowRight, Check, ExternalLink
- Clock, ChevronDown, Star
- AlertCircle, HelpCircle, CheckCircle, Info, X

## Quick Start

### 1. Import

```tsx
import {
  StepByStepGuide,
  WorkflowCard,
  ContextualHelp,
} from '@/components/GuidanceComponents'

import type { Step } from '@/components/GuidanceComponents'
```

### 2. Define Steps

```tsx
const steps: Step[] = [
  {
    id: 'step-1',
    actionTitle: 'Verb-first action',
    instruction: 'Detailed instructions...',
    expectedResult: 'Expected outcome...',
    actionUrl: 'https://example.com',
    actionLabel: 'Click Here',
  },
  // ... more steps
]
```

### 3. Render Component

```tsx
const [completed, setCompleted] = useState<string[]>([])

<WorkflowCard
  id="my-workflow"
  title="Workflow Title"
  description="Brief description"
  priority="essential"
  estimatedTime="10 minutes"
  steps={steps}
  markedComplete={completed}
  onMarkComplete={(id) => setCompleted([...completed, id])}
/>
```

## Real-World Example

See `GuidanceComponentsExample.tsx` for a complete, working example showing:
- Google data removal workflow (essential priority)
- Bing data removal workflow (recommended priority)
- Contextual help integrated throughout
- Pro tips section with help callouts
- Success celebration message

## Integration Pattern

```tsx
// Complete working pattern
<div className="max-w-4xl mx-auto space-y-6">
  {/* Introduction */}
  <section>
    <h1 className="text-3xl font-bold">Guide Title</h1>
    <p>Description</p>
  </section>

  {/* Intro help */}
  <ContextualHelp
    type="info"
    title="What You'll Learn"
    message="This guide shows..."
  />

  {/* Main workflow */}
  <WorkflowCard
    id="workflow-1"
    title="First Workflow"
    description="Description"
    priority="essential"
    estimatedTime="15 minutes"
    steps={steps1}
    markedComplete={completed}
    onMarkComplete={(id) => setCompleted([...completed, id])}
  />

  {/* Additional workflows */}
  <WorkflowCard
    id="workflow-2"
    title="Second Workflow"
    description="Description"
    priority="recommended"
    estimatedTime="10 minutes"
    steps={steps2}
    markedComplete={completed}
    onMarkComplete={(id) => setCompleted([...completed, id])}
  />

  {/* Help for stuck users */}
  <ContextualHelp
    type="stuck"
    title="Need help?"
    message="We're here to help."
    actionLabel="Contact Us"
    actionUrl="/contact"
  />

  {/* Success message */}
  {completed.length === totalSteps && (
    <ContextualHelp
      type="success"
      title="You did it!"
      message="Great work!"
    />
  )}
</div>
```

## Component Props Summary

### StepByStepGuide

```typescript
interface StepByStepGuideProps {
  steps: Step[]
  currentStep?: number
  onStepChange?: (stepIndex: number) => void
  markedComplete?: string[]
  onMarkComplete?: (stepId: string) => void
}

interface Step {
  id: string
  actionTitle: string
  instruction: string
  expectedResult: string
  actionUrl?: string
  actionLabel?: string
}
```

### WorkflowCard

```typescript
interface WorkflowCardProps {
  id: string
  title: string
  description: string
  steps: Step[]
  priority?: 'essential' | 'recommended' | 'optional'
  estimatedTime: string
  onStepChange?: (stepIndex: number) => void
  markedComplete?: string[]
  onMarkComplete?: (stepId: string) => void
  isExpanded?: boolean
  onExpandedChange?: (expanded: boolean) => void
}
```

### ContextualHelp

```typescript
interface ContextualHelpProps {
  type?: 'stuck' | 'info' | 'success' | 'tip'
  title: string
  message: string
  actionLabel?: string
  actionUrl?: string
  onAction?: () => void
  onClose?: () => void
  isDismissible?: boolean
  ariaLive?: 'polite' | 'assertive'
}
```

## Accessibility Features

- Semantic HTML (`<ol>`, `<li>`, `<aside>`, `<article>`)
- ARIA labels on all interactive elements
- ARIA roles for different component types
- ARIA live regions for announcements
- Keyboard navigation support
- Screen reader friendly
- High contrast ratios (4.5:1 minimum)
- 44x44px minimum touch targets
- Focus indicators on all interactive elements
- Dark mode with proper contrast

## Browser Support

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

## Performance

All components are:
- Functional components with React hooks
- No unnecessary re-renders
- No external dependencies beyond React and lucide-react
- CSS-only animations
- Efficient state management

## Documentation Files

1. **GUIDANCE_COMPONENTS_README.md** - Complete API reference with all props, types, and examples
2. **IMPLEMENTATION_GUIDE.md** - Step-by-step integration guide with real-world examples
3. **GuidanceComponentsExample.tsx** - Working example with Google/Bing data removal guide

## Next Steps

1. Import components into your page: `import { WorkflowCard } from '@/components/GuidanceComponents'`
2. Define your steps as an array of Step objects
3. Track completed steps with `useState`
4. Render WorkflowCard or StepByStepGuide components
5. Wrap with ContextualHelp components for guidance
6. See IMPLEMENTATION_GUIDE.md for detailed examples

## Support

For detailed information on:
- **API Reference**: See GUIDANCE_COMPONENTS_README.md
- **Integration Examples**: See IMPLEMENTATION_GUIDE.md
- **Working Demo**: See GuidanceComponentsExample.tsx
- **JSDoc Comments**: See component source files

## File Locations

All components are in:
```
/opt/lsc/frontend/src/components/
```

Import with:
```tsx
import {
  StepByStepGuide,
  WorkflowCard,
  ContextualHelp,
} from '@/components/GuidanceComponents'
```
