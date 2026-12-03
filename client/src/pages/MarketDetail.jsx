//[GenAI Use] prompt:  "I'm working on the page you get when you click on a market. I can get the market from /api/markets/:id, and each outcome already has its odds. I want someone to pick an outcome, enter how many B-Coins they want to bet, and see what they could get back before they click Place bet. How should I keep track of their pick in React? Can you walk me through what the page calculates and what I actually need to send to the server?"
//[GenAI use] Evaluation: At first I thought about the bet in terms of what I saw on the page, like pickign yes and betting coins. The part the ai helped me understand was how that turns into each of the requests, if the yes is the first outcome the page keeps track of it as an index, and the odds are 2.0 the page then shows that 50 b coins as the possible payout. 
// when i click place bet it send shte index 0 and the amount 25. This example helped me see why the preview can update whil I was typign even though my balance only changes once the server accepts. 
// [GenAI Use] LLM Response Start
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
    // [GenAI Use] LLM Response End
    // [GenAI Use] Prompt: "A reviewer on my PR just found that placing a bet returns 201 but refreshing the balance returns 503, I believe that there is an error in the MarketDetail.jsx file. I have been looking through and have had trouble verifying where and why the issue is occuring. Help me fix it so that the bet confirmation stays and hte balance refresh problems shows separately. Then explain why each change was needed and what was wrong with the original code. For each change please indicate where the AI usage starts and stops"
    // [GenAI Use] Reflection: Initially what was wrong was when placing a bet the code did 2 things, it places the bet with a post (POST /api/markets/:id/bets which takes the coins out and saves the bet on the server. 
    // The second thing was that its supposed to refresh your balance with refreshUser() calling GET /api/auth/me, so the nav bar shows the new balance. Both were inside a single try catch, and a catch runs if anything fails in the try,
    //so if step 1 worked and 2 didnt the code had already made bet placed and the catch also showed a red error. I could not figure this out on my own, so I consulted claude to help me find the fix because I was struggling, its solution was that each step gets its own try/catch and if the 
    //bet fails, the error returns and then the bet did not go through. A success is only shown after step 1, so outside any try nothing can undo it
    ///step2 gets its own try catch aswell, and if the refresh fail it doesnt give an error it sets a newer balance note instead
    //I then ran both the frontend and backend dev servers and tested placing a bet, and using the chrome tools to force a failure and saw that the fixes worked with "Bet Placed" 
    // [GenAI Use] LLM Response Start
    const [balanceNote, setBalanceNote] = useState('')
    // [GenAI Use] LLM Response End
    // [GenAI Use] LLM Response Start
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
    const payout = odds && amountNum > 0 ? Math.round(amountNum * odds) : null

    async function placeBet(e) {
        e.preventDefault()
        setBetError('')
        setMessage('')
        // [GenAI Use] LLM Response End
        // [GenAI Use] LLM Response Start
        setBalanceNote('')
        // [GenAI Use] LLM Response End
        // [GenAI Use] LLM Response Start

        // quick checks before hitting the server (server checks again)
        if (pick === null) return setBetError('Pick an outcome first.')
        if (!Number.isInteger(amountNum) || amountNum <= 0) return setBetError('Bet a whole number of B-Coins.')
        if (amountNum > user.balance) return setBetError("You don't have enough B-Coins.")

        setPlacing(true)
        // [GenAI Use] LLM Response End
        // [GenAI Use] LLM Response Start
        let data
        try {
            data = await api(`/markets/${id}/bets`, {
                method: 'POST',
                body: { outcomeIndex: pick, amount: amountNum },
            })
        } catch (err) {
            setBetError(err.message)
            setPlacing(false)
            return
        }
        // [GenAI Use] LLM Response End

        // [GenAI Use] LLM Response Start
        setMessage(`Bet placed. You get ${data.bet.potentialPayout} B-Coins if ${market.outcomes[pick].label} wins.`)
        setAmount('')
        setPlacing(false)

        // bet already went thru, so a refresh problem shouldnt look like the bet failed
        try {
            await refreshUser()
        } catch {
            setBalanceNote(`Your new balance is ${data.balance} B-Coins. The top bar didn't update, so refresh the page to sync it.`)
        }
        // [GenAI Use] LLM Response End
        // [GenAI Use] LLM Response Start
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
                    {/* [GenAI Use] LLM Response End */}
                    {/* [GenAI Use] LLM Response Start */}
                    {balanceNote && <p className="fine-print" role="status">{balanceNote}</p>}
                    {/* [GenAI Use] LLM Response End */}
                    {/* [GenAI Use] LLM Response Start */}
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
// [GenAI Use] LLM Response End
