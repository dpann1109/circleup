import { describe, it, expect } from 'vitest'
import { parseVcf } from '../import/vcf'

const singleContact = `BEGIN:VCARD
VERSION:3.0
FN:Mike Reynolds
N:Reynolds;Mike;;;
TEL;type=CELL:+14155550101
EMAIL:mike@example.com
END:VCARD`

const multipleContacts = `BEGIN:VCARD
VERSION:3.0
FN:Mike Reynolds
N:Reynolds;Mike;;;
TEL:+14155550101
EMAIL:mike@example.com
END:VCARD
BEGIN:VCARD
VERSION:3.0
FN:Dana Lee
N:Lee;Dana;;;
EMAIL:dana@example.com
END:VCARD`

const missingName = `BEGIN:VCARD
VERSION:3.0
TEL:+14155550102
END:VCARD`

describe('parseVcf', () => {
  it('parses a single contact', () => {
    const result = parseVcf(singleContact)
    expect(result).toHaveLength(1)
    expect(result[0].firstName).toBe('Mike')
    expect(result[0].lastName).toBe('Reynolds')
    expect(result[0].phone).toBe('+14155550101')
    expect(result[0].email).toBe('mike@example.com')
  })

  it('parses multiple contacts from one file', () => {
    const result = parseVcf(multipleContacts)
    expect(result).toHaveLength(2)
    expect(result[1].firstName).toBe('Dana')
  })

  it('skips contacts with no parseable name', () => {
    const result = parseVcf(missingName)
    expect(result).toHaveLength(0)
  })

  it('handles FN field fallback when N is absent', () => {
    const vcf = `BEGIN:VCARD\nVERSION:3.0\nFN:Single Name\nEND:VCARD`
    const result = parseVcf(vcf)
    expect(result[0].firstName).toBe('Single')
    expect(result[0].lastName).toBe('Name')
  })
})
