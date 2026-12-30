import { useSession } from '../../auth/useSession'
import StudentAgenda from './StudentAgenda'
import TeacherAgenda from './TeacherAgenda'

export default function AgendaPage() {
  const { user } = useSession()
  if (!user) return null

  return (
    <section>
      <h1 className="mb-6 text-3xl font-semibold text-ink-900">Agenda</h1>
      {user.role === 'TEACHER' && <TeacherAgenda />}
      {user.role === 'STUDENT' && <StudentAgenda />}
    </section>
  )
}
