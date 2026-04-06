export interface ParsedContact {
  firstName: string
  lastName: string
  phone?: string
  email?: string
  source: 'iphone'
}

export function parseVcf(content: string): ParsedContact[] {
  const blocks = content
    .split(/BEGIN:VCARD/i)
    .slice(1)
    .map((block) => 'BEGIN:VCARD\n' + block.split(/END:VCARD/i)[0])

  const results: ParsedContact[] = []

  for (const block of blocks) {
    const lines = block.split(/\r?\n/)
    const get = (prefix: string) => {
      const line = lines.find((l) =>
        l.toUpperCase().startsWith(prefix.toUpperCase())
      )
      return line ? line.split(':').slice(1).join(':').trim() : undefined
    }

    // Try N field first (structured name)
    const nField = get('N:') ?? get('N;')
    let firstName = ''
    let lastName = ''

    if (nField) {
      const parts = nField.split(';')
      lastName = parts[0]?.trim() ?? ''
      firstName = parts[1]?.trim() ?? ''
    }

    // Fall back to FN (full name)
    if (!firstName && !lastName) {
      const fn = get('FN:')
      if (fn) {
        const parts = fn.trim().split(/\s+/)
        firstName = parts.slice(0, -1).join(' ') || parts[0]
        lastName = parts.length > 1 ? parts[parts.length - 1] : ''
      }
    }

    if (!firstName && !lastName) continue

    const phone =
      get('TEL;type=CELL') ??
      get('TEL;TYPE=CELL') ??
      get('TEL;CELL') ??
      get('TEL:')

    const email =
      get('EMAIL;type=INTERNET') ??
      get('EMAIL;TYPE=INTERNET') ??
      get('EMAIL:')

    results.push({
      firstName: firstName || 'Unknown',
      lastName,
      phone: phone || undefined,
      email: email || undefined,
      source: 'iphone',
    })
  }

  return results
}
