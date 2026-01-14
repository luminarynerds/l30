import React from 'react'
import { useAuth } from '../contexts/AuthContext'
import { Shield } from 'lucide-react'

export default function AdminUsersPage(): React.ReactElement {
  const { user: currentUser } = useAuth()

  // Check admin access
  if (!currentUser || !['ADMIN', 'SUPER_ADMIN'].includes(currentUser.role)) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-lsc-cream via-lsc-cream to-earth-50 py-20">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <Shield className="w-16 h-16 text-lsc-dark/70 mx-auto mb-4" />
          <h1 className="text-3xl font-bold text-lsc-dark">Access Denied</h1>
          <p className="text-lsc-dark/70 mt-2">Admin access required</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-lsc-cream via-lsc-cream to-earth-50 py-20">
      <div className="max-w-4xl mx-auto px-4 text-center">
        <h1 className="text-3xl font-bold text-lsc-dark">Admin Users Page</h1>
        <p className="text-lsc-dark/70 mt-2">User management coming soon</p>
      </div>
    </div>
  )
}
