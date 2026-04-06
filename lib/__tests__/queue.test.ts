import { describe, it, expect } from 'vitest'
import { computeQueue } from '../queue'

const today = new Date('2026-04-05')

interface TestContact {
  id: string
  firstName: string
  lastName: string
  priorityFlag: boolean
  outreachPaused: boolean
  snoozedUntil: Date | null
  frequency: string
  lastContactDate: Date | null
}

function makeContact(overrides: Partial<TestContact>): TestContact {
  return {
    id: 'test-id',
    firstName: 'Test',
    lastName: 'User',
    priorityFlag: true,
    outreachPaused: false,
    snoozedUntil: null,
    frequency: 'monthly',
    lastContactDate: new Date('2026-02-01'), // 63 days ago, overdue for monthly
    ...overrides,
  }
}

describe('computeQueue', () => {
  it('includes priority-flagged, overdue, active contacts', () => {
    const contacts = [makeContact({ id: '1' })]
    const result = computeQueue(contacts, 7, today)
    expect(result).toHaveLength(1)
    expect(result[0].id).toBe('1')
  })

  it('excludes contacts where priorityFlag is false', () => {
    const contacts = [makeContact({ id: '1', priorityFlag: false })]
    const result = computeQueue(contacts, 7, today)
    expect(result).toHaveLength(0)
  })

  it('excludes paused contacts', () => {
    const contacts = [makeContact({ id: '1', outreachPaused: true })]
    const result = computeQueue(contacts, 7, today)
    expect(result).toHaveLength(0)
  })

  it('excludes contacts snoozed until a future date', () => {
    const snoozedUntil = new Date('2026-04-10') // future
    const contacts = [makeContact({ id: '1', snoozedUntil })]
    const result = computeQueue(contacts, 7, today)
    expect(result).toHaveLength(0)
  })

  it('includes contacts whose snooze has expired', () => {
    const snoozedUntil = new Date('2026-04-01') // past
    const contacts = [makeContact({ id: '1', snoozedUntil })]
    const result = computeQueue(contacts, 7, today)
    expect(result).toHaveLength(1)
  })

  it('excludes contacts not yet due', () => {
    const lastContactDate = new Date('2026-04-01') // 4 days ago, monthly = not due
    const contacts = [makeContact({ id: '1', frequency: 'monthly', lastContactDate })]
    const result = computeQueue(contacts, 7, today)
    expect(result).toHaveLength(0)
  })

  it('includes contacts never contacted (null lastContactDate)', () => {
    const contacts = [makeContact({ id: '1', lastContactDate: null })]
    const result = computeQueue(contacts, 7, today)
    expect(result).toHaveLength(1)
  })

  it('caps results at queueSize', () => {
    const contacts = Array.from({ length: 10 }, (_, i) =>
      makeContact({ id: String(i) })
    )
    const result = computeQueue(contacts, 5, today)
    expect(result).toHaveLength(5)
  })

  it('sorts by most overdue first', () => {
    const contacts = [
      makeContact({ id: 'recent', lastContactDate: new Date('2026-03-01') }), // 5d overdue
      makeContact({ id: 'oldest', lastContactDate: new Date('2026-01-01') }), // 94d overdue
      makeContact({ id: 'mid', lastContactDate: new Date('2026-02-15') }),     // 49d overdue
    ]
    const result = computeQueue(contacts, 7, today)
    expect(result.map((c) => c.id)).toEqual(['oldest', 'mid', 'recent'])
  })
})
