# TAKT MVP — Full Technical Specification

**Version:** 1.0
**Stack:** React + TypeScript + shadcn/ui · Node.js + Express + TypeScript · Prisma + PostgreSQL
**Scope:** Internal/product validation MVP, desktop-first (min 1280px)

---

## Table of Contents

1. [Final MVP Decisions](#1-final-mvp-decisions)
2. [System Architecture](#2-system-architecture)
3. [Domain Model](#3-domain-model)
4. [Key Product Decisions](#4-key-product-decisions)
5. [Backend API Spec](#5-backend-api-spec)
6. [Database Schema](#6-database-schema)
7. [Backend Contract — DTOs](#7-backend-contract--dtos)
8. [Event Query Design](#8-event-query-design)
9. [Frontend Information Architecture](#9-frontend-information-architecture)
10. [View-by-View Frontend Spec](#10-view-by-view-frontend-spec)
11. [Frontend Component Spec](#11-frontend-component-spec)
12. [Frontend Data Transformations](#12-frontend-data-transformations)
13. [Frontend State Shape](#13-frontend-state-shape)
14. [Validation & Business Rules](#14-validation--business-rules)
15. [Technical Risks & Simplifications](#15-technical-risks--simplifications)
16. [Implementation Plan](#16-implementation-plan)
17. [Engineering Task Breakdown](#17-engineering-task-breakdown)
18. [Folder Structure](#18-folder-structure)
19. [MVP Non-Goals](#19-mvp-non-goals)
20. [Developer Notes](#20-developer-notes)
21. [Open Questions](#21-open-questions)

---

## 1. Final MVP Decisions

All items below are final. No further clarification needed before engineering begins.

### Auth
- **AUTH-1.** Email + password login. JWT access token (15 min, stored in memory), refresh token (7 days, `HttpOnly` cookie).
- **AUTH-2.** All `/api/v1` routes require authentication. 401 on missing/expired token.
- **AUTH-3.** Single flat role — any authenticated user has full CRUD access to all projects.

### Projects
- **PROJECT-1.** Project timezone is required on creation. UI default: `"America/New_York"`. All datetimes stored as UTC; all display uses project timezone.
- **PROJECT-2.** `workingDays` is stored as `int[]` but never validated against for MVP. Display metadata only.

### Locations
- **LOCATION-1.** Max tree depth: 3 levels. Enforced in service layer (400), not DB.
- **LOCATION-2.** Deleting a location that has events returns 409 with `eventCount` in the error payload.
- **LOCATION-3.** `fullPath` is computed on every read by walking the parent chain. Not stored.
- **LOCATION-4.** `parentLocationId` is not patchable after creation in MVP.

### Takt Periods
- **TAKT-1.** Periods are manually created by the user. No auto-generate endpoint in MVP. The Setup UI has an "Add Next" button that pre-fills sequential dates as a convenience.
- **TAKT-2.** Overlapping periods: warn in API response body (`warning: "OVERLAPPING_PERIODS"`), do not block.
- **TAKT-3.** Auto-assign `taktPeriodId` on event write: first period (by `sequenceNo`) where `startDate ≤ event.startDate ≤ endDate`. If no match, `taktPeriodId = null`. API always returns `meta.taktPeriodResolved: boolean`.

### Events
- **EVENT-1.** Quick create minimum: `title` + `startDatetime` + `endDatetime`. All else optional.
- **EVENT-2.** Events without `locationId` or `taktPeriodId` are visible in Day/Week/Month, invisible in TAKT view. A notice bar shows the count.
- **EVENT-3.** `status = "Blocked"` requires non-empty `blockerReason`. Hard rule at API (Zod + DB CHECK) and FE form level.
- **EVENT-4.** Hard delete. FE shows confirmation dialog. No soft delete.
- **EVENT-5.** `eventType = "Milestone"`: `endDatetime` is normalized to equal `startDatetime` by the backend. FE hides the end time field.
- **EVENT-6.** `isAllDay = true`: FE sends `"YYYY-MM-DD"` date string without time. Backend normalizes to `T00:00:00` / `T23:59:59` in project timezone, stores as UTC.

### Views
- **VIEW-1.** Week view: always Monday–Sunday.
- **VIEW-2.** Month view: 6-row grid. Query range covers the full visible grid including adjacent-month days.
- **VIEW-3.** TAKT view: all takt periods loaded at once (no pagination). Horizontal scroll handles overflow. Flag as performance risk for 52+ periods.
- **VIEW-4.** Day/Week display range: 06:00–20:00. Events outside this range shown in collapsible "earlier/later" sections.

### Filters
- **FILTER-1.** All filters combine with AND logic.
- **FILTER-2.** Selecting a location includes all descendants. Descendant resolution is client-side.
- **FILTER-3.** Filter state persisted in URL query params (shareable, refresh-safe).
- **FILTER-4.** Filter panel collapsed by default. Active filter count badge shown on toggle button.

### State
- **STATE-1.** `selectedProjectId` and `currentView` persisted to localStorage. `currentDate` always restores to `new Date()`.
- **STATE-2.** URL is the source of truth for view, date, and filters. Zustand syncs from URL on mount.

---

## 2. System Architecture

```
Browser (React SPA)
    │  HTTPS REST/JSON
    ▼
Express API Server (Node.js + TypeScript)
    │
    ▼
Prisma ORM
    │
    ▼
PostgreSQL 15+
```

### Stack

| Layer | Choice | Rationale |
|---|---|---|
| Frontend | React 18 + TypeScript + Vite | Fast DX, standard ecosystem |
| Styling | Tailwind CSS + shadcn/ui | Rapid UI, composable primitives |
| Server state | TanStack Query v5 | Caching, mutation lifecycle |
| UI state | Zustand | Lightweight, no boilerplate |
| Forms | React Hook Form + Zod | Type-safe, fast |
| Dates | date-fns + date-fns-tz | Tree-shakeable, timezone-correct |
| Backend | Node.js + Express + TypeScript | Pragmatic, well-documented |
| ORM | Prisma | Type-safe, great migration DX |
| Database | PostgreSQL 15 | Reliable, strong Prisma support |
| Auth | JWT + bcryptjs | Simple, stateless |
| Monorepo | pnpm workspaces | Shared types between FE and BE |

### Calendar Rendering

**Custom grid — not FullCalendar.**

1. TAKT view cannot be modeled in any off-the-shelf calendar library.
2. Two rendering systems creates inconsistency.
3. Custom Day/Week/Month for a scheduling product is ~2 weeks work but gives full control.

All four views share `EventChip` and the same `CalendarEvent` data type.

---

## 3. Domain Model

### User
| Field | Type | Required |
|---|---|---|
| userId | UUID | YES |
| email | text | YES — unique |
| name | text | YES |
| passwordHash | text | YES |
| createdAt | timestamptz | YES |

### Project
| Field | Type | Required | Notes |
|---|---|---|---|
| projectId | UUID | YES | |
| projectName | text | YES | 1–200 chars |
| startDate | date | YES | |
| targetEndDate | date | NO | must be > startDate |
| timezone | text | YES | IANA string |
| workingDays | int[] | NO | default [1,2,3,4,5] |
| defaultTaktUnit | text | NO | 'day'/'week'/'2week'/'month' |
| isActive | boolean | YES | default true |
| createdBy | UUID | YES | FK → User |

### Location
| Field | Type | Required | Notes |
|---|---|---|---|
| locationId | UUID | YES | |
| projectId | UUID | YES | FK → Project |
| parentLocationId | UUID | NO | self-ref FK |
| locationName | text | YES | |
| locationType | text | NO | free text e.g. "Floor" |
| sequenceOrder | int | YES | default 0 |
| isActive | boolean | YES | default true |
| fullPath | computed | — | "Tower A / Floor 1" |
| depth | computed | — | 0 = root |

Constraints: max depth 3, no circular refs, cannot delete if events reference it.

### Trade
| Field | Type | Required | Notes |
|---|---|---|---|
| tradeId | UUID | YES | |
| projectId | UUID | YES | scoped per project |
| tradeName | text | YES | unique within project |
| color | text | YES | hex `#RRGGBB` |

### Team
| Field | Type | Required | Notes |
|---|---|---|---|
| teamId | UUID | YES | |
| projectId | UUID | YES | |
| tradeId | UUID | YES | FK → Trade |
| teamName | text | YES | unique within project |
| subcontractorName | text | NO | |

### TaktPeriod
| Field | Type | Required | Notes |
|---|---|---|---|
| taktPeriodId | UUID | YES | |
| projectId | UUID | YES | |
| label | text | YES | "T1", "Week 3" |
| startDate | date | YES | |
| endDate | date | YES | > startDate |
| sequenceNo | int | YES | unique within project |

### Event
| Field | Type | Required | Notes |
|---|---|---|---|
| eventId | UUID | YES | |
| projectId | UUID | YES | |
| title | text | YES | 1–200 chars |
| description | text | NO | |
| eventType | enum | YES | Task/Milestone/Inspection/Blocker |
| status | enum | YES | Planned/Ready/InProgress/Done/Delayed/Blocked |
| startDatetime | timestamptz | YES | UTC |
| endDatetime | timestamptz | YES | UTC, ≥ startDatetime |
| isAllDay | boolean | YES | default false |
| locationId | UUID | NO | FK → Location |
| taktPeriodId | UUID | NO | auto-resolved on write |
| tradeId | UUID | NO | FK → Trade |
| teamId | UUID | NO | FK → Team, must match tradeId |
| blockerReason | text | NO | required when status = Blocked |
| notes | text | NO | |
| createdBy | UUID | YES | |

Deferred from MVP: `assigneeIds`, `priority` (schema has them; no UI).

---

## 4. Key Product Decisions

**One event = one location.** Multi-location events break the TAKT grid row model. If work spans locations, create separate events per location — this is standard TAKT practice.

**Quick create minimum fields: title + start + end.** Trade and location are optional. Managers schedule fast; details added via the side panel.

**Month view: chips only, max 3 + overflow.** Month is for macro density view. No time slots. "+N more" link opens a day popover.

**TaktPeriod stored, not derived.** Stored explicitly; auto-assigned on event write from `startDatetime`. Re-assigned on save if `startDatetime` changes and `taktPeriodId` is not explicitly overridden in the patch body.

**Blocked status vs blockerReason.** `status = "Blocked"` is the state; `blockerReason` is required free-text when blocked. `eventType = "Blocker"` is a separate concept — a standalone blocker artifact (permit hold, material delay) placed in the schedule.

**No status transition machine in MVP.** Any status → any status. Construction schedules are chaotic; enforcing order creates friction. Add guardrails post-MVP based on user feedback.

---

## 5. Backend API Spec

**Base path:** `/api/v1`
**Auth:** `Authorization: Bearer <accessToken>` on all routes except `/auth/*`

**Success response format:**
```json
{ "data": { ... }, "meta": { ... } }
{ "data": [...], "meta": { "total": 42 } }
```

**Error response format:**
```json
{ "error": { "code": "VALIDATION_ERROR", "message": "...", "details": { "field": ["msg"] } } }
```

**Standard error codes:**

| HTTP | Code | Meaning |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Invalid input; `details` has field-level messages |
| 401 | `UNAUTHORIZED` | Missing or expired token |
| 404 | `NOT_FOUND` | Entity not found |
| 409 | `CONFLICT` | Business rule conflict |

### Auth
```
POST /auth/login      — email + password → access token + sets refresh cookie
POST /auth/refresh    — reads refresh cookie → new access token
POST /auth/logout     — clears refresh cookie
```

### Projects
```
GET    /projects
POST   /projects
GET    /projects/:projectId
PATCH  /projects/:projectId
```

### Locations
```
GET    /projects/:projectId/locations
POST   /projects/:projectId/locations
PATCH  /projects/:projectId/locations/:locationId
DELETE /projects/:projectId/locations/:locationId  — 409 if events exist
```

### Trades
```
GET    /projects/:projectId/trades
POST   /projects/:projectId/trades
PATCH  /projects/:projectId/trades/:tradeId
DELETE /projects/:projectId/trades/:tradeId        — 409 if events/teams reference it
```

### Teams
```
GET    /projects/:projectId/teams               — ?tradeId= optional filter
POST   /projects/:projectId/teams
PATCH  /projects/:projectId/teams/:teamId
DELETE /projects/:projectId/teams/:teamId
```

### Takt Periods
```
GET    /projects/:projectId/takt-periods        — ordered by sequenceNo
POST   /projects/:projectId/takt-periods        — warns on overlap
PATCH  /projects/:projectId/takt-periods/:taktPeriodId
DELETE /projects/:projectId/takt-periods/:taktPeriodId  — nulls orphaned event taktPeriodIds
```

### Events
```
GET    /projects/:projectId/events              — primary calendar query
POST   /projects/:projectId/events              — auto-resolves taktPeriodId
GET    /projects/:projectId/events/:eventId
PATCH  /projects/:projectId/events/:eventId     — re-resolves taktPeriodId if startDatetime changes
DELETE /projects/:projectId/events/:eventId     — hard delete, 204
```

---

## 6. Database Schema

```sql
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

-- USERS
CREATE TABLE users (
  user_id       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email         TEXT NOT NULL UNIQUE,
  name          TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- PROJECTS
CREATE TABLE projects (
  project_id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_name      TEXT NOT NULL CHECK (length(trim(project_name)) > 0),
  start_date        DATE NOT NULL,
  target_end_date   DATE,
  timezone          TEXT NOT NULL DEFAULT 'America/New_York',
  working_days      INTEGER[] NOT NULL DEFAULT ARRAY[1,2,3,4,5],
  default_takt_unit TEXT NOT NULL DEFAULT 'week'
                    CHECK (default_takt_unit IN ('day','week','2week','month')),
  is_active         BOOLEAN NOT NULL DEFAULT TRUE,
  created_by        UUID NOT NULL REFERENCES users(user_id),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT target_after_start CHECK (target_end_date IS NULL OR target_end_date > start_date)
);
CREATE TRIGGER trg_projects_updated_at BEFORE UPDATE ON projects
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- LOCATIONS (self-referencing tree)
CREATE TABLE locations (
  location_id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id         UUID NOT NULL REFERENCES projects(project_id) ON DELETE CASCADE,
  parent_location_id UUID REFERENCES locations(location_id) ON DELETE RESTRICT,
  location_name      TEXT NOT NULL CHECK (length(trim(location_name)) > 0),
  location_type      TEXT,
  sequence_order     INTEGER NOT NULL DEFAULT 0,
  is_active          BOOLEAN NOT NULL DEFAULT TRUE,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_locations_project     ON locations(project_id);
CREATE INDEX idx_locations_parent      ON locations(parent_location_id);
CREATE INDEX idx_locations_project_seq ON locations(project_id, sequence_order);
CREATE TRIGGER trg_locations_updated_at BEFORE UPDATE ON locations
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- TRADES
CREATE TABLE trades (
  trade_id    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id  UUID NOT NULL REFERENCES projects(project_id) ON DELETE CASCADE,
  trade_name  TEXT NOT NULL CHECK (length(trim(trade_name)) > 0),
  color       TEXT NOT NULL CHECK (color ~ '^#[0-9A-Fa-f]{6}$'),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (project_id, trade_name)
);
CREATE INDEX idx_trades_project ON trades(project_id);

-- TEAMS
CREATE TABLE teams (
  team_id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id         UUID NOT NULL REFERENCES projects(project_id) ON DELETE CASCADE,
  trade_id           UUID NOT NULL REFERENCES trades(trade_id) ON DELETE RESTRICT,
  team_name          TEXT NOT NULL CHECK (length(trim(team_name)) > 0),
  subcontractor_name TEXT,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (project_id, team_name)
);
CREATE INDEX idx_teams_project ON teams(project_id);
CREATE INDEX idx_teams_trade   ON teams(trade_id);

-- TAKT PERIODS
CREATE TABLE takt_periods (
  takt_period_id  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id      UUID NOT NULL REFERENCES projects(project_id) ON DELETE CASCADE,
  label           TEXT NOT NULL,
  start_date      DATE NOT NULL,
  end_date        DATE NOT NULL,
  sequence_no     INTEGER NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT period_dates_valid CHECK (end_date > start_date),
  UNIQUE (project_id, sequence_no),
  UNIQUE (project_id, label)
);
CREATE INDEX idx_takt_project     ON takt_periods(project_id);
CREATE INDEX idx_takt_project_seq ON takt_periods(project_id, sequence_no);
CREATE INDEX idx_takt_dates       ON takt_periods(project_id, start_date, end_date);

-- EVENTS
CREATE TABLE events (
  event_id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id      UUID NOT NULL REFERENCES projects(project_id) ON DELETE CASCADE,
  title           TEXT NOT NULL CHECK (length(trim(title)) > 0),
  description     TEXT,
  event_type      TEXT NOT NULL DEFAULT 'Task'
                  CHECK (event_type IN ('Task','Milestone','Inspection','Blocker')),
  status          TEXT NOT NULL DEFAULT 'Planned'
                  CHECK (status IN ('Planned','Ready','InProgress','Done','Delayed','Blocked')),
  start_datetime  TIMESTAMPTZ NOT NULL,
  end_datetime    TIMESTAMPTZ NOT NULL,
  is_all_day      BOOLEAN NOT NULL DEFAULT FALSE,
  location_id     UUID REFERENCES locations(location_id)       ON DELETE SET NULL,
  takt_period_id  UUID REFERENCES takt_periods(takt_period_id) ON DELETE SET NULL,
  trade_id        UUID REFERENCES trades(trade_id)             ON DELETE SET NULL,
  team_id         UUID REFERENCES teams(team_id)               ON DELETE SET NULL,
  blocker_reason  TEXT,
  notes           TEXT,
  created_by      UUID NOT NULL REFERENCES users(user_id),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT event_times_valid CHECK (end_datetime >= start_datetime),
  CONSTRAINT blocker_reason_required CHECK (
    status != 'Blocked'
    OR (blocker_reason IS NOT NULL AND length(trim(blocker_reason)) > 0)
  )
);
CREATE INDEX idx_events_project        ON events(project_id);
CREATE INDEX idx_events_project_dates  ON events(project_id, start_datetime, end_datetime);
CREATE INDEX idx_events_location       ON events(location_id);
CREATE INDEX idx_events_takt_period    ON events(takt_period_id);
CREATE INDEX idx_events_trade          ON events(trade_id);
CREATE INDEX idx_events_project_status ON events(project_id, status);
CREATE TRIGGER trg_events_updated_at BEFORE UPDATE ON events
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- REFRESH TOKENS
CREATE TABLE refresh_tokens (
  token_id   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_refresh_tokens_user ON refresh_tokens(user_id);
```

---

## 7. Backend Contract — DTOs

### Conventions
- All JSON: `camelCase`
- Date-only fields: `"YYYY-MM-DD"`
- Datetime fields: ISO 8601 UTC `"2025-06-01T08:00:00.000Z"`
- Optional fields: omit from request (do not send `null`); returned as `null` in response

### Create Project
```typescript
// Request
{
  projectName:      string          // required, 1–200 chars
  startDate:        string          // required, "YYYY-MM-DD"
  targetEndDate?:   string          // optional
  timezone:         string          // required, IANA
  workingDays?:     number[]        // optional, default [1,2,3,4,5]
  defaultTaktUnit?: 'week'|'2week'|'month'
}

// Response — data: Project
{
  projectId, projectName, startDate, targetEndDate, timezone,
  workingDays, defaultTaktUnit, isActive, createdBy, createdAt, updatedAt
}
```

### Create Location
```typescript
// Request
{
  locationName:      string    // required
  parentLocationId?: string    // optional UUID
  locationType?:     string    // optional free text
  sequenceOrder?:    number    // optional, default 0
}

// Response — data: Location (includes computed fullPath and depth)
```

### List Locations
```typescript
// Response — data: Location[]  (flat array; client builds tree)
// Each location includes: fullPath (computed), depth (computed)
```

### Create Event
```typescript
// Request
{
  title:          string      // required
  startDatetime:  string      // required, UTC ISO
  endDatetime:    string      // required, UTC ISO
  eventType:      EventType   // required, default 'Task'
  status:         EventStatus // required, default 'Planned'
  isAllDay?:      boolean
  locationId?:    string
  tradeId?:       string
  teamId?:        string
  taktPeriodId?:  string      // optional; if omitted, auto-resolved
  description?:   string
  blockerReason?: string      // required when status = 'Blocked'
  notes?:         string
}

// Response
{
  data: CalendarEvent,         // full event with resolved relations
  meta: { taktPeriodResolved: boolean }
}
```

### Update Event
```typescript
// Request — all fields optional (partial patch)
// Same fields as Create Event, all optional
// If startDatetime changes and taktPeriodId is NOT in the patch body → re-auto-resolve
// If taktPeriodId IS in the patch body (even null) → skip auto-resolution

// Response — same as Create Event
```

### CalendarEvent (response shape for all event endpoints)
```typescript
{
  eventId:       string
  projectId:     string
  title:         string
  description:   string | null
  eventType:     EventType
  status:        EventStatus
  startDatetime: string          // UTC ISO
  endDatetime:   string          // UTC ISO
  isAllDay:      boolean
  locationId:    string | null
  taktPeriodId:  string | null
  tradeId:       string | null
  teamId:        string | null
  blockerReason: string | null
  notes:         string | null
  createdBy:     string
  createdAt:     string
  updatedAt:     string
  // Resolved relations — denormalized for client convenience
  location:   { locationId: string; locationName: string; fullPath: string } | null
  trade:      { tradeId: string; tradeName: string; color: string } | null
  team:       { teamId: string; teamName: string } | null
  taktPeriod: { taktPeriodId: string; label: string; sequenceNo: number } | null
}
```

---

## 8. Event Query Design

**Endpoint:** `GET /api/v1/projects/:projectId/events`

### Query Parameters

| Param | Format | Required | Notes |
|---|---|---|---|
| `startDate` | `YYYY-MM-DD` | YES | overlap filter lower bound |
| `endDate` | `YYYY-MM-DD` | YES | overlap filter upper bound |
| `locationIds` | comma-separated UUIDs | NO | client pre-expands to descendants |
| `tradeIds` | comma-separated UUIDs | NO | |
| `teamIds` | comma-separated UUIDs | NO | |
| `statuses` | comma-separated enum values | NO | e.g. `Planned,Blocked` |
| `eventTypes` | comma-separated enum values | NO | e.g. `Task,Milestone` |
| `hasTaktPeriod` | `true` | NO | TAKT view — exclude events with null taktPeriodId |

**Overlap SQL:**
```sql
WHERE start_datetime::date <= $endDate AND end_datetime::date >= $startDate
```

**Response meta:**
```typescript
{ total: number, unassignedCount: number }
// unassignedCount = events where locationId IS NULL OR taktPeriodId IS NULL
// Computed server-side regardless of hasTaktPeriod filter
```

### Per-view query construction

**Day view:**
```
?startDate=2025-06-03&endDate=2025-06-03
```

**Week view:**
```
?startDate=2025-06-02&endDate=2025-06-08
// startDate = startOfWeek(date, { weekStartsOn: 1 })
// endDate   = endOfWeek(date, { weekStartsOn: 1 })
```

**Month view:**
```
?startDate=2025-05-26&endDate=2025-07-06
// startDate = startOfWeek(startOfMonth(date), { weekStartsOn: 1 })
// endDate   = endOfWeek(endOfMonth(date), { weekStartsOn: 1 })
// Covers full visible 6-row grid including adjacent-month days
```

**TAKT view:**
```
?startDate=2025-06-02&endDate=2025-07-25&hasTaktPeriod=true
// startDate = taktPeriods[0].startDate
// endDate   = taktPeriods[N-1].endDate
```

**With filters appended:**
```
&tradeIds=uuid1,uuid2&statuses=Planned,InProgress&locationIds=uuid3,uuid4,uuid5
// locationIds includes parent + all descendants (expanded client-side)
```

---

## 9. Frontend Information Architecture

### Routes

| Route | Page | Notes |
|---|---|---|
| `/` | → redirect to `/projects` | |
| `/login` | LoginPage | Public |
| `/projects` | ProjectListPage | |
| `/projects/:projectId/setup` | ProjectSetupPage | Tabs: Locations, Trades, Teams, TAKT Periods |
| `/projects/:projectId/calendar` | CalendarPage | Main view |
| `/projects/:projectId/calendar?view=takt&date=2025-06-02&statuses=Blocked` | CalendarPage | Shareable filtered URL |

### URL state (CalendarPage)

| Param | Values |
|---|---|
| `view` | `day` / `week` / `month` / `takt` |
| `date` | `YYYY-MM-DD` anchor date |
| `statuses` | comma-separated |
| `tradeIds` | comma-separated |
| `teamIds` | comma-separated |
| `locationIds` | comma-separated |

---

## 10. View-by-View Frontend Spec

### Day View
- **Layout:** Time labels column (06:00–20:00) + single day column. Events positioned absolutely by start/end time.
- **Hour height:** 60px. Event height = `max(24, durationMinutes / 60 * 60)`.
- **Overlap:** Equal-width column split.
- **All-day row:** above the time grid.
- **Click empty slot:** QuickCreateModal, time rounded to nearest 30 min.
- **Loading state:** Shimmer placeholder event blocks.
- **Empty state:** "No events for [date]" + Create button.

### Week View
- **Layout:** 7 day columns (Mon–Sun). Shared time grid with Day view.
- **Today column:** highlighted header.
- **Multi-day events:** show in start day with `→` suffix. Full spanning bars deferred.
- **Click cell:** QuickCreateModal with day + time pre-filled.

### Month View
- **Layout:** 6×7 day grid. Adjacent-month days dimmed.
- **Chips:** max 3 per cell. Sorted: Milestones first, then by startDatetime.
- **Chip content:** trade color bar (3px left border) + title truncated.
- **"+N more":** opens `DayOverflowPopover` with full day list.
- **Click day cell (not chip):** QuickCreateModal, `isAllDay = true`.
- **Loading state:** Shimmer chip placeholders (2–3 per cell).

### TAKT View
- **Layout:** CSS Grid. Sticky left column (location names), sticky header row (period labels). Horizontal + vertical scroll.
- **Rows:** flat sorted location list. Depth-based indentation. Parent rows have collapse/expand toggle.
- **Columns:** one per takt period.
- **Current period:** highlighted column header (today falls in period's date range).
- **Cell overflow:** max 3 chips + "+N more".
- **Notice bar:** "X events not shown — missing location or TAKT period assignment."
- **Click empty cell:** QuickCreateModal pre-filled with `locationId` (row) + `taktPeriodId` (column), `startDatetime` = `period.startDate T08:00`.
- **Empty — no periods:** banner: "Set up TAKT periods first."
- **Empty — no locations:** banner: "No active locations. Add locations in setup."

---

## 11. Frontend Component Spec

### Layout
- **`AppLayout`** — shell with nav bar, auth guard, `<Outlet />`
- **`ProjectSelector`** — top nav dropdown. Writes to Zustand + localStorage.

### Setup Pages
- **`LocationTreeEditor`** — nested list CRUD. Add, edit inline, reorder (up/down buttons), activate/deactivate.
- **`TradesManager`** — list with color swatch. Create with hex color picker (12 presets + custom input). Edit, delete.
- **`TeamsManager`** — list grouped by trade. Create with trade selector. Edit, delete.
- **`TaktPeriodsManager`** — ordered list. "Add Next Period" pre-fills `startDate = prev.endDate + 1`, `label = T{N+1}`.

### Calendar Shell
- **`CalendarPage`** — composes header + active view + side panel + quick create modal.
- **`CalendarHeader`** — filter toggle (with badge), date navigator, view switcher.
- **`ViewSwitcher`** — Day/Week/Month/TAKT shadcn `<Tabs>`.
- **`DateNavigator`** — ← Today → with adaptive label per view.

### Filters
- **`FilterPanel`** — collapsible left sidebar. All filter controls. "Clear all" button.
- **`LocationFilter`** — tree checkbox list. Checking a parent checks all descendants.
- **`MultiSelectFilter`** — reusable checkbox list. Used for trades, teams, statuses, event types.

### Shared
- **`EventChip`** — renders one event in any view.
  - Props: `event`, `variant: 'compact' | 'block'`, `tradeColor`, `onClick`, `style?`
  - `compact`: 1-line, left color border, title, status dot. Used in Month + TAKT cells.
  - `block`: 2-line, left color border, title + time. Used in Day/Week time grid (absolutely positioned).
  - `Milestone`: diamond icon chip.
  - `Blocked`: red left border regardless of trade color.

### Views
- **`MonthView`** — 6×7 grid. Uses `useEventsByDay`.
- **`MonthCell`** — single day cell. Max 3 chips + overflow link.
- **`DayOverflowPopover`** — "+N more" popover listing all events for that day.
- **`TimeGrid`** — shared by Day and Week. Props: `columns[]`, `hourHeight`, `startHour`, `endHour`.
- **`TimeGridColumn`** — single day column. Runs overlap algorithm. Renders positioned `EventChip` blocks.
- **`AllDayRow`** — all-day events row above time grid.
- **`TaktView`** — TAKT matrix. Manages `collapsed` state. Uses `buildTaktMatrix` + `flattenLocationTree`.
- **`TaktCell`** — single cell. Stacked chips, overflow badge. Click to quick-create.

### Event Panels
- **`QuickCreateModal`** — shadcn `<Dialog>`. Fields: title (autofocus), start datetime, end datetime. "Create" closes + opens side panel. Pre-fills from `quickCreateContext`.
- **`EventSidePanel`** — fixed right panel (not a Sheet, does not push layout). Title, status badge, type badge, metadata rows, status control, blocker reason (conditional), notes, delete action.
- **`EventStatusControl`** — shadcn `<Select>` for status. Reveals `blockerReason` `<Textarea>` when "Blocked" selected. Has explicit Confirm button — does not auto-save on blur.

---

## 12. Frontend Data Transformations

### Day/Week — PositionedEvent

```typescript
const HOUR_HEIGHT   = 60   // px per hour
const GRID_START_HR = 6    // 06:00

function toPositioned(event: CalendarEvent): PositionedEvent {
  const start = new Date(event.startDatetime)
  const end   = new Date(event.endDatetime)
  const startMins    = start.getHours() * 60 + start.getMinutes() - GRID_START_HR * 60
  const durationMins = (end.getTime() - start.getTime()) / 60000
  return {
    event,
    dayIndex:     0,
    top:          Math.max(0, (startMins / 60) * HOUR_HEIGHT),
    height:       Math.max(24, (durationMins / 60) * HOUR_HEIGHT),
    columnIndex:  0,
    totalColumns: 1,
  }
}

// Run per-day — do NOT run on the full event array across days
function assignOverlapColumns(dayEvents: CalendarEvent[]): PositionedEvent[] {
  const sorted = [...dayEvents].sort((a, b) =>
    new Date(a.startDatetime).getTime() - new Date(b.startDatetime).getTime()
  )
  const columns: PositionedEvent[][] = []
  const result = sorted.map(e => toPositioned(e))

  for (const ev of result) {
    let placed = false
    for (let i = 0; i < columns.length; i++) {
      const last = columns[i].at(-1)!
      if (new Date(ev.event.startDatetime) >= new Date(last.event.endDatetime)) {
        columns[i].push(ev)
        ev.columnIndex = i
        placed = true
        break
      }
    }
    if (!placed) { ev.columnIndex = columns.length; columns.push([ev]) }
  }

  const totalCols = columns.length
  result.forEach(ev => { ev.totalColumns = totalCols })
  return result
}
```

### Month view — EventsByDay

```typescript
// key: "YYYY-MM-DD" in project timezone
type EventsByDay = Record<string, CalendarEvent[]>

function groupByDay(events: CalendarEvent[], timezone: string): EventsByDay {
  const result: EventsByDay = {}
  for (const event of events) {
    const key = formatInTimeZone(new Date(event.startDatetime), timezone, 'yyyy-MM-dd')
    if (!result[key]) result[key] = []
    result[key].push(event)
  }
  for (const key of Object.keys(result)) {
    result[key].sort((a, b) => {
      // Milestones first, then by startDatetime
      if (a.eventType === 'Milestone' && b.eventType !== 'Milestone') return -1
      if (b.eventType === 'Milestone' && a.eventType !== 'Milestone') return 1
      return new Date(a.startDatetime).getTime() - new Date(b.startDatetime).getTime()
    })
  }
  return result
}
```

### TAKT view — TaktMatrix

```typescript
type TaktMatrix = Map<string, Map<string, CalendarEvent[]>>
// Outer key: locationId  Inner key: taktPeriodId

function buildTaktMatrix(
  events:        CalendarEvent[],
  locationIds:   string[],
  taktPeriodIds: string[]
): TaktMatrix {
  const matrix: TaktMatrix = new Map()
  for (const locId of locationIds) {
    const row = new Map<string, CalendarEvent[]>()
    for (const pId of taktPeriodIds) row.set(pId, [])
    matrix.set(locId, row)
  }
  for (const event of events) {
    if (!event.locationId || !event.taktPeriodId) continue
    matrix.get(event.locationId)?.get(event.taktPeriodId)?.push(event)
  }
  return matrix
}
```

### Location tree flattening

```typescript
// Returns depth-annotated flat list for TAKT rows and filter tree.
// collapsed: Set of locationIds whose children are hidden.
function flattenLocationTree(
  locations: Location[],
  collapsed: Set<string> = new Set(),
  parentId:  string | null = null,
  depth:     number = 0
): FlatLocation[] {
  return locations
    .filter(l => l.parentLocationId === parentId)
    .sort((a, b) => a.sequenceOrder - b.sequenceOrder)
    .flatMap(loc => {
      const isParent = locations.some(l => l.parentLocationId === loc.locationId)
      const flat: FlatLocation = { ...loc, depth, isParent, isExpanded: !collapsed.has(loc.locationId) }
      if (isParent && collapsed.has(loc.locationId)) return [flat]
      return [flat, ...flattenLocationTree(locations, collapsed, loc.locationId, depth + 1)]
    })
}
```

### Location filter — descendant expansion

```typescript
// Expand selected IDs to include all descendants before sending to API
function resolveLocationFilter(selectedIds: string[], allLocations: Location[]): string[] {
  const result = new Set<string>(selectedIds)
  function addDescendants(parentId: string) {
    allLocations
      .filter(l => l.parentLocationId === parentId)
      .forEach(l => { result.add(l.locationId); addDescendants(l.locationId) })
  }
  selectedIds.forEach(addDescendants)
  return Array.from(result)
}
```

### Event side panel

All relation data is denormalized in the event API response (`event.location`, `event.trade`, `event.team`, `event.taktPeriod`). No secondary lookups needed.

- Format `startDatetime`/`endDatetime` using `date-fns-tz` with `project.timezone`.
- Show `blockerReason` section only when `status === "Blocked"`.
- Status control reveals `blockerReason` textarea when "Blocked" is selected; does not save until explicit confirm.

---

## 13. Frontend State Shape

```typescript
// Zustand store — calendarStore.ts

interface CalendarState {
  selectedProjectId:  string | null          // persisted: localStorage
  currentView:        CalendarView           // persisted: localStorage
  currentDate:        Date                   // NOT persisted — always today on load
  filters: EventFilters
  isFilterPanelOpen:  boolean
  selectedEventId:    string | null          // drives EventSidePanel
  quickCreateContext: QuickCreateContext | null
}

type CalendarView = 'day' | 'week' | 'month' | 'takt'

interface EventFilters {
  locationIds: string[]
  tradeIds:    string[]
  teamIds:     string[]
  statuses:    EventStatus[]
  eventTypes:  EventType[]
}

interface QuickCreateContext {
  startDatetime: string     // UTC ISO
  endDatetime:   string     // UTC ISO
  locationId?:   string
  taktPeriodId?: string
}

// Actions
selectProject(id: string): void
setView(view: CalendarView): void
setDate(date: Date): void
navigateDate(direction: 'prev' | 'next' | 'today'): void
setFilters(patch: Partial<EventFilters>): void
clearFilters(): void
toggleFilterPanel(): void
openEventPanel(eventId: string): void
closeEventPanel(): void
openQuickCreate(context: QuickCreateContext): void
closeQuickCreate(): void
```

**Derived: date range** (computed per view, not stored):
```typescript
function getCalendarDateRange(view: CalendarView, date: Date) {
  switch (view) {
    case 'day':   return { start: date, end: date }
    case 'week':  return { start: startOfWeek(date, {weekStartsOn:1}), end: endOfWeek(date, {weekStartsOn:1}) }
    case 'month': return { start: startOfWeek(startOfMonth(date), {weekStartsOn:1}), end: endOfWeek(endOfMonth(date), {weekStartsOn:1}) }
    case 'takt':  return null  // TAKT derives range from loaded taktPeriods
  }
}
```

**URL sync:** `useCalendarUrlSync()` hook reads URL → store on mount; writes store → URL on change. Only `view`, `date`, and `filters` are URL-synced.

**TanStack Query keys:**
```typescript
['projects']
['project', projectId]
['locations', projectId]
['trades', projectId]
['teams', projectId]
['taktPeriods', projectId]
['events', projectId, { startDate, endDate, ...filters }]
['event', projectId, eventId]
```

After mutations, always invalidate with the prefix `['events', projectId]` (not the exact key) to refetch all views.

---

## 14. Validation & Business Rules

| Rule | Enforcement |
|---|---|
| `endDatetime >= startDatetime` | FE form + BE Zod + DB CHECK |
| `status = Blocked` requires `blockerReason` | FE conditional field + BE Zod + DB CHECK |
| `locationId` must belong to same project | BE service |
| `tradeId` must belong to same project | BE service |
| `teamId` must match `tradeId` | BE service |
| `taktPeriodId` must belong to same project | BE service |
| Location depth ≤ 3 | BE service (walks ancestors) |
| No circular location parent refs | BE service |
| Cannot delete location with events | BE service → 409 |
| Cannot delete trade with events or teams | BE service → 409 |
| Trade `color` matches `#[0-9A-Fa-f]{6}` | FE + BE Zod + DB CHECK |
| Takt `endDate > startDate` | BE Zod + DB CHECK |
| No enforced status transitions | Intentional — any status → any status |

---

## 15. Technical Risks & Simplifications

| Risk | Simplification for MVP |
|---|---|
| TAKT view performance (50+ locations × 20+ periods) | `@tanstack/react-virtual` for rows. `hasTaktPeriod=true` reduces payload. Memoize `buildTaktMatrix`. |
| Recursive SQL for location descendants | Fetch full location tree once, cache in TanStack Query. Compute descendants client-side. |
| Overlapping event layout in Day/Week | Simple equal-width columns. Minimum 24px height. No sophisticated grouping. |
| Silent null `taktPeriodId` on date gaps | API returns `taktPeriodResolved: false`. FE shows toast. |
| UTC vs local time in datetime inputs | Centralize in `utils/dateUtils.ts`. One `localInputToUtc(str, tz)` function. Never format inline. |
| Multi-day event spanning in Month | Show in start day with `→`. Full spanning deferred. |
| Zustand `Date` → JSON serialization on persist | Exclude `currentDate` from persistence. Always restore to `new Date()`. |
| Blocked status update timing | Two-step: select "Blocked" → reveal reason field → explicit confirm. Never auto-save on blur. |

---

## 16. Implementation Plan

### Phase 1 — Foundation (Week 1–2)
**Backend:** Express + Prisma + PostgreSQL setup. Auth endpoints. Project, location, trade, team, takt period CRUD. Zod schemas. Error handler. DB seed script.
**Frontend:** Vite + React + Tailwind + shadcn setup. Auth flow. Project list. `/setup` page with all editors. API client with auth interceptor. Zustand store skeleton.
**Deliverable:** Authenticated user can create and configure a project.

### Phase 2 — Calendar Views (Week 3–4)
**Frontend:** `CalendarPage` layout. `ViewSwitcher`, `DateNavigator`. `useCalendarUrlSync`. `MonthView`, `WeekView`, `DayView`, `TaktView` (static grid). `EventChip`. Events GET query.
**Deliverable:** All 4 views render seeded data. Navigation works. No event creation yet.

### Phase 3 — Event CRUD & Side Panel (Week 5)
**Frontend:** `QuickCreateModal`. Click-to-create wired in all views. `EventSidePanel` with inline edit, status control, blocker reason. Mutation hooks + cache invalidation. Toasts.
**Backend:** Events POST, PATCH, DELETE. `resolveTaktPeriod` service.
**Deliverable:** Full event lifecycle from all views.

### Phase 4 — TAKT View Polish (Week 6)
**Frontend:** Location row collapse/expand. Parent row roll-up counts. Cell overflow. Current period highlight. Unassigned events notice bar. Row virtualization.
**Deliverable:** TAKT view is production-quality.

### Phase 5 — Filters & Polish (Week 7)
**Frontend:** Filter panel, location tree filter, URL persistence, filter badge, "Clear all", empty states, loading skeletons, error boundaries, Escape key shortcut.
**Deliverable:** MVP complete.

---

## 17. Engineering Task Breakdown

### Backend
| Task | Description |
|---|---|
| BE-01 | Project init: Express + TypeScript, Prisma, PostgreSQL, `.env` |
| BE-02 | Write full Prisma schema, run initial migration |
| BE-03 | Auth middleware: JWT validation, `req.user` injection |
| BE-04 | Auth endpoints: login, refresh, logout |
| BE-05 | Project routes + controller + service |
| BE-06 | Location routes + controller + service (depth check, fullPath, delete guard) |
| BE-07 | Trade routes + controller + service (hex validation, delete guard) |
| BE-08 | Team routes + controller + service |
| BE-09 | TaktPeriod routes + controller + service (overlap warning) |
| BE-10 | Events GET — overlap filter + all optional query params |
| BE-11 | Events POST — create + auto-assign `taktPeriodId` |
| BE-12 | Events PATCH — partial update + re-resolve on date change |
| BE-13 | Events DELETE — hard delete |
| BE-14 | `resolveTaktPeriod(projectId, startDatetime)` service function |
| BE-15 | Location descendant resolver (for filter param expansion) |
| BE-16 | Zod validation schemas for all routes |
| BE-17 | Error handler middleware |
| BE-18 | DB seed script |

### Frontend
| Task | Description |
|---|---|
| FE-01 | Vite + React + TypeScript + Tailwind + shadcn/ui |
| FE-02 | Axios API client: token injection, 401 → refresh → retry |
| FE-03 | TanStack Query setup |
| FE-04 | Zustand `calendarStore` (full state + actions) |
| FE-05 | Auth: LoginPage, `useAuth`, `ProtectedRoute` |
| FE-06 | `useCalendarUrlSync` hook |
| FE-07 | ProjectListPage — list + create project modal |
| FE-08 | ProjectSetupPage tabs |
| FE-09 | `LocationTreeEditor` |
| FE-10 | `TradesManager` with color picker |
| FE-11 | `TeamsManager` |
| FE-12 | `TaktPeriodsManager` with "Add Next" helper |
| FE-13 | `CalendarPage` layout |
| FE-14 | `CalendarHeader`: ViewSwitcher + DateNavigator + filter toggle |
| FE-15 | `EventChip` — both variants, Milestone + Blocked states |
| FE-16 | `MonthView` + `MonthCell` + `DayOverflowPopover` |
| FE-17 | `useEventsByDay` hook |
| FE-18 | `TimeGrid` + `TimeGridColumn` (shared Day/Week) |
| FE-19 | `WeekView` |
| FE-20 | `DayView` |
| FE-21 | `assignOverlapColumns` utility |
| FE-22 | `TaktView` — CSS Grid with sticky headers + left column |
| FE-23 | `TaktCell` |
| FE-24 | `buildTaktMatrix` + `flattenLocationTree` utilities |
| FE-25 | Location row collapse/expand |
| FE-26 | `dateUtils.ts` — all timezone-safe date formatting |
| FE-27 | `QuickCreateModal` |
| FE-28 | Click-to-create wired in all 4 views |
| FE-29 | Event mutations + TanStack Query cache invalidation |
| FE-30 | `EventSidePanel` |
| FE-31 | `EventStatusControl` with blocked-reason two-step flow |
| FE-32 | `FilterPanel` |
| FE-33 | `LocationFilter` tree with descendant resolution |
| FE-34 | Filter → URL params sync |
| FE-35 | Active filter badge + Clear all |
| FE-36 | Empty states (all views) |
| FE-37 | Loading skeleton states |
| FE-38 | Toast notifications |
| FE-39 | TAKT unassigned events notice bar |
| FE-40 | Error boundaries |
| FE-41 | Escape key closes side panel / modal |

---

## 18. Folder Structure

```
takt-app/
├── apps/
│   ├── web/                              # React frontend
│   │   ├── src/
│   │   │   ├── api/                      # Axios client + typed API functions
│   │   │   │   ├── client.ts
│   │   │   │   ├── events.ts
│   │   │   │   ├── projects.ts
│   │   │   │   ├── locations.ts
│   │   │   │   ├── trades.ts
│   │   │   │   ├── teams.ts
│   │   │   │   └── taktPeriods.ts
│   │   │   ├── features/
│   │   │   │   ├── auth/
│   │   │   │   │   ├── LoginPage.tsx
│   │   │   │   │   ├── useAuth.ts
│   │   │   │   │   └── ProtectedRoute.tsx
│   │   │   │   ├── projects/
│   │   │   │   │   ├── ProjectListPage.tsx
│   │   │   │   │   └── useProjects.ts
│   │   │   │   ├── setup/
│   │   │   │   │   ├── ProjectSetupPage.tsx
│   │   │   │   │   ├── LocationTreeEditor.tsx
│   │   │   │   │   ├── TradesManager.tsx
│   │   │   │   │   ├── TeamsManager.tsx
│   │   │   │   │   └── TaktPeriodsManager.tsx
│   │   │   │   ├── calendar/
│   │   │   │   │   ├── CalendarPage.tsx
│   │   │   │   │   ├── CalendarHeader.tsx
│   │   │   │   │   ├── EventChip.tsx
│   │   │   │   │   ├── views/
│   │   │   │   │   │   ├── DayView.tsx
│   │   │   │   │   │   ├── WeekView.tsx
│   │   │   │   │   │   ├── MonthView.tsx
│   │   │   │   │   │   └── TaktView/
│   │   │   │   │   │       ├── TaktView.tsx
│   │   │   │   │   │       └── TaktCell.tsx
│   │   │   │   │   └── hooks/
│   │   │   │   │       ├── useCalendarUrlSync.ts
│   │   │   │   │       ├── useEventsByDay.ts
│   │   │   │   │       └── useEventMatrix.ts
│   │   │   │   ├── events/
│   │   │   │   │   ├── QuickCreateModal.tsx
│   │   │   │   │   ├── EventSidePanel.tsx
│   │   │   │   │   ├── EventStatusControl.tsx
│   │   │   │   │   ├── useEvents.ts
│   │   │   │   │   └── useEventMutations.ts
│   │   │   │   └── filters/
│   │   │   │       ├── FilterPanel.tsx
│   │   │   │       ├── LocationFilter.tsx
│   │   │   │       └── useFilters.ts
│   │   │   ├── stores/
│   │   │   │   └── calendarStore.ts
│   │   │   ├── hooks/
│   │   │   │   └── useProjectTimezone.ts
│   │   │   ├── utils/
│   │   │   │   ├── dateUtils.ts
│   │   │   │   ├── locationUtils.ts
│   │   │   │   └── colorUtils.ts
│   │   │   ├── App.tsx
│   │   │   └── main.tsx
│   │   └── vite.config.ts
│   │
│   └── api/                              # Node.js backend
│       ├── src/
│       │   ├── routes/
│       │   ├── controllers/
│       │   ├── services/
│       │   ├── schemas/                  # Zod validation schemas
│       │   ├── middleware/
│       │   │   ├── authenticate.ts
│       │   │   └── errorHandler.ts
│       │   ├── lib/
│       │   │   └── prisma.ts
│       │   └── app.ts
│       └── tsconfig.json
│
├── packages/
│   └── types/                            # Shared TypeScript types (FE + BE)
│       └── src/index.ts
│
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts
│
├── package.json                          # pnpm workspace root
└── pnpm-workspace.yaml
```

---

## 19. MVP Non-Goals

Engineering must intentionally NOT build these:

- Batch TAKT plan generation (auto-create events across all locations × periods)
- Event templates or recurring events
- Dependency tracking between events
- Delay propagation / cascading reschedule
- Handoff tracking between trades
- Quantity / progress percentage tracking
- Email or in-app notifications
- Comments or activity feed
- User management UI (invites, roles, org management)
- Mobile or responsive layout
- BIM integration or file attachments
- Analytics dashboard or reporting
- AI scheduling suggestions
- Multi-location events
- Export (PDF, Excel, CSV)
- Undo / redo
- Drag-to-reschedule events
- Inline event resize in time grid
- Real-time collaboration (WebSocket sync)
- Soft delete / audit trail
- Per-project user membership / access control
- `priority` field in UI (in schema, not surfaced)
- `assigneeIds` in UI (deferred entirely)

---

## 20. Developer Notes

### Pitfall 1 — CSS Grid sticky must be a direct child of the scroll container
TAKT view: `position: sticky` only works when the scrollable overflow is on the immediate parent. The grid must be the **direct child** of the `overflow: auto` container. Z-index layering required: corner `z-30`, period headers `z-20`, location column `z-10`, body cells `z-0`.

### Pitfall 2 — datetime-local input returns local time, not UTC
`<input type="datetime-local">` value is `"2025-06-03T08:00"` — no timezone. Always convert to UTC using the **project timezone** (not browser timezone) with `date-fns-tz`. Centralize this in `localInputToUtc(str, projectTimezone)`.

### Pitfall 3 — TanStack Query: invalidate by prefix, not exact key
After event mutations: `queryClient.invalidateQueries({ queryKey: ['events', projectId] })`. Do not use the exact key with date range — this would miss the current view's query.

### Pitfall 4 — Overlap column algorithm must run per day, not per event array
Events on different days cannot overlap each other. Always group events by day before running `assignOverlapColumns`. Running it on the week's full event array produces wrong column counts.

### Pitfall 5 — Month view query range must cover adjacent-month days
The 6-row calendar grid shows days from previous/next months in partial rows. If `startDate = startOfMonth(date)`, events in those boundary days are missing. Use `startOfWeek(startOfMonth(date))` and `endOfWeek(endOfMonth(date))`.

### Pitfall 6 — taktPeriodId auto-assignment: silent null on date gaps
If two takt periods have a gap between them (e.g., T1 ends Friday, T2 starts Monday — gap is Saturday/Sunday), events created on weekend dates get `taktPeriodId = null`. API returns `meta.taktPeriodResolved = false`. Show a toast: "This event falls outside any TAKT period and won't appear in TAKT view."

### Pitfall 7 — Blocked status: do not auto-save on status select
If user selects "Blocked" and the UI fires a PATCH immediately, it will fail the DB CHECK constraint because `blockerReason` is still empty. Selecting "Blocked" reveals the reason field. Only call PATCH after the user has entered a reason and clicked an explicit Confirm/Save button.

### Pitfall 8 — Zustand `persist` serializes Date as string
Exclude `currentDate` from the persisted partition. On store hydration from localStorage, a stringified Date does not re-instantiate as `Date`. Always initialize `currentDate: new Date()`.

### Pitfall 9 — Location circular reference check on parent patch
If ever implementing `parentLocationId` patching post-MVP: walk the ancestor chain of the proposed new parent. If the current `locationId` appears anywhere in that chain, it is a circular reference. Prisma has no native cycle guard.

### Pitfall 10 — `unassignedCount` must be computed server-side
The events query with `hasTaktPeriod=true` excludes unassigned events from the response array. Counting `events.filter(e => !e.taktPeriodId).length` client-side always returns 0 for TAKT view. The backend must count unassigned events from the full set and return it in `meta.unassignedCount`.

---

## 21. Open Questions

Only items that genuinely need product/design input before building:

**Q1. Week start day.** Does Week view always show Mon–Sun, or can a project set a custom week start (e.g., Sat–Fri for some Middle East projects)? Needed before FE-19.

**Q2. Deactivated locations in calendar views.** When `isActive = false` on a location, are its events still visible in Day/Week/Month? Current assumption: yes. Confirm.

**Q3. TAKT view default collapse state.** Are parent location rows expanded or collapsed by default? Pick one before FE-25.

**Q4. Multi-day event frequency.** If 3-day events (inspections, installations) are common, promote spanning bars in Month view from post-MVP to Phase 4. Confirm expected frequency.

**Q5. Max takt period count.** Confirm expected max periods per project. If > 20, horizontal windowing needs to be in Phase 4, not post-MVP.
