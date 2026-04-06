import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const search = searchParams.get('search')?.trim()
  const paused = searchParams.get('paused') === 'true'

  const contacts = await prisma.contact.findMany({
    where: {
      status: 'active',
      outreachPaused: paused ? true : undefined,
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
      interactions: { orderBy: { date: 'desc' }, take: 1 },
    },
    orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
  })

  return NextResponse.json(contacts)
}

export async function POST(request: NextRequest) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let body: any
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const contact = await prisma.contact.create({
    data: {
      firstName: body.firstName,
      lastName: body.lastName,
      phone: body.phone || null,
      email: body.email || null,
      frequency: body.frequency || null,
      interactionTypes: body.interactionTypes || [],
      activityTags: body.activityTags || [],
      notes: body.notes || null,
      source: 'manual',
    },
  })

  return NextResponse.json(contact, { status: 201 })
}
