import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { ContactDetail } from '@/components/contacts/ContactDetail'

export const dynamic = 'force-dynamic'

interface PageProps {
  params: { id: string }
}

export default async function ContactDetailPage({ params }: PageProps) {
  const contact = await prisma.contact.findUnique({
    where: { id: params.id },
    include: {
      interactions: { orderBy: { date: 'desc' } },
      spouse: { select: { id: true, firstName: true, lastName: true } },
    },
  })

  if (!contact || contact.status === 'archived') notFound()

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return <ContactDetail contact={contact as any} />
}
