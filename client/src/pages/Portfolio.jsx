import { useEffect, useState } from 'react'
import { apiRequest } from '../api.js'
import './Portfolio.css'
import { Link } from 'react-router-dom'

function Portfolio() {
  const [bets, setBets] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [tab, setTab] = useState('open') 

  useEffect(() => {
    const controller = new AbortController()
    async function loadBets() {
      try {
        const data = await apiRequest('/users/me/bets', { auth: true, signal: controller.signal })
        // works if the server sends [...] or { bets: [...] }, depending on endpoint
        setBets(Array.isArray(data) ? data : data.bets || [])
      } catch (err) {
        if (!controller.signal.aborted) setError(err.message)
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    loadBets()
    return () => controller.abort()
  }, [])

  if (loading) return <p>Loading your bets...</p>
  if (error) return <p className="error" role="alert">{error}</p>
  if (bets.length === 0) return <p>No bets yet. Go pick a market!</p>

  const openBets = bets.filter((bet) => bet.result == 'pending')
  const closedBets = bets.filter((bet) => bet.result == 'won' || bet.result == 'lost')
  const wonBets = bets.filter((bet) => bet.result == 'won')
  const shownBets = tab === 'open' ? openBets : closedBets

  const totalInBets =  openBets.reduce((sum, bet) => sum + bet.amount, 0)
  const totalWinnings = wonBets.reduce((sum, bet) => sum + bet.potentialPayout, 0)
  const totalSpentOnClosed = closedBets.reduce((sum, bet) => sum + bet.amount, 0)
  const netProfit = totalWinnings - totalSpentOnClosed

  const summaryLabel  = tab === 'open' ? "IN OPEN BETS"  : "IN RETURNS"
  const summaryAmount = tab === 'open' ? totalInBets : netProfit

  return (
    <div className="portfolio">
      <h1 className="page-title">Portfolio</h1>

      <div className="bet-tabs">
        <button type="button" className={tab === 'open' ? 'bet-tab active' : 'bet-tab'} onClick={() => setTab('open')}>
          OPEN
        </button>
        <button type="button" className={tab === 'closed' ? 'bet-tab active' : 'bet-tab'} onClick={() => setTab('closed')}>
          CLOSED
        </button>
      </div>

      <section className="portfolio-summary">
        <p className="balance-number">
          {Number(summaryAmount).toLocaleString('en-US')}
          <span className="coin-icon" aria-hidden="true">B</span>
        </p>
        <p className="eyebrow">{summaryLabel}</p>
      </section>

      <div className="bet-list">
        {shownBets.map((bet) => (
          <BetCard key={bet._id} bet={bet} />
        ))}
      </div>
    </div>
  )
}

function BetCard({ bet }) {
  // bet.market is the whole market if the server populates it, otherwise just the id
  const market = typeof bet.market === 'object' && bet.market !== null ? bet.market : null
  const question = market ? market.question : 'Market ' + bet.market
  const pick =
    market && market.outcomes[bet.outcomeIndex]
      ? market.outcomes[bet.outcomeIndex].label
      : 'Outcome ' + (bet.outcomeIndex + 1)  
  const chance = Math.round(1 / bet.odds * 100)
  let payoutText = 'Pays ' + bet.potentialPayout + ' B-Coins'
  if (bet.result === 'won') payoutText = '+' + bet.potentialPayout
  if (bet.result === 'lost') payoutText = '0'

  const goodOrBad = chance >= 50 ? 'good' : 'bad'

  // [GenAI Use] Prompt: Now that individual Market pages have been implemented, I want to be able to click on each bet card in Portfolio and be taken to the page for that market.
  // [GetAI Use] Reflection: I knew how to make a button go to a link, but I wasn't sure how to have the entire card act as a button, where you could click anywhere on the card and be redirected. I learned that I could wrap the entire thing in a const and thus be able to treat the entire thing as a button to a link, while still returning that const so that it renders as UI. 
  // [GenAI Use] LLM Response Start
  const card = (
    <article className="bet-card">
      {/* ...everything that's inside your <article> now, unchanged... */}
      {/* [GenAI Use] LLM Response End */}
      <div className="bet-card-header">
        <h2>{question}</h2>
        <span className={'badge badge-' + bet.result}>{bet.result}</span>
      </div>

      <hr></hr>

      <div className="bet-card-body">
        <div>
          <p className="bet-pick">{pick}</p>
          <p>Bet {bet.amount} B-Coins</p>
        </div>
        <div className = "bet-payout-details">
          <p className={"bet-odds" + " text-" + goodOrBad}>{chance}% chance</p>
          <p className="bet-payout">{payoutText}</p>
        </div>
        
      </div>
    </article>
  )

  {/* [GenAI Use] LLM Response Start */}
  // no market details (e.g. it was deleted) → nothing to link to
  if (!market) return card

  return (
    <Link to={`/markets/${market._id}`} className="bet-card-link">
      {card}
    </Link>
  )
  // [GenAI Use] LLM Response End

}

export default Portfolio
