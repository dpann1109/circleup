import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { ContactForm } from '@/components/contacts/ContactForm'

export const dynamic = 'force-dynamic'

export default async function EditContactPage({ params }: { params: { id: string } }) {
  const contact = await prisma.contact.findUnique({ where: { id: params.id } })
  if (!contact) notFound()

  return (
    <div className="pt-6">
      <h1 className="text-xl font-bold text-slate-100 mb-6">
        Edit {contact.firstName} {contact.lastName}
      </h1>
      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
      <ContactForm initial={contact as any} />
    </div>
  )
}
