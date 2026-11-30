import { useCallback, useEffect, useState } from 'react'
import type { ChildInfo } from '../types/parentDashboard.types'

const STORAGE_KEY = 'selectedStudentId'

/**
 * Picks which of the parent's children a page shows. A stored / query-string
 * selection is only honoured when it is one of the parent's own children;
 * otherwise it falls back to the first child. `select` lets the parent switch.
 */
export function useSelectedChild(children: ChildInfo[] | undefined, preferred?: string | null) {
  const [studentId, setStudentId] = useState('')

  useEffect(() => {
    if (!children || children.length === 0) {
      return
    }
    const wanted = preferred ?? localStorage.getItem(STORAGE_KEY)
    const valid = wanted && children.some((c) => c.id === wanted) ? wanted : children[0].id
    setStudentId((current) => (current && children.some((c) => c.id === current) ? current : valid))
  }, [children, preferred])

  const select = useCallback((id: string) => {
    localStorage.setItem(STORAGE_KEY, id)
    setStudentId(id)
  }, [])

  return { studentId, select }
}
