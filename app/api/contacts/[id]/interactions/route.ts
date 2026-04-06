import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const interactions = await prisma.interaction.findMany({
    where: { contactId: params.id },
    orderBy: { date: 'desc' },
  })
  return NextResponse.json(interactions)
}

export async function POST(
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

  const [interaction] = await prisma.$transaction([
    prisma.interaction.create({
      data: {
        contactId: params.id,
        date: new Date(body.date),
        type: body.type,
        notes: body.notes || null,
        outcome: body.outcome || null,
      },
    }),
    // Auto-clear priority flag and update lastContactDate
    prisma.contact.update({
      where: { id: params.id },
      data: {
        priorityFlag: false,
        lastContactDate: new Date(body.date),
        snoozedUntil: null,
      },
    }),
  ])

  return NextResponse.json(interaction, { status: 201 })
}
