//
// 회원 상세 (ADMIN-13) — 가입 정보 · 누적 신고 · 제재 이력, 그리고 제재
// - 경고 (ADMIN-04): 사유가 회원에게 알림으로 가요. 차단 중이면 상태는 차단 그대로, 이력만 남아요
// - 차단 (ADMIN-05): 기간 없이 해제할 때까지. 바로 로그아웃되고, 로그인하면 사유를 봐요
// - 차단 해제 (ADMIN-11): 사유는 이력에만 남아요 (회원에게 안 보여요)
// - 탈퇴한 회원은 이력만 볼 수 있어요
//
import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { ApiError } from '../api/client'
import { blockUser, getUser, unblockUser, warnUser, type AdminUserDetail } from '../api/users'
import { useLoad } from '../api/useLoad'
import { Badge } from '../components/Badge'
import { ReasonDialog } from '../components/ReasonDialog'
import { formatCount, formatDateTime } from '../lib/format'
import {
  PROVIDER_LABEL,
  SANCTION_SOURCE_LABEL,
  SANCTION_TYPE_LABEL,
  SANCTION_TYPE_TONE,
  USER_STATUS_LABEL,
  USER_STATUS_TONE,
} from '../lib/labels'

type Action = 'warn' | 'block' | 'unblock'

export function UserDetailPage() {
  const { userId: rawId } = useParams()
  const userId = Number(rawId)
  const validId = Number.isInteger(userId) && userId > 0
  const location = useLocation()
  const back = (location.state as { back?: string } | null)?.back
  const backTo = back ? `/users?${back}` : '/users'

  const { data, error, loading, reload } = useLoad(
    (signal) =>
      validId ? getUser(userId, signal) : Promise.reject(new ApiError(404, 'USER_NOT_FOUND', '회원을 찾을 수 없어요.')),
    [userId],
  )
  const [action, setAction] = useState<Action | null>(null)
  const [done, setDone] = useState<string | null>(null)

  async function confirm(reason: string) {
    if (!data) return
    if (action === 'warn') await warnUser(data.userId, reason)
    if (action === 'block') await blockUser(data.userId, reason)
    if (action === 'unblock') await unblockUser(data.userId, reason)
    setDone(
      action === 'warn'
        ? `${data.nickname}님에게 경고했어요.`
        : action === 'block'
          ? `${data.nickname}님을 차단했어요.`
          : `${data.nickname}님의 차단을 풀었어요.`,
    )
    setAction(null)
    reload()
  }

  return (
    <section className="page">
      <Link to={backTo} className="back-link">
        ‹ 회원 목록
      </Link>

      {loading && <div className="card skeleton tall" aria-busy="true" />}

      {error && !data && (
        <div className="card error-card" role="alert">
          <p>{error.code === 'USER_NOT_FOUND' ? '회원을 찾을 수 없어요.' : error.message}</p>
          {error.code !== 'USER_NOT_FOUND' && (
            <button className="button small" onClick={reload}>
              다시 시도
            </button>
          )}
        </div>
      )}

      {data && (
        <>
          <header className="page-head">
            <div className="title-row">
              <h1 className="page-title">{data.nickname}</h1>
              <Badge tone={USER_STATUS_TONE[data.status]}>{USER_STATUS_LABEL[data.status]}</Badge>
            </div>
            <Actions user={data} onAction={(a) => { setDone(null); setAction(a) }} />
          </header>

          {done && (
            <p className="notice success" role="status">
              {done}
            </p>
          )}
          {error && (
            <p className="notice" role="alert">
              새로 불러오지 못했어요. ({error.message})
            </p>
          )}

          <div className="detail-grid">
            <div className="card">
              <h2 className="card-title">가입 정보</h2>
              <dl className="info">
                <dt>회원 번호</dt>
                <dd>#{data.userId}</dd>
                <dt>가입</dt>
                <dd>{formatDateTime(data.createdAt)}</dd>
                <dt>로그인</dt>
                <dd>
                  {data.socialProviders?.length
                    ? data.socialProviders.map((p) => PROVIDER_LABEL[p] ?? p).join(' · ')
                    : '-'}
                </dd>
                {data.withdrawnAt && (
                  <>
                    <dt>탈퇴</dt>
                    <dd>{formatDateTime(data.withdrawnAt)}</dd>
                  </>
                )}
              </dl>
            </div>
            <div className="card">
              <h2 className="card-title">활동 · 신고</h2>
              <dl className="info">
                <dt>유효 신고</dt>
                <dd>
                  <strong>{formatCount(data.validReportCount)}건</strong>
                  <span className="muted small"> · 1건이면 경고, 3건이면 차단돼요</span>
                </dd>
                <dt>게시물</dt>
                <dd>{formatCount(data.postCount)}개</dd>
                <dt>댓글</dt>
                <dd>{formatCount(data.commentCount)}개</dd>
              </dl>
            </div>
          </div>

          <h2 className="section-title">제재 이력</h2>
          {data.sanctions.length === 0 ? (
            <div className="card empty">제재 이력이 없어요.</div>
          ) : (
            <ol className="timeline">
              {data.sanctions.map((s) => (
                <li key={s.sanctionId} className="timeline-item">
                  <div className="timeline-head">
                    <Badge tone={SANCTION_TYPE_TONE[s.type]}>{SANCTION_TYPE_LABEL[s.type]}</Badge>
                    <span className="muted small">
                      {formatDateTime(s.createdAt)} ·{' '}
                      {s.source === 'AUTO' ? SANCTION_SOURCE_LABEL.AUTO : (s.issuedByAdminName ?? SANCTION_SOURCE_LABEL.MANUAL)}
                    </span>
                  </div>
                  <p className="timeline-reason">{s.reason}</p>
                </li>
              ))}
            </ol>
          )}

          <ReasonDialog
            open={action === 'warn'}
            title={`${data.nickname}님에게 경고할까요?`}
            description={
              <>
                <p>사유는 회원에게 <strong>알림으로 그대로</strong> 가요.</p>
                {data.status === 'BLOCKED' && <p>지금 차단 중이라 상태는 차단 그대로 두고 이력만 남아요.</p>}
              </>
            }
            confirmLabel="경고하기"
            placeholder="예) 커뮤니티 운영 정책(욕설 금지)을 어겼어요."
            onConfirm={confirm}
            onClose={() => setAction(null)}
          />
          <ReasonDialog
            open={action === 'block'}
            title={`${data.nickname}님을 차단할까요?`}
            description={
              <>
                <p>바로 로그아웃되고, 차단을 풀 때까지 앱을 쓸 수 없어요. 기간은 없어요.</p>
                <p>사유는 회원이 로그인할 때 <strong>그대로 보여요</strong>.</p>
              </>
            }
            confirmLabel="차단하기"
            danger
            placeholder="예) 반복된 욕설로 신고가 쌓였어요."
            onConfirm={confirm}
            onClose={() => setAction(null)}
          />
          <ReasonDialog
            open={action === 'unblock'}
            title={`${data.nickname}님의 차단을 풀까요?`}
            description={<p>다시 앱을 쓸 수 있어요. 사유는 제재 이력에만 남고 회원에게는 보이지 않아요.</p>}
            confirmLabel="차단 풀기"
            placeholder="예) 이의 신청을 확인했어요."
            onConfirm={confirm}
            onClose={() => setAction(null)}
          />
        </>
      )}
    </section>
  )
}

function Actions({ user, onAction }: { user: AdminUserDetail; onAction: (action: Action) => void }) {
  if (user.status === 'WITHDRAWN') return <span className="muted small">탈퇴한 회원은 이력만 볼 수 있어요</span>
  return (
    <div className="page-actions">
      <button className="button small" onClick={() => onAction('warn')}>
        경고
      </button>
      {user.status === 'BLOCKED' ? (
        <button className="button small primary" onClick={() => onAction('unblock')}>
          차단 풀기
        </button>
      ) : (
        <button className="button small danger" onClick={() => onAction('block')}>
          차단
        </button>
      )}
    </div>
  )
}
