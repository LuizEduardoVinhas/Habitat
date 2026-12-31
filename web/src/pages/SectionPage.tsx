import { Link } from 'react-router-dom'
import { EmptyState } from '../components/states'
import type { Section } from '../navigation'

export default function SectionPage({ section }: { section: Section }) {
  return (
    <section>
      <h1 className="mb-6 text-2xl font-semibold text-boutique-text sm:text-3xl">{section.label}</h1>
      <EmptyState
        persona={section.persona}
        title={`${section.label} em construção`}
        message={`Nada por aqui ainda em ${section.label}. Esta seção será construída nas próximas etapas.`}
      >
        <Link className="btn-outline" to="/">Voltar ao início</Link>
      </EmptyState>
    </section>
  )
}
