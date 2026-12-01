import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api.js'
import './Markets.css'
import { useAuth } from '../AuthContext.jsx'
const CATEGORIES = ['D1 Sports', 'IM Sports', 'Dining', 'Campus', 'Other']

// home page. open markets w search + category filter
export default function Markets() {
    const [q, setQ] = useState('')
    const [category, setCategory] = useState('')
    const [markets, setMarkets] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')


    const { user } = useAuth()
    const [toSettle, setToSettle] = useState([])

    // admins see markets that closed but still need a winner
    useEffect(() => {
        if (!user?.isAdmin) {
            setToSettle([])
            return
        }
        api('/markets/needs-settling')
            .then((data) => setToSettle(data.markets))
            .catch(() => setToSettle([]))
    }, [user])

    useEffect(() => {
        let cancelled = false
        // wait a sec after typing so we dont hit the api every keystroke
        const timer = setTimeout(async () => {
            const params = new URLSearchParams()
            if (q.trim()) params.set('q', q.trim())
            if (category) params.set('category', category)
            const query = params.toString()

            try {
                setError('')
                const data = await api('/markets' + (query ? '?' + query : ''))
                if (!cancelled) setMarkets(data.markets)
            } catch (err) {
                if (!cancelled) setError(err.message)
            } finally {
                if (!cancelled) setLoading(false)
            }
        }, 250)

        return () => {
            cancelled = true
            clearTimeout(timer)
        }
    }, [q, category])

    return (
        <main>
            <h1 className="page-title">Markets</h1>
            {toSettle.length > 0 && (
                <section className="settle-panel">
                    <h2>Needs settling ({toSettle.length})</h2>
                    <ul>
                        {toSettle.map((m) => (
                            <li key={m._id}>
                                <Link to={`/markets/${m._id}`}>{m.question}</Link>
                            </li>
                        ))}
                    </ul>
                </section>
            )}
            <div className="market-filters">
                <input
                    type="search"
                    placeholder="Search markets"
                    aria-label="Search markets"
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                />
                <select aria-label="Filter by category" value={category} onChange={(e) => setCategory(e.target.value)}>
                    <option value="">All categories</option>
                    {CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                    ))}
                </select>
            </div>

            {loading && <p>Loading markets...</p>}
            {error && <p className="error">{error}</p>}
            {!loading && !error && markets.length === 0 && <p>No markets match your search.</p>}

            <ul className="market-list">
                {markets.map((market) => (
                    <li key={market._id}>
                        <Link to={`/markets/${market._id}`} className="market-card">
                            <span className="market-category">{market.category}</span>
                            <h2>{market.question}</h2>
                            <p className="market-outcomes">
                                {market.outcomes.map((o) => `${o.label} (${o.odds}x)`).join(' · ')}
                            </p>
                            <p className="market-closes">Closes {new Date(market.closesAt).toLocaleString()}</p>
                        </Link>
                    </li>
                ))}
            </ul>
        </main>
    )
}