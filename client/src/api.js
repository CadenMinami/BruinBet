import { getToken, SESSION_EXPIRED_EVENT } from './auth/session.js'

const API_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '')

// Preserve the shared helper used by the existing frontend.
export function api(path, options = {}) {
  return apiRequest(path, { auth: true, ...options })
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export async function apiRequest(path, { method = 'GET', body, auth = false, token, signal } = {}) {
  const requestToken = auth ? (token ?? getToken()) : ''
  const headers = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (requestToken) headers.Authorization = `Bearer ${requestToken}`

  let response
  try {
    response = await fetch(`${API_URL}${path}`, {
      method, headers, signal,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new ApiError('Could not reach BruinBet. Check your connection and try again.', 0)
  }

  const data = await response.json().catch(() => null)
  if (response.status === 401 && auth && requestToken && requestToken === getToken()) {
    window.dispatchEvent(new CustomEvent(SESSION_EXPIRED_EVENT, { detail: requestToken }))
  }
  if (!response.ok) {
    const message = response.status === 501
      ? 'This feature is not available yet. Please check back soon.'
      : data?.error || 'Something went wrong. Please try again.'
    throw new ApiError(message, response.status)
  }
  if (!data) throw new ApiError('The server returned an unexpected response. Please try again.', response.status)
  return data
}
