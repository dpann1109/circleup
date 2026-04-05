# CircleUp — Design Spec
**Date:** 2026-04-05  
**Status:** Approved for implementation  
**Source:** PRD v1.2 + product owner Q&A session

---

## 1. What We're Building

CircleUp is a personal AI-powered relationship manager for a single user (David) with 500+ contacts. The core loop: open the app once a week, see 5–10 people you should reach out to, tap one, the app drafts and sends the message for you. Done in under 5 minutes.

The app also serves as the backend for a future conversational Claude agent — "who should I meet with this week?" and "schedule golf with Mike Thursday" — so the API layer must be clean and agent-callable from day one.

---

## 2. Decisions Made

| Question | Decision |
|---|---|
| Hosting | Cloud (Vercel + Neon) |
| Phases | Design all, build Phase 0 first, ship fast |
| Stack | Next.js 14 + TypeScript + Tailwind + Prisma + PostgreSQL |
| AI model | claude-sonnet-4-5 |
| Calendar | Yahoo Calendar only (Phase 1) |
| Email sending | Yahoo Mail API (shows in Outlook automatically — same mailbox) |
| Dashboard style | Dark mode card list (Option C) |
| Contact detail | Scrollable profile with tabbed history section |
| Skip behavior | Snooze — contact reappears next frequency window |
| Pause behavior | Permanent queue exclusion until re-enabled; contact and history preserved |
| Agent frontend | Designed for later — API endpoints exposed as Claude tools |

---

## 3. Tech Stack

| Layer | Choice | Reason |
|---|---|---|
| Framework | Next.js 14 (App Router) + TypeScript | Full-stack in one repo, Server Components for fast mobile loads, easy Vercel deploy |
| Styling | Tailwind CSS | Mobile-first, dark theme, fast iteration |
| Database | PostgreSQL via Neon | Serverless, free tier, cloud-hosted, handles 5,000+ records |
| ORM | Prisma | Type-safe queries, clean migrations |
| Deployment | Vercel | Zero-config, preview URLs, global CDN |
| AI | Anthropic SDK (`claude-sonnet-4-5`) | Message drafting (Phase 1), agent frontend (future) |
| Email | Yahoo Mail OAuth 2.0 | Sends from Yahoo; appears in Outlook automatically |
| Calendar | Yahoo Calendar OAuth 2.0 | Read availability (Phase 1) |
| Video | Zoom API | Generate meeting links (Phase 1) |

---

## 4. Project Structure

```
circleup/
├── app/
│   ├── (dashboard)/
│   │   ├── page.tsx              — Due This Week (home)
│   │   ├── contacts/
│   │   │   ├── page.tsx          — All Contacts list
│   │   │   └── [id]/page.tsx     — Contact Detail
│   │   ├── events/page.tsx       — Group Events (Phase 2+)
│   │   └── settings/page.tsx     — Settings + Import
│   ├── api/
│   │   ├── queue/route.ts        — GET weekly queue
│   │   ├── contacts/route.ts     — GET list, POST create
│   │   ├── contacts/[id]/route.ts — GET, PATCH, DELETE
│   │   ├── contacts/[id]/snooze/route.ts
│   │   ├── contacts/[id]/interactions/route.ts
│   │   ├── import/route.ts       — POST file upload + parse
│   │   ├── ai/draft/route.ts     — POST generate Claude draft (Phase 1)
│   │   ├── send/email/route.ts   — POST send via Yahoo Mail (Phase 1)
│   │   ├── send/zoom/route.ts    — POST generate Zoom link (Phase 1)
│   │   └── events/route.ts       — Group events (Phase 2)
│   └── layout.tsx
├── components/
│   ├── queue/QueueCard.tsx
│   ├── contacts/ContactDetail.tsx
│   ├── contacts/ContactForm.tsx
│   ├── interactions/LogInteractionForm.tsx
│   ├── import/ImportFlow.tsx
│   └── ui/                       — shared primitives (Button, Input, Badge)
├── lib/
│   ├── prisma.ts                 — Prisma client singleton
│   ├── queue.ts                  — Queue computation logic
│   ├── import/vcf.ts             — vCard parser
│   ├── import/csv.ts             — CSV parser + field mapper
│   └── ai/draft.ts               — Claude prompt builder (Phase 1)
├── prisma/
│   └── schema.prisma
└── public/
    └── manifest.json             — PWA manifest
```

---

## 5. Data Model

```prisma
model Contact {
  id                String        @id @default(cuid())
  firstName         String
  lastName          String
  phone             String?
  email             String?
  frequency         Frequency     — weekly | biweekly | monthly | quarterly | annual
  interactionTypes  String[]      — preferred channels
  activityTags      String[]      — golf, coffee, simulator, etc.
  notes             String?       — free-form, unlimited
  lastContactDate   DateTime?
  priorityFlag      Boolean       @default(false)
  snoozedUntil      DateTime?     — skip until date; null = not snoozed
  outreachPaused    Boolean       @default(false)  — remove from queue permanently
  spouseId          String?       — bidirectional link to partner contact
  source            ImportSource  — iphone | yahoo | outlook | manual
  status            ContactStatus @default(active)  — active | archived
  createdAt         DateTime      @default(now())
  updatedAt         DateTime      @updatedAt

  interactions      Interaction[]
  spouse            Contact?      @relation("Spouse", fields: [spouseId], references: [id])
  spouseOf          Contact[]     @relation("Spouse")
}

model Interaction {
  id          String          @id @default(cuid())
  contactId   String
  date        DateTime
  type        ActivityType    — phone | text | email | zoom | coffee | meal | walk | hike | golf | simulator | couples_dinner | group_event
  notes       String?
  outcome     String?
  createdAt   DateTime        @default(now())

  contact     Contact         @relation(fields: [contactId], references: [id])
}

model Event {
  id                String            @id @default(cuid())
  title             String
  date              DateTime?
  time              String?
  location          String?
  attendeeIds       String[]
  coupleInviteMode  CoupleInviteMode  @default(one)  — one | both
  status            EventStatus       @default(planning)
  pollLink          String?
  reminderSent      Boolean           @default(false)
  createdAt         DateTime          @default(now())
}

model Message {
  id              String        @id @default(cuid())
  contactId       String
  channel         String        — email | text | zoom
  direction       Direction     @default(outbound)
  content         String
  aiDraftContext  Json?         — prompt context stored for audit
  status          MessageStatus @default(draft)  — draft | approved | sent
  approvedAt      DateTime?
  sentAt          DateTime?
  createdAt       DateTime      @default(now())
}

model User {
  id                   String    @id @default(cuid())
  name                 String
  email                String    @unique
  queueSize            Int       @default(7)
  notificationDay      String    @default("monday")
  notificationTime     String    @default("07:00")
  yahooCalendarToken   String?   — encrypted
  mailToken            String?   — encrypted
  createdAt            DateTime  @default(now())
}
```

---

## 6. Queue Algorithm

A contact appears in the weekly queue when ALL of the following are true:

1. `priorityFlag = true`
2. `outreachPaused = false`
3. `snoozedUntil` is null OR `snoozedUntil` < today
4. Due based on `frequency` + `lastContactDate`:
   - weekly: lastContactDate < 7 days ago (or never)
   - biweekly: < 14 days ago
   - monthly: < 30 days ago
   - quarterly: < 90 days ago
   - annual: < 365 days ago

**Overflow:** If more than `queueSize` contacts are eligible, show the most overdue first (days past due, descending).

**Auto-reset:** When an interaction is logged for a contact, `priorityFlag` clears automatically. The contact leaves the active queue until their next frequency window opens.

**Skip (snooze):** Sets `snoozedUntil = next frequency window date`. Contact disappears from queue until then.

---

## 7. Screens

### Home — Due This Week
- Dark background, card list of 5–10 priority contacts
- Each card: avatar initials, name, days overdue (red if overdue), preferred activity, frequency
- Spouse indicator (💍) on linked contacts
- Search bar (full-text across all contacts, sub-1s)
- Badge count showing total due
- Tap card → Contact Detail

### Contact Detail
- Scrollable profile: avatar, name, frequency, activity tags
- Stats row: days overdue / last contact date / interaction count
- Notes section (free-form)
- Tabbed history section: Recent (last 5) | All interactions
- Spouse link indicator
- Action buttons: **Reach Out** (primary), **Log Interaction**, **Skip This Week**, **Pause Outreach**

### Log Interaction
- Date picker (defaults to today)
- Activity type selector (all 12 types)
- Notes field
- Save → priority flag clears, contact leaves queue

### All Contacts
- Full searchable list
- Filter by frequency category
- Bulk tagging UI for post-import (select multiple → assign frequency + activity tags)
- Paused contacts shown with visual indicator

### Settings
- Queue size (default 7, range 5–10)
- Notification day + time (for Phase 1 weekly digest)
- Connected accounts (Yahoo Calendar, Yahoo Mail — Phase 1)
- Import Contacts button

### Import Contacts
- Source selector: iPhone (.vcf) | Yahoo Mail (.csv) | Outlook (.csv)
- File upload
- Field mapping preview (name, email, phone columns confirmed before import)
- Batch progress indicator (100 records at a time)
- Completion summary: imported / skipped (duplicates) / errors
- Duplicate detection: by email OR phone match

---

## 8. Phase 1 — AI Outreach (design only, built after Phase 0)

### Reach Out Flow
1. User taps "Reach Out" on a contact
2. Selects outreach channel (text, email, Zoom, phone call)
3. **Phone call**: app shows "Call [Name]" button → `tel:` link dials on iPhone
4. **Zoom**: app generates meeting link → emails invite → interaction logged
5. **Email/Text**: Claude drafts the message with full context (see below)
6. Draft shown with: Edit | Regenerate | Approve & Send
7. User taps Approve & Send → sent via Yahoo Mail API → interaction logged → contact leaves queue

### Claude Prompt — Required Fields
Every draft request must include:
- `contact.firstName`, `contact.lastName`
- `contact.notes`
- `contact.activityTags`
- `contact.interactionTypes`
- Last 5 interactions (date, type, notes)
- Days since last contact
- Requested channel
- Current date
- Tone instruction: warm and casual

### Claude Response Format
```json
{
  "message_body": "string",
  "subject_line": "string (email only)",
  "tone_variant": "string (alternative version)"
}
```

### Guardrail
LLM output is always displayed for user review. The `send` function is never called without an explicit `approved_by` value set on the Message record.

---

## 9. Agent Frontend (Future — Phase 3+)

All API endpoints are designed to be callable as Claude tool_use tools. When the agent frontend is built:

- `GET /api/queue` → `get_weekly_queue` tool
- `GET /api/contacts?search=` → `search_contacts` tool
- `POST /api/contacts/[id]/interactions` → `log_interaction` tool
- `POST /api/ai/draft` → `draft_message` tool
- `POST /api/send/email` → `send_email` tool (with approval gate)

This enables natural language like: "Who should I reach out to this week?" or "Schedule a golf round with Mike next Thursday."

---

## 10. Non-Functional Requirements

| Category | Requirement |
|---|---|
| Performance | Dashboard load < 2s on mobile LTE |
| Search | Sub-1s full-text across 5,000 records |
| Security | API tokens AES-256 encrypted at rest; API key server-side only |
| Privacy | Zero analytics SDKs; no ad tracking |
| Approval gate | Zero auto-sent messages; explicit user tap required |
| Offline | Dashboard readable offline via service worker cache |
| Responsiveness | Full functionality at 375px (iPhone Safari) and 1440px (Windows Chrome) |
| PWA | Installable on iPhone home screen without App Store |

---

## 11. Phase 0 Acceptance Criteria

- [ ] Import 500+ contacts from .vcf or .csv with field mapping preview
- [ ] Weekly queue shows correct 5–10 priority contacts based on flags + frequency
- [ ] Search returns results in < 1 second across 5,000 records
- [ ] Priority flag auto-clears when interaction is logged
- [ ] Skip sets snoozed_until correctly; contact reappears next window
- [ ] Pause removes contact from queue; history and record preserved
- [ ] Spouse linking is bidirectional
- [ ] UI renders cleanly at 375px and 1440px
- [ ] All data persists across browser sessions
- [ ] No more than 3 primary actions visible on any screen

---

*End of spec — CircleUp Design Doc v1.0 | 2026-04-05*
