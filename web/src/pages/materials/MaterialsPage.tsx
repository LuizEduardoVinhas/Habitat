import { Link } from 'react-router-dom'
import { useSession } from '../../auth/useSession'
import { EmptyState, ErrorState, LoadingState } from '../../components/states'
import MaterialCard from './MaterialCard'
import PublishMaterialForm from './PublishMaterialForm'
import { useMaterials } from './useMaterials'

export default function MaterialsPage() {
  const { user } = useSession()
  const { state, reload } = useMaterials()
  if (!user) return null

  const isTeacher = user.role === 'TEACHER'

  return (
    <section className="space-y-8">
      <h1 className="text-2xl font-semibold text-boutique-text sm:text-3xl">Materiais</h1>

      {isTeacher && <PublishMaterialForm onPublished={() => reload(false)} />}

      <section aria-label={isTeacher ? 'Materiais publicados' : 'Meus materiais'}>
        <h2 className="mb-4 text-xl font-semibold text-boutique-text">
          {isTeacher ? 'Materiais publicados' : 'Meus materiais'}
        </h2>
        {state.status === 'loading' && <LoadingState message="Carregando materiais..." />}
        {state.status === 'error' && <ErrorState message={state.message} onRetry={() => void reload()} />}
        {state.status === 'ready' && state.items.length === 0 && (
          <EmptyState
            persona="reading"
            title="Nenhum material por aqui ainda"
            message={isTeacher
              ? 'Publique o primeiro PDF pelo formulário acima para liberar o estudo aos alunos.'
              : 'Assim que a professora publicar novos PDFs, eles aparecerão aqui para você baixar.'}
          >
            {!isTeacher && <Link className="btn-outline" to="/">Voltar ao início</Link>}
          </EmptyState>
        )}
        {state.status === 'ready' && state.items.length > 0 && (
          <ul className="space-y-3">
            {state.items.map((item) => (
              <MaterialCard item={item} key={item.id} />
            ))}
          </ul>
        )}
      </section>
    </section>
  )
}
