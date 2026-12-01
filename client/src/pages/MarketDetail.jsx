import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../api.js'
import { useAuth } from '../AuthContext.jsx'
import Comments from '../components/Comments.jsx'
import SettlePanel from '../components/SettlePanel.jsx'
import './Markets.css'

export default function MarketDetail() {
    const { id } = useParams()
    const { user, refreshUser } = useAuth()
    const [market, setMarket] = useState(null)
    const [error, setError] = useState('')
    const [pick, setPick] = useState(null)
    const [amount, setAmount] = useState('')
    const [betError, setBetError] = useState('')
    const [message, setMessage] = useState('')
    const [placing, setPlacing] = useState(false)

    useEffect(() => {
        api(`/markets/${id}`)
            .then((data) => setMarket(data.market))
            .catch((err) => setError(err.message))
    }, [id])

    if (error) {
        return (
            <main>
                <p className="error">{error}</p>
                <Link to="/">Back to markets</Link>
            </main>
        )
    }
    if (!market) return <main><p>Loading...</p></main>

    const closed = market.status !== 'open' || new Date(market.closesAt) <= new Date()
    const amountNum = Number(amount)
    const odds = pick === null ? null : market.outcomes[pick].odds
    const payout = odds && amountNum > 0 ? amountNum * odds : null

    async function placeBet(e) {
        e.preventDefault()
        setBetError('')
        setMessage('')

        // quick checks before hitting the server (server checks again)
        if (pick === null) return setBetError('Pick an outcome first.')
        if (!Number.isInteger(amountNum) || amountNum <= 0) return setBetError('Bet a whole number of B-Coins.')
        if (amountNum > user.balance) return setBetError("You don't have enough B-Coins.")

        setPlacing(true)
        try {
            const data = await api(`/markets/${id}/bets`, {
                method: 'POST',
                body: { outcomeIndex: pick, amount: amountNum },
            })
            setMessage(`Bet placed. You get ${data.bet.potentialPayout} B-Coins if ${market.outcomes[pick].label} wins.`)
            setAmount('')
            await refreshUser() // updates the balance in the nav
        } catch (err) {
            setBetError(err.message)
        } finally {
            setPlacing(false)
        }
    }

    return (
        <main>
            <Link to="/">← All markets</Link>
            <p className="market-category">{market.category}</p>
            <h1 className="page-title">{market.question}</h1>
            <p className="market-closes">
                {closed ? 'Closed' : 'Closes'} {new Date(market.closesAt).toLocaleString()}
            </p>

            {market.status === 'settled' && (
                <p>Result: <strong>{market.outcomes[market.winningOutcome].label}</strong></p>
            )}

            <div className="outcome-options" role="radiogroup" aria-label="Outcomes">
                {market.outcomes.map((outcome, index) => (
                    <button
                        key={outcome.label}
                        type="button"
                        role="radio"
                        aria-checked={pick === index}
                        className={'outcome-option' + (pick === index ? ' selected' : '')}
                        disabled={closed}
                        onClick={() => setPick(index)}
                    >
                        <span>{outcome.label}</span>
                        <span>{outcome.odds}x</span>
                    </button>
                ))}
            </div>

            {!closed && user && (
                <form className="bet-slip" onSubmit={placeBet}>
                    <label>
                        Bet amount
                        <input type="number" min="1" step="1" value={amount} onChange={(e) => setAmount(e.target.value)} />
                    </label>
                    {payout && <p>Payout if it wins: <strong>{payout} B-Coins</strong></p>}
                    {betError && <p className="error">{betError}</p>}
                    {message && <p className="success">{message}</p>}
                    <button type="submit" className="button" disabled={placing}>
                        {placing ? 'Placing...' : 'Place bet'}
                    </button>
                    <p className="fine-print">Bets are final. Odds lock in when you place it.</p>
                </form>
            )}

            {!closed && !user && (
                <p><Link to="/login">Log in</Link> to place a bet.</p>
            )}

            {closed && market.status === 'open' && !user?.isAdmin && (
                <p>Betting is closed. Waiting for the result.</p>
            )}

            {user?.isAdmin && closed && <SettlePanel market={market} onSettled={setMarket} />}

            <Comments marketId={market._id} />
        </main>
    )
}