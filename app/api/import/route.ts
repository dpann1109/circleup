import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { parseVcf } from '@/lib/import/vcf'
import { parseCsv, CsvSource } from '@/lib/import/csv'

const BATCH_SIZE = 100

export async function POST(request: NextRequest) {
  const formData = await request.formData()
  const file = formData.get('file') as File
  const source = formData.get('source') as string

  if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 })

  const content = await file.text()
  let rawContacts: Array<{
    firstName: string
    lastName: string
    email?: string
    phone?: string
    source: string
  }> = []

  if (source === 'iphone') {
    rawContacts = parseVcf(content)
  } else if (source === 'yahoo' || source === 'outlook') {
    const result = parseCsv(content, source as CsvSource)
    rawContacts = result.contacts
  } else {
    return NextResponse.json({ error: 'Invalid source' }, { status: 400 })
  }

  let imported = 0
  let skipped = 0
  let errors = 0

  // Process in batches of 100
  for (let i = 0; i < rawContacts.length; i += BATCH_SIZE) {
    const batch = rawContacts.slice(i, i + BATCH_SIZE)

    for (const contact of batch) {
      try {
        // Duplicate detection by email or phone (skip check if neither present)
        const dedupeFilters = [
          contact.email ? { email: contact.email } : null,
          contact.phone ? { phone: contact.phone } : null,
        ].filter(Boolean) as Array<{ email: string } | { phone: string }>

        if (dedupeFilters.length > 0) {
          const existing = await prisma.contact.findFirst({
            where: { OR: dedupeFilters },
          })
          if (existing) {
            skipped++
            continue
          }
        }

        await prisma.contact.create({
          data: {
            firstName: contact.firstName,
            lastName: contact.lastName,
            email: contact.email || null,
            phone: contact.phone || null,
            source: source as 'iphone' | 'yahoo' | 'outlook',
          },
        })
        imported++
      } catch {
        errors++
      }
    }
  }

  return NextResponse.json({ imported, skipped, errors, total: rawContacts.length })
}
