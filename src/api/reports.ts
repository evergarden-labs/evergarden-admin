// 신고 검토 (ADMIN-09 · 10 · 14 · 15) · 콘텐츠 삭제 (ADMIN-06 · 07 · 08)
import { request, requestWithMeta } from './client'
import type { PageMeta, Sanction } from './users'

export type ReportStatus = 'PENDING' | 'VALID' | 'REJECTED'
export type ReportReason = 'OBSCENE' | 'ABUSE' | 'SPAM' | 'FALSE_INFO' | 'ETC'
/** 대댓글도 COMMENT로 와요 (같은 저장소) */
export type ReportTargetType = 'POST' | 'COMMENT'

export type Author = { userId: number; nickname: string; profileImageUrl?: string | null }

export type AdminReportSummary = {
  reportId: number
  targetType: ReportTargetType
  targetId: number
  targetAuthor?: Author | null
  reason: ReportReason
  /** 신고자가 덧붙인 설명 */
  detail?: string | null
  status: ReportStatus
  reporter: Author
  createdAt: string
}

export type AdminReportDetail = AdminReportSummary & {
  /** 신고당한 게시물 · 댓글의 실제 내용 (삭제됐으면 null) */
  targetContent?: string | null
  targetDeleted?: boolean
  reviewedByAdminName?: string | null
  reviewedAt?: string | null
  note?: string | null
}

export type ReportReviewResult = {
  report: AdminReportDetail
  /** 판정 후 신고당한 회원의 누적 유효 신고 수 */
  targetUserValidReportCount: number
  /** 누적이 기준(1회 경고 · 3회 차단)에 닿아 자동으로 걸린 제재 — 없으면 null */
  appliedSanction?: Sanction | null
}

export const REPORT_PAGE_SIZE = 20

/** status를 비우면 미처리 먼저, 접수 순서대로 */
export function listReports(params: { status?: ReportStatus | ''; page?: number }, signal?: AbortSignal) {
  return requestWithMeta<AdminReportSummary[], PageMeta>('/admin/reports', {
    query: { status: params.status, page: params.page, size: REPORT_PAGE_SIZE },
    signal,
  })
}

export function getReport(reportId: number, signal?: AbortSignal) {
  return request<AdminReportDetail>(`/admin/reports/${reportId}`, { signal })
}

/** 유효로 판정하면 자동 제재가 이어질 수 있어요 (ADMIN-10) */
export function reviewReport(reportId: number, status: 'VALID' | 'REJECTED', note?: string) {
  return request<ReportReviewResult>(`/admin/reports/${reportId}`, {
    method: 'PATCH',
    body: { status, note: note?.trim() ? note.trim() : null },
  })
}

/** 게시물 내리기 (ADMIN-06) */
export function deletePost(postId: number, reason: string) {
  return request<null>(`/admin/posts/${postId}`, { method: 'DELETE', body: { reason } })
}

/**
 * 댓글 · 대댓글 내리기 (ADMIN-07 · 08)
 * 신고는 대댓글도 COMMENT로 알려 줘서 구분할 수 없어요. 서버는 두 경로를 같은 로직으로 처리해요.
 */
export function deleteComment(commentId: number, reason: string) {
  return request<null>(`/admin/comments/${commentId}`, { method: 'DELETE', body: { reason } })
}
