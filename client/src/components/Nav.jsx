import { Link, NavLink } from 'react-router-dom'
import { useAuth } from '../AuthContext.jsx'

export default function Nav() {
  const { user, loading, logout } = useAuth()

  return (
    <header className="site-header">
      <Link to="/" className="brand"><span className="brand-mark">B</span> BruinBet<span className="brand-dot">.</span></Link>
      <nav className="primary-nav" aria-label="Main navigation">
        <NavLink to="/" end>Markets</NavLink>
        <NavLink to="/leaderboard">Leaderboard</NavLink>
        {user && <>
          <NavLink to="/account">Account</NavLink>
          <NavLink to="/portfolio">Portfolio</NavLink>
        </>}
        {user?.isAdmin === true && <NavLink to="/admin/create">Create market</NavLink>}
      </nav>
      <div className="header-account">
        {loading ? <span className="header-balance">Checking session…</span> : user ? <>
          <span className="header-balance">{Number(user.balance).toLocaleString('en-US')} B-Coins</span>
          <span className="avatar" aria-hidden="true">{user.username?.charAt(0).toUpperCase() || 'B'}</span>
          <button className="text-button" onClick={logout}>Log out</button>
        </> : <>
          <Link to="/login" className="header-login">Log in</Link>
          <Link className="button" to="/signup">Sign up</Link>
        </>}
      </div>
    </header>
  )
}
