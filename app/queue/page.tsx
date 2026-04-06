import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import { computeQueue } from '@/lib/queue'
import { QueueCard } from '@/components/queue/QueueCard'
import { SearchBar } from '@/components/contacts/SearchBar'

export const dynamic = 'force-dynamic'

export default async function QueuePage() {
  const [contacts, user] = await Promise.all([
    prisma.contact.findMany({
      where: { status: 'active', priorityFlag: true },
      include: {
        spouse: { select: { id: true, firstName: true, lastName: true } },
      },
    }),
    prisma.user.findFirst(),
  ])

  const queueSize = user?.queueSize ?? 7
  const queue = computeQueue(contacts, queueSize, new Date())

  return (
    <div className="pt-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-1">
        <h1 className="text-2xl font-bold text-slate-100">CircleUp</h1>
        <Link href="/settings" className="text-slate-400 hover:text-slate-200 text-sm">
          Settings
        </Link>
      </div>

      <div className="flex items-center justify-between mb-5">
        <p className="text-slate-400 text-sm">Due this week</p>
        {queue.length > 0 && (
          <span className="bg-indigo-600 text-white text-xs font-bold px-2.5 py-1 rounded-full">
            {queue.length}
          </span>
        )}
      </div>

      {/* Search */}
      <SearchBar />

      {/* Queue */}
      {queue.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-slate-400 text-base">You&apos;re all caught up 🎉</p>
          <p className="text-slate-600 text-sm mt-1">No priority contacts due this week.</p>
          <Link href="/contacts" className="mt-4 inline-block text-indigo-400 text-sm hover:text-indigo-300">
            View all contacts →
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-2 mt-4">
          {queue.map((contact) => (
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            <QueueCard key={contact.id} contact={contact as any} />
          ))}
        </div>
      )}

      {/* Bottom nav */}
      <div className="fixed bottom-0 left-0 right-0 bg-slate-900 border-t border-slate-800 px-4 py-3 flex justify-around max-w-2xl mx-auto">
        <Link href="/queue" className="flex flex-col items-center gap-1">
          <span className="text-indigo-400 text-xl">🏠</span>
          <span className="text-xs text-indigo-400 font-semibold">Queue</span>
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

      <div className="h-20" /> {/* Bottom nav spacer */}
    </div>
  )
}
