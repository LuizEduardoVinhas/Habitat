import type { IconName } from './components/Icon'
import type { PersonaVariant } from './components/states'
import type { UserRole } from './auth/useSession'

export type SectionKey = 'agenda' | 'materiais' | 'envios' | 'alunos' | 'conversas' | 'acompanhamento'
export type AreaTone = 'botanic' | 'navy' | 'terracotta' | 'amber'

export interface Section {
  key: SectionKey
  label: string
  path: string
  description: string
  icon: IconName
  tone: AreaTone
  persona: PersonaVariant
}

export const roleNames: Record<UserRole, string> = {
  TEACHER: 'Professora',
  STUDENT: 'Aluno(a)',
  GUARDIAN: 'Responsável',
}

export const roleAvatarTone: Record<UserRole, string> = {
  TEACHER: 'bg-nature-botanic text-white',
  STUDENT: 'bg-languages-navy text-white',
  GUARDIAN: 'bg-humanities-terracotta text-white',
}

export const areaToneStyles: Record<AreaTone, { badge: string, border: string }> = {
  botanic: { badge: 'bg-botanic-soft text-nature-botanic', border: 'hover:border-nature-botanic/40' },
  navy: { badge: 'bg-navy-soft text-languages-navy', border: 'hover:border-languages-navy/40' },
  terracotta: { badge: 'bg-terracotta-soft text-humanities-terracotta', border: 'hover:border-humanities-terracotta/40' },
  amber: { badge: 'bg-amber-soft text-amber-ink', border: 'hover:border-nature-amber/60' },
}

export const sections: Record<SectionKey, Section> = {
  agenda: { key: 'agenda', label: 'Agenda', path: '/agenda', description: 'Aulas e compromissos', icon: 'calendar', tone: 'botanic', persona: 'welcome' },
  materiais: { key: 'materiais', label: 'Materiais', path: '/materiais', description: 'Conteúdos para estudar', icon: 'book', tone: 'navy', persona: 'reading' },
  envios: { key: 'envios', label: 'Envios', path: '/envios', description: 'Atividades enviadas', icon: 'upload', tone: 'terracotta', persona: 'welcome' },
  alunos: { key: 'alunos', label: 'Alunos', path: '/alunos', description: 'Sua turma', icon: 'users', tone: 'botanic', persona: 'welcome' },
  conversas: { key: 'conversas', label: 'Conversas', path: '/conversas', description: 'Mensagens e anexos', icon: 'chat', tone: 'amber', persona: 'welcome' },
  acompanhamento: { key: 'acompanhamento', label: 'Acompanhamento', path: '/acompanhamento', description: 'Progresso do aluno', icon: 'growth', tone: 'navy', persona: 'welcome' },
}

const menuByRole: Record<UserRole, SectionKey[]> = {
  TEACHER: ['agenda', 'materiais', 'envios', 'alunos', 'conversas'],
  STUDENT: ['agenda', 'materiais', 'envios', 'conversas'],
  GUARDIAN: ['acompanhamento', 'conversas'],
}

export function menuFor(role: UserRole): Section[] {
  return menuByRole[role].map((key) => sections[key])
}
