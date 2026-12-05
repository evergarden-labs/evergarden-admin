// 관리자 대시보드 (ADMIN-03) — 운영 지표와 콘텐츠 지표 두 갈래 (ADR-035)
import { request } from './client'

export type AdminDashboard = {
  /** 운영 — 전체 회원 수 (탈퇴 제외) */
  totalUserCount: number
  /** 운영 — 오늘 가입한 회원 수 */
  newUserCountToday: number
  /** 운영 — 아직 판정하지 않은 신고 수. 0보다 크면 할 일이 있어요 */
  pendingReportCount: number
  /** 운영 — 경고 또는 차단 상태인 회원 수 */
  sanctionedUserCount: number
  /** 콘텐츠 — 아카이브 수 */
  totalArchiveCount: number
  /** 콘텐츠 — 여행 일정 수 */
  totalTripCount: number
  /** 콘텐츠 — 커뮤니티 게시물 수 (삭제 제외) */
  totalPostCount: number
  /** 운영 — 미처리 신고 중 가장 오래 기다린 것의 접수 시각 (없으면 null) */
  oldestPendingReportAt?: string | null
  /** 운영 — 이번 주(월요일 00:00부터) 차단한 횟수 */
  blockedCountThisWeek?: number
}

export function getDashboard(signal?: AbortSignal) {
  return request<AdminDashboard>('/admin/dashboard', { signal })
}
