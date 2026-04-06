import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// POST: link two contacts as spouses (bidirectional)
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

  const { spouseId } = body

  if (params.id === spouseId) {
    return NextResponse.json({ error: 'Cannot link contact to themselves' }, { status: 400 })
  }

  const spouseExists = await prisma.contact.findUnique({
    where: { id: spouseId },
    select: { id: true },
  })
  if (!spouseExists) {
    return NextResponse.json({ error: 'Spouse contact not found' }, { status: 404 })
  }

  // Set bidirectionally in a transaction
  await prisma.$transaction([
    prisma.contact.update({
      where: { id: params.id },
      data: { spouseId },
    }),
    prisma.contact.update({
      where: { id: spouseId },
      data: { spouseId: params.id },
    }),
  ])

  return NextResponse.json({ ok: true })
}

// DELETE: unlink spouse (bidirectional)
export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const contact = await prisma.contact.findUnique({
    where: { id: params.id },
    select: { spouseId: true },
  })

  if (!contact?.spouseId) {
    return new NextResponse(null, { status: 204 })
  }

  await prisma.$transaction([
    prisma.contact.update({
      where: { id: params.id },
      data: { spouseId: null },
    }),
    prisma.contact.update({
      where: { id: contact.spouseId },
      data: { spouseId: null },
    }),
  ])

  return new NextResponse(null, { status: 204 })
}
