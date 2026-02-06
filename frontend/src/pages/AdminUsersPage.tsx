import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { useAuth } from '../contexts/AuthContext'
import {
  Shield,
  Plus,
  Edit,
  Trash2,
  Lock,
  Unlock,
  Search,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Loader2,
  Users,
  UserX,
  UserCheck,
  UserPlus,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  CheckSquare,
  Square,
  MinusSquare,
  X,
  Download,
  Filter,
  ChevronDown,
  Keyboard,
  ChevronUp,
  KeyRound,
  Key,
  Settings,
  Check,
  Info,
  Layers,
  Copy,
} from 'lucide-react'
import toast from 'react-hot-toast'
import {
  searchUsers,
  deleteUser,
  lockUser,
  unlockUser,
  getUserStats,
  bulkLockUsers,
  bulkUnlockUsers,
  bulkActivateUsers,
  bulkDeactivateUsers,
  bulkDeleteUsers,
  exportUsersCSV,
  sendPasswordReset,
  listRoles,
  listPermissions,
  assignPermissionToRole,
  removePermissionFromRole,
  applyPermissionTemplate,
  PERMISSION_TEMPLATES,
  type AdminUser,
  type UserStats,
  type UserSearchFilters,
  type Role,
  type Permission,
  type PermissionTemplate,
} from '../services/staff-api'
import AddUserModal from '../components/AddUserModal'
import EditUserModal from '../components/EditUserModal'
import AddRoleModal from '../components/AddRoleModal'
import EditRoleModal from '../components/EditRoleModal'
import ConfirmDialog from '../components/ConfirmDialog'
import KeyboardShortcutsHelpModal, { type ShortcutGroup } from '../components/KeyboardShortcutsHelpModal'
import { useKeyboardShortcuts, type KeyboardShortcut } from '../hooks/useKeyboardShortcuts'

// Page size options
const PAGE_SIZE_OPTIONS = [10, 20, 50, 100] as const
const PAGE_SIZE_STORAGE_KEY = 'admin-users-page-size'

// Role options for filter
const ROLE_OPTIONS = [
  { value: '', label: 'All Roles' },
  { value: 'SUPER_ADMIN', label: 'Super Admin' },
  { value: 'ADMIN', label: 'Admin' },
  { value: 'STAFF', label: 'Staff' },
  { value: 'PATRON', label: 'Patron' },
  { value: 'CHILD', label: 'Child' },
  { value: 'BOOKMOBILE', label: 'Bookmobile' },
  { value: 'HOMEBOUND', label: 'Homebound' },
] as const

// Status options for filter
const STATUS_OPTIONS = [
  { value: '', label: 'All Status' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'locked', label: 'Locked' },
] as const

// Get stored page size or default
const getStoredPageSize = (): number => {
  try {
    const stored = localStorage.getItem(PAGE_SIZE_STORAGE_KEY)
    if (stored) {
      const parsed = parseInt(stored, 10)
      if (PAGE_SIZE_OPTIONS.includes(parsed as typeof PAGE_SIZE_OPTIONS[number])) {
        return parsed
      }
    }
  } catch {
    // Ignore localStorage errors
  }
  return 20 // Default
}

// Role badge configuration with colors
const ROLE_BADGE_CONFIG: Record<string, { bg: string; text: string; darkBg: string; darkText: string }> = {
  SUPER_ADMIN: {
    bg: 'bg-red-100',
    text: 'text-red-700',
    darkBg: 'dark:bg-red-900/30',
    darkText: 'dark:text-red-400',
  },
  ADMIN: {
    bg: 'bg-purple-100',
    text: 'text-purple-700',
    darkBg: 'dark:bg-purple-900/30',
    darkText: 'dark:text-purple-400',
  },
  STAFF: {
    bg: 'bg-blue-100',
    text: 'text-blue-700',
    darkBg: 'dark:bg-blue-900/30',
    darkText: 'dark:text-blue-400',
  },
  PATRON: {
    bg: 'bg-green-100',
    text: 'text-green-700',
    darkBg: 'dark:bg-green-900/30',
    darkText: 'dark:text-green-400',
  },
  CHILD: {
    bg: 'bg-amber-100',
    text: 'text-amber-700',
    darkBg: 'dark:bg-amber-900/30',
    darkText: 'dark:text-amber-400',
  },
  BOOKMOBILE: {
    bg: 'bg-teal-100',
    text: 'text-teal-700',
    darkBg: 'dark:bg-teal-900/30',
    darkText: 'dark:text-teal-400',
  },
  HOMEBOUND: {
    bg: 'bg-orange-100',
    text: 'text-orange-700',
    darkBg: 'dark:bg-orange-900/30',
    darkText: 'dark:text-orange-400',
  },
}

// Avatar background colors based on user ID
const AVATAR_COLORS = [
  'bg-rose-500 dark:bg-rose-600',
  'bg-pink-500 dark:bg-pink-600',
  'bg-fuchsia-500 dark:bg-fuchsia-600',
  'bg-purple-500 dark:bg-purple-600',
  'bg-violet-500 dark:bg-violet-600',
  'bg-indigo-500 dark:bg-indigo-600',
  'bg-blue-500 dark:bg-blue-600',
  'bg-sky-500 dark:bg-sky-600',
  'bg-cyan-500 dark:bg-cyan-600',
  'bg-teal-500 dark:bg-teal-600',
  'bg-emerald-500 dark:bg-emerald-600',
  'bg-green-500 dark:bg-green-600',
  'bg-lime-500 dark:bg-lime-600',
  'bg-amber-500 dark:bg-amber-600',
  'bg-orange-500 dark:bg-orange-600',
  'bg-red-500 dark:bg-red-600',
]

// Get user initials
const getUserInitials = (firstName?: string | null, lastName?: string | null, email?: string): string => {
  if (firstName && lastName) {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase()
  }
  if (firstName) {
    return firstName.charAt(0).toUpperCase()
  }
  if (lastName) {
    return lastName.charAt(0).toUpperCase()
  }
  if (email) {
    return email.charAt(0).toUpperCase()
  }
  return '?'
}

// Get consistent avatar color based on user ID
const getAvatarColor = (userId: number): string => {
  return AVATAR_COLORS[userId % AVATAR_COLORS.length]
}

// Format relative time for last login display
const formatRelativeTime = (dateString: string | null | undefined): string => {
  if (!dateString) return 'Never'

  const date = new Date(dateString)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffSeconds = Math.floor(diffMs / 1000)
  const diffMinutes = Math.floor(diffSeconds / 60)
  const diffHours = Math.floor(diffMinutes / 60)
  const diffDays = Math.floor(diffHours / 24)
  const diffWeeks = Math.floor(diffDays / 7)
  const diffMonths = Math.floor(diffDays / 30)
  const diffYears = Math.floor(diffDays / 365)

  if (diffSeconds < 60) return 'Just now'
  if (diffMinutes === 1) return '1 minute ago'
  if (diffMinutes < 60) return `${diffMinutes} minutes ago`
  if (diffHours === 1) return '1 hour ago'
  if (diffHours < 24) return `${diffHours} hours ago`
  if (diffDays === 1) return 'Yesterday'
  if (diffDays < 7) return `${diffDays} days ago`
  if (diffWeeks === 1) return '1 week ago'
  if (diffWeeks < 4) return `${diffWeeks} weeks ago`
  if (diffMonths === 1) return '1 month ago'
  if (diffMonths < 12) return `${diffMonths} months ago`
  if (diffYears === 1) return '1 year ago'
  return `${diffYears} years ago`
}

// Check if user hasn't logged in recently (> 30 days)
const isInactiveLogin = (dateString: string | null | undefined): boolean => {
  if (!dateString) return true // Never logged in is considered inactive
  const date = new Date(dateString)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))
  return diffDays > 30
}

// Role badge component
const RoleBadge: React.FC<{ role: string }> = ({ role }) => {
  const config = ROLE_BADGE_CONFIG[role] || {
    bg: 'bg-gray-100',
    text: 'text-gray-700',
    darkBg: 'dark:bg-gray-900/30',
    darkText: 'dark:text-gray-400',
  }

  return (
    <span
      className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${config.bg} ${config.text} ${config.darkBg} ${config.darkText}`}
    >
      {role.replace('_', ' ')}
    </span>
  )
}

// User avatar component
const UserAvatar: React.FC<{ user: AdminUser; size?: 'sm' | 'md' }> = ({ user, size = 'md' }) => {
  const initials = getUserInitials(user.first_name, user.last_name, user.email)
  const colorClass = getAvatarColor(user.id)
  const sizeClasses = size === 'sm' ? 'w-8 h-8 text-xs' : 'w-10 h-10 text-sm'

  return (
    <div
      className={`${sizeClasses} ${colorClass} rounded-full flex items-center justify-center text-white font-semibold flex-shrink-0`}
      title={user.email}
    >
      {initials}
    </div>
  )
}

// Tab types
type AdminTab = 'users' | 'roles'

export default function AdminUsersPage(): React.ReactElement {
  const { user: currentUser, token } = useAuth()

  // Active tab state
  const [activeTab, setActiveTab] = useState<AdminTab>('users')

  // Users tab state
  const [users, setUsers] = useState<AdminUser[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [totalUsers, setTotalUsers] = useState(0)
  const [pageSize, setPageSize] = useState<number>(getStoredPageSize)
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<{
    userId: number
    userName: string
  } | null>(null)
  const [lockConfirm, setLockConfirm] = useState<{
    userId: number
    userName: string
    isLocking: boolean
  } | null>(null)
  const [passwordResetConfirm, setPasswordResetConfirm] = useState<{
    userId: number
    userName: string
    userEmail: string
  } | null>(null)

  // Bulk selection state
  const [selectedUserIds, setSelectedUserIds] = useState<Set<number>>(new Set())
  const [bulkActionConfirm, setBulkActionConfirm] = useState<{
    action: 'lock' | 'unlock' | 'activate' | 'deactivate' | 'delete'
    count: number
  } | null>(null)
  const [bulkActionLoading, setBulkActionLoading] = useState(false)

  // Export state
  const [exportLoading, setExportLoading] = useState(false)

  // Keyboard shortcuts state
  const [focusedRowIndex, setFocusedRowIndex] = useState<number>(-1)
  const [expandedUserId, setExpandedUserId] = useState<number | null>(null)
  const [showShortcutsHelp, setShowShortcutsHelp] = useState(false)

  // Refs
  const searchInputRef = useRef<HTMLInputElement>(null)
  const tableContainerRef = useRef<HTMLDivElement>(null)
  const rowRefs = useRef<Map<number, HTMLTableRowElement>>(new Map())

  // Sort state
  const [sortField, setSortField] = useState<'name' | 'email' | 'role' | 'created_at' | 'last_login' | null>(null)
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc')

  // Stats state
  const [stats, setStats] = useState<UserStats | null>(null)
  const [statsLoading, setStatsLoading] = useState(true)

  // Roles & Permissions state
  const [roles, setRoles] = useState<Role[]>([])
  const [permissions, setPermissions] = useState<Permission[]>([])
  const [rolesLoading, setRolesLoading] = useState(false)
  const [rolesError, setRolesError] = useState<string | null>(null)
  const [selectedRoleId, setSelectedRoleId] = useState<string | null>(null)
  const [permissionChanging, setPermissionChanging] = useState<{ roleId: string; permissionId: number } | null>(null)
  const [showTemplateModal, setShowTemplateModal] = useState<string | null>(null) // role ID to apply template to
  const [applyingTemplate, setApplyingTemplate] = useState(false)
  const [showAddRoleModal, setShowAddRoleModal] = useState(false)
  const [editingRole, setEditingRole] = useState<Role | null>(null)
  const [selectedRoleIds, setSelectedRoleIds] = useState<Set<string>>(new Set())

  // Check if any filters are active
  const hasActiveFilters = roleFilter !== '' || statusFilter !== ''

  // Fetch user stats
  const fetchStats = useCallback(async () => {
    if (!token) return
    try {
      setStatsLoading(true)
      const result = await getUserStats(token)
      setStats(result)
    } catch (_err) {
      // Silently fail for stats - not critical
      console.error('Failed to fetch user stats:', _err)
    } finally {
      setStatsLoading(false)
    }
  }, [token])

  // Load stats on mount
  useEffect(() => {
    fetchStats()
  }, [fetchStats])

  // Fetch roles and permissions
  const fetchRolesAndPermissions = useCallback(async () => {
    if (!token) return

    try {
      setRolesLoading(true)
      setRolesError(null)
      const [rolesData, permissionsData] = await Promise.all([
        listRoles(token),
        listPermissions(token),
      ])
      setRoles(rolesData)
      setPermissions(permissionsData)
      // Auto-select first admin role if none selected
      if (!selectedRoleId && rolesData.length > 0) {
        setSelectedRoleId(rolesData[0].id)
      }
    } catch (_err) {
      const message = _err instanceof Error ? _err.message : 'Failed to fetch roles and permissions'
      setRolesError(message)
      toast.error(message)
    } finally {
      setRolesLoading(false)
    }
  }, [token, selectedRoleId])

  // Load roles/permissions when switching to the roles tab
  useEffect(() => {
    if (activeTab === 'roles' && roles.length === 0 && !rolesLoading) {
      fetchRolesAndPermissions()
    }
  }, [activeTab, roles.length, rolesLoading, fetchRolesAndPermissions])

  // Handle permission toggle for a role
  const handlePermissionToggle = async (roleId: string, permissionId: number, hasPermission: boolean) => {
    if (!token || permissionChanging) return

    try {
      setPermissionChanging({ roleId, permissionId })
      let updatedRole: Role

      if (hasPermission) {
        updatedRole = await removePermissionFromRole(token, roleId, permissionId)
        toast.success('Permission removed')
      } else {
        updatedRole = await assignPermissionToRole(token, roleId, permissionId)
        toast.success('Permission added')
      }

      // Update local state
      setRoles(prev => prev.map(r => r.id === roleId ? updatedRole : r))
    } catch (_err) {
      const message = _err instanceof Error ? _err.message : 'Failed to update permission'
      toast.error(message)
    } finally {
      setPermissionChanging(null)
    }
  }

  // Handle applying a permission template
  const handleApplyTemplate = async (roleId: string, template: PermissionTemplate) => {
    if (!token || applyingTemplate) return

    try {
      setApplyingTemplate(true)
      const updatedRole = await applyPermissionTemplate(token, roleId, template.permissionCodes, permissions)
      setRoles(prev => prev.map(r => r.id === roleId ? updatedRole : r))
      toast.success(`Template "${template.name}" applied successfully`)
      setShowTemplateModal(null)
    } catch (_err) {
      const message = _err instanceof Error ? _err.message : 'Failed to apply template'
      toast.error(message)
    } finally {
      setApplyingTemplate(false)
    }
  }

  // Group permissions by category
  const permissionsByCategory = useMemo(() => {
    const grouped: Record<string, Permission[]> = {}
    permissions.forEach(p => {
      if (!grouped[p.category]) {
        grouped[p.category] = []
      }
      grouped[p.category].push(p)
    })
    // Sort categories and permissions within each category
    const sortedCategories = Object.keys(grouped).sort()
    return sortedCategories.map(category => ({
      category,
      permissions: grouped[category].sort((a, b) => a.name.localeCompare(b.name)),
    }))
  }, [permissions])

  // Get selected role
  const selectedRole = useMemo(() => {
    return roles.find(r => r.id === selectedRoleId) || null
  }, [roles, selectedRoleId])

  // Check admin access
  if (!currentUser || !['ADMIN', 'SUPER_ADMIN'].includes(currentUser.role)) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-lsc-cream via-lsc-cream to-earth-50 dark:from-earth-900 dark:via-earth-900 dark:to-lsc-dark py-20">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <Shield className="w-16 h-16 text-lsc-dark/70 dark:text-lsc-cream/70 mx-auto mb-4" />
          <h1 className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">
            Access Denied
          </h1>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mt-2">
            Admin access required
          </p>
        </div>
      </div>
    )
  }

  // Fetch users
  const fetchUsers = useCallback(
    async (
      page = 1,
      query = '',
      perPage = pageSize,
      sortBy: typeof sortField = sortField,
      sortOrder: typeof sortDirection = sortDirection,
      role: string = roleFilter,
      status: string = statusFilter
    ) => {
      if (!token) return

      try {
        setLoading(true)
        setError(null)
        const filters: UserSearchFilters = {
          search: query || undefined,
          role: role || undefined,
          status: status || undefined,
          sort_by: sortBy || undefined,
          sort_order: sortBy ? sortOrder : undefined,
        }
        const result = await searchUsers(token, filters, page, perPage)
        setUsers(result.users)
        setTotalUsers(result.total)
        setCurrentPage(result.page)
      } catch (_err) {
        const message = _err instanceof Error ? _err.message : 'Failed to fetch users'
        setError(message)
        toast.error(message)
      } finally {
        setLoading(false)
      }
    },
    [token, pageSize, sortField, sortDirection]
  )

  // Handle page size change
  const handlePageSizeChange = (newSize: number) => {
    setPageSize(newSize)
    try {
      localStorage.setItem(PAGE_SIZE_STORAGE_KEY, String(newSize))
    } catch {
      // Ignore localStorage errors
    }
    // Reset to page 1 when page size changes
    fetchUsers(1, searchQuery, newSize)
  }

  // Handle sort column click
  const handleSort = (field: 'name' | 'email' | 'role' | 'created_at' | 'last_login') => {
    let newDirection: 'asc' | 'desc' = 'asc'

    if (sortField === field) {
      // Toggle direction if clicking the same column
      newDirection = sortDirection === 'asc' ? 'desc' : 'asc'
    }

    setSortField(field)
    setSortDirection(newDirection)
    // Reset to page 1 when sort changes
    fetchUsers(1, searchQuery, pageSize, field, newDirection)
  }

  // Get sort icon for column header
  const getSortIcon = (field: 'name' | 'email' | 'role' | 'created_at' | 'last_login') => {
    if (sortField !== field) {
      return <ArrowUpDown className="w-4 h-4 opacity-50" />
    }
    return sortDirection === 'asc' ? (
      <ArrowUp className="w-4 h-4" />
    ) : (
      <ArrowDown className="w-4 h-4" />
    )
  }

  // Initial load
  useEffect(() => {
    fetchUsers(1, searchQuery)
  }, [fetchUsers, searchQuery])

  // Handle search with debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchUsers(1, searchQuery)
    }, 300)
    return () => clearTimeout(timer)
  }, [searchQuery, fetchUsers])

  // Handle pagination
  const handleNextPage = () => {
    if (currentPage * pageSize < totalUsers) {
      fetchUsers(currentPage + 1, searchQuery)
    }
  }

  const handlePrevPage = () => {
    if (currentPage > 1) {
      fetchUsers(currentPage - 1, searchQuery)
    }
  }

  // Handle user deletion
  const handleDeleteUser = async () => {
    if (!deleteConfirm || !token) return

    try {
      await deleteUser(token, deleteConfirm.userId)
      toast.success('User deleted successfully')
      setDeleteConfirm(null)
      fetchUsers(currentPage, searchQuery)
    } catch (_err) {
      const message = _err instanceof Error ? _err.message : 'Failed to delete user'
      toast.error(message)
    }
  }

  // Handle lock/unlock
  const handleLockToggle = async () => {
    if (!lockConfirm || !token) return

    try {
      const action = lockConfirm.isLocking ? lockUser : unlockUser
      await action(token, lockConfirm.userId)
      toast.success(
        lockConfirm.isLocking ? 'User account locked' : 'User account unlocked'
      )
      setLockConfirm(null)
      fetchUsers(currentPage, searchQuery)
    } catch (_err) {
      const message = _err instanceof Error ? _err.message : 'Failed to update user'
      toast.error(message)
    }
  }

  // Handle password reset
  const handlePasswordReset = async () => {
    if (!passwordResetConfirm || !token) return

    try {
      const result = await sendPasswordReset(token, passwordResetConfirm.userId)
      toast.success(result.message)
      setPasswordResetConfirm(null)
    } catch (_err) {
      const message = _err instanceof Error ? _err.message : 'Failed to send password reset'
      toast.error(message)
    }
  }

  // Handle user creation success
  const handleUserAdded = () => {
    setShowAddModal(false)
    fetchUsers(1, searchQuery)
  }

  // Handle user edit success
  const handleUserUpdated = () => {
    setEditingUser(null)
    fetchUsers(currentPage, searchQuery)
  }

  // Handle CSV export
  const handleExport = async () => {
    if (!token) return

    try {
      setExportLoading(true)
      // Export based on current filters and selection
      const options = {
        search: searchQuery || undefined,
        // If users are selected, export only those, otherwise export all with current filters
        userIds: selectedUserIds.size > 0 ? Array.from(selectedUserIds) : undefined,
      }
      await exportUsersCSV(token, options)
      toast.success(
        selectedUserIds.size > 0
          ? `Exported ${selectedUserIds.size} selected user(s)`
          : 'Users exported successfully'
      )
    } catch (_err) {
      const message = _err instanceof Error ? _err.message : 'Failed to export users'
      toast.error(message)
    } finally {
      setExportLoading(false)
    }
  }

  const totalPages = Math.ceil(totalUsers / pageSize)
  const hasNextPage = currentPage < totalPages
  const hasPrevPage = currentPage > 1
  const startItem = totalUsers > 0 ? (currentPage - 1) * pageSize + 1 : 0
  const endItem = Math.min(currentPage * pageSize, totalUsers)

  return (
    <div className="min-h-screen bg-gradient-to-b from-lsc-cream via-lsc-cream to-earth-50 dark:from-earth-900 dark:via-earth-900 dark:to-lsc-dark py-8 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-4xl font-bold text-lsc-dark dark:text-lsc-cream mb-2">
            User Management
          </h1>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
            Manage system users, roles, and access permissions
          </p>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-6 bg-white dark:bg-earth-800 rounded-2xl p-1.5 border border-lsc-200 dark:border-lsc-700 w-fit">
          <button
            onClick={() => setActiveTab('users')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-medium transition-all duration-200 ${
              activeTab === 'users'
                ? 'bg-lsc-orange text-white shadow-md'
                : 'text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream/50 dark:hover:bg-earth-700'
            }`}
          >
            <Users className="w-4 h-4" />
            Users
          </button>
          <button
            onClick={() => setActiveTab('roles')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-medium transition-all duration-200 ${
              activeTab === 'roles'
                ? 'bg-lsc-orange text-white shadow-md'
                : 'text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream/50 dark:hover:bg-earth-700'
            }`}
          >
            <Key className="w-4 h-4" />
            Roles & Permissions
          </button>
        </div>

        {/* Users Tab Content */}
        {activeTab === 'users' && (
          <>
        {/* Stats Dashboard */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {/* Total Users */}
          <div className="bg-white dark:bg-earth-800 rounded-2xl border border-lsc-200 dark:border-lsc-700 p-5 shadow-sm">
            {statsLoading ? (
              <div className="animate-pulse">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 bg-lsc-cream dark:bg-earth-700 rounded-xl" />
                  <div className="h-4 bg-lsc-cream dark:bg-earth-700 rounded w-20" />
                </div>
                <div className="h-8 bg-lsc-cream dark:bg-earth-700 rounded w-16" />
              </div>
            ) : (
              <>
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-xl flex items-center justify-center">
                    <Users className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  </div>
                  <span className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">
                    Total Users
                  </span>
                </div>
                <p className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">
                  {stats?.total_users?.toLocaleString() ?? '0'}
                </p>
              </>
            )}
          </div>

          {/* Active Users */}
          <div className="bg-white dark:bg-earth-800 rounded-2xl border border-lsc-200 dark:border-lsc-700 p-5 shadow-sm">
            {statsLoading ? (
              <div className="animate-pulse">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 bg-lsc-cream dark:bg-earth-700 rounded-xl" />
                  <div className="h-4 bg-lsc-cream dark:bg-earth-700 rounded w-20" />
                </div>
                <div className="h-8 bg-lsc-cream dark:bg-earth-700 rounded w-16" />
              </div>
            ) : (
              <>
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 bg-green-100 dark:bg-green-900/30 rounded-xl flex items-center justify-center">
                    <UserCheck className="w-5 h-5 text-green-600 dark:text-green-400" />
                  </div>
                  <span className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">
                    Active Users
                  </span>
                </div>
                <p className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">
                  {stats?.active_users?.toLocaleString() ?? '0'}
                </p>
              </>
            )}
          </div>

          {/* New This Month */}
          <div className="bg-white dark:bg-earth-800 rounded-2xl border border-lsc-200 dark:border-lsc-700 p-5 shadow-sm">
            {statsLoading ? (
              <div className="animate-pulse">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 bg-lsc-cream dark:bg-earth-700 rounded-xl" />
                  <div className="h-4 bg-lsc-cream dark:bg-earth-700 rounded w-20" />
                </div>
                <div className="h-8 bg-lsc-cream dark:bg-earth-700 rounded w-16" />
              </div>
            ) : (
              <>
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 bg-purple-100 dark:bg-purple-900/30 rounded-xl flex items-center justify-center">
                    <UserPlus className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                  </div>
                  <span className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">
                    New This Month
                  </span>
                </div>
                <p className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">
                  {stats?.new_this_month?.toLocaleString() ?? '0'}
                </p>
              </>
            )}
          </div>

          {/* Locked Accounts */}
          <div className="bg-white dark:bg-earth-800 rounded-2xl border border-lsc-200 dark:border-lsc-700 p-5 shadow-sm">
            {statsLoading ? (
              <div className="animate-pulse">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 bg-lsc-cream dark:bg-earth-700 rounded-xl" />
                  <div className="h-4 bg-lsc-cream dark:bg-earth-700 rounded w-20" />
                </div>
                <div className="h-8 bg-lsc-cream dark:bg-earth-700 rounded w-16" />
              </div>
            ) : (
              <>
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 bg-amber-100 dark:bg-amber-900/30 rounded-xl flex items-center justify-center">
                    <Lock className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                  </div>
                  <span className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">
                    Locked Accounts
                  </span>
                </div>
                <p className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">
                  {stats?.locked_accounts?.toLocaleString() ?? '0'}
                </p>
              </>
            )}
          </div>
        </div>

        {/* Top Controls */}
        <div className="flex flex-col sm:flex-row gap-4 mb-8">
          {/* Search */}
          <div className="flex-1 relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
            <input
              type="text"
              placeholder="Search by email or name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-3 rounded-2xl border border-lsc-200 dark:border-lsc-700 bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream placeholder-lsc-dark/50 dark:placeholder-lsc-cream/50 focus:outline-none focus:ring-2 focus:ring-lsc-orange"
            />
          </div>

          {/* Export Button */}
          <button
            onClick={handleExport}
            disabled={exportLoading}
            className="flex items-center gap-2 px-6 py-3 border border-lsc-200 dark:border-lsc-700 hover:bg-lsc-cream/50 dark:hover:bg-earth-700 text-lsc-dark dark:text-lsc-cream font-semibold rounded-2xl transition-colors duration-200 whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
            title={selectedUserIds.size > 0 ? `Export ${selectedUserIds.size} selected user(s)` : 'Export all users matching current filters'}
          >
            {exportLoading ? (
              <Loader2 className="w-5 h-5 motion-safe:animate-spin" />
            ) : (
              <Download className="w-5 h-5" />
            )}
            <span className="hidden sm:inline">
              {exportLoading
                ? 'Exporting...'
                : selectedUserIds.size > 0
                  ? `Export (${selectedUserIds.size})`
                  : 'Export'}
            </span>
          </button>

          {/* Add User Button */}
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-6 py-3 bg-lsc-orange hover:bg-lsc-orange/90 text-white font-semibold rounded-2xl transition-colors duration-200 whitespace-nowrap"
          >
            <Plus className="w-5 h-5" />
            <span className="hidden sm:inline">Add User</span>
          </button>
        </div>

        {/* Error State */}
        {error && (
          <div className="mb-8 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-2xl flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-red-800 dark:text-red-300 font-medium">Error</p>
              <p className="text-red-700 dark:text-red-400 text-sm">{error}</p>
            </div>
            <button
              onClick={() => {
                setError(null)
                fetchUsers(currentPage, searchQuery)
              }}
              className="text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 font-medium text-sm whitespace-nowrap"
            >
              Retry
            </button>
          </div>
        )}

        {/* Loading State */}
        {loading ? (
          <div className="flex justify-center items-center py-16">
            <div className="text-center">
              <Loader2 className="w-12 h-12 text-lsc-orange motion-safe:animate-spin mx-auto mb-4" />
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
                Loading users...
              </p>
            </div>
          </div>
        ) : users.length === 0 ? (
          <div className="text-center py-20 bg-white dark:bg-earth-800 rounded-2xl border border-lsc-200 dark:border-lsc-700">
            <div className="relative inline-block mb-6">
              <div className="w-24 h-24 bg-lsc-cream dark:bg-earth-700 rounded-full flex items-center justify-center">
                {searchQuery ? (
                  <UserX className="w-12 h-12 text-lsc-dark/40 dark:text-lsc-cream/40" />
                ) : (
                  <Users className="w-12 h-12 text-lsc-dark/40 dark:text-lsc-cream/40" />
                )}
              </div>
              {searchQuery && (
                <div className="absolute -bottom-1 -right-1 w-8 h-8 bg-amber-100 dark:bg-amber-900/50 rounded-full flex items-center justify-center">
                  <Search className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                </div>
              )}
            </div>
            <h3 className="text-xl font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
              {searchQuery ? 'No matching users found' : 'No users yet'}
            </h3>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-6 max-w-md mx-auto">
              {searchQuery
                ? `We could not find any users matching "${searchQuery}". Try adjusting your search terms or clearing the filter.`
                : 'Get started by adding your first user to the system. Users can be patrons, staff members, or administrators.'}
            </p>
            {searchQuery ? (
              <button
                onClick={() => setSearchQuery('')}
                className="inline-flex items-center gap-2 px-6 py-3 bg-lsc-orange hover:bg-lsc-orange/90 text-white font-semibold rounded-2xl transition-colors duration-200"
              >
                <Search className="w-5 h-5" />
                Clear search
              </button>
            ) : (
              <button
                onClick={() => setShowAddModal(true)}
                className="inline-flex items-center gap-2 px-6 py-3 bg-lsc-orange hover:bg-lsc-orange/90 text-white font-semibold rounded-2xl transition-colors duration-200"
              >
                <Plus className="w-5 h-5" />
                Add first user
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Table Container */}
            <div className="bg-white dark:bg-earth-800 rounded-2xl border border-lsc-200 dark:border-lsc-700 overflow-hidden shadow-sm">
              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto max-h-[calc(100vh-300px)]">
                <table className="w-full" aria-label="User accounts management">
                  <thead className="sticky top-0 z-10">
                    <tr className="bg-lsc-cream/95 dark:bg-earth-700/95 backdrop-blur-sm border-b border-lsc-200 dark:border-lsc-700 shadow-sm">
                      <th scope="col" className="px-6 py-4 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                        User
                      </th>
                      <th scope="col" className="px-6 py-4 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                        Role
                      </th>
                      <th scope="col" className="px-6 py-4 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                        Status
                      </th>
                      <th scope="col" className="px-6 py-4 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                        Created
                      </th>
                      <th scope="col" className="px-6 py-4 text-right text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((user, idx) => (
                      <tr
                        key={user.id}
                        className={`border-b border-lsc-200 dark:border-lsc-700 hover:bg-lsc-cream/30 dark:hover:bg-earth-700/50 transition-colors ${
                          idx % 2 === 0
                            ? 'bg-white dark:bg-earth-800'
                            : 'bg-lsc-cream/20 dark:bg-earth-700/30'
                        }`}
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <UserAvatar user={user} />
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream truncate">
                                {user.first_name || user.last_name
                                  ? `${user.first_name || ''} ${user.last_name || ''}`.trim()
                                  : user.email}
                              </p>
                              <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 truncate">
                                {user.email}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm">
                          <RoleBadge role={user.role} />
                        </td>
                        <td className="px-6 py-4 text-sm">
                          <div className="flex items-center gap-2">
                            <div
                              className={`w-2 h-2 rounded-full ${
                                user.is_active
                                  ? 'bg-green-500'
                                  : 'bg-red-500'
                              }`}
                            />
                            <span
                              className={`${
                                user.is_active
                                  ? 'text-green-700 dark:text-green-400'
                                  : 'text-red-700 dark:text-red-400'
                              }`}
                            >
                              {user.is_active
                                ? 'Active'
                                : 'Inactive'}
                            </span>
                            {user.is_locked && (
                              <span className="text-amber-600 dark:text-amber-400 text-xs">
                                (Locked)
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                          {new Date(user.created_at).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => setEditingUser(user)}
                              className="p-2 hover:bg-lsc-orange/20 rounded-lg transition-colors text-lsc-orange"
                              aria-label={`Edit user ${user.first_name || ''} ${user.last_name || user.email}`.trim()}
                            >
                              <Edit className="w-5 h-5" aria-hidden="true" />
                            </button>
                            <button
                              onClick={() =>
                                setLockConfirm({
                                  userId: user.id,
                                  userName: `${user.first_name} ${user.last_name}`.trim() || user.email,
                                  isLocking: !user.is_locked,
                                })
                              }
                              className={`p-2 rounded-lg transition-colors ${
                                user.is_locked
                                  ? 'hover:bg-green-100 dark:hover:bg-green-900/30 text-green-600 dark:text-green-400'
                                  : 'hover:bg-amber-100 dark:hover:bg-amber-900/30 text-amber-600 dark:text-amber-400'
                              }`}
                              aria-label={
                                user.is_locked ? `Unlock account for ${user.email}` : `Lock account for ${user.email}`
                              }
                            >
                              {user.is_locked ? (
                                <Unlock className="w-5 h-5" aria-hidden="true" />
                              ) : (
                                <Lock className="w-5 h-5" aria-hidden="true" />
                              )}
                            </button>
                            <button
                              onClick={() =>
                                setPasswordResetConfirm({
                                  userId: user.id,
                                  userName: `${user.first_name} ${user.last_name}`.trim() || user.email,
                                  userEmail: user.email,
                                })
                              }
                              disabled={user.is_locked}
                              className={`p-2 rounded-lg transition-colors ${
                                user.is_locked
                                  ? 'opacity-50 cursor-not-allowed text-lsc-dark/40 dark:text-lsc-cream/40'
                                  : 'hover:bg-blue-100 dark:hover:bg-blue-900/30 text-blue-600 dark:text-blue-400'
                              }`}
                              aria-label={
                                user.is_locked
                                  ? `Cannot send password reset to locked account ${user.email}`
                                  : `Send password reset for ${user.email}`
                              }
                              aria-disabled={user.is_locked}
                            >
                              <KeyRound className="w-5 h-5" aria-hidden="true" />
                            </button>
                            <button
                              onClick={() =>
                                setDeleteConfirm({
                                  userId: user.id,
                                  userName: `${user.first_name} ${user.last_name}`.trim() || user.email,
                                })
                              }
                              className="p-2 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-lg transition-colors text-red-600 dark:text-red-400"
                              aria-label={`Delete user ${user.first_name || ''} ${user.last_name || user.email}`.trim()}
                            >
                              <Trash2 className="w-5 h-5" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards */}
              <div className="md:hidden divide-y divide-lsc-200 dark:divide-lsc-700">
                {users.map((user) => (
                  <div
                    key={user.id}
                    className="p-4 space-y-3 hover:bg-lsc-cream/30 dark:hover:bg-earth-700/50 transition-colors"
                  >
                    <div className="flex items-start gap-3">
                      <UserAvatar user={user} size="sm" />
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-start gap-2">
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-lsc-dark dark:text-lsc-cream truncate">
                              {user.first_name || user.last_name
                                ? `${user.first_name || ''} ${user.last_name || ''}`.trim()
                                : user.email}
                            </p>
                            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 truncate">
                              {user.email}
                            </p>
                          </div>
                          <RoleBadge role={user.role} />
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-between items-center text-sm">
                      <div className="flex items-center gap-2">
                        <div
                          className={`w-2 h-2 rounded-full ${
                            user.is_active ? 'bg-green-500' : 'bg-red-500'
                          }`}
                        />
                        <span
                          className={`${
                            user.is_active
                              ? 'text-green-700 dark:text-green-400'
                              : 'text-red-700 dark:text-red-400'
                          }`}
                        >
                          {user.is_active ? 'Active' : 'Inactive'}
                          {user.is_locked && ' (Locked)'}
                        </span>
                      </div>
                      <span className="text-lsc-dark/70 dark:text-lsc-cream/70">
                        {new Date(user.created_at).toLocaleDateString()}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-2 border-t border-lsc-200 dark:border-lsc-700">
                      <button
                        onClick={() => setEditingUser(user)}
                        className="flex-1 min-w-[calc(50%-0.25rem)] px-3 py-2 hover:bg-lsc-orange/20 rounded-lg transition-colors text-lsc-orange text-sm font-medium flex items-center justify-center gap-2"
                      >
                        <Edit className="w-4 h-4" />
                        Edit
                      </button>
                      <button
                        onClick={() =>
                          setLockConfirm({
                            userId: user.id,
                            userName: `${user.first_name} ${user.last_name}`.trim() || user.email,
                            isLocking: !user.is_locked,
                          })
                        }
                        className={`flex-1 min-w-[calc(50%-0.25rem)] px-3 py-2 rounded-lg transition-colors text-sm font-medium flex items-center justify-center gap-2 ${
                          user.is_locked
                            ? 'hover:bg-green-100 dark:hover:bg-green-900/30 text-green-600 dark:text-green-400'
                            : 'hover:bg-amber-100 dark:hover:bg-amber-900/30 text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        {user.is_locked ? (
                          <>
                            <Unlock className="w-4 h-4" />
                            Unlock
                          </>
                        ) : (
                          <>
                            <Lock className="w-4 h-4" />
                            Lock
                          </>
                        )}
                      </button>
                      <button
                        onClick={() =>
                          setPasswordResetConfirm({
                            userId: user.id,
                            userName: `${user.first_name} ${user.last_name}`.trim() || user.email,
                            userEmail: user.email,
                          })
                        }
                        disabled={user.is_locked}
                        className={`flex-1 min-w-[calc(50%-0.25rem)] px-3 py-2 rounded-lg transition-colors text-sm font-medium flex items-center justify-center gap-2 ${
                          user.is_locked
                            ? 'opacity-50 cursor-not-allowed text-lsc-dark/40 dark:text-lsc-cream/40'
                            : 'hover:bg-blue-100 dark:hover:bg-blue-900/30 text-blue-600 dark:text-blue-400'
                        }`}
                        title={
                          user.is_locked
                            ? 'Cannot send password reset to locked account'
                            : 'Send password reset'
                        }
                      >
                        <KeyRound className="w-4 h-4" />
                        Reset
                      </button>
                      <button
                        onClick={() =>
                          setDeleteConfirm({
                            userId: user.id,
                            userName: `${user.first_name} ${user.last_name}`.trim() || user.email,
                          })
                        }
                        className="flex-1 min-w-[calc(50%-0.25rem)] px-3 py-2 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-lg transition-colors text-red-600 dark:text-red-400 text-sm font-medium flex items-center justify-center gap-2"
                      >
                        <Trash2 className="w-4 h-4" />
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Pagination */}
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 px-4 py-4 bg-white dark:bg-earth-800 rounded-2xl border border-lsc-200 dark:border-lsc-700">
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                Showing {startItem} to {endItem} of {totalUsers} users
              </p>

              <div className="flex gap-2">
                <button
                  onClick={handlePrevPage}
                  disabled={!hasPrevPage}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg border border-lsc-200 dark:border-lsc-700 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream/50 dark:hover:bg-earth-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft className="w-5 h-5" />
                  <span className="hidden sm:inline">Previous</span>
                </button>

                <div className="flex items-center gap-2 px-4">
                  <span className="text-sm text-lsc-dark dark:text-lsc-cream font-medium">
                    Page {currentPage} of {totalPages}
                  </span>
                </div>

                <button
                  onClick={handleNextPage}
                  disabled={!hasNextPage}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg border border-lsc-200 dark:border-lsc-700 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream/50 dark:hover:bg-earth-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <span className="hidden sm:inline">Next</span>
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          </>
        )}
          </>
        )}

        {/* Roles & Permissions Tab Content */}
        {activeTab === 'roles' && (
          <div className="space-y-8">
            {/* Loading State */}
            {rolesLoading ? (
              <div className="flex justify-center items-center py-20">
                <div className="text-center">
                  <Loader2 className="w-12 h-12 text-lsc-orange motion-safe:animate-spin mx-auto mb-4" />
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
                    Loading roles and permissions...
                  </p>
                </div>
              </div>
            ) : rolesError ? (
              <div className="p-6 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-2xl flex items-start gap-4">
                <AlertCircle className="w-6 h-6 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="text-red-800 dark:text-red-300 font-semibold mb-2">Failed to load roles and permissions</p>
                  <p className="text-red-700 dark:text-red-400 mb-4">{rolesError}</p>
                  <button
                    onClick={() => fetchRolesAndPermissions()}
                    className="text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 font-semibold"
                  >
                    Try again
                  </button>
                </div>
              </div>
            ) : roles.length === 0 ? (
              <div className="text-center py-20 bg-white dark:bg-earth-800 rounded-2xl border border-lsc-200 dark:border-lsc-700">
                <Shield className="w-16 h-16 text-lsc-dark/40 dark:text-lsc-cream/40 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-lsc-dark dark:text-lsc-cream mb-2">No roles available</h3>
                <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
                  Contact your system administrator to create roles.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                {/* Roles Sidebar */}
                <div className="lg:col-span-1">
                  <div className="bg-white dark:bg-earth-800 rounded-2xl border border-lsc-200 dark:border-lsc-700 overflow-hidden shadow-sm">
                    <div className="bg-lsc-cream dark:bg-earth-700 px-6 py-4 border-b border-lsc-200 dark:border-lsc-700 flex items-center justify-between gap-2">
                      <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">Roles</h3>
                      <button
                        onClick={() => setShowAddRoleModal(true)}
                        className="p-1.5 hover:bg-lsc-orange/20 rounded-lg transition-colors text-lsc-orange"
                        title="Create new role"
                        aria-label="Create new role"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="divide-y divide-lsc-200 dark:divide-lsc-700">
                      {roles.map((role) => (
                        <div
                          key={role.id}
                          className={`flex items-center gap-0 transition-colors duration-200 group ${
                            selectedRoleId === role.id
                              ? 'bg-lsc-orange/10'
                              : 'hover:bg-lsc-cream/50 dark:hover:bg-earth-700'
                          }`}
                        >
                          <button
                            onClick={() => setSelectedRoleId(role.id)}
                            className="flex-1 text-left px-6 py-4 transition-colors duration-200"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="min-w-0 flex-1">
                                <p className="font-medium text-lsc-dark dark:text-lsc-cream truncate">
                                  {role.name}
                                </p>
                                <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 truncate">
                                  {role.permissions.length} permissions
                                </p>
                              </div>
                              {selectedRoleId === role.id && (
                                <Check className="w-5 h-5 text-lsc-orange flex-shrink-0" />
                              )}
                            </div>
                          </button>
                          <button
                            onClick={() => setEditingRole(role)}
                            className="px-3 py-4 text-lsc-dark/40 dark:text-lsc-cream/40 hover:text-lsc-orange dark:hover:text-lsc-orange transition-colors opacity-0 group-hover:opacity-100"
                            title={`Edit ${role.name}`}
                            aria-label={`Edit ${role.name}`}
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Permissions Panel */}
                <div className="lg:col-span-3 space-y-6">
                  {selectedRole && (
                    <>
                      {/* Role Info Card */}
                      <div className="bg-white dark:bg-earth-800 rounded-2xl border border-lsc-200 dark:border-lsc-700 p-6 shadow-sm">
                        <div className="flex items-start gap-4">
                          <div className="w-12 h-12 bg-lsc-orange/20 dark:bg-lsc-orange/10 rounded-xl flex items-center justify-center flex-shrink-0">
                            <Shield className="w-6 h-6 text-lsc-orange" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h2 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                              {selectedRole.name}
                            </h2>
                            <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                              {selectedRole.description || 'No description'}
                            </p>
                            <div className="mt-4 pt-4 border-t border-lsc-200 dark:border-lsc-700 flex flex-wrap gap-2">
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-lsc-cream dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream rounded-lg text-sm font-medium">
                                <Layers className="w-4 h-4" />
                                {selectedRole.permissions.length} permission{selectedRole.permissions.length !== 1 ? 's' : ''}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Permission Templates */}
                      <div className="bg-white dark:bg-earth-800 rounded-2xl border border-lsc-200 dark:border-lsc-700 p-6 shadow-sm">
                        <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
                          <Layers className="w-5 h-5" />
                          Quick Templates
                        </h3>
                        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
                          Apply a pre-configured set of permissions to this role:
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {PERMISSION_TEMPLATES.map((template) => (
                            <button
                              key={template.name}
                              onClick={() => setShowTemplateModal(selectedRole.id)}
                              disabled={applyingTemplate}
                              className="p-4 border-2 border-lsc-200 dark:border-lsc-700 hover:border-lsc-orange hover:bg-lsc-orange/5 dark:hover:bg-lsc-orange/10 rounded-xl transition-all duration-200 text-left disabled:opacity-50 disabled:cursor-not-allowed group"
                            >
                              <div className="flex items-start gap-3">
                                <div className="w-8 h-8 bg-lsc-cream dark:bg-earth-700 group-hover:bg-lsc-orange/20 dark:group-hover:bg-lsc-orange/10 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors">
                                  <Layers className="w-4 h-4 text-lsc-dark dark:text-lsc-cream group-hover:text-lsc-orange" />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="font-medium text-lsc-dark dark:text-lsc-cream text-sm">
                                    {template.name}
                                  </p>
                                  <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1 line-clamp-2">
                                    {template.description}
                                  </p>
                                </div>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Permissions Grid */}
                      <div className="bg-white dark:bg-earth-800 rounded-2xl border border-lsc-200 dark:border-lsc-700 overflow-hidden shadow-sm">
                        <div className="bg-lsc-cream dark:bg-earth-700 px-6 py-4 border-b border-lsc-200 dark:border-lsc-700">
                          <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
                            <Key className="w-5 h-5" />
                            Permissions
                          </h3>
                        </div>

                        <div className="divide-y divide-lsc-200 dark:divide-lsc-700">
                          {permissionsByCategory.length === 0 ? (
                            <div className="p-8 text-center">
                              <Key className="w-12 h-12 text-lsc-dark/40 dark:text-lsc-cream/40 mx-auto mb-4" />
                              <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
                                No permissions available
                              </p>
                            </div>
                          ) : (
                            permissionsByCategory.map(({ category, permissions: categoryPermissions }) => (
                              <div key={category}>
                                <div className="bg-lsc-cream/50 dark:bg-earth-700/50 px-6 py-3 border-b border-lsc-200 dark:border-lsc-700">
                                  <h4 className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream uppercase tracking-wide">
                                    {category.replace(/_/g, ' ')}
                                  </h4>
                                </div>
                                <div className="divide-y divide-lsc-200 dark:divide-lsc-700">
                                  {categoryPermissions.map((permission) => {
                                    const hasPermission = selectedRole.permissions.some(
                                      (p) => p.id === permission.id
                                    )
                                    const isChanging =
                                      permissionChanging?.roleId === selectedRole.id &&
                                      permissionChanging?.permissionId === permission.id

                                    return (
                                      <div
                                        key={permission.id}
                                        className={`px-6 py-4 flex items-start gap-4 transition-colors ${
                                          hasPermission
                                            ? 'bg-green-50 dark:bg-green-900/10'
                                            : 'hover:bg-lsc-cream/30 dark:hover:bg-earth-700/50'
                                        }`}
                                      >
                                        <button
                                          onClick={() =>
                                            handlePermissionToggle(
                                              selectedRole.id,
                                              permission.id,
                                              hasPermission
                                            )
                                          }
                                          disabled={isChanging}
                                          className={`mt-1 w-6 h-6 rounded border-2 flex items-center justify-center flex-shrink-0 transition-colors ${
                                            hasPermission
                                              ? 'bg-green-600 dark:bg-green-500 border-green-600 dark:border-green-500'
                                              : 'border-lsc-200 dark:border-lsc-700 hover:border-lsc-orange'
                                          } ${isChanging ? 'opacity-50 cursor-not-allowed' : ''}`}
                                          title={
                                            hasPermission
                                              ? `Remove ${permission.name} permission`
                                              : `Add ${permission.name} permission`
                                          }
                                          aria-label={
                                            hasPermission
                                              ? `Remove ${permission.name} permission`
                                              : `Add ${permission.name} permission`
                                          }
                                        >
                                          {isChanging ? (
                                            <Loader2 className="w-4 h-4 text-white motion-safe:animate-spin" />
                                          ) : hasPermission ? (
                                            <Check className="w-4 h-4 text-white" />
                                          ) : null}
                                        </button>
                                        <div className="flex-1 min-w-0">
                                          <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                                            {permission.name}
                                          </p>
                                          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                                            {permission.description}
                                          </p>
                                          <div className="mt-2">
                                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-lsc-orange/10 dark:bg-lsc-orange/20 text-lsc-orange">
                                              {permission.code}
                                            </span>
                                          </div>
                                        </div>
                                      </div>
                                    )
                                  })}
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Template Application Modal */}
            {showTemplateModal && selectedRole && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
                <div className="bg-white dark:bg-earth-800 rounded-2xl border border-lsc-200 dark:border-lsc-700 shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
                  <div className="p-6 border-b border-lsc-200 dark:border-lsc-700 sticky top-0 bg-white dark:bg-earth-800">
                    <div className="flex items-center justify-between">
                      <h2 className="text-xl font-bold text-lsc-dark dark:text-lsc-cream">
                        Apply Template
                      </h2>
                      <button
                        onClick={() => setShowTemplateModal(null)}
                        className="text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream transition-colors"
                        aria-label="Close modal"
                      >
                        <X className="w-6 h-6" />
                      </button>
                    </div>
                  </div>

                  <div className="p-6 space-y-4">
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                      Select a template to apply to <span className="font-semibold">{selectedRole.name}</span>. This will replace all current permissions with the template's permissions.
                    </p>

                    <div className="space-y-2 max-h-[calc(90vh-300px)] overflow-y-auto">
                      {PERMISSION_TEMPLATES.map((template) => (
                        <button
                          key={template.name}
                          onClick={() => handleApplyTemplate(selectedRole.id, template)}
                          disabled={applyingTemplate}
                          className="w-full text-left p-4 border border-lsc-200 dark:border-lsc-700 hover:border-lsc-orange hover:bg-lsc-orange/5 dark:hover:bg-lsc-orange/10 rounded-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed group"
                        >
                          <div className="flex items-start gap-3">
                            {applyingTemplate ? (
                              <Loader2 className="w-5 h-5 text-lsc-orange motion-safe:animate-spin flex-shrink-0 mt-0.5" />
                            ) : (
                              <Layers className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70 group-hover:text-lsc-orange flex-shrink-0 mt-0.5 transition-colors" />
                            )}
                            <div className="min-w-0 flex-1">
                              <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                                {template.name}
                              </p>
                              <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                                {template.description}
                              </p>
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Modals */}
        <AddUserModal
          isOpen={showAddModal}
          onClose={() => setShowAddModal(false)}
          onSuccess={handleUserAdded}
        />

        <AddRoleModal
          isOpen={showAddRoleModal}
          onClose={() => setShowAddRoleModal(false)}
          onSuccess={() => {
            fetchRolesAndPermissions()
          }}
        />

        {editingRole && (
          <EditRoleModal
            role={editingRole}
            isOpen={true}
            onClose={() => setEditingRole(null)}
            onSuccess={() => {
              setEditingRole(null)
              fetchRolesAndPermissions()
            }}
          />
        )}

        {editingUser && (
          <EditUserModal
            user={editingUser}
            onClose={() => setEditingUser(null)}
            onSuccess={handleUserUpdated}
          />
        )}

        {deleteConfirm && (
          <ConfirmDialog
            isOpen={true}
            title="Delete User Account"
            message={`Permanently delete ${deleteConfirm.userName}'s account? This will remove their library card, reading history, current holds, and all checkout records. This action cannot be undone.`}
            confirmText="Delete"
            confirmVariant="danger"
            onConfirm={handleDeleteUser}
            onCancel={() => setDeleteConfirm(null)}
          />
        )}

        {lockConfirm && (
          <ConfirmDialog
            isOpen={true}
            title={lockConfirm.isLocking ? 'Lock Account' : 'Unlock Account'}
            message={lockConfirm.isLocking
              ? `Lock ${lockConfirm.userName}'s account? They will not be able to log in, check out items, or place holds until unlocked. Their current checkouts will not be affected.`
              : `Unlock ${lockConfirm.userName}'s account? They will be able to log in and use library services again.`}
            confirmText={lockConfirm.isLocking ? 'Lock' : 'Unlock'}
            confirmVariant={lockConfirm.isLocking ? 'warning' : 'success'}
            onConfirm={handleLockToggle}
            onCancel={() => setLockConfirm(null)}
          />
        )}

        {passwordResetConfirm && (
          <ConfirmDialog
            isOpen={true}
            title="Send Password Reset"
            message={`Send a password reset link to ${passwordResetConfirm.userName} (${passwordResetConfirm.userEmail})? They will receive an email with instructions to reset their password. The link will expire in 24 hours.`}
            confirmText="Send Reset Link"
            confirmVariant="primary"
            onConfirm={handlePasswordReset}
            onCancel={() => setPasswordResetConfirm(null)}
          />
        )}
      </div>
    </div>
  )
}
