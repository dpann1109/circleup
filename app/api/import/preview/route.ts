import { NextRequest, NextResponse } from 'next/server'
import { parseCsv, CsvSource } from '@/lib/import/csv'
import { parseVcf } from '@/lib/import/vcf'

export async function POST(request: NextRequest) {
  const formData = await request.formData()
  const file = formData.get('file') as File
  const source = formData.get('source') as string

  if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 })

  const content = await file.text()

  if (source === 'iphone') {
    // vCard has no column mapping — just return contact count preview
    const contacts = parseVcf(content)
    return NextResponse.json({
      source: 'iphone',
      totalRows: contacts.length,
      preview: contacts.slice(0, 3).map((c) => ({
        firstName: c.firstName,
        lastName: c.lastName,
        email: c.email ?? '',
        phone: c.phone ?? '',
      })),
      mapping: null, // no mapping needed for vCard
    })
  }

  if (source === 'yahoo' || source === 'outlook') {
    const result = parseCsv(content, source as CsvSource)
    return NextResponse.json({
      source,
      totalRows: result.contacts.length,
      headers: result.headers,
      mapping: result.mapping,
      preview: result.contacts.slice(0, 3).map((c) => ({
        firstName: c.firstName,
        lastName: c.lastName,
        email: c.email ?? '',
        phone: c.phone ?? '',
      })),
    })
  }

  return NextResponse.json({ error: 'Invalid source' }, { status: 400 })
}
