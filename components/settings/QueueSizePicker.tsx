'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'

interface QueueSizePickerProps {
  current: number
}

export function QueueSizePicker({ current }: QueueSizePickerProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [value, setValue] = useState(current)

  async function handleChange(newSize: number) {
    setValue(newSize)
    await fetch('/api/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ queueSize: newSize }),
    })
    startTransition(() => router.refresh())
  }

  return (
    <div className="bg-slate-800 rounded-xl px-4 py-4 mb-4">
      <div className="flex justify-between items-center mb-3">
        <div>
          <p className="text-sm font-semibold text-slate-100">Weekly queue size</p>
          <p className="text-xs text-slate-500 mt-0.5">Contacts shown per week</p>
        </div>
        <span className="text-2xl font-bold text-indigo-400">{value}</span>
      </div>
      <div className="flex gap-2">
        {[5, 6, 7, 8, 9, 10].map((n) => (
          <button
            key={n}
            onClick={() => handleChange(n)}
            disabled={isPending}
            className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-colors ${
              value === n
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-700 text-slate-400 hover:bg-slate-600'
            }`}
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  )
}
