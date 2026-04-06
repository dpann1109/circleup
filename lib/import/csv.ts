import Papa from 'papaparse'
import type { ParsedContact } from './vcf'

export type CsvSource = 'yahoo' | 'outlook'

export interface ColumnMapping {
  firstName?: string
  lastName?: string
  email?: string
  phone?: string
}

export interface CsvParseResult {
  headers: string[]
  contacts: (Omit<ParsedContact, 'source'> & { source: 'yahoo' | 'outlook' })[]
  mapping: ColumnMapping
}

export function detectColumnMapping(headers: string[]): ColumnMapping {
  const find = (...candidates: string[]) =>
    headers.find((header) =>
      candidates.some((c) => header.toLowerCase().includes(c.toLowerCase()))
    )

  return {
    firstName: find('first name', 'first'),
    lastName: find('last name', 'last'),
    email: find('e-mail address', 'email'),
    phone: find('mobile phone', 'mobile', 'phone', 'tel'),
  }
}

export function parseCsv(
  content: string,
  source: CsvSource,
  customMapping?: ColumnMapping
): CsvParseResult {
  const parsed = Papa.parse<Record<string, string>>(content, {
    header: true,
    skipEmptyLines: true,
  })

  const headers = parsed.meta.fields ?? []
  const mapping = customMapping ?? detectColumnMapping(headers)

  const contacts = parsed.data
    .map((row) => ({
      firstName: mapping.firstName ? (row[mapping.firstName] ?? '').trim() : '',
      lastName: mapping.lastName ? (row[mapping.lastName] ?? '').trim() : '',
      email: mapping.email ? (row[mapping.email] ?? '').trim() || undefined : undefined,
      phone: mapping.phone ? (row[mapping.phone] ?? '').trim() || undefined : undefined,
      source: source as 'yahoo' | 'outlook',
    }))
    .filter((c) => c.firstName || c.lastName)

  return { headers, contacts, mapping }
}
