import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { useSession } from '../auth/useSession'
import { menuFor, roleNames } from '../navigation'

const linkTone = (isActive: boolean) =>
  isActive ? 'bg-forest-100 text-forest-800' : 'text-slate-600 hover:bg-slate-100'

export default function AppShell() {
  const { user, logout } = useSession()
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

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-xl px-3 py-2 text-sm font-medium transition ${linkTone(isActive)}`
  const mobileLinkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-xl px-2 py-2 text-sm font-medium transition ${linkTone(isActive)}`

  return (
    <div className="min-h-screen overflow-x-hidden bg-sand-50 md:flex">
      <aside className="hidden w-60 shrink-0 border-r border-slate-200 bg-white p-4 md:block">
        <p className="mb-6 px-3 text-sm font-semibold uppercase tracking-[0.2em] text-forest-700">Habitat</p>
        <nav aria-label="Menu principal" className="flex flex-col gap-1">
          <NavLink className={linkClass} end to="/">Início</NavLink>
          {menu.map((item) => (
            <NavLink className={linkClass} key={item.key} to={item.path}>{item.label}</NavLink>
          ))}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3">
          <Link className="text-sm font-semibold uppercase tracking-[0.2em] text-forest-700 md:hidden" to="/">Habitat</Link>
          <div className="ml-auto flex min-w-0 items-center gap-3">
            <div className="min-w-0 text-right">
              <p className="truncate text-sm font-medium text-slate-900">{user.name}</p>
              <p className="truncate text-xs text-slate-500">{roleNames[user.role]}</p>
            </div>
            <button className="button-secondary shrink-0" disabled={isSigningOut} onClick={handleLogout} type="button">
              {isSigningOut ? 'Saindo...' : 'Sair'}
            </button>
          </div>
        </header>
        {error && <p className="bg-red-50 px-4 py-2 text-sm text-red-700" role="alert">{error}</p>}
        <main className="min-w-0 flex-1 p-4 pb-24 md:p-8 md:pb-8">
          <Outlet />
        </main>
      </div>

      <nav aria-label="Menu principal (celular)" className="fixed inset-x-0 bottom-0 z-10 flex justify-around border-t border-slate-200 bg-white px-1 py-1 md:hidden">
        {menu.map((item) => (
          <NavLink className={mobileLinkClass} key={item.key} to={item.path}>{item.label}</NavLink>
        ))}
      </nav>
    </div>
  )
}
