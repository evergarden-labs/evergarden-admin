//
// 화면에서 서버 데이터를 불러오는 훅
// - 처음 불러올 때는 loading, 실패하면 error (다시 시도는 reload)
// - 다시 불러오는 동안에는 이전 데이터를 그대로 보여주고 refreshing만 켜요
// - 화면을 떠나거나 deps가 바뀌면 이전 요청은 취소해요
//
import { useCallback, useEffect, useRef, useState } from 'react'
import { ApiError } from './client'

export type LoadState<T> = {
  data: T | null
  error: ApiError | null
  loading: boolean
  refreshing: boolean
  /** 마지막으로 성공한 시각 */
  loadedAt: Date | null
  reload: () => void
}

/**
 * @param load 불러오는 함수 (signal을 요청에 넘겨 주세요)
 * @param deps 바뀌면 다시 불러올 값들 — 문자열 · 숫자 같은 단순한 값만
 */
export function useLoad<T>(
  load: (signal: AbortSignal) => Promise<T>,
  deps: ReadonlyArray<string | number | boolean | null | undefined>,
): LoadState<T> {
  const [tick, setTick] = useState(0)
  // 지금 보여 줘야 할 요청 — 이 값이 끝난 요청(settledKey)과 다르면 불러오는 중
  const key = JSON.stringify([...deps, tick])

  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<ApiError | null>(null)
  const [settledKey, setSettledKey] = useState<string | null>(null)
  const [loadedAt, setLoadedAt] = useState<Date | null>(null)

  const loadRef = useRef(load)
  useEffect(() => {
    loadRef.current = load
  })

  useEffect(() => {
    const controller = new AbortController()
    loadRef
      .current(controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return
        setData(result)
        setError(null)
        setLoadedAt(new Date())
        setSettledKey(key)
      })
      .catch((e: unknown) => {
        if (controller.signal.aborted) return
        setError(e instanceof ApiError ? e : new ApiError(0, 'UNKNOWN', '불러오지 못했어요.'))
        setSettledKey(key)
      })
    return () => controller.abort()
  }, [key])

  const reload = useCallback(() => setTick((t) => t + 1), [])
  const pending = settledKey !== key

  return {
    data,
    error,
    loading: pending && data === null,
    refreshing: pending && data !== null,
    loadedAt,
    reload,
  }
}
