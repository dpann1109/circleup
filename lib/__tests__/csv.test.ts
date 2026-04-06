import { describe, it, expect } from 'vitest'
import { parseCsv, detectColumnMapping, CsvSource } from '../import/csv'

const yahooCsv = `First Name,Last Name,Email,Mobile Phone
Mike,Reynolds,mike@example.com,+14155550101
Dana,Lee,dana@example.com,`

const outlookCsv = `First Name,Last Name,E-mail Address,Mobile Phone
Sarah,Wilson,sarah@example.com,+14155550202
Tom,Wilson,,+14155550303`

describe('detectColumnMapping', () => {
  it('detects Yahoo Mail column headers', () => {
    const headers = ['First Name', 'Last Name', 'Email', 'Mobile Phone']
    const mapping = detectColumnMapping(headers)
    expect(mapping.firstName).toBe('First Name')
    expect(mapping.lastName).toBe('Last Name')
    expect(mapping.email).toBe('Email')
    expect(mapping.phone).toBe('Mobile Phone')
  })

  it('detects Outlook column headers', () => {
    const headers = ['First Name', 'Last Name', 'E-mail Address', 'Mobile Phone']
    const mapping = detectColumnMapping(headers)
    expect(mapping.email).toBe('E-mail Address')
  })
})

describe('parseCsv', () => {
  it('parses Yahoo CSV with correct field mapping', () => {
    const result = parseCsv(yahooCsv, 'yahoo')
    expect(result.contacts).toHaveLength(2)
    expect(result.contacts[0].firstName).toBe('Mike')
    expect(result.contacts[0].email).toBe('mike@example.com')
    expect(result.contacts[1].phone).toBeUndefined()
  })

  it('parses Outlook CSV with correct field mapping', () => {
    const result = parseCsv(outlookCsv, 'outlook')
    expect(result.contacts).toHaveLength(2)
    expect(result.contacts[0].email).toBe('sarah@example.com')
  })

  it('returns headers for manual field mapping UI', () => {
    const result = parseCsv(yahooCsv, 'yahoo')
    expect(result.headers).toContain('First Name')
    expect(result.headers).toContain('Email')
  })

  it('skips rows where both firstName and lastName are empty', () => {
    const csv = `First Name,Last Name,Email\n,,test@example.com`
    const result = parseCsv(csv, 'yahoo')
    expect(result.contacts).toHaveLength(0)
  })
})
