// 숫자 · 날짜 표시

const numberFormat = new Intl.NumberFormat('ko-KR')

export function formatCount(value: number | null | undefined): string {
  return value === null || value === undefined ? '-' : numberFormat.format(value)
}

/**
 * 서버 시각 읽기 — 서버는 시간대 없이 벽시계 값("2026-12-05T23:37:40.87")을 보내요.
 * 시간대가 없으면 브라우저의 현지 시각으로 읽어요 (한국에서 보면 한국 시각).
 */
export function parseServerDate(value: string | null | undefined): Date | null {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

const dateTimeFormat = new Intl.DateTimeFormat('ko-KR', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

/** 2026. 12. 05. 23:37 */
export function formatDateTime(value: string | Date | null | undefined): string {
  const date = value instanceof Date ? value : parseServerDate(value)
  return date ? dateTimeFormat.format(date) : '-'
}

const timeFormat = new Intl.DateTimeFormat('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false })

/** 23:37 */
export function formatTime(value: Date): string {
  return timeFormat.format(value)
}

/** 지금까지 얼마나 지났는지 — "방금" · "12분" · "3시간" · "2일" */
export function formatElapsed(from: Date, now: Date = new Date()): string {
  const minutes = Math.max(0, Math.floor((now.getTime() - from.getTime()) / 60000))
  if (minutes < 1) return '방금'
  if (minutes < 60) return `${minutes}분`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}시간`
  return `${Math.floor(hours / 24)}일`
}

/** 받침에 맞춰 주격 조사를 붙여요 — "경고가" · "차단이" */
export function withSubject(word: string): string {
  const last = word.charCodeAt(word.length - 1)
  const hasFinal = last >= 0xac00 && last <= 0xd7a3 && (last - 0xac00) % 28 !== 0
  return `${word}${hasFinal ? '이' : '가'}`
}
