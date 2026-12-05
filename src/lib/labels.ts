// 서버 값 → 화면 글자
import type { ReportReason, ReportStatus, ReportTargetType } from '../api/reports'
import type { SanctionSource, SanctionType, UserStatus } from '../api/users'

export const USER_STATUS_LABEL: Record<UserStatus, string> = {
  ACTIVE: '정상',
  WARNED: '경고',
  BLOCKED: '차단',
  WITHDRAWN: '탈퇴',
}

/** 배지 색 (index.css의 .tone-*) */
export const USER_STATUS_TONE: Record<UserStatus, string> = {
  ACTIVE: 'green',
  WARNED: 'yellow',
  BLOCKED: 'red',
  WITHDRAWN: 'gray',
}

export const SANCTION_TYPE_LABEL: Record<SanctionType, string> = {
  WARNING: '경고',
  BLOCK: '차단',
  UNBLOCK: '차단 해제',
}

export const SANCTION_TYPE_TONE: Record<SanctionType, string> = {
  WARNING: 'yellow',
  BLOCK: 'red',
  UNBLOCK: 'green',
}

export const SANCTION_SOURCE_LABEL: Record<SanctionSource, string> = {
  MANUAL: '관리자',
  AUTO: '자동(신고 누적)',
}

export const PROVIDER_LABEL: Record<string, string> = {
  kakao: '카카오',
  naver: '네이버',
  google: '구글',
}

// ---------- 신고 ----------

export const REPORT_STATUS_LABEL: Record<ReportStatus, string> = {
  PENDING: '미처리',
  VALID: '유효',
  REJECTED: '반려',
}

export const REPORT_STATUS_TONE: Record<ReportStatus, string> = {
  PENDING: 'yellow',
  VALID: 'red',
  REJECTED: 'gray',
}

export const REPORT_REASON_LABEL: Record<ReportReason, string> = {
  OBSCENE: '음란물',
  ABUSE: '욕설 · 혐오',
  SPAM: '광고 · 도배',
  FALSE_INFO: '허위 정보',
  ETC: '기타',
}

export const REPORT_TARGET_LABEL: Record<ReportTargetType, string> = {
  POST: '게시물',
  COMMENT: '댓글',
}
