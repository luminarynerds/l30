<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Guidance Components - Quick Reference Card

## Three Components, One Goal: Clear Step-by-Step Learning

### Component 1: StepByStepGuide
**Purpose:** Display numbered steps with visual progress

```tsx
import { StepByStepGuide, type Step } from '@/components/GuidanceComponents'

const steps: Step[] = [
  {
    id: 'step-1',
    actionTitle: 'Click Button',
    instruction: 'Find and click the blue button',
    expectedResult: 'Page will load',
    actionUrl: 'https://example.com',
    actionLabel: 'Click Here'
  }
]

<StepByStepGuide
  steps={steps}
  markedComplete={['step-1']}
  onMarkComplete={(id) => console.log(id)}
/>
```

### Component 2: WorkflowCard
**Purpose:** Container with priority badge, time estimate, collapsible interface

```tsx
import { WorkflowCard } from '@/components/GuidanceComponents'

<WorkflowCard
  id="workflow-1"
  title="Learn How to..."
  description="A short description"
  priority="essential"  // or 'recommended' or 'optional'
  estimatedTime="10 minutes"
  steps={steps}
  isExpanded={false}
  onExpandedChange={(exp) => console.log(exp)}
/>
```

### Component 3: ContextualHelp
**Purpose:** Alert-style help callouts

```tsx
import { ContextualHelp } from '@/components/GuidanceComponents'

<ContextualHelp
  type="info"  // 'stuck', 'info', 'success', 'tip'
  title="Pro Tip"
  message="Here's something useful"
  actionLabel="Learn More"
  actionUrl="/more"
/>
```

## Import Pattern

```tsx
import {
  StepByStepGuide,
  WorkflowCard,
  ContextualHelp,
} from '@/components/GuidanceComponents'

import type { Step, WorkflowPriority, ContextualHelpType } from '@/components/GuidanceComponents'
```

## Complete Example

```tsx
import { useState } from 'react'
import { WorkflowCard, ContextualHelp, type Step } from '@/components/GuidanceComponents'

export function MyPage() {
  const [completed, setCompleted] = useState<string[]>([])

  const steps: Step[] = [
    {
      id: 'step-1',
      actionTitle: 'First Action',
      instruction: 'Do this first',
      expectedResult: 'You will see X',
    },
    {
      id: 'step-2',
      actionTitle: 'Second Action',
      instruction: 'Do this next',
      expectedResult: 'You will see Y',
    },
  ]

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <h1 className="text-3xl font-bold">My Workflow</h1>

      <ContextualHelp
        type="info"
        title="Getting Started"
        message="This workflow takes about 5 minutes"
      />

      <WorkflowCard
        id="my-workflow"
        title="Complete Workflow"
        description="Follow these steps to learn"
        priority="essential"
        estimatedTime="5 minutes"
        steps={steps}
        markedComplete={completed}
        onMarkComplete={(id) => setCompleted([...completed, id])}
      />

      {completed.length === steps.length && (
        <ContextualHelp
          type="success"
          title="Great Job!"
          message="You completed the workflow!"
        />
      )}
    </div>
  )
}
```

## Step Interface

```typescript
interface Step {
  id: string              // Unique identifier
  actionTitle: string     // e.g., "Click the Button" (verb-first)
  instruction: string     // Detailed explanation
  expectedResult: string  // What user should see
  actionUrl?: string      // Optional link to open
  actionLabel?: string    // Label for link button
}
```

## WorkflowCard Props

| Prop | Type | Required | Default |
|------|------|----------|---------|
| id | string | Yes | - |
| title | string | Yes | - |
| description | string | Yes | - |
| steps | Step[] | Yes | - |
| priority | 'essential' \| 'recommended' \| 'optional' | No | 'optional' |
| estimatedTime | string | Yes | - |
| markedComplete | string[] | No | [] |
| onMarkComplete | (id: string) => void | No | - |
| isExpanded | boolean | No | false |
| onExpandedChange | (expanded: boolean) => void | No | - |

## ContextualHelp Props

| Prop | Type | Default |
|------|------|---------|
| type | 'stuck' \| 'info' \| 'success' \| 'tip' | 'info' |
| title | string | - |
| message | string | - |
| actionLabel | string | 'Get Help' |
| actionUrl | string | - |
| isDismissible | boolean | true |

## Help Types Color Guide

| Type | Color | When to Use |
|------|-------|------------|
| stuck | Amber | User is confused |
| info | Blue | General information |
| success | Green | Celebrate completion |
| tip | Violet | Share a helpful tip |

## Tailwind Colors Used

```
lsc-orange          # Primary action
lsc-dark            # Text on light
lsc-cream           # Light background
lsc-brown           # Dark background
earth-800           # Dark mode background
lsc-border          # Borders
```

All colors have dark mode variants using `dark:` prefix.

## Icons Provided

All icons from lucide-react:
- Check, ExternalLink, Clock, ChevronDown, Star
- AlertCircle, HelpCircle, CheckCircle, Info, X

## Key Features

### StepByStepGuide
- Numbered circles (1, 2, 3...)
- Progress bar
- Visual connector lines
- Mark complete buttons
- External link support

### WorkflowCard
- Priority badge ("Start Here")
- Time estimate
- Expand/collapse animation
- Orange accent for essential

### ContextualHelp
- 4 color schemes
- Dismissible
- Action button
- Screen reader announcements

## Accessibility

- Semantic HTML
- ARIA labels
- Keyboard navigation
- Screen reader friendly
- 44x44px touch targets
- High contrast

## Dark Mode

Automatic! Uses Tailwind's `dark:` classes.

## Mobile Responsive

All components are mobile-first responsive.

## No New Dependencies

Uses only:
- React (existing)
- Tailwind CSS (existing)
- lucide-react (existing)

## File Locations

```
/opt/l30/frontend/src/components/StepByStepGuide.tsx
/opt/l30/frontend/src/components/WorkflowCard.tsx
/opt/l30/frontend/src/components/ContextualHelp.tsx
/opt/l30/frontend/src/components/GuidanceComponents.ts
```

## Documentation Files

1. **GUIDANCE_COMPONENTS_README.md** - Full API docs
2. **IMPLEMENTATION_GUIDE.md** - Integration examples
3. **GUIDANCE_COMPONENTS_SUMMARY.md** - Feature overview
4. **GuidanceComponentsExample.tsx** - Working demo

## Quick Patterns

### Pattern 1: Standalone Steps
```tsx
<StepByStepGuide steps={steps} />
```

### Pattern 2: Single Workflow
```tsx
<WorkflowCard
  id="wf1"
  title="Title"
  description="Desc"
  priority="essential"
  estimatedTime="10 min"
  steps={steps}
/>
```

### Pattern 3: Multiple Workflows
```tsx
<WorkflowCard
  id="wf1" title="First" ... priority="essential"
/>
<WorkflowCard
  id="wf2" title="Second" ... priority="recommended"
/>
```

### Pattern 4: With Help
```tsx
<ContextualHelp type="info" title="..." message="..." />
<WorkflowCard ... />
<ContextualHelp type="stuck" title="..." message="..." />
```

## Common Patterns

### Track Progress Across Multiple Workflows
```tsx
const [all, setAll] = useState<string[]>([])

<WorkflowCard
  steps={steps1}
  markedComplete={all}
  onMarkComplete={(id) => setAll([...all, id])}
/>
```

### Show Success Message
```tsx
{completed.length === steps.length && (
  <ContextualHelp
    type="success"
    title="Done!"
    message="Great job!"
  />
)}
```

### Conditional Help
```tsx
{workflowExpanded && (
  <ContextualHelp
    type="stuck"
    title="Need help?"
    message="Contact us"
  />
)}
```

## Testing Tips

- Use React Testing Library
- Test step completion
- Test expand/collapse
- Test help dismissal
- Test keyboard navigation
- Test dark mode

## Performance Tips

1. Memoize step arrays
2. Use useCallback for handlers
3. Lazy load if many components

## Browser Support

Chrome 90+, Firefox 88+, Safari 14+, Edge 90+

## Next Steps

1. Import the components
2. Define your steps
3. Add tracking state
4. Render the component
5. Add help callouts

## Need Help?

- See GUIDANCE_COMPONENTS_README.md for API
- See IMPLEMENTATION_GUIDE.md for examples
- See GuidanceComponentsExample.tsx for working code
- See component JSDoc comments

---

**Ready to use. No setup required. No new dependencies. Just import and go!**
