// 관리자 로그인 · 로그아웃 (ADMIN-01 · 02)
import { request } from './client'

export type AdminSession = {
  accessToken: string
  /** 관리자는 재발급 토큰이 없어서 늘 null (ADR-063) */
  refreshToken: string | null
  adminName: string
}

export function login(loginId: string, password: string) {
  return request<AdminSession>('/admin/auth/login', { method: 'POST', body: { loginId, password } })
}

export function logout() {
  return request<null>('/admin/auth/logout', { method: 'POST' })
}
