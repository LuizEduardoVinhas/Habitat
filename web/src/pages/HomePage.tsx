import { Link } from 'react-router-dom'
import { useSession } from '../auth/useSession'
import { Icon } from '../components/Icon'
import { areaToneStyles, menuFor, roleNames } from '../navigation'

export default function HomePage() {
  const { user } = useSession()
  if (!user) return null

  return (
    <section className="space-y-6">
      <div className="relative overflow-hidden rounded-2xl border border-boutique-text/10 bg-white shadow-soft">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-repeat opacity-[0.07]"
          style={{ backgroundImage: "url('/img/mangrove-pattern.webp')", backgroundSize: '360px' }}
        />
        <div className="relative flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-7">
          <div className="min-w-0">
            <span className="inline-flex rounded-full bg-botanic-soft px-3 py-1 text-xs font-semibold text-nature-botanic">
              {roleNames[user.role]}
            </span>
            <h1 className="mt-3 text-2xl font-semibold text-boutique-text sm:text-3xl">Olá, {user.name}</h1>
            <p className="mt-1.5 text-sm text-boutique-text/75">Escolha uma seção para continuar seu dia no Habitat.</p>
          </div>
          <img
            alt=""
            aria-hidden="true"
            className="hidden h-28 w-28 shrink-0 rounded-xl bg-boutique-bg object-contain sm:block"
            height={112}
            src="/img/persona-welcome.webp"
            width={112}
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {menuFor(user.role).map((item) => {
          const tone = areaToneStyles[item.tone]
          return (
            <Link
              className={`card group flex min-h-11 min-w-0 items-start gap-4 p-5 transition hover:-translate-y-0.5 hover:shadow-lift ${tone.border}`}
              key={item.key}
              to={item.path}
            >
              <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tone.badge}`}>
                <Icon name={item.icon} className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <h2 className="text-lg font-semibold text-boutique-text">{item.label}</h2>
                <p className="mt-1 text-sm text-boutique-text/75">{item.description}</p>
              </span>
              <Icon
                name="arrowRight"
                className="mt-1 h-4 w-4 shrink-0 text-boutique-text/45 transition group-hover:translate-x-0.5 group-hover:text-nature-botanic"
              />
            </Link>
          )
        })}
      </div>
    </section>
  )
}
