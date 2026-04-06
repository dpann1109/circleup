import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const contact = await prisma.contact.findUnique({
    where: { id: params.id },
    include: {
      interactions: { orderBy: { date: 'desc' } },
      spouse: { select: { id: true, firstName: true, lastName: true } },
    },
  })

  if (!contact) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(contact)
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let body: any
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const contact = await prisma.contact.update({
    where: { id: params.id },
    data: {
      firstName: body.firstName,
      lastName: body.lastName,
      phone: body.phone,
      email: body.email,
      frequency: body.frequency,
      interactionTypes: body.interactionTypes,
      activityTags: body.activityTags,
      notes: body.notes,
      priorityFlag: body.priorityFlag,
      spouseId: body.spouseId,
      status: body.status,
    },
  })

  return NextResponse.json(contact)
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  await prisma.contact.update({
    where: { id: params.id },
    data: { status: 'archived' },
  })
  return new NextResponse(null, { status: 204 })
}
