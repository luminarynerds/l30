# Component Integration Reference

## Quick Start Guide

Two specialized components for the Little Schitt Creek Library resource website, ready for immediate integration.

### Files Created

```
src/components/
├── TrustedLink.tsx                     # Main component (198 lines)
├── ExitStrategySection.tsx             # Main component (245 lines)
├── COMPONENT_USAGE_GUIDE.md            # Complete documentation
├── INTEGRATION_REFERENCE.md            # This file
└── examples/
    ├── TrustedLinkExamples.tsx         # 9 ready-to-use examples
    └── ExitStrategyExamples.tsx        # 10 ready-to-use examples
```

---

## Component 1: TrustedLink

**Purpose**: Display external resources with trust indicators

**File**: `/opt/lsc/frontend/src/components/TrustedLink.tsx`

### Key Features

- Card-style link with hover effects
- Visual trust badges (Official, Verified, etc.)
- Domain display with external link icon
- One-sentence description
- Icon integration (lucide-react)
- Screen reader support
- Keyboard navigation
- Dark mode support
- Mobile responsive

### Minimal Example

```tsx
import TrustedLink from '@/components/TrustedLink'
import { Shield } from 'lucide-react'

export default function Example() {
  return (
    <TrustedLink
      href="https://support.google.com/websearch"
      title="Google Search Result Removal"
      domain="support.google.com"
      description="Remove personal information from Google Search."
      badge="Official Google Tool"
      badgeColor="blue"
      icon={Shield}
      isVerified={true}
    />
  )
}
```

### Props Summary

| Prop | Type | Required | Notes |
|------|------|----------|-------|
| `href` | string | Yes | External URL, opens in new tab |
| `title` | string | Yes | Resource name, max 2 lines |
| `domain` | string | Yes | Display domain (e.g., "google.com") |
| `description` | string | Yes | One-sentence description, clipped |
| `badge` | string | No | Trust indicator text |
| `badgeColor` | string | No | 'orange' \| 'blue' \| 'green' \| 'purple' \| 'gray' |
| `icon` | Component | No | lucide-react icon component |
| `isVerified` | boolean | No | Shows library verification badge |
| `className` | string | No | Additional CSS classes |
| `ariaLabel` | string | No | Screen reader label |

### Usage Patterns

**Single Resource**:
```tsx
<TrustedLink {...resourceProps} />
```

**Grid of Resources**:
```tsx
<div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
  {resources.map(r => <TrustedLink key={r.href} {...r} />)}
</div>
```

**Tabbed Resources**:
```tsx
const [tab, setTab] = useState('all')
<div className="grid gap-4">
  {filteredResources.map(r => <TrustedLink key={r.href} {...r} />)}
</div>
```

**Searchable**:
```tsx
const filtered = resources.filter(r =>
  r.title.toLowerCase().includes(search)
)
```

---

## Component 2: ExitStrategySection

**Purpose**: Display trial cancellation/unsubscribe info in neurodivergent-accessible way

**File**: `/opt/lsc/frontend/src/components/ExitStrategySection.tsx`

### Key Features

- Collapsible for progressive disclosure
- Neutral, anxiety-reducing language
- Numbered steps with visual indicators
- Timeline information
- Optional alternative service promotion
- Reduce motion support
- Keyboard navigation
- Dark mode support
- Mobile responsive

### Minimal Example

```tsx
import ExitStrategySection from '@/components/ExitStrategySection'

export default function Example() {
  return (
    <ExitStrategySection
      service="Grammarly Free Trial"
      cancelSteps={[
        'Log into your account',
        'Click Account Settings',
        'Select Subscription > Cancel'
      ]}
      timeline="Access continues until end of billing period"
      alternativePromo={{
        title: 'Free Writing Workshop',
        description: 'Learn AI writing tools at the library',
        link: '/events/writing-workshop'
      }}
    />
  )
}
```

### Props Summary

| Prop | Type | Required | Notes |
|------|------|----------|-------|
| `service` | string | Yes | Service/trial name |
| `cancelSteps` | string[] | Yes | Array of cancel steps |
| `timeline` | string | Yes | What happens and when |
| `alternativePromo` | object | No | Alternative service to promote |
| `defaultExpanded` | boolean | No | Start expanded (default: false) |
| `onStopAccess` | function | No | Callback on button click |
| `actionButtonText` | string | No | Button label (default: "I Understand") |
| `className` | string | No | Additional CSS classes |

### AlternativePromo

```tsx
{
  title: string        // Service/class title
  description: string  // Short description
  link: string        // Internal or external link
  colorClass?: string // Optional color override
}
```

### Usage Patterns

**Single Trial**:
```tsx
<ExitStrategySection
  service="Service Name"
  cancelSteps={steps}
  timeline="timeline text"
/>
```

**Multiple Trials**:
```tsx
{trials.map(trial => (
  <ExitStrategySection
    key={trial.service}
    service={trial.service}
    cancelSteps={trial.steps}
    timeline={trial.timeline}
  />
))}
```

**With Resource Card**:
```tsx
<div className="space-y-4">
  <TrustedLink {...resource} />
  <ExitStrategySection
    service={resource.title}
    cancelSteps={exitSteps}
    timeline={timeline}
  />
</div>
```

**Collapsible Details**:
```tsx
const [show, setShow] = useState(false)
{show && <ExitStrategySection defaultExpanded {...props} />}
```

---

## Accessibility Features

### Both Components

- **Keyboard Navigation**: Tab, Enter, Space support
- **Screen Readers**: Semantic HTML, ARIA labels, sr-only text
- **Color Contrast**: WCAG AA compliant (4.5:1 minimum)
- **Focus Indicators**: Orange ring, high visibility
- **Motion**: Respects `prefers-reduced-motion`
- **Touch Targets**: 44px minimum for mobile

### TrustedLink Specific

```
Focus Ring: 2px orange border with offset
External Link: Icon + sr-only "(opens in a new window)"
Verified Badge: Green indicator with checkmark circle
Tab Order: Natural left-to-right, top-to-bottom
```

### ExitStrategySection Specific

```
Toggle Button: Full keyboard access with aria-expanded
Step Numbers: Semantic <ol> with numbered circles
Focus Management: Returns to toggle after collapse
Screen Reader: Announces expand/collapse state
```

---

## Tailwind Classes Used

### Colors

```
Text:       lsc-dark, lsc-cream, lsc-dark/70, lsc-cream/70
Background: white, earth-800, lsc-cream, lsc-brown/20
Borders:    lsc-border, earth-700
Accent:     lsc-orange, lsc-orange-light
Status:     green-600, red-600
```

### Layout

```
Spacing:    p-5, p-6, gap-3, gap-4, space-y-4
Sizing:     w-full, min-h-[44px], max-w-md, max-w-2xl
Responsive: sm:, md:, lg: breakpoints
Rounded:    rounded-lg, rounded-xl, rounded-2xl
```

### States

```
Hover:     hover:bg-*, hover:shadow-lg, hover:text-*
Focus:     focus-visible:ring-2, focus-visible:ring-offset-2
Active:    active:bg-*, active:shadow-sm
Disabled:  disabled:opacity-50, disabled:cursor-not-allowed
```

---

## Dark Mode Implementation

Both components automatically adapt to dark mode using Tailwind's `dark:` prefix.

### Color Mapping

| Element | Light | Dark |
|---------|-------|------|
| Card Background | white | earth-800 |
| Card Border | lsc-border | earth-700 |
| Primary Text | lsc-dark | lsc-cream |
| Secondary Text | lsc-dark/70 | lsc-cream/70 |
| Accent | lsc-orange | lsc-orange-light |
| Hover Bg | white/95 | white/5 |

### Testing Dark Mode

```tsx
// Add dark class to root element
document.documentElement.classList.toggle('dark')

// Or use dark mode toggle in your app
<button onClick={() => setDarkMode(!darkMode)}>
  Toggle Dark Mode
</button>
```

---

## TypeScript Types

### TrustedLink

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

// Exported component with forwardRef
declare const TrustedLink: React.ForwardRefExoticComponent<
  TrustedLinkProps & React.RefAttributes<HTMLAnchorElement>
>
```

### ExitStrategySection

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

// Exported component with forwardRef
declare const ExitStrategySection: React.ForwardRefExoticComponent<
  ExitStrategySectionProps & React.RefAttributes<HTMLDivElement>
>
```

---

## Icon Selection Guide

### TrustedLink Icons (lucide-react)

```tsx
// Trust & Security
Shield        // Privacy, trust, security
Lock          // Secure, private, encrypted
Award         // Certified, verified, official
CheckCircle   // Confirmed, approved

// Content Types
FileText      // Documents, guides, articles
BookOpen      // Learning resources, textbooks
Globe         // Websites, web tools
Home          // Personal resources

// Services
Building2     // Government, organizations
Heart         // Health, wellness
Zap           // Tools, utilities
Search        // Search engines, discovery
```

### Import Example

```tsx
import {
  Shield,
  Award,
  FileText,
  BookOpen,
  Zap,
  Globe,
  Lock,
  Building2,
  Heart,
  CheckCircle,
} from 'lucide-react'
```

---

## Common Patterns

### Pattern 1: Resource Directory

```tsx
const resourceData = [
  {
    category: 'Privacy',
    resources: [
      { href: '...', title: '...', domain: '...', ... },
    ]
  }
]

{resourceData.map(cat => (
  <section key={cat.category}>
    <h2>{cat.category}</h2>
    <div className="grid gap-4 md:grid-cols-3">
      {cat.resources.map(r => <TrustedLink {...r} />)}
    </div>
  </section>
))}
```

### Pattern 2: Resource with Trial Info

```tsx
<div className="space-y-4">
  <TrustedLink {...resource} />
  {resource.isTrial && (
    <ExitStrategySection
      service={resource.title}
      cancelSteps={resource.cancelSteps}
      timeline={resource.timeline}
    />
  )}
</div>
```

### Pattern 3: Featured & Filters

```tsx
const [filter, setFilter] = useState('all')
const filtered = filter === 'all'
  ? resources
  : resources.filter(r => r.category === filter)

<div className="space-y-4">
  <div className="flex gap-2">
    {categories.map(cat => (
      <button
        onClick={() => setFilter(cat)}
        className={active ? 'font-bold text-lsc-orange' : ''}
      >
        {cat}
      </button>
    ))}
  </div>
  <div className="grid gap-4 md:grid-cols-3">
    {filtered.map(r => <TrustedLink {...r} />)}
  </div>
</div>
```

### Pattern 4: Resource Detail Page

```tsx
<article className="space-y-6">
  <TrustedLink {...resource} />
  <section>
    <h2>About This Resource</h2>
    <p>{resource.fullDescription}</p>
  </section>
  {resource.isTrial && (
    <section>
      <h2>Cancellation Information</h2>
      <ExitStrategySection
        defaultExpanded
        {...trialInfo}
      />
    </section>
  )}
</article>
```

---

## Installation & Setup

### 1. Copy Files

```bash
# Main components
cp /opt/lsc/frontend/src/components/TrustedLink.tsx ./src/components/
cp /opt/lsc/frontend/src/components/ExitStrategySection.tsx ./src/components/

# Documentation
cp /opt/lsc/frontend/src/components/COMPONENT_USAGE_GUIDE.md ./src/components/
cp /opt/lsc/frontend/src/components/INTEGRATION_REFERENCE.md ./src/components/

# Examples
mkdir -p ./src/components/examples
cp /opt/lsc/frontend/src/components/examples/*.tsx ./src/components/examples/
```

### 2. Update Component Exports

In your component index file (if you have one):

```tsx
// src/components/index.ts
export { default as TrustedLink } from './TrustedLink'
export type { default as ExitStrategySection } from './ExitStrategySection'

// Or add to barrel exports
```

### 3. Verify Dependencies

Required (should already be installed):
- `react` 18+
- `lucide-react` - Icons
- `tailwindcss` - Styling
- `@/components/ui/Button` - Existing UI component

### 4. Tailwind Configuration

Ensure these colors are configured in `tailwind.config.ts`:

```js
theme: {
  colors: {
    'lsc-orange': '#9e5a2d',
    'lsc-orange-light': '#e9a466',
    'lsc-dark': '#2C241B',
    'lsc-cream': '#F9F6F0',
    'lsc-brown': '#5C4F3D',
    'lsc-border': '#EAE4DB',
    'earth-700': '#3D3230',
    'earth-800': '#2A2420',
    // ... other colors
  }
}
```

---

## Testing

### Unit Test Example

```tsx
// TrustedLink.test.tsx
import { render, screen } from '@testing-library/react'
import TrustedLink from '@/components/TrustedLink'

describe('TrustedLink', () => {
  it('renders with required props', () => {
    render(
      <TrustedLink
        href="https://example.com"
        title="Example"
        domain="example.com"
        description="Test"
      />
    )
    expect(screen.getByRole('link')).toBeInTheDocument()
  })

  it('has external link attributes', () => {
    const { container } = render(
      <TrustedLink
        href="https://example.com"
        title="Example"
        domain="example.com"
        description="Test"
      />
    )
    const link = container.querySelector('a')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('displays badge correctly', () => {
    render(
      <TrustedLink
        href="https://example.com"
        title="Example"
        domain="example.com"
        description="Test"
        badge="Test Badge"
      />
    )
    expect(screen.getByText('Test Badge')).toBeInTheDocument()
  })

  it('shows verified status', () => {
    render(
      <TrustedLink
        href="https://example.com"
        title="Example"
        domain="example.com"
        description="Test"
        isVerified
      />
    )
    expect(screen.getByText('Verified')).toBeInTheDocument()
  })
})
```

### A11y Testing

```tsx
// axe or jest-axe
import { axe, toHaveNoViolations } from 'jest-axe'
expect.extend(toHaveNoViolations)

it('should not have a11y violations', async () => {
  const { container } = render(<TrustedLink {...props} />)
  const results = await axe(container)
  expect(results).toHaveNoViolations()
})
```

### E2E Testing

```tsx
// Playwright / Cypress
test('TrustedLink opens in new tab', async ({ page }) => {
  const linkPromise = page.waitForEvent('popup')
  await page.click('[href*="example.com"]')
  const newPage = await linkPromise
  expect(newPage.url()).toContain('example.com')
})
```

---

## Performance Considerations

### Optimization Tips

1. **Lazy Load Icons**: Use dynamic import for icons if many on page
   ```tsx
   const Icon = React.lazy(() => import('lucide-react').then(m => ({ default: m.Shield })))
   ```

2. **Memoize Resources**: For large lists
   ```tsx
   const MemoizedLink = React.memo(TrustedLink)
   ```

3. **Virtualize Lists**: For 50+ items
   ```tsx
   import { FixedSizeList } from 'react-window'
   ```

4. **Image Optimization**: If adding images later
   ```tsx
   <img loading="lazy" decoding="async" src="..." />
   ```

---

## Troubleshooting

### Component Not Rendering

**Issue**: Component appears blank

**Solutions**:
1. Check imports: `import TrustedLink from '@/components/TrustedLink'`
2. Verify Tailwind CSS is configured
3. Ensure required props are provided
4. Check console for TypeScript errors

### Styling Issues

**Issue**: Colors don't match design

**Solutions**:
1. Verify Tailwind config has LSC colors
2. Check dark mode class on root element
3. Clear Tailwind cache: `rm -rf .next/.cache/tailwind` or `npm run build:clean`
4. Rebuild CSS

### Accessibility Issues

**Issue**: Screen reader doesn't announce content

**Solutions**:
1. Use semantic HTML: `<article>`, `<button>`, `<a>`
2. Add ARIA labels for icons: `aria-label`, `aria-hidden`
3. Test with actual screen reader (NVDA, JAWS, VoiceOver)
4. Check heading hierarchy: `<h1>` → `<h2>` → `<h3>`

### Focus Issues

**Issue**: Focus ring not visible

**Solutions**:
1. Clear browser cache
2. Check `outline: none` isn't globally applied
3. Verify focus styles in CSS
4. Use browser DevTools to inspect `focus-visible`

---

## Browser Support

- **Chrome/Edge**: 88+
- **Firefox**: 85+
- **Safari**: 14+
- **Mobile**: iOS 14+, Android 10+

### Fallbacks

- Focus ring: Falls back to outline if CSS custom properties not supported
- Grid: Falls back to flex if CSS Grid not supported
- CSS Variables: Fallback values provided

---

## Future Enhancements

### Potential Additions

1. **Share Buttons**: Share resources on social media
2. **Save/Bookmark**: Save to user library
3. **Rating System**: Rate resource quality
4. **Comments**: User reviews/discussions
5. **Related Resources**: "Users also viewed"
6. **Analytics**: Track popular resources
7. **Localization**: Multi-language support
8. **Print Friendly**: Print-optimized version

---

## Support & Documentation

### Files Reference

- `TrustedLink.tsx` - Main component (198 lines)
- `ExitStrategySection.tsx` - Main component (245 lines)
- `COMPONENT_USAGE_GUIDE.md` - Complete usage guide
- `examples/TrustedLinkExamples.tsx` - 9 examples
- `examples/ExitStrategyExamples.tsx` - 10 examples

### Additional Resources

- [Lucide React Icons](https://lucide.dev/)
- [Tailwind CSS Docs](https://tailwindcss.com/docs)
- [WCAG 2.1 Guidelines](https://www.w3.org/WAI/WCAG21/quickref/)
- [React Documentation](https://react.dev/)

---

## Version History

**v1.0.0** - Initial Release
- TrustedLink component with trust badges
- ExitStrategySection with progressive disclosure
- Full accessibility support
- Dark mode implementation
- 19+ usage examples
- Complete documentation

---

## License

Created for Little Schitt Creek Library
Design System: LSC Colors
Accessibility: WCAG AA Compliant
Created: 2026-01-28

---

**Last Updated**: 2026-01-28
**Component Status**: Production Ready
**Accessibility**: WCAG AA
**Test Coverage**: Ready for implementation
