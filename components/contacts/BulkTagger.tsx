'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'

const FREQUENCIES = ['weekly', 'biweekly', 'monthly', 'quarterly', 'annual']

const ACTIVITY_TYPES = [
  'phone', 'text', 'email', 'zoom', 'coffee', 'meal',
  'walk', 'hike', 'golf', 'simulator', 'couples_dinner', 'group_event',
]

interface Contact {
  id: string
  firstName: string
  lastName: string
  frequency: string | null
}

interface BulkTaggerProps {
  contacts: Contact[]
}

export function BulkTagger({ contacts }: BulkTaggerProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [selecting, setSelecting] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [frequency, setFrequency] = useState('')
  const [activityTags, setActivityTags] = useState<string[]>([])
  const [priorityFlag, setPriorityFlag] = useState(false)

  function toggleContact(id: string) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) { next.delete(id) } else { next.add(id) }
      return next
    })
  }

  function toggleAll() {
    if (selected.size === contacts.length) {
      setSelected(new Set())
    } else {
      setSelected(new Set(contacts.map((c) => c.id)))
    }
  }

  function toggleActivity(tag: string) {
    setActivityTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    )
  }

  async function handleApply() {
    const updates = Array.from(selected).map((id) =>
      fetch(`/api/contacts/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          frequency: frequency || undefined,
          activityTags: activityTags.length > 0 ? activityTags : undefined,
          priorityFlag: priorityFlag || undefined,
        }),
      })
    )
    await Promise.all(updates)
    setModalOpen(false)
    setSelected(new Set())
    setSelecting(false)
    setFrequency('')
    setActivityTags([])
    setPriorityFlag(false)
    startTransition(() => router.refresh())
  }

  return (
    <div>
      <div className="flex items-center gap-3 mb-3">
        <Button
          variant={selecting ? 'secondary' : 'ghost'}
          size="sm"
          onClick={() => { setSelecting(!selecting); setSelected(new Set()) }}
        >
          {selecting ? 'Cancel' : 'Bulk tag'}
        </Button>
        {selecting && (
          <>
            <button onClick={toggleAll} className="text-xs text-indigo-400 hover:text-indigo-300">
              {selected.size === contacts.length ? 'Deselect all' : 'Select all'}
            </button>
            {selected.size > 0 && (
              <Button variant="primary" size="sm" onClick={() => setModalOpen(true)}>
                Tag {selected.size} contacts
              </Button>
            )}
          </>
        )}
      </div>

      {selecting && (
        <div className="flex flex-col gap-1 mb-4">
          {contacts.map((contact) => (
            <button
              key={contact.id}
              onClick={() => toggleContact(contact.id)}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-colors ${selected.has(contact.id) ? 'bg-indigo-900 border border-indigo-500' : 'bg-slate-800 hover:bg-slate-700'}`}
            >
              <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${selected.has(contact.id) ? 'border-indigo-400 bg-indigo-400' : 'border-slate-600'}`}>
                {selected.has(contact.id) && <span className="text-white text-xs">✓</span>}
              </div>
              <span className="text-sm text-slate-200">{contact.firstName} {contact.lastName}</span>
              {contact.frequency && (
                <span className="ml-auto text-xs text-slate-500 capitalize">{contact.frequency}</span>
              )}
            </button>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={`Tag ${selected.size} contacts`}>
        <div className="flex flex-col gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Frequency</label>
            <div className="flex flex-wrap gap-2">
              {FREQUENCIES.map((f) => (
                <button key={f} type="button" onClick={() => setFrequency(frequency === f ? '' : f)}
                  className={`px-3 py-1.5 rounded-lg text-sm capitalize transition-colors ${frequency === f ? 'bg-indigo-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}>
                  {f}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Activities</label>
            <div className="flex flex-wrap gap-2">
              {ACTIVITY_TYPES.map((t) => (
                <button key={t} type="button" onClick={() => toggleActivity(t)}
                  className={`px-3 py-1.5 rounded-lg text-sm capitalize transition-colors ${activityTags.includes(t) ? 'bg-indigo-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}>
                  {t.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <input id="bulk-priority" type="checkbox" checked={priorityFlag} onChange={(e) => setPriorityFlag(e.target.checked)} className="w-4 h-4 accent-indigo-600" />
            <label htmlFor="bulk-priority" className="text-sm text-slate-300">Add to weekly queue (priority)</label>
          </div>
          <Button variant="primary" size="lg" onClick={handleApply} disabled={isPending || (!frequency && activityTags.length === 0 && !priorityFlag)}>
            {isPending ? 'Applying…' : 'Apply to selected'}
          </Button>
        </div>
      </Modal>
    </div>
  )
}
