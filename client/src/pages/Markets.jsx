import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api.js'
import './Markets.css'

const CATEGORIES = ['D1 Sports', 'IM Sports', 'Dining', 'Campus', 'Other']

// home page. open markets w search + category filter
export default function Markets() {
    const [q, setQ] = useState('')
    const [category, setCategory] = useState('')
    const [markets, setMarkets] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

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