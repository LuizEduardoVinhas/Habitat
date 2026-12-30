import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { ApiRequestError, apiRequest } from '../api/client'
import { SessionContext, type SessionContextValue, type SessionUser } from './session-context'

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null)
  const [status, setStatus] = useState<SessionContextValue['status']>('loading')
  const [error, setError] = useState<string | null>(null)

  const fetchSession = useCallback(async () => {
    try {
      const data = await apiRequest<{ user: SessionUser }>('/auth/me')
      return data.user
    } catch (requestError) {
      if (requestError instanceof ApiRequestError && requestError.status === 401) {
        return null
      }

      throw requestError
    }
  }, [])

  const syncSession = useCallback(async () => {
    try {
      setUser(await fetchSession())
      setError(null)
      setStatus('ready')
    } catch (requestError) {
      setError(requestError instanceof Error
        ? requestError.message
        : 'Não foi possível verificar sua sessão.')
      setStatus('error')
    }
  }, [fetchSession])

  const retry = useCallback(async () => {
    setStatus('loading')
    setError(null)
    await syncSession()
  }, [syncSession])

  useEffect(() => {
    let active = true
    void fetchSession()
      .then((sessionUser) => {
        if (!active) return
        setUser(sessionUser)
        setStatus('ready')
      })
      .catch((requestError: unknown) => {
        if (!active) return
        setError(requestError instanceof Error
          ? requestError.message
          : 'Não foi possível verificar sua sessão.')
        setStatus('error')
      })

    return () => {
      active = false
    }
  }, [fetchSession])

  const login = useCallback(async (email: string, password: string) => {
    const data = await apiRequest<{ user: SessionUser }>('/auth/login', {
      method: 'POST',
      body: { email, password },
    })
    setUser(data.user)
    setError(null)
    setStatus('ready')
  }, [])

  const logout = useCallback(async () => {
    await apiRequest<{ loggedOut: boolean }>('/auth/logout', { method: 'DELETE' })
    setUser(null)
    setError(null)
    setStatus('ready')
  }, [])

  const value = useMemo(
    () => ({ user, status, error, login, logout, retry }),
    [user, status, error, login, logout, retry],
  )

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}
