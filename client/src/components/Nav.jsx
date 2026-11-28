import { Link } from 'react-router-dom'
import { useAuth } from '../AuthContext'

function Nav() {
    const { user, logout } = useAuth()

    return (
        <nav className="nav">
            <Link to="/" className="logo">BruinBet</Link>
            <Link to="/">Markets</Link>
            {user && <Link to="/my-bets">My Bets</Link>}
            {user?.isAdmin && <Link to="/admin/create">Create Market</Link>}

            <div className="nav-right">
                {user ? (
                    <>
                        <span className="balance">{user.balance} B-Coins</span>
                        <button onClick={logout}>Log out</button>
                    </>
                ) : (
                    <>
                        <Link to="/login">Log in</Link>
                        <Link to="/signup">Sign up</Link>
                    </>
                )}
            </div>
        </nav>
    )
}

export default Nav