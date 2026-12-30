import { useState, type FormEvent } from 'react'
import {
  PROFILE_TAGS,
  SUBJECT_AREAS,
  TIME_SLOTS,
  createAppointment,
  formatDate,
  formatTime,
  toStartTime,
} from '../../api/appointments'
import { useSession } from '../../auth/useSession'
import { EmptyState, ErrorState, LoadingState } from '../../components/states'
import StatusBadge from './StatusBadge'
import { useAppointments } from './useAppointments'

function RequestForm({ onCreated }: { onCreated: () => Promise<void> }) {
  const { user } = useSession()
  const [area, setArea] = useState('')
  const [date, setDate] = useState('')
  const [slot, setSlot] = useState('')
  const [studentName, setStudentName] = useState(user?.name ?? '')
  const [guardianContact, setGuardianContact] = useState('')
  const [profile, setProfile] = useState<string[]>([])
  const [observations, setObservations] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  function toggleTag(tag: string) {
    setProfile((current) => current.includes(tag) ? current.filter((t) => t !== tag) : [...current, tag])
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSuccess(null)
    setIsSubmitting(true)
    try {
      // Validação fica com a API: a mensagem dela é mostrada como veio.
      await createAppointment({
        subject_area_id: area,
        start_time: toStartTime(date, slot),
        student_name: studentName,
        guardian_contact: guardianContact,
        profile,
        observations: observations || undefined,
      })
      setSuccess('Pedido enviado. A professora vai confirmar o horário.')
      setDate('')
      setSlot('')
      setObservations('')
      await onCreated()
    } catch (requestError) {
      setError(requestError instanceof Error
        ? requestError.message
        : 'Não foi possível enviar o pedido. Verifique a conexão e tente novamente.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form aria-label="Pedir aula" className="space-y-4 rounded-2xl bg-white p-5 shadow-card sm:p-6" noValidate onSubmit={handleSubmit}>
      <h2 className="text-lg font-semibold text-slate-900">Pedir aula</h2>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="min-w-0">
          <label className="field-label" htmlFor="appt-area">Área</label>
          <select className="field-input" id="appt-area" onChange={(e) => setArea(e.target.value)} value={area}>
            <option value="">Escolha</option>
            {SUBJECT_AREAS.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </div>
        <div className="min-w-0">
          <label className="field-label" htmlFor="appt-date">Data</label>
          <input className="field-input" id="appt-date" onChange={(e) => setDate(e.target.value)} type="date" value={date} />
        </div>
        <div className="min-w-0">
          <label className="field-label" htmlFor="appt-slot">Horário</label>
          <select className="field-input" id="appt-slot" onChange={(e) => setSlot(e.target.value)} value={slot}>
            <option value="">Escolha</option>
            {TIME_SLOTS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="min-w-0">
          <label className="field-label" htmlFor="appt-student">Nome do aluno</label>
          <input className="field-input" id="appt-student" onChange={(e) => setStudentName(e.target.value)} value={studentName} />
        </div>
        <div className="min-w-0">
          <label className="field-label" htmlFor="appt-guardian">Contato do responsável</label>
          <input className="field-input" id="appt-guardian" onChange={(e) => setGuardianContact(e.target.value)} placeholder="Nome e telefone" value={guardianContact} />
        </div>
      </div>
      <fieldset>
        <legend className="field-label">Perfil (opcional)</legend>
        <div className="flex flex-wrap gap-2">
          {PROFILE_TAGS.map((tag) => (
            <label className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-3 py-2 text-sm" key={tag}>
              <input checked={profile.includes(tag)} onChange={() => toggleTag(tag)} type="checkbox" />
              {tag}
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <label className="field-label" htmlFor="appt-obs">Observações (opcional)</label>
        <textarea className="field-input" id="appt-obs" maxLength={1500} onChange={(e) => setObservations(e.target.value)} rows={3} value={observations} />
      </div>
      {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</p>}
      {success && <p className="rounded-xl bg-forest-100 px-4 py-3 text-sm text-forest-800" role="status">{success}</p>}
      <button className="button-primary w-full sm:w-auto" disabled={isSubmitting} type="submit">
        {isSubmitting ? 'Enviando...' : 'Enviar pedido'}
      </button>
    </form>
  )
}

export default function StudentAgenda() {
  const { state, reload } = useAppointments()

  return (
    <div className="space-y-8">
      <RequestForm onCreated={() => reload(false)} />
      <section aria-label="Meus pedidos">
        <h2 className="mb-4 text-lg font-semibold text-slate-900">Meus pedidos</h2>
        {state.status === 'loading' && <LoadingState message="Carregando seus pedidos..." />}
        {state.status === 'error' && <ErrorState message={state.message} onRetry={() => void reload()} />}
        {state.status === 'ready' && state.items.length === 0 && (
          <EmptyState message="Você ainda não pediu nenhuma aula. Use o formulário acima." />
        )}
        {state.status === 'ready' && state.items.length > 0 && (
          <ul className="space-y-3">
            {state.items.map((item) => (
              <li className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4 shadow-card" data-appointment-id={item.id} key={item.id}>
                <div className="min-w-0">
                  <p className="font-medium text-slate-900">{formatDate(item.startTime)}</p>
                  <p className="text-sm text-slate-600">
                    {formatTime(item.startTime)} às {formatTime(item.endTime)}
                    {item.subjectArea && ` · ${item.subjectArea.name}`}
                  </p>
                </div>
                <StatusBadge status={item.status} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
