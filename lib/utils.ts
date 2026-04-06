export function getDaysBetween(from: Date, to: Date): number {
  const msPerDay = 1000 * 60 * 60 * 24
  return Math.floor((to.getTime() - from.getTime()) / msPerDay)
}

export function getFrequencyDays(frequency: string): number {
  const map: Record<string, number> = {
    weekly: 7,
    biweekly: 14,
    monthly: 30,
    quarterly: 90,
    annual: 365,
  }
  return map[frequency] ?? 30
}

export function getInitials(firstName: string, lastName: string): string {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase()
}

export function getNextDueDate(lastContactDate: Date | null, frequency: string): Date {
  if (!lastContactDate) return new Date(0) // never contacted = always due
  const days = getFrequencyDays(frequency)
  const next = new Date(lastContactDate)
  next.setDate(next.getDate() + days)
  return next
}

export function getDaysOverdue(lastContactDate: Date | null, frequency: string, today: Date): number {
  const nextDue = getNextDueDate(lastContactDate, frequency)
  return getDaysBetween(nextDue, today)
}
