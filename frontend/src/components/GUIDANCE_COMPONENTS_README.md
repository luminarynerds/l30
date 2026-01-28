# Guidance Components

A set of three interconnected React components designed for displaying step-by-step guides, workflows, and contextual help in the LSC public library resource website. Built with TypeScript, React, Tailwind CSS, and lucide-react icons. Fully accessible and neurodivergent-friendly.

## Components Overview

### 1. StepByStepGuide

Displays numbered sequential steps with visual progress indicators and completion tracking.

**Features:**
- Numbered circular step indicators
- Visual connector lines between steps
- Action titles (verb-first for clarity)
- Detailed instruction text
- Expected outcome for each step
- Optional external action buttons
- Step completion tracking
- Progress bar visualization
- Semantic HTML (`<ol>` and `<li>`)
- Full ARIA labels and roles
- Dark mode support

**Props:**

```typescript
interface StepByStepGuideProps {
  steps: Step[]                          // Array of step objects
  currentStep?: number                   // Currently active step (0-indexed)
  onStepChange?: (stepIndex: number) => void
  markedComplete?: string[]              // Array of completed step IDs
  onMarkComplete?: (stepId: string) => void
}

interface Step {
  id: string                             // Unique identifier
  actionTitle: string                    // Verb-first action title
  instruction: string                    // Detailed instruction
  expectedResult: string                 // Expected outcome
  actionUrl?: string                     // Optional external link
  actionLabel?: string                   // Label for action button
}
```

**Example Usage:**

```tsx
import { StepByStepGuide } from '@/components/GuidanceComponents'

const steps = [
  {
    id: 'step-1',
    actionTitle: 'Open Google Search',
    instruction: 'Visit google.com and enter your name in the search box',
    expectedResult: 'You will see search results with your personal information',
    actionUrl: 'https://google.com',
    actionLabel: 'Go to Google Search',
  },
  // ... more steps
]

<StepByStepGuide
  steps={steps}
  currentStep={0}
  onStepChange={(stepIndex) => console.log('Now on step:', stepIndex)}
  markedComplete={['step-1']}
  onMarkComplete={(stepId) => console.log('Marked complete:', stepId)}
/>
```

**Accessibility Features:**
- Semantic `<ol>` and `<li>` for proper document structure
- ARIA labels for step buttons and progress bar
- Screen reader friendly step numbering
- Focus indicators on interactive elements
- Keyboard navigation support
- High contrast between step states

---

### 2. WorkflowCard

Container for multi-step processes with priority levels, time estimates, and collapsible interface.

**Features:**
- Collapsible/expandable card design
- Title and description
- Time estimate display with clock icon
- Priority badges ("Start Here" for essential workflows)
- Nested StepByStepGuide component
- Smooth expand/collapse animations
- Orange accent border for essential workflows
- Responsive design
- Touch-friendly controls

**Props:**

```typescript
type WorkflowPriority = 'essential' | 'recommended' | 'optional'

interface WorkflowCardProps {
  id: string                           // Unique identifier
  title: string                        // Workflow title
  description: string                  // Brief description
  steps: Step[]                        // Array of steps
  priority?: WorkflowPriority          // Default: 'optional'
  estimatedTime: string                // e.g., "10 minutes"
  onStepChange?: (stepIndex: number) => void
  markedComplete?: string[]            // Completed step IDs
  onMarkComplete?: (stepId: string) => void
  isExpanded?: boolean                 // Default: false
  onExpandedChange?: (expanded: boolean) => void
}
```

**Example Usage:**

```tsx
import { WorkflowCard } from '@/components/GuidanceComponents'

<WorkflowCard
  id="google-removal"
  title="Remove Your Data from Google"
  description="Delete personal information like your phone number and address"
  priority="essential"
  estimatedTime="15-20 minutes"
  steps={googleRemovalSteps}
  onExpandedChange={(expanded) => {
    if (expanded) {
      analytics.track('workflow_expanded', { workflow: 'google-removal' })
    }
  }}
/>
```

**Styling Notes:**
- Essential workflows get an orange accent border
- Header background is slightly highlighted for essential workflows
- Expand/collapse chevron rotates smoothly
- Hover effects on the entire header area

---

### 3. ContextualHelp

Alert-style callout for providing just-in-time help and contextual guidance.

**Features:**
- Four help types: `stuck`, `info`, `success`, `tip`
- Left-side colored border accent
- Icon matching help type
- Title and message content
- Optional action button/link
- Dismissible with X button
- Semantic ARIA role (alert, status, region)
- Live region announcements for important messages
- Color-coded for different contexts

**Props:**

```typescript
type ContextualHelpType = 'stuck' | 'info' | 'success' | 'tip'

interface ContextualHelpProps {
  type?: ContextualHelpType              // Default: 'info'
  title: string                          // Alert title
  message: string                        // Alert message
  actionLabel?: string                   // Button label
  actionUrl?: string                     // URL to navigate to
  onAction?: () => void                  // Custom action handler
  onClose?: () => void                   // Called when dismissed
  isDismissible?: boolean                // Default: true
  ariaLive?: 'polite' | 'assertive'      // Default: 'polite'
}
```

**Help Types:**

| Type    | Icon           | Color   | Use When                              |
| ------- | -------------- | ------- | ------------------------------------- |
| stuck   | AlertCircle    | Amber   | User is stuck or confused             |
| info    | Info           | Blue    | Providing general information         |
| success | CheckCircle    | Green   | Celebrating completion or success     |
| tip     | HelpCircle     | Violet  | Sharing a helpful tip or trick        |

**Example Usage:**

```tsx
import { ContextualHelp } from '@/components/GuidanceComponents'

// User stuck on a step
<ContextualHelp
  type="stuck"
  title="Need help with this step?"
  message="We can walk you through this process step by step."
  actionLabel="Chat with Librarian"
  actionUrl="/contact?context=google-removal"
/>

// Informational callout
<ContextualHelp
  type="info"
  title="What is Google Search?"
  message="Google Search is the world's most popular search engine..."
/>

// Success/encouragement message
<ContextualHelp
  type="success"
  title="Great progress!"
  message="You've completed 3 of 5 steps. Keep going!"
  isDismissible={true}
/>

// Pro tip
<ContextualHelp
  type="tip"
  title="Pro Tip"
  message="You can bookmark this page for quick access later."
  isDismissible={false}
/>
```

**Accessibility Features:**
- Semantic `<aside>` element
- Proper ARIA roles (alert, status, region)
- ARIA live regions for announcements
- Clear visual affordances
- Close button with accessible label
- High contrast text

---

## Using All Three Components Together

See the complete example in `GuidanceComponentsExample.tsx` for a real-world implementation showing how these three components work together to create a cohesive learning experience.

### Pattern: Workflow with Contextual Help

```tsx
import {
  StepByStepGuide,
  WorkflowCard,
  ContextualHelp,
} from '@/components/GuidanceComponents'

export function GoogleRemovalGuide() {
  const [completedSteps, setCompletedSteps] = useState([])
  const [workflowExpanded, setWorkflowExpanded] = useState(false)

  return (
    <div className="space-y-6">
      {/* Introduction */}
      <section>
        <h1 className="text-3xl font-bold mb-2">Remove Your Data from Google</h1>
        <p>Protect your privacy by removing personal information from search results.</p>
      </section>

      {/* Informational help */}
      <ContextualHelp
        type="info"
        title="Why Remove Your Data?"
        message="Personal information in search results can be used for spam, phishing, and identity theft."
      />

      {/* Main workflow */}
      <WorkflowCard
        id="google-removal"
        title="Remove Your Data from Google"
        description="Step-by-step instructions for removing your phone number and address"
        priority="essential"
        estimatedTime="15-20 minutes"
        steps={googleRemovalSteps}
        markedComplete={completedSteps}
        onMarkComplete={(stepId) => setCompletedSteps([...completedSteps, stepId])}
        isExpanded={workflowExpanded}
        onExpandedChange={setWorkflowExpanded}
      />

      {/* Contextual help for stuck users */}
      {workflowExpanded && (
        <ContextualHelp
          type="stuck"
          title="Need help?"
          message="If you're having trouble finding the settings, our librarians can help."
          actionLabel="Schedule Help"
          actionUrl="/schedule-help"
        />
      )}

      {/* Success celebration */}
      {completedSteps.length === googleRemovalSteps.length && (
        <ContextualHelp
          type="success"
          title="You did it!"
          message="Great work protecting your privacy!"
          isDismissible={true}
        />
      )}
    </div>
  )
}
```

---

## Design Principles

### Neurodivergent Accessibility
- Clear, verb-first action titles for clarity
- Progressive disclosure (start with summary, expand for details)
- Visual progress indicators reduce cognitive load
- Consistent spacing and visual hierarchy
- Options to track progress and completion
- Minimal distraction from core content

### Visual Design
- Uses LSC color palette: lsc-orange, lsc-dark, lsc-cream, lsc-brown
- Full dark mode support with `dark:` classes
- 44x44px minimum touch targets (WCAG 2.2 Level AAA)
- High contrast ratios for all text
- Smooth transitions and animations (respects `prefers-reduced-motion`)

### Accessibility
- Semantic HTML structure
- Comprehensive ARIA labels and roles
- Keyboard navigation throughout
- Screen reader friendly
- Focus indicators on all interactive elements
- Live regions for dynamic content updates

---

## Tailwind Classes Used

The components use these custom Tailwind colors from your design system:
- `lsc-orange` - Primary action color
- `lsc-dark` - Text on light backgrounds
- `lsc-cream` - Light background
- `lsc-brown` - Dark backgrounds, borders
- `earth-800` - Dark mode backgrounds
- `lsc-border` - Light borders

Dark mode variants are included for all components using `dark:` prefix.

---

## Icons from lucide-react

Required imports:
- `ArrowRight` - Step navigation
- `Check` - Step completion, success states
- `ExternalLink` - External action links
- `Clock` - Time estimates
- `ChevronDown` - Expand/collapse indicator
- `Star` - Priority badges
- `AlertCircle` - "Stuck" help type
- `HelpCircle` - "Tip" help type
- `CheckCircle` - "Success" help type
- `Info` - "Info" help type
- `X` - Dismiss buttons

---

## Testing Notes

### Manual Testing Checklist
- [ ] Expand/collapse WorkflowCard works
- [ ] Step completion marks steps as done
- [ ] Progress bar updates correctly
- [ ] Action buttons navigate correctly
- [ ] ContextualHelp dismisses properly
- [ ] Dark mode rendering works
- [ ] Mobile responsiveness (320px+)
- [ ] Keyboard navigation works
- [ ] Screen reader announces all content
- [ ] Focus states are visible

### Keyboard Navigation
- `Tab` - Move between interactive elements
- `Enter/Space` - Activate buttons
- `Escape` - Could be added for modal-style help (future)

---

## Browser Support

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

All components use standard React hooks and CSS, with no bleeding-edge features.

---

## File Structure

```
/src/components/
├── StepByStepGuide.tsx           # Main steps component
├── WorkflowCard.tsx              # Card container
├── ContextualHelp.tsx            # Help callouts
├── GuidanceComponents.ts         # Central export file
├── GuidanceComponentsExample.tsx # Complete working example
└── GUIDANCE_COMPONENTS_README.md # This file
```

---

## Performance Considerations

All components are functional components using React hooks:
- No unnecessary re-renders (controlled components)
- No external dependencies beyond React and lucide-react
- CSS-only animations (Tailwind's `animate-in`, transitions)
- Efficient state management with `useState`

---

## Future Enhancements

Potential improvements (without breaking existing API):
- Add step prerequisites/dependencies
- Add estimated time per individual step
- Add step-level notes or detailed instructions
- Add keyboard shortcuts for navigation
- Add progress persistence to localStorage
- Add theming customization props
- Add step validation/verification
- Add step branching (conditional steps)

---

## Support & Questions

For questions about these components, refer to:
1. Component JSDoc comments in the files
2. `GuidanceComponentsExample.tsx` for usage patterns
3. This README for API documentation

## License

These components are part of the Little Schitt's Creek Public Library Resource Website.
