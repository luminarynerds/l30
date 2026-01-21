# Admin Users Page - Quick Start Guide

## Files Created/Modified

### New Components (3 files)
1. **AdminUsersPage.tsx** - Main page component
   - Location: `/opt/lsc/frontend/src/pages/AdminUsersPage.tsx`
   - Lines: 558
   - Handles: User list, search, pagination, CRUD operations

2. **AddUserModal.tsx** - Add user form
   - Location: `/opt/lsc/frontend/src/components/AddUserModal.tsx`
   - Lines: 239
   - Handles: User creation with validation

3. **EditUserModal.tsx** - Edit user form
   - Location: `/opt/lsc/frontend/src/components/EditUserModal.tsx`
   - Lines: 223
   - Handles: User updates (name, role, status)

4. **ConfirmDialog.tsx** - Reusable confirmation dialog
   - Location: `/opt/lsc/frontend/src/components/ConfirmDialog.tsx`
   - Lines: 134
   - Handles: Delete/Lock/Unlock confirmations

### Updated Files (1 file)
- **staff-api.ts** - Added user management APIs
  - Location: `/opt/lsc/frontend/src/services/staff-api.ts`
  - Added: 7 async functions + 4 interfaces
  - 125 new lines of code

## Key Features

| Feature | Status | Details |
|---------|--------|---------|
| User Table | ✓ | Desktop/Mobile responsive |
| Search | ✓ | Real-time, debounced |
| Pagination | ✓ | 20 users per page |
| Add User | ✓ | Modal with validation |
| Edit User | ✓ | Update name/role/status |
| Delete User | ✓ | With confirmation |
| Lock/Unlock | ✓ | Toggle account access |
| Dark Mode | ✓ | Full support |
| Mobile | ✓ | Card-based layout |
| Error Handling | ✓ | With retry |
| Loading States | ✓ | Spinner + skeleton |
| Toast Notifications | ✓ | Success/error feedback |

## Quick Integration

### 1. Add Route
```tsx
// In your router
import AdminUsersPage from './pages/AdminUsersPage'

<Route path="/admin/users" element={<AdminUsersPage />} />
```

### 2. Check Admin Access
The page automatically checks for `ADMIN` or `SUPER_ADMIN` role. Non-admin users see access denied.

### 3. Backend Requirements
Implement these endpoints:

```
GET    /api/v1/admin/users?q=query&page=1&per_page=20
POST   /api/v1/admin/users
GET    /api/v1/admin/users/{id}
PUT    /api/v1/admin/users/{id}
DELETE /api/v1/admin/users/{id}
POST   /api/v1/admin/users/{id}/lock
POST   /api/v1/admin/users/{id}/unlock
```

## API Interfaces

### AdminUser
```typescript
{
  id: number
  email: string
  first_name: string
  last_name: string
  role: 'SUPER_ADMIN' | 'ADMIN' | 'STAFF' | 'PATRON'
  is_active: boolean
  is_locked: boolean
  created_at: string
  updated_at?: string
}
```

### CreateUserData
```typescript
{
  email: string (required)
  password: string (required, 8+ chars)
  first_name?: string
  last_name?: string
  role: string (required)
}
```

### UpdateUserData
```typescript
{
  email?: string
  first_name?: string
  last_name?: string
  role?: string
  is_active?: boolean
}
```

## Design System Colors Used

- **Primary Orange**: `lsc-orange` (#E89B44)
- **Dark Text**: `lsc-dark` (#2C1810)
- **Light Background**: `lsc-cream` (#FAF8F5)
- **Earth Tones**: `earth-900` to `earth-50`
- **Status Green**: `green-500/600/700`
- **Status Red**: `red-500/600/700`
- **Status Amber**: `amber-600`

## Customization Options

### Change Per-Page Limit
```tsx
// In AdminUsersPage.tsx, line 28
const PER_PAGE = 20  // Change this number
```

### Customize Roles
```tsx
// In AddUserModal.tsx, line 15
const ROLES = ['SUPER_ADMIN', 'ADMIN', 'STAFF', 'PATRON']  // Modify as needed
```

### Modify Column Order
Edit the table header section in AdminUsersPage.tsx (around line 255).

## Troubleshooting

### Page shows "Access Denied"
- Check that current user has `ADMIN` or `SUPER_ADMIN` role
- Verify auth context is providing correct user role

### No users loading
- Check backend `/api/v1/admin/users` endpoint is implemented
- Verify API returns correct response format (see API Interfaces)
- Check browser console for error messages

### Search not working
- Verify backend supports `q` query parameter
- Check debounce timing (300ms in AdminUsersPage.tsx line 99)
- Ensure token is being passed in Authorization header

### Modals not appearing
- Check that AddUserModal and EditUserModal are imported
- Verify ConfirmDialog is imported
- Check browser console for component errors

### Dark mode not working
- Verify Tailwind dark mode is configured
- Check parent containers have `dark` class when in dark mode
- Review tailwind.config.js for dark mode settings

## Performance Tips

1. **Large User Lists**: Consider implementing virtual scrolling
2. **Search Performance**: Debounce is set to 300ms (adjustable)
3. **API Caching**: Consider adding caching layer for repeated searches
4. **Batch Operations**: Future enhancement for bulk actions

## Security Reminders

- Always verify admin role server-side
- Never trust client-side role checks alone
- Validate all API inputs on backend
- Use HTTPS for all API calls
- Consider rate limiting for API endpoints

## Browser Support

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+
- Mobile Safari 14+
- Chrome Mobile 90+

## Build & Deploy

```bash
# Build the project
npm run build

# Build output
dist/index.html
dist/assets/index-[hash].js
dist/assets/index-[hash].css
```

The AdminUsersPage is compiled into the main bundle. No dynamic imports needed unless you want to optimize bundle size.

## Next Steps

1. Implement backend API endpoints
2. Test with real data
3. Adjust styling/colors as needed
4. Add additional features (export, import, etc.)
5. Set up automated tests
6. Deploy to staging
7. Get stakeholder approval
8. Deploy to production

## Support

For issues or questions:
1. Check the full documentation: `ADMIN_USERS_PAGE_DOCUMENTATION.md`
2. Review component source code comments
3. Check API integration tests
4. Review error messages in browser console
