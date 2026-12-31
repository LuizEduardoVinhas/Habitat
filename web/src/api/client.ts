const API_BASE_URL = '/api'

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown
}

export class ApiRequestError extends Error {
  readonly code: string
  readonly status: number
  readonly details?: unknown

  constructor(message: string, status: number, code: string, details?: unknown) {
    super(message)
    this.name = 'ApiRequestError'
    this.status = status
    this.code = code
    this.details = details
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json()
  } catch {
    throw new ApiRequestError(
      'A API retornou uma resposta inválida.',
      response.status,
      'INVALID_RESPONSE',
    )
  }
}

function apiError(response: Response, body: unknown): ApiRequestError {
  const errorBody = isRecord(body) && isRecord(body.error) ? body.error : null
  const message = typeof errorBody?.message === 'string'
    ? errorBody.message
    : `Não foi possível concluir a solicitação (HTTP ${response.status}).`

  return new ApiRequestError(
    message,
    response.status,
    typeof errorBody?.code === 'string' ? errorBody.code : 'REQUEST_FAILED',
    errorBody?.details,
  )
}

async function getCsrfToken(): Promise<string> {
  const response = await fetch(`${API_BASE_URL}/auth/csrf`, {
    credentials: 'include',
  })
  const body = await readJson(response)

  if (!response.ok) throw apiError(response, body)

  const data = isRecord(body) && isRecord(body.data) ? body.data : null
  const token = data?.csrfToken
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) {
    throw new ApiRequestError(
      'A API não retornou um token CSRF válido.',
      response.status,
      'INVALID_RESPONSE',
    )
  }

  return token
}

function filenameFromDisposition(header: string | null, fallback: string): string {
  if (!header) return fallback
  const utf8 = header.match(/filename\*=UTF-8''([^;]+)/i)
  if (utf8?.[1]) {
    try {
      return decodeURIComponent(utf8[1])
    } catch {
      return fallback
    }
  }
  const plain = header.match(/filename="([^"]+)"|filename=([^;]+)/i)
  return (plain?.[1] || plain?.[2] || fallback).trim()
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const method = (options.method || 'GET').toUpperCase()
  const headers = new Headers(options.headers)
  let body: BodyInit | undefined

  if (options.body instanceof FormData) {
    body = options.body
  } else if (options.body !== undefined) {
    headers.set('Content-Type', 'application/json')
    body = JSON.stringify(options.body)
  }

  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    headers.set('X-CSRF-Token', await getCsrfToken())
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    method,
    headers,
    body,
    credentials: 'include',
  })
  const responseBody = await readJson(response)

  if (!response.ok) throw apiError(response, responseBody)

  if (!isRecord(responseBody) || !isRecord(responseBody.data)) {
    throw new ApiRequestError(
      'A API retornou uma resposta fora do contrato.',
      response.status,
      'INVALID_RESPONSE',
    )
  }

  return responseBody.data as T
}

export async function apiDownload(path: string, fallbackFilename = 'arquivo'): Promise<void> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    credentials: 'include',
  })

  if (!response.ok) {
    let body: unknown = null
    try {
      body = await response.json()
    } catch {
      body = null
    }
    throw apiError(response, body)
  }

  const blob = await response.blob()
  const filename = filenameFromDisposition(response.headers.get('content-disposition'), fallbackFilename)
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
