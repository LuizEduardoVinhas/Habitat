import { useEffect, useState } from 'react'
import {
  getGuardianDashboard,
  listGuardianStudents,
  type GuardianDashboardData,
  type GuardianStudent,
} from '../../api/guardian'

export type StudentsState =
  | { status: 'loading' }
  | { status: 'error', message: string }
  | { status: 'ready', items: GuardianStudent[] }

export type DashboardState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error', message: string }
  | { status: 'ready', data: GuardianDashboardData }

type StoredDashboard =
  | { status: 'error', studentId: string, message: string }
  | { status: 'ready', studentId: string, data: GuardianDashboardData }

export function useGuardianStudents(skip = false) {
  const [state, setState] = useState<StudentsState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (skip) return
    let active = true
    void listGuardianStudents()
      .then((items) => { if (active) setState({ status: 'ready', items }) })
      .catch((error: unknown) => {
        if (!active) return
        setState({
          status: 'error',
          message: error instanceof Error
            ? error.message
            : 'Não foi possível carregar os alunos vinculados. Tente novamente.',
        })
      })
    return () => { active = false }
  }, [skip, attempt])

  const retry = () => {
    setState({ status: 'loading' })
    setAttempt((n) => n + 1)
  }

  return { state, retry }
}

export function useGuardianDashboard(studentId: string | null) {
  const [stored, setStored] = useState<StoredDashboard | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!studentId) return
    let active = true
    void getGuardianDashboard(studentId)
      .then((data) => { if (active) setStored({ status: 'ready', studentId, data }) })
      .catch((error: unknown) => {
        if (!active) return
        setStored({
          status: 'error',
          studentId,
          message: error instanceof Error
            ? error.message
            : 'Não foi possível carregar o acompanhamento do aluno. Tente novamente.',
        })
      })
    return () => { active = false }
  }, [studentId, attempt])

  const retry = () => {
    if (!studentId) return
    setStored(null)
    setAttempt((n) => n + 1)
  }

  let state: DashboardState
  if (!studentId) {
    state = { status: 'idle' }
  } else if (!stored || stored.studentId !== studentId) {
    state = { status: 'loading' }
  } else if (stored.status === 'error') {
    state = { status: 'error', message: stored.message }
  } else {
    state = { status: 'ready', data: stored.data }
  }

  return { state, retry }
}
