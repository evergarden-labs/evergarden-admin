// 서버 값 → 화면 글자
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
