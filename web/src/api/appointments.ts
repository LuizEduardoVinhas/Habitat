import { apiRequest } from './client'

export type AppointmentStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED'

export interface Appointment {
  id: string
  studentId: string | null
  subjectAreaId: string
  subjectArea: { id: string, code: string, name: string } | null
  startTime: string
  endTime: string
  status: AppointmentStatus
  createdAt: string
  request?: {
    studentName?: string | null
    guardianContact?: string | null
    profile?: string[] | null
    observations?: string | null
  }
}

export interface AppointmentInput {
  subject_area_id: string
  start_time: string
  student_name: string
  guardian_contact: string
  profile?: string[]
  observations?: string
}

/*
 * Não há rota de API para listar áreas, horários ou marcadores de perfil, e este pedaço
 * não cria rotas novas. Os valores abaixo espelham o back-end:
 * - áreas: ids fixos semeados na migration 20261228172000-create-habitat-schema.cjs;
 * - horários: SLOTS em src/controllers/AppointmentController.js (fuso America/Recife);
 * - perfil: PROFILE_TAGS no mesmo controller.
 * Se algum mudar lá, precisa mudar aqui.
 */
export const SUBJECT_AREAS = [
  { id: '10000000-0000-4000-8000-000000000001', name: 'Ciências da Natureza' },
  { id: '10000000-0000-4000-8000-000000000002', name: 'Linguagens' },
  { id: '10000000-0000-4000-8000-000000000003', name: 'Ciências Humanas' },
]
export const TIME_SLOTS = ['09:00', '10:30', '14:00', '15:30', '17:00']
export const PROFILE_TAGS = ['TDAH', 'Autismo', 'Altas Habilidades', 'Ansiedade acadêmica', 'Sem diagnóstico']

// Recife não tem horário de verão: UTC-3 o ano todo.
const RECIFE_OFFSET = '-03:00'
const TIME_ZONE = 'America/Recife'

export function toStartTime(date: string, slot: string): string {
  if (!date || !slot) return ''
  return `${date}T${slot}:00${RECIFE_OFFSET}`
}

export const statusLabels: Record<AppointmentStatus, string> = {
  PENDING: 'Pendente',
  CONFIRMED: 'Confirmada',
  CANCELLED: 'Cancelada',
}

export const statusTone: Record<AppointmentStatus, string> = {
  PENDING: 'bg-amber-100 text-amber-800',
  CONFIRMED: 'bg-forest-100 text-forest-800',
  CANCELLED: 'bg-red-100 text-red-800',
}

export function formatDate(value: string): string {
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: TIME_ZONE, weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric',
  }).format(new Date(value))
}

export function formatTime(value: string): string {
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).format(new Date(value))
}

export async function listAppointments(): Promise<Appointment[]> {
  const data = await apiRequest<{ items: Appointment[] }>('/appointments')
  return data.items
}

export async function createAppointment(input: AppointmentInput): Promise<Appointment> {
  const data = await apiRequest<{ appointment: Appointment }>('/appointments', { method: 'POST', body: input })
  return data.appointment
}

export async function updateAppointmentStatus(id: string, status: AppointmentStatus): Promise<Appointment> {
  const data = await apiRequest<{ appointment: Appointment }>(
    `/appointments/${encodeURIComponent(id)}/status`,
    { method: 'PATCH', body: { status } },
  )
  return data.appointment
}
