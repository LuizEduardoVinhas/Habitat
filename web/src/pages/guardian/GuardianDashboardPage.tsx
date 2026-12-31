import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { formatDate, formatTime } from '../../api/appointments'
import type { GuardianDashboardData } from '../../api/guardian'
import { formatMaterialDate, subjectAreaFor } from '../../api/materials'
import { formatSubmissionDate } from '../../api/submissions'
import { EmptyState, ErrorState, LoadingState } from '../../components/states'
import StatusBadge from '../agenda/StatusBadge'
import SubmissionStatusBadge from '../submissions/SubmissionStatusBadge'
import { useGuardianDashboard, useGuardianStudents } from './useGuardian'

function nextAppointmentText(appointments: GuardianDashboardData['appointments']): string {
  const now = Date.now()
  const next = appointments.find((item) => new Date(item.start_time).getTime() >= now)
  if (!next) return 'Nenhuma agendada'
  return `${formatDate(next.start_time)} · ${formatTime(next.start_time)}`
}

function DashboardView({ data }: { data: GuardianDashboardData }) {
  const pendingCount = data.submissions.filter((item) => item.status === 'PENDING').length
  const reviewedCount = data.submissions.filter((item) => item.status === 'REVIEWED').length

  return (
    <div className="space-y-8">
      <div className="card p-5 sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-languages-navy">Aluno acompanhado</p>
        <h2 className="mt-1 break-words text-xl font-semibold text-boutique-text">{data.student.name}</h2>
        <p className="mt-0.5 break-words text-sm text-boutique-text/75">{data.student.email}</p>

        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-boutique-bg p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-boutique-text/75">Próxima aula</p>
            <p className="mt-1.5 text-sm font-semibold text-boutique-text">{nextAppointmentText(data.appointments)}</p>
          </div>
          <div className="rounded-xl bg-boutique-bg p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-boutique-text/75">Materiais</p>
            <p className="mt-1.5 font-display text-2xl font-semibold text-nature-botanic">{data.materials.length}</p>
          </div>
          <div className="rounded-xl bg-boutique-bg p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-boutique-text/75">Envios</p>
            <p className="mt-1.5 text-sm font-semibold text-boutique-text">
              {pendingCount} {pendingCount === 1 ? 'pendente' : 'pendentes'} · {reviewedCount} {reviewedCount === 1 ? 'revisado' : 'revisados'}
            </p>
          </div>
        </div>
      </div>

      <section aria-label="Aulas">
        <h2 className="mb-4 text-xl font-semibold text-boutique-text">Aulas</h2>
        {data.appointments.length === 0 ? (
          <EmptyState
            persona="welcome"
            title="Nenhuma aula registrada"
            message="Quando houver aulas solicitadas ou confirmadas para este aluno, elas aparecerão aqui."
          />
        ) : (
          <ul className="space-y-3">
            {data.appointments.map((item) => {
              const area = subjectAreaFor(item.subject_area_id)
              return (
                <li
                  className="card flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5"
                  data-guardian-appointment-id={item.id}
                  key={item.id}
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-boutique-text">{formatDate(item.start_time)}</p>
                    <p className="mt-0.5 text-sm text-boutique-text/75">
                      {formatTime(item.start_time)} às {formatTime(item.end_time)} · {area.name}
                    </p>
                  </div>
                  <StatusBadge status={item.status} />
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section aria-label="Materiais">
        <h2 className="mb-4 text-xl font-semibold text-boutique-text">Materiais</h2>
        {data.materials.length === 0 ? (
          <EmptyState
            persona="reading"
            title="Nenhum material disponível"
            message="Os materiais publicados pela professora para estudo aparecerão aqui."
          />
        ) : (
          <ul className="space-y-3">
            {data.materials.map((item) => {
              const area = subjectAreaFor(item.subject_area_id)
              return (
                <li
                  className="card space-y-2 p-4 sm:p-5"
                  data-guardian-material-id={item.id}
                  key={item.id}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="break-words font-semibold text-boutique-text">{item.title}</p>
                      <p className="mt-0.5 text-sm text-boutique-text/75">
                        Publicado em {formatMaterialDate(item.createdAt)}
                      </p>
                    </div>
                    <span className={`inline-flex shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${area.badgeTone}`}>
                      {area.name}
                    </span>
                  </div>
                  {item.description && (
                    <p className="whitespace-pre-line break-words text-sm text-boutique-text/80">{item.description}</p>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section aria-label="Envios">
        <h2 className="mb-4 text-xl font-semibold text-boutique-text">Envios</h2>
        {data.submissions.length === 0 ? (
          <EmptyState
            persona="welcome"
            title="Nenhum envio registrado"
            message="As atividades enviadas pelo aluno e o retorno da professora aparecerão aqui."
          />
        ) : (
          <ul className="space-y-3">
            {data.submissions.map((item) => (
              <li
                className="card space-y-3 p-4 sm:p-5"
                data-guardian-submission-id={item.id}
                key={item.id}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="break-words font-semibold text-boutique-text">{item.title}</p>
                    <p className="mt-0.5 break-words text-sm text-boutique-text/75">
                      {formatSubmissionDate(item.createdAt)} · {item.original_filename}
                    </p>
                  </div>
                  <SubmissionStatusBadge status={item.status} />
                </div>
                {item.description && (
                  <p className="break-words text-sm text-boutique-text/80">{item.description}</p>
                )}
                {item.status === 'REVIEWED' && item.teacher_response && (
                  <div className="rounded-xl border border-nature-botanic/15 bg-botanic-soft/60 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-nature-botanic">
                      Resposta da professora
                      {item.reviewed_at && ` · ${formatSubmissionDate(item.reviewed_at)}`}
                    </p>
                    <p className="mt-1.5 whitespace-pre-line break-words text-sm text-boutique-text">
                      {item.teacher_response}
                    </p>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

export default function GuardianDashboardPage() {
  const { studentId: routeStudentId } = useParams<{ studentId: string }>()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const students = useGuardianStudents(Boolean(routeStudentId))

  const activeStudentId = routeStudentId
    ?? (students.state.status === 'ready' && students.state.items.length > 0
      ? (selectedId && students.state.items.some((item) => item.id === selectedId)
        ? selectedId
        : students.state.items[0].id)
      : null)

  const dashboard = useGuardianDashboard(activeStudentId)

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-boutique-text sm:text-3xl">Acompanhamento</h1>
          <p className="mt-1 text-sm text-boutique-text/75">Visão de leitura das aulas, materiais e envios.</p>
        </div>

        {!routeStudentId && students.state.status === 'ready' && students.state.items.length > 1 && (
          <div className="w-full sm:w-72">
            <label className="field-label" htmlFor="guardian-student-select">Aluno</label>
            <select
              className="field-input"
              id="guardian-student-select"
              onChange={(event) => setSelectedId(event.target.value)}
              value={activeStudentId ?? ''}
            >
              {students.state.items.map((student) => (
                <option key={student.id} value={student.id}>{student.name}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {routeStudentId ? (
        <div className="space-y-4">
          <Link className="btn-outline" to="/acompanhamento">Voltar ao acompanhamento</Link>
          {dashboard.state.status === 'loading' && <LoadingState message="Carregando acompanhamento..." />}
          {dashboard.state.status === 'error' && (
            <ErrorState message={dashboard.state.message} onRetry={dashboard.retry} />
          )}
          {dashboard.state.status === 'ready' && <DashboardView data={dashboard.state.data} />}
        </div>
      ) : (
        <>
          {students.state.status === 'loading' && <LoadingState message="Carregando alunos vinculados..." />}
          {students.state.status === 'error' && (
            <ErrorState message={students.state.message} onRetry={students.retry} />
          )}
          {students.state.status === 'ready' && students.state.items.length === 0 && (
            <EmptyState
              persona="welcome"
              title="Nenhum aluno vinculado ainda"
              message="O vínculo entre responsável e aluno é feito pela professora. Assim que ela vincular sua conta, o acompanhamento aparecerá aqui."
            />
          )}
          {students.state.status === 'ready' && students.state.items.length > 0 && (
            <>
              {dashboard.state.status === 'loading' && <LoadingState message="Carregando acompanhamento..." />}
              {dashboard.state.status === 'error' && (
                <ErrorState message={dashboard.state.message} onRetry={dashboard.retry} />
              )}
              {dashboard.state.status === 'ready' && <DashboardView data={dashboard.state.data} />}
            </>
          )}
        </>
      )}
    </section>
  )
}
