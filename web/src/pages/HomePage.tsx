import { Link } from 'react-router-dom'
import { useSession } from '../auth/useSession'
import { Icon } from '../components/Icon'
import { menuFor, roleNames } from '../navigation'

export default function HomePage() {
  const { user } = useSession()
  if (!user) return null

  return (
    <section>
      <p className="text-sm font-semibold text-brand-700">{roleNames[user.role]}</p>
      <h1 className="mt-1 text-3xl font-semibold text-ink-900">Olá, {user.name}</h1>
      <p className="mt-2 text-sm text-ink-500">Escolha uma área para continuar.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {menuFor(user.role).map((item) => (
          <Link
            className="card group flex min-h-11 min-w-0 items-start gap-4 border border-ink-100 p-5 transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lift"
            key={item.key}
            to={item.path}
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-control bg-brand-50 text-brand-700 transition group-hover:bg-brand-100">
              <Icon name={item.icon} className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <h2 className="text-lg font-semibold text-ink-900">{item.label}</h2>
              <p className="mt-1 text-sm text-ink-500">{item.description}</p>
            </span>
            <Icon
              name="arrowRight"
              className="mt-1 h-4 w-4 shrink-0 text-ink-400 transition group-hover:translate-x-0.5 group-hover:text-brand-700"
            />
          </Link>
        ))}
      </div>
    </section>
  )
}
