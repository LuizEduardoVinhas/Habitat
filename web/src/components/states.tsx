import type { ReactNode } from 'react'

export function LoadingState({ message = 'Carregando...' }: { message?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 rounded-2xl bg-white p-10 text-sm text-slate-600" role="status">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-forest-600 border-t-transparent" aria-hidden="true" />
      {message}
    </div>
  )
}

export function ErrorState({ message, onRetry }: { message: string, onRetry: () => void }) {
  return (
    <div className="rounded-2xl bg-white p-10 text-center" role="alert">
      <p className="mb-5 text-sm text-red-700">{message}</p>
      <button className="button-primary" onClick={onRetry} type="button">Tentar novamente</button>
    </div>
  )
}

export function EmptyState({ message, children }: { message: string, children?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
      <p className="text-sm text-slate-600">{message}</p>
      {children}
    </div>
  )
}
