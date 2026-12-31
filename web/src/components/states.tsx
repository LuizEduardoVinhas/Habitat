import type { ReactNode } from 'react'
import { Icon, Spinner, type IconName } from './Icon'

export type PersonaVariant = 'welcome' | 'reading' | 'thinking' | 'celebrate'

const personaImages: Record<PersonaVariant, string> = {
  welcome: '/img/persona-welcome.webp',
  reading: '/img/persona-reading.webp',
  thinking: '/img/persona-thinking.webp',
  celebrate: '/img/persona-celebrate.webp',
}

// Estados padronizados: toda tela usa estes três, nenhum estado inventado na hora.

export function LoadingState({ message = 'Carregando...' }: { message?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 px-4 py-10 text-sm text-boutique-text/75" role="status">
      <Spinner className="h-4 w-4 text-nature-botanic" />
      {message}
    </div>
  )
}

export function ErrorState({ message, onRetry }: { message: string, onRetry: () => void }) {
  return (
    <div className="card flex flex-col items-center px-6 py-10 text-center" role="alert">
      <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-danger-soft text-danger-ink">
        <Icon name="alert" className="h-6 w-6" />
      </span>
      <p className="font-display font-semibold text-boutique-text">Algo não saiu como esperado</p>
      <p className="mt-1 max-w-md text-sm text-boutique-text/75">{message}</p>
      <button className="btn-green mt-5" onClick={onRetry} type="button">
        <Icon name="refresh" className="h-4 w-4" />
        Tentar novamente
      </button>
    </div>
  )
}

export function EmptyState({
  message,
  title,
  icon,
  persona = 'welcome',
  children,
}: {
  message: string
  title?: string
  icon?: IconName
  persona?: PersonaVariant | null
  children?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-nature-botanic/25 bg-boutique-bg px-6 py-10 text-center">
      {persona ? (
        <img
          alt=""
          aria-hidden="true"
          className="mb-4 h-32 w-32 rounded-xl object-contain"
          height={128}
          src={personaImages[persona]}
          width={128}
        />
      ) : (
        icon && (
          <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-botanic-soft text-nature-botanic">
            <Icon name={icon} className="h-6 w-6" />
          </span>
        )
      )}
      {title && <p className="font-display text-lg font-semibold text-boutique-text">{title}</p>}
      <p className="mt-1 max-w-md text-sm text-boutique-text/75">{message}</p>
      {children && <div className="mt-5">{children}</div>}
    </div>
  )
}
