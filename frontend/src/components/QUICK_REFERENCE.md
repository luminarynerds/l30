# Quick Reference Card

## TrustedLink Component

```tsx
import TrustedLink from '@/components/TrustedLink'
import { Shield } from 'lucide-react'

<TrustedLink
  href="https://example.com"
  title="Resource Title"
  domain="example.com"
  description="One-sentence description."
  badge="Official Tool"
  badgeColor="blue"
  icon={Shield}
  isVerified={true}
/>
```

### Badge Colors
- `orange` - Library/primary
- `blue` - Official tools
- `green` - Verified/certified
- `purple` - Educational
- `gray` - General/neutral

### Popular Icons
```tsx
Shield, Award, FileText, BookOpen, Zap, Globe, Lock, Building2, Heart
```

---

## ExitStrategySection Component

```tsx
import ExitStrategySection from '@/components/ExitStrategySection'

<ExitStrategySection
  service="Service Name"
  cancelSteps={[
    'Step 1',
    'Step 2',
    'Step 3'
  ]}
  timeline="Access continues until end of period"
  alternativePromo={{
    title: 'Alternative Service',
    description: 'Brief description',
    link: '/path/to/alternative'
  }}
/>
```

---

## Common Patterns

### Grid of Resources
```tsx
<div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
  {resources.map(r => <TrustedLink key={r.href} {...r} />)}
</div>
```

### Resource with Trial Info
```tsx
<div className="space-y-4">
  <TrustedLink {...resource} />
  <ExitStrategySection {...exitInfo} />
</div>
```

### Collapsible Trial Info
```tsx
const [show, setShow] = useState(false)
return (
  <>
    <TrustedLink {...resource} />
    <button onClick={() => setShow(!show)}>
      {show ? 'Hide' : 'Show'} cancellation info
    </button>
    {show && <ExitStrategySection {...exitInfo} />}
  </>
)
```

### Searchable Resources
```tsx
const [search, setSearch] = useState('')
const filtered = resources.filter(r =>
  r.title.toLowerCase().includes(search) ||
  r.description.toLowerCase().includes(search)
)
return (
  <>
    <input value={search} onChange={e => setSearch(e.target.value)} />
    {filtered.map(r => <TrustedLink key={r.href} {...r} />)}
  </>
)
```

---

## Styling Classes

### Colors
```
Text:       lsc-dark, lsc-cream, lsc-dark/70, lsc-cream/70
Background: white, earth-800, lsc-cream, lsc-brown/20
Borders:    lsc-border, earth-700
Accent:     lsc-orange, lsc-orange-light
Success:    green-600, green-400
```

### Layout
```
Padding:    p-5, p-6, px-4, py-3
Gaps:       gap-2, gap-3, gap-4
Spacing:    space-y-4, space-x-2
Sizing:     w-full, min-h-[44px], max-w-md
Rounded:    rounded-lg, rounded-xl, rounded-2xl
```

### Responsive
```
Mobile:     sm: (640px)
Tablet:     md: (768px)
Desktop:    lg: (1024px)

Example: md:grid-cols-2 lg:grid-cols-3
```

---

## Accessibility Checklist

- [ ] Keyboard navigation (Tab, Enter, Space)
- [ ] Screen reader announcements
- [ ] Focus rings visible (orange border)
- [ ] Color contrast 4.5:1+
- [ ] aria-labels on icons
- [ ] Semantic HTML (<button>, <a>, <article>)
- [ ] Touch targets 44px+ on mobile
- [ ] Respects prefers-reduced-motion

---

## File Locations

```
/opt/lsc/frontend/src/components/
├── TrustedLink.tsx
├── ExitStrategySection.tsx
├── COMPONENT_USAGE_GUIDE.md
├── INTEGRATION_REFERENCE.md
├── QUICK_REFERENCE.md (this file)
└── examples/
    ├── TrustedLinkExamples.tsx
    └── ExitStrategyExamples.tsx
```

---

## Dependencies

- **React 18+** (core)
- **lucide-react** (icons)
- **Tailwind CSS** (styling)
- **@/components/ui/Button** (existing component)

---

## Dark Mode

Automatic! Just add `dark` class to root element:

```tsx
<html className={darkMode ? 'dark' : ''}>
```

Colors automatically adjust with `dark:` prefix.

---

## Testing

### Unit Test
```tsx
import { render, screen } from '@testing-library/react'
import TrustedLink from '@/components/TrustedLink'

it('renders with props', () => {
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
```

### A11y Test
```tsx
import { axe } from 'jest-axe'

it('has no accessibility violations', async () => {
  const { container } = render(<TrustedLink {...props} />)
  expect(await axe(container)).toHaveNoViolations()
})
```

---

## Common Data Structure

```tsx
interface Resource {
  href: string
  title: string
  domain: string
  description: string
  badge?: string
  badgeColor?: 'orange' | 'blue' | 'green' | 'purple' | 'gray'
  icon?: React.ComponentType
  isVerified?: boolean
  isTrial?: boolean
  exitSteps?: string[]
  exitTimeline?: string
  exitPromo?: {
    title: string
    description: string
    link: string
  }
}
```

---

## Icon Quick Map

```tsx
// Security/Trust
Shield, Lock, Award, CheckCircle

// Content
FileText, BookOpen, FileCode, Globe

// Services
Building2, Home, Heart, Zap, User

// Actions
ExternalLink, ArrowRight, Download, Share2
```

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Component blank | Check imports, verify Tailwind CSS |
| Colors wrong | Check Tailwind config has LSC colors |
| Focus ring missing | Rebuild CSS, clear cache |
| Text too small | Check responsive classes (sm:, md:) |
| Not keyboard accessible | Verify buttons use <button> not <div> |
| Screen reader silent | Add aria-labels, use semantic HTML |

---

## Copy-Paste Templates

### Basic Grid
```tsx
<div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
  {/* TrustedLink components here */}
</div>
```

### Section with Title
```tsx
<section className="space-y-6">
  <h2 className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">
    Section Title
  </h2>
  <div className="grid gap-4 md:grid-cols-3">
    {/* Components here */}
  </div>
</section>
```

### Card Container
```tsx
<article className="bg-white dark:bg-earth-800 rounded-2xl border-2 border-lsc-border dark:border-earth-700 p-6">
  {/* Content here */}
</article>
```

### Info Box
```tsx
<div className="bg-lsc-cream dark:bg-lsc-brown/20 rounded-xl p-4 border-2 border-lsc-border dark:border-earth-700">
  <h3 className="font-bold text-lsc-dark dark:text-lsc-cream mb-2">
    Title
  </h3>
  <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
    Content
  </p>
</div>
```

---

## Props at a Glance

### TrustedLink
| Prop | Type | Example |
|------|------|---------|
| href | string | "https://example.com" |
| title | string | "Google Tools" |
| domain | string | "google.com" |
| description | string | "Official tools from Google" |
| badge | string | "Official" |
| badgeColor | string | "blue" |
| icon | Component | Shield |
| isVerified | boolean | true |

### ExitStrategySection
| Prop | Type | Example |
|------|------|---------|
| service | string | "Grammarly Free Trial" |
| cancelSteps | array | ['Step 1', 'Step 2'] |
| timeline | string | "Immediate" |
| alternativePromo | object | { title, description, link } |
| defaultExpanded | boolean | false |
| onStopAccess | function | () => {} |
| actionButtonText | string | "I Understand" |

---

## Component Sizing

### TrustedLink Card
- Mobile: Full width, padding p-5
- Desktop: Same, padding p-6
- Min height: ~140px
- Responsive grid: `grid-cols-1 md:grid-cols-2 lg:grid-cols-3`

### ExitStrategySection
- Mobile: Full width
- Max width: None (full container width)
- Min height: ~60px (collapsed), ~300px (expanded)
- Smooth expand/collapse animation

---

## Performance Tips

1. **Memoize large lists**
   ```tsx
   const MemoLink = React.memo(TrustedLink)
   ```

2. **Virtualize 50+ items**
   ```tsx
   import { FixedSizeList } from 'react-window'
   ```

3. **Lazy load icons**
   ```tsx
   const Icon = React.lazy(() => import('lucide-react').then(...))
   ```

4. **Image optimization**
   ```tsx
   <img loading="lazy" decoding="async" />
   ```

---

## Browser Support

✓ Chrome/Edge 88+
✓ Firefox 85+
✓ Safari 14+
✓ iOS 14+
✓ Android 10+

---

## Last Updated
2026-01-28 - Initial Release v1.0.0
