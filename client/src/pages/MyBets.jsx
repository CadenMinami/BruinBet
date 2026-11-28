import { useEffect, useState } from 'react'
import { apiRequest } from '../api.js'
import './MyBets.css'

function MyBets() {
  const [bets, setBets] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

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

  return (
    <div className="my-bets">
      <h1>My Bets</h1>
      <p>Bets are final. The odds and payout are locked in when you place the bet.</p>
      <table>
        <thead>
          <tr>
            <th>Market</th>
            <th>My pick</th>
            <th>Bet</th>
            <th>Odds</th>
            <th>Payout</th>
            <th>Result</th>
          </tr>
        </thead>
        <tbody>
          {bets.map((bet) => (
            <BetRow key={bet._id} bet={bet} />
          ))}
        </tbody>
      </table>
    </div>
  )
}

function BetRow({ bet }) {
  // bet.market is the whole market if the server populates it, otherwise just the id
  const market = typeof bet.market === 'object' && bet.market !== null ? bet.market : null
  const question = market ? market.question : 'Market ' + bet.market
  const pick =
    market && market.outcomes[bet.outcomeIndex]
      ? market.outcomes[bet.outcomeIndex].label
      : 'Outcome ' + (bet.outcomeIndex + 1)

  let payoutText = bet.potentialPayout + ' (if it wins)'
  if (bet.result === 'won') payoutText = '+' + bet.potentialPayout
  if (bet.result === 'lost') payoutText = '0'

  return (
    <tr>
      <td>{question}</td>
      <td>{pick}</td>
      <td>{bet.amount}</td>
      <td>{bet.odds}</td>
      <td>{payoutText}</td>
      <td>
        <span className={'badge badge-' + bet.result}>{bet.result}</span>
      </td>
    </tr>
  )
}

export default MyBets
