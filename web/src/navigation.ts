import type { UserRole } from './auth/useSession'

export type SectionKey = 'agenda' | 'materiais' | 'envios' | 'alunos' | 'conversas' | 'acompanhamento'

export interface Section {
  key: SectionKey
  label: string
  path: string
  description: string
}

export const roleNames: Record<UserRole, string> = {
  TEACHER: 'Professora',
  STUDENT: 'Aluno(a)',
  GUARDIAN: 'Responsável',
}

export const sections: Record<SectionKey, Section> = {
  agenda: { key: 'agenda', label: 'Agenda', path: '/agenda', description: 'Aulas e compromissos' },
  materiais: { key: 'materiais', label: 'Materiais', path: '/materiais', description: 'Conteúdos para estudar' },
  envios: { key: 'envios', label: 'Envios', path: '/envios', description: 'Atividades enviadas' },
  alunos: { key: 'alunos', label: 'Alunos', path: '/alunos', description: 'Sua turma' },
  conversas: { key: 'conversas', label: 'Conversas', path: '/conversas', description: 'Mensagens e anexos' },
  acompanhamento: { key: 'acompanhamento', label: 'Acompanhamento', path: '/acompanhamento', description: 'Progresso do aluno' },
}

const menuByRole: Record<UserRole, SectionKey[]> = {
  TEACHER: ['agenda', 'materiais', 'envios', 'alunos', 'conversas'],
  STUDENT: ['agenda', 'materiais', 'envios', 'conversas'],
  GUARDIAN: ['acompanhamento', 'conversas'],
}

export function menuFor(role: UserRole): Section[] {
  return menuByRole[role].map((key) => sections[key])
}
