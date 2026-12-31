import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  downloadSubmission,
  formatSubmissionDate,
  getSubmission,
  type Submission,
} from '../../api/submissions'
import { useSession } from '../../auth/useSession'
import { Icon, Spinner } from '../../components/Icon'
import { ErrorState, LoadingState } from '../../components/states'
import StudentSubmissions from './StudentSubmissions'
import SubmissionStatusBadge from './SubmissionStatusBadge'
import TeacherSubmissions from './TeacherSubmissions'

type DetailState =
  | { status: 'loading' }
  | { status: 'error', message: string }
  | { status: 'ready', item: Submission }

function SubmissionDetail({ id }: { id: string }) {
  const [state, setState] = useState<DetailState>({ status: 'loading' })
  const [isDownloading, setIsDownloading] = useState(false)
  const [downloadError, setDownloadError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    void getSubmission(id)
      .then((item) => { if (active) setState({ status: 'ready', item }) })
      .catch((error: unknown) => {
        if (!active) return
        setState({
          status: 'error',
          message: error instanceof Error ? error.message : 'Não foi possível carregar este envio.',
        })
      })
    return () => { active = false }
  }, [id, attempt])

  async function handleDownload(item: Submission) {
    setDownloadError(null)
    setIsDownloading(true)
    try {
      await downloadSubmission(item.id, item.original_filename)
    } catch (requestError) {
      setDownloadError(requestError instanceof Error
        ? requestError.message
        : 'Não foi possível baixar o arquivo.')
    } finally {
      setIsDownloading(false)
    }
  }

  return (
    <div className="space-y-4">
      <Link className="btn-outline" to="/envios">Voltar para envios</Link>
      {state.status === 'loading' && <LoadingState message="Carregando envio..." />}
      {state.status === 'error' && (
        <ErrorState message={state.message} onRetry={() => setAttempt((n) => n + 1)} />
      )}
      {state.status === 'ready' && (
        <article className="card space-y-4 p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="break-words text-xl font-semibold text-boutique-text">{state.item.title}</h2>
              <p className="mt-1 break-words text-sm text-boutique-text/75">
                {formatSubmissionDate(state.item.createdAt)} · {state.item.original_filename}
              </p>
            </div>
            <SubmissionStatusBadge status={state.item.status} />
          </div>
          {state.item.description && (
            <p className="break-words text-sm text-boutique-text/80">{state.item.description}</p>
          )}
          {state.item.teacher_response && (
            <div className="rounded-xl border border-nature-botanic/15 bg-botanic-soft/60 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-nature-botanic">Resposta da professora</p>
              <p className="mt-1.5 whitespace-pre-line break-words text-sm text-boutique-text">{state.item.teacher_response}</p>
            </div>
          )}
          {downloadError && (
            <p className="alert-error" role="alert">
              <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{downloadError}</span>
            </p>
          )}
          <button
            className="btn-outline"
            disabled={isDownloading}
            onClick={() => void handleDownload(state.item)}
            type="button"
          >
            {isDownloading ? <Spinner /> : <Icon name="download" className="h-4 w-4" />}
            {isDownloading ? 'Baixando...' : 'Baixar arquivo'}
          </button>
        </article>
      )}
    </div>
  )
}

export default function SubmissionsPage() {
  const { user } = useSession()
  const { id } = useParams<{ id: string }>()
  if (!user) return null

  return (
    <section>
      <h1 className="mb-6 text-2xl font-semibold text-boutique-text sm:text-3xl">Envios</h1>
      {id ? (
        <SubmissionDetail id={id} />
      ) : (
        <>
          {user.role === 'TEACHER' && <TeacherSubmissions />}
          {user.role === 'STUDENT' && <StudentSubmissions />}
        </>
      )}
    </section>
  )
}
