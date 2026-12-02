import { useEffect, useState } from 'react'
import { apiRequest } from '../api.js'
import { useAuth } from '../AuthContext.jsx'
import './Leaderboard.css'

const TABS = [
  { type: 'balance', label: 'Top balance', column: 'Balance' },
  { type: 'monthly', label: 'This month', column: 'Net won (30 days)' },
]

export default function Leaderboard() {
  const { user } = useAuth()
  const [type, setType] = useState('balance')
  const [result, setResult] = useState({ type: null, data: null, error: '' })

  useEffect(() => {
    const controller = new AbortController()
    // sends the token if logged in so we get "me" back, guests still see the list
    apiRequest(`/leaderboard?type=${type}`, { auth: true, signal: controller.signal })
      .then((data) => setResult({ type, data, error: '' }))
      .catch((err) => {
        if (!controller.signal.aborted) setResult({ type, data: null, error: err.message })
      })
    return () => controller.abort()
  }, [type, user?.id, user?.balance])

  // ignore the old tab's result while the new one loads
  const { data, error } = result.type === type ? result : { data: null, error: '' }
  const tab = TABS.find((t) => t.type === type)
  const meInTop = data?.entries.some((entry) => entry.isMe)

  return (
    <main className="leaderboard">
      <p className="eyebrow">WHO'S CALLING IT</p>
      <h1 className="page-title">Leaderboard</h1>
      <p className="page-intro">
        {type === 'balance' ? 'Bruins with the most B-Coins right now.' : 'Most B-Coins won on bets settled in the last 30 days.'}
      </p>

      <div className="leaderboard-tabs" role="group" aria-label="Ranking">
        {TABS.map((t) => (
          <button
            key={t.type}
            type="button"
            className={t.type === type ? '' : 'secondary'}
            aria-pressed={t.type === type}
            onClick={() => setType(t.type)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && <p className="error" role="alert">{error}</p>}
      {!error && !data && <p>Loading leaderboard...</p>}
      {data && data.entries.length === 0 && (
        <p>{type === 'monthly' ? 'No bets settled in the last 30 days yet.' : 'No one on the board yet.'}</p>
      )}

      {data && data.entries.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Rank</th>
              <th>Bruin</th>
              <th className="num">{tab.column}</th>
            </tr>
          </thead>
          <tbody>
            {data.entries.map((entry) => (
              <Row key={entry.username} entry={entry} type={type} />
            ))}
          </tbody>
          {data.me && !meInTop && (
            <tfoot>
              <Row entry={{ ...data.me, isMe: true }} type={type} />
            </tfoot>
          )}
        </table>
      )}
    </main>
  )
}

function Row({ entry, type }) {
  return (
    <tr className={entry.isMe ? 'is-me' : undefined}>
      <td>{entry.rank ? '#' + entry.rank : '—'}</td>
      <td>
        {entry.username}
        {entry.isMe && <span className="you-tag">you</span>}
      </td>
      <td className="num">{formatValue(entry.value, type)}</td>
    </tr>
  )
}

function formatValue(value, type) {
  const text = Math.abs(value).toLocaleString('en-US')
  if (type === 'balance') return text
  if (value > 0) return '+' + text
  if (value < 0) return '-' + text
  return '0'
}
