/**
 * User Management Constants
 * Centralized constants for user-related operations
 */

export const USER_ROLES = ['patron', 'staff', 'admin', 'super_admin'] as const
export type UserRole = typeof USER_ROLES[number]

export const USER_STATUS_OPTIONS = [
  { value: true, label: 'Active' },
  { value: false, label: 'Inactive' },
] as const

export const USER_ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  patron: 'Library patron with basic account privileges',
  staff: 'Library staff member with operational access',
  admin: 'Administrator with elevated permissions',
  super_admin: 'Super administrator with full system access',
} as const

export const USER_PASSWORD_CONSTRAINTS = {
  MIN_LENGTH: 8,
  MAX_LENGTH: 128,
} as const

export const USER_EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const USER_SORT_OPTIONS = [
  { value: 'name', label: 'Name' },
  { value: 'email', label: 'Email' },
  { value: 'role', label: 'Role' },
  { value: 'created_at', label: 'Date Created' },
  { value: 'last_login', label: 'Last Login' },
] as const

export const SORT_ORDER_OPTIONS = [
  { value: 'asc', label: 'Ascending' },
  { value: 'desc', label: 'Descending' },
] as const

export const DEFAULT_PAGINATION = {
  PER_PAGE: 20,
  CURRENT_PAGE: 1,
} as const
