//
// 대시보드 (ADMIN-03)
// - 맨 위: 지금 처리할 일 — 미처리 신고 수와 가장 오래 기다린 신고 (있으면 눈에 띄게)
// - 운영 지표: 회원 · 오늘 가입 · 제재 중 · 이번 주 차단
// - 콘텐츠 지표: 아카이브 · 여행 일정 · 게시물
//
import { Link } from 'react-router'
import { getDashboard, type AdminDashboard } from '../api/dashboard'
import { useLoad } from '../api/useLoad'
import { formatCount, formatDateTime, formatElapsed, formatTime, parseServerDate } from '../lib/format'

export function DashboardPage() {
  const { data, error, loading, refreshing, loadedAt, reload } = useLoad((signal) => getDashboard(signal), [])

  return (
    <section className="page">
      <header className="page-head">
        <h1 className="page-title">대시보드</h1>
        <div className="page-actions">
          {loadedAt && <span className="muted small">{formatTime(loadedAt)} 기준</span>}
          <button className="button ghost small" onClick={reload} disabled={loading || refreshing}>
            {refreshing ? '불러오는 중…' : '새로고침'}
          </button>
        </div>
      </header>

      {loading && <DashboardSkeleton />}

      {!loading && error && !data && (
        <div className="card error-card" role="alert">
          <p>{error.message}</p>
          <button className="button small" onClick={reload}>
            다시 시도
          </button>
        </div>
      )}

      {data && (
        <>
          {error && (
            <p className="notice" role="alert">
              새로 불러오지 못했어요. 아래는 {loadedAt ? formatTime(loadedAt) : '이전'} 기준이에요. ({error.message})
            </p>
          )}
          <PendingReports data={data} />

          <h2 className="section-title">운영</h2>
          <div className="stat-grid">
            <Stat label="전체 회원" value={data.totalUserCount} hint="탈퇴한 회원 제외" to="/users" />
            <Stat label="오늘 가입" value={data.newUserCountToday} />
            <Stat
              label="제재 중인 회원"
              value={data.sanctionedUserCount}
              hint="경고 또는 차단 상태"
              to="/users"
            />
            <Stat label="이번 주 차단" value={data.blockedCountThisWeek} hint="월요일 00:00부터" />
          </div>

          <h2 className="section-title">콘텐츠</h2>
          <div className="stat-grid">
            <Stat label="아카이브" value={data.totalArchiveCount} />
            <Stat label="여행 일정" value={data.totalTripCount} />
            <Stat label="커뮤니티 게시물" value={data.totalPostCount} hint="삭제된 것 제외" />
          </div>
        </>
      )}
    </section>
  )
}

/** 지금 처리할 일 — 미처리 신고 */
function PendingReports({ data }: { data: AdminDashboard }) {
  const count = data.pendingReportCount
  const oldest = parseServerDate(data.oldestPendingReportAt)

  if (count === 0) {
    return (
      <div className="todo-card calm">
        <div>
          <p className="todo-label">처리할 신고</p>
          <p className="todo-title">지금은 처리할 신고가 없어요</p>
        </div>
        <Link className="button ghost small" to="/reports">
          신고 기록 보기
        </Link>
      </div>
    )
  }

  return (
    <div className="todo-card alert">
      <div>
        <p className="todo-label">처리할 신고</p>
        <p className="todo-title">
          <strong className="todo-count">{formatCount(count)}건</strong>이 판정을 기다리고 있어요
        </p>
        {oldest && (
          <p className="todo-sub">
            가장 오래된 신고는 {formatElapsed(oldest)}째 기다리는 중이에요 · {formatDateTime(oldest)} 접수
          </p>
        )}
      </div>
      <Link className="button primary" to="/reports?status=PENDING">
        신고 처리하러 가기
      </Link>
    </div>
  )
}

function Stat({ label, value, hint, to }: { label: string; value: number | undefined; hint?: string; to?: string }) {
  const body = (
    <>
      <span className="stat-label">{label}</span>
      <span className="stat-value">{formatCount(value)}</span>
      {hint && <span className="stat-hint">{hint}</span>}
    </>
  )
  return to ? (
    <Link className="stat-card link" to={to}>
      {body}
    </Link>
  ) : (
    <div className="stat-card">{body}</div>
  )
}

function DashboardSkeleton() {
  return (
    <div aria-busy="true" aria-label="불러오는 중">
      <div className="todo-card skeleton" />
      <div className="stat-grid">
        {Array.from({ length: 7 }, (_, i) => (
          <div key={i} className="stat-card skeleton" />
        ))}
      </div>
    </div>
  )
}
