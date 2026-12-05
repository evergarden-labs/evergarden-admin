//
// 회원 목록 (ADMIN-12) — 닉네임 검색 · 상태 거르기 · 번호 페이지
// 조건은 주소(?keyword=&status=&page=)에 담아서, 상세에 갔다 돌아와도 그대로예요
//
import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { listUsers, type UserStatus } from '../api/users'
import { useLoad } from '../api/useLoad'
import { Badge } from '../components/Badge'
import { Pagination } from '../components/Pagination'
import { formatCount, formatDateTime } from '../lib/format'
import { USER_STATUS_LABEL, USER_STATUS_TONE } from '../lib/labels'

const STATUS_FILTERS: { value: UserStatus | ''; label: string }[] = [
  { value: '', label: '전체' },
  { value: 'ACTIVE', label: '정상' },
  { value: 'WARNED', label: '경고' },
  { value: 'BLOCKED', label: '차단' },
  { value: 'WITHDRAWN', label: '탈퇴' },
]

function readStatus(value: string | null): UserStatus | '' {
  return STATUS_FILTERS.some((f) => f.value === value) ? (value as UserStatus) : ''
}

export function UsersPage() {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const keyword = params.get('keyword') ?? ''
  const status = readStatus(params.get('status'))
  const page = Math.max(1, Number(params.get('page')) || 1)

  const [draft, setDraft] = useState(keyword)
  const [syncedKeyword, setSyncedKeyword] = useState(keyword)
  // 주소가 바뀌면(뒤로 가기 등) 검색칸도 맞춰요
  if (syncedKeyword !== keyword) {
    setSyncedKeyword(keyword)
    setDraft(keyword)
  }

  const { data, error, loading, refreshing, reload } = useLoad(
    (signal) => listUsers({ keyword, status, page }, signal),
    [keyword, status, page],
  )

  function update(next: { keyword?: string; status?: UserStatus | ''; page?: number }) {
    const merged = { keyword, status, page: 1, ...next }
    const search = new URLSearchParams()
    if (merged.keyword.trim()) search.set('keyword', merged.keyword.trim())
    if (merged.status) search.set('status', merged.status)
    if (merged.page > 1) search.set('page', String(merged.page))
    setParams(search)
  }

  function onSearch(event: FormEvent) {
    event.preventDefault()
    update({ keyword: draft })
  }

  const users = data?.data ?? []
  const meta = data?.meta
  const filtered = Boolean(keyword || status)

  return (
    <section className="page">
      <header className="page-head">
        <h1 className="page-title">회원</h1>
        {meta && <span className="muted small">{formatCount(meta.totalElements)}명</span>}
      </header>

      <div className="toolbar">
        <form className="search" onSubmit={onSearch} role="search">
          <input
            type="search"
            placeholder="닉네임으로 찾기"
            aria-label="닉네임으로 찾기"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
          <button className="button small" type="submit">
            찾기
          </button>
        </form>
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
                <th scope="col">닉네임</th>
                <th scope="col">상태</th>
                <th scope="col" className="num">
                  유효 신고
                </th>
                <th scope="col">가입</th>
              </tr>
            </thead>
            <tbody>
              {loading &&
                Array.from({ length: 5 }, (_, i) => (
                  <tr key={i}>
                    <td colSpan={4}>
                      <div className="row-skeleton skeleton" />
                    </td>
                  </tr>
                ))}
              {!loading &&
                users.map((user) => (
                  <tr
                    key={user.userId}
                    className="clickable"
                    onClick={() => navigate(`/users/${user.userId}`, { state: { back: params.toString() } })}
                  >
                    <td>
                      <Link
                        to={`/users/${user.userId}`}
                        state={{ back: params.toString() }}
                        onClick={(e) => e.stopPropagation()}
                        className="row-link"
                      >
                        {user.nickname}
                      </Link>
                      <span className="muted small"> #{user.userId}</span>
                    </td>
                    <td>
                      <Badge tone={USER_STATUS_TONE[user.status]}>{USER_STATUS_LABEL[user.status]}</Badge>
                    </td>
                    <td className="num">{formatCount(user.validReportCount)}</td>
                    <td className="muted">{formatDateTime(user.createdAt)}</td>
                  </tr>
                ))}
              {!loading && users.length === 0 && (
                <tr>
                  <td colSpan={4} className="empty-row">
                    {filtered ? '조건에 맞는 회원이 없어요.' : '아직 회원이 없어요.'}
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
