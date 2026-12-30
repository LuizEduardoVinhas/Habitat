import { useContext } from 'react'
import { SessionContext } from './session-context'

export type { UserRole } from './session-context'

export function useSession() {
  const context = useContext(SessionContext)
  if (!context) throw new Error('useSession precisa estar dentro de SessionProvider.')
  return context
}
