'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'

const FREQUENCIES = ['weekly', 'biweekly', 'monthly', 'quarterly', 'annual']

const ACTIVITY_TYPES = [
  'phone', 'text', 'email', 'zoom', 'coffee', 'meal',
  'walk', 'hike', 'golf', 'simulator', 'couples_dinner', 'group_event',
]

interface ContactFormProps {
  initial?: {
    id?: string
    firstName?: string
    lastName?: string
    phone?: string | null
    email?: string | null
    frequency?: string | null
    activityTags?: string[]
    interactionTypes?: string[]
    notes?: string | null
    priorityFlag?: boolean
  }
}

export function ContactForm({ initial = {} }: ContactFormProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [form, setForm] = useState({
    firstName: initial.firstName ?? '',
    lastName: initial.lastName ?? '',
    phone: initial.phone ?? '',
    email: initial.email ?? '',
    frequency: initial.frequency ?? '',
    activityTags: initial.activityTags ?? [],
    interactionTypes: initial.interactionTypes ?? [],
    notes: initial.notes ?? '',
    priorityFlag: initial.priorityFlag ?? false,
  })

  function toggleTag(list: 'activityTags' | 'interactionTypes', value: string) {
    setForm((prev) => ({
      ...prev,
      [list]: prev[list].includes(value)
        ? prev[list].filter((t) => t !== value)
        : [...prev[list], value],
    }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const method = initial.id ? 'PATCH' : 'POST'
    const url = initial.id ? `/api/contacts/${initial.id}` : '/api/contacts'
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    if (!res.ok) return
    const contact = await res.json()
    startTransition(() => router.push(`/contacts/${contact.id}`))
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <div className="flex gap-3">
        <Input id="firstName" label="First name" value={form.firstName} onChange={(e) => setForm((p) => ({ ...p, firstName: e.target.value }))} required />
        <Input id="lastName" label="Last name" value={form.lastName} onChange={(e) => setForm((p) => ({ ...p, lastName: e.target.value }))} />
      </div>

      <Input id="phone" label="Phone" type="tel" value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} placeholder="+1 415 555 0100" />
      <Input id="email" label="Email" type="email" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} placeholder="name@example.com" />

      <div>
        <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Frequency</label>
        <div className="flex flex-wrap gap-2">
          {FREQUENCIES.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setForm((p) => ({ ...p, frequency: f }))}
              className={`px-3 py-1.5 rounded-lg text-sm capitalize transition-colors ${form.frequency === f ? 'bg-indigo-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Activities</label>
        <div className="flex flex-wrap gap-2">
          {ACTIVITY_TYPES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => toggleTag('activityTags', t)}
              className={`px-3 py-1.5 rounded-lg text-sm capitalize transition-colors ${form.activityTags.includes(t) ? 'bg-indigo-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}
            >
              {t.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1.5">Notes</label>
        <textarea
          value={form.notes}
          onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
          rows={4}
          placeholder="Relationship notes, preferences, context…"
          className="w-full bg-slate-800 border border-slate-700 text-slate-100 rounded-lg px-3 py-2.5 text-sm placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
        />
      </div>

      <div className="flex items-center gap-3">
        <input
          id="priority"
          type="checkbox"
          checked={form.priorityFlag}
          onChange={(e) => setForm((p) => ({ ...p, priorityFlag: e.target.checked }))}
          className="w-4 h-4 accent-indigo-600"
        />
        <label htmlFor="priority" className="text-sm text-slate-300">Add to weekly queue (priority)</label>
      </div>

      <Button type="submit" variant="primary" size="lg" disabled={isPending}>
        {isPending ? 'Saving…' : initial.id ? 'Save changes' : 'Add contact'}
      </Button>
    </form>
  )
}
