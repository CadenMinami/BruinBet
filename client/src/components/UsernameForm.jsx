// [GenAI Use] Prompt: "help me make a small form for changing the username on the Account page, and ahve it show the current username in the input and also disable the form while it saves and keep the name I typed if the server rejects it."
// [GenAI Use] Prompt 2: I want the edit username UI to only appear as an option if you click "(Change username)", in small text next to "Username", which then lets you type into the text field where your current username is displayed. That way, the container around it and around the B-Coin balance are the height they were before the option to edit your username was added.
// [GenAI Use] LLM Response Start
import { useState } from 'react'
import { useAuth } from '../auth/context.js'

// inline editor shown in place of the username on the Account card
// onSaved: called after a successful save; onCancel: called on Cancel / Escape / no change
export default function UsernameForm({ onSaved, onCancel }) {
  const { user, updateUsername } = useAuth()
  const [username, setUsername] = useState(user.username)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function saveUsername(event) {
    event.preventDefault()
    if (pending) return
    // nothing changed: just close the editor, no request
    if (username.trim() === user.username) {
      onCancel()
      return
    }
    setPending(true)
    setError('')

    try {
      const savedUsername = await updateUsername(username)
      if (savedUsername === null) return
      onSaved()
    } catch (error) {
      // keep the draft so they can tweak it and try again
      setError(error.message)
    } finally {
      setPending(false)
    }
  }

  return (
    <form className="username-form" onSubmit={saveUsername} aria-busy={pending}>
      <div className="username-form-row">
        <input
          aria-label="New username"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          onKeyDown={(event) => { if (event.key === 'Escape') onCancel() }}
          required
          maxLength={30}
          autoFocus
          disabled={pending}
        />
        <button type="submit" aria-label="Save username" disabled={pending}>
          {pending ? 'Saving…' : 'Save'}
        </button>
        <button type="button" className="secondary" onClick={onCancel} disabled={pending}>
          Cancel
        </button>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
    </form>
  )
}
// [GenAI Use] LLM Response End
// [GenAI Use] Reflection: I learned why the input should keep what the user typed when the save fails, so if the name is taken they can change a few characters and try again. Resetting pending in finally makes the form usable after either result.
// [GenAI Use] Reflection 2: I figured that you could use some kind of useState to determine which UI to show, but I wasn't sure how to implement the changed UI with the editing function. Thus, I was able to learn how to integrate different functionalities based on a condition instead of just changing the visual UI based on a condition.