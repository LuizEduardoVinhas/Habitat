import { EmptyState } from '../components/states'
import type { Section } from '../navigation'

export default function SectionPage({ section }: { section: Section }) {
  return (
    <section>
      <h1 className="mb-6 text-3xl font-semibold text-ink-900">{section.label}</h1>
      <EmptyState
        icon={section.icon}
        title={`${section.label} em construção`}
        message={`Nada por aqui ainda em ${section.label}. Esta seção será construída nas próximas etapas.`}
      />
    </section>
  )
}
