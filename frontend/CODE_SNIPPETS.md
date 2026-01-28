# Guidance Components - Common Code Snippets

## Copy and Paste Ready Code Examples

### 1. Simplest Usage - Just Steps

```tsx
import { StepByStepGuide, type Step } from '@/components/GuidanceComponents'

export function SimpleSteps() {
  const steps: Step[] = [
    {
      id: 'step-1',
      actionTitle: 'Open Your Email',
      instruction: 'Go to your email provider and log in with your credentials',
      expectedResult: 'You will see your inbox with all emails',
    },
    {
      id: 'step-2',
      actionTitle: 'Find Settings',
      instruction: 'Look for a gear icon or "Settings" link, usually in the top right',
      expectedResult: 'Settings page will open',
    },
  ]

  return (
    <div className="max-w-2xl mx-auto p-6">
      <h1 className="text-2xl font-bold mb-6">Email Setup</h1>
      <StepByStepGuide steps={steps} />
    </div>
  )
}
```

### 2. With Progress Tracking

```tsx
import { useState } from 'react'
import { StepByStepGuide, type Step } from '@/components/GuidanceComponents'

export function TrackedSteps() {
  const [completed, setCompleted] = useState<string[]>([])

  const steps: Step[] = [
    {
      id: 'step-1',
      actionTitle: 'Create Account',
      instruction: 'Fill in your email and password',
      expectedResult: 'Account created successfully',
    },
  ]

  return (
    <StepByStepGuide
      steps={steps}
      markedComplete={completed}
      onMarkComplete={(stepId) => {
        setCompleted([...completed, stepId])
        console.log('User completed:', stepId)
      }}
    />
  )
}
```

### 3. Single Workflow Card (Most Common)

```tsx
import { useState } from 'react'
import { WorkflowCard, type Step } from '@/components/GuidanceComponents'

export function LibraryCardWorkflow() {
  const [completed, setCompleted] = useState<string[]>([])

  const steps: Step[] = [
    {
      id: 'step-1',
      actionTitle: 'Visit the Library',
      instruction: 'Come to our main branch with a photo ID and proof of address',
      expectedResult: 'You will receive your library card immediately',
      actionUrl: 'https://maps.google.com/?q=library',
      actionLabel: 'Get Directions',
    },
    {
      id: 'step-2',
      actionTitle: 'Apply Online',
      instruction: 'Fill out the application form on our website',
      expectedResult: 'Card will be ready for pickup in 2-3 business days',
      actionUrl: '/library-card-application',
      actionLabel: 'Start Application',
    },
  ]

  return (
    <WorkflowCard
      id="library-card"
      title="Get Your Library Card"
      description="Apply for a library card to access all our services and resources"
      priority="essential"
      estimatedTime="5-10 minutes"
      steps={steps}
      markedComplete={completed}
      onMarkComplete={(stepId) => setCompleted([...completed, stepId])}
    />
  )
}
```

### 4. Multiple Workflows

```tsx
import { useState } from 'react'
import { WorkflowCard, type Step } from '@/components/GuidanceComponents'

export function MultipleWorkflows() {
  const [completed, setCompleted] = useState<string[]>([])

  const googleSteps: Step[] = [
    {
      id: 'google-1',
      actionTitle: 'Go to Google Search',
      instruction: 'Search for your name to see what appears',
      expectedResult: 'You will see your personal information',
      actionUrl: 'https://google.com',
      actionLabel: 'Open Google',
    },
  ]

  const bingSteps: Step[] = [
    {
      id: 'bing-1',
      actionTitle: 'Go to Bing Search',
      instruction: 'Search for your name to see results',
      expectedResult: 'You will see search results',
      actionUrl: 'https://bing.com',
      actionLabel: 'Open Bing',
    },
  ]

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <h1 className="text-3xl font-bold">Privacy Guide</h1>

      <WorkflowCard
        id="google-removal"
        title="Google Data Removal"
        description="Remove your data from Google Search"
        priority="essential"
        estimatedTime="15-20 minutes"
        steps={googleSteps}
        markedComplete={completed}
        onMarkComplete={(id) => setCompleted([...completed, id])}
      />

      <WorkflowCard
        id="bing-removal"
        title="Bing Data Removal"
        description="Remove your data from Bing Search"
        priority="recommended"
        estimatedTime="10 minutes"
        steps={bingSteps}
        markedComplete={completed}
        onMarkComplete={(id) => setCompleted([...completed, id])}
      />
    </div>
  )
}
```

### 5. With Help Callouts

```tsx
import { useState } from 'react'
import {
  WorkflowCard,
  ContextualHelp,
  type Step,
} from '@/components/GuidanceComponents'

export function WorkflowWithHelp() {
  const [completed, setCompleted] = useState<string[]>([])
  const [expanded, setExpanded] = useState(false)

  const steps: Step[] = [
    {
      id: 'step-1',
      actionTitle: 'First Action',
      instruction: 'Do this first',
      expectedResult: 'Expected result',
    },
  ]

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <h1 className="text-3xl font-bold">Learn Digital Privacy</h1>

      {/* Intro help */}
      <ContextualHelp
        type="info"
        title="What You'll Learn"
        message="This guide teaches you how to protect your online privacy"
        isDismissible={true}
      />

      {/* Main workflow */}
      <WorkflowCard
        id="privacy-workflow"
        title="Privacy Protection"
        description="Learn to protect your personal data"
        priority="essential"
        estimatedTime="20 minutes"
        steps={steps}
        markedComplete={completed}
        onMarkComplete={(id) => setCompleted([...completed, id])}
        isExpanded={expanded}
        onExpandedChange={setExpanded}
      />

      {/* Help for stuck users */}
      {expanded && (
        <ContextualHelp
          type="stuck"
          title="Need Help?"
          message="Our digital literacy team can help you through this process"
          actionLabel="Contact Librarian"
          actionUrl="/contact?service=digital-literacy"
        />
      )}

      {/* Progress encouragement */}
      {completed.length > 0 && completed.length < steps.length && (
        <ContextualHelp
          type="tip"
          title="Great Progress!"
          message={`You're ${Math.round((completed.length / steps.length) * 100)}% done`}
          isDismissible={true}
        />
      )}

      {/* Completion celebration */}
      {completed.length === steps.length && steps.length > 0 && (
        <ContextualHelp
          type="success"
          title="Completed!"
          message="Great job learning about digital privacy!"
        />
      )}
    </div>
  )
}
```

### 6. Standalone Help Callout Examples

```tsx
import { ContextualHelp } from '@/components/GuidanceComponents'

export function HelpExamples() {
  return (
    <div className="max-w-2xl mx-auto p-6 space-y-6">
      {/* Info type - general information */}
      <ContextualHelp
        type="info"
        title="Did You Know?"
        message="You can use keyboard shortcuts to navigate faster. Press Tab to move between fields."
        isDismissible={true}
      />

      {/* Stuck type - user has a problem */}
      <ContextualHelp
        type="stuck"
        title="Having Trouble?"
        message="If you can't find the settings, try using your browser's search feature (Ctrl+F)"
        actionLabel="Get More Help"
        actionUrl="/faq#settings"
      />

      {/* Success type - celebrate achievement */}
      <ContextualHelp
        type="success"
        title="Account Created!"
        message="Your account is all set up. Welcome to the library!"
        isDismissible={true}
      />

      {/* Tip type - helpful suggestion */}
      <ContextualHelp
        type="tip"
        title="Pro Tip"
        message="Bookmark this page for quick access next time you visit"
        isDismissible={false}
      />
    </div>
  )
}
```

### 7. Full Page Example - Tech Support

```tsx
import { useState } from 'react'
import {
  WorkflowCard,
  ContextualHelp,
  type Step,
} from '@/components/GuidanceComponents'

export function TechSupportPage() {
  const [completed, setCompleted] = useState<string[]>([])

  const browserSteps: Step[] = [
    {
      id: 'browser-1',
      actionTitle: 'Clear Your Browser Cache',
      instruction: 'Press Ctrl+Shift+Delete (or Cmd+Shift+Delete on Mac) to open browser settings',
      expectedResult: 'Clear history and cache dialog will open',
    },
    {
      id: 'browser-2',
      actionTitle: 'Delete Cached Files',
      instruction: 'Select "All time" from the time range dropdown, check "Cached images and files", then click "Clear"',
      expectedResult: 'Your browser cache will be cleared',
    },
  ]

  const passwordSteps: Step[] = [
    {
      id: 'pass-1',
      actionTitle: 'Visit Account Settings',
      instruction: 'Click your profile icon and select "Settings"',
      expectedResult: 'Settings page will load',
      actionUrl: '/account/settings',
      actionLabel: 'Go to Settings',
    },
    {
      id: 'pass-2',
      actionTitle: 'Change Password',
      instruction: 'Click "Security" and then "Change Password"',
      expectedResult: 'Password change form will appear',
    },
  ]

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-8">
      <section>
        <h1 className="text-3xl font-serif font-bold mb-4">Tech Support</h1>
        <p className="text-lg text-gray-600 mb-6">
          Find solutions to common technical problems
        </p>
      </section>

      {/* General help info */}
      <ContextualHelp
        type="info"
        title="Still Having Issues?"
        message="If these troubleshooting steps don't solve your problem, contact our tech support team"
        actionLabel="Contact Support"
        actionUrl="/support"
      />

      {/* Browser cache workflow */}
      <WorkflowCard
        id="clear-cache"
        title="Clear Your Browser Cache"
        description="Solve loading issues by clearing temporary browser files"
        priority="essential"
        estimatedTime="5 minutes"
        steps={browserSteps}
        markedComplete={completed}
        onMarkComplete={(id) => setCompleted([...completed, id])}
      />

      {/* Password reset workflow */}
      <WorkflowCard
        id="password-reset"
        title="Change Your Password"
        description="Improve your account security with a strong new password"
        priority="recommended"
        estimatedTime="3 minutes"
        steps={passwordSteps}
        markedComplete={completed}
        onMarkComplete={(id) => setCompleted([...completed, id])}
      />

      {/* Tips section */}
      <section className="space-y-4">
        <h2 className="text-2xl font-bold">Quick Tips</h2>

        <ContextualHelp
          type="tip"
          title="Use Keyboard Shortcuts"
          message="Press Ctrl+F to search within pages and Ctrl+S to save pages offline"
          isDismissible={false}
        />

        <ContextualHelp
          type="tip"
          title="Check Your Internet"
          message="Slow loading often means weak internet connection. Try moving closer to your router"
          isDismissible={false}
        />
      </section>
    </div>
  )
}
```

### 8. With Conditional Content

```tsx
import { useState } from 'react'
import { WorkflowCard, type Step } from '@/components/GuidanceComponents'

export function ConditionalWorkflow() {
  const [completed, setCompleted] = useState<string[]>([])
  const [userType, setUserType] = useState<'beginner' | 'advanced'>('beginner')

  const beginnerSteps: Step[] = [
    {
      id: 'beginner-1',
      actionTitle: 'Find the Button',
      instruction: 'Look for a blue button labeled "Search"',
      expectedResult: 'Search page will open',
    },
  ]

  const advancedSteps: Step[] = [
    {
      id: 'advanced-1',
      actionTitle: 'Use Boolean Search',
      instruction: 'Use AND, OR, NOT operators for advanced searching',
      expectedResult: 'More precise search results',
    },
  ]

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <h1 className="text-3xl font-bold">Learn to Search</h1>

      {/* User level selector */}
      <div className="flex gap-4">
        <button
          onClick={() => setUserType('beginner')}
          className={`px-4 py-2 rounded-lg ${
            userType === 'beginner'
              ? 'bg-lsc-orange text-white'
              : 'bg-lsc-cream text-lsc-dark'
          }`}
        >
          Beginner
        </button>
        <button
          onClick={() => setUserType('advanced')}
          className={`px-4 py-2 rounded-lg ${
            userType === 'advanced'
              ? 'bg-lsc-orange text-white'
              : 'bg-lsc-cream text-lsc-dark'
          }`}
        >
          Advanced
        </button>
      </div>

      {/* Show appropriate workflow */}
      <WorkflowCard
        id="search-workflow"
        title="Master Search"
        description="Learn to search effectively"
        priority="essential"
        estimatedTime={userType === 'beginner' ? '5 minutes' : '15 minutes'}
        steps={userType === 'beginner' ? beginnerSteps : advancedSteps}
        markedComplete={completed}
        onMarkComplete={(id) => setCompleted([...completed, id])}
      />
    </div>
  )
}
```

### 9. Integration with React Router

```tsx
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { WorkflowCard, type Step } from '@/components/GuidanceComponents'

export function IntegratedWorkflow() {
  const navigate = useNavigate()
  const [completed, setCompleted] = useState<string[]>([])

  const steps: Step[] = [
    {
      id: 'step-1',
      actionTitle: 'View Your Profile',
      instruction: 'Click on your name to see your profile',
      expectedResult: 'Your profile page will load',
    },
    {
      id: 'step-2',
      actionTitle: 'Edit Your Bio',
      instruction: 'Click the Edit button next to your bio',
      expectedResult: 'Bio editor will open',
    },
  ]

  return (
    <WorkflowCard
      id="profile-setup"
      title="Set Up Your Profile"
      description="Complete your library profile"
      priority="essential"
      estimatedTime="5 minutes"
      steps={steps}
      markedComplete={completed}
      onMarkComplete={(id) => {
        setCompleted([...completed, id])
        if (completed.length === steps.length - 1) {
          setTimeout(() => navigate('/dashboard'), 1000)
        }
      }}
    />
  )
}
```

### 10. With Form Integration

```tsx
import { useState } from 'react'
import { WorkflowCard, ContextualHelp, type Step } from '@/components/GuidanceComponents'

export function FormWithWorkflow() {
  const [completed, setCompleted] = useState<string[]>([])
  const [formData, setFormData] = useState({ email: '', password: '' })

  const steps: Step[] = [
    {
      id: 'step-1',
      actionTitle: 'Enter Your Email',
      instruction: 'Type your email address in the first field',
      expectedResult: 'Email field will show your email',
    },
    {
      id: 'step-2',
      actionTitle: 'Create a Password',
      instruction: 'Type a strong password in the password field',
      expectedResult: 'Password field will show dots for security',
    },
    {
      id: 'step-3',
      actionTitle: 'Submit the Form',
      instruction: 'Click the "Sign Up" button at the bottom',
      expectedResult: 'Account will be created and you will be logged in',
    },
  ]

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left: Form */}
        <form className="space-y-4">
          <div>
            <label className="block font-semibold mb-2">Email</label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) =>
                setFormData({ ...formData, email: e.target.value })
              }
              className="w-full px-4 py-2 border rounded-lg"
            />
          </div>
          <div>
            <label className="block font-semibold mb-2">Password</label>
            <input
              type="password"
              value={formData.password}
              onChange={(e) =>
                setFormData({ ...formData, password: e.target.value })
              }
              className="w-full px-4 py-2 border rounded-lg"
            />
          </div>
          <button className="w-full px-4 py-2 bg-lsc-orange text-white rounded-lg">
            Sign Up
          </button>
        </form>

        {/* Right: Steps Guide */}
        <div className="space-y-4">
          <WorkflowCard
            id="signup-guide"
            title="Follow Along"
            description="Complete these steps as you fill out the form"
            priority="essential"
            estimatedTime="5 minutes"
            steps={steps}
            markedComplete={completed}
            onMarkComplete={(id) => setCompleted([...completed, id])}
          />
        </div>
      </div>

      {/* Help section */}
      {completed.length < steps.length && (
        <ContextualHelp
          type="info"
          title="Need Help?"
          message="Make sure to use a strong password with uppercase, numbers, and symbols"
        />
      )}
    </div>
  )
}
```

---

## Quick Copy-Paste Templates

### Minimal Template

```tsx
import { WorkflowCard, type Step } from '@/components/GuidanceComponents'

export function MyWorkflow() {
  const steps: Step[] = [
    {
      id: 'step-1',
      actionTitle: 'Action',
      instruction: 'Instructions',
      expectedResult: 'Result',
    },
  ]

  return (
    <WorkflowCard
      id="my-workflow"
      title="Title"
      description="Description"
      priority="essential"
      estimatedTime="10 minutes"
      steps={steps}
    />
  )
}
```

### Full Featured Template

```tsx
import { useState } from 'react'
import {
  WorkflowCard,
  ContextualHelp,
  type Step,
} from '@/components/GuidanceComponents'

export function FullWorkflow() {
  const [completed, setCompleted] = useState<string[]>([])

  const steps: Step[] = [
    {
      id: 'step-1',
      actionTitle: 'Action',
      instruction: 'Instructions',
      expectedResult: 'Result',
      actionUrl: 'https://example.com',
      actionLabel: 'Click Here',
    },
  ]

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <h1 className="text-3xl font-bold">Guide</h1>

      <ContextualHelp
        type="info"
        title="Getting Started"
        message="Follow these steps to complete the process"
      />

      <WorkflowCard
        id="workflow-1"
        title="Workflow Title"
        description="Description"
        priority="essential"
        estimatedTime="10 minutes"
        steps={steps}
        markedComplete={completed}
        onMarkComplete={(id) => setCompleted([...completed, id])}
      />

      {completed.length === steps.length && (
        <ContextualHelp
          type="success"
          title="Done!"
          message="Great job completing this workflow!"
        />
      )}
    </div>
  )
}
```

---

All snippets are ready to copy and paste. Just adjust the content to your needs!
