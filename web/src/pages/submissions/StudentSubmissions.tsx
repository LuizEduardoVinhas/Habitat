import { useRef, useState, type FormEvent } from 'react'
import {
  createSubmission,
  downloadSubmission,
  formatSubmissionDate,
  type Submission,
} from '../../api/submissions'
import { Icon, Spinner } from '../../components/Icon'
import { EmptyState, ErrorState, LoadingState } from '../../components/states'
import SubmissionStatusBadge from './SubmissionStatusBadge'
import { useSubmissions } from './useSubmissions'

function UploadForm({ onCreated }: { onCreated: () => Promise<void> }) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [celebrateTitle, setCelebrateTitle] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setCelebrateTitle(null)
    setIsSubmitting(true)
    try {
      const created = await createSubmission({
        title,
        description: description || undefined,
        file,
      })
      setCelebrateTitle(created.title)
      setTitle('')
      setDescription('')
      setFile(null)
      if (fileInputRef.current) fileInputRef.current.value = ''
      await onCreated()
    } catch (requestError) {
      setError(requestError instanceof Error
        ? requestError.message
        : 'Não foi possível enviar a atividade. Verifique a conexão e tente novamente.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-4">
      <form aria-label="Enviar atividade" className="card space-y-5 p-5 sm:p-6" noValidate onSubmit={handleSubmit}>
        <div>
          <h2 className="text-xl font-semibold text-boutique-text">Enviar atividade</h2>
          <p className="mt-1 text-sm text-boutique-text/75">Envie um PDF ou uma foto (JPG ou PNG) de até 25 MB.</p>
        </div>

        <div className="min-w-0">
          <label className="field-label" htmlFor="sub-title">Título</label>
          <input
            className="field-input"
            id="sub-title"
            maxLength={160}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Ex.: Lista de exercícios de Biologia"
            value={title}
          />
        </div>

        <div className="min-w-0">
          <label className="field-label" htmlFor="sub-description">Descrição (opcional)</label>
          <textarea
            className="field-input"
            id="sub-description"
            maxLength={3000}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Alguma dúvida ou recado para a professora?"
            rows={3}
            value={description}
          />
        </div>

        <div className="min-w-0">
          <label className="field-label" htmlFor="sub-file">Arquivo</label>
          <input
            accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
            className="field-input py-2.5 file:mr-3 file:rounded-lg file:border-0 file:bg-botanic-soft file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-nature-botanic"
            id="sub-file"
            onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            ref={fileInputRef}
            type="file"
          />
        </div>

        {error && (
          <p className="alert-error" role="alert">
            <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </p>
        )}

        <button className="btn-green w-full sm:w-auto" disabled={isSubmitting} type="submit">
          {isSubmitting ? <Spinner /> : <Icon name="upload" className="h-4 w-4" />}
          {isSubmitting ? 'Enviando...' : 'Enviar atividade'}
        </button>
      </form>

      {celebrateTitle && (
        <div className="flex flex-col items-center gap-4 rounded-xl border border-nature-botanic/20 bg-botanic-soft p-5 text-center sm:flex-row sm:text-left" role="status">
          <img
            alt=""
            aria-hidden="true"
            className="h-20 w-20 shrink-0 rounded-xl bg-boutique-bg object-contain"
            height={80}
            src="/img/persona-celebrate.webp"
            width={80}
          />
          <div className="min-w-0 flex-1">
            <p className="font-display font-semibold text-nature-botanic">Atividade enviada!</p>
            <p className="mt-1 break-words text-sm text-boutique-text">
              &ldquo;{celebrateTitle}&rdquo; já está na fila de revisão da professora.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}

function StudentSubmissionCard({ item }: { item: Submission }) {
  const [isDownloading, setIsDownloading] = useState(false)
  const [downloadError, setDownloadError] = useState<string | null>(null)

  async function handleDownload() {
    setDownloadError(null)
    setIsDownloading(true)
    try {
      await downloadSubmission(item.id, item.original_filename)
    } catch (requestError) {
      setDownloadError(requestError instanceof Error
        ? requestError.message
        : 'Não foi possível baixar o arquivo. Tente novamente.')
    } finally {
      setIsDownloading(false)
    }
  }

  return (
    <li className="card space-y-3 p-4 sm:p-5" data-submission-id={item.id}>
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

      {item.teacher_response && (
        <div className="rounded-xl border border-nature-botanic/15 bg-botanic-soft/60 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-nature-botanic">
            Resposta da professora
            {item.reviewed_at && ` · ${formatSubmissionDate(item.reviewed_at)}`}
          </p>
          <p className="mt-1.5 whitespace-pre-line break-words text-sm text-boutique-text">{item.teacher_response}</p>
        </div>
      )}

      {downloadError && (
        <p className="alert-error" role="alert">
          <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{downloadError}</span>
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <button className="btn-outline" disabled={isDownloading} onClick={() => void handleDownload()} type="button">
          {isDownloading ? <Spinner /> : <Icon name="download" className="h-4 w-4" />}
          {isDownloading ? 'Baixando...' : 'Baixar arquivo'}
        </button>
      </div>
    </li>
  )
}

export default function StudentSubmissions() {
  const { state, reload } = useSubmissions()

  return (
    <div className="space-y-8">
      <UploadForm onCreated={() => reload(false)} />
      <section aria-label="Meus envios">
        <h2 className="mb-4 text-xl font-semibold text-boutique-text">Meus envios</h2>
        {state.status === 'loading' && <LoadingState message="Carregando seus envios..." />}
        {state.status === 'error' && <ErrorState message={state.message} onRetry={() => void reload()} />}
        {state.status === 'ready' && state.items.length === 0 && (
          <EmptyState
            persona="welcome"
            title="Nenhum envio ainda"
            message="Quando você enviar uma atividade pelo formulário acima, ela aparece aqui com o retorno da professora."
          />
        )}
        {state.status === 'ready' && state.items.length > 0 && (
          <ul className="space-y-3">
            {state.items.map((item) => (
              <StudentSubmissionCard item={item} key={item.id} />
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
