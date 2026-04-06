interface BadgeProps {
  daysOverdue: number
}

export function UrgencyBadge({ daysOverdue }: BadgeProps) {
  if (daysOverdue > 7) {
    return (
      <span className="text-xs font-semibold text-red-400">
        {daysOverdue}d overdue
      </span>
    )
  }
  if (daysOverdue > 0) {
    return (
      <span className="text-xs font-semibold text-amber-400">
        {daysOverdue}d overdue
      </span>
    )
  }
  if (daysOverdue === 0) {
    return <span className="text-xs font-semibold text-indigo-400">Due today</span>
  }
  return <span className="text-xs text-slate-500">Upcoming</span>
}
