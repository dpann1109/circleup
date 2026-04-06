import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import { ImportFlow } from '@/components/import/ImportFlow'
import { QueueSizePicker } from '@/components/settings/QueueSizePicker'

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
      <QueueSizePicker current={user?.queueSize ?? 7} />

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
