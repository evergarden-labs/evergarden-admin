// 로그인 상태를 꺼내 쓰는 훅 — 상태는 AuthProvider(AuthContext.tsx)가 들고 있어요
import { createContext, useContext } from 'react'

export type StoredSession = { accessToken: string; adminName: string }

export type AuthState = {
  session: StoredSession | null
  /** 만료로 로그아웃됐는지 (로그인 화면 안내용) */
  expired: boolean
  login: (loginId: string, password: string) => Promise<void>
  logout: () => Promise<void>
}

export const AuthContext = createContext<AuthState | null>(null)

export function useAuth(): AuthState {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth는 AuthProvider 안에서만 써요')
  return context
}
