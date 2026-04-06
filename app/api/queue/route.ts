import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { computeQueue } from '@/lib/queue'

export async function GET() {
  const [contacts, user] = await Promise.all([
    prisma.contact.findMany({
      where: {
        status: 'active',
        priorityFlag: true,
      },
      include: {
        interactions: { orderBy: { date: 'desc' }, take: 5 },
        spouse: { select: { id: true, firstName: true, lastName: true } },
      },
    }),
    prisma.user.findFirst(),
  ])

  const queueSize = user?.queueSize ?? 7
  const queue = computeQueue(contacts, queueSize, new Date())

  return NextResponse.json({ queue, total: queue.length, queueSize })
}
