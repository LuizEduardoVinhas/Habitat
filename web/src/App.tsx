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
import GuardianDashboardPage from './pages/guardian/GuardianDashboardPage'
import MaterialsPage from './pages/materials/MaterialsPage'
import SubmissionsPage from './pages/submissions/SubmissionsPage'
import { menuFor, sections } from './navigation'

function LoadingScreen() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-boutique-bg px-6">
      <LoadingState message="Verificando sua sessão..." />
    </main>
  )
}

function SessionErrorScreen() {
  const { error, retry } = useSession()

  return (
    <main className="flex min-h-screen items-center justify-center bg-boutique-bg px-6">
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
    <main className="flex min-h-screen items-center justify-center bg-boutique-bg px-4 py-8 sm:px-6">
      <section className="w-full max-w-md overflow-hidden rounded-2xl border border-boutique-text/10 bg-white shadow-lift motion-safe:animate-enter md:grid md:max-w-4xl md:grid-cols-12">
        <div className="flex flex-col justify-between bg-boutique-bg md:col-span-5 md:border-r md:border-boutique-text/10">
          <img
            alt=""
            aria-hidden="true"
            className="h-28 w-full object-cover object-center md:h-40"
            src="/img/mangrove-banner.webp"
          />
          <div className="flex items-center justify-between gap-4 px-6 py-5 md:flex-1 md:flex-col md:items-start md:justify-between md:p-7">
            <div>
              <BrandMark />
              <p className="mt-3 text-sm text-boutique-text/75">
                Aulas acolhedoras e acompanhamento individual no seu ritmo.
              </p>
            </div>
            <img
              alt=""
              aria-hidden="true"
              className="h-20 w-20 shrink-0 rounded-xl object-contain md:mx-auto md:h-44 md:w-44"
              src="/img/persona-welcome.webp"
            />
          </div>
        </div>

        <div className="p-6 sm:p-8 md:col-span-7 md:p-10">
          <h1 className="text-2xl font-semibold text-boutique-text sm:text-3xl">Que bom ter você aqui</h1>
          <p className="mt-2 text-sm text-boutique-text/75">Entre para continuar sua jornada de aprendizagem.</p>

          <form className="mt-6 space-y-5" onSubmit={handleSubmit}>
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
            <button className="btn-green w-full" disabled={isSubmitting} type="submit">
              {isSubmitting && <Spinner />}
              {isSubmitting ? 'Entrando...' : 'Entrar'}
            </button>
            {isSubmitting && (
              <p className="text-center text-sm text-boutique-text/75" role="status">Conectando à sua conta...</p>
            )}
          </form>

          <p className="mt-6 text-center text-xs text-boutique-text/75 md:text-left">
            Acesso seguro para alunos, responsáveis e professora.
          </p>
        </div>
      </section>
    </main>
  )
}

function RoleSection({ sectionKey }: { sectionKey: keyof typeof sections }) {
  const { user } = useSession()
  if (!user) return null
  if (!menuFor(user.role).some((item) => item.key === sectionKey)) return <Navigate to="/" replace />
  if (sectionKey === 'agenda') return <AgendaPage />
  if (sectionKey === 'materiais') return <MaterialsPage />
  if (sectionKey === 'envios') return <SubmissionsPage />
  if (sectionKey === 'acompanhamento') return <GuardianDashboardPage />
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
            <Route path="/envios/:id" element={<RoleSection sectionKey="envios" />} />
            <Route path="/acompanhamento/:studentId" element={<RoleSection sectionKey="acompanhamento" />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </SessionProvider>
    </BrowserRouter>
  )
}
