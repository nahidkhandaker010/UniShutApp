import { readDemoUser, startDemo, stopDemo } from '../services/staffDemo'
import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { api } from '../services/unishutApi'
import { clearAuth, readUser } from '../services/authStorage'
const AuthContext = createContext(null)
export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => readDemoUser() || readUser())
  useEffect(() => {
    const check = () => setUser(readDemoUser() || readUser())
    const timer = setInterval(check, 60000)
    window.addEventListener('storage', check)
    return () => { clearInterval(timer); window.removeEventListener('storage', check) }
  }, [])
  const login = async (identifier,password,role,remember=false) => { const u=await api.login(identifier,password,role,remember);setUser(u);return u }
  const register = async (payload,file) => {const u=await api.register(payload,file);setUser(u);return u}
  const demoLogin = role => {
    const demoUser = startDemo(role)
    if (demoUser) setUser(demoUser)
  }
  const logout = () => { if (!readDemoUser()) clearAuth(); stopDemo(); setUser(readUser()) }
  const value = useMemo(()=>({user,login,register,logout,demoLogin,isAuthenticated:!!user}),[user])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
export const useAuth = () => useContext(AuthContext)
