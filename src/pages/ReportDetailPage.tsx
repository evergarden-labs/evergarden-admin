//
// 신고 상세 (ADMIN-15) · 판정 (ADMIN-09 · 10) · 콘텐츠 내리기 (ADMIN-06 · 07 · 08)
// - 신고 사유와 신고당한 게시물 · 댓글의 실제 내용, 작성자를 보고 판정해요
// - 유효로 판정하면 신고당한 회원의 누적 유효 신고가 1 늘고, 1회면 경고 · 3회면 차단이 자동으로 걸려요
// - 판정과 콘텐츠 내리기는 따로예요 — 유효 판정만으로는 글이 내려가지 않아요
//
import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { ApiError } from '../api/client'
import {
  deleteComment,
  deletePost,
  getReport,
  reviewReport,
  type AdminReportDetail,
  type ReportReviewResult,
} from '../api/reports'
import { getUser } from '../api/users'
import { useLoad } from '../api/useLoad'
import { Badge } from '../components/Badge'
import { ReasonDialog } from '../components/ReasonDialog'
import { formatCount, formatDateTime, withSubject } from '../lib/format'
import {
  REPORT_REASON_LABEL,
  REPORT_STATUS_LABEL,
  REPORT_STATUS_TONE,
  REPORT_TARGET_LABEL,
  SANCTION_TYPE_LABEL,
  USER_STATUS_LABEL,
  USER_STATUS_TONE,
} from '../lib/labels'

type Action = 'valid' | 'reject' | 'delete'

/** 유효 판정 뒤 누적 횟수로 걸릴 자동 제재 (ADMIN-10: 1회 경고 · 3회 차단) */
function autoSanctionAfter(nextCount: number): string | null {
  if (nextCount === 1) return '경고'
  if (nextCount === 3) return '차단'
  return null
}

export function ReportDetailPage() {
  const { reportId: rawId } = useParams()
  const reportId = Number(rawId)
  const validId = Number.isInteger(reportId) && reportId > 0
  const location = useLocation()
  const back = (location.state as { back?: string } | null)?.back
  const backTo = back !== undefined ? `/reports${back ? `?${back}` : ''}` : '/reports'

  const report = useLoad(
    (signal) =>
      validId
        ? getReport(reportId, signal)
        : Promise.reject(new ApiError(404, 'REPORT_NOT_FOUND', '신고를 찾을 수 없어요.')),
    [reportId],
  )
  const data = report.data
  const targetUserId = data?.targetAuthor?.userId ?? 0
  // 신고당한 회원의 지금 상태 · 누적 — 유효 판정 전에 무엇이 일어날지 알려 주려고
  const target = useLoad((signal) => (targetUserId ? getUser(targetUserId, signal) : Promise.resolve(null)), [
    targetUserId,
  ])

  const [action, setAction] = useState<Action | null>(null)
  const [result, setResult] = useState<ReportReviewResult | null>(null)
  const [done, setDone] = useState<string | null>(null)

  function refresh() {
    report.reload()
    target.reload()
  }

  async function review(status: 'VALID' | 'REJECTED', note: string) {
    try {
      const reviewed = await reviewReport(reportId, status, note)
      setResult(reviewed)
      setDone(status === 'VALID' ? '유효로 판정했어요.' : '반려했어요.')
      setAction(null)
      refresh()
    } catch (e) {
      if (e instanceof ApiError && e.code === 'REPORT_ALREADY_REVIEWED') {
        setAction(null)
        setDone('이미 다른 관리자가 판정한 신고예요. 최신 내용으로 바꿨어요.')
        refresh()
        return
      }
      throw e
    }
  }

  async function removeTarget(reason: string) {
    if (!data) return
    try {
      if (data.targetType === 'POST') await deletePost(data.targetId, reason)
      else await deleteComment(data.targetId, reason)
    } catch (e) {
      // 그 사이에 작성자나 다른 관리자가 지웠으면 이미 내려간 것 — 화면만 맞춰요
      if (!(e instanceof ApiError && (e.code === 'POST_NOT_FOUND' || e.code === 'COMMENT_NOT_FOUND'))) throw e
    }
    setDone(`${REPORT_TARGET_LABEL[data.targetType]}을 내렸어요.`)
    setAction(null)
    refresh()
  }

  const targetLabel = data ? REPORT_TARGET_LABEL[data.targetType] : ''
  const currentCount = target.data?.validReportCount
  const nextSanction = currentCount !== undefined ? autoSanctionAfter(currentCount + 1) : null

  return (
    <section className="page">
      <Link to={backTo} className="back-link">
        ‹ 신고 목록
      </Link>

      {report.loading && <div className="card skeleton tall" aria-busy="true" />}

      {report.error && !data && (
        <div className="card error-card" role="alert">
          <p>{report.error.code === 'REPORT_NOT_FOUND' ? '신고를 찾을 수 없어요.' : report.error.message}</p>
          {report.error.code !== 'REPORT_NOT_FOUND' && (
            <button className="button small" onClick={report.reload}>
              다시 시도
            </button>
          )}
        </div>
      )}

      {data && (
        <>
          <header className="page-head">
            <div className="title-row">
              <h1 className="page-title">신고 #{data.reportId}</h1>
              <Badge tone={REPORT_STATUS_TONE[data.status]}>{REPORT_STATUS_LABEL[data.status]}</Badge>
            </div>
            {data.status === 'PENDING' && (
              <div className="page-actions">
                <button className="button small" onClick={() => { setDone(null); setAction('reject') }}>
                  반려
                </button>
                <button className="button small danger" onClick={() => { setDone(null); setAction('valid') }}>
                  유효
                </button>
              </div>
            )}
          </header>

          {done && (
            <div className="notice success" role="status">
              <p>{done}</p>
              {result && result.report.status === 'VALID' && (
                <p className="small">
                  {result.report.targetAuthor?.nickname ?? '신고된 회원'}님의 유효 신고는 이제{' '}
                  {formatCount(result.targetUserValidReportCount)}건이에요.
                  {result.appliedSanction
                    ? ` 기준에 닿아 ${withSubject(SANCTION_TYPE_LABEL[result.appliedSanction.type])} 자동으로 걸렸어요.`
                    : ' 자동 제재는 없었어요.'}
                </p>
              )}
            </div>
          )}
          {report.error && (
            <p className="notice" role="alert">
              새로 불러오지 못했어요. ({report.error.message})
            </p>
          )}

          <div className="detail-grid">
            <div className="card">
              <h2 className="card-title">신고 내용</h2>
              <dl className="info">
                <dt>사유</dt>
                <dd>
                  <strong>{REPORT_REASON_LABEL[data.reason]}</strong>
                </dd>
                {data.detail && (
                  <>
                    <dt>설명</dt>
                    <dd className="pre">{data.detail}</dd>
                  </>
                )}
                <dt>신고자</dt>
                <dd>
                  <Link to={`/users/${data.reporter.userId}`}>{data.reporter.nickname}</Link>
                </dd>
                <dt>접수</dt>
                <dd>{formatDateTime(data.createdAt)}</dd>
              </dl>
            </div>

            <div className="card">
              <h2 className="card-title">신고된 회원</h2>
              {data.targetAuthor ? (
                <dl className="info">
                  <dt>닉네임</dt>
                  <dd>
                    <Link to={`/users/${data.targetAuthor.userId}`}>{data.targetAuthor.nickname}</Link>
                  </dd>
                  <dt>상태</dt>
                  <dd>
                    {target.data ? (
                      <Badge tone={USER_STATUS_TONE[target.data.status]}>{USER_STATUS_LABEL[target.data.status]}</Badge>
                    ) : (
                      '-'
                    )}
                  </dd>
                  <dt>유효 신고</dt>
                  <dd>{currentCount !== undefined ? `${formatCount(currentCount)}건` : '-'}</dd>
                </dl>
              ) : (
                <p className="muted">작성자 정보가 없어요.</p>
              )}
            </div>
          </div>

          <h2 className="section-title">
            신고된 {targetLabel} <span className="muted small">#{data.targetId}</span>
          </h2>
          <TargetContent report={data} onDelete={() => { setDone(null); setAction('delete') }} />

          {data.status !== 'PENDING' && (
            <>
              <h2 className="section-title">판정</h2>
              <div className="card">
                <dl className="info">
                  <dt>결과</dt>
                  <dd>
                    <Badge tone={REPORT_STATUS_TONE[data.status]}>{REPORT_STATUS_LABEL[data.status]}</Badge>
                  </dd>
                  <dt>판정</dt>
                  <dd>
                    {data.reviewedByAdminName ?? '-'} · {formatDateTime(data.reviewedAt)}
                  </dd>
                  <dt>메모</dt>
                  <dd className="pre">{data.note || <span className="muted">없음</span>}</dd>
                </dl>
              </div>
            </>
          )}

          <ReasonDialog
            open={action === 'valid'}
            title="유효한 신고로 판정할까요?"
            description={
              <>
                <p>
                  {data.targetAuthor?.nickname ?? '신고된 회원'}님의 유효 신고가 1건 늘어요
                  {currentCount !== undefined && ` (${formatCount(currentCount)}건 → ${formatCount(currentCount + 1)}건)`}.
                </p>
                {nextSanction ? (
                  <p>
                    <strong>기준에 닿아 {withSubject(nextSanction)} 자동으로 걸려요.</strong>
                  </p>
                ) : (
                  <p>1건이면 경고, 3건이면 차단이 자동으로 걸려요.</p>
                )}
                <p className="muted">판정만으로 {targetLabel}이 내려가지는 않아요. 내리려면 아래에서 따로 내려 주세요.</p>
              </>
            }
            fieldLabel="메모"
            optional
            placeholder="판정 근거를 남겨 두면 나중에 보기 좋아요"
            confirmLabel="유효로 판정"
            danger
            onConfirm={(note) => review('VALID', note)}
            onClose={() => setAction(null)}
          />
          <ReasonDialog
            open={action === 'reject'}
            title="신고를 반려할까요?"
            description={<p>정책 위반이 아니라고 보고 닫아요. 신고된 회원에게는 아무 일도 없어요.</p>}
            fieldLabel="메모"
            optional
            placeholder="반려한 이유를 남겨 두면 나중에 보기 좋아요"
            confirmLabel="반려하기"
            onConfirm={(note) => review('REJECTED', note)}
            onClose={() => setAction(null)}
          />
          <ReasonDialog
            open={action === 'delete'}
            title={`이 ${targetLabel}을 내릴까요?`}
            description={
              <>
                <p>앱에서 바로 사라지고 되돌릴 수 없어요. 누가 왜 내렸는지는 기록돼요.</p>
                {data.targetType === 'COMMENT' && <p>답글이 달려 있으면 자리는 '삭제된 댓글'로 남아요.</p>}
                <p className="muted">신고 판정은 따로예요 — 내려도 신고는 그대로 남아 있어요.</p>
              </>
            }
            confirmLabel={`${targetLabel} 내리기`}
            danger
            placeholder="예) 욕설이 담긴 게시물이에요."
            onConfirm={removeTarget}
            onClose={() => setAction(null)}
          />
        </>
      )}
    </section>
  )
}

function TargetContent({ report, onDelete }: { report: AdminReportDetail; onDelete: () => void }) {
  const label = REPORT_TARGET_LABEL[report.targetType]
  if (report.targetDeleted) {
    return (
      <div className="card empty">
        이미 삭제된 {label}이에요.{report.status === 'PENDING' && ' 판정은 그대로 할 수 있어요.'}
      </div>
    )
  }
  return (
    <div className="card content-card">
      <p className="content-text">{report.targetContent || <span className="muted">내용이 없어요.</span>}</p>
      <div className="content-actions">
        <button className="button small danger" onClick={onDelete}>
          {label} 내리기
        </button>
      </div>
    </div>
  )
}
