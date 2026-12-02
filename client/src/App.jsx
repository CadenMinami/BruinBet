import { useEffect } from 'react'
import { BrowserRouter, Link, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { AuthProvider } from './AuthContext.jsx'
import RequireAuth from './auth/RequireAuth.jsx'
import { useAuth } from './auth/context.js'
import Nav from './components/Nav.jsx'
import Login from './pages/Login.jsx'
import Signup from './pages/Signup.jsx'
import AdminCreate from './pages/AdminCreate.jsx'
import Portfolio from './pages/Portfolio.jsx'
import './App.css'
import Markets from './pages/Markets.jsx'
import MarketDetail from './pages/MarketDetail.jsx'

function PageTitle() {
  const { pathname } = useLocation()
  useEffect(() => {
    const titles = { '/': 'Markets', '/account': 'Your account', '/login': 'Log in', '/signup': 'Create account', '/my-bets': 'My bets', '/admin/create': 'Create a market' }
    const title = pathname.startsWith('/markets/') ? 'Market' : titles[pathname] || 'Page not found'
    document.title = title + ' | BruinBet'
  }, [pathname])
  return null
}

function AppLayout() {
  return (
    <div className="app-shell">
      <a className="skip-link" href="#account-content">Skip to content</a>
      <Nav />
      <div className="app-content" id="account-content" tabIndex={-1}><Outlet /></div>
    </div>
  )
}

function AccountHome() {
  const { user } = useAuth()
  return (
    <main>
      <p className="eyebrow">YOUR CORNER OF CAMPUS</p>
      <h1 className="page-title">{user.username} <span className="role-badge">{user.isAdmin === true ? 'ADMIN' : 'BRUIN'}</span></h1>
      <div className="account-grid">
        <section className="balance-card" aria-labelledby="balance-heading">
          <div className="card-topline"><h2 id="balance-heading">Current balance</h2></div>
          <p className="balance-number">{Number(user.balance).toLocaleString('en-US')}<span className="coin-icon" aria-hidden="true">B</span></p>
          <p>B-Coins are virtual and have no cash value.</p>
        </section>
        <section className="account-card" aria-labelledby="account-heading">
          <div className="card-topline"><h2 id="account-heading">Account details</h2></div>
          <span className ="account-details">
            <dl><dt>Username</dt><dd>{user.username}</dd><dt>UCLA email</dt><dd>{user.email}</dd></dl>
            <span className="avatar avatar-large">{user.username?.charAt(0).toUpperCase() || 'B'}</span>
          </span>
        </section>
      </div>
      <section className="next-call">
        <h2>See all your bets and their results in one place.</h2>
        <Link className="button" to="/portfolio">View Portfolio <span aria-hidden="true">→</span></Link>
      </section>
    </main>
  )
}

function NotFound() {
  return <main className="session-status"><p className="eyebrow">404</p><h1>That page isn’t here.</h1><Link className="button" to="/">Back to markets</Link></main>
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <PageTitle />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route element={<AppLayout />}>
            <Route index element={<Markets />} />
            <Route path="/markets/:id" element={<MarketDetail />} />
            <Route element={<RequireAuth />}>
              <Route path="/account" element={<AccountHome />} />
              <Route path="/portfolio" element={<main><Portfolio /></main>} />
              <Route element={<RequireAuth admin />}>
                <Route path="/admin/create" element={<main><AdminCreate /></main>} />
              </Route>
            </Route>
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
