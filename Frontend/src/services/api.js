import { demoResponse, readDemoUser } from './staffDemo'
import { getToken } from './authStorage'
const BASE_URL = import.meta.env.VITE_API_BASE || '/api'
export async function api(endpoint, options = {}) {
  const demoUser = readDemoUser()
  if (demoUser) return demoResponse(endpoint, options, demoUser)
  const token = getToken()
  const headers = { ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }), ...options.headers }
  if (token) headers.Authorization = `Bearer ${token}`
  return fetch(BASE_URL + endpoint, { ...options, headers })
}
