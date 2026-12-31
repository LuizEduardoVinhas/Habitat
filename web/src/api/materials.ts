import { SUBJECT_AREAS, subjectAreaBadgeTone } from './appointments'
import { apiDownload, apiRequest } from './client'

export interface Material {
  id: string
  subject_area_id: string
  title: string
  description: string | null
  file_url: string
  target_student_id: string | null
  rag_status: string
  rag_error: string | null
  rag_chunks: number
  createdAt: string
  updatedAt: string
}

export interface CreateMaterialInput {
  title: string
  description?: string
  subject_area_id: string
  file: File | null
}

const TIME_ZONE = 'America/Recife'

const areaCodesById: Record<string, string> = {
  '10000000-0000-4000-8000-000000000001': 'NATURAL_SCIENCES',
  '10000000-0000-4000-8000-000000000002': 'LANGUAGES',
  '10000000-0000-4000-8000-000000000003': 'HUMAN_SCIENCES',
}

export function subjectAreaFor(id: string): { name: string, badgeTone: string } {
  const found = SUBJECT_AREAS.find((area) => area.id === id)
  return {
    name: found?.name ?? 'Área geral',
    badgeTone: subjectAreaBadgeTone(areaCodesById[id]),
  }
}

export function formatMaterialDate(value: string): string {
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: TIME_ZONE,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(value))
}

export async function listMaterials(): Promise<Material[]> {
  const data = await apiRequest<{ items: Material[] }>('/materials')
  return data.items
}

export async function createMaterial(input: CreateMaterialInput): Promise<Material> {
  const form = new FormData()
  form.append('title', input.title)
  if (input.description) form.append('description', input.description)
  form.append('subject_area_id', input.subject_area_id)
  if (input.file) form.append('file', input.file)
  const data = await apiRequest<{ material: Material }>('/materials', {
    method: 'POST',
    body: form,
  })
  return data.material
}

export async function downloadMaterial(id: string, title: string): Promise<void> {
  const safeTitle = title.trim() || 'material'
  await apiDownload(`/materials/${encodeURIComponent(id)}/download`, `${safeTitle}.pdf`)
}
