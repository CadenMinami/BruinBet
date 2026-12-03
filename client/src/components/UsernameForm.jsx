// [GenAI Use] Prompt: "help me make a small form for changing the username on the Account page, and ahve it show the current username in the input and also disable the form while it saves and keep the name I typed if the server rejects it."
// [GenAI Use] LLM Response Start
import { useState } from 'react'
import { useAuth } from '../auth/context.js'

export default function UsernameForm() {
  const { user, updateUsername } = useAuth()
  const [username, setUsername] = useState(user.username)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function saveUsername(event) {
    event.preventDefault()
    if (pending) return
    setPending(true)
    setMessage('')
    setError('')

    try {
      const savedUsername = await updateUsername(username)
      if (savedUsername === null) return
      setUsername(savedUsername)
      setMessage('Username updated.')
    } catch (error) {
      setError(error.message)
    } finally {
      setPending(false)
    }
  }

  return (
    <form className="username-form" onSubmit={saveUsername} aria-busy={pending}>
      <label htmlFor="new-username">New username</label>
      <input
        id="new-username"
        value={username}
        onChange={(event) => setUsername(event.target.value)}
        required
        disabled={pending}
      />
      <button type="submit" disabled={pending}>{pending ? 'Saving…' : 'Save username'}</button>
      {message && <p className="notice" role="status">{message}</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
    </form>
  )
}
// [GenAI Use] LLM Response End
// [GenAI Use] Reflection: I learned why the input should keep what the user typed when the save fails, so if the name is taken they can change a few characters and try again. Resetting pending in finally makes the form usable after either result.