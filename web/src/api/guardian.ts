import type { AppointmentStatus } from './appointments'
import { apiRequest } from './client'
import type { SubmissionStatus } from './submissions'

export interface GuardianStudent {
  id: string
  name: string
  email: string
}

export interface GuardianAppointment {
  id: string
  student_id: string | null
  subject_area_id: string
  start_time: string
  end_time: string
  status: AppointmentStatus
  createdAt?: string
}

export interface GuardianMaterial {
  id: string
  subject_area_id: string
  title: string
  description: string | null
  createdAt: string
}

export interface GuardianSubmission {
  id: string
  title: string
  description: string | null
  original_filename: string
  status: SubmissionStatus
  teacher_response: string | null
  reviewed_at: string | null
  createdAt: string
}

export interface GuardianDashboardData {
  student: GuardianStudent
  appointments: GuardianAppointment[]
  materials: GuardianMaterial[]
  submissions: GuardianSubmission[]
}

export async function listGuardianStudents(): Promise<GuardianStudent[]> {
  const data = await apiRequest<{ items: GuardianStudent[] }>('/guardian/students')
  return data.items
}

export async function getGuardianDashboard(studentId: string): Promise<GuardianDashboardData> {
  return apiRequest<GuardianDashboardData>(`/guardian/students/${encodeURIComponent(studentId)}/dashboard`)
}
