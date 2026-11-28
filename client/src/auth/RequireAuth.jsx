import { Link, Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from './context.js'

export function SessionStatus() {
  const { status, error, retry, logout } = useAuth()
  return (
    <main className="session-status" aria-live="polite">
      {status === 'error' ? <>
        <h1>Let’s try that again.</h1>
        <p role="alert">{error}</p>
        <div className="button-row">
          <button onClick={retry}>Try again</button>
          <button className="secondary" onClick={logout}>Back to login</button>
        </div>
      </> : <><span className="spinner" aria-hidden="true" /><p>Checking your session…</p></>}
    </main>
  )
}

export default function RequireAuth({ admin = false }) {
  const { status, user } = useAuth()
  const location = useLocation()
  if (status === 'loading' || status === 'error') return <SessionStatus />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  if (admin && user.isAdmin !== true) return (
    <main className="session-status">
      <p className="eyebrow">ADMIN ACCESS</p>
      <h1>This page is for admins.</h1>
      <p>Your account can view its balance and betting history.</p>
      <Link className="button" to="/account">Back to your account</Link>
    </main>
  )
  return <Outlet />
}
