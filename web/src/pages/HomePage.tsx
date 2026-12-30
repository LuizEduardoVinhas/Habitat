import { Link } from 'react-router-dom'
import { useSession } from '../auth/useSession'
import { menuFor, roleNames } from '../navigation'

export default function HomePage() {
  const { user } = useSession()
  if (!user) return null

  return (
    <section>
      <p className="text-sm font-medium text-forest-700">{roleNames[user.role]}</p>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">Olá, {user.name}</h1>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {menuFor(user.role).map((item) => (
          <Link className="block min-w-0 rounded-2xl bg-white p-5 shadow-card transition hover:bg-forest-100" key={item.key} to={item.path}>
            <h2 className="text-lg font-semibold text-slate-900">{item.label}</h2>
            <p className="mt-1 text-sm text-slate-600">{item.description}</p>
          </Link>
        ))}
      </div>
    </section>
  )
}
