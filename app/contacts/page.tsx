import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import { ContactList } from '@/components/contacts/ContactList'
import { SearchBar } from '@/components/contacts/SearchBar'
import { BulkTagger } from '@/components/contacts/BulkTagger'

export const dynamic = 'force-dynamic'

interface PageProps {
  searchParams: { search?: string }
}

export default async function ContactsPage({ searchParams }: PageProps) {
  const search = searchParams.search?.trim()

  const contacts = await prisma.contact.findMany({
    where: {
      status: 'active',
      ...(search && {
        OR: [
          { firstName: { contains: search, mode: 'insensitive' } },
          { lastName: { contains: search, mode: 'insensitive' } },
          { email: { contains: search, mode: 'insensitive' } },
          { notes: { contains: search, mode: 'insensitive' } },
        ],
      }),
    },
    include: {
      spouse: { select: { id: true, firstName: true, lastName: true } },
    },
    orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
    take: 200,
  })

  return (
    <div className="pt-6">
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-xl font-bold text-slate-100">
          {search ? `Results for "${search}"` : 'All Contacts'}
        </h1>
        <Link
          href="/contacts/new"
          className="text-sm font-semibold text-indigo-400 hover:text-indigo-300"
        >
          + Add
        </Link>
      </div>

      <SearchBar />

      <div className="flex items-start justify-between mb-3">
        <p className="text-xs text-slate-500">
          {contacts.length} contact{contacts.length !== 1 ? 's' : ''}
        </p>
      </div>
      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
      <BulkTagger contacts={contacts as any} />

      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
      <ContactList contacts={contacts as any} />

      {/* Bottom nav spacer */}
      <div className="h-20" />

      {/* Bottom nav */}
      <div className="fixed bottom-0 left-0 right-0 bg-slate-900 border-t border-slate-800 px-4 py-3 flex justify-around max-w-2xl mx-auto">
        <Link href="/queue" className="flex flex-col items-center gap-1">
          <span className="text-slate-500 text-xl">🏠</span>
          <span className="text-xs text-slate-500">Queue</span>
        </Link>
        <Link href="/contacts" className="flex flex-col items-center gap-1">
          <span className="text-indigo-400 text-xl">👥</span>
          <span className="text-xs text-indigo-400 font-semibold">Contacts</span>
        </Link>
        <Link href="/settings" className="flex flex-col items-center gap-1">
          <span className="text-slate-500 text-xl">⚙️</span>
          <span className="text-xs text-slate-500">Settings</span>
        </Link>
      </div>
    </div>
  )
}
