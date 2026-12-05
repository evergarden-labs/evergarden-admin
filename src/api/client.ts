//
// API 클라이언트
// - 모든 요청은 같은 주소의 /api 아래로 보내요 (개발: Vite 프록시, 운영: Caddy가 서버로 넘김)
// - 성공 응답은 {"data": ..., "meta": ...} 봉투, 실패는 {"error": {code, message, details}} 봉투
// - 401이면 로그인이 끝난 것으로 보고 onUnauthorized를 불러요 (관리자는 재발급 토큰이 없어요)
//

const API_PREFIX = '/api'

export type FieldError = { field: string; reason: string }

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly fields: FieldError[]

  constructor(status: number, code: string, message: string, fields: FieldError[] = []) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.fields = fields
  }
}

type Envelope<T, M> = { data: T; meta: M }
type ErrorEnvelope = {
  error?: { code?: string; message?: string; details?: { fields?: FieldError[] } | null }
}

let accessToken: string | null = null
let onUnauthorized: (() => void) | null = null

export function setAccessToken(token: string | null) {
  accessToken = token
}

/** 토큰이 만료되거나 거절됐을 때 부를 함수 (로그인 화면으로 돌려보내기) */
export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  body?: unknown
  query?: Record<string, string | number | undefined | null>
  signal?: AbortSignal
}

/** 봉투를 벗겨 data와 meta를 함께 돌려줘요 */
export async function requestWithMeta<T, M = null>(
  path: string,
  { method = 'GET', body, query, signal }: RequestOptions = {},
): Promise<Envelope<T, M>> {
  const url = new URL(API_PREFIX + path, window.location.origin)
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, String(value))
  }

  const headers: Record<string, string> = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`

  let response: Response
  try {
    response = await fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new ApiError(0, 'NETWORK', '서버에 연결할 수 없어요. 잠시 뒤 다시 시도해 주세요.')
  }

  const text = await response.text()
  let json: unknown = null
  if (text) {
    try {
      json = JSON.parse(text)
    } catch {
      json = null
    }
  }

  if (!response.ok) {
    const error = (json as ErrorEnvelope | null)?.error
    const apiError = new ApiError(
      response.status,
      error?.code ?? 'UNKNOWN',
      error?.message ?? fallbackMessage(response.status),
      error?.details?.fields ?? [],
    )
    // 로그인 요청 자체의 401(아이디 · 비밀번호 불일치)은 세션 만료가 아니에요
    if (response.status === 401 && accessToken && onUnauthorized) onUnauthorized()
    throw apiError
  }

  return (json ?? { data: null, meta: null }) as Envelope<T, M>
}

/** data만 필요할 때 */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  return (await requestWithMeta<T>(path, options)).data
}

function fallbackMessage(status: number): string {
  if (status === 401) return '다시 로그인해 주세요.'
  if (status === 403) return '관리자만 쓸 수 있어요.'
  if (status === 404) return '찾을 수 없어요.'
  if (status >= 500) return '서버에 문제가 생겼어요. 잠시 뒤 다시 시도해 주세요.'
  return '요청을 처리하지 못했어요.'
}
