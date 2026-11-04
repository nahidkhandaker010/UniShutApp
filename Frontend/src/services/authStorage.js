const KEYS = ['token', 'user', 'unishut-session']
export function clearAuth() { for (const storage of [localStorage, sessionStorage]) for (const key of KEYS) storage.removeItem(key) }
export function getToken() { return sessionStorage.getItem('token') || localStorage.getItem('token') }
export function storeAuth(data, remember = false) {
  if (!data?.token || !data.user?.role) throw new Error('Invalid authentication response.')
  clearAuth()
  const storage = remember ? localStorage : sessionStorage
  storage.setItem('token', data.token)
  storage.setItem('user', JSON.stringify(data.user))
  storage.setItem('unishut-session', JSON.stringify(data.user))
  return data.user
}
export function readUser() {
  try {
    const token = getToken()
    if (!token) { clearAuth(); return null }
    const claims = JSON.parse(atob(token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')))
    if (!claims.exp || claims.exp * 1000 <= Date.now()) { clearAuth(); return null }
    return JSON.parse(sessionStorage.getItem('unishut-session') || localStorage.getItem('unishut-session') || 'null')
  } catch { clearAuth(); return null }
}
