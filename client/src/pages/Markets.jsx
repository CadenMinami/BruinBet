// [GenAI Use] LLM Response Start
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api.js'
import './Markets.css'
// [GenAI Use] LLM Response End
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
    // [GenAI use] Prompt: "I have the backend search working already. If I give /api/markets a keyword or category, it gives me the right markets back. I'm working on the React page now. How do I hook up the search box and dropdown so they work together? Also, say I type 'd' and then keep typing 'dining'. What happens if the results for 'd' come back last? Can you show me how to handle that and explain that part?"
    // [GenAI Use] Eval: At first I thought that I could jsut fetch the markets again every time someone typed, and the part I needed help on was determing what happens if the two searches are going at the same time. 
    // What helped me understand the AI's answer was looking through the timer and the cancelled flag separately. If i kept typing before the 250 ms the older timer gets cleared.
    //If the search for 'd' aready went out, clearing the timer was too late. thats where the flag came in, it keeps the older result from replacing the dining. 
    // [GenAI Use] LLM Response Start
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
            {/* [GenAI Use] LLM Response End */}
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
            {/* [GenAI Use] LLM Response Start */}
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
// [GenAI Use] LLM Response End
