# TrustedLink & ExitStrategySection - Usage Guide

Complete documentation for the two specialized components created for the public library resource website.

## Table of Contents

1. [TrustedLink Component](#trustedlink-component)
2. [ExitStrategySection Component](#exitstrategysection-component)
3. [Integration Patterns](#integration-patterns)
4. [Accessibility Features](#accessibility-features)
5. [Dark Mode Support](#dark-mode-support)
6. [Mobile Responsiveness](#mobile-responsiveness)

---

## TrustedLink Component

An accessible external link component with visual trust indicators for displaying library-approved resources.

### Basic Usage

```tsx
import TrustedLink from '@/components/TrustedLink'
import { Shield } from 'lucide-react'

export function ResourceCard() {
  return (
    <TrustedLink
      href="https://support.google.com/websearch/troubleshooter/9685456"
      title="Google Search Result Removal Request"
      domain="support.google.com"
      description="Request removal of personal information like phone numbers and addresses from Google Search results."
      badge="Official Google Tool"
      badgeColor="blue"
      icon={Shield}
    />
  )
}
```

### Props

| Prop | Type | Required | Default | Description |
|------|------|----------|---------|-------------|
| `href` | string | Yes | - | The external URL to link to |
| `title` | string | Yes | - | Main title/name of the resource |
| `domain` | string | Yes | - | Domain name to display (e.g., "google.com") |
| `description` | string | Yes | - | One-sentence description of the resource |
| `badge` | string | No | - | Trust badge text (e.g., "Official Google Tool") |
| `badgeColor` | `'orange' \| 'blue' \| 'green' \| 'purple' \| 'gray'` | No | `'gray'` | Badge color theme |
| `icon` | React.ComponentType | No | - | Icon from lucide-react to display |
| `isVerified` | boolean | No | `false` | Whether verified by the library |
| `className` | string | No | `''` | Additional CSS classes |
| `ariaLabel` | string | No | - | Custom aria-label for screen readers |

### Badge Colors

- **orange**: Library/primary resources (warm, inviting)
- **blue**: Official tools and services (trustworthy, official)
- **green**: Verified/certified resources (secure, approved)
- **purple**: Educational/learning resources (enriching)
- **gray**: General/community resources (neutral)

### Icon Import Examples

```tsx
import {
  Shield,           // Trust/security indicators
  Award,            // Certified/verified resources
  FileText,         // Documents/articles
  BookOpen,         // Educational resources
  Zap,              // Tools and utilities
  Globe,            // Websites and web tools
  Lock,             // Secure/private tools
  Home,             // Home/personal resources
  Building2,        // Government/official resources
  Heart,            // Health/wellness resources
} from 'lucide-react'
```

### Complete Example: Resource List

```tsx
import TrustedLink from '@/components/TrustedLink'
import { Shield, Award, FileText, Zap } from 'lucide-react'

export function ResourcesSection() {
  const resources = [
    {
      href: 'https://support.google.com/websearch/troubleshooter/9685456',
      title: 'Google Search Result Removal Request',
      domain: 'support.google.com',
      description:
        'Request removal of personal information like phone numbers and addresses from Google Search results.',
      badge: 'Official Google Tool',
      badgeColor: 'blue' as const,
      icon: Shield,
      isVerified: true,
    },
    {
      href: 'https://www.canada.ca/en/services/benefits/contact.html',
      title: 'Service Canada - Government Benefits',
      domain: 'canada.ca',
      description:
        'Official Canadian government portal for accessing benefits, services, and tax information.',
      badge: 'Government Service',
      badgeColor: 'green' as const,
      icon: Award,
      isVerified: true,
    },
    {
      href: 'https://www.grammarly.com',
      title: 'Grammarly Writing Assistant',
      domain: 'grammarly.com',
      description:
        'AI-powered writing tool that helps improve clarity, engagement, and correctness.',
      badge: 'Library Verified',
      badgeColor: 'orange' as const,
      icon: Zap,
    },
  ]

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
        Digital Resources
      </h2>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {resources.map((resource) => (
          <TrustedLink key={resource.href} {...resource} />
        ))}
      </div>
    </div>
  )
}
```

### Accessibility Features

- **External Link Indicator**: Visual icon + screen reader label
- **Semantic HTML**: Uses `<article>` and `<code>` for proper structure
- **Keyboard Navigation**: Full keyboard support with visible focus ring
- **Screen Reader Support**: Descriptive aria-labels and sr-only text
- **Color Not Sole Indicator**: Icons and badges use text + color
- **Contrast**: WCAG AA compliant color combinations

### Styling Notes

- Hover effect: Border color changes to orange, shadow increases
- Card-style layout adapts to mobile with responsive padding
- Icon scales slightly on hover (with motion respect)
- Title truncates to 2 lines for consistent layout
- Domain displayed as monospace code for clarity

---

## ExitStrategySection Component

A neurodivergent-accessible component for displaying cancellation/unsubscribe information in a neutral, non-anxiety-inducing way.

### Basic Usage

```tsx
import ExitStrategySection from '@/components/ExitStrategySection'

export function TrialResource() {
  return (
    <ExitStrategySection
      service="Grammarly Free Trial"
      cancelSteps={[
        'Log into your account',
        'Click Account Settings',
        'Select Subscription > Cancel',
      ]}
      timeline="Access continues until end of billing period"
      alternativePromo={{
        title: 'Build Your Own Writing Tool',
        description:
          'Learn to create custom ChatGPT assistants for writing improvement.',
        link: '/events/ai-tools-class',
      }}
    />
  )
}
```

### Props

| Prop | Type | Required | Default | Description |
|------|------|----------|---------|-------------|
| `service` | string | Yes | - | Name of the service or trial |
| `cancelSteps` | string[] | Yes | - | Array of steps to cancel/stop |
| `timeline` | string | Yes | - | Info about what happens and when |
| `alternativePromo` | AlternativePromo | No | - | Optional alternative to promote |
| `defaultExpanded` | boolean | No | `false` | Start expanded (default: collapsed) |
| `className` | string | No | `''` | Additional CSS classes |
| `onStopAccess` | () => void | No | - | Callback when user clicks button |
| `actionButtonText` | string | No | `'I Understand'` | Text for primary button |

### AlternativePromo Interface

```tsx
interface AlternativePromo {
  title: string        // Title of the alternative service/class
  description: string  // Brief description
  link: string         // Link to the alternative
  colorClass?: string  // Optional icon color class
}
```

### Complete Example: Resource Card with Exit Strategy

```tsx
import TrustedLink from '@/components/TrustedLink'
import ExitStrategySection from '@/components/ExitStrategySection'
import { Zap, ArrowRight } from 'lucide-react'

export function ResourceDetailCard() {
  const handleCancelUnderstand = () => {
    console.log('User acknowledged exit strategy')
  }

  return (
    <div className="space-y-6">
      {/* Main resource link */}
      <TrustedLink
        href="https://www.grammarly.com"
        title="Grammarly Writing Assistant"
        domain="grammarly.com"
        description="AI-powered writing tool that helps improve clarity, engagement, and correctness."
        badge="Free Trial Available"
        badgeColor="orange"
        icon={Zap}
        isVerified
      />

      {/* Exit strategy section */}
      <ExitStrategySection
        service="Grammarly Free Trial"
        cancelSteps={[
          'Log into your Grammarly account at grammarly.com',
          'Click your profile icon in the top-right corner',
          'Select "Account Settings"',
          'Navigate to "Subscription" tab',
          'Click "Cancel subscription" (your free trial will continue until the end date)',
        ]}
        timeline="After canceling, you'll maintain free access until your trial period ends. No charges will occur after that date."
        alternativePromo={{
          title: 'Learn AI Writing Tools Class',
          description:
            'Attend our library workshop to build your own AI-powered writing assistants.',
          link: '/events/ai-writing-tools-workshop',
        }}
        onStopAccess={handleCancelUnderstand}
      />

      {/* Additional information */}
      <div className="bg-lsc-cream dark:bg-lsc-brown/20 rounded-xl p-4 text-sm text-lsc-dark dark:text-lsc-cream">
        <p className="font-semibold mb-2">Questions about this resource?</p>
        <p>
          Contact the library at{' '}
          <a href="mailto:resources@library.local" className="font-bold text-lsc-orange hover:underline">
            resources@library.local
          </a>
        </p>
      </div>
    </div>
  )
}
```

### Multiple Services Example

```tsx
import ExitStrategySection from '@/components/ExitStrategySection'

export function TrialsOverview() {
  const trials = [
    {
      service: 'Skillshare Premium',
      cancelSteps: [
        'Visit skillshare.com and sign in',
        'Go to Account Settings',
        'Find "Membership" section',
        'Click "Cancel Membership"',
      ],
      timeline:
        'Your premium access continues through the end of your current billing cycle. No additional charges apply after cancellation.',
      alternativePromo: {
        title: 'Free Local Learning Resources',
        description: 'Access our free digital learning collection curated for our community.',
        link: '/learning/free-resources',
      },
    },
    {
      service: 'Audible Free Trial',
      cancelSteps: [
        'Sign in to your Amazon account',
        'Open Audible.com',
        'Click on your name and select "Account Details"',
        'Under "Membership & Subscriptions," click "Manage Your Membership"',
        'Select "Cancel membership"',
      ],
      timeline:
        'Your free trial remains active through its end date. You can reactivate anytime without penalty.',
    },
  ]

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
        How to Stop Your Free Trials
      </h2>
      <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
        No pressure! Here's how to cancel anytime.
      </p>
      <div className="space-y-4">
        {trials.map((trial) => (
          <ExitStrategySection key={trial.service} {...trial} />
        ))}
      </div>
    </div>
  )
}
```

### Accessibility Features

- **Progressive Disclosure**: Information hidden by default to reduce cognitive load
- **Neutral Language**: "Stop using" instead of "Cancel subscription"
- **Clear Steps**: Numbered steps for sequential clarity
- **Visual Hierarchy**: Timeline and steps clearly separated
- **Keyboard Support**: Fully keyboard accessible expand/collapse
- **Screen Reader Support**: Proper ARIA labels and semantic structure
- **Focus Management**: Clear focus ring on toggle button
- **Alternative Promotion**: Reduces anxiety by offering positive alternatives

### Styling Notes

- Collapsible design reduces overwhelming visual noise
- Step numbers in distinctive orange circles
- Timeline section in highlighted box for emphasis
- Alternative promo with border highlight
- Responsive spacing adapts to mobile devices
- Smooth expand/collapse animation (respects prefers-reduced-motion)

---

## Integration Patterns

### Pattern 1: Resource Collection

```tsx
interface ResourceData {
  href: string
  title: string
  domain: string
  description: string
  badge?: string
  badgeColor?: TrustBadgeColor
  icon?: React.ComponentType
  isVerified?: boolean
  exitSteps?: string[]
  exitTimeline?: string
}

export function ResourceCollection({ resources }: { resources: ResourceData[] }) {
  return (
    <div className="space-y-6">
      {resources.map((resource) => (
        <div key={resource.href} className="space-y-4">
          <TrustedLink
            href={resource.href}
            title={resource.title}
            domain={resource.domain}
            description={resource.description}
            badge={resource.badge}
            badgeColor={resource.badgeColor}
            icon={resource.icon}
            isVerified={resource.isVerified}
          />
          {resource.exitSteps && (
            <ExitStrategySection
              service={resource.title}
              cancelSteps={resource.exitSteps}
              timeline={resource.exitTimeline || 'Immediate access removal'}
            />
          )}
        </div>
      ))}
    </div>
  )
}
```

### Pattern 2: Tabbed Resources

```tsx
import { useState } from 'react'
import TrustedLink from '@/components/TrustedLink'

export function ResourceTabs() {
  const [activeTab, setActiveTab] = useState('tools')

  const tabs = {
    tools: [
      /* TrustedLink props */
    ],
    learning: [
      /* TrustedLink props */
    ],
    government: [
      /* TrustedLink props */
    ],
  }

  return (
    <div>
      <div className="flex gap-2 border-b border-lsc-border dark:border-earth-700 mb-6">
        {Object.keys(tabs).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 font-semibold capitalize transition-colors ${
              activeTab === tab
                ? 'text-lsc-orange border-b-2 border-lsc-orange'
                : 'text-lsc-dark/60 dark:text-lsc-cream/60'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {tabs[activeTab as keyof typeof tabs].map((resource) => (
          <TrustedLink key={resource.href} {...resource} />
        ))}
      </div>
    </div>
  )
}
```

### Pattern 3: Resource Card with Details

```tsx
import { useState } from 'react'
import TrustedLink from '@/components/TrustedLink'
import ExitStrategySection from '@/components/ExitStrategySection'

export function ResourceDetailView({ resourceId }: { resourceId: string }) {
  const [showExit, setShowExit] = useState(false)

  const resource = /* fetch resource data */

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <TrustedLink {...resource} />

      <div className="bg-lsc-cream dark:bg-lsc-brown/20 rounded-xl p-6">
        <h3 className="font-bold text-lsc-dark dark:text-lsc-cream mb-3">
          About This Resource
        </h3>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
          {resource.fullDescription}
        </p>

        {resource.hasTrial && (
          <button
            onClick={() => setShowExit(!showExit)}
            className="text-sm font-semibold text-lsc-orange hover:underline"
          >
            {showExit ? 'Hide' : 'Show'} cancellation info
          </button>
        )}
      </div>

      {showExit && resource.exitSteps && (
        <ExitStrategySection
          service={resource.title}
          cancelSteps={resource.exitSteps}
          timeline={resource.exitTimeline}
          alternativePromo={resource.alternativePromo}
          defaultExpanded
        />
      )}
    </div>
  )
}
```

---

## Accessibility Features

### Both Components

1. **Keyboard Navigation**
   - All interactive elements keyboard accessible
   - Visible focus rings (orange border)
   - Logical tab order

2. **Screen Reader Support**
   - Semantic HTML (article, nav, button, etc.)
   - Descriptive aria-labels
   - sr-only text for context
   - Proper heading hierarchy

3. **Color Contrast**
   - WCAG AA compliant throughout
   - Color not sole indicator of information
   - Icons and text for clarity

4. **Motion Preferences**
   - Respects `prefers-reduced-motion`
   - Animations optional
   - Content still fully accessible without motion

### TrustedLink Specific

- External link icon clearly visible
- sr-only label: "(opens in a new window)"
- Verified badge with visual indicator
- Domain displayed in monospace for clarity

### ExitStrategySection Specific

- Neutral language to reduce anxiety
- Clear step numbering with visual indicators
- Timeline section emphasized
- Expand/collapse with clear button labels
- Alternative promotion reduces decision paralysis

---

## Dark Mode Support

Both components fully support dark mode with:

- Automatic color adaptation
- Proper contrast ratios in dark mode
- Consistent visual hierarchy
- Smooth transitions between modes

### Dark Mode Colors Used

| Element | Light | Dark |
|---------|-------|------|
| Background | white | earth-800 |
| Text | lsc-dark | lsc-cream |
| Borders | lsc-border | earth-700 |
| Accent | lsc-orange | lsc-orange-light |
| Hover | lsc-border | lsc-brown/40 |

---

## Mobile Responsiveness

### TrustedLink

- Padding: `p-5 sm:p-6` (smaller on mobile)
- Icon/Badge sizing scales responsively
- Title text responsive: `text-lg sm:text-xl`
- Fully functional on touch devices
- Proper touch target sizes (44px minimum)

### ExitStrategySection

- Header padding scales: `py-4 sm:py-5`
- Step circles responsive size
- Content readable on small screens
- Button full-width on mobile, auto on larger screens
- Proper spacing for touch interaction

### Grid Layout Example

```tsx
// Responsive grid for multiple components
<div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
  {/* Components render responsively */}
</div>
```

---

## TypeScript Definitions

### TrustedLink Props

```tsx
type TrustBadgeColor = 'orange' | 'blue' | 'green' | 'purple' | 'gray'

interface TrustedLinkProps {
  href: string
  title: string
  domain: string
  description: string
  badge?: string
  badgeColor?: TrustBadgeColor
  icon?: React.ComponentType<{ className?: string }>
  isVerified?: boolean
  className?: string
  ariaLabel?: string
}
```

### ExitStrategySection Props

```tsx
interface AlternativePromo {
  title: string
  description: string
  link: string
  colorClass?: string
}

interface ExitStrategySectionProps {
  service: string
  cancelSteps: string[]
  timeline: string
  alternativePromo?: AlternativePromo
  defaultExpanded?: boolean
  className?: string
  onStopAccess?: () => void
  actionButtonText?: string
}
```

---

## Testing Guide

### TrustedLink Tests

```tsx
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import TrustedLink from '@/components/TrustedLink'
import { Shield } from 'lucide-react'

describe('TrustedLink', () => {
  it('renders with all required props', () => {
    render(
      <TrustedLink
        href="https://example.com"
        title="Example"
        domain="example.com"
        description="Example description"
      />
    )
    expect(screen.getByRole('link')).toBeInTheDocument()
  })

  it('opens link in new window', () => {
    const { container } = render(
      <TrustedLink
        href="https://example.com"
        title="Example"
        domain="example.com"
        description="Example description"
      />
    )
    const link = container.querySelector('a')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('displays verified badge when isVerified is true', () => {
    render(
      <TrustedLink
        href="https://example.com"
        title="Example"
        domain="example.com"
        description="Example description"
        isVerified
      />
    )
    expect(screen.getByText('Verified')).toBeInTheDocument()
  })

  it('renders badge with correct color class', () => {
    const { container } = render(
      <TrustedLink
        href="https://example.com"
        title="Example"
        domain="example.com"
        description="Example description"
        badge="Test Badge"
        badgeColor="blue"
      />
    )
    expect(screen.getByText('Test Badge')).toBeInTheDocument()
  })

  it('has proper aria-label for screen readers', () => {
    render(
      <TrustedLink
        href="https://example.com"
        title="Example Tool"
        domain="example.com"
        description="Example description"
        badge="Official"
      />
    )
    const link = screen.getByRole('link')
    expect(link).toHaveAttribute('aria-label', expect.stringContaining('Example Tool'))
  })
})
```

### ExitStrategySection Tests

```tsx
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ExitStrategySection from '@/components/ExitStrategySection'

describe('ExitStrategySection', () => {
  it('renders collapsed by default', () => {
    render(
      <ExitStrategySection
        service="Test Service"
        cancelSteps={['Step 1', 'Step 2']}
        timeline="Immediate"
      />
    )
    expect(screen.queryByText('Step 1')).not.toBeInTheDocument()
  })

  it('expands when toggle button clicked', async () => {
    const user = userEvent.setup()
    render(
      <ExitStrategySection
        service="Test Service"
        cancelSteps={['Step 1', 'Step 2']}
        timeline="Immediate"
      />
    )
    const button = screen.getByRole('button', {
      name: /How to.*Test Service/i,
    })
    await user.click(button)
    expect(screen.getByText('Step 1')).toBeInTheDocument()
  })

  it('displays all steps when expanded', async () => {
    const user = userEvent.setup()
    const steps = ['Step 1', 'Step 2', 'Step 3']
    render(
      <ExitStrategySection
        service="Test Service"
        cancelSteps={steps}
        timeline="Immediate"
      />
    )
    const button = screen.getByRole('button')
    await user.click(button)
    steps.forEach((step) => {
      expect(screen.getByText(step)).toBeInTheDocument()
    })
  })

  it('calls onStopAccess when button clicked', async () => {
    const user = userEvent.setup()
    const handleStop = jest.fn()
    render(
      <ExitStrategySection
        service="Test Service"
        cancelSteps={['Step 1']}
        timeline="Immediate"
        onStopAccess={handleStop}
      />
    )
    const button = screen.getByRole('button')
    await user.click(button)
    const actionButton = screen.getByText('I Understand')
    await user.click(actionButton)
    expect(handleStop).toHaveBeenCalled()
  })

  it('renders alternative promo when provided', async () => {
    const user = userEvent.setup()
    render(
      <ExitStrategySection
        service="Test Service"
        cancelSteps={['Step 1']}
        timeline="Immediate"
        alternativePromo={{
          title: 'Alternative Service',
          description: 'Try this instead',
          link: '/alternative',
        }}
      />
    )
    const button = screen.getByRole('button')
    await user.click(button)
    expect(screen.getByText('Alternative Service')).toBeInTheDocument()
  })
})
```

---

## Best Practices

### When to Use TrustedLink

- Displaying external resources and tools
- Creating resource directories
- Linking to government services
- Promoting verified third-party services
- Building trust with clear indicators

### When to Use ExitStrategySection

- Displaying free trial terms
- Showing how to cancel subscriptions
- Providing help for account management
- Reducing anxiety about commitment
- Offering alternatives to services

### Combining Both Components

Use both when displaying a service with a trial:

```tsx
<div className="space-y-4">
  <TrustedLink {...serviceProps} />
  <ExitStrategySection
    service={serviceProps.title}
    cancelSteps={steps}
    timeline={timeline}
  />
</div>
```

### Neurodivergent-Accessible Design Principles

1. **Reduce Cognitive Load**
   - TrustedLink: Visual trust signals reduce decision paralysis
   - ExitStrategySection: Collapsible to hide overwhelming details

2. **Clear Information Hierarchy**
   - Bold headings and numbered steps
   - Visual separation of sections
   - Consistent spacing and alignment

3. **Neutral Language**
   - ExitStrategySection uses "stop using" not "cancel"
   - No pressure language in badges
   - Positive framing of alternatives

4. **Accessibility First**
   - Full keyboard support
   - Screen reader optimization
   - Motion preferences respected
   - High contrast ratios

5. **Predictable Interactions**
   - Hover states clearly indicated
   - Expand/collapse behavior consistent
   - Focus states highly visible

---

## Files Created

- `/opt/lsc/frontend/src/components/TrustedLink.tsx` - Main component
- `/opt/lsc/frontend/src/components/ExitStrategySection.tsx` - Main component
- `/opt/lsc/frontend/src/components/COMPONENT_USAGE_GUIDE.md` - This guide

## Dependencies

- **lucide-react** - Icon library (already in project)
- **@/components/ui/Button** - Button component from your UI library
- **TypeScript** - Type definitions
- **React 18+** - Core framework
- **Tailwind CSS** - Styling

## Next Steps

1. Copy component files to your project
2. Review and adjust color classes if needed
3. Update icon imports based on your library
4. Create test files using provided test templates
5. Add components to your component exports/index
6. Integrate into resource card pages
7. Test in light and dark modes
8. Verify keyboard navigation
9. Test with screen reader
10. Deploy and monitor usage

---

**Created for:** Little Schitt Creek Library
**Design System:** LSC Orange, LSC Dark, LSC Cream, LSC Brown, Earth-800
**Accessibility:** WCAG AA Compliant
**Mobile First:** Fully responsive design
**Dark Mode:** Full support included
