import { useCallback, useEffect, useState } from 'react'
import { listSubmissions, type Submission } from '../../api/submissions'

type State =
  | { status: 'loading' }
  | { status: 'error', message: string }
  | { status: 'ready', items: Submission[] }

function errorState(error: unknown): State {
  return {
    status: 'error',
    message: error instanceof Error
      ? error.message
      : 'Não foi possível carregar os envios. Verifique a conexão e tente novamente.',
  }
}

export function useSubmissions() {
  const [state, setState] = useState<State>({ status: 'loading' })

  const reload = useCallback(async (showLoading = true) => {
    if (showLoading) setState({ status: 'loading' })
    try {
      setState({ status: 'ready', items: await listSubmissions() })
    } catch (error) {
      setState(errorState(error))
    }
  }, [])

  useEffect(() => {
    let active = true
    void listSubmissions()
      .then((items) => { if (active) setState({ status: 'ready', items }) })
      .catch((error: unknown) => { if (active) setState(errorState(error)) })
    return () => { active = false }
  }, [])

  return { state, reload }
}
