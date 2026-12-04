import { useEffect, useState } from 'react'
import { BrowserRouter, Link, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { api } from './api.js'
import { AuthProvider } from './AuthContext.jsx'
import RequireAuth from './auth/RequireAuth.jsx'
import { useAuth } from './auth/context.js'
import Nav from './components/Nav.jsx'
// [GenAI Use] Prompt: "help me add my new UsernameForm to the Account details card in App.jsx, while keeping the existing account layout and put the form below the current username and email"
// [GenAI Use] LLM Response Start
import UsernameForm from './components/UsernameForm.jsx'
// [GenAI Use] LLM Response End
import Login from './pages/Login.jsx'
import Signup from './pages/Signup.jsx'
import AdminCreate from './pages/AdminCreate.jsx'
import Portfolio from './pages/Portfolio.jsx'
import './App.css'
// [GenAI Use] prompt: How do I make Markets the home page and open MarketDetail when someone picks a market? Can the detail tab say "Market | BruinBet"?
// [GenAI Use] Evaluation: I learned what :id does in /markets/:id. If I click a dining market and then a sports market, both links open MarketDetail. The ID
// in the URL tells the page which market to load. Since both URLs start with /markets/, I can use that same check to set the tab title for either one.
// [GenAI Use] LLM Response Start
import Markets from './pages/Markets.jsx'
import MarketDetail from './pages/MarketDetail.jsx'
// [GenAI Use] LLM Response End
import Leaderboard from './pages/Leaderboard.jsx'

function PageTitle() {
  const { pathname } = useLocation()
  useEffect(() => {
    // [GenAI Use] Prompt: "can u fix this page not found thing" (Portfolio loaded, but its tab title said Page not found).
    // [GenAI Use] LLM Response Start
    const titles = { '/': 'Markets', '/account': 'Your account', '/login': 'Log in', '/signup': 'Create account', '/portfolio': 'Portfolio', '/leaderboard': 'Leaderboard', '/admin/create': 'Create a market' }
    // [GenAI Use] LLM Response End
    // [GenAI Use] Verification: Checked the Portfolio title after navigation and refresh, and the fallback on a missing route.
    // [GenAI Use] LLM Response Start
    const title = pathname.startsWith('/markets/') ? 'Market' : titles[pathname] || 'Page not found'
    document.title = title + ' | BruinBet'
    // [GenAI Use] LLM Response End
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

// [GenAI Use] Prompt: "I already have the account page and the /api/users/me route, so help and teach me how to add a Betting stats section that uses the existing API helper: show total bets, wins, losses, pending bets, win rate, and turn soemthing like 0.75 into 75%. If the request fails show the error in that section and the account page should remain visible"
// [GenAI Use] LLM Response Start
const percent = new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 2 })

function BettingStats() {
  const [stats, setStats] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    api('/users/me', { signal: controller.signal })
      .then(({ stats }) => {
        if (controller.signal.aborted) return
        if (!stats) throw new Error('The server did not return your betting stats.')
        setStats(stats)
      })
      .catch((error) => {
        if (!controller.signal.aborted) setError(error.message)
      })
    return () => controller.abort()
  }, [])

  return (
    <section className="account-card account-stats" aria-labelledby="betting-stats-heading">
      <div className="card-topline"><h2 id="betting-stats-heading">Betting stats</h2></div>
      {error && <p role="alert">{error}</p>}
      {!error && !stats && <p role="status">Loading betting stats…</p>}
      {stats && <dl>
        <div><dt>Total bets</dt><dd>{stats.totalBets}</dd></div>
        <div><dt>Wins</dt><dd>{stats.wins}</dd></div>
        <div><dt>Losses</dt><dd>{stats.losses}</dd></div>
        <div><dt>Pending bets</dt><dd>{stats.pending}</dd></div>
        <div><dt>Win rate</dt><dd>{percent.format(stats.winRate)}</dd></div>
      </dl>}
    </section>
  )
}
// [GenAI Use] LLM Response End
// [GenAI Use] Reflection: I learned that the server already calculates the win rate so the page has to just format it as a percent and that is all. Keeping the stats request inside this component also lets me show an error there while the rest of the Account page stays visible.

function AccountHome() {
  const { user } = useAuth()
  const [editingUsername, setEditingUsername] = useState(false)
  const [usernameNote, setUsernameNote] = useState('')
  return (
    <main>
      <h1 className="page-title">{user.username} <span className="role-badge">{user.isAdmin === true ? 'ADMIN' : 'BRUIN'}</span></h1>
      <div className="account-grid">
        <section className="balance-card" aria-labelledby="balance-heading">
          <div className="card-topline"><h2 id="balance-heading">Current balance</h2></div>
          <p className="balance-number">{Number(user.balance).toLocaleString('en-US')}<span className="coin-icon" aria-hidden="true">B</span></p>
          <p>B-Coins are virtual and have no cash value.</p>
        </section>
        <section className="account-card" aria-labelledby="account-heading">
          <div className="card-topline"><h2 id="account-heading">Account details</h2></div>
              {/* [GenAI Use] LLM Response Start */}
            <dl>
              <dt>
                Username
                {!editingUsername && (
                  <button
                    type="button"
                    className="inline-link-button"
                    onClick={() => { setUsernameNote(''); setEditingUsername(true) }}
                  >
                    (Change username)
                  </button>
                )}
                {usernameNote && <span className="username-note" role="status">{usernameNote}</span>}
              </dt>
              <dd>
                {editingUsername ? (
                  <UsernameForm
                    onSaved={() => { setEditingUsername(false); setUsernameNote('Username updated.') }}
                    onCancel={() => setEditingUsername(false)}
                  />
                ) : user.username}
              </dd>
              <dt>UCLA email</dt>
              <dd>{user.email}</dd>
            </dl>
            {/* [GenAI Use] LLM Response End */}
        </section>
      </div>
      <BettingStats key={user.id} />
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
            {/* [GenAI Use] LLM Response Start */}
            <Route index element={<Markets />} />
            <Route path="/markets/:id" element={<MarketDetail />} />
            {/* [GenAI Use] LLM Response End */}
            <Route path="/leaderboard" element={<Leaderboard />} />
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
