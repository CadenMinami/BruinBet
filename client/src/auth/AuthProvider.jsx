import { useCallback, useEffect, useState } from 'react'
import { apiRequest } from '../api.js'
import { AuthContext } from './context.js'
import { getToken, saveToken, tokenExpiresAt, TOKEN_KEY, SESSION_EXPIRED_EVENT } from './session.js'

export default function AuthProvider({ children }) {
  const [token, setToken] = useState(getToken)
  const [session, setSession] = useState(() => ({ status: token ? 'loading' : 'anonymous', user: null, error: '' }))
  const [notice, setNotice] = useState('')
  const [retryCount, setRetryCount] = useState(0)

  const clearSession = useCallback((message = '') => {
    saveToken('')
    setToken('')
    setSession({ status: 'anonymous', user: null, error: '' })
    setNotice(message)
  }, [])

  const expireSession = useCallback((expectedToken) => {
    if (getToken() === expectedToken) clearSession('Your session expired. Please log in again.')
  }, [clearSession])

  useEffect(() => {
    const onExpired = (event) => expireSession(event.detail)
    const onStorage = (event) => {
      if (event.key === TOKEN_KEY || event.key === null) {
        const nextToken = getToken()
        setSession({ status: nextToken ? 'loading' : 'anonymous', user: null, error: '' })
        setToken(nextToken)
      }
    }
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired)
      window.removeEventListener('storage', onStorage)
    }
  }, [expireSession])
  // [GenAI Use] Prompt: "I already save the login token in bruinbet but I want the user to stay signed in when they refesh so show me how to check the saved token with /auth/me, and if it returns 401 send them back to login page. If the server is temporarily down let them retry, and also explain how to stop a request from updating the page after the user signs or logs out"
  // [GenAI Use] LLM Response Start
  useEffect(() => {
    if (!token) return
    // expiry is only a UI timer and /me verifies the token and supplies the user/role
    const remaining = tokenExpiresAt(token) - Date.now()
    const controller = new AbortController()
    const timer = setTimeout(() => expireSession(token), Math.max(0, Math.min(remaining, 2147483647)))
    if (remaining <= 0) return () => clearTimeout(timer)

    apiRequest('/auth/me', { auth: true, token, signal: controller.signal })
      .then(({ user }) => {
        if (!controller.signal.aborted && getToken() === token) {
          if (!user?.id) throw new Error('Could not load your account. Please try again.')
          setSession({ status: 'authenticated', user, error: '' })
        }
      })
      .catch((error) => {
        if (controller.signal.aborted || getToken() !== token) return
        if (error.status === 401) expireSession(token)
        else setSession({ status: 'error', user: null, error: error.message })
      })

    return () => {
      controller.abort()
      clearTimeout(timer)
    }
  }, [token, retryCount, expireSession])
  // [GenAI Use] LLM Response End
  // [GenAI Use] Reflection: i refreshed the account page and was still signed in, and that helped me understand that the page uses the saved token to ask the server who is logged in. Additioanly, i learned why the code checks that the token is still the same before updating the account. if the user logs out while the request is still running the old response will not sign them back in.

  function acceptLogin(result) {
    if (typeof result.token !== 'string' || !result.token) throw new Error('No login session was returned. Please try again.')
    saveToken(result.token)
    setNotice('')
    setSession({ status: 'loading', user: null, error: '' })
    setToken(result.token)
    setRetryCount((count) => count + 1)
  }

  async function signIn(email, password) {
    const result = await apiRequest('/auth/login', { method: 'POST', body: { email, password } })
    acceptLogin(result)
  }

  async function signup({ username, email, password }) {
    const result = await apiRequest('/auth/signup', { method: 'POST', body: { username, email, password } })
    try {
      // accept a signup token while retaining compatibility with older servers
      if (result.token) acceptLogin(result)
      else await signIn(email, password)
      return { signedIn: true }
    } catch {
      // account creation succeeded so send the user to login instead of resubmitting signup
      return { signedIn: false }
    }
  }

  function retry() {
    setSession({ status: 'loading', user: null, error: '' })
    setRetryCount((count) => count + 1)
  }

  // existing consumers can await this after betting to refresh the displayed balance
  async function refreshUser() {
    const currentToken = getToken()
    if (!currentToken) return null
    const { user } = await apiRequest('/auth/me', { auth: true, token: currentToken })
    if (getToken() !== currentToken) return null
    if (!user?.id) throw new Error('Could not load your account. Please try again.')
    setSession({ status: 'authenticated', user, error: '' })
    return user
  }

  // [GenAI Use] Prompt: "After someone saves a username how do I update the signed in user so the account heading changes right away? idk how to dothis. maybe use the API helper we already have and keep the rest of the users account info in state"
  // [GenAI Use] LLM Response Start
  async function updateUsername(username) {
    const currentToken = getToken()
    if (!currentToken) return null

    const { user } = await apiRequest('/users/me', {
      method: 'PATCH',
      auth: true,
      token: currentToken,
      body: { username },
    })

    if (getToken() !== currentToken) return null
    if (!user?.id || typeof user.username !== 'string') {
      throw new Error('Could not load your updated username. Please try again.')
    }
    setSession((current) => {
      if (current.user?.id !== user.id) return current
      return { ...current, user: { ...current.user, username: user.username } }
    })
    return user.username
  }

  return (
    <AuthContext.Provider value={{ ...session, loading: session.status === 'loading', notice, signIn, login: (nextToken) => acceptLogin({ token: nextToken }), signup, logout: () => clearSession(), retry, refreshUser, updateUsername }}>
      {children}
    </AuthContext.Provider>
  )
  // [GenAI Use] LLM Response End
  // [GenAI Use] Reflection: I learned that the heading already reads from the signed in user in context. Updating the username there makes the new name show up right away and keeps the other fields like the balance.
}
