import { useEffect, useRef, useState } from 'react'
import Icon from './Icon'

export default function AccessibilitySettings() {
  const dialog = useRef(null)
  const [preferences, setPreferences] = useState(() => {
    try { return JSON.parse(localStorage.getItem('unishut-driver-accessibility')) || {} } catch { return {} }
  })
  useEffect(() => {
    const root = document.documentElement
    root.dataset.driverContrast = preferences.contrast ? 'high' : 'normal'
    root.dataset.driverText = preferences.large ? 'large' : 'normal'
    try { localStorage.setItem('unishut-driver-accessibility', JSON.stringify(preferences)) } catch { /* Preferences remain usable for this session. */ }
  }, [preferences])
  return <><button className="dw-accessibility-button" type="button" aria-label="Accessibility settings" onClick={() => dialog.current.showModal()}><Icon name="settings" size={20}/></button><dialog ref={dialog} className="dw-accessibility-dialog" aria-labelledby="driver-accessibility-title"><div className="dw-accessibility-heading"><h2 id="driver-accessibility-title">Accessibility</h2><button type="button" aria-label="Close accessibility settings" onClick={() => dialog.current.close()}><Icon name="close"/></button></div><p>Personalize your reading experience.</p><label>High contrast<input type="checkbox" checked={!!preferences.contrast} onChange={event => setPreferences({...preferences, contrast:event.target.checked})}/></label><label>Larger text<input type="checkbox" checked={!!preferences.large} onChange={event => setPreferences({...preferences, large:event.target.checked})}/></label><small>Saved on this device.</small></dialog></>
}
