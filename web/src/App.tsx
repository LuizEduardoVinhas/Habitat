import { useState, type FormEvent } from 'react'
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from 'react-router-dom'
import { ApiRequestError } from './api/client'
import { SessionProvider } from './auth/SessionContext'
import { useSession, type UserRole } from './auth/useSession'

const roleNames: Record<UserRole, string> = {
  TEACHER: 'Professora',
  STUDENT: 'Aluno(a)',
  GUARDIAN: 'Responsável',
}

function LoadingScreen() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <p className="text-sm font-medium text-forest-700" role="status">
        Verificando sua sessão...
      </p>
    </main>
  )
}

function SessionErrorScreen() {
  const { error, retry } = useSession()

  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <section className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-card">
        <p className="mb-5 text-sm text-red-700" role="alert">{error}</p>
        <button className="button-primary" onClick={() => void retry()}>
          Tentar novamente
        </button>
      </section>
    </main>
  )
}

function LoginRoute() {
  const { user, status } = useSession()
  if (status === 'loading') return <LoadingScreen />
  if (status === 'error') return <SessionErrorScreen />
  if (user) return <Navigate to="/" replace />
  return <LoginPage />
}

function ProtectedRoute() {
  const { user, status } = useSession()
  if (status === 'loading') return <LoadingScreen />
  if (status === 'error') return <SessionErrorScreen />
  if (!user) return <Navigate to="/login" replace />
  return <HomePage />
}

function LoginPage() {
  const { login } = useSession()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setIsSubmitting(true)
    try {
      await login(email, password)
    } catch (requestError) {
      setError(requestError instanceof ApiRequestError
        ? requestError.message
        : 'Não foi possível entrar. Verifique a conexão e tente novamente.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-sand-50 px-5 py-10">
      <section className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-forest-700 text-2xl font-semibold text-white" aria-hidden="true">
            h
          </div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-forest-700">Habitat</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-900">Que bom ter você aqui</h1>
          <p className="mt-2 text-sm text-slate-600">Entre para continuar sua jornada de aprendizagem.</p>
        </div>

        <form className="space-y-5 rounded-3xl bg-white p-7 shadow-card sm:p-9" onSubmit={handleSubmit}>
          <div>
            <label className="field-label" htmlFor="email">E-mail</label>
            <input
              autoComplete="email"
              className="field-input"
              id="email"
              name="email"
              onChange={(event) => setEmail(event.target.value)}
              required
              type="email"
              value={email}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="password">Senha</label>
            <input
              autoComplete="current-password"
              className="field-input"
              id="password"
              name="password"
              onChange={(event) => setPassword(event.target.value)}
              required
              type="password"
              value={password}
            />
          </div>
          {error && (
            <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
              {error}
            </p>
          )}
          <button className="button-primary w-full" disabled={isSubmitting} type="submit">
            {isSubmitting ? 'Entrando...' : 'Entrar'}
          </button>
          {isSubmitting && (
            <p className="text-center text-sm text-slate-500" role="status">Conectando à sua conta...</p>
          )}
        </form>

        <p className="mt-6 text-center text-xs text-slate-500">Acesso seguro para alunos, responsáveis e professora.</p>
      </section>
    </main>
  )
}

function HomePage() {
  const { user, logout } = useSession()
  const [error, setError] = useState<string | null>(null)
  const [isSigningOut, setIsSigningOut] = useState(false)

  async function handleLogout() {
    setError(null)
    setIsSigningOut(true)
    try {
      await logout()
    } catch (requestError) {
      setError(requestError instanceof Error
        ? requestError.message
        : 'Não foi possível encerrar a sessão. Tente novamente.')
    } finally {
      setIsSigningOut(false)
    }
  }

  if (!user) return null

  return (
    <main className="flex min-h-screen items-center justify-center bg-sand-50 px-5 py-10">
      <section className="w-full max-w-xl rounded-3xl bg-white p-8 shadow-card sm:p-10">
        <div className="mb-10 flex items-center justify-between">
          <span className="text-sm font-semibold uppercase tracking-[0.2em] text-forest-700">Habitat</span>
          <button className="button-secondary" disabled={isSigningOut} onClick={handleLogout} type="button">
            {isSigningOut ? 'Saindo...' : 'Sair'}
          </button>
        </div>
        <p className="text-sm font-medium text-forest-700">Sessão ativa</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
          Olá, {user.name}
        </h1>
        <div className="mt-6 rounded-2xl bg-sand-50 p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Seu papel</p>
          <p className="mt-1 text-lg font-medium text-slate-900">{roleNames[user.role]}</p>
          <p className="mt-1 text-sm text-slate-600">{user.email}</p>
        </div>
        {error && <p className="mt-5 text-sm text-red-700" role="alert">{error}</p>}
      </section>
    </main>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <SessionProvider>
        <Routes>
          <Route path="/login" element={<LoginRoute />} />
          <Route path="/" element={<ProtectedRoute />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </SessionProvider>
    </BrowserRouter>
  )
}
