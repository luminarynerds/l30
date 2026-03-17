import React from 'react'
import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'

interface RequireRoleProps {
  roles: string[]
  children: React.ReactNode
  redirectTo?: string
  message?: string
}

export function RequireRole({ roles, children, redirectTo = '/account', message = 'Access restricted' }: RequireRoleProps) {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (!authLoading && (!isAuthenticated || !user || !roles.includes(user.role))) {
      toast.error(message)
      navigate(redirectTo)
    }
  }, [authLoading, isAuthenticated, user, navigate, roles, redirectTo, message])

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent dark:text-brand-accent-light" />
      </div>
    )
  }

  if (!isAuthenticated || !user || !roles.includes(user.role)) {
    return null
  }

  return <>{children}</>
}
