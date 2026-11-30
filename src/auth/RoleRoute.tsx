import { Navigate, Outlet } from 'react-router-dom'
import type { Role } from '../types'
import { useAuth } from './auth-context'

export function RoleRoute({ allow }: { allow: Role[] }) {
  const { user } = useAuth()

  if (!user || !allow.includes(user.role)) return <Navigate to="/" replace />
  return <Outlet />
}