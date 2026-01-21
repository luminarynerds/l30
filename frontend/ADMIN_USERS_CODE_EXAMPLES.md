# Admin Users Page - Code Examples & API Specifications

## Complete API Implementation Example

### Backend Response Examples

#### Search Users Success
```json
{
  "users": [
    {
      "id": 1,
      "email": "alice@library.com",
      "first_name": "Alice",
      "last_name": "Johnson",
      "role": "ADMIN",
      "is_active": true,
      "is_locked": false,
      "created_at": "2024-01-15T10:30:00Z",
      "updated_at": "2024-01-20T15:45:00Z"
    },
    {
      "id": 2,
      "email": "bob@library.com",
      "first_name": "Bob",
      "last_name": "Smith",
      "role": "STAFF",
      "is_active": true,
      "is_locked": false,
      "created_at": "2024-01-16T11:20:00Z"
    }
  ],
  "total": 42,
  "page": 1,
  "per_page": 20
}
```

#### Create User Success
```json
{
  "id": 45,
  "email": "newstaff@library.com",
  "first_name": "New",
  "last_name": "Staff",
  "role": "STAFF",
  "is_active": true,
  "is_locked": false,
  "created_at": "2024-01-21T09:00:00Z"
}
```

#### Error Response
```json
{
  "detail": "Email already exists"
}
```

## Frontend API Usage Examples

### Searching Users
```typescript
import { searchUsers } from '../services/staff-api'

// Search for users with pagination
const result = await searchUsers(token, 'john@example.com', 1, 20)
console.log(result.users)        // Array of AdminUser
console.log(result.total)        // Total count (42)
console.log(result.page)         // Current page (1)
```

### Creating a User
```typescript
import { createUser } from '../services/staff-api'

const newUser = await createUser(token, {
  email: 'staff@library.com',
  password: 'SecurePassword123',
  first_name: 'John',
  last_name: 'Doe',
  role: 'STAFF'
})
console.log(newUser.id)  // ID of created user
```

### Updating a User
```typescript
import { updateUser } from '../services/staff-api'

const updated = await updateUser(token, 42, {
  first_name: 'Jane',
  role: 'ADMIN',
  is_active: false
})
console.log(updated)  // Updated AdminUser object
```

### Deleting a User
```typescript
import { deleteUser } from '../services/staff-api'

await deleteUser(token, 42)
console.log('User deleted')
```

### Locking/Unlocking
```typescript
import { lockUser, unlockUser } from '../services/staff-api'

// Lock account
const locked = await lockUser(token, 42)
console.log(locked.is_locked)  // true

// Unlock account
const unlocked = await unlockUser(token, 42)
console.log(unlocked.is_locked)  // false
```

## Component Usage Examples

### Using AddUserModal
```tsx
import { useState } from 'react'
import AddUserModal from './components/AddUserModal'

export function UserManagementPage() {
  const [showModal, setShowModal] = useState(false)

  return (
    <>
      <button onClick={() => setShowModal(true)}>
        Add User
      </button>

      <AddUserModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onSuccess={() => {
          setShowModal(false)
          // Refresh user list
        }}
      />
    </>
  )
}
```

### Using EditUserModal
```tsx
import { useState } from 'react'
import EditUserModal from './components/EditUserModal'
import type { AdminUser } from '../services/staff-api'

export function UserCard({ user }: { user: AdminUser }) {
  const [isEditing, setIsEditing] = useState(false)

  return (
    <>
      <button onClick={() => setIsEditing(true)}>
        Edit
      </button>

      {isEditing && (
        <EditUserModal
          user={user}
          onClose={() => setIsEditing(false)}
          onSuccess={() => {
            setIsEditing(false)
            // Refresh user
          }}
        />
      )}
    </>
  )
}
```

### Using ConfirmDialog
```tsx
import { useState } from 'react'
import ConfirmDialog from './components/ConfirmDialog'

export function DeleteUserButton({ userId }: { userId: number }) {
  const [showConfirm, setShowConfirm] = useState(false)

  const handleDelete = async () => {
    await deleteUser(token, userId)
    setShowConfirm(false)
  }

  return (
    <>
      <button onClick={() => setShowConfirm(true)}>
        Delete
      </button>

      <ConfirmDialog
        isOpen={showConfirm}
        title="Delete User"
        message="Are you sure? This cannot be undone."
        confirmText="Delete"
        confirmVariant="danger"
        onConfirm={handleDelete}
        onCancel={() => setShowConfirm(false)}
      />
    </>
  )
}
```

## Advanced Usage Patterns

### Implementing Search with Debounce
```typescript
const [searchQuery, setSearchQuery] = useState('')

useEffect(() => {
  const timer = setTimeout(() => {
    // Perform search
    fetchUsers(1, searchQuery)
  }, 300)

  return () => clearTimeout(timer)
}, [searchQuery])
```

### Pagination with State
```typescript
const [currentPage, setCurrentPage] = useState(1)
const PER_PAGE = 20

const handleNextPage = () => {
  if (currentPage * PER_PAGE < totalUsers) {
    setCurrentPage(currentPage + 1)
  }
}

const handlePrevPage = () => {
  if (currentPage > 1) {
    setCurrentPage(currentPage - 1)
  }
}
```

### Error Handling Pattern
```typescript
try {
  const result = await searchUsers(token, query)
  setUsers(result.users)
} catch (err) {
  const message = err instanceof Error ? err.message : 'Unknown error'
  setError(message)
  toast.error(message)
}
```

### Validation Pattern
```typescript
const validateForm = (data: CreateUserData): Record<string, string> => {
  const errors: Record<string, string> = {}

  if (!data.email) {
    errors.email = 'Email is required'
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
    errors.email = 'Invalid email format'
  }

  if (!data.password) {
    errors.password = 'Password is required'
  } else if (data.password.length < 8) {
    errors.password = 'Minimum 8 characters'
  }

  return errors
}
```

## TypeScript Interface Examples

### AdminUser Full Type
```typescript
interface AdminUser {
  id: number                              // Unique identifier
  email: string                          // User email (unique)
  first_name: string                     // First name
  last_name: string                      // Last name
  role: 'SUPER_ADMIN' | 'ADMIN' | 'STAFF' | 'PATRON'
  is_active: boolean                     // Account active status
  is_locked: boolean                     // Account locked status
  created_at: string                     // ISO timestamp
  updated_at?: string                    // Optional update timestamp
}
```

### CreateUserData Full Type
```typescript
interface CreateUserData {
  email: string              // Required, must be valid email
  password: string           // Required, min 8 characters
  first_name?: string        // Optional first name
  last_name?: string         // Optional last name
  role: string              // Required role selection
}
```

### UpdateUserData Full Type
```typescript
interface UpdateUserData {
  email?: string            // Cannot update in most systems
  first_name?: string
  last_name?: string
  role?: string
  is_active?: boolean
}
```

### UserSearchResult Full Type
```typescript
interface UserSearchResult {
  users: AdminUser[]        // Array of users
  total: number             // Total count of users
  page: number              // Current page
  per_page: number          // Items per page
}
```

## Styling Reference

### Button States
```tsx
// Primary Button
<button className="bg-lsc-orange hover:bg-lsc-orange/90 text-white">
  Action
</button>

// Secondary Button
<button className="border border-lsc-200 dark:border-lsc-700 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream/50 dark:hover:bg-earth-700">
  Cancel
</button>

// Danger Button
<button className="bg-red-600 hover:bg-red-700 text-white">
  Delete
</button>

// Disabled Button
<button disabled className="opacity-50 cursor-not-allowed">
  Disabled
</button>
```

### Input Fields
```tsx
// Text Input
<input
  type="text"
  className="px-4 py-2 rounded-lg border border-lsc-200 dark:border-lsc-700 bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange"
/>

// With Error
<input
  className="border-red-500 dark:border-red-400 focus:ring-red-600"
/>

// Disabled/Read-only
<input
  disabled
  className="bg-lsc-cream/30 dark:bg-earth-700/50 opacity-75"
/>
```

### Status Badges
```tsx
// Role Badge
<span className="px-3 py-1 rounded-full text-xs font-semibold bg-lsc-orange/20 text-lsc-orange">
  ADMIN
</span>

// Active Status
<span className="flex items-center gap-2">
  <div className="w-2 h-2 rounded-full bg-green-500" />
  <span className="text-green-700 dark:text-green-400">Active</span>
</span>

// Inactive Status
<span className="flex items-center gap-2">
  <div className="w-2 h-2 rounded-full bg-red-500" />
  <span className="text-red-700 dark:text-red-400">Inactive</span>
</span>

// Locked Status
<span className="text-amber-600 dark:text-amber-400 text-xs">
  (Locked)
</span>
```

## Icon Usage Examples

```tsx
import {
  Shield,           // Access denied, protection
  Plus,            // Add new item
  Edit,            // Edit existing item
  Trash2,          // Delete item
  Lock,            // Lock account
  Unlock,          // Unlock account
  Search,          // Search functionality
  ChevronLeft,     // Previous pagination
  ChevronRight,    // Next pagination
  AlertCircle,     // Error/warning
  Loader2,         // Loading spinner
} from 'lucide-react'

// Usage
<Plus className="w-5 h-5" />
<Lock className="w-4 h-4" />
<Loader2 className="w-4 h-4 animate-spin" />
```

## Common Error Messages

### Form Validation
```
"Email is required"
"Please enter a valid email"
"Password is required"
"Password must be at least 8 characters"
"Role is required"
```

### API Errors
```
"Email already exists"
"User not found"
"Failed to create user"
"Failed to update user"
"Failed to delete user"
"Failed to lock user"
"Failed to unlock user"
"Unauthorized"
"Invalid token"
```

## Performance Optimization Tips

### 1. Memoize Heavy Operations
```typescript
const fetchUsers = useCallback(
  async (page = 1, query = '') => {
    // Fetch logic
  },
  [token]  // Only recreate if token changes
)
```

### 2. Debounce Search
```typescript
useEffect(() => {
  const timer = setTimeout(() => {
    fetchUsers(1, searchQuery)
  }, 300)  // Wait 300ms after user stops typing

  return () => clearTimeout(timer)
}, [searchQuery, fetchUsers])
```

### 3. Virtual Scrolling (Future)
```typescript
// For 1000+ users, consider:
import { FixedSizeList } from 'react-window'

<FixedSizeList
  height={600}
  itemCount={users.length}
  itemSize={50}
  width="100%"
>
  {UserRow}
</FixedSizeList>
```

## Testing Examples

### Unit Test - Form Validation
```typescript
describe('AddUserModal validation', () => {
  it('should show error for invalid email', () => {
    const errors = validateForm({
      email: 'invalid',
      password: 'password',
      role: 'STAFF'
    })
    expect(errors.email).toBe('Please enter a valid email')
  })

  it('should show error for short password', () => {
    const errors = validateForm({
      email: 'test@test.com',
      password: 'short',
      role: 'STAFF'
    })
    expect(errors.password).toBe('Password must be at least 8 characters')
  })
})
```

### Integration Test - Search
```typescript
describe('User search', () => {
  it('should search users by email', async () => {
    const result = await searchUsers(token, 'alice@library.com')
    expect(result.users).toHaveLength(1)
    expect(result.users[0].email).toBe('alice@library.com')
  })
})
```

## Accessibility Checklist

- [ ] All buttons have proper `title` attributes
- [ ] Form labels associated with inputs via `htmlFor`
- [ ] Error messages linked to form fields
- [ ] Color not the only indicator (text labels used)
- [ ] Keyboard navigation supported
- [ ] Focus visible on all interactive elements
- [ ] Images have `alt` text (if any)
- [ ] Modals trap focus properly
- [ ] Loading states announced to screen readers
- [ ] Success/error messages use role="alert"
