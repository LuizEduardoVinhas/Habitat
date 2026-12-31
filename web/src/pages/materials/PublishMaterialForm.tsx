import { useRef, useState, type FormEvent } from 'react'
import { SUBJECT_AREAS } from '../../api/appointments'
import { createMaterial } from '../../api/materials'
import { Icon, Spinner } from '../../components/Icon'

export default function PublishMaterialForm({ onPublished }: { onPublished: () => Promise<void> }) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [areaId, setAreaId] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSuccess(null)
    setIsSubmitting(true)
    try {
      const created = await createMaterial({
        title,
        description: description || undefined,
        subject_area_id: areaId,
        file,
      })
      setSuccess(`Material "${created.title}" publicado com sucesso.`)
      setTitle('')
      setDescription('')
      setAreaId('')
      setFile(null)
      if (fileInputRef.current) fileInputRef.current.value = ''
      await onPublished()
    } catch (requestError) {
      setError(requestError instanceof Error
        ? requestError.message
        : 'Não foi possível publicar o material. Verifique a conexão e tente novamente.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form aria-label="Publicar material" className="card space-y-5 p-5 sm:p-6" noValidate onSubmit={handleSubmit}>
      <div>
        <h2 className="text-xl font-semibold text-boutique-text">Publicar material</h2>
        <p className="mt-1 text-sm text-boutique-text/75">Envie um PDF de até 25 MB para disponibilizar aos alunos.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="min-w-0">
          <label className="field-label" htmlFor="mat-title">Título</label>
          <input
            className="field-input"
            id="mat-title"
            maxLength={160}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Ex.: Guia de redação dissertativa"
            value={title}
          />
        </div>
        <div className="min-w-0">
          <label className="field-label" htmlFor="mat-area">Área do conhecimento</label>
          <select
            className="field-input"
            id="mat-area"
            onChange={(event) => setAreaId(event.target.value)}
            value={areaId}
          >
            <option value="">Escolha</option>
            {SUBJECT_AREAS.map((area) => (
              <option key={area.id} value={area.id}>{area.name}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="min-w-0">
        <label className="field-label" htmlFor="mat-description">Descrição (opcional)</label>
        <textarea
          className="field-input"
          id="mat-description"
          maxLength={4000}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Resumo do conteúdo ou orientação de estudo"
          rows={3}
          value={description}
        />
      </div>

      <div className="min-w-0">
        <label className="field-label" htmlFor="mat-file">Arquivo PDF</label>
        <input
          accept=".pdf,application/pdf"
          className="field-input py-2.5 file:mr-3 file:rounded-lg file:border-0 file:bg-botanic-soft file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-nature-botanic"
          id="mat-file"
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

      {success && (
        <p className="alert-success" role="status">
          <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{success}</span>
        </p>
      )}

      <button className="btn-green w-full sm:w-auto" disabled={isSubmitting} type="submit">
        {isSubmitting ? <Spinner /> : <Icon name="upload" className="h-4 w-4" />}
        {isSubmitting ? 'Publicando...' : 'Publicar material'}
      </button>
    </form>
  )
}
