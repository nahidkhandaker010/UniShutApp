import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { api } from '../services/unishutApi'
import { clearAuth, readUser } from '../services/authStorage'
const AuthContext = createContext(null)
export function AuthProvider({ children }) {
  const [user, setUser] = useState(readUser)
  useEffect(() => {
    const check = () => setUser(readUser())
    const timer = setInterval(check, 60000)
    window.addEventListener('storage', check)
    return () => { clearInterval(timer); window.removeEventListener('storage', check) }
  }, [])
  const login = async (identifier,password,role,remember=false) => { const u=await api.login(identifier,password,role,remember);setUser(u);return u }
  const register = async (payload,file) => {const u=await api.register(payload,file);setUser(u);return u}
  const logout = () => {clearAuth();setUser(null)}
  const value = useMemo(()=>({user,login,register,logout,isAuthenticated:!!user}),[user])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
export const useAuth = () => useContext(AuthContext)

export function PreviewAuthProvider({ user, children }) {
  const [previewUser, setPreviewUser] = useState(user)
  return <AuthContext.Provider value={{ user: previewUser, isAuthenticated: !!previewUser, logout: () => setPreviewUser(null) }}>
    {children}
  </AuthContext.Provider>
}
