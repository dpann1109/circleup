import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function POST(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const contact = await prisma.contact.findUnique({
    where: { id: params.id },
    select: { outreachPaused: true },
  })

  if (!contact) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const updated = await prisma.contact.update({
    where: { id: params.id },
    data: { outreachPaused: !contact.outreachPaused },
  })

  return NextResponse.json(updated)
}
