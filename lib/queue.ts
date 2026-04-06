import { getDaysOverdue, getNextDueDate } from './utils'

interface QueueContact {
  id: string
  priorityFlag: boolean
  outreachPaused: boolean
  snoozedUntil: Date | null
  frequency: string | null
  lastContactDate: Date | null
}

export function computeQueue<T extends QueueContact>(
  contacts: T[],
  queueSize: number,
  today: Date
): T[] {
  return contacts
    .filter((c) => {
      if (!c.priorityFlag) return false
      if (c.outreachPaused) return false
      if (c.snoozedUntil && c.snoozedUntil > today) return false

      const freq = c.frequency ?? 'monthly'
      const nextDue = getNextDueDate(c.lastContactDate, freq)
      return nextDue <= today
    })
    .sort((a, b) => {
      const daysA = getDaysOverdue(a.lastContactDate, a.frequency ?? 'monthly', today)
      const daysB = getDaysOverdue(b.lastContactDate, b.frequency ?? 'monthly', today)
      return daysB - daysA
    })
    .slice(0, queueSize)
}
