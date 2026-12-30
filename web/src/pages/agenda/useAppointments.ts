import { useCallback, useEffect, useState } from 'react'
import { listAppointments, type Appointment } from '../../api/appointments'

type State =
  | { status: 'loading' }
  | { status: 'error', message: string }
  | { status: 'ready', items: Appointment[] }

function errorState(error: unknown): State {
  return {
    status: 'error',
    message: error instanceof Error
      ? error.message
      : 'Não foi possível carregar a agenda. Verifique a conexão e tente novamente.',
  }
}

export function useAppointments() {
  const [state, setState] = useState<State>({ status: 'loading' })

  // showLoading=false atualiza a lista sem trocar pelo "carregando" (depois de uma ação).
  const reload = useCallback(async (showLoading = true) => {
    if (showLoading) setState({ status: 'loading' })
    try {
      setState({ status: 'ready', items: await listAppointments() })
    } catch (error) {
      setState(errorState(error))
    }
  }, [])

  useEffect(() => {
    let active = true
    void listAppointments()
      .then((items) => { if (active) setState({ status: 'ready', items }) })
      .catch((error: unknown) => { if (active) setState(errorState(error)) })
    return () => { active = false }
  }, [])

  return { state, reload }
}
