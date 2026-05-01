// ─────────────────────────────────────────────────────────────────────────────
// TAKT MVP — Mock Data
//
// Realistic sample data for one project: Riverside Tower A
// Use this during frontend development before the backend is ready.
//
// Import example:
//   import { MOCK_PROJECT, MOCK_EVENTS, MOCK_LOCATIONS, ... } from '@/mock-data'
// ─────────────────────────────────────────────────────────────────────────────

import type {
  Project,
  Location,
  Trade,
  Team,
  TaktPeriod,
  CalendarEvent,
  ResolvedLocation,
  ResolvedTrade,
  ResolvedTeam,
  ResolvedPeriod,
} from './types'

// ─── Project ──────────────────────────────────────────────────────────────────

export const MOCK_PROJECT: Project = {
  projectId:       'proj-001',
  projectName:     'Riverside Tower A',
  startDate:       '2025-06-02',
  targetEndDate:   '2025-08-29',
  timezone:        'America/New_York',
  workingDays:     [1, 2, 3, 4, 5],
  defaultTaktUnit: 'week',
  isActive:        true,
  createdBy:       'user-001',
  createdAt:       '2025-05-01T10:00:00.000Z',
  updatedAt:       '2025-05-01T10:00:00.000Z',
}

// ─── Locations (3-level hierarchy) ───────────────────────────────────────────
// Tower A → Floor 1/2/3 → North Wing / South Wing per floor

export const MOCK_LOCATIONS: Location[] = [
  // ── Level 0: Building root ──
  {
    locationId:       'loc-tower',
    projectId:        'proj-001',
    parentLocationId: null,
    locationName:     'Tower A',
    locationType:     'Building',
    sequenceOrder:    0,
    isActive:         true,
    fullPath:         'Tower A',
    depth:            0,
    createdAt:        '2025-05-01T10:00:00.000Z',
  },

  // ── Level 1: Floors ──
  {
    locationId:       'loc-f1',
    projectId:        'proj-001',
    parentLocationId: 'loc-tower',
    locationName:     'Floor 1',
    locationType:     'Floor',
    sequenceOrder:    0,
    isActive:         true,
    fullPath:         'Tower A / Floor 1',
    depth:            1,
    createdAt:        '2025-05-01T10:00:00.000Z',
  },
  {
    locationId:       'loc-f2',
    projectId:        'proj-001',
    parentLocationId: 'loc-tower',
    locationName:     'Floor 2',
    locationType:     'Floor',
    sequenceOrder:    1,
    isActive:         true,
    fullPath:         'Tower A / Floor 2',
    depth:            1,
    createdAt:        '2025-05-01T10:00:00.000Z',
  },
  {
    locationId:       'loc-f3',
    projectId:        'proj-001',
    parentLocationId: 'loc-tower',
    locationName:     'Floor 3',
    locationType:     'Floor',
    sequenceOrder:    2,
    isActive:         true,
    fullPath:         'Tower A / Floor 3',
    depth:            1,
    createdAt:        '2025-05-01T10:00:00.000Z',
  },

  // ── Level 2: Wings per floor ──
  {
    locationId:       'loc-f1-n',
    projectId:        'proj-001',
    parentLocationId: 'loc-f1',
    locationName:     'North Wing',
    locationType:     'Zone',
    sequenceOrder:    0,
    isActive:         true,
    fullPath:         'Tower A / Floor 1 / North Wing',
    depth:            2,
    createdAt:        '2025-05-01T10:00:00.000Z',
  },
  {
    locationId:       'loc-f1-s',
    projectId:        'proj-001',
    parentLocationId: 'loc-f1',
    locationName:     'South Wing',
    locationType:     'Zone',
    sequenceOrder:    1,
    isActive:         true,
    fullPath:         'Tower A / Floor 1 / South Wing',
    depth:            2,
    createdAt:        '2025-05-01T10:00:00.000Z',
  },
  {
    locationId:       'loc-f2-n',
    projectId:        'proj-001',
    parentLocationId: 'loc-f2',
    locationName:     'North Wing',
    locationType:     'Zone',
    sequenceOrder:    0,
    isActive:         true,
    fullPath:         'Tower A / Floor 2 / North Wing',
    depth:            2,
    createdAt:        '2025-05-01T10:00:00.000Z',
  },
  {
    locationId:       'loc-f2-s',
    projectId:        'proj-001',
    parentLocationId: 'loc-f2',
    locationName:     'South Wing',
    locationType:     'Zone',
    sequenceOrder:    1,
    isActive:         true,
    fullPath:         'Tower A / Floor 2 / South Wing',
    depth:            2,
    createdAt:        '2025-05-01T10:00:00.000Z',
  },
  {
    locationId:       'loc-f3-n',
    projectId:        'proj-001',
    parentLocationId: 'loc-f3',
    locationName:     'North Wing',
    locationType:     'Zone',
    sequenceOrder:    0,
    isActive:         true,
    fullPath:         'Tower A / Floor 3 / North Wing',
    depth:            2,
    createdAt:        '2025-05-01T10:00:00.000Z',
  },
  {
    locationId:       'loc-f3-s',
    projectId:        'proj-001',
    parentLocationId: 'loc-f3',
    locationName:     'South Wing',
    locationType:     'Zone',
    sequenceOrder:    1,
    isActive:         true,
    fullPath:         'Tower A / Floor 3 / South Wing',
    depth:            2,
    createdAt:        '2025-05-01T10:00:00.000Z',
  },
]

// ─── Trades ───────────────────────────────────────────────────────────────────

export const MOCK_TRADES: Trade[] = [
  { tradeId: 'trade-concrete', projectId: 'proj-001', tradeName: 'Concrete',  color: '#E8704A' },
  { tradeId: 'trade-framing',  projectId: 'proj-001', tradeName: 'Framing',   color: '#4A90E2' },
  { tradeId: 'trade-mep',      projectId: 'proj-001', tradeName: 'MEP',       color: '#50C878' },
  { tradeId: 'trade-drywall',  projectId: 'proj-001', tradeName: 'Drywall',   color: '#F5A623' },
  { tradeId: 'trade-painting', projectId: 'proj-001', tradeName: 'Painting',  color: '#9B59B6' },
]

// ─── Teams ────────────────────────────────────────────────────────────────────

export const MOCK_TEAMS: Team[] = [
  { teamId: 'team-c1', projectId: 'proj-001', tradeId: 'trade-concrete', teamName: 'Concrete Crew A',  subcontractorName: 'Apex Concrete Inc.'  },
  { teamId: 'team-c2', projectId: 'proj-001', tradeId: 'trade-concrete', teamName: 'Concrete Crew B',  subcontractorName: 'Apex Concrete Inc.'  },
  { teamId: 'team-f1', projectId: 'proj-001', tradeId: 'trade-framing',  teamName: 'Steel Team 1',     subcontractorName: 'IronFrame LLC'        },
  { teamId: 'team-f2', projectId: 'proj-001', tradeId: 'trade-framing',  teamName: 'Steel Team 2',     subcontractorName: 'IronFrame LLC'        },
  { teamId: 'team-m1', projectId: 'proj-001', tradeId: 'trade-mep',      teamName: 'MEP Alpha',        subcontractorName: 'TechMech Solutions'   },
  { teamId: 'team-d1', projectId: 'proj-001', tradeId: 'trade-drywall',  teamName: 'Drywall Crew',     subcontractorName: null                   },
  { teamId: 'team-p1', projectId: 'proj-001', tradeId: 'trade-painting', teamName: 'Paint Team Alpha', subcontractorName: 'ColorRight Co.'       },
]

// ─── Takt Periods (8 weekly periods: Jun 2 – Jul 25) ─────────────────────────

export const MOCK_TAKT_PERIODS: TaktPeriod[] = [
  { taktPeriodId: 'tp-1', projectId: 'proj-001', label: 'T1', startDate: '2025-06-02', endDate: '2025-06-06', sequenceNo: 1 },
  { taktPeriodId: 'tp-2', projectId: 'proj-001', label: 'T2', startDate: '2025-06-09', endDate: '2025-06-13', sequenceNo: 2 },
  { taktPeriodId: 'tp-3', projectId: 'proj-001', label: 'T3', startDate: '2025-06-16', endDate: '2025-06-20', sequenceNo: 3 },
  { taktPeriodId: 'tp-4', projectId: 'proj-001', label: 'T4', startDate: '2025-06-23', endDate: '2025-06-27', sequenceNo: 4 },
  { taktPeriodId: 'tp-5', projectId: 'proj-001', label: 'T5', startDate: '2025-06-30', endDate: '2025-07-04', sequenceNo: 5 },
  { taktPeriodId: 'tp-6', projectId: 'proj-001', label: 'T6', startDate: '2025-07-07', endDate: '2025-07-11', sequenceNo: 6 },
  { taktPeriodId: 'tp-7', projectId: 'proj-001', label: 'T7', startDate: '2025-07-14', endDate: '2025-07-18', sequenceNo: 7 },
  { taktPeriodId: 'tp-8', projectId: 'proj-001', label: 'T8', startDate: '2025-07-21', endDate: '2025-07-25', sequenceNo: 8 },
]

// ─── Helper: build resolved relation objects ──────────────────────────────────

function resolveLocation(locationId: string): ResolvedLocation | null {
  const l = MOCK_LOCATIONS.find(x => x.locationId === locationId)
  if (!l) return null
  return { locationId: l.locationId, locationName: l.locationName, fullPath: l.fullPath }
}

function resolveTrade(tradeId: string): ResolvedTrade | null {
  const t = MOCK_TRADES.find(x => x.tradeId === tradeId)
  if (!t) return null
  return { tradeId: t.tradeId, tradeName: t.tradeName, color: t.color }
}

function resolveTeam(teamId: string | null): ResolvedTeam | null {
  if (!teamId) return null
  const t = MOCK_TEAMS.find(x => x.teamId === teamId)
  if (!t) return null
  return { teamId: t.teamId, teamName: t.teamName }
}

function resolvePeriod(taktPeriodId: string | null): ResolvedPeriod | null {
  if (!taktPeriodId) return null
  const p = MOCK_TAKT_PERIODS.find(x => x.taktPeriodId === taktPeriodId)
  if (!p) return null
  return { taktPeriodId: p.taktPeriodId, label: p.label, sequenceNo: p.sequenceNo }
}

function makeEvent(e: {
  id:            string
  title:         string
  type:          CalendarEvent['eventType']
  status:        CalendarEvent['status']
  start:         string
  end:           string
  locId:         string
  tpId:          string
  tradeId:       string
  teamId?:       string
  blockerReason?: string
  notes?:         string
  description?:   string
}): CalendarEvent {
  return {
    eventId:       e.id,
    projectId:     'proj-001',
    title:         e.title,
    description:   e.description ?? null,
    eventType:     e.type,
    status:        e.status,
    startDatetime: e.start,
    endDatetime:   e.end,
    isAllDay:      false,
    locationId:    e.locId,
    taktPeriodId:  e.tpId,
    tradeId:       e.tradeId,
    teamId:        e.teamId ?? null,
    blockerReason: e.blockerReason ?? null,
    notes:         e.notes ?? null,
    createdBy:     'user-001',
    createdAt:     '2025-05-20T10:00:00.000Z',
    updatedAt:     '2025-05-20T10:00:00.000Z',
    location:      resolveLocation(e.locId),
    trade:         resolveTrade(e.tradeId),
    team:          resolveTeam(e.teamId ?? null),
    taktPeriod:    resolvePeriod(e.tpId),
  }
}

// ─── Events ───────────────────────────────────────────────────────────────────
// Spread across the TAKT matrix showing a realistic trade flow:
// Concrete → Framing → MEP → Drywall → Painting progressing floor-by-floor

export const MOCK_EVENTS: CalendarEvent[] = [
  // ── Floor 1 North Wing ──
  makeEvent({ id:'ev-01', title:'Slab pour — F1 North',      type:'Task',       status:'Done',       start:'2025-06-02T11:00:00Z', end:'2025-06-02T20:00:00Z', locId:'loc-f1-n', tpId:'tp-1', tradeId:'trade-concrete', teamId:'team-c1' }),
  makeEvent({ id:'ev-02', title:'Framing — F1 North',        type:'Task',       status:'Done',       start:'2025-06-09T11:00:00Z', end:'2025-06-09T20:00:00Z', locId:'loc-f1-n', tpId:'tp-2', tradeId:'trade-framing',  teamId:'team-f1' }),
  makeEvent({ id:'ev-03', title:'MEP rough-in — F1 North',   type:'Task',       status:'InProgress', start:'2025-06-16T11:00:00Z', end:'2025-06-16T20:00:00Z', locId:'loc-f1-n', tpId:'tp-3', tradeId:'trade-mep',      teamId:'team-m1' }),
  makeEvent({ id:'ev-04', title:'Drywall hang — F1 North',   type:'Task',       status:'Planned',    start:'2025-06-23T11:00:00Z', end:'2025-06-23T20:00:00Z', locId:'loc-f1-n', tpId:'tp-4', tradeId:'trade-drywall',  teamId:'team-d1' }),
  makeEvent({ id:'ev-05', title:'Paint — F1 North',          type:'Task',       status:'Planned',    start:'2025-06-30T11:00:00Z', end:'2025-06-30T20:00:00Z', locId:'loc-f1-n', tpId:'tp-5', tradeId:'trade-painting', teamId:'team-p1' }),

  // ── Floor 1 South Wing (one period behind North) ──
  makeEvent({ id:'ev-06', title:'Slab pour — F1 South',      type:'Task',       status:'Done',       start:'2025-06-09T11:00:00Z', end:'2025-06-09T20:00:00Z', locId:'loc-f1-s', tpId:'tp-2', tradeId:'trade-concrete', teamId:'team-c2' }),
  makeEvent({ id:'ev-07', title:'Framing — F1 South',        type:'Task',       status:'InProgress', start:'2025-06-16T11:00:00Z', end:'2025-06-16T20:00:00Z', locId:'loc-f1-s', tpId:'tp-3', tradeId:'trade-framing',  teamId:'team-f2' }),
  makeEvent({ id:'ev-08', title:'MEP rough-in — F1 South',   type:'Task',       status:'Blocked',    start:'2025-06-23T11:00:00Z', end:'2025-06-23T20:00:00Z', locId:'loc-f1-s', tpId:'tp-4', tradeId:'trade-mep',      teamId:'team-m1', blockerReason: 'Waiting on plumbing fixtures — vendor confirmed 2-week delay. Alt supplier being sourced.' }),

  // ── Floor 2 North Wing ──
  makeEvent({ id:'ev-09', title:'Slab pour — F2 North',      type:'Task',       status:'Done',       start:'2025-06-09T11:00:00Z', end:'2025-06-09T20:00:00Z', locId:'loc-f2-n', tpId:'tp-2', tradeId:'trade-concrete', teamId:'team-c1' }),
  makeEvent({ id:'ev-10', title:'Framing — F2 North',        type:'Task',       status:'Done',       start:'2025-06-16T11:00:00Z', end:'2025-06-16T20:00:00Z', locId:'loc-f2-n', tpId:'tp-3', tradeId:'trade-framing',  teamId:'team-f1' }),
  makeEvent({ id:'ev-11', title:'MEP rough-in — F2 North',   type:'Task',       status:'Ready',      start:'2025-06-23T11:00:00Z', end:'2025-06-23T20:00:00Z', locId:'loc-f2-n', tpId:'tp-4', tradeId:'trade-mep',      teamId:'team-m1' }),
  makeEvent({ id:'ev-12', title:'Drywall hang — F2 North',   type:'Task',       status:'Planned',    start:'2025-06-30T11:00:00Z', end:'2025-06-30T20:00:00Z', locId:'loc-f2-n', tpId:'tp-5', tradeId:'trade-drywall',  teamId:'team-d1' }),
  makeEvent({ id:'ev-13', title:'Paint — F2 North',          type:'Task',       status:'Planned',    start:'2025-07-07T11:00:00Z', end:'2025-07-07T20:00:00Z', locId:'loc-f2-n', tpId:'tp-6', tradeId:'trade-painting', teamId:'team-p1' }),

  // ── Floor 2 South Wing (delayed) ──
  makeEvent({ id:'ev-14', title:'Slab pour — F2 South',      type:'Task',       status:'Delayed',    start:'2025-06-16T11:00:00Z', end:'2025-06-16T20:00:00Z', locId:'loc-f2-s', tpId:'tp-3', tradeId:'trade-concrete', teamId:'team-c2', notes:'Delayed from T2 — crane availability conflict with adjacent tower.' }),
  makeEvent({ id:'ev-15', title:'Framing — F2 South',        type:'Task',       status:'Planned',    start:'2025-06-23T11:00:00Z', end:'2025-06-23T20:00:00Z', locId:'loc-f2-s', tpId:'tp-4', tradeId:'trade-framing',  teamId:'team-f2' }),
  makeEvent({ id:'ev-16', title:'MEP rough-in — F2 South',   type:'Task',       status:'Planned',    start:'2025-06-30T11:00:00Z', end:'2025-06-30T20:00:00Z', locId:'loc-f2-s', tpId:'tp-5', tradeId:'trade-mep',      teamId:'team-m1' }),
  makeEvent({ id:'ev-17', title:'Drywall hang — F2 South',   type:'Task',       status:'Planned',    start:'2025-07-07T11:00:00Z', end:'2025-07-07T20:00:00Z', locId:'loc-f2-s', tpId:'tp-6', tradeId:'trade-drywall',  teamId:'team-d1' }),

  // ── Floor 3 (earlier stages) ──
  makeEvent({ id:'ev-18', title:'Slab pour — F3 North',      type:'Task',       status:'Planned',    start:'2025-06-23T11:00:00Z', end:'2025-06-23T20:00:00Z', locId:'loc-f3-n', tpId:'tp-4', tradeId:'trade-concrete', teamId:'team-c1' }),
  makeEvent({ id:'ev-19', title:'Slab pour — F3 South',      type:'Task',       status:'Planned',    start:'2025-06-30T11:00:00Z', end:'2025-06-30T20:00:00Z', locId:'loc-f3-s', tpId:'tp-5', tradeId:'trade-concrete', teamId:'team-c2' }),
  makeEvent({ id:'ev-20', title:'Framing — F3 North',        type:'Task',       status:'Planned',    start:'2025-07-07T11:00:00Z', end:'2025-07-07T20:00:00Z', locId:'loc-f3-n', tpId:'tp-6', tradeId:'trade-framing',  teamId:'team-f1' }),
  makeEvent({ id:'ev-21', title:'Framing — F3 South',        type:'Task',       status:'Planned',    start:'2025-07-07T11:00:00Z', end:'2025-07-07T20:00:00Z', locId:'loc-f3-s', tpId:'tp-6', tradeId:'trade-framing',  teamId:'team-f2' }),
  makeEvent({ id:'ev-22', title:'MEP rough-in — F3 North',   type:'Task',       status:'Planned',    start:'2025-07-14T11:00:00Z', end:'2025-07-14T20:00:00Z', locId:'loc-f3-n', tpId:'tp-7', tradeId:'trade-mep',      teamId:'team-m1' }),
  makeEvent({ id:'ev-23', title:'MEP rough-in — F3 South',   type:'Task',       status:'Planned',    start:'2025-07-14T11:00:00Z', end:'2025-07-14T20:00:00Z', locId:'loc-f3-s', tpId:'tp-7', tradeId:'trade-mep',      teamId:'team-m1' }),

  // ── Milestones ──
  makeEvent({ id:'ev-24', title:'Floor 1 Structure Complete', type:'Milestone',  status:'Done',       start:'2025-06-20T16:00:00Z', end:'2025-06-20T16:00:00Z', locId:'loc-f1',   tpId:'tp-3', tradeId:'trade-framing' }),
  makeEvent({ id:'ev-25', title:'Floor 2 MEP Sign-off',       type:'Milestone',  status:'Planned',    start:'2025-07-04T16:00:00Z', end:'2025-07-04T16:00:00Z', locId:'loc-f2',   tpId:'tp-5', tradeId:'trade-mep' }),
  makeEvent({ id:'ev-26', title:'Floor 3 Slab Complete',      type:'Milestone',  status:'Planned',    start:'2025-07-11T16:00:00Z', end:'2025-07-11T16:00:00Z', locId:'loc-f3',   tpId:'tp-6', tradeId:'trade-concrete' }),

  // ── Inspections ──
  makeEvent({ id:'ev-27', title:'Fire-stop inspection — F1',  type:'Inspection', status:'Done',       start:'2025-06-06T13:00:00Z', end:'2025-06-06T17:00:00Z', locId:'loc-f1',   tpId:'tp-1', tradeId:'trade-mep' }),
  makeEvent({ id:'ev-28', title:'Structural inspection — F2', type:'Inspection', status:'Ready',      start:'2025-06-27T13:00:00Z', end:'2025-06-27T17:00:00Z', locId:'loc-f2',   tpId:'tp-4', tradeId:'trade-concrete' }),

  // ── Blocker event (blocks a location for a period) ──
  makeEvent({ id:'ev-29', title:'Crane #2 out of service',    type:'Blocker',    status:'Blocked',    start:'2025-06-16T11:00:00Z', end:'2025-06-20T20:00:00Z', locId:'loc-tower', tpId:'tp-3', tradeId:'trade-concrete', blockerReason:'Crane #2 mechanical failure — certified repair crew on site. ETA 3–5 days.' }),

  // ── Two events on the same slot to test Week/Day overlap rendering ──
  makeEvent({ id:'ev-30', title:'Morning safety briefing',    type:'Task',       status:'Done',       start:'2025-06-03T11:00:00Z', end:'2025-06-03T12:00:00Z', locId:'loc-f1',   tpId:'tp-1', tradeId:'trade-concrete' }),
  makeEvent({ id:'ev-31', title:'Site walk — F1 inspection',  type:'Inspection', status:'Done',       start:'2025-06-03T11:30:00Z', end:'2025-06-03T13:00:00Z', locId:'loc-f1',   tpId:'tp-1', tradeId:'trade-framing' }),

  // ── Event without taktPeriodId (intentional — tests unassignedCount notice) ──
  {
    eventId:       'ev-32',
    projectId:     'proj-001',
    title:         'All-hands safety briefing',
    description:   'Monthly safety meeting — all crew required',
    eventType:     'Task',
    status:        'Planned',
    startDatetime: '2025-06-04T13:00:00Z',
    endDatetime:   '2025-06-04T14:00:00Z',
    isAllDay:      false,
    locationId:    null,      // no location assigned
    taktPeriodId:  null,      // no takt period assigned — will NOT show in TAKT view
    tradeId:       null,
    teamId:        null,
    blockerReason: null,
    notes:         null,
    createdBy:     'user-001',
    createdAt:     '2025-05-20T10:00:00.000Z',
    updatedAt:     '2025-05-20T10:00:00.000Z',
    location:      null,
    trade:         null,
    team:          null,
    taktPeriod:    null,
  },
]

// ─── Derived helpers for mock usage ──────────────────────────────────────────

// All events that would appear in TAKT view
export const MOCK_TAKT_EVENTS = MOCK_EVENTS.filter(
  e => e.locationId !== null && e.taktPeriodId !== null
)

// Events for a specific week (June 2–8 = T1)
export const MOCK_WEEK_EVENTS = MOCK_EVENTS.filter(e => {
  const d = new Date(e.startDatetime)
  return d >= new Date('2025-06-02') && d <= new Date('2025-06-08')
})

// Events for a specific day
export const MOCK_DAY_EVENTS = MOCK_EVENTS.filter(e => {
  const d = new Date(e.startDatetime)
  return d.toISOString().startsWith('2025-06-03')
})

// Count of events with no takt assignment (for notice bar)
export const MOCK_UNASSIGNED_COUNT = MOCK_EVENTS.filter(
  e => e.locationId === null || e.taktPeriodId === null
).length

// ─────────────────────────────────────────────────────────────────────────────
// Project 2: Harbor Clinic Renovation
// A hospital interior renovation with a different trade flow & timeline.
// ─────────────────────────────────────────────────────────────────────────────

export const MOCK_PROJECT_2: Project = {
  projectId:       'proj-002',
  projectName:     'Harbor Clinic Renovation',
  startDate:       '2025-09-08',
  targetEndDate:   '2025-11-28',
  timezone:        'America/Chicago',
  workingDays:     [1, 2, 3, 4, 5],
  defaultTaktUnit: 'week',
  isActive:        true,
  createdBy:       'user-001',
  createdAt:       '2025-08-01T10:00:00.000Z',
  updatedAt:       '2025-08-01T10:00:00.000Z',
}

// 3-level hierarchy: Clinic → Floor → Wing
export const MOCK_LOCATIONS_2: Location[] = [
  { locationId: 'loc2-clinic', projectId: 'proj-002', parentLocationId: null,           locationName: 'Harbor Clinic',  locationType: 'Building', sequenceOrder: 0, isActive: true, fullPath: 'Harbor Clinic',                            depth: 0, createdAt: '2025-08-01T10:00:00.000Z' },
  { locationId: 'loc2-gf',     projectId: 'proj-002', parentLocationId: 'loc2-clinic',  locationName: 'Ground Floor',   locationType: 'Floor',    sequenceOrder: 0, isActive: true, fullPath: 'Harbor Clinic / Ground Floor',              depth: 1, createdAt: '2025-08-01T10:00:00.000Z' },
  { locationId: 'loc2-f1',     projectId: 'proj-002', parentLocationId: 'loc2-clinic',  locationName: 'First Floor',    locationType: 'Floor',    sequenceOrder: 1, isActive: true, fullPath: 'Harbor Clinic / First Floor',               depth: 1, createdAt: '2025-08-01T10:00:00.000Z' },
  { locationId: 'loc2-f2',     projectId: 'proj-002', parentLocationId: 'loc2-clinic',  locationName: 'Second Floor',   locationType: 'Floor',    sequenceOrder: 2, isActive: true, fullPath: 'Harbor Clinic / Second Floor',              depth: 1, createdAt: '2025-08-01T10:00:00.000Z' },
  { locationId: 'loc2-gf-e',   projectId: 'proj-002', parentLocationId: 'loc2-gf',      locationName: 'East Wing',      locationType: 'Zone',     sequenceOrder: 0, isActive: true, fullPath: 'Harbor Clinic / Ground Floor / East Wing',  depth: 2, createdAt: '2025-08-01T10:00:00.000Z' },
  { locationId: 'loc2-gf-w',   projectId: 'proj-002', parentLocationId: 'loc2-gf',      locationName: 'West Wing',      locationType: 'Zone',     sequenceOrder: 1, isActive: true, fullPath: 'Harbor Clinic / Ground Floor / West Wing',  depth: 2, createdAt: '2025-08-01T10:00:00.000Z' },
  { locationId: 'loc2-f1-e',   projectId: 'proj-002', parentLocationId: 'loc2-f1',      locationName: 'East Wing',      locationType: 'Zone',     sequenceOrder: 0, isActive: true, fullPath: 'Harbor Clinic / First Floor / East Wing',   depth: 2, createdAt: '2025-08-01T10:00:00.000Z' },
  { locationId: 'loc2-f1-w',   projectId: 'proj-002', parentLocationId: 'loc2-f1',      locationName: 'West Wing',      locationType: 'Zone',     sequenceOrder: 1, isActive: true, fullPath: 'Harbor Clinic / First Floor / West Wing',   depth: 2, createdAt: '2025-08-01T10:00:00.000Z' },
  { locationId: 'loc2-f2-e',   projectId: 'proj-002', parentLocationId: 'loc2-f2',      locationName: 'East Wing',      locationType: 'Zone',     sequenceOrder: 0, isActive: true, fullPath: 'Harbor Clinic / Second Floor / East Wing',  depth: 2, createdAt: '2025-08-01T10:00:00.000Z' },
  { locationId: 'loc2-f2-w',   projectId: 'proj-002', parentLocationId: 'loc2-f2',      locationName: 'West Wing',      locationType: 'Zone',     sequenceOrder: 1, isActive: true, fullPath: 'Harbor Clinic / Second Floor / West Wing',  depth: 2, createdAt: '2025-08-01T10:00:00.000Z' },
]

export const MOCK_TRADES_2: Trade[] = [
  { tradeId: 'trade2-demo',  projectId: 'proj-002', tradeName: 'Demolition', color: '#DC2626' },
  { tradeId: 'trade2-elec',  projectId: 'proj-002', tradeName: 'Electrical', color: '#D97706' },
  { tradeId: 'trade2-plumb', projectId: 'proj-002', tradeName: 'Plumbing',   color: '#2563EB' },
  { tradeId: 'trade2-hvac',  projectId: 'proj-002', tradeName: 'HVAC',       color: '#059669' },
  { tradeId: 'trade2-fin',   projectId: 'proj-002', tradeName: 'Finishing',  color: '#7C3AED' },
]

export const MOCK_TEAMS_2: Team[] = [
  { teamId: 'team2-d1', projectId: 'proj-002', tradeId: 'trade2-demo',  teamName: 'Demo Team A',     subcontractorName: 'CleanSweep Inc.'  },
  { teamId: 'team2-d2', projectId: 'proj-002', tradeId: 'trade2-demo',  teamName: 'Demo Team B',     subcontractorName: 'CleanSweep Inc.'  },
  { teamId: 'team2-e1', projectId: 'proj-002', tradeId: 'trade2-elec',  teamName: 'Electrical Crew', subcontractorName: 'Voltex Systems'   },
  { teamId: 'team2-p1', projectId: 'proj-002', tradeId: 'trade2-plumb', teamName: 'Plumbing Crew',   subcontractorName: 'FlowTech LLC'     },
  { teamId: 'team2-h1', projectId: 'proj-002', tradeId: 'trade2-hvac',  teamName: 'HVAC Team',       subcontractorName: 'AirPro Services'  },
  { teamId: 'team2-f1', projectId: 'proj-002', tradeId: 'trade2-fin',   teamName: 'Finishing Crew',  subcontractorName: null               },
]

// 10 weekly periods: Sep 8 – Nov 14 2025
export const MOCK_TAKT_PERIODS_2: TaktPeriod[] = [
  { taktPeriodId: 'tp2-1',  projectId: 'proj-002', label: 'T1',  startDate: '2025-09-08', endDate: '2025-09-12', sequenceNo: 1  },
  { taktPeriodId: 'tp2-2',  projectId: 'proj-002', label: 'T2',  startDate: '2025-09-15', endDate: '2025-09-19', sequenceNo: 2  },
  { taktPeriodId: 'tp2-3',  projectId: 'proj-002', label: 'T3',  startDate: '2025-09-22', endDate: '2025-09-26', sequenceNo: 3  },
  { taktPeriodId: 'tp2-4',  projectId: 'proj-002', label: 'T4',  startDate: '2025-09-29', endDate: '2025-10-03', sequenceNo: 4  },
  { taktPeriodId: 'tp2-5',  projectId: 'proj-002', label: 'T5',  startDate: '2025-10-06', endDate: '2025-10-10', sequenceNo: 5  },
  { taktPeriodId: 'tp2-6',  projectId: 'proj-002', label: 'T6',  startDate: '2025-10-13', endDate: '2025-10-17', sequenceNo: 6  },
  { taktPeriodId: 'tp2-7',  projectId: 'proj-002', label: 'T7',  startDate: '2025-10-20', endDate: '2025-10-24', sequenceNo: 7  },
  { taktPeriodId: 'tp2-8',  projectId: 'proj-002', label: 'T8',  startDate: '2025-10-27', endDate: '2025-10-31', sequenceNo: 8  },
  { taktPeriodId: 'tp2-9',  projectId: 'proj-002', label: 'T9',  startDate: '2025-11-03', endDate: '2025-11-07', sequenceNo: 9  },
  { taktPeriodId: 'tp2-10', projectId: 'proj-002', label: 'T10', startDate: '2025-11-10', endDate: '2025-11-14', sequenceNo: 10 },
]

function resolveLocation2(locationId: string): ResolvedLocation | null {
  const l = MOCK_LOCATIONS_2.find(x => x.locationId === locationId)
  if (!l) return null
  return { locationId: l.locationId, locationName: l.locationName, fullPath: l.fullPath }
}
function resolveTrade2(tradeId: string): ResolvedTrade | null {
  const t = MOCK_TRADES_2.find(x => x.tradeId === tradeId)
  if (!t) return null
  return { tradeId: t.tradeId, tradeName: t.tradeName, color: t.color }
}
function resolveTeam2(teamId: string | null): ResolvedTeam | null {
  if (!teamId) return null
  const t = MOCK_TEAMS_2.find(x => x.teamId === teamId)
  if (!t) return null
  return { teamId: t.teamId, teamName: t.teamName }
}
function resolvePeriod2(taktPeriodId: string | null): ResolvedPeriod | null {
  if (!taktPeriodId) return null
  const p = MOCK_TAKT_PERIODS_2.find(x => x.taktPeriodId === taktPeriodId)
  if (!p) return null
  return { taktPeriodId: p.taktPeriodId, label: p.label, sequenceNo: p.sequenceNo }
}

function makeEvent2(e: {
  id:            string
  title:         string
  type:          CalendarEvent['eventType']
  status:        CalendarEvent['status']
  start:         string
  end:           string
  locId:         string
  tpId:          string
  tradeId:       string
  teamId?:       string
  blockerReason?: string
  notes?:        string
}): CalendarEvent {
  return {
    eventId:       e.id,
    projectId:     'proj-002',
    title:         e.title,
    description:   null,
    eventType:     e.type,
    status:        e.status,
    startDatetime: e.start,
    endDatetime:   e.end,
    isAllDay:      false,
    locationId:    e.locId,
    taktPeriodId:  e.tpId,
    tradeId:       e.tradeId,
    teamId:        e.teamId ?? null,
    blockerReason: e.blockerReason ?? null,
    notes:         e.notes ?? null,
    createdBy:     'user-001',
    createdAt:     '2025-08-15T10:00:00.000Z',
    updatedAt:     '2025-08-15T10:00:00.000Z',
    location:      resolveLocation2(e.locId),
    trade:         resolveTrade2(e.tradeId),
    team:          resolveTeam2(e.teamId ?? null),
    taktPeriod:    resolvePeriod2(e.tpId),
  }
}

// Renovation flow: Demo → Elec → Plumbing → HVAC → Finishing, floor by floor
export const MOCK_EVENTS_2: CalendarEvent[] = [
  // ── Ground Floor East Wing ──
  makeEvent2({ id: 'e2-01', title: 'Demolition — GF East',    type: 'Task',      status: 'Done',      start: '2025-09-08T12:00:00Z', end: '2025-09-08T20:00:00Z', locId: 'loc2-gf-e', tpId: 'tp2-1', tradeId: 'trade2-demo',  teamId: 'team2-d1' }),
  makeEvent2({ id: 'e2-02', title: 'Electrical rough-in — GF East',  type: 'Task', status: 'Done',    start: '2025-09-15T12:00:00Z', end: '2025-09-15T20:00:00Z', locId: 'loc2-gf-e', tpId: 'tp2-2', tradeId: 'trade2-elec',  teamId: 'team2-e1' }),
  makeEvent2({ id: 'e2-03', title: 'Plumbing — GF East',       type: 'Task',      status: 'Done',      start: '2025-09-22T12:00:00Z', end: '2025-09-22T20:00:00Z', locId: 'loc2-gf-e', tpId: 'tp2-3', tradeId: 'trade2-plumb', teamId: 'team2-p1' }),
  makeEvent2({ id: 'e2-04', title: 'HVAC install — GF East',   type: 'Task',      status: 'InProgress', start: '2025-09-29T12:00:00Z', end: '2025-09-29T20:00:00Z', locId: 'loc2-gf-e', tpId: 'tp2-4', tradeId: 'trade2-hvac',  teamId: 'team2-h1' }),
  makeEvent2({ id: 'e2-05', title: 'Finishing — GF East',      type: 'Task',      status: 'Planned',   start: '2025-10-06T12:00:00Z', end: '2025-10-06T20:00:00Z', locId: 'loc2-gf-e', tpId: 'tp2-5', tradeId: 'trade2-fin',   teamId: 'team2-f1' }),

  // ── Ground Floor West Wing (one period behind) ──
  makeEvent2({ id: 'e2-06', title: 'Demolition — GF West',     type: 'Task',      status: 'Done',      start: '2025-09-15T12:00:00Z', end: '2025-09-15T20:00:00Z', locId: 'loc2-gf-w', tpId: 'tp2-2', tradeId: 'trade2-demo',  teamId: 'team2-d2' }),
  makeEvent2({ id: 'e2-07', title: 'Electrical rough-in — GF West', type: 'Task', status: 'Done',      start: '2025-09-22T12:00:00Z', end: '2025-09-22T20:00:00Z', locId: 'loc2-gf-w', tpId: 'tp2-3', tradeId: 'trade2-elec',  teamId: 'team2-e1' }),
  makeEvent2({ id: 'e2-08', title: 'Plumbing — GF West',        type: 'Task',      status: 'Blocked',   start: '2025-09-29T12:00:00Z', end: '2025-09-29T20:00:00Z', locId: 'loc2-gf-w', tpId: 'tp2-4', tradeId: 'trade2-plumb', teamId: 'team2-p1', blockerReason: 'Existing pipe conditions worse than survey indicated — asbestos abatement required before proceeding.' }),
  makeEvent2({ id: 'e2-09', title: 'HVAC install — GF West',    type: 'Task',      status: 'Planned',   start: '2025-10-06T12:00:00Z', end: '2025-10-06T20:00:00Z', locId: 'loc2-gf-w', tpId: 'tp2-5', tradeId: 'trade2-hvac',  teamId: 'team2-h1' }),

  // ── First Floor East Wing ──
  makeEvent2({ id: 'e2-10', title: 'Demolition — F1 East',     type: 'Task',      status: 'Done',      start: '2025-09-22T12:00:00Z', end: '2025-09-22T20:00:00Z', locId: 'loc2-f1-e', tpId: 'tp2-3', tradeId: 'trade2-demo',  teamId: 'team2-d1' }),
  makeEvent2({ id: 'e2-11', title: 'Electrical rough-in — F1 East', type: 'Task', status: 'Ready',     start: '2025-09-29T12:00:00Z', end: '2025-09-29T20:00:00Z', locId: 'loc2-f1-e', tpId: 'tp2-4', tradeId: 'trade2-elec',  teamId: 'team2-e1' }),
  makeEvent2({ id: 'e2-12', title: 'Plumbing — F1 East',        type: 'Task',      status: 'Planned',   start: '2025-10-06T12:00:00Z', end: '2025-10-06T20:00:00Z', locId: 'loc2-f1-e', tpId: 'tp2-5', tradeId: 'trade2-plumb', teamId: 'team2-p1' }),
  makeEvent2({ id: 'e2-13', title: 'HVAC install — F1 East',    type: 'Task',      status: 'Planned',   start: '2025-10-13T12:00:00Z', end: '2025-10-13T20:00:00Z', locId: 'loc2-f1-e', tpId: 'tp2-6', tradeId: 'trade2-hvac',  teamId: 'team2-h1' }),
  makeEvent2({ id: 'e2-14', title: 'Finishing — F1 East',       type: 'Task',      status: 'Planned',   start: '2025-10-20T12:00:00Z', end: '2025-10-20T20:00:00Z', locId: 'loc2-f1-e', tpId: 'tp2-7', tradeId: 'trade2-fin',   teamId: 'team2-f1' }),

  // ── First Floor West Wing ──
  makeEvent2({ id: 'e2-15', title: 'Demolition — F1 West',     type: 'Task',      status: 'Delayed',   start: '2025-09-29T12:00:00Z', end: '2025-09-29T20:00:00Z', locId: 'loc2-f1-w', tpId: 'tp2-4', tradeId: 'trade2-demo',  teamId: 'team2-d2', notes: 'Delayed from T3 — hazmat clearance pending sign-off.' }),
  makeEvent2({ id: 'e2-16', title: 'Electrical rough-in — F1 West', type: 'Task', status: 'Planned',   start: '2025-10-06T12:00:00Z', end: '2025-10-06T20:00:00Z', locId: 'loc2-f1-w', tpId: 'tp2-5', tradeId: 'trade2-elec',  teamId: 'team2-e1' }),
  makeEvent2({ id: 'e2-17', title: 'Plumbing — F1 West',        type: 'Task',      status: 'Planned',   start: '2025-10-13T12:00:00Z', end: '2025-10-13T20:00:00Z', locId: 'loc2-f1-w', tpId: 'tp2-6', tradeId: 'trade2-plumb', teamId: 'team2-p1' }),

  // ── Second Floor (later stages, T5+) ──
  makeEvent2({ id: 'e2-18', title: 'Demolition — F2 East',     type: 'Task',      status: 'Planned',   start: '2025-10-06T12:00:00Z', end: '2025-10-06T20:00:00Z', locId: 'loc2-f2-e', tpId: 'tp2-5', tradeId: 'trade2-demo',  teamId: 'team2-d1' }),
  makeEvent2({ id: 'e2-19', title: 'Demolition — F2 West',     type: 'Task',      status: 'Planned',   start: '2025-10-13T12:00:00Z', end: '2025-10-13T20:00:00Z', locId: 'loc2-f2-w', tpId: 'tp2-6', tradeId: 'trade2-demo',  teamId: 'team2-d2' }),
  makeEvent2({ id: 'e2-20', title: 'Electrical rough-in — F2 East', type: 'Task', status: 'Planned',   start: '2025-10-13T12:00:00Z', end: '2025-10-13T20:00:00Z', locId: 'loc2-f2-e', tpId: 'tp2-6', tradeId: 'trade2-elec',  teamId: 'team2-e1' }),
  makeEvent2({ id: 'e2-21', title: 'Electrical rough-in — F2 West', type: 'Task', status: 'Planned',   start: '2025-10-20T12:00:00Z', end: '2025-10-20T20:00:00Z', locId: 'loc2-f2-w', tpId: 'tp2-7', tradeId: 'trade2-elec',  teamId: 'team2-e1' }),
  makeEvent2({ id: 'e2-22', title: 'Plumbing — F2 East',        type: 'Task',      status: 'Planned',   start: '2025-10-20T12:00:00Z', end: '2025-10-20T20:00:00Z', locId: 'loc2-f2-e', tpId: 'tp2-7', tradeId: 'trade2-plumb', teamId: 'team2-p1' }),
  makeEvent2({ id: 'e2-23', title: 'Plumbing — F2 West',        type: 'Task',      status: 'Planned',   start: '2025-10-27T12:00:00Z', end: '2025-10-27T20:00:00Z', locId: 'loc2-f2-w', tpId: 'tp2-8', tradeId: 'trade2-plumb', teamId: 'team2-p1' }),
  makeEvent2({ id: 'e2-24', title: 'HVAC install — F2 East',    type: 'Task',      status: 'Planned',   start: '2025-10-27T12:00:00Z', end: '2025-10-27T20:00:00Z', locId: 'loc2-f2-e', tpId: 'tp2-8', tradeId: 'trade2-hvac',  teamId: 'team2-h1' }),
  makeEvent2({ id: 'e2-25', title: 'HVAC install — F2 West',    type: 'Task',      status: 'Planned',   start: '2025-11-03T12:00:00Z', end: '2025-11-03T20:00:00Z', locId: 'loc2-f2-w', tpId: 'tp2-9', tradeId: 'trade2-hvac',  teamId: 'team2-h1' }),
  makeEvent2({ id: 'e2-26', title: 'Finishing — F2 East',       type: 'Task',      status: 'Planned',   start: '2025-11-03T12:00:00Z', end: '2025-11-03T20:00:00Z', locId: 'loc2-f2-e', tpId: 'tp2-9', tradeId: 'trade2-fin',   teamId: 'team2-f1' }),
  makeEvent2({ id: 'e2-27', title: 'Finishing — F2 West',       type: 'Task',      status: 'Planned',   start: '2025-11-10T12:00:00Z', end: '2025-11-10T20:00:00Z', locId: 'loc2-f2-w', tpId: 'tp2-10', tradeId: 'trade2-fin',  teamId: 'team2-f1' }),

  // ── Milestones ──
  makeEvent2({ id: 'e2-28', title: 'Ground Floor Handover',     type: 'Milestone', status: 'Planned',   start: '2025-10-10T16:00:00Z', end: '2025-10-10T16:00:00Z', locId: 'loc2-gf',    tpId: 'tp2-5', tradeId: 'trade2-fin' }),
  makeEvent2({ id: 'e2-29', title: 'First Floor Handover',      type: 'Milestone', status: 'Planned',   start: '2025-10-31T16:00:00Z', end: '2025-10-31T16:00:00Z', locId: 'loc2-f1',    tpId: 'tp2-8', tradeId: 'trade2-fin' }),

  // ── Inspections ──
  makeEvent2({ id: 'e2-30', title: 'Fire safety inspection — GF', type: 'Inspection', status: 'Done',   start: '2025-09-12T13:00:00Z', end: '2025-09-12T17:00:00Z', locId: 'loc2-gf',    tpId: 'tp2-1', tradeId: 'trade2-elec' }),
  makeEvent2({ id: 'e2-31', title: 'Structural inspection — F1',  type: 'Inspection', status: 'Planned', start: '2025-10-03T13:00:00Z', end: '2025-10-03T17:00:00Z', locId: 'loc2-f1',    tpId: 'tp2-4', tradeId: 'trade2-demo' }),
]
