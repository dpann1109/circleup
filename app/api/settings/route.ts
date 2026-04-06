import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  const user = await prisma.user.findFirst()
  return NextResponse.json(user)
}

export async function PATCH(request: NextRequest) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let body: any
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const user = await prisma.user.findFirst()
  if (!user) return NextResponse.json({ error: 'No user found' }, { status: 404 })

  const queueSize = Math.min(10, Math.max(5, parseInt(body.queueSize ?? '7', 10)))

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { queueSize },
  })

  return NextResponse.json(updated)
}
