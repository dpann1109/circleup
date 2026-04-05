# CircleUp Phase 0 — Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a working, mobile-first web app where the user can import 500+ contacts, manage a weekly queue of 5–10 priority people, log interactions, and use skip/pause controls — all persisted in a cloud PostgreSQL database.

**Architecture:** Next.js 14 App Router (full-stack, server components for data pages, client components for forms/interactivity). PostgreSQL via Neon with Prisma ORM. Dark-themed Tailwind UI. Clean REST API layer designed to be agent-callable in a later phase.

**Tech Stack:** Next.js 14, TypeScript, Tailwind CSS 3, Prisma 5, Neon (serverless Postgres), Vitest (unit tests), Papa Parse (CSV), Vercel (deployment)

**Spec:** `docs/superpowers/specs/2026-04-05-circleup-design.md`

---

## Prerequisites (before starting)

- Node.js 18+ installed (`node --version`)
- A free [Neon](https://neon.tech) account — create a project, copy the connection string
- A free [Vercel](https://vercel.com) account
- Git initialized in `c:/Users/dpann/OneDrive/Visual Studio Projects/CircleUp`

---

## File Map

| File | Responsibility |
|---|---|
| `prisma/schema.prisma` | Database schema — all models and enums |
| `lib/prisma.ts` | Prisma client singleton |
| `lib/queue.ts` | Pure queue computation logic (no DB calls) |
| `lib/import/vcf.ts` | vCard (.vcf) parser → Contact array |
| `lib/import/csv.ts` | CSV parser + field mapper → Contact array |
| `lib/utils.ts` | Shared helpers (date math, initials) |
| `app/layout.tsx` | Root layout — dark bg, PWA meta, font |
| `app/page.tsx` | Root redirect → /queue |
| `app/queue/page.tsx` | Due This Week dashboard (Server Component) |
| `app/contacts/page.tsx` | All Contacts list + search (Client Component) |
| `app/contacts/[id]/page.tsx` | Contact Detail (Server Component shell + client actions) |
| `app/settings/page.tsx` | Settings + Import entry point |
| `app/api/queue/route.ts` | GET /api/queue — returns computed weekly queue |
| `app/api/contacts/route.ts` | GET (list+search) / POST (create) |
| `app/api/contacts/[id]/route.ts` | GET / PATCH / DELETE single contact |
| `app/api/contacts/[id]/snooze/route.ts` | POST — set snoozedUntil |
| `app/api/contacts/[id]/pause/route.ts` | POST — toggle outreachPaused |
| `app/api/contacts/[id]/interactions/route.ts` | GET list / POST create (clears priorityFlag) |
| `app/api/import/route.ts` | POST — multipart file upload, parse, batch upsert |
| `components/ui/Button.tsx` | Reusable button variants |
| `components/ui/Badge.tsx` | Urgency badge (overdue, due today, upcoming) |
| `components/ui/Avatar.tsx` | Initials avatar with color |
| `components/ui/Input.tsx` | Dark-themed input field |
| `components/queue/QueueCard.tsx` | Single contact card in the weekly queue |
| `components/contacts/ContactDetail.tsx` | Full contact profile (client component) |
| `components/contacts/ContactForm.tsx` | Create/edit contact form |
| `components/contacts/ContactList.tsx` | Searchable contacts list |
| `components/interactions/LogInteractionForm.tsx` | Log interaction modal/form |
| `components/import/ImportFlow.tsx` | Multi-step import UI (upload → preview → progress → summary) |
| `public/manifest.json` | PWA manifest |
| `lib/__tests__/queue.test.ts` | Unit tests for queue algorithm |
| `lib/__tests__/vcf.test.ts` | Unit tests for vCard parser |
| `lib/__tests__/csv.test.ts` | Unit tests for CSV parser |

---

## Task 1: Project Scaffold

**Files:**
- Create: `circleup/` (new Next.js project in the CircleUp directory)

- [ ] **Step 1: Scaffold Next.js app**

```bash
cd "c:/Users/dpann/OneDrive/Visual Studio Projects/CircleUp"
npx create-next-app@14 . --typescript --tailwind --eslint --app --src-dir no --import-alias "@/*"
```

When prompted: Yes to all defaults. This creates the project in the current directory.

- [ ] **Step 2: Install dependencies**

```bash
npm install prisma @prisma/client @neondatabase/serverless @prisma/adapter-neon
npm install papaparse
npm install -D vitest @vitejs/plugin-react @testing-library/react @testing-library/jest-dom
npm install -D @types/papaparse
```

- [ ] **Step 3: Initialize Prisma**

```bash
npx prisma init --datasource-provider postgresql
```

- [ ] **Step 4: Configure Vitest — create `vitest.config.ts`**

```typescript
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'node',
    globals: true,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
})
```

- [ ] **Step 5: Add test script to `package.json`**

Add to the `"scripts"` section:
```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 6: Remove Next.js boilerplate**

Delete `app/globals.css` placeholder content (keep the file, clear it — you'll replace in Task 7).
Delete `app/page.tsx` content (keep the file — you'll replace in Task 8).

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "chore: scaffold Next.js 14 project with Prisma and Vitest"
```

---

## Task 2: Environment Config + Neon Connection

**Files:**
- Create: `.env.local`
- Modify: `.gitignore`

- [ ] **Step 1: Create `.env.local`**

```env
# Get this from your Neon project dashboard → Connection string
# Use the "Pooled connection" string for serverless
DATABASE_URL="postgresql://USER:PASSWORD@HOST/DBNAME?sslmode=require"
DIRECT_URL="postgresql://USER:PASSWORD@HOST/DBNAME?sslmode=require"
```

Replace with your actual Neon connection strings. `DATABASE_URL` is the pooled connection; `DIRECT_URL` is the direct connection (needed for Prisma migrations).

- [ ] **Step 2: Verify `.gitignore` includes `.env*`**

Open `.gitignore` and confirm this line exists (it should from the scaffold):
```
.env*.local
```

If not, add it.

- [ ] **Step 3: Update `prisma/schema.prisma` datasource block**

```prisma
datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")
  directUrl = env("DIRECT_URL")
}
```

- [ ] **Step 4: Test connection**

```bash
npx prisma db pull
```

Expected: "The introspected database was empty" or success message. Not an error.

- [ ] **Step 5: Commit**

```bash
git add prisma/schema.prisma vitest.config.ts
git commit -m "chore: configure Neon database connection and Vitest"
```

---

## Task 3: Prisma Schema + Migration

**Files:**
- Modify: `prisma/schema.prisma`
- Create: `lib/prisma.ts`

- [ ] **Step 1: Write the full schema**

Replace the contents of `prisma/schema.prisma` with:

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")
  directUrl = env("DIRECT_URL")
}

enum Frequency {
  weekly
  biweekly
  monthly
  quarterly
  annual
}

enum ActivityType {
  phone
  text
  email
  zoom
  coffee
  meal
  walk
  hike
  golf
  simulator
  couples_dinner
  group_event
}

enum ImportSource {
  iphone
  yahoo
  outlook
  manual
}

enum ContactStatus {
  active
  archived
}

enum MessageStatus {
  draft
  approved
  sent
}

enum Direction {
  inbound
  outbound
}

enum CoupleInviteMode {
  one
  both
}

enum EventStatus {
  planning
  confirmed
  completed
  cancelled
}

model Contact {
  id               String        @id @default(cuid())
  firstName        String
  lastName         String
  phone            String?
  email            String?
  frequency        Frequency?
  interactionTypes String[]
  activityTags     String[]
  notes            String?
  lastContactDate  DateTime?
  priorityFlag     Boolean       @default(false)
  snoozedUntil     DateTime?
  outreachPaused   Boolean       @default(false)
  spouseId         String?
  source           ImportSource  @default(manual)
  status           ContactStatus @default(active)
  createdAt        DateTime      @default(now())
  updatedAt        DateTime      @updatedAt

  interactions Interaction[]
  spouse       Contact?      @relation("Spouse", fields: [spouseId], references: [id])
  spouseOf     Contact[]     @relation("Spouse")
  messages     Message[]
}

model Interaction {
  id        String       @id @default(cuid())
  contactId String
  date      DateTime
  type      ActivityType
  notes     String?
  outcome   String?
  createdAt DateTime     @default(now())

  contact Contact @relation(fields: [contactId], references: [id], onDelete: Cascade)
}

model Event {
  id               String           @id @default(cuid())
  title            String
  date             DateTime?
  time             String?
  location         String?
  attendeeIds      String[]
  coupleInviteMode CoupleInviteMode @default(one)
  status           EventStatus      @default(planning)
  pollLink         String?
  reminderSent     Boolean          @default(false)
  createdAt        DateTime         @default(now())
}

model Message {
  id              String        @id @default(cuid())
  contactId       String
  channel         String
  direction       Direction     @default(outbound)
  content         String
  aiDraftContext  Json?
  status          MessageStatus @default(draft)
  approvedAt      DateTime?
  sentAt          DateTime?
  createdAt       DateTime      @default(now())

  contact Contact @relation(fields: [contactId], references: [id], onDelete: Cascade)
}

model User {
  id                 String   @id @default(cuid())
  name               String
  email              String   @unique
  queueSize          Int      @default(7)
  notificationDay    String   @default("monday")
  notificationTime   String   @default("07:00")
  yahooCalendarToken String?
  mailToken          String?
  createdAt          DateTime @default(now())
}
```

- [ ] **Step 2: Run migration**

```bash
npx prisma migrate dev --name init
```

Expected output: `✔ Generated Prisma Client` and `Your database is now in sync with your schema.`

- [ ] **Step 3: Create Prisma client singleton — `lib/prisma.ts`**

```typescript
import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma
```

- [ ] **Step 4: Seed a test User record (required for settings)**

Create `prisma/seed.ts`:

```typescript
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  await prisma.user.upsert({
    where: { email: 'david@example.com' },
    update: {},
    create: {
      name: 'David',
      email: 'david@example.com',
      queueSize: 7,
    },
  })
  console.log('Seeded user')
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
```

Add to `package.json`:
```json
"prisma": {
  "seed": "ts-node --compiler-options {\"module\":\"CommonJS\"} prisma/seed.ts"
}
```

Install ts-node:
```bash
npm install -D ts-node
```

Run seed:
```bash
npx prisma db seed
```

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add Prisma schema, migration, and DB singleton"
```

---

## Task 4: Queue Algorithm (TDD)

**Files:**
- Create: `lib/utils.ts`
- Create: `lib/queue.ts`
- Create: `lib/__tests__/queue.test.ts`

- [ ] **Step 1: Create `lib/utils.ts`**

```typescript
export function getDaysBetween(from: Date, to: Date): number {
  const msPerDay = 1000 * 60 * 60 * 24
  return Math.floor((to.getTime() - from.getTime()) / msPerDay)
}

export function getFrequencyDays(frequency: string): number {
  const map: Record<string, number> = {
    weekly: 7,
    biweekly: 14,
    monthly: 30,
    quarterly: 90,
    annual: 365,
  }
  return map[frequency] ?? 30
}

export function getInitials(firstName: string, lastName: string): string {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase()
}

export function getNextDueDate(lastContactDate: Date | null, frequency: string): Date {
  if (!lastContactDate) return new Date(0) // never contacted = always due
  const days = getFrequencyDays(frequency)
  const next = new Date(lastContactDate)
  next.setDate(next.getDate() + days)
  return next
}

export function getDaysOverdue(lastContactDate: Date | null, frequency: string, today: Date): number {
  const nextDue = getNextDueDate(lastContactDate, frequency)
  return getDaysBetween(nextDue, today)
}
```

- [ ] **Step 2: Write failing tests for queue — `lib/__tests__/queue.test.ts`**

```typescript
import { describe, it, expect } from 'vitest'
import { computeQueue } from '../queue'

const today = new Date('2026-04-05')

function makeContact(overrides: Partial<{
  id: string
  priorityFlag: boolean
  outreachPaused: boolean
  snoozedUntil: Date | null
  frequency: string
  lastContactDate: Date | null
}>) {
  return {
    id: 'test-id',
    firstName: 'Test',
    lastName: 'User',
    priorityFlag: true,
    outreachPaused: false,
    snoozedUntil: null,
    frequency: 'monthly',
    lastContactDate: new Date('2026-02-01'), // 63 days ago, overdue
    ...overrides,
  }
}

describe('computeQueue', () => {
  it('includes priority-flagged, overdue, active contacts', () => {
    const contacts = [makeContact({ id: '1' })]
    const result = computeQueue(contacts as any, 7, today)
    expect(result).toHaveLength(1)
    expect(result[0].id).toBe('1')
  })

  it('excludes contacts where priorityFlag is false', () => {
    const contacts = [makeContact({ id: '1', priorityFlag: false })]
    const result = computeQueue(contacts as any, 7, today)
    expect(result).toHaveLength(0)
  })

  it('excludes paused contacts', () => {
    const contacts = [makeContact({ id: '1', outreachPaused: true })]
    const result = computeQueue(contacts as any, 7, today)
    expect(result).toHaveLength(0)
  })

  it('excludes contacts snoozed until a future date', () => {
    const snoozedUntil = new Date('2026-04-10') // future
    const contacts = [makeContact({ id: '1', snoozedUntil })]
    const result = computeQueue(contacts as any, 7, today)
    expect(result).toHaveLength(0)
  })

  it('includes contacts whose snooze has expired', () => {
    const snoozedUntil = new Date('2026-04-01') // past
    const contacts = [makeContact({ id: '1', snoozedUntil })]
    const result = computeQueue(contacts as any, 7, today)
    expect(result).toHaveLength(1)
  })

  it('excludes contacts not yet due', () => {
    const lastContactDate = new Date('2026-04-01') // 4 days ago, monthly = not due
    const contacts = [makeContact({ id: '1', frequency: 'monthly', lastContactDate })]
    const result = computeQueue(contacts as any, 7, today)
    expect(result).toHaveLength(0)
  })

  it('includes contacts never contacted (null lastContactDate)', () => {
    const contacts = [makeContact({ id: '1', lastContactDate: null })]
    const result = computeQueue(contacts as any, 7, today)
    expect(result).toHaveLength(1)
  })

  it('caps results at queueSize', () => {
    const contacts = Array.from({ length: 10 }, (_, i) =>
      makeContact({ id: String(i) })
    )
    const result = computeQueue(contacts as any, 5, today)
    expect(result).toHaveLength(5)
  })

  it('sorts by most overdue first', () => {
    const contacts = [
      makeContact({ id: 'recent', lastContactDate: new Date('2026-03-10') }), // 26d overdue
      makeContact({ id: 'oldest', lastContactDate: new Date('2026-01-01') }), // 94d overdue
      makeContact({ id: 'mid', lastContactDate: new Date('2026-02-15') }),     // 49d overdue
    ]
    const result = computeQueue(contacts as any, 7, today)
    expect(result.map((c) => c.id)).toEqual(['oldest', 'mid', 'recent'])
  })
})
```

- [ ] **Step 3: Run tests — confirm they fail**

```bash
npm test
```

Expected: `FAIL lib/__tests__/queue.test.ts` — "Cannot find module '../queue'"

- [ ] **Step 4: Implement `lib/queue.ts`**

```typescript
import { getDaysOverdue, getFrequencyDays, getNextDueDate } from './utils'

interface QueueContact {
  id: string
  priorityFlag: boolean
  outreachPaused: boolean
  snoozedUntil: Date | null
  frequency: string | null
  lastContactDate: Date | null
}

export function computeQueue<T extends QueueContact>(
  contacts: T[],
  queueSize: number,
  today: Date
): T[] {
  return contacts
    .filter((c) => {
      if (!c.priorityFlag) return false
      if (c.outreachPaused) return false
      if (c.snoozedUntil && c.snoozedUntil > today) return false

      const freq = c.frequency ?? 'monthly'
      const nextDue = getNextDueDate(c.lastContactDate, freq)
      return nextDue <= today
    })
    .sort((a, b) => {
      const daysA = getDaysOverdue(a.lastContactDate, a.frequency ?? 'monthly', today)
      const daysB = getDaysOverdue(b.lastContactDate, b.frequency ?? 'monthly', today)
      return daysB - daysA
    })
    .slice(0, queueSize)
}
```

- [ ] **Step 5: Run tests — confirm they pass**

```bash
npm test
```

Expected: `PASS lib/__tests__/queue.test.ts` — 9 tests passing.

- [ ] **Step 6: Commit**

```bash
git add lib/queue.ts lib/utils.ts lib/__tests__/queue.test.ts
git commit -m "feat: queue algorithm with full test coverage"
```

---

## Task 5: vCard Parser (TDD)

**Files:**
- Create: `lib/import/vcf.ts`
- Create: `lib/__tests__/vcf.test.ts`

- [ ] **Step 1: Write failing tests — `lib/__tests__/vcf.test.ts`**

```typescript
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
```

- [ ] **Step 2: Run tests — confirm they fail**

```bash
npm test lib/__tests__/vcf.test.ts
```

Expected: FAIL — "Cannot find module '../import/vcf'"

- [ ] **Step 3: Create `lib/import/` directory and implement `lib/import/vcf.ts`**

```typescript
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
```

- [ ] **Step 4: Run tests — confirm they pass**

```bash
npm test lib/__tests__/vcf.test.ts
```

Expected: PASS — 4 tests.

- [ ] **Step 5: Commit**

```bash
git add lib/import/vcf.ts lib/__tests__/vcf.test.ts
git commit -m "feat: vCard parser with test coverage"
```

---

## Task 6: CSV Parser + Field Mapper (TDD)

**Files:**
- Create: `lib/import/csv.ts`
- Create: `lib/__tests__/csv.test.ts`

- [ ] **Step 1: Write failing tests — `lib/__tests__/csv.test.ts`**

```typescript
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
```

- [ ] **Step 2: Run tests — confirm they fail**

```bash
npm test lib/__tests__/csv.test.ts
```

Expected: FAIL — "Cannot find module '../import/csv'"

- [ ] **Step 3: Implement `lib/import/csv.ts`**

```typescript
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
  contacts: (ParsedContact & { source: 'yahoo' | 'outlook' })[]
  mapping: ColumnMapping
}

const YAHOO_HEADERS: ColumnMapping = {
  firstName: 'First Name',
  lastName: 'Last Name',
  email: 'Email',
  phone: 'Mobile Phone',
}

const OUTLOOK_HEADERS: ColumnMapping = {
  firstName: 'First Name',
  lastName: 'Last Name',
  email: 'E-mail Address',
  phone: 'Mobile Phone',
}

export function detectColumnMapping(headers: string[]): ColumnMapping {
  const h = headers.map((x) => x.toLowerCase())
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
```

- [ ] **Step 4: Run tests — confirm they pass**

```bash
npm test lib/__tests__/csv.test.ts
```

Expected: PASS — 5 tests.

- [ ] **Step 5: Run all tests**

```bash
npm test
```

Expected: All tests passing (queue + vcf + csv).

- [ ] **Step 6: Commit**

```bash
git add lib/import/csv.ts lib/__tests__/csv.test.ts
git commit -m "feat: CSV parser with Yahoo/Outlook field detection and test coverage"
```

---

## Task 7: Base Layout + Dark Theme + PWA

**Files:**
- Modify: `app/globals.css`
- Modify: `app/layout.tsx`
- Modify: `tailwind.config.ts`
- Create: `public/manifest.json`

- [ ] **Step 1: Update `tailwind.config.ts`**

```typescript
import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: '#4f46e5',
      },
    },
  },
  plugins: [],
}

export default config
```

- [ ] **Step 2: Replace `app/globals.css`**

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

html,
body {
  background-color: #0f172a;
  color: #f1f5f9;
  min-height: 100vh;
}

* {
  -webkit-tap-highlight-color: transparent;
}
```

- [ ] **Step 3: Replace `app/layout.tsx`**

```typescript
import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'CircleUp',
  description: 'Your personal relationship manager',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'CircleUp',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0f172a',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={`${inter.className} bg-slate-900 text-slate-100 min-h-screen`}>
        <main className="max-w-2xl mx-auto px-4 pb-8">
          {children}
        </main>
      </body>
    </html>
  )
}
```

- [ ] **Step 4: Create `public/manifest.json`**

```json
{
  "name": "CircleUp",
  "short_name": "CircleUp",
  "description": "Your personal relationship manager",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#0f172a",
  "theme_color": "#0f172a",
  "orientation": "portrait",
  "icons": [
    {
      "src": "/icon-192.png",
      "sizes": "192x192",
      "type": "image/png"
    },
    {
      "src": "/icon-512.png",
      "sizes": "512x512",
      "type": "image/png"
    }
  ]
}
```

Note: Add simple placeholder PNG icons to `/public/` (192x192 and 512x512 dark background with "C"). The PWA will work without them but Safari will show a default icon.

- [ ] **Step 5: Start dev server and verify dark background loads**

```bash
npm run dev
```

Open http://localhost:3000 — should show a dark slate background. No errors in console.

- [ ] **Step 6: Commit**

```bash
git add app/globals.css app/layout.tsx tailwind.config.ts public/manifest.json
git commit -m "feat: dark theme layout and PWA manifest"
```

---

## Task 8: Shared UI Components

**Files:**
- Create: `components/ui/Button.tsx`
- Create: `components/ui/Badge.tsx`
- Create: `components/ui/Avatar.tsx`
- Create: `components/ui/Input.tsx`
- Create: `components/ui/Modal.tsx`

- [ ] **Step 1: Create `components/ui/Button.tsx`**

```typescript
import { ButtonHTMLAttributes } from 'react'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  size?: 'sm' | 'md' | 'lg'
}

const variants = {
  primary: 'bg-indigo-600 text-white hover:bg-indigo-500 active:bg-indigo-700',
  secondary: 'bg-slate-700 text-slate-100 hover:bg-slate-600 active:bg-slate-800',
  ghost: 'bg-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800',
  danger: 'bg-red-600 text-white hover:bg-red-500 active:bg-red-700',
}

const sizes = {
  sm: 'px-3 py-1.5 text-xs rounded-md',
  md: 'px-4 py-2.5 text-sm rounded-lg',
  lg: 'px-5 py-3 text-base rounded-xl w-full',
}

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      disabled={disabled}
      className={`font-semibold transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 focus:ring-offset-slate-900 disabled:opacity-50 disabled:cursor-not-allowed ${variants[variant]} ${sizes[size]} ${className}`}
    >
      {children}
    </button>
  )
}
```

- [ ] **Step 2: Create `components/ui/Badge.tsx`**

```typescript
interface BadgeProps {
  daysOverdue: number
}

export function UrgencyBadge({ daysOverdue }: BadgeProps) {
  if (daysOverdue > 7) {
    return (
      <span className="text-xs font-semibold text-red-400">
        {daysOverdue}d overdue
      </span>
    )
  }
  if (daysOverdue > 0) {
    return (
      <span className="text-xs font-semibold text-amber-400">
        {daysOverdue}d overdue
      </span>
    )
  }
  if (daysOverdue === 0) {
    return <span className="text-xs font-semibold text-indigo-400">Due today</span>
  }
  return <span className="text-xs text-slate-500">Upcoming</span>
}
```

- [ ] **Step 3: Create `components/ui/Avatar.tsx`**

```typescript
import { getInitials } from '@/lib/utils'

const COLORS = [
  'bg-indigo-600',
  'bg-cyan-600',
  'bg-emerald-600',
  'bg-amber-600',
  'bg-rose-600',
  'bg-violet-600',
]

function getColor(name: string): string {
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash)
  }
  return COLORS[Math.abs(hash) % COLORS.length]
}

interface AvatarProps {
  firstName: string
  lastName: string
  size?: 'sm' | 'md' | 'lg'
}

const sizes = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-14 h-14 text-lg',
}

export function Avatar({ firstName, lastName, size = 'md' }: AvatarProps) {
  const initials = getInitials(firstName, lastName)
  const color = getColor(firstName + lastName)
  return (
    <div
      className={`${color} ${sizes[size]} rounded-full flex items-center justify-center font-bold text-white flex-shrink-0`}
    >
      {initials}
    </div>
  )
}
```

- [ ] **Step 4: Create `components/ui/Input.tsx`**

```typescript
import { InputHTMLAttributes } from 'react'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
}

export function Input({ label, className = '', id, ...props }: InputProps) {
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={id} className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1.5">
          {label}
        </label>
      )}
      <input
        id={id}
        {...props}
        className={`w-full bg-slate-800 border border-slate-700 text-slate-100 rounded-lg px-3 py-2.5 text-sm placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${className}`}
      />
    </div>
  )
}
```

- [ ] **Step 5: Create `components/ui/Modal.tsx`**

```typescript
'use client'

import { useEffect, useRef } from 'react'

interface ModalProps {
  open: boolean
  onClose: () => void
  title: string
  children: React.ReactNode
}

export function Modal({ open, onClose, title, children }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    if (open) ref.current?.showModal()
    else ref.current?.close()
  }, [open])

  if (!open) return null

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      className="bg-slate-800 border border-slate-700 rounded-2xl p-0 w-full max-w-md mx-auto shadow-2xl backdrop:bg-black/60"
    >
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-700">
        <h2 className="text-base font-bold text-slate-100">{title}</h2>
        <button onClick={onClose} className="text-slate-400 hover:text-slate-200 text-xl leading-none">×</button>
      </div>
      <div className="px-5 py-4">{children}</div>
    </dialog>
  )
}
```

- [ ] **Step 6: Verify dev server still runs cleanly**

```bash
npm run dev
```

No TypeScript errors in terminal.

- [ ] **Step 7: Commit**

```bash
git add components/
git commit -m "feat: shared UI components (Button, Badge, Avatar, Input, Modal)"
```

---

## Task 9: Contact API Routes

**Files:**
- Create: `app/api/contacts/route.ts`
- Create: `app/api/contacts/[id]/route.ts`
- Create: `app/api/contacts/[id]/snooze/route.ts`
- Create: `app/api/contacts/[id]/pause/route.ts`

- [ ] **Step 1: Create `app/api/contacts/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const search = searchParams.get('search')?.trim()
  const paused = searchParams.get('paused') === 'true'

  const contacts = await prisma.contact.findMany({
    where: {
      status: 'active',
      outreachPaused: paused ? true : undefined,
      ...(search && {
        OR: [
          { firstName: { contains: search, mode: 'insensitive' } },
          { lastName: { contains: search, mode: 'insensitive' } },
          { email: { contains: search, mode: 'insensitive' } },
          { notes: { contains: search, mode: 'insensitive' } },
        ],
      }),
    },
    include: {
      interactions: { orderBy: { date: 'desc' }, take: 1 },
    },
    orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
  })

  return NextResponse.json(contacts)
}

export async function POST(request: NextRequest) {
  const body = await request.json()

  const contact = await prisma.contact.create({
    data: {
      firstName: body.firstName,
      lastName: body.lastName,
      phone: body.phone || null,
      email: body.email || null,
      frequency: body.frequency || null,
      interactionTypes: body.interactionTypes || [],
      activityTags: body.activityTags || [],
      notes: body.notes || null,
      source: 'manual',
    },
  })

  return NextResponse.json(contact, { status: 201 })
}
```

- [ ] **Step 2: Create `app/api/contacts/[id]/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const contact = await prisma.contact.findUnique({
    where: { id: params.id },
    include: {
      interactions: { orderBy: { date: 'desc' } },
      spouse: { select: { id: true, firstName: true, lastName: true } },
    },
  })

  if (!contact) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(contact)
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const body = await request.json()

  const contact = await prisma.contact.update({
    where: { id: params.id },
    data: {
      firstName: body.firstName,
      lastName: body.lastName,
      phone: body.phone,
      email: body.email,
      frequency: body.frequency,
      interactionTypes: body.interactionTypes,
      activityTags: body.activityTags,
      notes: body.notes,
      priorityFlag: body.priorityFlag,
      spouseId: body.spouseId,
      status: body.status,
    },
  })

  return NextResponse.json(contact)
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  await prisma.contact.update({
    where: { id: params.id },
    data: { status: 'archived' },
  })
  return new NextResponse(null, { status: 204 })
}
```

- [ ] **Step 3: Create `app/api/contacts/[id]/snooze/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getNextDueDate } from '@/lib/utils'

export async function POST(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const contact = await prisma.contact.findUnique({
    where: { id: params.id },
    select: { frequency: true, lastContactDate: true },
  })

  if (!contact) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const freq = contact.frequency ?? 'monthly'
  const snoozedUntil = getNextDueDate(contact.lastContactDate, freq)

  const updated = await prisma.contact.update({
    where: { id: params.id },
    data: { snoozedUntil },
  })

  return NextResponse.json(updated)
}
```

- [ ] **Step 4: Create `app/api/contacts/[id]/pause/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function POST(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const contact = await prisma.contact.findUnique({
    where: { id: params.id },
    select: { outreachPaused: true },
  })

  if (!contact) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const updated = await prisma.contact.update({
    where: { id: params.id },
    data: { outreachPaused: !contact.outreachPaused },
  })

  return NextResponse.json(updated)
}
```

- [ ] **Step 5: Verify routes with curl**

```bash
# Start dev server first: npm run dev

# Create a test contact
curl -X POST http://localhost:3000/api/contacts \
  -H "Content-Type: application/json" \
  -d '{"firstName":"Mike","lastName":"Reynolds","email":"mike@test.com","frequency":"monthly"}'

# Should return the created contact with an id — copy that id

# Get all contacts
curl http://localhost:3000/api/contacts
```

Expected: 200 with contact list.

- [ ] **Step 6: Commit**

```bash
git add app/api/contacts/
git commit -m "feat: contact CRUD API with snooze and pause endpoints"
```

---

## Task 10: Queue API Route

**Files:**
- Create: `app/api/queue/route.ts`

- [ ] **Step 1: Create `app/api/queue/route.ts`**

```typescript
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
```

- [ ] **Step 2: Verify route**

```bash
curl http://localhost:3000/api/queue
```

Expected: `{"queue":[],"total":0,"queueSize":7}` (empty until you add priority-flagged contacts).

- [ ] **Step 3: Set priorityFlag on the test contact you created in Task 9**

```bash
# Replace CONTACT_ID with the id from the curl output in Task 9
curl -X PATCH http://localhost:3000/api/contacts/CONTACT_ID \
  -H "Content-Type: application/json" \
  -d '{"priorityFlag":true,"frequency":"monthly"}'

# Now check the queue (no lastContactDate = always due)
curl http://localhost:3000/api/queue
```

Expected: Queue shows Mike Reynolds.

- [ ] **Step 4: Commit**

```bash
git add app/api/queue/
git commit -m "feat: queue API route using computed queue algorithm"
```

---

## Task 11: Interaction API Route

**Files:**
- Create: `app/api/contacts/[id]/interactions/route.ts`

- [ ] **Step 1: Create `app/api/contacts/[id]/interactions/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const interactions = await prisma.interaction.findMany({
    where: { contactId: params.id },
    orderBy: { date: 'desc' },
  })
  return NextResponse.json(interactions)
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const body = await request.json()

  const [interaction] = await prisma.$transaction([
    prisma.interaction.create({
      data: {
        contactId: params.id,
        date: new Date(body.date),
        type: body.type,
        notes: body.notes || null,
        outcome: body.outcome || null,
      },
    }),
    // Auto-clear priority flag and update lastContactDate
    prisma.contact.update({
      where: { id: params.id },
      data: {
        priorityFlag: false,
        lastContactDate: new Date(body.date),
        snoozedUntil: null,
      },
    }),
  ])

  return NextResponse.json(interaction, { status: 201 })
}
```

- [ ] **Step 2: Verify the priority flag clears on log**

```bash
# Log an interaction for your test contact (replace CONTACT_ID)
curl -X POST http://localhost:3000/api/contacts/CONTACT_ID/interactions \
  -H "Content-Type: application/json" \
  -d '{"date":"2026-04-05","type":"phone","notes":"Quick catch-up"}'

# Verify contact is gone from queue
curl http://localhost:3000/api/queue
```

Expected: Queue is now empty — Mike's priority flag cleared.

- [ ] **Step 3: Commit**

```bash
git add app/api/contacts/
git commit -m "feat: interaction logging API — clears priority flag and updates lastContactDate"
```

---

## Task 12: Import API Route

**Files:**
- Create: `app/api/import/route.ts`

- [ ] **Step 1: Create `app/api/import/route.ts`**

```typescript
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
        // Duplicate detection by email or phone
        const existing = await prisma.contact.findFirst({
          where: {
            OR: [
              contact.email ? { email: contact.email } : {},
              contact.phone ? { phone: contact.phone } : {},
            ].filter((c) => Object.keys(c).length > 0),
          },
        })

        if (existing) {
          skipped++
          continue
        }

        await prisma.contact.create({
          data: {
            firstName: contact.firstName,
            lastName: contact.lastName,
            email: contact.email || null,
            phone: contact.phone || null,
            source: source as any,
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
```

- [ ] **Step 2: Test with a small vCard file**

Create a test file `test.vcf`:
```
BEGIN:VCARD
VERSION:3.0
FN:Jane Smith
N:Smith;Jane;;;
TEL:+14155550999
EMAIL:jane@test.com
END:VCARD
```

```bash
curl -X POST http://localhost:3000/api/import \
  -F "file=@test.vcf" \
  -F "source=iphone"
```

Expected: `{"imported":1,"skipped":0,"errors":0,"total":1}`

Run again — expected: `{"imported":0,"skipped":1,"errors":0,"total":1}` (duplicate detected).

- [ ] **Step 3: Commit**

```bash
git add app/api/import/
git commit -m "feat: import API with vCard/CSV parsing, batch processing, and dedup"
```

---

## Task 13: Dashboard — Due This Week

**Files:**
- Modify: `app/page.tsx`
- Create: `app/queue/page.tsx`
- Create: `components/queue/QueueCard.tsx`

- [ ] **Step 1: Replace `app/page.tsx` with redirect**

```typescript
import { redirect } from 'next/navigation'

export default function Home() {
  redirect('/queue')
}
```

- [ ] **Step 2: Create `components/queue/QueueCard.tsx`**

```typescript
'use client'

import Link from 'next/link'
import { Avatar } from '@/components/ui/Avatar'
import { UrgencyBadge } from '@/components/ui/Badge'
import { getDaysOverdue } from '@/lib/utils'

interface QueueContact {
  id: string
  firstName: string
  lastName: string
  frequency: string | null
  lastContactDate: string | null
  activityTags: string[]
  snoozedUntil: string | null
  outreachPaused: boolean
  spouse: { id: string; firstName: string; lastName: string } | null
}

interface QueueCardProps {
  contact: QueueContact
}

const ACTIVITY_ICONS: Record<string, string> = {
  golf: '⛳',
  coffee: '☕',
  meal: '🍽️',
  phone: '📞',
  text: '💬',
  email: '📧',
  zoom: '💻',
  hike: '🥾',
  walk: '🚶',
  simulator: '🏠',
  couples_dinner: '🍽️',
  group_event: '👥',
}

export function QueueCard({ contact }: QueueCardProps) {
  const daysOverdue = getDaysOverdue(
    contact.lastContactDate ? new Date(contact.lastContactDate) : null,
    contact.frequency ?? 'monthly',
    new Date()
  )

  const topActivity = contact.activityTags[0]
  const activityIcon = topActivity ? (ACTIVITY_ICONS[topActivity] ?? '•') : '•'

  return (
    <Link href={`/contacts/${contact.id}`}>
      <div className="flex items-center bg-slate-800 rounded-xl px-4 py-3 hover:bg-slate-700 active:bg-slate-700 transition-colors">
        <Avatar firstName={contact.firstName} lastName={contact.lastName} />
        <div className="ml-3 flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-slate-100 truncate">
              {contact.firstName} {contact.lastName}
            </span>
            {contact.spouse && <span className="text-sm">💍</span>}
          </div>
          <div className="flex items-center gap-2 mt-0.5">
            <UrgencyBadge daysOverdue={daysOverdue} />
            {topActivity && (
              <span className="text-xs text-slate-500">
                {activityIcon} {topActivity.replace('_', ' ')}
              </span>
            )}
          </div>
        </div>
        <span className="text-slate-500 text-lg ml-2">›</span>
      </div>
    </Link>
  )
}
```

- [ ] **Step 3: Create `app/queue/page.tsx`**

```typescript
import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import { computeQueue } from '@/lib/queue'
import { QueueCard } from '@/components/queue/QueueCard'
import { SearchBar } from '@/components/contacts/SearchBar'

export const dynamic = 'force-dynamic'

export default async function QueuePage() {
  const [contacts, user] = await Promise.all([
    prisma.contact.findMany({
      where: { status: 'active', priorityFlag: true },
      include: {
        spouse: { select: { id: true, firstName: true, lastName: true } },
      },
    }),
    prisma.user.findFirst(),
  ])

  const queueSize = user?.queueSize ?? 7
  const queue = computeQueue(contacts, queueSize, new Date())

  return (
    <div className="pt-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-1">
        <h1 className="text-2xl font-bold text-slate-100">CircleUp</h1>
        <Link href="/settings" className="text-slate-400 hover:text-slate-200 text-sm">
          Settings
        </Link>
      </div>

      <div className="flex items-center justify-between mb-5">
        <p className="text-slate-400 text-sm">Due this week</p>
        {queue.length > 0 && (
          <span className="bg-indigo-600 text-white text-xs font-bold px-2.5 py-1 rounded-full">
            {queue.length}
          </span>
        )}
      </div>

      {/* Search */}
      <SearchBar />

      {/* Queue */}
      {queue.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-slate-400 text-base">You're all caught up 🎉</p>
          <p className="text-slate-600 text-sm mt-1">No priority contacts due this week.</p>
          <Link href="/contacts" className="mt-4 inline-block text-indigo-400 text-sm hover:text-indigo-300">
            View all contacts →
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-2 mt-4">
          {queue.map((contact) => (
            <QueueCard key={contact.id} contact={contact as any} />
          ))}
        </div>
      )}

      {/* Bottom nav */}
      <div className="fixed bottom-0 left-0 right-0 bg-slate-900 border-t border-slate-800 px-4 py-3 flex justify-around max-w-2xl mx-auto">
        <Link href="/queue" className="flex flex-col items-center gap-1">
          <span className="text-indigo-400 text-xl">🏠</span>
          <span className="text-xs text-indigo-400 font-semibold">Queue</span>
        </Link>
        <Link href="/contacts" className="flex flex-col items-center gap-1">
          <span className="text-slate-500 text-xl">👥</span>
          <span className="text-xs text-slate-500">Contacts</span>
        </Link>
        <Link href="/settings" className="flex flex-col items-center gap-1">
          <span className="text-slate-500 text-xl">⚙️</span>
          <span className="text-xs text-slate-500">Settings</span>
        </Link>
      </div>

      <div className="h-20" /> {/* Bottom nav spacer */}
    </div>
  )
}
```

- [ ] **Step 4: Create `components/contacts/SearchBar.tsx`**

```typescript
'use client'

import { useRouter } from 'next/navigation'
import { useTransition, useState } from 'react'

export function SearchBar() {
  const router = useRouter()
  const [, startTransition] = useTransition()
  const [value, setValue] = useState('')

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setValue(e.target.value)
    startTransition(() => {
      if (e.target.value.trim()) {
        router.push(`/contacts?search=${encodeURIComponent(e.target.value.trim())}`)
      }
    })
  }

  return (
    <div className="relative mb-4">
      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-sm">🔍</span>
      <input
        type="search"
        placeholder="Search all contacts…"
        value={value}
        onChange={handleChange}
        className="w-full bg-slate-800 border border-slate-700 text-slate-100 rounded-xl pl-9 pr-4 py-2.5 text-sm placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
      />
    </div>
  )
}
```

- [ ] **Step 5: Open http://localhost:3000 — verify dashboard loads**

Should show the dark queue page with "CircleUp" header. If you set the test contact's priority flag earlier, it should appear in the queue.

- [ ] **Step 6: Commit**

```bash
git add app/page.tsx app/queue/ components/queue/ components/contacts/SearchBar.tsx
git commit -m "feat: Due This Week dashboard with queue cards and search"
```

---

## Task 14: All Contacts Page

**Files:**
- Create: `app/contacts/page.tsx`
- Create: `components/contacts/ContactList.tsx`

- [ ] **Step 1: Create `components/contacts/ContactList.tsx`**

```typescript
'use client'

import Link from 'next/link'
import { Avatar } from '@/components/ui/Avatar'

interface Contact {
  id: string
  firstName: string
  lastName: string
  email: string | null
  frequency: string | null
  priorityFlag: boolean
  outreachPaused: boolean
  activityTags: string[]
  spouse: { id: string; firstName: string; lastName: string } | null
}

interface ContactListProps {
  contacts: Contact[]
}

export function ContactList({ contacts }: ContactListProps) {
  if (contacts.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-slate-500">No contacts found.</p>
      </div>
    )
  }

  // Group by first letter of last name
  const grouped: Record<string, Contact[]> = {}
  for (const contact of contacts) {
    const letter = contact.lastName.charAt(0).toUpperCase() || '#'
    if (!grouped[letter]) grouped[letter] = []
    grouped[letter].push(contact)
  }

  return (
    <div className="flex flex-col gap-1">
      {Object.entries(grouped)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([letter, group]) => (
          <div key={letter}>
            <div className="text-xs font-bold text-slate-500 uppercase tracking-wider px-1 py-2 mt-3 first:mt-0">
              {letter}
            </div>
            {group.map((contact) => (
              <Link key={contact.id} href={`/contacts/${contact.id}`}>
                <div className="flex items-center bg-slate-800 rounded-xl px-4 py-3 mb-1 hover:bg-slate-700 transition-colors">
                  <Avatar firstName={contact.firstName} lastName={contact.lastName} size="sm" />
                  <div className="ml-3 flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-medium text-slate-100 truncate text-sm">
                        {contact.firstName} {contact.lastName}
                      </span>
                      {contact.spouse && <span className="text-xs">💍</span>}
                      {contact.outreachPaused && (
                        <span className="text-xs text-slate-500 bg-slate-700 px-1.5 py-0.5 rounded">paused</span>
                      )}
                    </div>
                    {contact.frequency && (
                      <p className="text-xs text-slate-500 mt-0.5">{contact.frequency}</p>
                    )}
                  </div>
                  {contact.priorityFlag && (
                    <span className="w-2 h-2 rounded-full bg-indigo-500 flex-shrink-0" />
                  )}
                  <span className="text-slate-600 text-lg ml-2">›</span>
                </div>
              </Link>
            ))}
          </div>
        ))}
    </div>
  )
}
```

- [ ] **Step 2: Create `app/contacts/page.tsx`**

```typescript
import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import { ContactList } from '@/components/contacts/ContactList'
import { SearchBar } from '@/components/contacts/SearchBar'

export const dynamic = 'force-dynamic'

interface PageProps {
  searchParams: { search?: string }
}

export default async function ContactsPage({ searchParams }: PageProps) {
  const search = searchParams.search?.trim()

  const contacts = await prisma.contact.findMany({
    where: {
      status: 'active',
      ...(search && {
        OR: [
          { firstName: { contains: search, mode: 'insensitive' } },
          { lastName: { contains: search, mode: 'insensitive' } },
          { email: { contains: search, mode: 'insensitive' } },
          { notes: { contains: search, mode: 'insensitive' } },
        ],
      }),
    },
    include: {
      spouse: { select: { id: true, firstName: true, lastName: true } },
    },
    orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
    take: 200,
  })

  return (
    <div className="pt-6">
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-xl font-bold text-slate-100">
          {search ? `Results for "${search}"` : 'All Contacts'}
        </h1>
        <Link
          href="/contacts/new"
          className="text-sm font-semibold text-indigo-400 hover:text-indigo-300"
        >
          + Add
        </Link>
      </div>

      <SearchBar />

      <p className="text-xs text-slate-500 mb-3">
        {contacts.length} contact{contacts.length !== 1 ? 's' : ''}
      </p>

      <ContactList contacts={contacts as any} />

      {/* Bottom nav spacer */}
      <div className="h-20" />

      {/* Bottom nav */}
      <div className="fixed bottom-0 left-0 right-0 bg-slate-900 border-t border-slate-800 px-4 py-3 flex justify-around max-w-2xl mx-auto">
        <Link href="/queue" className="flex flex-col items-center gap-1">
          <span className="text-slate-500 text-xl">🏠</span>
          <span className="text-xs text-slate-500">Queue</span>
        </Link>
        <Link href="/contacts" className="flex flex-col items-center gap-1">
          <span className="text-indigo-400 text-xl">👥</span>
          <span className="text-xs text-indigo-400 font-semibold">Contacts</span>
        </Link>
        <Link href="/settings" className="flex flex-col items-center gap-1">
          <span className="text-slate-500 text-xl">⚙️</span>
          <span className="text-xs text-slate-500">Settings</span>
        </Link>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Verify contacts page**

Navigate to http://localhost:3000/contacts — should show alphabetically grouped list. Search should filter in real time.

- [ ] **Step 4: Commit**

```bash
git add app/contacts/page.tsx components/contacts/ContactList.tsx
git commit -m "feat: All Contacts page with alphabetical grouping and search"
```

---

## Task 15: Contact Detail Page

**Files:**
- Create: `app/contacts/[id]/page.tsx`
- Create: `components/contacts/ContactDetail.tsx`
- Create: `components/interactions/LogInteractionForm.tsx`

- [ ] **Step 1: Create `components/interactions/LogInteractionForm.tsx`**

```typescript
'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'

const ACTIVITY_TYPES = [
  { value: 'phone', label: '📞 Phone call' },
  { value: 'text', label: '💬 Text message' },
  { value: 'email', label: '📧 Email' },
  { value: 'zoom', label: '💻 Zoom / video call' },
  { value: 'coffee', label: '☕ Coffee' },
  { value: 'meal', label: '🍽️ Meal (lunch/dinner)' },
  { value: 'walk', label: '🚶 Walk' },
  { value: 'hike', label: '🥾 Hike' },
  { value: 'golf', label: '⛳ Golf' },
  { value: 'simulator', label: '🏠 Simulator round' },
  { value: 'couples_dinner', label: '👫 Couples dinner' },
  { value: 'group_event', label: '👥 Group event' },
]

interface LogInteractionFormProps {
  contactId: string
  contactName: string
  open: boolean
  onClose: () => void
}

export function LogInteractionForm({
  contactId,
  contactName,
  open,
  onClose,
}: LogInteractionFormProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [type, setType] = useState('phone')
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [notes, setNotes] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    await fetch(`/api/contacts/${contactId}/interactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, date, notes }),
    })
    onClose()
    startTransition(() => router.refresh())
  }

  return (
    <Modal open={open} onClose={onClose} title={`Log interaction with ${contactName}`}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">
            Activity type
          </label>
          <div className="grid grid-cols-2 gap-1.5">
            {ACTIVITY_TYPES.map((at) => (
              <button
                key={at.value}
                type="button"
                onClick={() => setType(at.value)}
                className={`text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                  type === at.value
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                }`}
              >
                {at.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1.5">
            Date
          </label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full bg-slate-700 border border-slate-600 text-slate-100 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            required
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1.5">
            Notes (optional)
          </label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            placeholder="What did you talk about?"
            className="w-full bg-slate-700 border border-slate-600 text-slate-100 rounded-lg px-3 py-2.5 text-sm placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
          />
        </div>

        <Button type="submit" variant="primary" size="lg" disabled={isPending}>
          {isPending ? 'Saving…' : 'Log interaction'}
        </Button>
      </form>
    </Modal>
  )
}
```

- [ ] **Step 2: Create `components/contacts/ContactDetail.tsx`**

```typescript
'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Avatar } from '@/components/ui/Avatar'
import { UrgencyBadge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { LogInteractionForm } from '@/components/interactions/LogInteractionForm'
import { getDaysOverdue } from '@/lib/utils'

interface Interaction {
  id: string
  date: string
  type: string
  notes: string | null
}

interface Contact {
  id: string
  firstName: string
  lastName: string
  phone: string | null
  email: string | null
  frequency: string | null
  activityTags: string[]
  interactionTypes: string[]
  notes: string | null
  lastContactDate: string | null
  priorityFlag: boolean
  outreachPaused: boolean
  snoozedUntil: string | null
  interactions: Interaction[]
  spouse: { id: string; firstName: string; lastName: string } | null
}

const ACTIVITY_ICONS: Record<string, string> = {
  golf: '⛳', coffee: '☕', meal: '🍽️', phone: '📞',
  text: '💬', email: '📧', zoom: '💻', hike: '🥾',
  walk: '🚶', simulator: '🏠', couples_dinner: '👫', group_event: '👥',
}

export function ContactDetail({ contact }: { contact: Contact }) {
  const router = useRouter()
  const [logOpen, setLogOpen] = useState(false)
  const [showAllHistory, setShowAllHistory] = useState(false)
  const [isPending, startTransition] = useTransition()

  const daysOverdue = getDaysOverdue(
    contact.lastContactDate ? new Date(contact.lastContactDate) : null,
    contact.frequency ?? 'monthly',
    new Date()
  )

  async function handleSnooze() {
    await fetch(`/api/contacts/${contact.id}/snooze`, { method: 'POST' })
    startTransition(() => router.back())
  }

  async function handlePause() {
    await fetch(`/api/contacts/${contact.id}/pause`, { method: 'POST' })
    startTransition(() => router.refresh())
  }

  const recentHistory = showAllHistory
    ? contact.interactions
    : contact.interactions.slice(0, 5)

  return (
    <div className="pt-6 pb-8">
      {/* Back */}
      <button onClick={() => router.back()} className="text-slate-400 hover:text-slate-200 text-sm mb-5 flex items-center gap-1">
        ‹ Back
      </button>

      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Avatar firstName={contact.firstName} lastName={contact.lastName} size="lg" />
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-100">
              {contact.firstName} {contact.lastName}
            </h1>
            {contact.spouse && <span className="text-base">💍</span>}
          </div>
          <div className="flex items-center gap-2 mt-1">
            {contact.frequency && (
              <span className="text-xs text-slate-400 capitalize">{contact.frequency}</span>
            )}
            {contact.outreachPaused && (
              <span className="text-xs bg-slate-700 text-slate-400 px-2 py-0.5 rounded-full">Paused</span>
            )}
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2 mb-5">
        <div className="bg-slate-800 rounded-xl p-3 text-center">
          <UrgencyBadge daysOverdue={daysOverdue} />
          <p className="text-xs text-slate-500 mt-1">status</p>
        </div>
        <div className="bg-slate-800 rounded-xl p-3 text-center">
          <p className="font-bold text-slate-100 text-base">{contact.interactions.length}</p>
          <p className="text-xs text-slate-500">interactions</p>
        </div>
        <div className="bg-slate-800 rounded-xl p-3 text-center">
          <p className="font-bold text-slate-100 text-sm">
            {contact.lastContactDate
              ? new Date(contact.lastContactDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
              : 'Never'}
          </p>
          <p className="text-xs text-slate-500">last contact</p>
        </div>
      </div>

      {/* Primary action */}
      <Button
        variant="primary"
        size="lg"
        onClick={() => setLogOpen(true)}
        className="mb-3"
      >
        Log Interaction
      </Button>

      {/* Secondary actions */}
      <div className="flex gap-2 mb-6">
        <Button
          variant="secondary"
          size="sm"
          onClick={handleSnooze}
          disabled={isPending}
          className="flex-1"
        >
          Skip This Week
        </Button>
        <Button
          variant={contact.outreachPaused ? 'secondary' : 'ghost'}
          size="sm"
          onClick={handlePause}
          disabled={isPending}
          className="flex-1"
        >
          {contact.outreachPaused ? 'Resume Outreach' : 'Pause Outreach'}
        </Button>
      </div>

      {/* Notes */}
      {contact.notes && (
        <div className="bg-slate-800 rounded-xl p-4 mb-4">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Notes</p>
          <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap">{contact.notes}</p>
        </div>
      )}

      {/* Contact info */}
      {(contact.phone || contact.email) && (
        <div className="bg-slate-800 rounded-xl p-4 mb-4">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Contact</p>
          {contact.phone && (
            <a href={`tel:${contact.phone}`} className="text-sm text-indigo-400 block mb-1">
              📞 {contact.phone}
            </a>
          )}
          {contact.email && (
            <a href={`mailto:${contact.email}`} className="text-sm text-indigo-400 block">
              📧 {contact.email}
            </a>
          )}
        </div>
      )}

      {/* Activity tags */}
      {contact.activityTags.length > 0 && (
        <div className="mb-4">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Activities</p>
          <div className="flex flex-wrap gap-2">
            {contact.activityTags.map((tag) => (
              <span key={tag} className="text-xs bg-slate-800 text-slate-400 px-2.5 py-1 rounded-full">
                {ACTIVITY_ICONS[tag] ?? '•'} {tag.replace('_', ' ')}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Interaction history */}
      {contact.interactions.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">History</p>
          <div className="flex flex-col gap-1.5">
            {recentHistory.map((interaction) => (
              <div key={interaction.id} className="flex justify-between items-start bg-slate-800 rounded-lg px-4 py-3">
                <div>
                  <p className="text-sm text-slate-300">
                    {ACTIVITY_ICONS[interaction.type] ?? '•'} {interaction.type.replace('_', ' ')}
                  </p>
                  {interaction.notes && (
                    <p className="text-xs text-slate-500 mt-0.5">{interaction.notes}</p>
                  )}
                </div>
                <span className="text-xs text-slate-500 flex-shrink-0 ml-3">
                  {new Date(interaction.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </span>
              </div>
            ))}
          </div>
          {contact.interactions.length > 5 && (
            <button
              onClick={() => setShowAllHistory(!showAllHistory)}
              className="mt-2 text-xs text-indigo-400 hover:text-indigo-300 w-full text-center py-2"
            >
              {showAllHistory ? 'Show less' : `Show all ${contact.interactions.length} interactions`}
            </button>
          )}
        </div>
      )}

      {/* Log interaction modal */}
      <LogInteractionForm
        contactId={contact.id}
        contactName={contact.firstName}
        open={logOpen}
        onClose={() => setLogOpen(false)}
      />
    </div>
  )
}
```

- [ ] **Step 3: Create `app/contacts/[id]/page.tsx`**

```typescript
import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { ContactDetail } from '@/components/contacts/ContactDetail'

export const dynamic = 'force-dynamic'

interface PageProps {
  params: { id: string }
}

export default async function ContactDetailPage({ params }: PageProps) {
  const contact = await prisma.contact.findUnique({
    where: { id: params.id },
    include: {
      interactions: { orderBy: { date: 'desc' } },
      spouse: { select: { id: true, firstName: true, lastName: true } },
    },
  })

  if (!contact || contact.status === 'archived') notFound()

  return <ContactDetail contact={contact as any} />
}
```

- [ ] **Step 4: Test the full flow**

1. Navigate to http://localhost:3000
2. Click the test contact in the queue (or search for them)
3. Should see Contact Detail screen with stats, notes, action buttons
4. Tap "Log Interaction" → modal opens → select type → save
5. Contact should disappear from queue; return to home shows updated queue

- [ ] **Step 5: Commit**

```bash
git add app/contacts/ components/contacts/ContactDetail.tsx components/interactions/
git commit -m "feat: Contact Detail page with Log Interaction modal, Skip, and Pause"
```

---

## Task 16: Add / Edit Contact Form

**Files:**
- Create: `app/contacts/new/page.tsx`
- Create: `app/contacts/[id]/edit/page.tsx`
- Create: `components/contacts/ContactForm.tsx`

- [ ] **Step 1: Create `components/contacts/ContactForm.tsx`**

```typescript
'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'

const FREQUENCIES = ['weekly', 'biweekly', 'monthly', 'quarterly', 'annual']

const ACTIVITY_TYPES = [
  'phone', 'text', 'email', 'zoom', 'coffee', 'meal',
  'walk', 'hike', 'golf', 'simulator', 'couples_dinner', 'group_event',
]

interface ContactFormProps {
  initial?: {
    id?: string
    firstName?: string
    lastName?: string
    phone?: string
    email?: string
    frequency?: string
    activityTags?: string[]
    interactionTypes?: string[]
    notes?: string
    priorityFlag?: boolean
  }
}

export function ContactForm({ initial = {} }: ContactFormProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [form, setForm] = useState({
    firstName: initial.firstName ?? '',
    lastName: initial.lastName ?? '',
    phone: initial.phone ?? '',
    email: initial.email ?? '',
    frequency: initial.frequency ?? '',
    activityTags: initial.activityTags ?? [],
    interactionTypes: initial.interactionTypes ?? [],
    notes: initial.notes ?? '',
    priorityFlag: initial.priorityFlag ?? false,
  })

  function toggleTag(list: 'activityTags' | 'interactionTypes', value: string) {
    setForm((prev) => ({
      ...prev,
      [list]: prev[list].includes(value)
        ? prev[list].filter((t) => t !== value)
        : [...prev[list], value],
    }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const method = initial.id ? 'PATCH' : 'POST'
    const url = initial.id ? `/api/contacts/${initial.id}` : '/api/contacts'
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    const contact = await res.json()
    startTransition(() => router.push(`/contacts/${contact.id}`))
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <div className="flex gap-3">
        <Input id="firstName" label="First name" value={form.firstName} onChange={(e) => setForm((p) => ({ ...p, firstName: e.target.value }))} required />
        <Input id="lastName" label="Last name" value={form.lastName} onChange={(e) => setForm((p) => ({ ...p, lastName: e.target.value }))} />
      </div>

      <Input id="phone" label="Phone" type="tel" value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} placeholder="+1 415 555 0100" />
      <Input id="email" label="Email" type="email" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} placeholder="name@example.com" />

      <div>
        <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Frequency</label>
        <div className="flex flex-wrap gap-2">
          {FREQUENCIES.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setForm((p) => ({ ...p, frequency: f }))}
              className={`px-3 py-1.5 rounded-lg text-sm capitalize transition-colors ${form.frequency === f ? 'bg-indigo-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Activities</label>
        <div className="flex flex-wrap gap-2">
          {ACTIVITY_TYPES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => toggleTag('activityTags', t)}
              className={`px-3 py-1.5 rounded-lg text-sm capitalize transition-colors ${form.activityTags.includes(t) ? 'bg-indigo-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}
            >
              {t.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1.5">Notes</label>
        <textarea
          value={form.notes}
          onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
          rows={4}
          placeholder="Relationship notes, preferences, context…"
          className="w-full bg-slate-800 border border-slate-700 text-slate-100 rounded-lg px-3 py-2.5 text-sm placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
        />
      </div>

      <div className="flex items-center gap-3">
        <input
          id="priority"
          type="checkbox"
          checked={form.priorityFlag}
          onChange={(e) => setForm((p) => ({ ...p, priorityFlag: e.target.checked }))}
          className="w-4 h-4 accent-indigo-600"
        />
        <label htmlFor="priority" className="text-sm text-slate-300">Add to weekly queue (priority)</label>
      </div>

      <Button type="submit" variant="primary" size="lg" disabled={isPending}>
        {isPending ? 'Saving…' : initial.id ? 'Save changes' : 'Add contact'}
      </Button>
    </form>
  )
}
```

- [ ] **Step 2: Create `app/contacts/new/page.tsx`**

```typescript
import { ContactForm } from '@/components/contacts/ContactForm'

export default function NewContactPage() {
  return (
    <div className="pt-6">
      <h1 className="text-xl font-bold text-slate-100 mb-6">New Contact</h1>
      <ContactForm />
    </div>
  )
}
```

- [ ] **Step 3: Create `app/contacts/[id]/edit/page.tsx`**

```typescript
import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { ContactForm } from '@/components/contacts/ContactForm'

export const dynamic = 'force-dynamic'

export default async function EditContactPage({ params }: { params: { id: string } }) {
  const contact = await prisma.contact.findUnique({ where: { id: params.id } })
  if (!contact) notFound()

  return (
    <div className="pt-6">
      <h1 className="text-xl font-bold text-slate-100 mb-6">
        Edit {contact.firstName} {contact.lastName}
      </h1>
      <ContactForm initial={contact as any} />
    </div>
  )
}
```

- [ ] **Step 4: Add edit link to ContactDetail — update `components/contacts/ContactDetail.tsx`**

Add an Edit button below the back button. Find the back button line and add after it:

```typescript
// After the back button, add:
<div className="flex items-center justify-between mb-5">
  <button onClick={() => router.back()} className="text-slate-400 hover:text-slate-200 text-sm flex items-center gap-1">
    ‹ Back
  </button>
  <a href={`/contacts/${contact.id}/edit`} className="text-sm text-indigo-400 hover:text-indigo-300">
    Edit
  </a>
</div>
```

Replace the standalone back button line with this div.

- [ ] **Step 5: Test add + edit flow**

1. Go to /contacts → click "+ Add"
2. Fill in name, frequency, activity tags → save
3. Contact appears in /contacts list
4. Click contact → click Edit → modify notes → save

- [ ] **Step 6: Commit**

```bash
git add app/contacts/new/ app/contacts/[id]/edit/ components/contacts/ContactForm.tsx
git commit -m "feat: add and edit contact forms"
```

---

## Task 17: Import Flow UI

**Files:**
- Create: `components/import/ImportFlow.tsx`
- Create: `app/settings/page.tsx`

- [ ] **Step 1: Create `components/import/ImportFlow.tsx`**

```typescript
'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'

type ImportSource = 'iphone' | 'yahoo' | 'outlook'
type Step = 'select' | 'upload' | 'importing' | 'done'

interface ImportResult {
  imported: number
  skipped: number
  errors: number
  total: number
}

const SOURCE_INFO = {
  iphone: {
    label: 'iPhone Contacts',
    icon: '📱',
    format: '.vcf',
    instructions: 'On iPhone: Settings → Contacts → Export vCard',
    accept: '.vcf',
  },
  yahoo: {
    label: 'Yahoo Mail',
    icon: '📧',
    format: '.csv',
    instructions: 'In Yahoo Contacts: Actions → Export as CSV',
    accept: '.csv',
  },
  outlook: {
    label: 'Outlook',
    icon: '💼',
    format: '.csv',
    instructions: 'In Outlook: File → Open & Export → Import/Export → Export to CSV',
    accept: '.csv',
  },
}

export function ImportFlow() {
  const [step, setStep] = useState<Step>('select')
  const [source, setSource] = useState<ImportSource | null>(null)
  const [progress, setProgress] = useState(0)
  const [result, setResult] = useState<ImportResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file || !source) return

    setStep('importing')
    setProgress(10)

    const formData = new FormData()
    formData.append('file', file)
    formData.append('source', source)

    try {
      setProgress(40)
      const res = await fetch('/api/import', { method: 'POST', body: formData })
      setProgress(90)
      if (!res.ok) throw new Error('Import failed')
      const data = await res.json()
      setResult(data)
      setProgress(100)
      setStep('done')
    } catch (err) {
      setError('Something went wrong. Please try again.')
      setStep('upload')
    }
  }

  if (step === 'select') {
    return (
      <div>
        <p className="text-sm text-slate-400 mb-4">Choose your contacts source:</p>
        <div className="flex flex-col gap-3">
          {(Object.entries(SOURCE_INFO) as [ImportSource, typeof SOURCE_INFO.iphone][]).map(([key, info]) => (
            <button
              key={key}
              onClick={() => { setSource(key); setStep('upload') }}
              className="flex items-center gap-4 bg-slate-800 rounded-xl px-4 py-4 hover:bg-slate-700 transition-colors text-left"
            >
              <span className="text-2xl">{info.icon}</span>
              <div>
                <p className="font-semibold text-slate-100">{info.label}</p>
                <p className="text-xs text-slate-500">{info.format} file</p>
              </div>
              <span className="ml-auto text-slate-500">›</span>
            </button>
          ))}
        </div>
      </div>
    )
  }

  if (step === 'upload' && source) {
    const info = SOURCE_INFO[source]
    return (
      <div>
        <button onClick={() => setStep('select')} className="text-slate-400 text-sm mb-4 flex items-center gap-1">
          ‹ Back
        </button>
        <div className="bg-slate-800 rounded-xl p-4 mb-5">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">How to export</p>
          <p className="text-sm text-slate-300">{info.instructions}</p>
        </div>
        {error && (
          <p className="text-sm text-red-400 mb-3">{error}</p>
        )}
        <label className="block">
          <div className="border-2 border-dashed border-slate-600 rounded-xl p-8 text-center hover:border-indigo-500 transition-colors cursor-pointer">
            <p className="text-4xl mb-2">{info.icon}</p>
            <p className="text-sm font-semibold text-slate-300">Tap to upload {info.format} file</p>
            <p className="text-xs text-slate-500 mt-1">{info.label}</p>
          </div>
          <input
            type="file"
            accept={info.accept}
            onChange={handleFile}
            className="sr-only"
          />
        </label>
      </div>
    )
  }

  if (step === 'importing') {
    return (
      <div className="text-center py-8">
        <div className="text-4xl mb-4">⏳</div>
        <p className="text-slate-300 font-semibold">Importing contacts…</p>
        <div className="mt-4 bg-slate-700 rounded-full h-2 w-full max-w-xs mx-auto overflow-hidden">
          <div
            className="bg-indigo-500 h-2 rounded-full transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="text-xs text-slate-500 mt-2">{progress}%</p>
      </div>
    )
  }

  if (step === 'done' && result) {
    return (
      <div>
        <div className="text-center py-4 mb-5">
          <p className="text-4xl mb-2">✅</p>
          <p className="text-lg font-bold text-slate-100">Import complete</p>
        </div>
        <div className="grid grid-cols-3 gap-3 mb-6">
          <div className="bg-slate-800 rounded-xl p-4 text-center">
            <p className="text-2xl font-bold text-emerald-400">{result.imported}</p>
            <p className="text-xs text-slate-500 mt-1">Imported</p>
          </div>
          <div className="bg-slate-800 rounded-xl p-4 text-center">
            <p className="text-2xl font-bold text-amber-400">{result.skipped}</p>
            <p className="text-xs text-slate-500 mt-1">Skipped</p>
          </div>
          <div className="bg-slate-800 rounded-xl p-4 text-center">
            <p className="text-2xl font-bold text-red-400">{result.errors}</p>
            <p className="text-xs text-slate-500 mt-1">Errors</p>
          </div>
        </div>
        <p className="text-xs text-slate-500 text-center mb-5">
          {result.skipped > 0 ? 'Duplicates were skipped. ' : ''}
          Next: go to Contacts and assign frequency + activity tags.
        </p>
        <div className="flex flex-col gap-2">
          <Button variant="primary" size="lg" onClick={() => window.location.href = '/contacts'}>
            Go to Contacts →
          </Button>
          <Button variant="ghost" size="md" onClick={() => { setStep('select'); setResult(null) }}>
            Import another file
          </Button>
        </div>
      </div>
    )
  }

  return null
}
```

- [ ] **Step 2: Create `app/settings/page.tsx`**

```typescript
import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import { ImportFlow } from '@/components/import/ImportFlow'

export const dynamic = 'force-dynamic'

export default async function SettingsPage() {
  const user = await prisma.user.findFirst()

  return (
    <div className="pt-6">
      <h1 className="text-xl font-bold text-slate-100 mb-6">Settings</h1>

      {/* Import section */}
      <div className="mb-8">
        <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wide mb-3">
          Import Contacts
        </h2>
        <ImportFlow />
      </div>

      {/* Queue size */}
      <div className="bg-slate-800 rounded-xl px-4 py-4 mb-4">
        <div className="flex justify-between items-center">
          <div>
            <p className="text-sm font-semibold text-slate-100">Weekly queue size</p>
            <p className="text-xs text-slate-500 mt-0.5">Contacts shown per week</p>
          </div>
          <span className="text-lg font-bold text-indigo-400">{user?.queueSize ?? 7}</span>
        </div>
        <p className="text-xs text-slate-600 mt-2">Editable in a future update (range: 5–10)</p>
      </div>

      {/* Bottom nav */}
      <div className="h-20" />
      <div className="fixed bottom-0 left-0 right-0 bg-slate-900 border-t border-slate-800 px-4 py-3 flex justify-around max-w-2xl mx-auto">
        <Link href="/queue" className="flex flex-col items-center gap-1">
          <span className="text-slate-500 text-xl">🏠</span>
          <span className="text-xs text-slate-500">Queue</span>
        </Link>
        <Link href="/contacts" className="flex flex-col items-center gap-1">
          <span className="text-slate-500 text-xl">👥</span>
          <span className="text-xs text-slate-500">Contacts</span>
        </Link>
        <Link href="/settings" className="flex flex-col items-center gap-1">
          <span className="text-indigo-400 text-xl">⚙️</span>
          <span className="text-xs text-indigo-400 font-semibold">Settings</span>
        </Link>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Test import flow end-to-end**

1. Go to http://localhost:3000/settings
2. Click "iPhone Contacts"
3. Upload the `test.vcf` from Task 12
4. Should show completion screen: 0 imported, 1 skipped (already imported)
5. Create a new `.vcf` with a different contact and verify it imports

- [ ] **Step 4: Commit**

```bash
git add components/import/ app/settings/
git commit -m "feat: import flow UI with source selection, progress indicator, and summary"
```

---

## Task 18: Bulk Tagging UI

**Files:**
- Create: `components/contacts/BulkTagger.tsx`
- Modify: `app/contacts/page.tsx`

- [ ] **Step 1: Create `components/contacts/BulkTagger.tsx`**

```typescript
'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'

const FREQUENCIES = ['weekly', 'biweekly', 'monthly', 'quarterly', 'annual']

const ACTIVITY_TYPES = [
  'phone', 'text', 'email', 'zoom', 'coffee', 'meal',
  'walk', 'hike', 'golf', 'simulator', 'couples_dinner', 'group_event',
]

interface Contact {
  id: string
  firstName: string
  lastName: string
  frequency: string | null
}

interface BulkTaggerProps {
  contacts: Contact[]
}

export function BulkTagger({ contacts }: BulkTaggerProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [selecting, setSelecting] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [frequency, setFrequency] = useState('')
  const [activityTags, setActivityTags] = useState<string[]>([])
  const [priorityFlag, setPriorityFlag] = useState(false)

  function toggleContact(id: string) {
    setSelected((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  function toggleAll() {
    if (selected.size === contacts.length) {
      setSelected(new Set())
    } else {
      setSelected(new Set(contacts.map((c) => c.id)))
    }
  }

  function toggleActivity(tag: string) {
    setActivityTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    )
  }

  async function handleApply() {
    const updates = Array.from(selected).map((id) =>
      fetch(`/api/contacts/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          frequency: frequency || undefined,
          activityTags: activityTags.length > 0 ? activityTags : undefined,
          priorityFlag: priorityFlag || undefined,
        }),
      })
    )
    await Promise.all(updates)
    setModalOpen(false)
    setSelected(new Set())
    setSelecting(false)
    setFrequency('')
    setActivityTags([])
    setPriorityFlag(false)
    startTransition(() => router.refresh())
  }

  return (
    <div>
      <div className="flex items-center gap-3 mb-3">
        <Button
          variant={selecting ? 'secondary' : 'ghost'}
          size="sm"
          onClick={() => { setSelecting(!selecting); setSelected(new Set()) }}
        >
          {selecting ? 'Cancel' : 'Bulk tag'}
        </Button>
        {selecting && (
          <>
            <button onClick={toggleAll} className="text-xs text-indigo-400 hover:text-indigo-300">
              {selected.size === contacts.length ? 'Deselect all' : 'Select all'}
            </button>
            {selected.size > 0 && (
              <Button variant="primary" size="sm" onClick={() => setModalOpen(true)}>
                Tag {selected.size} contacts
              </Button>
            )}
          </>
        )}
      </div>

      {selecting && (
        <div className="flex flex-col gap-1 mb-4">
          {contacts.map((contact) => (
            <button
              key={contact.id}
              onClick={() => toggleContact(contact.id)}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-colors ${selected.has(contact.id) ? 'bg-indigo-900 border border-indigo-500' : 'bg-slate-800 hover:bg-slate-700'}`}
            >
              <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${selected.has(contact.id) ? 'border-indigo-400 bg-indigo-400' : 'border-slate-600'}`}>
                {selected.has(contact.id) && <span className="text-white text-xs">✓</span>}
              </div>
              <span className="text-sm text-slate-200">{contact.firstName} {contact.lastName}</span>
              {contact.frequency && (
                <span className="ml-auto text-xs text-slate-500 capitalize">{contact.frequency}</span>
              )}
            </button>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={`Tag ${selected.size} contacts`}>
        <div className="flex flex-col gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Frequency</label>
            <div className="flex flex-wrap gap-2">
              {FREQUENCIES.map((f) => (
                <button key={f} type="button" onClick={() => setFrequency(frequency === f ? '' : f)}
                  className={`px-3 py-1.5 rounded-lg text-sm capitalize transition-colors ${frequency === f ? 'bg-indigo-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}>
                  {f}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Activities</label>
            <div className="flex flex-wrap gap-2">
              {ACTIVITY_TYPES.map((t) => (
                <button key={t} type="button" onClick={() => toggleActivity(t)}
                  className={`px-3 py-1.5 rounded-lg text-sm capitalize transition-colors ${activityTags.includes(t) ? 'bg-indigo-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}>
                  {t.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <input id="bulk-priority" type="checkbox" checked={priorityFlag} onChange={(e) => setPriorityFlag(e.target.checked)} className="w-4 h-4 accent-indigo-600" />
            <label htmlFor="bulk-priority" className="text-sm text-slate-300">Add to weekly queue (priority)</label>
          </div>
          <Button variant="primary" size="lg" onClick={handleApply} disabled={isPending || (!frequency && activityTags.length === 0 && !priorityFlag)}>
            {isPending ? 'Applying…' : 'Apply to selected'}
          </Button>
        </div>
      </Modal>
    </div>
  )
}
```

- [ ] **Step 2: Add BulkTagger to `app/contacts/page.tsx`**

Import and add after the contact count `<p>`:

```typescript
// Add import at top:
import { BulkTagger } from '@/components/contacts/BulkTagger'

// Replace this line:
<p className="text-xs text-slate-500 mb-3">
  {contacts.length} contact{contacts.length !== 1 ? 's' : ''}
</p>

// With:
<div className="flex items-start justify-between mb-3">
  <p className="text-xs text-slate-500">
    {contacts.length} contact{contacts.length !== 1 ? 's' : ''}
  </p>
</div>
<BulkTagger contacts={contacts} />
```

- [ ] **Step 3: Test bulk tagging**

1. Import several contacts
2. Go to /contacts
3. Tap "Bulk tag" → select multiple contacts → tap "Tag N contacts"
4. Assign frequency "monthly" + activity "golf" + check priority
5. Apply → contacts should now appear in the queue at /queue

- [ ] **Step 4: Commit**

```bash
git add components/contacts/BulkTagger.tsx app/contacts/page.tsx
git commit -m "feat: bulk tagging UI for post-import frequency and priority assignment"
```

---

## Task 19: Spouse Linking

**Files:**
- Create: `app/api/contacts/[id]/spouse/route.ts`
- Modify: `components/contacts/ContactForm.tsx`

- [ ] **Step 1: Create `app/api/contacts/[id]/spouse/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// POST: link two contacts as spouses (bidirectional)
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const { spouseId } = await request.json()

  if (params.id === spouseId) {
    return NextResponse.json({ error: 'Cannot link contact to themselves' }, { status: 400 })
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
```

- [ ] **Step 2: Add spouse search + link to ContactDetail**

Add spouse section to `components/contacts/ContactDetail.tsx`. After the activity tags section, add:

```typescript
// Add to imports at top of ContactDetail.tsx:
// (no new imports needed — uses existing useState, fetch, router.refresh)

// Add to component state:
const [spouseSearch, setSpouseSearch] = useState('')
const [spouseResults, setSpouseResults] = useState<Array<{id: string; firstName: string; lastName: string}>>([])

// Add spouse search function:
async function searchSpouse(q: string) {
  setSpouseSearch(q)
  if (!q.trim()) { setSpouseResults([]); return }
  const res = await fetch(`/api/contacts?search=${encodeURIComponent(q)}`)
  const contacts = await res.json()
  setSpouseResults(contacts.filter((c: any) => c.id !== contact.id).slice(0, 5))
}

async function linkSpouse(spouseId: string) {
  await fetch(`/api/contacts/${contact.id}/spouse`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ spouseId }),
  })
  setSpouseSearch('')
  setSpouseResults([])
  startTransition(() => router.refresh())
}

async function unlinkSpouse() {
  await fetch(`/api/contacts/${contact.id}/spouse`, { method: 'DELETE' })
  startTransition(() => router.refresh())
}
```

Add spouse UI section after activity tags:

```typescript
{/* Spouse / Partner */}
<div className="mb-4">
  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Spouse / Partner</p>
  {contact.spouse ? (
    <div className="flex items-center justify-between bg-slate-800 rounded-xl px-4 py-3">
      <a href={`/contacts/${contact.spouse.id}`} className="text-sm text-indigo-400 hover:text-indigo-300">
        💍 {contact.spouse.firstName} {contact.spouse.lastName}
      </a>
      <button onClick={unlinkSpouse} className="text-xs text-slate-500 hover:text-red-400">Unlink</button>
    </div>
  ) : (
    <div className="bg-slate-800 rounded-xl px-4 py-3">
      <input
        type="search"
        placeholder="Search contacts to link…"
        value={spouseSearch}
        onChange={(e) => searchSpouse(e.target.value)}
        className="w-full bg-transparent text-slate-300 text-sm placeholder-slate-600 focus:outline-none"
      />
      {spouseResults.length > 0 && (
        <div className="mt-2 flex flex-col gap-1">
          {spouseResults.map((c) => (
            <button
              key={c.id}
              onClick={() => linkSpouse(c.id)}
              className="text-left text-sm text-slate-300 hover:text-indigo-400 py-1 border-t border-slate-700 first:border-0"
            >
              {c.firstName} {c.lastName}
            </button>
          ))}
        </div>
      )}
    </div>
  )}
</div>
```

- [ ] **Step 3: Test spouse linking**

1. Create two contacts: "Sarah Wilson" and "Tom Wilson"
2. Open Sarah Wilson's detail page
3. In Spouse section, type "Tom" → select Tom Wilson
4. Both contacts should now show 💍 indicator
5. Navigate to Tom's page — Sarah should appear as spouse
6. Test unlinking from either contact

- [ ] **Step 4: Commit**

```bash
git add app/api/contacts/[id]/spouse/ components/contacts/ContactDetail.tsx
git commit -m "feat: bidirectional spouse linking with inline search"
```

---

## Task 20: Deploy to Vercel

**Files:**
- Create: `.env.example`

- [ ] **Step 1: Create `.env.example`**

```env
# Copy this to .env.local and fill in your values

# Neon PostgreSQL — get from neon.tech project dashboard
DATABASE_URL="postgresql://USER:PASSWORD@HOST/DBNAME?sslmode=require"
DIRECT_URL="postgresql://USER:PASSWORD@HOST/DBNAME?sslmode=require"
```

- [ ] **Step 2: Push to GitHub**

```bash
# Create a new GitHub repo named "circleup" at github.com (private)
# Then:
git remote add origin https://github.com/YOUR_USERNAME/circleup.git
git branch -M main
git push -u origin main
```

- [ ] **Step 3: Deploy to Vercel**

1. Go to vercel.com → New Project → Import from GitHub → select `circleup`
2. Framework: Next.js (auto-detected)
3. Add environment variables:
   - `DATABASE_URL` = your Neon pooled connection string
   - `DIRECT_URL` = your Neon direct connection string
4. Click Deploy

- [ ] **Step 4: Run migrations on production database**

```bash
# Set DATABASE_URL to your Neon connection string temporarily
DATABASE_URL="YOUR_NEON_URL" npx prisma migrate deploy
DATABASE_URL="YOUR_NEON_URL" npx prisma db seed
```

- [ ] **Step 5: Verify on iPhone Safari**

1. Open the Vercel URL on your iPhone
2. Tap Share → Add to Home Screen → "CircleUp"
3. Open from home screen — should launch full-screen, no browser chrome
4. Test: import a contact, set priority, see it in queue, log interaction, confirm it leaves queue

- [ ] **Step 6: Final commit**

```bash
git add .env.example
git commit -m "chore: add env example and deployment docs"
git push
```

---

## Task 21: CSV Field Mapping Preview (Self-Review Fix)

**Spec requirement:** "System shows a preview of mapped fields (name, email, phone) — user confirms or corrects column mapping before import proceeds."

**Files:**
- Modify: `components/import/ImportFlow.tsx`
- Create: `app/api/import/preview/route.ts`

- [ ] **Step 1: Create `app/api/import/preview/route.ts`**

This endpoint parses the file and returns the detected column mapping + first 3 rows for preview — without committing to the database.

```typescript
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
```

- [ ] **Step 2: Add `preview` step to `ImportFlow` state machine**

Replace the `type Step` and related state in `components/import/ImportFlow.tsx`:

```typescript
// Replace:
type Step = 'select' | 'upload' | 'importing' | 'done'

// With:
type Step = 'select' | 'upload' | 'preview' | 'importing' | 'done'
```

Add new state variables after the existing ones:

```typescript
const [pendingFile, setPendingFile] = useState<File | null>(null)
const [previewData, setPreviewData] = useState<{
  totalRows: number
  preview: Array<{ firstName: string; lastName: string; email: string; phone: string }>
  headers?: string[]
  mapping?: Record<string, string | undefined>
} | null>(null)
```

- [ ] **Step 3: Replace `handleFile` with a two-step flow in `ImportFlow`**

```typescript
// Replace existing handleFile function with:
async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
  const file = e.target.files?.[0]
  if (!file || !source) return

  setPendingFile(file)
  setStep('importing') // show spinner while fetching preview
  setProgress(20)
  setError(null)

  const formData = new FormData()
  formData.append('file', file)
  formData.append('source', source)

  try {
    const res = await fetch('/api/import/preview', { method: 'POST', body: formData })
    if (!res.ok) throw new Error('Preview failed')
    const data = await res.json()
    setPreviewData(data)
    setProgress(0)
    setStep('preview')
  } catch {
    setError('Could not read file. Please check the format and try again.')
    setStep('upload')
  }
}

async function handleConfirmImport() {
  if (!pendingFile || !source) return
  setStep('importing')
  setProgress(10)

  const formData = new FormData()
  formData.append('file', pendingFile)
  formData.append('source', source)

  try {
    setProgress(40)
    const res = await fetch('/api/import', { method: 'POST', body: formData })
    setProgress(90)
    if (!res.ok) throw new Error('Import failed')
    const data = await res.json()
    setResult(data)
    setProgress(100)
    setStep('done')
  } catch {
    setError('Import failed. Please try again.')
    setStep('preview')
  }
}
```

- [ ] **Step 4: Add `preview` step UI render in `ImportFlow`**

Add this block in the render section, before the `if (step === 'importing')` block:

```typescript
if (step === 'preview' && previewData && source) {
  const info = SOURCE_INFO[source]
  return (
    <div>
      <button onClick={() => setStep('upload')} className="text-slate-400 text-sm mb-4 flex items-center gap-1">
        ‹ Back
      </button>

      <div className="bg-slate-800 rounded-xl p-4 mb-4">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
          {previewData.totalRows} contacts detected
        </p>

        {/* Column mapping (CSV only) */}
        {previewData.mapping && (
          <div className="mb-4">
            <p className="text-xs text-slate-400 mb-2">Fields mapped automatically:</p>
            <div className="grid grid-cols-2 gap-2">
              {Object.entries(previewData.mapping).map(([field, col]) => (
                <div key={field} className="flex items-center gap-2">
                  <span className="text-xs text-slate-500 capitalize w-20">{field}:</span>
                  <span className={`text-xs px-2 py-0.5 rounded ${col ? 'bg-emerald-900 text-emerald-300' : 'bg-slate-700 text-slate-500'}`}>
                    {col ?? 'not found'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Preview rows */}
        <p className="text-xs text-slate-400 mb-2">First 3 contacts:</p>
        <div className="flex flex-col gap-1.5">
          {previewData.preview.map((row, i) => (
            <div key={i} className="bg-slate-700 rounded-lg px-3 py-2">
              <p className="text-sm text-slate-200 font-medium">{row.firstName} {row.lastName}</p>
              <p className="text-xs text-slate-500">{row.email || '—'} · {row.phone || '—'}</p>
            </div>
          ))}
        </div>
      </div>

      {error && <p className="text-sm text-red-400 mb-3">{error}</p>}

      <Button variant="primary" size="lg" onClick={handleConfirmImport}>
        Import {previewData.totalRows} contacts →
      </Button>
    </div>
  )
}
```

- [ ] **Step 5: Test preview step**

1. Go to Settings → Import Contacts → Outlook
2. Upload a CSV file
3. Should see preview screen showing: detected column mapping (firstName → "First Name", etc.), first 3 contacts
4. Tap "Import N contacts" → progress → completion summary

- [ ] **Step 6: Commit**

```bash
git add app/api/import/preview/ components/import/ImportFlow.tsx
git commit -m "feat: CSV field mapping preview step before import commits to DB"
```

---

## Task 22: Editable Queue Size in Settings (Self-Review Fix)

**Spec requirement:** "Queue size (default 7, range 5–10)" should be configurable in Settings.

**Files:**
- Create: `app/api/settings/route.ts`
- Modify: `app/settings/page.tsx`
- Create: `components/settings/QueueSizePicker.tsx`

- [ ] **Step 1: Create `app/api/settings/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  const user = await prisma.user.findFirst()
  return NextResponse.json(user)
}

export async function PATCH(request: NextRequest) {
  const body = await request.json()
  const user = await prisma.user.findFirst()

  if (!user) return NextResponse.json({ error: 'No user found' }, { status: 404 })

  const queueSize = Math.min(10, Math.max(5, parseInt(body.queueSize ?? '7', 10)))

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { queueSize },
  })

  return NextResponse.json(updated)
}
```

- [ ] **Step 2: Create `components/settings/QueueSizePicker.tsx`**

```typescript
'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'

interface QueueSizePickerProps {
  current: number
}

export function QueueSizePicker({ current }: QueueSizePickerProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [value, setValue] = useState(current)

  async function handleChange(newSize: number) {
    setValue(newSize)
    await fetch('/api/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ queueSize: newSize }),
    })
    startTransition(() => router.refresh())
  }

  return (
    <div className="bg-slate-800 rounded-xl px-4 py-4 mb-4">
      <div className="flex justify-between items-center mb-3">
        <div>
          <p className="text-sm font-semibold text-slate-100">Weekly queue size</p>
          <p className="text-xs text-slate-500 mt-0.5">Contacts shown per week</p>
        </div>
        <span className="text-2xl font-bold text-indigo-400">{value}</span>
      </div>
      <div className="flex gap-2">
        {[5, 6, 7, 8, 9, 10].map((n) => (
          <button
            key={n}
            onClick={() => handleChange(n)}
            disabled={isPending}
            className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-colors ${
              value === n
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-700 text-slate-400 hover:bg-slate-600'
            }`}
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Replace queue size display in `app/settings/page.tsx`**

Add import at the top:
```typescript
import { QueueSizePicker } from '@/components/settings/QueueSizePicker'
```

Replace the static queue size block:
```typescript
// Remove this:
<div className="bg-slate-800 rounded-xl px-4 py-4 mb-4">
  <div className="flex justify-between items-center">
    <div>
      <p className="text-sm font-semibold text-slate-100">Weekly queue size</p>
      <p className="text-xs text-slate-500 mt-0.5">Contacts shown per week</p>
    </div>
    <span className="text-lg font-bold text-indigo-400">{user?.queueSize ?? 7}</span>
  </div>
  <p className="text-xs text-slate-600 mt-2">Editable in a future update (range: 5–10)</p>
</div>

// Replace with:
<QueueSizePicker current={user?.queueSize ?? 7} />
```

- [ ] **Step 4: Test queue size picker**

1. Go to Settings — see queue size picker showing 5–10 buttons, current value highlighted
2. Tap "5" — value updates immediately, persists on page reload
3. Go to queue page — should cap at the new size

- [ ] **Step 5: Commit**

```bash
git add app/api/settings/ components/settings/ app/settings/page.tsx
git commit -m "feat: editable queue size in settings (range 5-10)"
```

---

## Phase 0 Acceptance Checklist

Before marking Phase 0 complete, verify:

- [ ] Import 500+ contacts from .vcf or .csv — runs without timeout, shows correct summary
- [ ] Weekly queue shows correct 5–10 priority contacts based on flags + frequency
- [ ] Search returns results in < 1 second (test with 1,000+ contacts in DB)
- [ ] Priority flag auto-clears when interaction logged — contact leaves queue
- [ ] Skip (snooze) sets snoozedUntil correctly — contact reappears next window
- [ ] Pause removes contact from queue — history and record preserved, can be re-enabled
- [ ] Spouse linking is bidirectional — link from either contact, unlink removes both
- [ ] UI renders cleanly on iPhone Safari (375px) — tap targets large enough, no overflow
- [ ] UI renders cleanly on Windows Chrome (1440px) — max-w-2xl container centers correctly
- [ ] All data persists across browser sessions (Neon DB, not localStorage)
- [ ] No more than 3 primary actions visible on any screen

---

*End of Plan — CircleUp Phase 0 | 2026-04-05*
