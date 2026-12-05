//
// 관리자 로그인 상태
// - 토큰은 sessionStorage에 둬요: 새로고침해도 남고, 탭(브라우저)을 닫으면 지워져요
// - 재발급 토큰이 없어서, 토큰이 만료되거나 거절되면(401) 바로 로그인 화면으로 돌아가요
//
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import * as authApi from '../api/auth'
import { setAccessToken, setUnauthorizedHandler } from '../api/client'
import { AuthContext, type StoredSession } from './useAuth'

const STORAGE_KEY = 'eg-admin-session'

/** 저장해 둔 로그인 — 시간이 이미 지났으면 지우고 expired로 알려요 */
function readStored(): { session: StoredSession | null; expired: boolean } {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return { session: null, expired: false }
    const parsed = JSON.parse(raw) as StoredSession
    if (!parsed.accessToken) throw new Error('토큰 없음')
    if (msUntilExpiry(parsed.accessToken) <= 0) {
      sessionStorage.removeItem(STORAGE_KEY)
      return { session: null, expired: true }
    }
    return { session: parsed, expired: false }
  } catch {
    sessionStorage.removeItem(STORAGE_KEY)
    return { session: null, expired: false }
  }
}

/** JWT의 exp까지 남은 시간(ms) — 못 읽으면 무한대로 보고 서버에 맡겨요(401이면 그때 로그아웃) */
function msUntilExpiry(token: string): number {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
    return typeof payload.exp === 'number' ? payload.exp * 1000 - Date.now() : Infinity
  } catch {
    return Infinity
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [initial] = useState(readStored)
  const [session, setSession] = useState<StoredSession | null>(() => {
    setAccessToken(initial.session?.accessToken ?? null)
    return initial.session
  })
  const [expired, setExpired] = useState(initial.expired)

  const clear = useCallback(() => {
    sessionStorage.removeItem(STORAGE_KEY)
    setAccessToken(null)
    setSession(null)
  }, [])

  // 화면을 켜 둔 채 시간이 끝나면 요청을 보내기 전에 로그인 화면으로
  useEffect(() => {
    if (!session) return
    const left = msUntilExpiry(session.accessToken)
    if (!Number.isFinite(left)) return
    // setTimeout은 약 24.8일까지만 — 관리자 토큰은 그보다 훨씬 짧아요
    const timer = window.setTimeout(() => {
      clear()
      setExpired(true)
    }, Math.max(0, Math.min(left, 2_147_000_000)))
    return () => window.clearTimeout(timer)
  }, [session, clear])

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clear()
      setExpired(true)
    })
    return () => setUnauthorizedHandler(null)
  }, [clear])

  const login = useCallback(async (loginId: string, password: string) => {
    const result = await authApi.login(loginId, password)
    const next = { accessToken: result.accessToken, adminName: result.adminName }
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    setAccessToken(next.accessToken)
    setExpired(false)
    setSession(next)
  }, [])

  const logout = useCallback(async () => {
    // 서버는 지울 토큰이 없어서 실패해도 화면에서는 그대로 로그아웃해요
    try {
      await authApi.logout()
    } catch {
      /* 무시 */
    }
    setExpired(false)
    clear()
  }, [clear])

  const value = useMemo(() => ({ session, expired, login, logout }), [session, expired, login, logout])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
