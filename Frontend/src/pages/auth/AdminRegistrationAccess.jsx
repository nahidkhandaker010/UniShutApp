import { Navigate } from 'react-router-dom'
import AdminRegistration from '../admin/AdminRegistration'
import { useAuth } from '../../context/AuthContext'

export default function AdminRegistrationAccess() {
  const { user } = useAuth()
  if (user?.role === 'ADMIN') return <Navigate to="/admin/register" replace/>
  return <AdminRegistration requiresSignIn signedIn={Boolean(user)}/>
}
