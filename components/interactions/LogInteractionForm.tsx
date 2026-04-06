'use client'

import { useState, useTransition, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'

const ACTIVITY_TYPES = [
  { value: 'phone', label: '📞 Phone call' },
  { value: 'text', label: '💬 Text message' },
  { value: 'email', label: '📧 Email' },
  { value: 'zoom', label: '💻 Zoom / video call' },
  { value: 'coffee', label: '☕ Coffee' },
  { value: 'meal', label: '🍽️ Meal (lunch/dinner)' },
  { value: 'walk', label: '🚶 Walk' },
  { value: 'hike', label: '🥾 Hike' },
  { value: 'golf', label: '⛳ Golf' },
  { value: 'simulator', label: '🏠 Simulator round' },
  { value: 'couples_dinner', label: '👫 Couples dinner' },
  { value: 'group_event', label: '👥 Group event' },
]

interface LogInteractionFormProps {
  contactId: string
  contactName: string
  open: boolean
  onClose: () => void
}

export function LogInteractionForm({
  contactId,
  contactName,
  open,
  onClose,
}: LogInteractionFormProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [type, setType] = useState('phone')
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [notes, setNotes] = useState('')

  useEffect(() => {
    if (open) {
      setType('phone')
      setDate(new Date().toISOString().split('T')[0])
      setNotes('')
    }
  }, [open])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    await fetch(`/api/contacts/${contactId}/interactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, date, notes }),
    })
    onClose()
    startTransition(() => router.refresh())
  }

  return (
    <Modal open={open} onClose={onClose} title={`Log interaction with ${contactName}`}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">
            Activity type
          </label>
          <div className="grid grid-cols-2 gap-1.5">
            {ACTIVITY_TYPES.map((at) => (
              <button
                key={at.value}
                type="button"
                onClick={() => setType(at.value)}
                className={`text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                  type === at.value
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                }`}
              >
                {at.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1.5">
            Date
          </label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full bg-slate-700 border border-slate-600 text-slate-100 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            required
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1.5">
            Notes (optional)
          </label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            placeholder="What did you talk about?"
            className="w-full bg-slate-700 border border-slate-600 text-slate-100 rounded-lg px-3 py-2.5 text-sm placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
          />
        </div>

        <Button type="submit" variant="primary" size="lg" disabled={isPending}>
          {isPending ? 'Saving…' : 'Log interaction'}
        </Button>
      </form>
    </Modal>
  )
}
