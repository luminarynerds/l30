<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Phase 2 Consolidation - Quick Reference Guide

## New Modules at a Glance

### 1. useFormModal Hook
**Location:** `/opt/l30/frontend/src/hooks/useFormModal.ts`

Generic form state management for modals and forms.

```typescript
const form = useFormModal({
  initialData: { email: '', password: '' },
  onValidate: (data) => validateYourForm(data),
  onSuccess: () => onSuccess(),
})

// Use in JSX
<input name="email" value={form.formData.email} onChange={form.handleChange} />
<form onSubmit={form.handleSubmit(submitCallback)} />
```

**Returns:** formData, errors, loading, validateForm(), handleChange(), handleSubmit(), resetForm(), setFormData(), setFieldError(), clearFieldError(), clearErrors()

---

### 2. useFetchData Hook
**Location:** `/opt/l30/frontend/src/hooks/useFetchData.ts`

Generic data fetching for any API call.

```typescript
const { data, loading, error, refetch, retry } = useFetchData(
  () => fetchApi<T>('/endpoint', { token }),
  [token],  // dependencies
  { onError: (err) => console.log(err) }
)
```

**Returns:** data, loading, error, refetch(), retry()

---

### 3. API Helpers
**Location:** `/opt/l30/frontend/src/lib/api-helpers.ts`

Helper functions for common API patterns.

```typescript
// Build query strings
const qs = buildQueryString({ page: 1, search: 'test' })
// Returns: "?page=1&search=test"

// Fetch with error handling
const data = await fetchApiSafe<T>('/endpoint', { token }, 'Custom error')

// Extract error message
const msg = extractErrorMessage(error, 'Failed')

// Append to URL
const url = appendQueryParams('/search', { q: 'books', sort: 'date' })
```

**Exports:** buildQueryString(), fetchApiSafe(), extractErrorMessage(), appendQueryParams(), isApiError(), isNetworkError(), isAuthError(), isServerError()

---

### 4. FormInput Component
**Location:** `/opt/l30/frontend/src/components/ui/FormInput.tsx`

Reusable input with styling, error handling, and accessibility.

```typescript
<FormInput
  id="email"
  name="email"
  type="email"
  label="Email"
  value={form.formData.email}
  onChange={form.handleChange}
  error={form.errors.email}
  isRequired
  helperText="We'll never share your email"
  showCharCount={false}
/>
```

**Props:** Standard input attributes + label, error, isRequired, containerClassName, labelClassName, inputClassName, errorClassName, helperText, showCharCount

---

### 5. Validation Utilities
**Location:** `/opt/l30/frontend/src/utils/validation.ts`

Reusable field validators.

```typescript
// Use individual validators
const error = VALIDATORS.email(email)

// Validate entire form
const errors = validateForm(formData, {
  email: VALIDATORS.email,
  password: VALIDATORS.password,
  name: (val) => validateName(val, 'Full Name'),
})
```

**VALIDATORS Object:**
- email
- password
- name
- required
- length

**Functions:**
- validateEmail()
- validatePassword()
- validateName()
- validateRequired()
- validateLength()
- validateField()
- validateForm()

---

## Before & After Examples

### Modal Component Refactoring

#### BEFORE (Old Way)
```typescript
const [loading, setLoading] = useState(false)
const [formData, setFormData] = useState({ name: '', email: '' })
const [errors, setErrors] = useState<Record<string, string>>({})

const validateForm = () => {
  const newErrors: Record<string, string> = {}
  if (!formData.name) newErrors.name = 'Name required'
  // ... more validation
  setErrors(newErrors)
  return Object.keys(newErrors).length === 0
}

const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault()
  if (!validateForm()) return
  setLoading(true)
  try {
    await createUser(token, formData)
    toast.success('Success')
    setFormData({ name: '', email: '' })
    setErrors({})
    onSuccess()
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed'
    setErrors({ submit: msg })
  } finally {
    setLoading(false)
  }
}

const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
  setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }))
  if (errors[e.target.name]) {
    setErrors((prev) => {
      const newErrors = { ...prev }
      delete newErrors[e.target.name]
      return newErrors
    })
  }
}
```

#### AFTER (New Way)
```typescript
const form = useFormModal({
  initialData: { name: '', email: '' },
  onValidate: (data) => {
    const errors: Record<string, string> = {}
    if (!data.name) errors.name = 'Name required'
    return errors
  },
  onSuccess: () => {
    toast.success('Success')
    onSuccess()
  },
})

const handleSubmit = form.handleSubmit(async (data) => {
  await createUser(token, data)
})
```

**Result:** 40-50 lines removed per component

---

### Data Fetching Refactoring

#### BEFORE (Old Way)
```typescript
const [data, setData] = useState<User | undefined>()
const [loading, setLoading] = useState(true)
const [error, setError] = useState<string | null>(null)

useEffect(() => {
  let isMounted = true

  const fetchData = async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await fetchApi<User>('/auth/me', { token })
      if (isMounted) setData(result)
    } catch (err) {
      if (isMounted) {
        const message = err instanceof Error ? err.message : 'Failed'
        setError(message)
      }
    } finally {
      if (isMounted) setLoading(false)
    }
  }

  fetchData()
  return () => { isMounted = false }
}, [token])

const refetch = async () => {
  // repeat fetch logic
}
```

#### AFTER (New Way)
```typescript
const { data, loading, error, refetch } = useFetchData(
  () => fetchApi<User>('/auth/me', { token }),
  [token]
)
```

**Result:** 20+ lines removed per component

---

## Common Usage Patterns

### Pattern 1: Simple Form in Modal
```typescript
import { useFormModal } from '@/hooks/useFormModal'
import { VALIDATORS } from '@/utils/validation'
import { extractErrorMessage } from '@/lib/api-helpers'
import FormInput from '@/components/ui/FormInput'

function MyModal({ isOpen, onClose, onSuccess }) {
  const { token } = useAuth()

  const form = useFormModal({
    initialData: { email: '', password: '' },
    onValidate: (data) => {
      const errors: Record<string, string> = {}
      if (const err = VALIDATORS.email(data.email)) errors.email = err
      if (const err = VALIDATORS.password(data.password)) errors.password = err
      return errors
    },
    onSuccess: () => {
      toast.success('Created!')
      onSuccess()
      onClose()
    },
  })

  const handleSubmit = form.handleSubmit(async (data) => {
    if (!token) throw new Error('Not authenticated')
    await createUser(token, data)
  })

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <FormInput
          id="email"
          name="email"
          type="email"
          label="Email"
          value={form.formData.email}
          onChange={form.handleChange}
          error={form.errors.email}
          isRequired
        />
        <FormInput
          id="password"
          name="password"
          type="password"
          label="Password"
          value={form.formData.password}
          onChange={form.handleChange}
          error={form.errors.password}
          isRequired
        />
        {form.errors.submit && <Alert>{form.errors.submit}</Alert>}
        <button type="submit" disabled={form.loading}>
          {form.loading ? 'Creating...' : 'Create'}
        </button>
      </form>
    </Modal>
  )
}
```

---

### Pattern 2: Data Fetching with Loading States
```typescript
import { useFetchData } from '@/hooks/useFetchData'

function UserProfile({ userId }) {
  const { token } = useAuth()

  const { data: user, loading, error, refetch, retry } = useFetchData(
    () => fetchApi<User>(`/users/${userId}`, { token }),
    [token, userId],
    { onError: (err) => toast.error(err) }
  )

  if (loading) return <Spinner />
  if (error) return <ErrorAlert error={error} onRetry={retry} />
  if (!user) return <EmptyState />

  return (
    <div>
      <h1>{user.name}</h1>
      <p>{user.email}</p>
      <button onClick={refetch}>Refresh</button>
    </div>
  )
}
```

---

### Pattern 3: Query String Building
```typescript
import { buildQueryString, appendQueryParams } from '@/lib/api-helpers'

function SearchBooks() {
  const [page, setPage] = useState(1)
  const [searchTerm, setSearchTerm] = useState('')

  const { data: results } = useFetchData(
    () => fetchApi<Book[]>(
      appendQueryParams('/books/search', {
        q: searchTerm,
        page,
        limit: 20,
      }),
      { token }
    ),
    [searchTerm, page, token]
  )

  return (
    // ... JSX
  )
}
```

---

### Pattern 4: Error Handling
```typescript
import { extractErrorMessage } from '@/lib/api-helpers'

async function handleAction() {
  try {
    await someApiCall()
    toast.success('Done!')
  } catch (error) {
    const message = extractErrorMessage(error, 'Something went wrong')
    toast.error(message)
  }
}
```

---

## Migration Checklist

When refactoring a component:

- [ ] Replace form state with `useFormModal`
- [ ] Replace validation logic with `VALIDATORS` and `onValidate`
- [ ] Replace error handling with `extractErrorMessage`
- [ ] Replace `handleChange` with `form.handleChange`
- [ ] Replace `handleSubmit` with `form.handleSubmit(callback)`
- [ ] Replace data fetching with `useFetchData`
- [ ] Use `FormInput` for new input elements
- [ ] Use `buildQueryString` for query parameters
- [ ] Update imports to reference new modules
- [ ] Test form validation
- [ ] Test data fetching and error states
- [ ] Test loading states

---

## File Locations

```
/opt/l30/frontend/src/
├── hooks/
│   ├── useFormModal.ts
│   └── useFetchData.ts
├── lib/
│   └── api-helpers.ts
├── components/ui/
│   └── FormInput.tsx
├── utils/
│   └── validation.ts
└── components/
    ├── AddUserModal.tsx (refactored)
    ├── EditUserModal.tsx (refactored)
    └── EditRoleModal.tsx (refactored)
```

---

## Quick Import Reference

```typescript
// Hooks
import { useFormModal } from '@/hooks/useFormModal'
import { useFetchData } from '@/hooks/useFetchData'

// API Helpers
import {
  buildQueryString,
  fetchApiSafe,
  extractErrorMessage,
  appendQueryParams,
  isApiError,
  isNetworkError,
  isAuthError,
  isServerError,
} from '@/lib/api-helpers'

// Components
import FormInput from '@/components/ui/FormInput'

// Utilities
import {
  VALIDATORS,
  validateEmail,
  validatePassword,
  validateName,
  validateRequired,
  validateLength,
  validateField,
  validateForm,
} from '@/utils/validation'
```

---

## Support & Questions

For questions about these consolidations, refer to:
- PHASE_2_CONSOLIDATION_SUMMARY.md for detailed documentation
- Individual file JSDoc comments for specific functions
- Updated component examples (AddUserModal, EditUserModal, EditRoleModal)
