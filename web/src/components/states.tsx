import type { ReactNode } from 'react'
import { Icon, Spinner, type IconName } from './Icon'

// Estados padronizados: toda tela usa estes três, nenhum estado inventado na hora.

export function LoadingState({ message = 'Carregando...' }: { message?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 px-4 py-10 text-sm text-ink-500" role="status">
      <Spinner className="h-4 w-4 text-brand-600" />
      {message}
    </div>
  )
}

export function ErrorState({ message, onRetry }: { message: string, onRetry: () => void }) {
  return (
    <div className="card flex flex-col items-center px-6 py-10 text-center" role="alert">
      <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-danger-50 text-danger-600">
        <Icon name="alert" className="h-6 w-6" />
      </span>
      <p className="font-medium text-ink-900">Algo não saiu como esperado</p>
      <p className="mt-1 max-w-md text-sm text-ink-500">{message}</p>
      <button className="button-primary mt-5" onClick={onRetry} type="button">
        <Icon name="refresh" className="h-4 w-4" />
        Tentar novamente
      </button>
    </div>
  )
}

export function EmptyState({
  message,
  title,
  icon = 'sprout',
  children,
}: { message: string, title?: string, icon?: IconName, children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-card border border-dashed border-brand-200 bg-brand-50 px-6 py-10 text-center">
      <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-white text-brand-700 shadow-soft">
        <Icon name={icon} className="h-6 w-6" />
      </span>
      {title && <p className="font-display text-lg font-semibold text-ink-900">{title}</p>}
      <p className="mt-1 max-w-md text-sm text-ink-700">{message}</p>
      {children}
    </div>
  )
}
