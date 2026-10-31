import { API_BASE_URL } from './api'

export function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem('user'))
  } catch {
    return null
  }
}

export function clearSession() {
  localStorage.removeItem('token')
  localStorage.removeItem('user')
}

export async function verifySession() {
  const token = localStorage.getItem('token')
  if (!token) return { ok: false, reason: 'no-token' }

  try {
    const res = await fetch(`${API_BASE_URL}/api/me`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })

    if (!res.ok) {
      clearSession()
      return { ok: false, reason: 'unauthorized' }
    }

    const user = await res.json()
    localStorage.setItem('user', JSON.stringify(user))
    return { ok: true, user }
  } catch {
    return { ok: false, reason: 'network' }
  }
}
