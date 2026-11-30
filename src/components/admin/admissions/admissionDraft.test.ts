import { describe, it, expect, beforeEach } from 'vitest'
import { draftKey, saveDraft, loadDraft, clearDraft, stripSensitive } from './admissionDraft'

describe('admissionDraft', () => {
  beforeEach(() => localStorage.clear())

  it('scopes per user and round-trips', () => {
    const k1 = draftKey(1), k2 = draftKey(2)
    saveDraft(k1, { values: { first_name: 'Asha' }, step: 2, selectedParent: null })
    expect(loadDraft(k1)?.values.first_name).toBe('Asha')
    expect(loadDraft(k1)?.step).toBe(2)
    expect(loadDraft(k2)).toBeNull()
  })

  it('never persists credentials', () => {
    const k = draftKey(1)
    saveDraft(k, { values: { first_name: 'A', password: 'x', parent_password: 'y', temp_credentials: 'z' }, step: 1, selectedParent: null })
    const raw = localStorage.getItem(k!)!
    expect(raw).not.toContain('password')
    expect(raw).not.toContain('credentials')
    expect(Object.keys(stripSensitive({ password: 1, a: 2 }))).toEqual(['a'])
  })

  it('ignores empty drafts and clears', () => {
    const k = draftKey(1)
    saveDraft(k, { values: { first_name: '', parent_option: 'create' }, step: 1, selectedParent: null })
    expect(loadDraft(k)).toBeNull()
    saveDraft(k, { values: { first_name: 'B' }, step: 1, selectedParent: null })
    clearDraft(k)
    expect(loadDraft(k)).toBeNull()
    expect(draftKey(null)).toBeNull()
  })
})
