'use client'

import { useRouter } from 'next/navigation'
import { useTransition, useState, useRef } from 'react'

export function SearchBar() {
  const router = useRouter()
  const [, startTransition] = useTransition()
  const [value, setValue] = useState('')
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const q = e.target.value
    setValue(q)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      if (q.trim()) {
        startTransition(() => {
          router.push(`/contacts?search=${encodeURIComponent(q.trim())}`)
        })
      }
    }, 300)
  }

  return (
    <div className="relative mb-4">
      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-sm">🔍</span>
      <input
        type="search"
        placeholder="Search all contacts…"
        value={value}
        onChange={handleChange}
        className="w-full bg-slate-800 border border-slate-700 text-slate-100 rounded-xl pl-9 pr-4 py-2.5 text-sm placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
      />
    </div>
  )
}
