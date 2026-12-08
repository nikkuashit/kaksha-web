import { useEffect, useState } from 'react'
import { EMPTY_CATEGORY, categoryError, welfareApi } from '../../../services/api/welfareApi'
import type { CategoryValue } from './StudentCategoryFields'

/** Category state for a student form. Loads the saved tag when `studentId` is given. */
export function useStudentCategory(studentId?: string | null) {
  const [value, setValue] = useState<CategoryValue>({ ...EMPTY_CATEGORY })
  const [loaded, setLoaded] = useState<CategoryValue>({ ...EMPTY_CATEGORY })

  useEffect(() => {
    let live = true
    if (!studentId) {
      setValue({ ...EMPTY_CATEGORY })
      setLoaded({ ...EMPTY_CATEGORY })
      return undefined
    }
    welfareApi.getCategory(studentId).then((c) => {
      if (!live) {return}
      const v: CategoryValue = c
        ? { category: c.category, is_rte: c.is_rte, rte_reference_no: c.rte_reference_no, remarks: c.remarks }
        : { ...EMPTY_CATEGORY }
      setValue(v)
      setLoaded(v)
    }).catch(() => undefined)
    return () => { live = false }
  }, [studentId])

  const dirty = JSON.stringify(value) !== JSON.stringify(loaded)
  const save = async (id: string) => {
    if (!dirty) {return}
    await welfareApi.saveCategory(id, value)
    setLoaded(value)
  }
  return { value, setValue, dirty, error: categoryError(value), save, reset: () => { setValue({ ...EMPTY_CATEGORY }); setLoaded({ ...EMPTY_CATEGORY }) } }
}
