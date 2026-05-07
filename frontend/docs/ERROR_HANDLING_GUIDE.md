<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Error Handling Guide

Comprehensive guide for error handling and user-friendly error messages in the LSC Library application.

## Table of Contents

1. [Overview](#overview)
2. [Components](#components)
3. [Toast Notifications](#toast-notifications)
4. [API Error Handling](#api-error-handling)
5. [Error Patterns by Scenario](#error-patterns-by-scenario)
6. [Best Practices](#best-practices)
7. [Brand Voice Guidelines](#brand-voice-guidelines)

---

## Overview

The LSC Library application uses a comprehensive error handling system designed to:

- **Provide helpful, user-friendly error messages** that match our warm brand voice
- **Guide users to recovery actions** with clear next steps
- **Maintain data safety reassurance** to reduce user anxiety
- **Support accessibility** with proper ARIA attributes and screen reader support
- **Categorize errors** for appropriate handling (network, auth, server, etc.)

### Key Principles

1. **Be warm, not technical** - Use friendly language, avoid jargon
2. **Provide recovery actions** - Always offer a way forward
3. **Reassure about data** - Tell users their work is safe
4. **Include error codes** - For support reference (small and unobtrusive)
5. **Use appropriate severity** - Error, warning, or info based on impact

---

## Components

### ErrorAlert

Inline error component for form errors, page-level errors, and section errors.

**File:** `/opt/l30/frontend/src/components/ui/ErrorAlert.tsx`

#### Basic Usage

```tsx
import { ErrorAlert } from '@/components/ui/ErrorAlert'

// Simple error
<ErrorAlert
  title="Couldn't save your changes"
  message="We're having a temporary issue. Your work is safe."
  variant="error"
/>

// With retry button
<ErrorAlert
  title="Connection failed"
  message="We couldn't reach our servers. Please try again."
  variant="error"
  onRetry={handleRetry}
/>

// With action and support
<ErrorAlert
  title="Payment failed"
  message="We couldn't process your payment."
  variant="error"
  onRetry={handleRetry}
  onAction={() => navigate('/account/payment')}
  actionText="Update payment method"
  showSupport={true}
  errorCode="PAY_503"
/>
```

#### Variants

- `error` - Red theme for critical errors
- `warning` - Amber theme for warnings
- `info` - Blue theme for informational messages

#### Props

| Prop | Type | Description |
|------|------|-------------|
| `title` | string | Main error title |
| `message` | string \| ReactNode | Detailed message |
| `variant` | 'error' \| 'warning' \| 'info' | Severity level |
| `onRetry` | () => void | Retry callback |
| `retryText` | string | Retry button text |
| `onAction` | () => void | Secondary action callback |
| `actionText` | string | Action button text |
| `showSupport` | boolean | Show contact support link |
| `errorCode` | string | Error code for support |
| `dismissible` | boolean | Allow dismissal |

### ErrorAlertCompact

Smaller inline version for form fields and tight spaces.

```tsx
import { ErrorAlertCompact } from '@/components/ui/ErrorAlert'

<ErrorAlertCompact
  message="Please enter a valid email address"
  variant="error"
  dismissible={true}
/>
```

### NetworkError

Component for network connectivity issues with auto-detection and retry.

**File:** `/opt/l30/frontend/src/components/ui/NetworkError.tsx`

#### Variants

```tsx
import { NetworkError } from '@/components/ui/NetworkError'

// Banner (fixed at top)
<NetworkError
  type="offline"
  variant="banner"
  onRetry={refetch}
/>

// Page (full page error state)
<NetworkError
  type="server-error"
  variant="page"
  onRetry={refetch}
/>

// Inline (in content)
<NetworkError
  type="timeout"
  variant="inline"
  onRetry={refetch}
/>
```

#### Error Types

- `offline` - User is offline/no internet
- `timeout` - Request timed out
- `server-error` - Server unavailable (5xx)
- `slow` - Slow connection warning

### OfflineIndicator

Small banner that appears when user goes offline.

```tsx
import { OfflineIndicator } from '@/components/ui/NetworkError'

<OfflineIndicator />
```

---

## Toast Notifications

Use toast notifications for transient feedback on user actions.

**File:** `/opt/l30/frontend/src/utils/toast-helpers.ts`

### Error Toasts

```tsx
import { toastError } from '@/utils/toast-helpers'

// Generic error
toastError.generic('Something went wrong')

// Network errors
toastError.network()
toastError.timeout()
toastError.serverUnavailable()

// Auth errors
toastError.authFailed()
toastError.sessionExpired()
toastError.accountLocked()
toastError.rateLimited()

// Action errors
toastError.saveFailed()
toastError.deleteFailed()
toastError.updateFailed()
toastError.submitFailed()
toastError.loadFailed()

// Access errors
toastError.notFound()
toastError.forbidden()
toastError.unauthorized()

// From API error object
try {
  await fetchApi('/endpoint')
} catch (error) {
  toastError.fromApiError(error)
}
```

### Success Toasts

```tsx
import { toastSuccess } from '@/utils/toast-helpers'

toastSuccess.saved()
toastSuccess.submitted()
toastSuccess.deleted()
toastSuccess.updated()
toastSuccess.loggedIn()
toastSuccess.registered()
toastSuccess.holdPlaced()
```

### Warning & Info Toasts

```tsx
import { toastWarning, toastInfo } from '@/utils/toast-helpers'

toastWarning.unsavedChanges()
toastWarning.slowConnection()

toastInfo.featureUnavailable()
```

### Promise-Based Toast

Show loading → success/error automatically.

```tsx
import { toastPromise } from '@/utils/toast-helpers'

toastPromise(
  saveData(),
  {
    loading: 'Saving your changes...',
    success: 'All saved!',
    error: 'Could not save your changes'
  }
)
```

### Loading Toasts

```tsx
import { toastLoading } from '@/utils/toast-helpers'

const toastId = toastLoading.start('Processing...')

try {
  await processData()
  toastLoading.success(toastId, 'Complete!')
} catch (error) {
  toastLoading.error(toastId, 'Failed to process')
}
```

---

## API Error Handling

Enhanced error utilities in the API client.

**File:** `/opt/l30/frontend/src/lib/api-client.ts`

### Error Types

```typescript
interface ApiError extends Error {
  status: number
  statusText: string
  detail?: string
  userMessage?: string // Brand-friendly message
  isNetworkError?: boolean
  isAuthError?: boolean
  isServerError?: boolean
}
```

### Type Guards

```tsx
import {
  isApiError,
  isNetworkError,
  isAuthError,
  isServerError,
  getUserMessage,
  getErrorMessage
} from '@/lib/api-client'

try {
  await fetchApi('/endpoint')
} catch (error) {
  if (isNetworkError(error)) {
    // Handle network errors
    toastError.network()
  } else if (isAuthError(error)) {
    // Redirect to login
    navigate('/login')
  } else if (isServerError(error)) {
    // Show server error
    toastError.serverUnavailable()
  } else {
    // Generic error
    toastError.generic(getUserMessage(error))
  }

  // Log technical details for debugging
  console.error(getErrorMessage(error))
}
```

### Retry with Exponential Backoff

```tsx
import { retryRequest, isRetryable } from '@/lib/api-client'

try {
  const data = await retryRequest(
    () => fetchApi('/api/data', { token }),
    {
      maxRetries: 3,
      baseDelay: 1000,
      maxDelay: 10000,
    }
  )
} catch (error) {
  if (isRetryable(error)) {
    toastError.timeout('This is taking longer than expected')
  } else {
    toastError.fromApiError(error)
  }
}
```

---

## Error Patterns by Scenario

### 1. Form Submission Errors

```tsx
async function handleSubmit(data: FormData) {
  try {
    await submitForm(data)
    toastSuccess.submitted()
    navigate('/success')
  } catch (error) {
    if (isApiError(error) && error.status === 400) {
      // Show validation errors inline
      setErrors(parseValidationErrors(error))
    } else {
      // Show generic error with retry
      toastError.submitFailed()
    }
  }
}
```

### 2. Data Loading Errors

```tsx
function DataComponent() {
  const { data, error, isLoading, refetch } = useQuery({
    queryKey: ['data'],
    queryFn: fetchData,
    retry: false
  })

  if (error) {
    if (isNetworkError(error)) {
      return (
        <NetworkError
          type="offline"
          variant="inline"
          onRetry={refetch}
        />
      )
    }

    return (
      <ErrorAlert
        title="Couldn't load data"
        message={getUserMessage(error)}
        variant="error"
        onRetry={refetch}
        errorCode={isApiError(error) ? `ERR_${error.status}` : undefined}
      />
    )
  }

  return <div>{/* render data */}</div>
}
```

### 3. Authentication Errors

```tsx
try {
  await login(credentials)
  toastSuccess.loggedIn()
  navigate('/account')
} catch (error) {
  if (isApiError(error)) {
    switch (error.status) {
      case 401:
        toastError.authFailed('Check your email and password')
        break
      case 423:
        toastError.accountLocked()
        break
      case 429:
        toastError.rateLimited()
        break
      default:
        toastError.generic(getUserMessage(error))
    }
  }
}
```

### 4. Network Errors

```tsx
function PageWithData() {
  const [isOffline, setIsOffline] = useState(!navigator.onLine)

  useEffect(() => {
    const handleOnline = () => setIsOffline(false)
    const handleOffline = () => setIsOffline(true)

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  if (isOffline) {
    return <NetworkError type="offline" variant="banner" />
  }

  // ... rest of component
}
```

### 5. Deletion Confirmations

```tsx
import { useConfirmedAction } from '@/hooks/useConfirmedAction'

function DeleteButton({ itemId }: { itemId: string }) {
  const { executeWithConfirmation, isLoading } = useConfirmedAction()

  const handleDelete = async () => {
    try {
      await executeWithConfirmation(
        () => deleteItem(itemId),
        {
          title: 'Delete this item?',
          message: 'This cannot be undone.',
          type: 'destructive',
          isDangerous: true,
        }
      )
      toastSuccess.deleted()
    } catch (error) {
      if (error.name !== 'ConfirmationCancelledError') {
        toastError.deleteFailed()
      }
    }
  }

  return (
    <button onClick={handleDelete} disabled={isLoading}>
      Delete
    </button>
  )
}
```

---

## Best Practices

### 1. Always Provide Recovery Actions

❌ **Bad:**
```tsx
<ErrorAlert
  title="Error"
  message="Failed to load"
  variant="error"
/>
```

✅ **Good:**
```tsx
<ErrorAlert
  title="Couldn't load your data"
  message="We're having a temporary issue connecting to our servers."
  variant="error"
  onRetry={refetch}
  showSupport={true}
  errorCode="ERR_500"
/>
```

### 2. Use User-Friendly Messages

❌ **Bad:**
```tsx
toastError.generic('HTTP 500: Internal Server Error')
```

✅ **Good:**
```tsx
toastError.serverUnavailable()
// or
toastError.generic("Our servers are taking a quick break. Try again in a moment!")
```

### 3. Distinguish Between Technical and User Messages

```tsx
try {
  await fetchApi('/endpoint')
} catch (error) {
  // Log technical details for debugging
  console.error('API Error:', getErrorMessage(error))

  // Show user-friendly message
  toastError.generic(getUserMessage(error))
}
```

### 4. Handle Offline Gracefully

```tsx
// Add offline indicator globally
function App() {
  return (
    <>
      <OfflineIndicator />
      <Routes>
        {/* ... */}
      </Routes>
    </>
  )
}
```

### 5. Include Error Codes for Support

```tsx
<ErrorAlert
  title="Payment failed"
  message="We couldn't process your payment."
  variant="error"
  errorCode="PAY_503"
  showSupport={true}
/>
```

When users contact support, they can reference "PAY_503" to help staff diagnose the issue.

---

## Brand Voice Guidelines

### General Tone

- **Warm and supportive**, not cold or technical
- **Reassuring**, especially about data safety
- **Helpful**, always provide next steps
- **Honest**, don't hide or minimize issues
- **Community-focused**, use "we" language

### Examples

#### Authentication Errors

❌ **Too Technical:**
> "Invalid credentials. Authentication failed with status 401."

✅ **Brand Voice:**
> "Hmm, we couldn't find that combination. Double-check your email and password? If you've forgotten your password, the 'Forgot Password' link can help you get back in."

#### Network Errors

❌ **Too Blunt:**
> "Server error. Request failed."

✅ **Brand Voice:**
> "Our system is taking a quick break right now. We're working on it! Please try again in a few minutes. If you need immediate assistance, call us at (555) 123-4567."

#### Save Failures

❌ **Too Vague:**
> "Save failed."

✅ **Brand Voice:**
> "We couldn't save your changes just now. Your work isn't lost - try saving again in a moment."

### Data Safety Reassurance

Always reassure users that their data is safe when appropriate:

```tsx
<div className="bg-green-50 border border-green-200 rounded-xl p-4">
  <div className="flex items-start gap-3">
    <Shield className="w-5 h-5 text-green-600" />
    <div>
      <h3 className="font-semibold text-green-900 mb-1">Your data is safe</h3>
      <p className="text-sm text-green-800">
        Any information you've entered has been saved. You won't lose your work.
      </p>
    </div>
  </div>
</div>
```

---

## Additional Error Components

### ErrorBoundary

Catches React errors and shows friendly fallback UI.

**File:** `/opt/l30/frontend/src/components/ErrorBoundary.tsx`

```tsx
import ErrorBoundary from '@/components/ErrorBoundary'

<ErrorBoundary>
  <YourComponent />
</ErrorBoundary>
```

Features:
- Data safety reassurance
- Recovery steps
- Common causes explanation
- Try again / refresh / go home buttons
- Expandable technical details

### NotFoundPage

Improved 404 page with search and navigation.

**File:** `/opt/l30/frontend/src/pages/NotFoundPage.tsx`

Features:
- Friendly messaging
- Quick actions (Home, Catalog)
- Inline search
- Popular pages grid

---

## Quick Reference

### When to Use What

| Scenario | Component/Method | Example |
|----------|-----------------|---------|
| Form validation error | `ErrorAlertCompact` | Email format invalid |
| Failed data load | `ErrorAlert` with retry | Couldn't load catalog |
| Network offline | `NetworkError` (banner) | User goes offline |
| Server down | `NetworkError` (page) | 503 Service Unavailable |
| Save action failed | `toastError.saveFailed()` | Couldn't save reading list |
| Delete confirmation | `useConfirmedAction` | Delete account |
| Authentication failed | `toastError.authFailed()` | Wrong password |
| Generic API error | `toastError.fromApiError(error)` | Unknown API error |
| Success feedback | `toastSuccess.*()` | Item added to cart |

---

## Migration Guide

### Replacing Generic Error Handling

**Before:**
```tsx
try {
  await saveData()
  toast.success('Saved')
} catch (error) {
  toast.error('Failed')
}
```

**After:**
```tsx
import { toastSuccess, toastError } from '@/utils/toast-helpers'

try {
  await saveData()
  toastSuccess.saved()
} catch (error) {
  toastError.saveFailed()
}
```

### Replacing Inline Error Messages

**Before:**
```tsx
{error && (
  <div className="text-red-600">
    An error occurred
  </div>
)}
```

**After:**
```tsx
import { ErrorAlert } from '@/components/ui/ErrorAlert'
import { getUserMessage } from '@/lib/api-client'

{error && (
  <ErrorAlert
    title="Couldn't load this section"
    message={getUserMessage(error)}
    variant="error"
    onRetry={refetch}
  />
)}
```

---

## Summary

The LSC Library error handling system provides:

✅ **User-friendly error messages** that match brand voice
✅ **Consistent error UI** across the application
✅ **Recovery actions** for all error states
✅ **Accessibility support** with ARIA attributes
✅ **Type-safe error handling** with TypeScript
✅ **Network resilience** with retry and offline detection
✅ **Developer experience** with helpful utilities and components

For questions or improvements, contact the development team or open an issue in the repository.
