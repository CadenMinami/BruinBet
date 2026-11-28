const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api'

// fetch w token + json, throws w the server's error msg
export async function api(path, { method = 'GET', body } = {}) {
    const token = localStorage.getItem('token')
    const res = await fetch(API_URL + path, {
        method,
        headers: {
            ...(body ? { 'Content-Type': 'application/json' } : {}),
            ...(token ? { Authorization: 'Bearer ' + token } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
    })

    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
        const err = new Error(data.error || 'Something went wrong')
        err.status = res.status
        throw err
    }
    return data
}