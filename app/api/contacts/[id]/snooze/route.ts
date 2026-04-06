import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getNextDueDate } from '@/lib/utils'

export async function POST(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const contact = await prisma.contact.findUnique({
    where: { id: params.id },
    select: { frequency: true, lastContactDate: true },
  })

  if (!contact) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const freq = contact.frequency ?? 'monthly'
  const snoozedUntil = getNextDueDate(contact.lastContactDate, freq)

  const updated = await prisma.contact.update({
    where: { id: params.id },
    data: { snoozedUntil },
  })

  return NextResponse.json(updated)
}
