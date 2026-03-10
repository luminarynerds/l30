# Theme System Quick Start Guide

## Building with LSC Theme

### Development
```bash
cd /opt/lsc/frontend
npm run dev
```
Uses LSC theme by default.

### Production Build
```bash
# LSC theme (default)
npm run build:lsc

# Or explicitly
VITE_THEME=lsc npm run build
```

## Using Theme in Components

### Access Theme Metadata
```typescript
import { useThemeConfig } from '@/hooks/useThemeConfig'

export const Header = () => {
  const config = useThemeConfig()
  return <h1>{config.name}</h1> // "Little Schitt Creek Regional Library"
}
```

### Check Feature Flags
```typescript
import { useThemeFeature } from '@/hooks/useThemeConfig'

export const Hero = () => {
  const hasShimmer = useThemeFeature('heroShimmer')
  return hasShimmer ? <div className="animate-hero-shimmer">...</div> : null
}
```

### Dark Mode Toggle
```typescript
import ThemeSwitcher from '@/components/ThemeSwitcher'

export const Navbar = () => {
  return (
    <nav>
      <h1>My App</h1>
      <ThemeSwitcher />
    </nav>
  )
}
```

## CSS Variables

### Available in Components
All Tailwind components automatically respect theme colors via CSS variables:

```html
<!-- LSC theme light mode -->
<div style="background: var(--bg-cream); color: var(--text-dark);">
  Content
</div>

<!-- LSC theme dark mode -->
<div class="dark" style="background: var(--bg-cream); color: var(--text-dark);">
  Content
</div>
```

### Color Remapping (LSC)
Blue and purple Tailwind utilities are automatically remapped to terra cotta:

```html
<!-- These render terra cotta in LSC theme -->
<button class="bg-blue-500 text-white">Button</button>
<div class="border-violet-500">Bordered</div>
<span class="text-purple-600">Text</span>
```

### Custom CSS with Variables
```css
.my-component {
  background: var(--bg-cream);
  color: var(--text-dark);
  border: 1px solid var(--border-light);
  accent-color: var(--accent-orange);
}
```

## Learning Paths

### Get Courses
```typescript
import useLearningPath from '@/hooks/useLearningPath'

export const CourseListing = () => {
  const { courses, coursesLoading } = useLearningPath()

  if (coursesLoading) return <div>Loading...</div>
  return (
    <ul>
      {courses.map(course => (
        <li key={course.id}>{course.title}</li>
      ))}
    </ul>
  )
}
```

### Enroll in Course
```typescript
const { enrollCourse } = useLearningPath()

const handleEnroll = (courseId: number) => {
  enrollCourse(courseId)
}
```

### Track Lesson Progress
```typescript
const { completeLesson } = useLearningPath()

const handleComplete = (lessonId: number) => {
  completeLesson(lessonId)
}
```

### Submit Quiz
```typescript
import learningAPI from '@/api/learning-api'

const handleSubmitQuiz = async (lessonId: number, answers: Record<string, string>) => {
  const result = await learningAPI.submitQuiz(lessonId, answers)
  console.log(`Score: ${result.score}/${result.total_questions}`)
}
```

## Dark Mode

### Enable Dark Mode
1. Click ThemeSwitcher button in navbar
2. Or manually:
```typescript
// Light mode
document.documentElement.classList.remove('dark')
localStorage.setItem('color-scheme', 'light')

// Dark mode
document.documentElement.classList.add('dark')
localStorage.setItem('color-scheme', 'dark')
```

### Styling Dark Mode
```css
/* Light mode */
.my-component {
  background: white;
  color: black;
}

/* Dark mode */
.dark .my-component {
  background: #111111;
  color: #F5F5F0;
}

/* Or with Tailwind */
<div className="bg-white dark:bg-slate-900">Content</div>
```

## Color Palette Reference

### LSC Theme Colors

| Use | Light | Dark | Hex |
|-----|-------|------|-----|
| Page Background | `--bg-cream` | `--bg-cream` | Light: #FAFAF8, Dark: #111111 |
| Text Primary | `--text-dark` | `--text-dark` | Light: #111111, Dark: #F5F5F0 |
| Accent (Orange) | `--accent-orange` | `--accent-orange` | Light: #C44D2B, Dark: #D4623F |
| Cards | `--card-white` | `--card-white` | Light: #FFFFFF, Dark: #1E1E1C |
| Borders | `--border-light` | `--border-light` | Light: #E2E2DE, Dark: #333330 |
| Text Muted | `--text-muted` | `--text-muted` | Light: #6B6B66, Dark: #A8A8A2 |
| Green Accent | `--accent-green` | `--accent-green` | #2B7A5F |

### Sharp Corners (LSC)
- `rounded-sm`: 2px
- `rounded` (default): 3px
- `rounded-md`: 4px
- `rounded-lg`: 6px
- `rounded-xl`, `rounded-2xl`, `rounded-3xl`: 8px

## Troubleshooting

### Theme Not Applying
1. Check `data-theme` attribute on `<html>`:
   ```javascript
   console.log(document.documentElement.getAttribute('data-theme'))
   // Should be 'lsc'
   ```

2. Verify CSS is loaded:
   ```javascript
   console.log(document.styleSheets)
   // Should include theme-lsc.css
   ```

3. Check build environment:
   ```bash
   echo $VITE_THEME
   # Should be 'lsc' or empty (defaults to 'lsc')
   ```

### Dark Mode Not Persisting
1. Check localStorage:
   ```javascript
   console.log(localStorage.getItem('color-scheme'))
   // Should be 'light' or 'dark'
   ```

2. Check dark class on html:
   ```javascript
   console.log(document.documentElement.classList.contains('dark'))
   // Should be true/false
   ```

### Color Remapping Not Working
1. Verify CSS file is loaded
2. Check specificity - remapping uses `!important` on purpose
3. Inspect element to see computed styles:
   ```javascript
   const el = document.querySelector('.bg-blue-500')
   console.log(getComputedStyle(el).backgroundColor)
   // Should be #C44D2B (terra cotta)
   ```

## Testing

### Dark Mode Toggle
```typescript
test('theme switcher toggles dark mode', async () => {
  render(<ThemeSwitcher />)
  const button = screen.getByRole('button')

  // Initially light
  expect(document.documentElement.classList.contains('dark')).toBe(false)

  // Click to toggle
  await userEvent.click(button)
  expect(document.documentElement.classList.contains('dark')).toBe(true)

  // Persisted in localStorage
  expect(localStorage.getItem('color-scheme')).toBe('dark')
})
```

### Theme Persistence
```typescript
test('theme persists across page reloads', async () => {
  // Set dark mode
  localStorage.setItem('color-scheme', 'dark')
  render(<ThemeSwitcher />)

  // Should be dark on mount
  expect(document.documentElement.classList.contains('dark')).toBe(true)
})
```

## Files Reference

| File | Purpose |
|------|---------|
| `src/styles/theme-lsc.css` | LSC brand colors and CSS variables |
| `src/theme/theme-config.ts` | Theme metadata and feature flags |
| `src/main.tsx` | Theme initialization and CSS loading |
| `tailwind.config.js` | Tailwind extensions with theme config |
| `src/components/ThemeSwitcher.tsx` | Dark/light mode toggle UI |
| `src/hooks/useThemeConfig.ts` | React hooks for accessing theme |
| `docs/THEME_SYSTEM.md` | Full documentation |

## Support

For issues or questions about the theme system:
1. Check `docs/THEME_SYSTEM.md` for comprehensive documentation
2. Review `frontend/src/theme/theme-config.ts` for theme structure
3. Inspect browser DevTools to verify CSS application
