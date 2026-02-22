import type { ReactElement, ReactNode } from 'react'
import RequireAuth from '../components/RequireAuth'
import RequireFeature from '../components/RequireFeature'

export function withAuth(element: ReactElement, requiredRoles?: string[]): ReactElement {
  return <RequireAuth requiredRoles={requiredRoles}>{element}</RequireAuth>
}

export function withFeature(feature: string, element: ReactNode): ReactElement {
  return <RequireFeature feature={feature}>{element}</RequireFeature>
}
