import React, { useState, useEffect, useCallback } from 'react'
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
} from 'lucide-react'
import toast from 'react-hot-toast'
import {
  searchUsers,
  deleteUser,
  lockUser,
  unlockUser,
  type AdminUser,
} from '../services/staff-api'
import AddUserModal from '../components/AddUserModal'
import EditUserModal from '../components/EditUserModal'
import ConfirmDialog from '../components/ConfirmDialog'

const PER_PAGE = 20

export default function AdminUsersPage(): React.ReactElement {
  const { user: currentUser, token } = useAuth()
  const [users, setUsers] = useState<AdminUser[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [totalUsers, setTotalUsers] = useState(0)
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
    async (page = 1, query = '') => {
      if (!token) return

      try {
        setLoading(true)
        setError(null)
        const result = await searchUsers(token, query || undefined, page, PER_PAGE)
        setUsers(result.users)
        setTotalUsers(result.total)
        setCurrentPage(result.page)
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to fetch users'
        setError(message)
        toast.error(message)
      } finally {
        setLoading(false)
      }
    },
    [token]
  )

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
    if (currentPage * PER_PAGE < totalUsers) {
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
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to delete user'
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
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to update user'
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

  const totalPages = Math.ceil(totalUsers / PER_PAGE)
  const hasNextPage = currentPage < totalPages
  const hasPrevPage = currentPage > 1

  return (
    <div className="min-h-screen bg-gradient-to-b from-lsc-cream via-lsc-cream to-earth-50 dark:from-earth-900 dark:via-earth-900 dark:to-lsc-dark py-8 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-lsc-dark dark:text-lsc-cream mb-2">
            User Management
          </h1>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
            Manage system users, roles, and access permissions
          </p>
        </div>

        {/* Top Controls */}
        <div className="flex flex-col sm:flex-row gap-4 mb-8">
          {/* Search */}
          <div className="flex-1 relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-lsc-dark/50 dark:text-lsc-cream/50" />
            <input
              type="text"
              placeholder="Search by email or name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-3 rounded-2xl border border-lsc-200 dark:border-lsc-700 bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream placeholder-lsc-dark/50 dark:placeholder-lsc-cream/50 focus:outline-none focus:ring-2 focus:ring-lsc-orange"
            />
          </div>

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
          <div className="text-center py-16 bg-white dark:bg-earth-800 rounded-2xl border border-lsc-200 dark:border-lsc-700">
            <Shield className="w-16 h-16 text-lsc-dark/30 dark:text-lsc-cream/30 mx-auto mb-4" />
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
              {searchQuery ? 'No users found matching your search' : 'No users yet'}
            </p>
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="text-lsc-orange hover:text-lsc-orange/90 font-medium"
              >
                Clear search
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Table Container */}
            <div className="bg-white dark:bg-earth-800 rounded-2xl border border-lsc-200 dark:border-lsc-700 overflow-hidden shadow-sm">
              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-lsc-cream/50 dark:bg-earth-700 border-b border-lsc-200 dark:border-lsc-700">
                      <th className="px-6 py-4 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                        Email
                      </th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                        Name
                      </th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                        Role
                      </th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                        Status
                      </th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                        Created
                      </th>
                      <th className="px-6 py-4 text-right text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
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
                        <td className="px-6 py-4 text-sm text-lsc-dark dark:text-lsc-cream font-medium">
                          {user.email}
                        </td>
                        <td className="px-6 py-4 text-sm text-lsc-dark dark:text-lsc-cream">
                          {user.first_name || user.last_name
                            ? `${user.first_name || ''} ${user.last_name || ''}`.trim()
                            : '-'}
                        </td>
                        <td className="px-6 py-4 text-sm">
                          <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-lsc-orange/20 text-lsc-orange">
                            {user.role}
                          </span>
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
                              title="Edit user"
                            >
                              <Edit className="w-5 h-5" />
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
                              title={
                                user.is_locked ? 'Unlock account' : 'Lock account'
                              }
                            >
                              {user.is_locked ? (
                                <Unlock className="w-5 h-5" />
                              ) : (
                                <Lock className="w-5 h-5" />
                              )}
                            </button>
                            <button
                              onClick={() =>
                                setDeleteConfirm({
                                  userId: user.id,
                                  userName: `${user.first_name} ${user.last_name}`.trim() || user.email,
                                })
                              }
                              className="p-2 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-lg transition-colors text-red-600 dark:text-red-400"
                              title="Delete user"
                            >
                              <Trash2 className="w-5 h-5" />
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
                    <div className="flex justify-between items-start gap-2">
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-lsc-dark dark:text-lsc-cream truncate">
                          {user.email}
                        </p>
                        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 truncate">
                          {user.first_name || user.last_name
                            ? `${user.first_name || ''} ${user.last_name || ''}`.trim()
                            : '-'}
                        </p>
                      </div>
                      <span className="inline-block px-2 py-1 rounded text-xs font-semibold bg-lsc-orange/20 text-lsc-orange whitespace-nowrap">
                        {user.role}
                      </span>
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

                    <div className="flex gap-2 pt-2 border-t border-lsc-200 dark:border-lsc-700">
                      <button
                        onClick={() => setEditingUser(user)}
                        className="flex-1 px-3 py-2 hover:bg-lsc-orange/20 rounded-lg transition-colors text-lsc-orange text-sm font-medium flex items-center justify-center gap-2"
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
                        className={`flex-1 px-3 py-2 rounded-lg transition-colors text-sm font-medium flex items-center justify-center gap-2 ${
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
                          setDeleteConfirm({
                            userId: user.id,
                            userName: `${user.first_name} ${user.last_name}`.trim() || user.email,
                          })
                        }
                        className="flex-1 px-3 py-2 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-lg transition-colors text-red-600 dark:text-red-400 text-sm font-medium flex items-center justify-center gap-2"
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
                Showing {(currentPage - 1) * PER_PAGE + 1} to{' '}
                {Math.min(currentPage * PER_PAGE, totalUsers)} of {totalUsers} users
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
      </div>

      {/* Modals */}
      <AddUserModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSuccess={handleUserAdded}
      />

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
    </div>
  )
}
