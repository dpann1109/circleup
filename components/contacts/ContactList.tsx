'use client'

import Link from 'next/link'
import { Avatar } from '@/components/ui/Avatar'

interface Contact {
  id: string
  firstName: string
  lastName: string
  email: string | null
  frequency: string | null
  priorityFlag: boolean
  outreachPaused: boolean
  activityTags: string[]
  spouse: { id: string; firstName: string; lastName: string } | null
}

interface ContactListProps {
  contacts: Contact[]
}

export function ContactList({ contacts }: ContactListProps) {
  if (contacts.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-slate-500">No contacts found.</p>
      </div>
    )
  }

  // Group by first letter of last name
  const grouped: Record<string, Contact[]> = {}
  for (const contact of contacts) {
    const letter = contact.lastName.charAt(0).toUpperCase() || '#'
    if (!grouped[letter]) grouped[letter] = []
    grouped[letter].push(contact)
  }

  return (
    <div className="flex flex-col gap-1">
      {Object.entries(grouped)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([letter, group]) => (
          <div key={letter}>
            <div className="text-xs font-bold text-slate-500 uppercase tracking-wider px-1 py-2 mt-3 first:mt-0">
              {letter}
            </div>
            {group.map((contact) => (
              <Link key={contact.id} href={`/contacts/${contact.id}`}>
                <div className="flex items-center bg-slate-800 rounded-xl px-4 py-3 mb-1 hover:bg-slate-700 transition-colors">
                  <Avatar firstName={contact.firstName} lastName={contact.lastName} size="sm" />
                  <div className="ml-3 flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-medium text-slate-100 truncate text-sm">
                        {contact.firstName} {contact.lastName}
                      </span>
                      {contact.spouse && <span className="text-xs">💍</span>}
                      {contact.outreachPaused && (
                        <span className="text-xs text-slate-500 bg-slate-700 px-1.5 py-0.5 rounded">paused</span>
                      )}
                    </div>
                    {contact.frequency && (
                      <p className="text-xs text-slate-500 mt-0.5">{contact.frequency}</p>
                    )}
                  </div>
                  {contact.priorityFlag && (
                    <span className="w-2 h-2 rounded-full bg-indigo-500 flex-shrink-0" />
                  )}
                  <span className="text-slate-600 text-lg ml-2">›</span>
                </div>
              </Link>
            ))}
          </div>
        ))}
    </div>
  )
}
