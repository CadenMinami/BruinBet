import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/context.js'
import { safeReturnPath, validateSignup } from '../auth/session.js'
import { SessionStatus } from '../auth/RequireAuth.jsx'

export default function AuthPage({ mode }) {
  const isSignup = mode === 'signup'
  const auth = useAuth()
  // [GenAI Use] Prompt: "I want someone who tries to open my bets while signed out to go back there after essentially logging in keep in mind i already have safeReturnPath. show me how to read the original page from react router and use it as the destination. and if the user is already signed in and opens the login page send them there too"
  // [GenAI Use] LLM Response Start
  const location = useLocation()
  const navigate = useNavigate()
  const destination = safeReturnPath(location.state?.from)
  const [fields, setFields] = useState({ username: '', email: location.state?.email || '', password: '', confirmation: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  if (auth.status === 'loading' || auth.status === 'error') return <SessionStatus />
  if (auth.user) return <Navigate to={destination} replace />
  // [GenAI Use] LLM Response End
  // [GenAI Use] Reflection: I leraned that the login page can remember where the user was trying to go, like if they opened my bets first they can go straight back there after signing in. safeReturnPath checks the destination so the redirect stays inside bruinbet.

  function update(event) {
    setFields({ ...fields, [event.target.name]: event.target.value })
    setError('')
  }
  // [GenAI Use] Prompt: "I already have the login and signup forms. Help me write the submit function so it sends the right request and shows an error if it fails? If signup creates the account but signing in fails send the user to login with their email filled in so they basically don’t try to sign up again."
  // [GenAI Use] LLM Response Start
  async function submit(event) {
    event.preventDefault()
    if (pending) return
    const validation = isSignup ? validateSignup(fields) : ''
    if (validation) { setError(validation); return }
    setPending(true)
    setError('')
    const email = fields.email.trim().toLowerCase()
    try {
      if (isSignup) {
        const result = await auth.signup({ username: fields.username.trim(), email, password: fields.password })
        if (!result.signedIn) {
          navigate('/login', { replace: true, state: { email, registered: true, from: destination } })
          return
        }
      } else await auth.signIn(email, fields.password)
      navigate(destination, { replace: true })
    } catch (failure) {
      setError(failure.message)
    } finally {
      setPending(false)
    }
  }
  // [GenAI Use] LLM Response End
  // [GenAI Use] Reflection: I learned why we send the user to the login page if automatic login fails after signup. Their account is already saved so they basically can log in with the same email without filing out the signup form again. Also, I learned that reseting pending in finally makes the form usable again after an error.

  return (
    <main className="auth-layout">
      <section className="auth-story" aria-label="About BruinBet">
        <Link to="/" className="brand"><span className="brand-mark">B</span> BruinBet<span className="brand-dot">.</span></Link>
        <div className="story-copy">
          <p className="eyebrow">FOR BRUINS, BY BRUINS</p>
          <h1>Big campus.<br />Bigger takes.</h1>
          <p>Your campus predictions, a little friendly competition, and B-Coins on the line.</p>
          <div className="coin-card">
            <span className="coin-icon" aria-hidden="true">B</span>
            <div><strong>1,000 B-Coins</strong><span>Every new account starts here.</span></div>
          </div>
        </div>
        <p className="story-footer">Campus predictions. Virtual coins. Just for fun.</p>
      </section>

      <section className="auth-panel" aria-labelledby="form-title">
        <div className="auth-form-wrap">
          <div className="form-kicker"><span className="small-dot" /> YOUR BRUINBET ACCOUNT</div>
          <h2 id="form-title">{isSignup ? 'Make your first call.' : 'Welcome back, Bruin.'}</h2>
          <p className="form-intro">{isSignup ? 'Create an account with your UCLA email to get started.' : 'Log in to pick up where you left off.'}</p>

          {(auth.notice || location.state?.registered) && <p className="notice" role="status">{location.state?.registered ? 'Your account was created. Log in to continue.' : auth.notice}</p>}

          <form onSubmit={submit} aria-busy={pending}>
            <fieldset disabled={pending} className="auth-fields">
              {isSignup && <label htmlFor="username">Username
                <input id="username" name="username" autoComplete="username" value={fields.username} onChange={update} minLength={3} maxLength={30} required placeholder="Choose your campus alias" />
              </label>}
              <label htmlFor="email">UCLA email
                <input id="email" name="email" type="email" autoComplete={isSignup ? 'email' : 'username'} value={fields.email} onChange={update} maxLength={254} required placeholder="you@ucla.edu" autoCapitalize="none" spellCheck={false} />
              </label>
              <div className="auth-password">
                <label htmlFor="password">Password</label>
                <span className="password-field">
                  <input id="password" name="password" type={showPassword ? 'text' : 'password'} autoComplete={isSignup ? 'new-password' : 'current-password'} value={fields.password} onChange={update} minLength={isSignup ? 8 : undefined} required aria-describedby={isSignup ? 'password-help' : undefined} placeholder={isSignup ? 'At least 8 characters' : 'Enter your password'} />
                  <button type="button" className="password-toggle" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword} onClick={() => setShowPassword(!showPassword)}>{showPassword ? 'Hide' : 'Show'}</button>
                </span>
              </div>
              {isSignup && <>
                <p className="field-help" id="password-help">Use at least 8 characters. Keep your password unique.</p>
                <label htmlFor="confirmation">Confirm password
                  <input id="confirmation" name="confirmation" type={showPassword ? 'text' : 'password'} autoComplete="new-password" value={fields.confirmation} onChange={update} required placeholder="Enter your password again" />
                </label>
              </>}
              {error && <p className="form-error" role="alert">{error}</p>}
              <button type="submit" className="submit-button">{pending ? 'Please wait…' : isSignup ? 'Create account' : 'Log in'}<span aria-hidden="true">→</span></button>
            </fieldset>
          </form>

          <p className="auth-switch">{isSignup ? 'Already have an account?' : 'New to BruinBet?'}{' '}<Link to={isSignup ? '/login' : '/signup'} state={{ from: destination }}>{isSignup ? 'Log in' : 'Create an account'}</Link></p>
          <p className="auth-fineprint">B-Coins are virtual and have no cash value.</p>
        </div>
      </section>
    </main>
  )
}
