import { useState, type FormEvent } from 'react'
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from 'react-router-dom'
import { ApiRequestError } from './api/client'
import { SessionProvider } from './auth/SessionContext'
import { useSession } from './auth/useSession'
import { BrandMark } from './components/BrandMark'
import { Icon, Spinner } from './components/Icon'
import { ErrorState, LoadingState } from './components/states'
import AppShell from './layout/AppShell'
import HomePage from './pages/HomePage'
import SectionPage from './pages/SectionPage'
import AgendaPage from './pages/agenda/AgendaPage'
import { menuFor, sections } from './navigation'

function LoadingScreen() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-6">
      <LoadingState message="Verificando sua sessão..." />
    </main>
  )
}

function SessionErrorScreen() {
  const { error, retry } = useSession()

  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-6">
      <div className="w-full max-w-md">
        <ErrorState
          message={error ?? 'Não foi possível verificar sua sessão.'}
          onRetry={() => void retry()}
        />
      </div>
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
  return <AppShell />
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
    <main className="flex min-h-screen items-center justify-center bg-canvas px-5 py-10">
      <section className="w-full max-w-md motion-safe:animate-enter">
        <div className="mb-8 text-center">
          <div className="mb-5 flex justify-center">
            <BrandMark size="lg" />
          </div>
          <h1 className="text-3xl font-semibold text-ink-900">Que bom ter você aqui</h1>
          <p className="mt-2 text-sm text-ink-500">Entre para continuar sua jornada de aprendizagem.</p>
        </div>

        <form className="card space-y-5 border border-ink-100 p-7 sm:p-9" onSubmit={handleSubmit}>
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
            <p className="alert-error" role="alert">
              <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </p>
          )}
          <button className="button-primary w-full" disabled={isSubmitting} type="submit">
            {isSubmitting && <Spinner />}
            {isSubmitting ? 'Entrando...' : 'Entrar'}
          </button>
          {isSubmitting && (
            <p className="text-center text-sm text-ink-500" role="status">Conectando à sua conta...</p>
          )}
        </form>

        <p className="mt-6 text-center text-xs text-ink-500">Acesso seguro para alunos, responsáveis e professora.</p>
      </section>
    </main>
  )
}

function RoleSection({ sectionKey }: { sectionKey: keyof typeof sections }) {
  const { user } = useSession()
  if (!user) return null
  if (!menuFor(user.role).some((item) => item.key === sectionKey)) return <Navigate to="/" replace />
  if (sectionKey === 'agenda') return <AgendaPage />
  return <SectionPage section={sections[sectionKey]} />
}

export default function App() {
  return (
    <BrowserRouter>
      <SessionProvider>
        <Routes>
          <Route path="/login" element={<LoginRoute />} />
          <Route element={<ProtectedRoute />}>
            <Route index element={<HomePage />} />
            {Object.values(sections).map((section) => (
              <Route key={section.key} path={section.path} element={<RoleSection sectionKey={section.key} />} />
            ))}
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </SessionProvider>
    </BrowserRouter>
  )
}
