'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Avatar } from '@/components/ui/Avatar'
import { UrgencyBadge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { LogInteractionForm } from '@/components/interactions/LogInteractionForm'
import { getDaysOverdue } from '@/lib/utils'

interface Interaction {
  id: string
  date: string
  type: string
  notes: string | null
}

interface Contact {
  id: string
  firstName: string
  lastName: string
  phone: string | null
  email: string | null
  frequency: string | null
  activityTags: string[]
  interactionTypes: string[]
  notes: string | null
  lastContactDate: string | null
  priorityFlag: boolean
  outreachPaused: boolean
  snoozedUntil: string | null
  interactions: Interaction[]
  spouse: { id: string; firstName: string; lastName: string } | null
}

const ACTIVITY_ICONS: Record<string, string> = {
  golf: '⛳', coffee: '☕', meal: '🍽️', phone: '📞',
  text: '💬', email: '📧', zoom: '💻', hike: '🥾',
  walk: '🚶', simulator: '🏠', couples_dinner: '👫', group_event: '👥',
}

export function ContactDetail({ contact }: { contact: Contact }) {
  const router = useRouter()
  const [logOpen, setLogOpen] = useState(false)
  const [showAllHistory, setShowAllHistory] = useState(false)
  const [isPending, startTransition] = useTransition()
  const [spouseSearch, setSpouseSearch] = useState('')
  const [spouseResults, setSpouseResults] = useState<Array<{id: string; firstName: string; lastName: string}>>([])

  const daysOverdue = getDaysOverdue(
    contact.lastContactDate ? new Date(contact.lastContactDate) : null,
    contact.frequency ?? 'monthly',
    new Date()
  )

  async function handleSnooze() {
    await fetch(`/api/contacts/${contact.id}/snooze`, { method: 'POST' })
    startTransition(() => router.back())
  }

  async function handlePause() {
    await fetch(`/api/contacts/${contact.id}/pause`, { method: 'POST' })
    startTransition(() => router.refresh())
  }

  async function searchSpouse(q: string) {
    setSpouseSearch(q)
    if (!q.trim()) { setSpouseResults([]); return }
    const res = await fetch(`/api/contacts?search=${encodeURIComponent(q)}`)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const contacts = await res.json()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    setSpouseResults(contacts.filter((c: any) => c.id !== contact.id).slice(0, 5))
  }

  async function linkSpouse(spouseId: string) {
    await fetch(`/api/contacts/${contact.id}/spouse`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ spouseId }),
    })
    setSpouseSearch('')
    setSpouseResults([])
    startTransition(() => router.refresh())
  }

  async function unlinkSpouse() {
    await fetch(`/api/contacts/${contact.id}/spouse`, { method: 'DELETE' })
    startTransition(() => router.refresh())
  }

  const recentHistory = showAllHistory
    ? contact.interactions
    : contact.interactions.slice(0, 5)

  return (
    <div className="pt-6 pb-8">
      {/* Back + Edit */}
      <div className="flex items-center justify-between mb-5">
        <button onClick={() => router.back()} className="text-slate-400 hover:text-slate-200 text-sm flex items-center gap-1">
          ‹ Back
        </button>
        <Link href={`/contacts/${contact.id}/edit`} className="text-sm text-indigo-400 hover:text-indigo-300">
          Edit
        </Link>
      </div>

      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Avatar firstName={contact.firstName} lastName={contact.lastName} size="lg" />
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-100">
              {contact.firstName} {contact.lastName}
            </h1>
            {contact.spouse && <span className="text-base">💍</span>}
          </div>
          <div className="flex items-center gap-2 mt-1">
            {contact.frequency && (
              <span className="text-xs text-slate-400 capitalize">{contact.frequency}</span>
            )}
            {contact.outreachPaused && (
              <span className="text-xs bg-slate-700 text-slate-400 px-2 py-0.5 rounded-full">Paused</span>
            )}
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2 mb-5">
        <div className="bg-slate-800 rounded-xl p-3 text-center">
          <UrgencyBadge daysOverdue={daysOverdue} />
          <p className="text-xs text-slate-500 mt-1">status</p>
        </div>
        <div className="bg-slate-800 rounded-xl p-3 text-center">
          <p className="font-bold text-slate-100 text-base">{contact.interactions.length}</p>
          <p className="text-xs text-slate-500">interactions</p>
        </div>
        <div className="bg-slate-800 rounded-xl p-3 text-center">
          <p className="font-bold text-slate-100 text-sm">
            {contact.lastContactDate
              ? new Date(contact.lastContactDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
              : 'Never'}
          </p>
          <p className="text-xs text-slate-500">last contact</p>
        </div>
      </div>

      {/* Primary action */}
      <Button
        variant="primary"
        size="lg"
        onClick={() => setLogOpen(true)}
        className="mb-3"
      >
        Log Interaction
      </Button>

      {/* Secondary actions */}
      <div className="flex gap-2 mb-6">
        <Button
          variant="secondary"
          size="sm"
          onClick={handleSnooze}
          disabled={isPending}
          className="flex-1"
        >
          Skip This Week
        </Button>
        <Button
          variant={contact.outreachPaused ? 'secondary' : 'ghost'}
          size="sm"
          onClick={handlePause}
          disabled={isPending}
          className="flex-1"
        >
          {contact.outreachPaused ? 'Resume Outreach' : 'Pause Outreach'}
        </Button>
      </div>

      {/* Notes */}
      {contact.notes && (
        <div className="bg-slate-800 rounded-xl p-4 mb-4">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Notes</p>
          <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap">{contact.notes}</p>
        </div>
      )}

      {/* Contact info */}
      {(contact.phone || contact.email) && (
        <div className="bg-slate-800 rounded-xl p-4 mb-4">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Contact</p>
          {contact.phone && (
            <a href={`tel:${contact.phone}`} className="text-sm text-indigo-400 block mb-1">
              📞 {contact.phone}
            </a>
          )}
          {contact.email && (
            <a href={`mailto:${contact.email}`} className="text-sm text-indigo-400 block">
              📧 {contact.email}
            </a>
          )}
        </div>
      )}

      {/* Activity tags */}
      {contact.activityTags.length > 0 && (
        <div className="mb-4">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Activities</p>
          <div className="flex flex-wrap gap-2">
            {contact.activityTags.map((tag) => (
              <span key={tag} className="text-xs bg-slate-800 text-slate-400 px-2.5 py-1 rounded-full">
                {ACTIVITY_ICONS[tag] ?? '•'} {tag.replace('_', ' ')}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Spouse / Partner */}
      <div className="mb-4">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Spouse / Partner</p>
        {contact.spouse ? (
          <div className="flex items-center justify-between bg-slate-800 rounded-xl px-4 py-3">
            <Link href={`/contacts/${contact.spouse.id}`} className="text-sm text-indigo-400 hover:text-indigo-300">
              💍 {contact.spouse.firstName} {contact.spouse.lastName}
            </Link>
            <button onClick={unlinkSpouse} className="text-xs text-slate-500 hover:text-red-400">Unlink</button>
          </div>
        ) : (
          <div className="bg-slate-800 rounded-xl px-4 py-3">
            <input
              type="search"
              placeholder="Search contacts to link…"
              value={spouseSearch}
              onChange={(e) => searchSpouse(e.target.value)}
              className="w-full bg-transparent text-slate-300 text-sm placeholder-slate-600 focus:outline-none"
            />
            {spouseResults.length > 0 && (
              <div className="mt-2 flex flex-col gap-1">
                {spouseResults.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => linkSpouse(c.id)}
                    className="text-left text-sm text-slate-300 hover:text-indigo-400 py-1 border-t border-slate-700 first:border-0"
                  >
                    {c.firstName} {c.lastName}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Interaction history */}
      {contact.interactions.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">History</p>
          <div className="flex flex-col gap-1.5">
            {recentHistory.map((interaction) => (
              <div key={interaction.id} className="flex justify-between items-start bg-slate-800 rounded-lg px-4 py-3">
                <div>
                  <p className="text-sm text-slate-300">
                    {ACTIVITY_ICONS[interaction.type] ?? '•'} {interaction.type.replace('_', ' ')}
                  </p>
                  {interaction.notes && (
                    <p className="text-xs text-slate-500 mt-0.5">{interaction.notes}</p>
                  )}
                </div>
                <span className="text-xs text-slate-500 flex-shrink-0 ml-3">
                  {new Date(interaction.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </span>
              </div>
            ))}
          </div>
          {contact.interactions.length > 5 && (
            <button
              onClick={() => setShowAllHistory(!showAllHistory)}
              className="mt-2 text-xs text-indigo-400 hover:text-indigo-300 w-full text-center py-2"
            >
              {showAllHistory ? 'Show less' : `Show all ${contact.interactions.length} interactions`}
            </button>
          )}
        </div>
      )}

      {/* Log interaction modal */}
      <LogInteractionForm
        contactId={contact.id}
        contactName={contact.firstName}
        open={logOpen}
        onClose={() => setLogOpen(false)}
      />

      {/* Bottom nav spacer */}
      <div className="h-20" />

      {/* Bottom nav */}
      <div className="fixed bottom-0 left-0 right-0 bg-slate-900 border-t border-slate-800 px-4 py-3 flex justify-around max-w-2xl mx-auto">
        <Link href="/queue" className="flex flex-col items-center gap-1">
          <span className="text-slate-500 text-xl">🏠</span>
          <span className="text-xs text-slate-500">Queue</span>
        </Link>
        <Link href="/contacts" className="flex flex-col items-center gap-1">
          <span className="text-slate-500 text-xl">👥</span>
          <span className="text-xs text-slate-500">Contacts</span>
        </Link>
        <Link href="/settings" className="flex flex-col items-center gap-1">
          <span className="text-slate-500 text-xl">⚙️</span>
          <span className="text-xs text-slate-500">Settings</span>
        </Link>
      </div>
    </div>
  )
}
