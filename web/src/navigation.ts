import type { IconName } from './components/Icon'
import type { UserRole } from './auth/useSession'

export type SectionKey = 'agenda' | 'materiais' | 'envios' | 'alunos' | 'conversas' | 'acompanhamento'

export interface Section {
  key: SectionKey
  label: string
  path: string
  description: string
  icon: IconName
}

export const roleNames: Record<UserRole, string> = {
  TEACHER: 'Professora',
  STUDENT: 'Aluno(a)',
  GUARDIAN: 'Responsável',
}

export const sections: Record<SectionKey, Section> = {
  agenda: { key: 'agenda', label: 'Agenda', path: '/agenda', description: 'Aulas e compromissos', icon: 'calendar' },
  materiais: { key: 'materiais', label: 'Materiais', path: '/materiais', description: 'Conteúdos para estudar', icon: 'book' },
  envios: { key: 'envios', label: 'Envios', path: '/envios', description: 'Atividades enviadas', icon: 'upload' },
  alunos: { key: 'alunos', label: 'Alunos', path: '/alunos', description: 'Sua turma', icon: 'users' },
  conversas: { key: 'conversas', label: 'Conversas', path: '/conversas', description: 'Mensagens e anexos', icon: 'chat' },
  acompanhamento: { key: 'acompanhamento', label: 'Acompanhamento', path: '/acompanhamento', description: 'Progresso do aluno', icon: 'growth' },
}

const menuByRole: Record<UserRole, SectionKey[]> = {
  TEACHER: ['agenda', 'materiais', 'envios', 'alunos', 'conversas'],
  STUDENT: ['agenda', 'materiais', 'envios', 'conversas'],
  GUARDIAN: ['acompanhamento', 'conversas'],
}

export function menuFor(role: UserRole): Section[] {
  return menuByRole[role].map((key) => sections[key])
}

