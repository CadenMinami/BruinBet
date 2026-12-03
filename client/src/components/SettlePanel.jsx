// [GenAI use] prompt: "I already have the settle endpoint working. I'm building the admin panel for it now. I want the admin to pick the winner, see which outcome they're about to settle on, and confirm before anything gets sent. One thing I'm unsure about: if I pick 'Yes', click Settle, and then change my pick to 'No', how do I make sure I have to confirm again? Can you show me how to handle that in React and then display how many winning bets got paid?"
//[GenAI use] Evaluation: Initially I believed that keeping track of which outcome the admin picked was enough, but the part I needed help on was figureing out when that pick was actually confirmed. The example that helped me was clicking yes, then settle and then later switiching to no. 
//Changing the dropdown clears the confirmation, so when I have to confirm no before the page sents it. I now understadn why the winner and confirmation are separated, one is for telling me im asked to confirm and the other tells me what is selected. 
// [GenAI Use] LLM Response Start
import { useState } from 'react'
import { api } from '../api.js'

// admin only. shows on a market once its closed
export default function SettlePanel({ market, onSettled }) {
    const [winner, setWinner] = useState('')
    const [confirming, setConfirming] = useState(false)
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState('')
    const [result, setResult] = useState(null)

    if (result) {
        return (
            <section className="settle-panel">
                <h2>Settled</h2>
                <p>
                    {result.winners} winning {result.winners === 1 ? 'bet' : 'bets'}, {result.totalPaid} B-Coins paid out.
                </p>
            </section>
        )
    }

    if (market.status === 'settled') return null

    async function settle() {
        setBusy(true)
        setError('')
        try {
            const data = await api(`/markets/${market._id}/settle`, {
                method: 'POST',
                body: { winningOutcome: Number(winner) },
            })
            setResult(data)
            onSettled(data.market)
        } catch (err) {
            setError(err.message)
            setConfirming(false)
        } finally {
            setBusy(false)
        }
    }

    return (
        <section className="settle-panel">
            <h2>Settle this market</h2>
            <p>Pick what actually happened. This pays out winners and can't be undone.</p>

            <select
                aria-label="Winning outcome"
                value={winner}
                onChange={(e) => {
                    setWinner(e.target.value)
                    setConfirming(false)
                }}
            >
                <option value="">Pick the winner</option>
                {market.outcomes.map((o, i) => (
                    <option key={o.label} value={i}>{o.label}</option>
                ))}
            </select>

            {!confirming ? (
                <button type="button" className="button" disabled={winner === ''} onClick={() => setConfirming(true)}>
                    Settle
                </button>
            ) : (
                <div className="settle-confirm">
                    <p>Settle with <strong>{market.outcomes[winner].label}</strong> as the winner?</p>
                    <button type="button" className="button" disabled={busy} onClick={settle}>
                        {busy ? 'Settling...' : 'Yes, settle it'}
                    </button>
                    <button type="button" disabled={busy} onClick={() => setConfirming(false)}>
                        Cancel
                    </button>
                </div>
            )}

            {error && <p className="error">{error}</p>}
        </section>
    )
}
// [GenAI Use] LLM Response End
