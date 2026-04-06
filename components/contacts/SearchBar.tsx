'use client'

import { useRouter } from 'next/navigation'
import { useTransition, useState } from 'react'

export function SearchBar() {
  const router = useRouter()
  const [, startTransition] = useTransition()
  const [value, setValue] = useState('')

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setValue(e.target.value)
    startTransition(() => {
      if (e.target.value.trim()) {
        router.push(`/contacts?search=${encodeURIComponent(e.target.value.trim())}`)
      }
    })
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
