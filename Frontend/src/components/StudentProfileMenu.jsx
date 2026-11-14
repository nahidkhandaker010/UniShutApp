import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from './Icon'

export default function StudentProfileMenu({ user, onLogout, profilePath = "/student/profile", children }) {
  const [open, setOpen] = useState(false)
  const root = useRef(null), trigger = useRef(null)
  const id = useId()
  useEffect(() => {
    if (!open) return
    const outside = event => { if (!root.current?.contains(event.target)) setOpen(false) }
    const escape = event => { if (event.key === 'Escape') { setOpen(false); trigger.current?.focus() } }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape) }
  }, [open])
  return <div className="sd-profile-menu" ref={root} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false) }}>
    <button type="button" ref={trigger} className="sd-avatar sd-profile-trigger" aria-label="Open profile options" aria-expanded={open} aria-controls={id} onClick={() => setOpen(value => !value)}>{user.name?.slice(0,1).toUpperCase() || 'U'}</button>
    {open && <div className="sd-profile-dropdown" id={id}>
      <div className="sd-profile-details"><strong>{user.name}</strong><span>{user.email}</span></div>
      <Link to={profilePath} onClick={() => setOpen(false)}><Icon name="user" size={17}/> My profile</Link>
      {children && <div onClick={() => setOpen(false)}>{children}</div>}
      <button type="button" className="sd-profile-logout" onClick={() => { setOpen(false); onLogout() }}><Icon name="logout" size={17}/> Log out</button>
    </div>}
  </div>
}
