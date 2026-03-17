import React, { useState } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import {
  Shield,
  Users,
  Key,
} from 'lucide-react'
import AddUserModal from '../../components/AddUserModal'
import EditUserModal from '../../components/EditUserModal'
import AddRoleModal from '../../components/AddRoleModal'
import EditRoleModal from '../../components/EditRoleModal'
import ConfirmDialog from '../../components/ConfirmDialog'
import { useUsersAdmin } from './useUsersAdmin'
import { useRolesPermissions } from './useRolesPermissions'
import UsersTab from './UsersTab'
import RolesPermissionsTab from './RolesPermissionsTab'

// Tab types
type AdminTab = 'users' | 'roles'

export default function AdminUsersPage(): React.ReactElement {
  const { user: currentUser } = useAuth()

  // Active tab state
  const [activeTab, setActiveTab] = useState<AdminTab>('users')

  // Hooks
  const usersAdmin = useUsersAdmin()
  const rolesPermissions = useRolesPermissions(activeTab)

  // Check admin access
  if (!currentUser || !['ADMIN', 'SUPER_ADMIN'].includes(currentUser.role)) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-brand-cream via-brand-cream to-earth-50 dark:from-earth-900 dark:via-earth-900 dark:to-brand-dark py-20">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <Shield className="w-16 h-16 text-brand-dark/70 dark:text-brand-cream/70 mx-auto mb-4" />
          <h1 className="text-3xl font-bold text-brand-dark dark:text-brand-cream">
            Staff-Only Area
          </h1>
          <p className="text-brand-dark/70 dark:text-brand-cream/70 mt-2">
            Admin access required
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-brand-cream via-brand-cream to-earth-50 dark:from-earth-900 dark:via-earth-900 dark:to-brand-dark py-8 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-4xl font-bold text-brand-dark dark:text-brand-cream mb-2">
            User Management
          </h1>
          <p className="text-brand-dark/70 dark:text-brand-cream/70">
            Manage system users, roles, and access permissions
          </p>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-6 bg-white dark:bg-earth-800 rounded-xl p-1.5 border border-earth-200 dark:border-earth-700 w-fit">
          <button
            onClick={() => setActiveTab('users')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-medium transition-all duration-200 ${
              activeTab === 'users'
                ? 'bg-brand-accent text-white shadow-md'
                : 'text-brand-dark/70 dark:text-brand-cream/70 hover:bg-brand-cream/50 dark:hover:bg-earth-700'
            }`}
          >
            <Users className="w-4 h-4" />
            Users
          </button>
          <button
            onClick={() => setActiveTab('roles')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-medium transition-all duration-200 ${
              activeTab === 'roles'
                ? 'bg-brand-accent text-white shadow-md'
                : 'text-brand-dark/70 dark:text-brand-cream/70 hover:bg-brand-cream/50 dark:hover:bg-earth-700'
            }`}
          >
            <Key className="w-4 h-4" />
            Roles & Permissions
          </button>
        </div>

        {/* Users Tab Content */}
        {activeTab === 'users' && (
          <UsersTab usersAdmin={usersAdmin} />
        )}

        {/* Roles & Permissions Tab Content */}
        {activeTab === 'roles' && (
          <RolesPermissionsTab rolesPermissions={rolesPermissions} />
        )}

        {/* Modals */}
        <AddUserModal
          isOpen={usersAdmin.showAddModal}
          onClose={() => usersAdmin.setShowAddModal(false)}
          onSuccess={usersAdmin.handleUserAdded}
        />

        <AddRoleModal
          isOpen={rolesPermissions.showAddRoleModal}
          onClose={() => rolesPermissions.setShowAddRoleModal(false)}
          onSuccess={rolesPermissions.handleRoleAdded}
        />

        {rolesPermissions.editingRole && (
          <EditRoleModal
            role={rolesPermissions.editingRole}
            isOpen={true}
            onClose={() => rolesPermissions.setEditingRole(null)}
            onSuccess={rolesPermissions.handleRoleUpdated}
          />
        )}

        {usersAdmin.editingUser && (
          <EditUserModal
            user={usersAdmin.editingUser}
            onClose={() => usersAdmin.setEditingUser(null)}
            onSuccess={usersAdmin.handleUserUpdated}
          />
        )}

        {usersAdmin.deleteConfirm && (
          <ConfirmDialog
            isOpen={true}
            title="Delete User Account"
            message={`Permanently delete ${usersAdmin.deleteConfirm.userName}'s account? This will remove their library card, reading history, current holds, and all checkout records. This action cannot be undone.`}
            confirmText="Delete"
            confirmVariant="danger"
            onConfirm={usersAdmin.handleDeleteUser}
            onCancel={() => usersAdmin.setDeleteConfirm(null)}
          />
        )}

        {usersAdmin.lockConfirm && (
          <ConfirmDialog
            isOpen={true}
            title={usersAdmin.lockConfirm.isLocking ? 'Lock Account' : 'Unlock Account'}
            message={usersAdmin.lockConfirm.isLocking
              ? `Lock ${usersAdmin.lockConfirm.userName}'s account? They will not be able to log in, check out items, or place holds until unlocked. Their current checkouts will not be affected.`
              : `Unlock ${usersAdmin.lockConfirm.userName}'s account? They will be able to log in and use library services again.`}
            confirmText={usersAdmin.lockConfirm.isLocking ? 'Lock' : 'Unlock'}
            confirmVariant={usersAdmin.lockConfirm.isLocking ? 'warning' : 'success'}
            onConfirm={usersAdmin.handleLockToggle}
            onCancel={() => usersAdmin.setLockConfirm(null)}
          />
        )}

        {usersAdmin.passwordResetConfirm && (
          <ConfirmDialog
            isOpen={true}
            title="Send Password Reset"
            message={`Send a password reset link to ${usersAdmin.passwordResetConfirm.userName} (${usersAdmin.passwordResetConfirm.userEmail})? They will receive an email with instructions to reset their password. The link will expire in 24 hours.`}
            confirmText="Send Reset Link"
            confirmVariant="primary"
            onConfirm={usersAdmin.handlePasswordReset}
            onCancel={() => usersAdmin.setPasswordResetConfirm(null)}
          />
        )}
      </div>
    </div>
  )
}
