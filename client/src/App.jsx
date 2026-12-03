import { useEffect } from 'react'
import { BrowserRouter, Link, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { AuthProvider } from './AuthContext.jsx'
import RequireAuth from './auth/RequireAuth.jsx'
import { useAuth } from './auth/context.js'
import Nav from './components/Nav.jsx'
import Login from './pages/Login.jsx'
import Signup from './pages/Signup.jsx'
import AdminCreate from './pages/AdminCreate.jsx'
import MyBets from './pages/MyBets.jsx'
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
    const titles = { '/': 'Markets', '/account': 'Your account', '/login': 'Log in', '/signup': 'Create account', '/my-bets': 'My bets', '/leaderboard': 'Leaderboard', '/admin/create': 'Create a market' }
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
      <footer className="site-footer"><span>BruinBet · For Bruins, by Bruins.</span><span>Virtual coins. No cash value.</span></footer>
    </div>
  )
}

function AccountHome() {
  const { user } = useAuth()
  return (
    <main>
      <p className="eyebrow">YOUR CORNER OF CAMPUS</p>
      <h1 className="page-title">Hey, {user.username}.</h1>
      <p className="page-intro">Your account, your coins, your next call.</p>
      <div className="account-grid">
        <section className="balance-card" aria-labelledby="balance-heading">
          <div className="card-topline"><h2 id="balance-heading">Current balance</h2><span className="coin-icon" aria-hidden="true">B</span></div>
          <p className="balance-number">{Number(user.balance).toLocaleString('en-US')}<span>B-Coins</span></p>
          <p>Virtual coins for your campus predictions.</p>
        </section>
        <section className="account-card" aria-labelledby="account-heading">
          <div className="card-topline"><h2 id="account-heading">Account details</h2><span className="role-badge">{user.isAdmin === true ? 'Admin' : 'Bruin'}</span></div>
          <dl><dt>Username</dt><dd>{user.username}</dd><dt>UCLA email</dt><dd>{user.email}</dd></dl>
        </section>
      </div>
      <section className="next-call">
        <div><p className="eyebrow">KEEP TRACK OF YOUR TAKES</p><h2>Every call has a story.</h2><p>See your picks and their results in one place.</p></div>
        <Link className="button" to="/my-bets">View my bets <span aria-hidden="true">→</span></Link>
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
              <Route path="/my-bets" element={<main><MyBets /></main>} />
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
