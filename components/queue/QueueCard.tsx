'use client'

import Link from 'next/link'
import { Avatar } from '@/components/ui/Avatar'
import { UrgencyBadge } from '@/components/ui/Badge'
import { getDaysOverdue } from '@/lib/utils'

interface QueueContact {
  id: string
  firstName: string
  lastName: string
  frequency: string | null
  lastContactDate: string | null
  activityTags: string[]
  snoozedUntil: string | null
  outreachPaused: boolean
  spouse: { id: string; firstName: string; lastName: string } | null
}

interface QueueCardProps {
  contact: QueueContact
}

const ACTIVITY_ICONS: Record<string, string> = {
  golf: '⛳',
  coffee: '☕',
  meal: '🍽️',
  phone: '📞',
  text: '💬',
  email: '📧',
  zoom: '💻',
  hike: '🥾',
  walk: '🚶',
  simulator: '🏠',
  couples_dinner: '🍽️',
  group_event: '👥',
}

export function QueueCard({ contact }: QueueCardProps) {
  const daysOverdue = getDaysOverdue(
    contact.lastContactDate ? new Date(contact.lastContactDate) : null,
    contact.frequency ?? 'monthly',
    new Date()
  )

  const topActivity = contact.activityTags[0]
  const activityIcon = topActivity ? (ACTIVITY_ICONS[topActivity] ?? '•') : '•'

  return (
    <Link href={`/contacts/${contact.id}`}>
      <div className="flex items-center bg-slate-800 rounded-xl px-4 py-3 hover:bg-slate-700 active:bg-slate-700 transition-colors">
        <Avatar firstName={contact.firstName} lastName={contact.lastName} />
        <div className="ml-3 flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-slate-100 truncate">
              {contact.firstName} {contact.lastName}
            </span>
            {contact.spouse && <span className="text-sm">💍</span>}
          </div>
          <div className="flex items-center gap-2 mt-0.5">
            <UrgencyBadge daysOverdue={daysOverdue} />
            {topActivity && (
              <span className="text-xs text-slate-500">
                {activityIcon} {topActivity.replace('_', ' ')}
              </span>
            )}
            {contact.frequency && (
              <span className="text-xs text-slate-600 capitalize">{contact.frequency}</span>
            )}
          </div>
        </div>
        <span className="text-slate-500 text-lg ml-2">›</span>
      </div>
    </Link>
  )
}
