import { describe, it, expect } from 'vitest'
import { contactsOf, filterTasks, isOverdue, toApiCompletion } from './hubCallTasks'
import { TASK_DONE, TASK_MINE, TASK_OPEN } from '../components/hub/hubTestData'

describe('call task filters', () => {
  const all = [TASK_OPEN, TASK_MINE, TASK_DONE]
  it('open shows every unfinished task, mine only the ones assigned to me, done the finished ones', () => {
    expect(filterTasks(all, 'open', 7).map((t) => t.id)).toEqual(['t1', 't2'])
    expect(filterTasks(all, 'mine', 7).map((t) => t.id)).toEqual(['t2'])
    expect(filterTasks(all, 'mine', 8)).toEqual([])
    expect(filterTasks(all, 'mine', null)).toEqual([])
    expect(filterTasks(all, 'done', 7).map((t) => t.id)).toEqual(['t3'])
    expect(filterTasks([{ ...TASK_OPEN, status: 'cancelled' }], 'done', 1)).toHaveLength(1)
  })
})

describe('call outcomes', () => {
  it('reached and other keep the notes as written', () => {
    expect(toApiCompletion('reached', '  spoke to mother ')).toEqual({ outcome: 'reached', notes: 'spoke to mother' })
    expect(toApiCompletion('other', 'x')).toEqual({ outcome: 'other', notes: 'x' })
  })
  it('no answer and wrong number are "unreachable" so the hub escalates, and keep the detail in the notes', () => {
    expect(toApiCompletion('no_answer', 'rang 3 times')).toEqual({ outcome: 'unreachable', notes: 'No answer: rang 3 times' })
    expect(toApiCompletion('wrong_number', 'belongs to a shop')).toEqual({ outcome: 'unreachable', notes: 'Wrong number: belongs to a shop' })
  })
  it('promised to pay is "other" with the detail in the notes', () => {
    expect(toApiCompletion('promised_to_pay', 'by Friday')).toEqual({ outcome: 'other', notes: 'Promised to pay: by Friday' })
  })
})

describe('task helpers', () => {
  it('lists contacts, falling back to the guardian fields', () => {
    expect(contactsOf(TASK_OPEN)).toHaveLength(1)
    expect(contactsOf({ ...TASK_OPEN, contacts: [] })[0]).toEqual({ name: 'Meera Sharma', phone: '+919876543210' })
    expect(contactsOf({ ...TASK_OPEN, contacts: [], guardian_phone: '' })).toEqual([])
    expect(contactsOf({ ...TASK_OPEN, contacts: [{ name: 'x', phone: ' ' }], guardian_phone: '' })).toEqual([])
  })
  it('flags only open tasks past their due time as overdue', () => {
    expect(isOverdue(TASK_OPEN)).toBe(true)
    expect(isOverdue(TASK_MINE)).toBe(false)
    expect(isOverdue({ ...TASK_DONE, due_at: '2020-01-01T00:00:00Z' })).toBe(false)
    expect(isOverdue({ ...TASK_OPEN, due_at: null })).toBe(false)
  })
})
