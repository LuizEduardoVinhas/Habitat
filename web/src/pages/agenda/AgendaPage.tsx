import { useSession } from '../../auth/useSession'
import StudentAgenda from './StudentAgenda'
import TeacherAgenda from './TeacherAgenda'

export default function AgendaPage() {
  const { user } = useSession()
  if (!user) return null

  return (
    <section>
      <h1 className="mb-6 text-2xl font-semibold text-boutique-text sm:text-3xl">Agenda</h1>
      {user.role === 'TEACHER' && <TeacherAgenda />}
      {user.role === 'STUDENT' && <StudentAgenda />}
    </section>
  )
}
