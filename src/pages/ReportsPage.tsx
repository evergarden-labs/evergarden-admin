//
// 신고 목록 (ADMIN-14) — 기본은 미처리 먼저, 접수 순서대로. 상태로 거르기 · 번호 페이지
// 조건은 주소(?status=&page=)에 담아요 — 대시보드의 [신고 처리하러 가기]는 ?status=PENDING
//
import { Link, useNavigate, useSearchParams } from 'react-router'
import { listReports, type ReportStatus } from '../api/reports'
import { useLoad } from '../api/useLoad'
import { Badge } from '../components/Badge'
import { Pagination } from '../components/Pagination'
import { formatCount, formatDateTime } from '../lib/format'
import { REPORT_REASON_LABEL, REPORT_STATUS_LABEL, REPORT_STATUS_TONE, REPORT_TARGET_LABEL } from '../lib/labels'

const STATUS_FILTERS: { value: ReportStatus | ''; label: string }[] = [
  { value: '', label: '전체' },
  { value: 'PENDING', label: '미처리' },
  { value: 'VALID', label: '유효' },
  { value: 'REJECTED', label: '반려' },
]

function readStatus(value: string | null): ReportStatus | '' {
  return STATUS_FILTERS.some((f) => f.value === value) ? (value as ReportStatus) : ''
}

export function ReportsPage() {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const status = readStatus(params.get('status'))
  const page = Math.max(1, Number(params.get('page')) || 1)

  const { data, error, loading, refreshing, reload } = useLoad(
    (signal) => listReports({ status, page }, signal),
    [status, page],
  )

  function update(next: { status?: ReportStatus | ''; page?: number }) {
    const merged = { status, page: 1, ...next }
    const search = new URLSearchParams()
    if (merged.status) search.set('status', merged.status)
    if (merged.page > 1) search.set('page', String(merged.page))
    setParams(search)
  }

  const reports = data?.data ?? []
  const meta = data?.meta
  const openDetail = (reportId: number) => navigate(`/reports/${reportId}`, { state: { back: params.toString() } })

  return (
    <section className="page">
      <header className="page-head">
        <h1 className="page-title">신고</h1>
        <div className="page-actions">
          {meta && <span className="muted small">{formatCount(meta.totalElements)}건</span>}
          <button className="button ghost small" onClick={reload} disabled={loading || refreshing}>
            {refreshing ? '불러오는 중…' : '새로고침'}
          </button>
        </div>
      </header>

      <div className="toolbar">
        <div className="chips" role="group" aria-label="상태로 거르기">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.value || 'all'}
              className={f.value === status ? 'chip selected' : 'chip'}
              aria-pressed={f.value === status}
              onClick={() => update({ status: f.value })}
            >
              {f.label}
            </button>
          ))}
        </div>
        {!status && <span className="muted small">미처리 신고가 먼저, 오래된 순서로 나와요</span>}
      </div>

      {error && !data && (
        <div className="card error-card" role="alert">
          <p>{error.message}</p>
          <button className="button small" onClick={reload}>
            다시 시도
          </button>
        </div>
      )}
      {error && data && (
        <p className="notice" role="alert">
          새로 불러오지 못했어요. ({error.message})
        </p>
      )}

      {(loading || data) && (
        <div className={refreshing ? 'table-wrap dim' : 'table-wrap'} aria-busy={loading || refreshing}>
          <table className="table">
            <thead>
              <tr>
                <th scope="col">상태</th>
                <th scope="col">대상</th>
                <th scope="col">사유</th>
                <th scope="col">신고된 회원</th>
                <th scope="col">신고자</th>
                <th scope="col">접수</th>
              </tr>
            </thead>
            <tbody>
              {loading &&
                Array.from({ length: 5 }, (_, i) => (
                  <tr key={i}>
                    <td colSpan={6}>
                      <div className="row-skeleton skeleton" />
                    </td>
                  </tr>
                ))}
              {!loading &&
                reports.map((r) => (
                  <tr key={r.reportId} className="clickable" onClick={() => openDetail(r.reportId)}>
                    <td>
                      <Badge tone={REPORT_STATUS_TONE[r.status]}>{REPORT_STATUS_LABEL[r.status]}</Badge>
                    </td>
                    <td>
                      <Link
                        to={`/reports/${r.reportId}`}
                        state={{ back: params.toString() }}
                        onClick={(e) => e.stopPropagation()}
                        className="row-link"
                      >
                        {REPORT_TARGET_LABEL[r.targetType]} #{r.targetId}
                      </Link>
                    </td>
                    <td>
                      {REPORT_REASON_LABEL[r.reason]}
                      {r.detail && (
                        <span className="muted small ellipsis" title={r.detail}>
                          {' '}
                          · {r.detail}
                        </span>
                      )}
                    </td>
                    <td>{r.targetAuthor?.nickname ?? <span className="muted">-</span>}</td>
                    <td className="muted">{r.reporter.nickname}</td>
                    <td className="muted">{formatDateTime(r.createdAt)}</td>
                  </tr>
                ))}
              {!loading && reports.length === 0 && (
                <tr>
                  <td colSpan={6} className="empty-row">
                    {status === 'PENDING' ? '처리할 신고가 없어요.' : status ? '조건에 맞는 신고가 없어요.' : '아직 들어온 신고가 없어요.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {meta && <Pagination page={meta.page} totalPages={meta.totalPages} onChange={(p) => update({ page: p })} />}
    </section>
  )
}
