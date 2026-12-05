// 로그인 뒤의 기본 틀 — 왼쪽 메뉴 + 오른쪽 내용
import { useState } from 'react'
import { NavLink, Outlet } from 'react-router'
import { useAuth } from '../auth/useAuth'

const MENU = [
  { to: '/', label: '대시보드', end: true },
  { to: '/users', label: '회원' },
  { to: '/reports', label: '신고' },
]

export function AdminLayout() {
  const { session, logout } = useAuth()
  const [loggingOut, setLoggingOut] = useState(false)

  async function onLogout() {
    setLoggingOut(true)
    await logout()
  }

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <span className="brand small">EverGarden</span>
          <span className="badge">관리자</span>
        </div>
        <nav className="menu" aria-label="관리 메뉴">
          {MENU.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className="menu-item">
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-foot">
          <span className="admin-name">{session?.adminName}님</span>
          <button className="button ghost small" onClick={onLogout} disabled={loggingOut}>
            {loggingOut ? '로그아웃 중…' : '로그아웃'}
          </button>
        </div>
      </aside>
      <main className="content">
        <Outlet />
      </main>
    </div>
  )
}
