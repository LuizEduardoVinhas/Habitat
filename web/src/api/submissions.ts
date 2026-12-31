import { apiDownload, apiRequest } from './client'

export type SubmissionStatus = 'PENDING' | 'REVIEWED'

export interface Submission {
  id: string
  student_id: string
  teacher_id: string | null
  title: string
  description: string | null
  file_name: string
  original_filename: string
  mime_type: string
  status: SubmissionStatus
  teacher_response: string | null
  reviewed_at: string | null
  createdAt: string
  updatedAt: string
}

export interface CreateSubmissionInput {
  title: string
  description?: string
  file: File | null
}

export interface ReviewSubmissionInput {
  status: SubmissionStatus
  teacher_response?: string
}

const TIME_ZONE = 'America/Recife'

export const submissionStatusLabels: Record<SubmissionStatus, string> = {
  PENDING: 'Pendente',
  REVIEWED: 'Revisado',
}

export const submissionStatusTone: Record<SubmissionStatus, string> = {
  PENDING: 'bg-amber-soft text-amber-ink',
  REVIEWED: 'bg-botanic-soft text-nature-botanic',
}

export function formatSubmissionDate(value: string): string {
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: TIME_ZONE,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(value))
}

export async function listSubmissions(): Promise<Submission[]> {
  const data = await apiRequest<{ items: Submission[] }>('/submissions')
  return data.items
}

export async function getSubmission(id: string): Promise<Submission> {
  const data = await apiRequest<{ submission: Submission }>(`/submissions/${encodeURIComponent(id)}`)
  return data.submission
}

export async function createSubmission(input: CreateSubmissionInput): Promise<Submission> {
  const form = new FormData()
  form.append('title', input.title)
  if (input.description) form.append('description', input.description)
  if (input.file) form.append('file', input.file)
  const data = await apiRequest<{ submission: Submission }>('/submissions', {
    method: 'POST',
    body: form,
  })
  return data.submission
}

export async function downloadSubmission(id: string, originalFilename?: string): Promise<void> {
  await apiDownload(`/submissions/${encodeURIComponent(id)}/download`, originalFilename || 'envio')
}

export async function reviewSubmission(id: string, input: ReviewSubmissionInput): Promise<Submission> {
  const data = await apiRequest<{ submission: Submission }>(
    `/submissions/${encodeURIComponent(id)}/review`,
    { method: 'PATCH', body: input },
  )
  return data.submission
}
