import { useState, type FormEvent } from 'react'
import {
  downloadSubmission,
  formatSubmissionDate,
  reviewSubmission,
  type Submission,
} from '../../api/submissions'
import { Icon, Spinner } from '../../components/Icon'
import { EmptyState, ErrorState, LoadingState } from '../../components/states'
import SubmissionStatusBadge from './SubmissionStatusBadge'
import { useSubmissions } from './useSubmissions'

function TeacherSubmissionCard({ item, onChanged }: { item: Submission, onChanged: () => Promise<void> }) {
  const [responseText, setResponseText] = useState(item.teacher_response ?? '')
  const [isDownloading, setIsDownloading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleDownload() {
    setError(null)
    setIsDownloading(true)
    try {
      await downloadSubmission(item.id, item.original_filename)
    } catch (requestError) {
      setError(requestError instanceof Error
        ? requestError.message
        : 'Não foi possível baixar o arquivo. Tente novamente.')
    } finally {
      setIsDownloading(false)
    }
  }

  async function handleReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setIsSaving(true)
    try {
      await reviewSubmission(item.id, {
        status: 'REVIEWED',
        teacher_response: responseText,
      })
      await onChanged()
    } catch (requestError) {
      setError(requestError instanceof Error
        ? requestError.message
        : 'Não foi possível salvar a revisão. Tente novamente.')
    } finally {
      setIsSaving(false)
    }
  }

  async function handleReopen() {
    setError(null)
    setIsSaving(true)
    try {
      await reviewSubmission(item.id, { status: 'PENDING' })
      await onChanged()
    } catch (requestError) {
      setError(requestError instanceof Error
        ? requestError.message
        : 'Não foi possível reabrir o envio. Tente novamente.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <li className="card space-y-4 p-4 sm:p-5" data-submission-id={item.id}>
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

      <div className="flex flex-wrap gap-2">
        <button className="btn-outline" disabled={isDownloading} onClick={() => void handleDownload()} type="button">
          {isDownloading ? <Spinner /> : <Icon name="download" className="h-4 w-4" />}
          {isDownloading ? 'Baixando...' : 'Baixar arquivo'}
        </button>
      </div>

      {item.status === 'PENDING' ? (
        <form className="space-y-3 border-t border-boutique-text/10 pt-4" noValidate onSubmit={handleReview}>
          <div>
            <label className="field-label" htmlFor={`review-${item.id}`}>Resposta para o aluno</label>
            <textarea
              className="field-input"
              id={`review-${item.id}`}
              maxLength={4000}
              onChange={(event) => setResponseText(event.target.value)}
              placeholder="Escreva seu retorno sobre a atividade..."
              rows={3}
              value={responseText}
            />
          </div>
          {error && (
            <p className="alert-error" role="alert">
              <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </p>
          )}
          <button className="btn-green w-full sm:w-auto" disabled={isSaving} type="submit">
            {isSaving ? <Spinner /> : <Icon name="check" className="h-4 w-4" />}
            {isSaving ? 'Salvando...' : 'Marcar como revisado'}
          </button>
        </form>
      ) : (
        <div className="space-y-3 border-t border-boutique-text/10 pt-4">
          {item.teacher_response && (
            <div className="rounded-xl border border-nature-botanic/15 bg-botanic-soft/60 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-nature-botanic">
                Sua resposta
                {item.reviewed_at && ` · ${formatSubmissionDate(item.reviewed_at)}`}
              </p>
              <p className="mt-1.5 whitespace-pre-line break-words text-sm text-boutique-text">{item.teacher_response}</p>
            </div>
          )}
          {error && (
            <p className="alert-error" role="alert">
              <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </p>
          )}
          <button className="btn-outline" disabled={isSaving} onClick={() => void handleReopen()} type="button">
            {isSaving ? <Spinner /> : <Icon name="refresh" className="h-4 w-4" />}
            {isSaving ? 'Atualizando...' : 'Reabrir como pendente'}
          </button>
        </div>
      )}
    </li>
  )
}

export default function TeacherSubmissions() {
  const { state, reload } = useSubmissions()

  return (
    <section aria-label="Envios recebidos">
      <h2 className="mb-4 text-xl font-semibold text-boutique-text">Envios recebidos</h2>
      {state.status === 'loading' && <LoadingState message="Carregando envios..." />}
      {state.status === 'error' && <ErrorState message={state.message} onRetry={() => void reload()} />}
      {state.status === 'ready' && state.items.length === 0 && (
        <EmptyState
          persona="welcome"
          title="Nenhum envio recebido ainda"
          message="As atividades enviadas pelos alunos aparecem aqui para download e revisão."
        />
      )}
      {state.status === 'ready' && state.items.length > 0 && (
        <ul className="space-y-3">
          {state.items.map((item) => (
            <TeacherSubmissionCard item={item} key={item.id} onChanged={() => reload(false)} />
          ))}
        </ul>
      )}
    </section>
  )
}
