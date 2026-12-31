import { useState } from 'react'
import {
  formatDate,
  formatTime,
  updateAppointmentStatus,
  type Appointment,
  type AppointmentStatus,
} from '../../api/appointments'
import { Icon, Spinner } from '../../components/Icon'
import { EmptyState, ErrorState, LoadingState } from '../../components/states'
import StatusBadge from './StatusBadge'
import { useAppointments } from './useAppointments'

// Transições permitidas pelo contrato (PATCH /api/appointments/:id/status).
const actionsByStatus: Record<AppointmentStatus, { status: AppointmentStatus, label: string, primary: boolean }[]> = {
  PENDING: [
    { status: 'CONFIRMED', label: 'Confirmar', primary: true },
    { status: 'CANCELLED', label: 'Recusar', primary: false },
  ],
  CONFIRMED: [{ status: 'CANCELLED', label: 'Cancelar', primary: false }],
  CANCELLED: [],
}

function AppointmentCard({ item, onChanged }: { item: Appointment, onChanged: () => Promise<void> }) {
  const [pending, setPending] = useState<AppointmentStatus | null>(null)
  const [error, setError] = useState<string | null>(null)
  const request = item.request ?? {}

  async function changeStatus(status: AppointmentStatus) {
    setError(null)
    setPending(status)
    try {
      await updateAppointmentStatus(item.id, status)
      await onChanged()
    } catch (requestError) {
      setError(requestError instanceof Error
        ? requestError.message
        : 'Não foi possível atualizar o pedido. Tente novamente.')
    } finally {
      setPending(null)
    }
  }

  return (
    <li className="card p-4 sm:p-5" data-appointment-id={item.id}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="break-words font-semibold text-boutique-text">{request.studentName || 'Aluno sem nome informado'}</p>
          <p className="mt-0.5 text-sm text-boutique-text/75">
            {formatDate(item.startTime)} · {formatTime(item.startTime)} às {formatTime(item.endTime)}
            {item.subjectArea && ` · ${item.subjectArea.name}`}
          </p>
        </div>
        <StatusBadge status={item.status} />
      </div>
      {(request.guardianContact || (request.profile && request.profile.length > 0) || request.observations) && (
        <dl className="mt-3 space-y-1 border-t border-boutique-text/10 pt-3 text-sm">
          {request.guardianContact && (
            <div className="flex flex-wrap gap-x-2">
              <dt className="font-medium text-boutique-text/75">Contato:</dt>
              <dd className="min-w-0 break-words text-boutique-text">{request.guardianContact}</dd>
            </div>
          )}
          {request.profile && request.profile.length > 0 && (
            <div className="flex flex-wrap gap-x-2">
              <dt className="font-medium text-boutique-text/75">Perfil:</dt>
              <dd className="min-w-0 break-words text-boutique-text">{request.profile.join(', ')}</dd>
            </div>
          )}
          {request.observations && (
            <div className="flex flex-wrap gap-x-2">
              <dt className="font-medium text-boutique-text/75">Observações:</dt>
              <dd className="min-w-0 break-words text-boutique-text">{request.observations}</dd>
            </div>
          )}
        </dl>
      )}
      {error && (
        <p className="alert-error mt-3" role="alert">
          <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </p>
      )}
      {actionsByStatus[item.status].length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {actionsByStatus[item.status].map((action) => (
            <button
              className={action.primary ? 'btn-green' : 'btn-outline'}
              disabled={pending !== null}
              key={action.status}
              onClick={() => void changeStatus(action.status)}
              type="button"
            >
              {pending === action.status
                ? <Spinner />
                : <Icon name={action.status === 'CONFIRMED' ? 'check' : 'close'} className="h-4 w-4" />}
              {pending === action.status ? 'Salvando...' : action.label}
            </button>
          ))}
        </div>
      )}
    </li>
  )
}

export default function TeacherAgenda() {
  const { state, reload } = useAppointments()

  return (
    <section aria-label="Pedidos de aula">
      <h2 className="mb-4 text-xl font-semibold text-boutique-text">Pedidos de aula</h2>
      {state.status === 'loading' && <LoadingState message="Carregando pedidos..." />}
      {state.status === 'error' && <ErrorState message={state.message} onRetry={() => void reload()} />}
      {state.status === 'ready' && state.items.length === 0 && (
        <EmptyState
          persona="welcome"
          title="Agenda tranquila"
          message="Nenhum pedido de aula por enquanto."
        />
      )}
      {state.status === 'ready' && state.items.length > 0 && (
        <ul className="space-y-3">
          {state.items.map((item) => (
            <AppointmentCard item={item} key={item.id} onChanged={() => reload(false)} />
          ))}
        </ul>
      )}
    </section>
  )
}
