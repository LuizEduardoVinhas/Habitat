import { createContext } from 'react'

export type UserRole = 'TEACHER' | 'STUDENT' | 'GUARDIAN'

export interface SessionUser {
  id: string
  name: string
  email: string
  role: UserRole
}

export interface SessionContextValue {
  user: SessionUser | null
  status: 'loading' | 'ready' | 'error'
  error: string | null
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  retry: () => Promise<void>
}

export const SessionContext = createContext<SessionContextValue | null>(null)
