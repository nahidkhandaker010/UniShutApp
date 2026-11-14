import PageHeader from '../../components/PageHeader'
import { useAuth } from '../../context/AuthContext'
import './profile.css'

export default function ProfilePage() {
  const { user } = useAuth()
  const fields = [
    ['Name', user.name],
    ['Email', user.email],
    ...(user.universityId ? [['University ID', user.universityId]] : []),
    ['Account status', user.enabled === false ? 'Inactive' : 'Active'],
  ]

  return <section className="account-profile">
    <PageHeader eyebrow="Account" title="Profile" description="Your current uniShut account details."/>
    <div className="account-profile-card">
      <div className="account-profile-person">
        <span className="account-profile-avatar" aria-hidden="true">{user.name?.[0]?.toUpperCase() || 'U'}</span>
        <div>
          <h2>{user.name}</h2>
          <span className="account-profile-role">{user.role}</span>
        </div>
      </div>
      <dl className="account-profile-fields">
        {fields.map(([label, value]) => <div key={label}>
          <dt>{label}</dt>
          <dd>{value || '—'}</dd>
        </div>)}
      </dl>
    </div>
  </section>
}
