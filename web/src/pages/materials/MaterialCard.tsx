import { useState } from 'react'
import {
  downloadMaterial,
  formatMaterialDate,
  subjectAreaFor,
  type Material,
} from '../../api/materials'
import { Icon, Spinner } from '../../components/Icon'

export default function MaterialCard({ item }: { item: Material }) {
  const [isDownloading, setIsDownloading] = useState(false)
  const [downloadError, setDownloadError] = useState<string | null>(null)
  const area = subjectAreaFor(item.subject_area_id)

  async function handleDownload() {
    setDownloadError(null)
    setIsDownloading(true)
    try {
      await downloadMaterial(item.id, item.title)
    } catch (requestError) {
      setDownloadError(requestError instanceof Error
        ? requestError.message
        : 'Não foi possível baixar o material. Tente novamente.')
    } finally {
      setIsDownloading(false)
    }
  }

  return (
    <li className="card space-y-3 p-4 sm:p-5" data-material-id={item.id}>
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

      {downloadError && (
        <p className="alert-error" role="alert">
          <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{downloadError}</span>
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <button className="btn-outline" disabled={isDownloading} onClick={() => void handleDownload()} type="button">
          {isDownloading ? <Spinner /> : <Icon name="download" className="h-4 w-4" />}
          {isDownloading ? 'Baixando...' : 'Baixar PDF'}
        </button>
      </div>
    </li>
  )
}
