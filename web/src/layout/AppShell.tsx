import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useSession } from '../auth/useSession'
import { BrandMark } from '../components/BrandMark'
import { Icon, Spinner } from '../components/Icon'
import { menuFor, roleNames, type Section } from '../navigation'

const home: Pick<Section, 'label' | 'path' | 'icon'> = { label: 'Início', path: '/', icon: 'home' }

function initials(name: string) {
  const parts = name.trim().split(/\s+/)
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase()
}

// Menu lateral (PC): fundo verde profundo, item ativo "encaixa" no conteúdo com fundo claro.
const sideLinkClass = ({ isActive }: { isActive: boolean }) =>
  `flex min-h-11 items-center gap-3 rounded-control px-3 py-2 text-sm font-medium transition focus-visible:outline-white ${
    isActive ? 'bg-canvas text-brand-800 shadow-soft' : 'text-brand-100 hover:bg-brand-700 hover:text-white'
  }`

// Menu inferior (celular): ícone sobre o rótulo, alvo >= 44px, ativo em pílula verde clara.
const bottomLinkClass = ({ isActive }: { isActive: boolean }) =>
  `flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-control px-1 py-1.5 text-xs font-medium transition ${
    isActive ? 'bg-brand-100 text-brand-800' : 'text-ink-500 hover:bg-ink-50'
  }`

export default function AppShell() {
  const { user, logout } = useSession()
  const location = useLocation()
  const [error, setError] = useState<string | null>(null)
  const [isSigningOut, setIsSigningOut] = useState(false)

  if (!user) return null
  const menu = menuFor(user.role)

  async function handleLogout() {
    setError(null)
    setIsSigningOut(true)
    try {
      await logout()
    } catch (requestError) {
      setError(requestError instanceof Error
        ? requestError.message
        : 'Não foi possível encerrar a sessão. Tente novamente.')
      setIsSigningOut(false)
    }
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-canvas md:flex">
      <aside className="hidden w-64 shrink-0 flex-col bg-brand-800 px-4 py-6 md:flex">
        <div className="mb-8 px-2"><BrandMark tone="dark" /></div>
        <nav aria-label="Menu principal" className="flex flex-col gap-1">
          {[home, ...menu].map((item) => (
            <NavLink className={sideLinkClass} end={item.path === '/'} key={item.path} to={item.path}>
              <Icon name={item.icon} className="h-5 w-5 shrink-0" />
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-ink-100 bg-canvas/95 px-4 py-2.5 backdrop-blur md:px-8">
          <Link aria-label="Habitat" className="inline-flex min-h-11 items-center rounded-control md:hidden" to="/">
            <BrandMark />
          </Link>
          <div className="ml-auto flex min-w-0 items-center gap-3">
            <div className="min-w-0 text-right">
              <p className="truncate text-sm font-semibold text-ink-900">{user.name}</p>
              <p className="truncate text-xs text-ink-500">{roleNames[user.role]}</p>
            </div>
            <span aria-hidden="true" className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-800 sm:flex">
              {initials(user.name)}
            </span>
            <button className="button-secondary shrink-0" disabled={isSigningOut} onClick={handleLogout} type="button">
              {isSigningOut ? <Spinner /> : <Icon name="logout" className="h-4 w-4" />}
              {isSigningOut ? 'Saindo...' : 'Sair'}
            </button>
          </div>
        </header>
        {error && <p className="alert-error mx-4 mt-3 md:mx-8" role="alert">{error}</p>}
        <main className="mx-auto w-full min-w-0 max-w-5xl flex-1 px-4 pb-28 pt-6 md:px-8 md:pb-10 md:pt-8">
          {/* key por rota: transição curta de entrada ao trocar de seção */}
          <div className="motion-safe:animate-enter" key={location.pathname}>
            <Outlet />
          </div>
        </main>
      </div>

      <nav
        aria-label="Menu principal (celular)"
        className="fixed inset-x-0 bottom-0 z-10 flex gap-1 border-t border-ink-100 bg-white px-2 pb-[max(0.375rem,env(safe-area-inset-bottom))] pt-1.5 shadow-lift md:hidden"
      >
        {menu.map((item) => (
          <NavLink className={bottomLinkClass} key={item.key} to={item.path}>
            <Icon name={item.icon} className="h-5 w-5" />
            <span className="max-w-full truncate">{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
