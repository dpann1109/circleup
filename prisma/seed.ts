import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  await prisma.user.upsert({
    where: { email: 'david@circleup.app' },
    update: {},
    create: {
      name: 'David',
      email: 'david@circleup.app',
      queueSize: 7,
    },
  })
  console.log('Seeded user: David')
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
