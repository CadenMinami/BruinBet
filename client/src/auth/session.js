export const TOKEN_KEY = 'token'
export const SESSION_EXPIRED_EVENT = 'bruinbet:session-expired'

let memoryToken = ''
let memoryOnly = false

export function getToken() {
  if (memoryOnly) return memoryToken
  try {
    return localStorage.getItem(TOKEN_KEY) || ''
  } catch {
    return memoryToken
  }
}

export function saveToken(token) {
  memoryToken = token
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
    memoryOnly = false
  } catch {
    // Keep the current session usable when browser storage is unavailable.
    memoryOnly = true
  }
}

export function tokenExpiresAt(token) {
  try {
    const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const { exp } = JSON.parse(atob(part.padEnd(Math.ceil(part.length / 4) * 4, '=')))
    return Number.isFinite(exp) ? exp * 1000 : 0
  } catch {
    return 0
  }
}

export function safeReturnPath(path) {
  if (typeof path !== 'string' || !path.startsWith('/') || path.startsWith('//') || path.includes('\\')) return '/account'
  const pathname = path.split(/[?#]/)[0]
  return ['/login', '/signup'].includes(pathname) ? '/account' : path
}

export function validateSignup({ username, email, password, confirmation }) {
  if (username.trim().length < 3 || username.trim().length > 30) return 'Choose a username between 3 and 30 characters.'
  if (email.trim().length > 254 || !/^[^\s@]+@(g\.)?ucla\.edu$/i.test(email.trim())) return 'Use your @ucla.edu or @g.ucla.edu email address.'
  if (password.length < 8) return 'Use a password with at least 8 characters.'
  if (new TextEncoder().encode(password).length > 72) return 'That password is too long. Please choose a shorter one.'
  if (password !== confirmation) return 'Your passwords do not match.'
  return ''
}
