import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import { ImportFlow } from '@/components/import/ImportFlow'

export const dynamic = 'force-dynamic'

export default async function SettingsPage() {
  const user = await prisma.user.findFirst()

  return (
    <div className="pt-6">
      <h1 className="text-xl font-bold text-slate-100 mb-6">Settings</h1>

      {/* Import section */}
      <div className="mb-8">
        <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wide mb-3">
          Import Contacts
        </h2>
        <ImportFlow />
      </div>

      {/* Queue size */}
      <div className="bg-slate-800 rounded-xl px-4 py-4 mb-4">
        <div className="flex justify-between items-center">
          <div>
            <p className="text-sm font-semibold text-slate-100">Weekly queue size</p>
            <p className="text-xs text-slate-500 mt-0.5">Contacts shown per week</p>
          </div>
          <span className="text-lg font-bold text-indigo-400">{user?.queueSize ?? 7}</span>
        </div>
        <p className="text-xs text-slate-600 mt-2">Editable in a future update (range: 5–10)</p>
      </div>

      {/* Bottom nav */}
      <div className="h-20" />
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
          <span className="text-indigo-400 text-xl">⚙️</span>
          <span className="text-xs text-indigo-400 font-semibold">Settings</span>
        </Link>
      </div>
    </div>
  )
}
