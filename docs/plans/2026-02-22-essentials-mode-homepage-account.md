# Essentials-Mode Homepage/Account Shell Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add persistent "essentials mode" UI preference that simplifies homepage and account page for first-time and low-tech users, reducing cognitive overload.

**Architecture:**
- Backend: Add `ui_mode` column to users table with migration, expose via PATCH `/api/v1/patrons/me` endpoint
- Frontend: Create `EssentialsModeContext` for global state, conditionally render HomePage and AccountPage components based on mode preference, add toggle button to Header
- Both modes share same routes and data hooks; only UI layout changes

**Tech Stack:**
- Backend: FastAPI, SQLAlchemy, Alembic
- Frontend: React, TypeScript, React Context, Tailwind CSS

---

## Phase 1: Backend Setup

### Task 1: Create database migration for ui_mode column

**Files:**
- Create: `backend/alembic/versions/003_add_ui_mode_to_users.py`
- Modify: `backend/app/models/user.py`

**Step 1: Create migration file**

```bash
cd /opt/lsc/backend
alembic revision --autogenerate -m "add ui_mode to users table"
```

Expected output: Creates new migration file in `alembic/versions/`

**Step 2: Edit migration to add ui_mode column**

Open the auto-generated migration file and ensure it contains:

```python
def upgrade() -> None:
    op.add_column('users', sa.Column('ui_mode', sa.String(50), nullable=False, server_default='full'))

def downgrade() -> None:
    op.drop_column('users', 'ui_mode')
```

**Step 3: Update User model**

File: `backend/app/models/user.py`

Add this field to the User class (around line 50, after other string fields):

```python
ui_mode: Mapped[str] = mapped_column(String(50), default='full')  # 'essentials' or 'full'
```

**Step 4: Run migration**

```bash
cd /opt/lsc/backend
alembic upgrade head
```

Expected: Migration applies without errors, users table now has `ui_mode` column

**Step 5: Commit**

```bash
git add backend/alembic/versions/ backend/app/models/user.py
git commit -m "feat: add ui_mode preference column to users table"
```

---

### Task 2: Add ui_mode to Pydantic schema and API endpoint

**Files:**
- Modify: `backend/app/schemas/patron.py`
- Modify: `backend/app/api/v1/patrons.py`

**Step 1: Update PatronResponse schema**

File: `backend/app/schemas/patron.py`

Find the `PatronResponse` class (or create if doesn't exist) and add:

```python
class PatronResponse(BaseModel):
    id: int
    email: str
    first_name: str
    last_name: str
    ui_mode: str = Field(default='full', description='UI preference: essentials or full')

    class Config:
        from_attributes = True
```

**Step 2: Add PATCH endpoint for ui_mode**

File: `backend/app/api/v1/patrons.py`

Add this endpoint (around line 100, after existing GET endpoints):

```python
@router.patch('/me/ui-mode', response_model=PatronResponse)
async def update_ui_mode(
    ui_mode: str = Body(..., embed=True),
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db)
):
    """Update authenticated user's UI mode preference."""
    if ui_mode not in ['essentials', 'full']:
        raise HTTPException(status_code=400, detail='ui_mode must be essentials or full')

    current_user.ui_mode = ui_mode
    session.add(current_user)
    await session.commit()
    await session.refresh(current_user)

    return PatronResponse.from_orm(current_user)
```

**Step 3: Verify endpoint in GET /me**

Ensure the existing `GET /api/v1/patrons/me` endpoint returns `ui_mode` in response (should be automatic if using PatronResponse schema).

**Step 4: Test the endpoint manually**

```bash
# In shell, simulate a PATCH request:
curl -X PATCH http://localhost:8000/api/v1/patrons/me/ui-mode \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"ui_mode": "essentials"}'
```

Expected: Returns 200 with updated user data including `"ui_mode": "essentials"`

**Step 5: Commit**

```bash
git add backend/app/schemas/patron.py backend/app/api/v1/patrons.py
git commit -m "feat: add ui_mode PATCH endpoint and schema"
```

---

## Phase 2: Frontend Context Provider

### Task 3: Create EssentialsModeContext

**Files:**
- Create: `frontend/src/contexts/EssentialsModeContext.tsx`

**Step 1: Create context file**

```typescript
import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { useAuth } from './AuthContext'
import api from '../api/client'

interface EssentialsModeContextType {
  isEssentialsMode: boolean
  toggleMode: () => Promise<void>
  isLoading: boolean
}

const EssentialsModeContext = createContext<EssentialsModeContextType | undefined>(undefined)

export function EssentialsModeProvider({ children }: { children: ReactNode }) {
  const { user, token, isAuthenticated } = useAuth()
  const [isEssentialsMode, setIsEssentialsMode] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  // Load preference on mount or when user changes
  useEffect(() => {
    if (isAuthenticated && user) {
      setIsEssentialsMode(user.ui_mode === 'essentials')
    } else {
      // Guests default to essentials mode
      setIsEssentialsMode(true)
    }
    setIsLoading(false)
  }, [user, isAuthenticated])

  const toggleMode = async () => {
    if (!isAuthenticated || !token) return

    setIsLoading(true)
    try {
      const newMode = isEssentialsMode ? 'full' : 'essentials'
      await api.patch('/api/v1/patrons/me/ui-mode', { ui_mode: newMode })
      setIsEssentialsMode(!isEssentialsMode)
    } catch (error) {
      console.error('Failed to update UI mode:', error)
      // Silently fail, user can try again
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <EssentialsModeContext.Provider value={{ isEssentialsMode, toggleMode, isLoading }}>
      {children}
    </EssentialsModeContext.Provider>
  )
}

export function useEssentialsMode() {
  const context = useContext(EssentialsModeContext)
  if (!context) {
    throw new Error('useEssentialsMode must be used within EssentialsModeProvider')
  }
  return context
}
```

**Step 2: Add provider to App.tsx**

File: `frontend/src/App.tsx`

Find the root provider setup (likely around the `<AuthProvider>` or `<BrowserRouter>`) and wrap it:

```typescript
<AuthProvider>
  <EssentialsModeProvider>
    <OrganizationFeaturesProvider>
      {/* rest of providers */}
    </OrganizationFeaturesProvider>
  </EssentialsModeProvider>
</AuthProvider>
```

**Step 3: Test context loads without errors**

```bash
cd /opt/lsc/frontend
npm run dev
# Open browser console, no errors should appear
```

Expected: App starts normally, no TypeScript errors

**Step 4: Commit**

```bash
git add frontend/src/contexts/EssentialsModeContext.tsx frontend/src/App.tsx
git commit -m "feat: add EssentialsModeContext provider"
```

---

## Phase 3: HomePage Essentials Design

### Task 4: Create EssentialsHomePage component

**Files:**
- Create: `frontend/src/components/EssentialsHomePage.tsx`
- Modify: `frontend/src/pages/HomePage.tsx`

**Step 1: Create essentials home component**

```typescript
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { BookOpen, Calendar, MessageCircle, User } from 'lucide-react'

export default function EssentialsHomePage() {
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()

  const essentialTasks = [
    {
      icon: BookOpen,
      title: 'Search Catalog',
      description: 'Find books, media, and resources',
      action: () => navigate('/catalog'),
    },
    {
      icon: User,
      title: 'My Account',
      description: isAuthenticated ? 'Checkouts, holds, and fines' : 'View your account',
      action: () => navigate('/account'),
    },
    {
      icon: Calendar,
      title: 'Events & Programs',
      description: 'Upcoming library activities',
      action: () => navigate('/events'),
    },
    {
      icon: MessageCircle,
      title: 'Ask a Librarian',
      description: 'Get help from our staff',
      action: () => navigate('/ask-librarian'),
    },
  ]

  return (
    <div className="min-h-screen bg-gradient-to-b from-lsc-cream to-white dark:from-lsc-brown/30 dark:to-gray-900">
      {/* Hero Section */}
      <div className="bg-lsc-brown text-white py-12 px-4">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-4xl font-bold mb-2">Little Schitt Creek Library</h1>
          <p className="text-lg text-lsc-cream">What would you like to do today?</p>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-4 py-12">
        {/* Essential Tasks Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
          {essentialTasks.map((task) => {
            const Icon = task.icon
            return (
              <button
                key={task.title}
                onClick={task.action}
                className="p-8 bg-white dark:bg-gray-800 rounded-lg shadow-md hover:shadow-lg transition-shadow text-left border border-gray-200 dark:border-gray-700"
              >
                <Icon className="w-8 h-8 text-lsc-brown mb-4" />
                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                  {task.title}
                </h3>
                <p className="text-gray-600 dark:text-gray-300">{task.description}</p>
              </button>
            )
          })}
        </div>

        {/* Library Status */}
        <div className="bg-lsc-cream dark:bg-gray-800 rounded-lg p-6 mb-12">
          <p className="text-gray-700 dark:text-gray-300">
            <span className="font-bold">Library hours today:</span> Open until 8:00 PM
          </p>
        </div>

        {/* Call to Action for Guests */}
        {!isAuthenticated && (
          <div className="text-center">
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              Don't have a library card?
            </p>
            <button
              onClick={() => navigate('/card-application')}
              className="px-8 py-3 bg-lsc-brown text-white rounded-lg font-bold hover:bg-lsc-brown/90 transition-colors"
            >
              Apply for a Card
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
```

**Step 2: Modify HomePage to conditionally render**

File: `frontend/src/pages/HomePage.tsx`

At the top of the component, add:

```typescript
import { useEssentialsMode } from '../contexts/EssentialsModeContext'
import EssentialsHomePage from '../components/EssentialsHomePage'
```

Then in the component body, add this check right after the other hooks (around line 70):

```typescript
const { isEssentialsMode } = useEssentialsMode()

if (isEssentialsMode) {
  return <EssentialsHomePage />
}
```

This should be before the existing return statement.

**Step 3: Test the page in browser**

```bash
cd /opt/lsc/frontend
npm run dev
# Navigate to http://localhost:3000/
# Should see 4 main task buttons
```

Expected: HomePage displays 4 essential tasks in a clean grid layout

**Step 4: Commit**

```bash
git add frontend/src/components/EssentialsHomePage.tsx frontend/src/pages/HomePage.tsx
git commit -m "feat: add essentials mode homepage layout"
```

---

### Task 5: Add mode toggle to Header

**Files:**
- Modify: `frontend/src/components/Header.tsx`

**Step 1: Find Header component and add toggle**

File: `frontend/src/components/Header.tsx`

Import the hook at the top:

```typescript
import { useEssentialsMode } from '../contexts/EssentialsModeContext'
```

**Step 2: Add toggle button to header**

Find the header render area (typically where user menu is) and add:

```typescript
const { isEssentialsMode, toggleMode, isLoading } = useEssentialsMode()

// In the JSX, add this button (typically in the right side of header):
<button
  onClick={toggleMode}
  disabled={isLoading}
  className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded transition-colors"
  title={isEssentialsMode ? 'Switch to full mode' : 'Switch to essentials mode'}
>
  {isEssentialsMode ? '≡ Full Mode' : '✓ Essentials Mode'}
</button>
```

**Step 3: Test toggle works**

```bash
cd /opt/lsc/frontend
npm run dev
# Click the toggle button in header
# Should see page layout change
```

Expected: Toggle button appears in header, clicking it switches modes without page reload

**Step 4: Commit**

```bash
git add frontend/src/components/Header.tsx
git commit -m "feat: add UI mode toggle button to header"
```

---

## Phase 4: AccountPage Essentials Design

### Task 6: Create EssentialsAccountPage component

**Files:**
- Create: `frontend/src/components/EssentialsAccountPage.tsx`
- Modify: `frontend/src/pages/AccountPage.tsx`

**Step 1: Create essentials account component**

```typescript
import { useAuth } from '../contexts/AuthContext'
import {
  useCheckouts,
  useHolds,
  useFinesSummary,
} from '../hooks/useAccountData'
import { useState } from 'react'
import { ChevronDown, LogOut, Settings } from 'lucide-react'
import toast from 'react-hot-toast'

export default function EssentialsAccountPage() {
  const { user, token, logout } = useAuth()
  const checkouts = useCheckouts(token)
  const holds = useHolds(token)
  const finesSummary = useFinesSummary(token)
  const [showSettings, setShowSettings] = useState(false)

  const handleLogout = () => {
    logout()
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 py-6 px-4">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            My Account
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            {user?.first_name} {user?.last_name}
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-500">{user?.email}</p>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Quick Status Card */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
            Quick Status
          </h2>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Checkouts</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {checkouts.data?.length || 0}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Holds</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {holds.data?.length || 0}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Fines Owed</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                ${finesSummary.data?.total_fines || '0.00'}
              </p>
            </div>
          </div>
        </div>

        {/* Checkouts Section */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
            Your Checkouts
          </h2>
          {checkouts.isLoading ? (
            <p className="text-gray-600 dark:text-gray-400">Loading...</p>
          ) : checkouts.data && checkouts.data.length > 0 ? (
            <>
              <div className="space-y-3 mb-4">
                {checkouts.data.slice(0, 3).map((checkout) => (
                  <div
                    key={checkout.id}
                    className="border border-gray-200 dark:border-gray-700 rounded p-4"
                  >
                    <p className="font-medium text-gray-900 dark:text-white">
                      {checkout.item_title}
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Due: {new Date(checkout.due_date).toLocaleDateString()}
                    </p>
                    <button className="mt-2 px-3 py-1 text-sm bg-lsc-brown text-white rounded hover:bg-lsc-brown/90 transition-colors">
                      Renew
                    </button>
                  </div>
                ))}
              </div>
              {checkouts.data.length > 3 && (
                <button className="text-lsc-brown dark:text-lsc-cream font-medium text-sm hover:underline">
                  View All Checkouts →
                </button>
              )}
            </>
          ) : (
            <p className="text-gray-600 dark:text-gray-400">No active checkouts</p>
          )}
        </div>

        {/* Holds Section */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
            Your Holds
          </h2>
          {holds.isLoading ? (
            <p className="text-gray-600 dark:text-gray-400">Loading...</p>
          ) : holds.data && holds.data.length > 0 ? (
            <>
              <div className="space-y-3 mb-4">
                {holds.data.slice(0, 2).map((hold) => (
                  <div
                    key={hold.id}
                    className="border border-gray-200 dark:border-gray-700 rounded p-4"
                  >
                    <p className="font-medium text-gray-900 dark:text-white">
                      {hold.item_title}
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Position: {hold.queue_position}
                      {hold.is_ready && ' ✓ Ready for pickup!'}
                    </p>
                  </div>
                ))}
              </div>
              {holds.data.length > 2 && (
                <button className="text-lsc-brown dark:text-lsc-cream font-medium text-sm hover:underline">
                  View All Holds →
                </button>
              )}
            </>
          ) : (
            <p className="text-gray-600 dark:text-gray-400">No active holds</p>
          )}
        </div>

        {/* Settings & Logout */}
        <div className="flex gap-3">
          <button
            onClick={() => setShowSettings(!showSettings)}
            className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            <Settings className="w-4 h-4" />
            Settings
            <ChevronDown className={`w-4 h-4 transition-transform ${showSettings ? 'rotate-180' : ''}`} />
          </button>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-4 py-2 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-700 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Log Out
          </button>
        </div>

        {/* Settings Panel (progressive disclosure) */}
        {showSettings && (
          <div className="mt-6 bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
              Settings
            </h3>
            <div className="space-y-3">
              <button className="w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded">
                Change Password
              </button>
              <button className="w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded">
                Notification Preferences
              </button>
              <button className="w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded">
                Accessibility Settings
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
```

**Step 2: Modify AccountPage to conditionally render**

File: `frontend/src/pages/AccountPage.tsx`

At the top, add:

```typescript
import { useEssentialsMode } from '../contexts/EssentialsModeContext'
import EssentialsAccountPage from '../components/EssentialsAccountPage'
```

Then in the component body, after the other hooks (around line 70), add:

```typescript
const { isEssentialsMode } = useEssentialsMode()

if (isEssentialsMode && isAuthenticated) {
  return <EssentialsAccountPage />
}
```

This should be before the existing login/register UI.

**Step 3: Test the account page**

```bash
cd /opt/lsc/frontend
npm run dev
# Login and navigate to /account
# Should see simplified 3-section layout
```

Expected: Account page shows only quick status, checkouts, holds, and settings button

**Step 4: Commit**

```bash
git add frontend/src/components/EssentialsAccountPage.tsx frontend/src/pages/AccountPage.tsx
git commit -m "feat: add essentials mode account page layout"
```

---

## Phase 5: Integration & Testing

### Task 7: Test mode switching and persistence

**Files:**
- No new files; testing existing implementation

**Step 1: Test authenticated mode switch**

```bash
cd /opt/lsc/frontend
npm run dev
# Login with test account
# Click "Full Mode" toggle in header
# HomePage should switch to full layout
# Click "Essentials Mode" toggle
# Should switch back
```

Expected: Mode switches instantly without page reload, preference persists across page navigation

**Step 2: Test guest essentials default**

```bash
# Logout
# Navigate to /home
# Should see essentials layout by default
```

Expected: Guests see essentials mode by default without toggle

**Step 3: Test account page switching**

```bash
# Login again
# Navigate to /account
# Should show essentials layout
# Click toggle to full mode
# AccountPage should switch to full layout
```

Expected: Both HomePage and AccountPage respond to mode toggle

**Step 4: Manual persistence check**

```bash
# In browser DevTools, after toggling mode
# Refresh page
# Mode should persist (not reset to default)
```

Expected: Preference survives page refresh

**Step 5: Commit**

```bash
git add . # Add any test files if created
git commit -m "test: verify mode switching and persistence"
```

---

### Task 8: Mobile responsive testing

**Files:**
- Modify: `frontend/src/components/EssentialsHomePage.tsx` (if needed)
- Modify: `frontend/src/components/EssentialsAccountPage.tsx` (if needed)

**Step 1: Test mobile viewport**

```bash
cd /opt/lsc/frontend
npm run dev
# Open DevTools (F12) and toggle device toolbar
# Test iPhone SE (375px), iPhone 12 (390px), iPad (768px)
```

Expected:
- 4-button grid stacks to 1 column on mobile
- Account page sections stack vertically
- Touch targets are 44px minimum

**Step 2: Fix responsive issues if any**

If buttons or spacing are off on mobile, adjust Tailwind classes:

```typescript
// Example: Change from md:grid-cols-2 to sm:grid-cols-1 md:grid-cols-2
<div className="grid grid-cols-1 sm:grid-cols-1 md:grid-cols-2 gap-6">
```

**Step 3: Test touch interactions**

- Tap each button on mobile
- Tap Settings button collapse/expand
- Verify no layout shift

Expected: All interactions work smoothly on touch devices

**Step 4: Commit**

```bash
git add frontend/src/components/Essentials*.tsx
git commit -m "fix: improve mobile responsiveness for essentials mode"
```

---

### Task 9: Accessibility audit

**Files:**
- No code changes; audit and document

**Step 1: Test keyboard navigation**

```bash
cd /opt/lsc/frontend
npm run dev
# Use Tab key to navigate through essentials page
# Use Enter/Space to activate buttons
```

Expected: All elements reachable via keyboard, focus indicators visible

**Step 2: Test screen reader**

```bash
# On Mac: VoiceOver (Cmd+F5)
# On Windows: NVDA (free download) or Edge narrator
# Navigate /home and /account pages
```

Expected:
- Page structure announced (headings, landmarks)
- Button purposes clear
- No redundant announcements

**Step 3: Test color contrast**

Use Chrome DevTools > Accessibility panel or WebAIM Contrast Checker:
- Text should meet WCAG AA (4.5:1 for normal text)

Expected: All text passes contrast requirements

**Step 4: Document findings**

Create a comment in code or note if any a11y issues found:

```typescript
// TODO: Add aria-label to Settings button collapse toggle
```

**Step 5: Commit**

```bash
git add . # If any fixes were made
git commit -m "test: verify accessibility of essentials mode pages"
```

---

### Task 10: Performance verification

**Files:**
- No code changes; monitoring

**Step 1: Check bundle impact**

```bash
cd /opt/lsc/frontend
npm run build
# Check terminal output for bundle size
```

Expected: No significant increase in bundle size (< 5KB added)

**Step 2: Profile render performance**

```bash
cd /opt/lsc/frontend
npm run dev
# Open DevTools > Performance tab
# Navigate between full and essentials modes
# Check CPU usage and render time
```

Expected: Mode switch is instant (< 50ms render)

**Step 3: Check for unnecessary re-renders**

Use React DevTools Profiler to verify:
```bash
# Install React DevTools browser extension if not already
# Open extension in browser
# Navigate pages, check for excessive re-renders
```

Expected: No unexpected re-renders when mode toggles

**Step 4: Commit**

```bash
git add . # If any optimizations applied
git commit -m "perf: verify essentials mode performance"
```

---

## Summary

**What was built:**
1. ✅ Backend: ui_mode column in users table + API endpoint
2. ✅ Frontend: EssentialsModeContext for global state
3. ✅ Frontend: EssentialsHomePage with 4 essential tasks
4. ✅ Frontend: EssentialsAccountPage with 3 sections
5. ✅ Frontend: Mode toggle button in Header
6. ✅ Testing: Mode switching, persistence, responsive design, a11y, performance

**Key Features:**
- Persistent user preference (saved to database)
- Guests default to essentials, authenticated users see their preference
- Instant mode switching (no page reload)
- Mobile-responsive design
- Accessible via keyboard and screen readers

**Next Steps:**
- Deploy to staging for user testing
- Gather feedback on which tasks are truly "essential"
- Monitor analytics on mode adoption (goals: >40% essentials adoption from new users)
- Plan refinements based on real usage patterns

