# TAKT — Construction Scheduling App

A construction scheduling and control tool built around TAKT planning methodology. Managers schedule work by time and location, track status, and visualize work flow across a project's location hierarchy.

## Views

- **Day / Week / Month** — time-based calendar views
- **TAKT** — the hero view: a matrix of locations × takt periods showing scheduled work rhythm

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + TypeScript + Vite |
| Styling | Tailwind CSS |
| Server state | TanStack Query v5 |
| UI state | Zustand (persisted to localStorage) |
| Dates | date-fns + date-fns-tz |
| Backend | Node.js + Express + TypeScript |
| ORM | Prisma |
| Database | PostgreSQL 15+ |
| Auth | JWT + bcryptjs |

## Running Locally (Frontend Only — no database required)

The frontend runs fully on in-memory mock data. No backend or database setup is needed.

```bash
# Install dependencies
npm install

# Start the dev server
npm run dev
# → http://localhost:5173
```

Log in with any email containing `@` and any password (e.g. `demo@takt.app` / `demo`).

The app loads with a demo project (Riverside Tower A) pre-populated with locations, trades, teams, takt periods, and events. All data persists in localStorage across page refreshes.

To reset to the demo project at any time, click **"Load demo data"** on the Projects page.

## Running with the Backend

### Prerequisites

- Node.js 18+
- PostgreSQL 15+

### Setup

```bash
# Install dependencies
npm install
cd server && npm install && cd ..

# Configure server environment
cp server/.env.example server/.env
# Edit server/.env — set DATABASE_URL, JWT_ACCESS_SECRET, JWT_REFRESH_SECRET

# Run database migrations and seed
cd server
npx prisma migrate dev
npx prisma db seed
cd ..
```

### Start both servers

```bash
# Terminal 1 — frontend
npm run dev        # http://localhost:5173

# Terminal 2 — backend
cd server && npm run dev   # http://localhost:3001
```

## Project Structure

```
TAKT/
├── src/                     # React frontend
│   ├── components/          # Calendar views, chips, panels, modals
│   │   └── views/           # DayView, WeekView, MonthView, TaktView
│   ├── features/
│   │   ├── auth/            # Login, ProtectedRoute, useAuth
│   │   ├── calendar/        # CalendarPageMock (data wiring)
│   │   ├── projects/        # ProjectListPage
│   │   └── setup/           # NewProjectWizard, ProjectSetupPage, managers
│   ├── stores/
│   │   ├── calendarStore.ts # UI state (view, date, filters) — persisted
│   │   └── setupStore.ts    # Domain data (projects, events, etc.) — persisted
│   ├── utils/               # dateUtils, locationUtils
│   ├── types.ts             # All shared TypeScript types
│   └── mock-data.ts         # Demo project seed data
├── server/                  # Express + Prisma backend
│   └── src/
│       ├── routes/          # auth, projects, locations, trades, teams, events
│       ├── services/        # locationService, taktPeriodResolver
│       └── middleware/      # authenticate, errorHandler
├── prisma/
│   ├── schema.prisma
│   └── seed.ts
├── spec.md                  # Full technical specification
└── README.md
```

## User Flows

1. **Create project** → `+ New Project` → 6-step wizard (name, locations, trades, teams, takt periods)
2. **Edit setup** → Projects list → `Setup` button → tabbed settings page
3. **Schedule events** → Open calendar → click any cell/slot → quick create modal
4. **Edit events** → Click event chip → side panel (status, location, trade, team, notes)
5. **Filter** → `Filters` button in calendar header → filter by location/trade/team/status

## Key Implementation Notes

See `spec.md` for the full technical specification.

1. **TAKT view** — Matrix of location rows × takt period columns. Click a cell to create an event pre-filled with that location and period.
2. **Blocked status** — Requires explicit `blockerReason`. Two-step flow: select Blocked → enter reason → Confirm.
3. **Milestone events** — `endDatetime` is normalized to equal `startDatetime`. End time field is hidden in create form.
4. **Persist** — setupStore and calendarStore both persist to localStorage (`takt-setup-v1`, `takt-calendar-v1`).
5. **Location cascade** — Deleting a location also deletes all its descendants recursively.
