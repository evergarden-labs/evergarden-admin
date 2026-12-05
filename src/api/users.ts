// 회원 관리 (ADMIN-04 · 05 · 11 · 12 · 13)
import { request, requestWithMeta } from './client'

export type UserStatus = 'ACTIVE' | 'WARNED' | 'BLOCKED' | 'WITHDRAWN'
export type SanctionType = 'WARNING' | 'BLOCK' | 'UNBLOCK'
/** AUTO는 누적 유효 신고로 시스템이 건 제재 (ADMIN-10) */
export type SanctionSource = 'MANUAL' | 'AUTO'

export type AdminUserSummary = {
  userId: number
  nickname: string
  status: UserStatus
  /** 유효로 판정된 누적 신고 수 — 1이면 경고, 3이면 차단 (ADMIN-10) */
  validReportCount: number
  createdAt: string
}

export type Sanction = {
  sanctionId: number
  userId: number
  type: SanctionType
  source: SanctionSource
  reason: string
  /** 자동 제재면 null */
  issuedByAdminName?: string | null
  createdAt: string
}

export type AdminUserDetail = AdminUserSummary & {
  socialProviders?: string[]
  postCount?: number
  commentCount?: number
  /** 최근 것이 앞에 */
  sanctions: Sanction[]
  withdrawnAt?: string | null
}

/** 번호 방식 목록의 페이지 정보 (page는 1부터) */
export type PageMeta = { page: number; size: number; totalElements: number; totalPages: number }

export const USER_PAGE_SIZE = 20

export function listUsers(
  params: { keyword?: string; status?: UserStatus | ''; page?: number },
  signal?: AbortSignal,
) {
  return requestWithMeta<AdminUserSummary[], PageMeta>('/admin/users', {
    query: { keyword: params.keyword?.trim(), status: params.status, page: params.page, size: USER_PAGE_SIZE },
    signal,
  })
}

export function getUser(userId: number, signal?: AbortSignal) {
  return request<AdminUserDetail>(`/admin/users/${userId}`, { signal })
}

/** 경고 — 사유는 회원에게 알림으로 그대로 가요 */
export function warnUser(userId: number, reason: string) {
  return request<Sanction>(`/admin/users/${userId}/warnings`, { method: 'POST', body: { reason } })
}

/** 차단 — 기간 없이 해제할 때까지. 사유는 회원이 로그인할 때 보여요 */
export function blockUser(userId: number, reason: string) {
  return request<Sanction>(`/admin/users/${userId}/blocks`, { method: 'POST', body: { reason } })
}

/** 차단 해제 — 차단 상태가 아니면 아무 일도 없이 200 */
export function unblockUser(userId: number, reason: string) {
  return request<AdminUserDetail>(`/admin/users/${userId}/blocks`, { method: 'DELETE', body: { reason } })
}
