// 관리자 로그인 (ADMIN-01) — 아이디와 비밀번호 중 무엇이 틀렸는지는 서버도 알려주지 않아요
import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { ApiError } from '../api/client'
import { useAuth } from '../auth/useAuth'

export function LoginPage() {
  const { session, expired, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/'

  const [loginId, setLoginId] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (session) return <Navigate to={from} replace />

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (submitting) return
    if (!loginId.trim() || !password) {
      setError('아이디와 비밀번호를 적어 주세요.')
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      await login(loginId.trim(), password)
      navigate(from, { replace: true })
    } catch (e) {
      setError(
        e instanceof ApiError && e.code === 'ADMIN_CREDENTIALS_INVALID'
          ? '아이디 또는 비밀번호가 맞지 않아요.'
          : e instanceof ApiError
            ? e.message
            : '로그인하지 못했어요.',
      )
      setPassword('')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="login">
      <form className="login-card" onSubmit={onSubmit} noValidate>
        <h1 className="brand">EverGarden</h1>
        <p className="login-sub">관리자</p>

        {expired && !error && <p className="notice">로그인 시간이 끝났어요. 다시 로그인해 주세요.</p>}

        <label className="field">
          <span>아이디</span>
          <input
            name="loginId"
            autoComplete="username"
            autoFocus
            value={loginId}
            onChange={(e) => setLoginId(e.target.value)}
            disabled={submitting}
          />
        </label>
        <label className="field">
          <span>비밀번호</span>
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={submitting}
          />
        </label>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <button className="button primary block" type="submit" disabled={submitting}>
          {submitting ? '로그인 중…' : '로그인'}
        </button>
      </form>
    </main>
  )
}
