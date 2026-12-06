import { useEffect, useState } from 'react'
import { DEMO_CHANGE_EVENT, getDemoRole, isDemoSession } from '../../lib/demo'

/** Re-reads the demo flags whenever a session starts/ends (or another tab changes it). */
export function useDemoSession() {
  const read = () => ({ isDemo: isDemoSession(), role: getDemoRole() })
  const [state, setState] = useState(read)
  useEffect(() => {
    const update = () => setState(read())
    window.addEventListener(DEMO_CHANGE_EVENT, update)
    window.addEventListener('storage', update)
    update()
    return () => {
      window.removeEventListener(DEMO_CHANGE_EVENT, update)
      window.removeEventListener('storage', update)
    }
  }, [])
  return state
}
