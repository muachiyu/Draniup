// ─────────────────────────────────────────────────────────────────────────────
// setupStore — mutable CRUD store for all project configuration data.
//
// Single source of truth for projects, locations, trades, teams, taktPeriods,
// and events. Initialized from mock data for the demo project.
// All setup pages and the calendar read/write from here.
// ─────────────────────────────────────────────────────────────────────────────

import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { format, parseISO, addDays, addMonths } from 'date-fns'
import {
  MOCK_PROJECT,
  MOCK_LOCATIONS,
  MOCK_TRADES,
  MOCK_TEAMS,
  MOCK_TAKT_PERIODS,
  MOCK_EVENTS,
  MOCK_PROJECT_2,
  MOCK_LOCATIONS_2,
  MOCK_TRADES_2,
  MOCK_TEAMS_2,
  MOCK_TAKT_PERIODS_2,
  MOCK_EVENTS_2,
} from '../mock-data'
import type {
  Project, Location, Trade, Team, TaktPeriod, CalendarEvent, TaktUnit,
} from '../types'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function uid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

/** Recompute fullPath and depth for every location in the array. */
function recomputePaths(locations: Location[]): Location[] {
  const byId = new Map(locations.map(l => [l.locationId, l]))

  function getPath(locId: string): string {
    const loc = byId.get(locId)
    if (!loc) return ''
    if (!loc.parentLocationId) return loc.locationName
    return `${getPath(loc.parentLocationId)} / ${loc.locationName}`
  }

  function getDepth(locId: string): number {
    const loc = byId.get(locId)
    if (!loc || !loc.parentLocationId) return 0
    return 1 + getDepth(loc.parentLocationId)
  }

  return locations.map(loc => ({
    ...loc,
    fullPath: getPath(loc.locationId),
    depth:    getDepth(loc.locationId),
  }))
}

/** Resolve denormalized relation objects for an event. */
function resolveRelations(
  event: CalendarEvent,
  store: { locations: Location[]; trades: Trade[]; teams: Team[]; taktPeriods: TaktPeriod[] }
): CalendarEvent {
  const loc  = event.locationId   ? store.locations.find(l => l.locationId   === event.locationId)   : null
  const trd  = event.tradeId      ? store.trades.find(t => t.tradeId         === event.tradeId)      : null
  const tm   = event.teamId       ? store.teams.find(t => t.teamId           === event.teamId)       : null
  const tp   = event.taktPeriodId ? store.taktPeriods.find(p => p.taktPeriodId === event.taktPeriodId) : null

  return {
    ...event,
    location:   loc  ? { locationId: loc.locationId, locationName: loc.locationName, fullPath: loc.fullPath } : null,
    trade:      trd  ? { tradeId: trd.tradeId, tradeName: trd.tradeName, color: trd.color }                  : null,
    team:       tm   ? { teamId: tm.teamId, teamName: tm.teamName }                                           : null,
    taktPeriod: tp   ? { taktPeriodId: tp.taktPeriodId, label: tp.label, sequenceNo: tp.sequenceNo }         : null,
  }
}

// ─── Takt period generator ────────────────────────────────────────────────────

export function generateTaktPeriods(
  startDate:  string,
  unit:       TaktUnit,
  count:      number,
  projectId:  string,
  startSeqNo: number = 1,
): TaktPeriod[] {
  const periods: TaktPeriod[] = []
  let start = parseISO(startDate)

  for (let i = 0; i < count; i++) {
    let end: Date
    if      (unit === 'day')   end = start
    else if (unit === 'week')  end = addDays(start, 6)
    else if (unit === '2week') end = addDays(start, 13)
    else                       end = addDays(addMonths(start, 1), -1)

    periods.push({
      taktPeriodId: `tp-${uid()}`,
      projectId,
      label:      `T${startSeqNo + i}`,
      startDate:  format(start, 'yyyy-MM-dd'),
      endDate:    format(end,   'yyyy-MM-dd'),
      sequenceNo: startSeqNo + i,
    })

    start = addDays(end, 1)
  }

  return periods
}

// ─── Store shape ──────────────────────────────────────────────────────────────

interface SetupState {
  projects:    Project[]
  locations:   Location[]
  trades:      Trade[]
  teams:       Team[]
  taktPeriods: TaktPeriod[]
  events:      CalendarEvent[]

  // ── Project ────────────────────────────────────────────────────────────────
  createProject: (data: Omit<Project, 'projectId' | 'createdAt' | 'updatedAt' | 'isActive'>) => Project
  updateProject: (projectId: string, patch: Partial<Project>) => void

  // ── Location ───────────────────────────────────────────────────────────────
  addLocation: (data: {
    projectId:        string
    parentLocationId?: string | null
    locationName:     string
    locationType?:    string | null
    sequenceOrder?:   number
  }) => Location
  updateLocation: (locationId: string, patch: Partial<Pick<Location, 'locationName' | 'locationType' | 'sequenceOrder' | 'isActive'>>) => void
  deleteLocation: (locationId: string) => void

  // ── Trade ──────────────────────────────────────────────────────────────────
  addTrade:    (projectId: string, tradeName: string, color: string) => Trade
  updateTrade: (tradeId: string, patch: Partial<Pick<Trade, 'tradeName' | 'color'>>) => void
  deleteTrade: (tradeId: string) => void

  // ── Team ───────────────────────────────────────────────────────────────────
  addTeam:    (data: { projectId: string; tradeId: string; teamName: string; subcontractorName?: string | null }) => Team
  updateTeam: (teamId: string, patch: Partial<Pick<Team, 'teamName' | 'subcontractorName'>>) => void
  deleteTeam: (teamId: string) => void

  // ── TaktPeriod ─────────────────────────────────────────────────────────────
  addTaktPeriods:   (periods: TaktPeriod[]) => void
  updateTaktPeriod: (taktPeriodId: string, patch: Partial<Pick<TaktPeriod, 'label' | 'startDate' | 'endDate'>>) => void
  deleteTaktPeriod: (taktPeriodId: string) => void
  clearTaktPeriods: (projectId: string) => void

  // ── Event ──────────────────────────────────────────────────────────────────
  addEvent:    (event: CalendarEvent) => void
  updateEvent: (eventId: string, patch: Partial<CalendarEvent>) => void
  deleteEvent: (eventId: string) => void

  // ── Global ─────────────────────────────────────────────────────────────────
  resetToDemo: () => void
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Collect all descendant locationIds recursively. */
function collectDescendants(locationId: string, allLocations: Location[]): string[] {
  const children = allLocations.filter(l => l.parentLocationId === locationId)
  const result: string[] = []
  for (const child of children) {
    result.push(child.locationId)
    result.push(...collectDescendants(child.locationId, allLocations))
  }
  return result
}

// ─── Store ────────────────────────────────────────────────────────────────────

const INITIAL_STATE = {
  projects:    [MOCK_PROJECT, MOCK_PROJECT_2],
  locations:   [...MOCK_LOCATIONS, ...MOCK_LOCATIONS_2],
  trades:      [...MOCK_TRADES, ...MOCK_TRADES_2],
  teams:       [...MOCK_TEAMS, ...MOCK_TEAMS_2],
  taktPeriods: [...MOCK_TAKT_PERIODS, ...MOCK_TAKT_PERIODS_2],
  events:      [...MOCK_EVENTS, ...MOCK_EVENTS_2],
}

export const useSetupStore = create<SetupState>()(
  persist(
    (set, get) => ({
  ...INITIAL_STATE,

  // ── Project ────────────────────────────────────────────────────────────────

  createProject: (data) => {
    const project: Project = {
      ...data,
      projectId: `proj-${uid()}`,
      isActive:  true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    set(s => ({ projects: [...s.projects, project] }))
    return project
  },

  updateProject: (projectId, patch) => {
    set(s => ({
      projects: s.projects.map(p =>
        p.projectId === projectId ? { ...p, ...patch, updatedAt: new Date().toISOString() } : p
      ),
    }))
  },

  // ── Location ───────────────────────────────────────────────────────────────

  addLocation: (data) => {
    const newLoc: Location = {
      locationId:       `loc-${uid()}`,
      projectId:        data.projectId,
      parentLocationId: data.parentLocationId ?? null,
      locationName:     data.locationName,
      locationType:     data.locationType ?? null,
      sequenceOrder:    data.sequenceOrder ?? 0,
      isActive:         true,
      fullPath:         '',   // recomputed below
      depth:            0,    // recomputed below
      createdAt:        new Date().toISOString(),
    }
    const next = recomputePaths([...get().locations, newLoc])
    set({ locations: next })
    return next.find(l => l.locationId === newLoc.locationId)!
  },

  updateLocation: (locationId, patch) => {
    set(s => ({
      locations: recomputePaths(
        s.locations.map(l => l.locationId === locationId ? { ...l, ...patch } : l)
      ),
    }))
  },

  deleteLocation: (locationId) => {
    set(s => {
      const toDelete = new Set([locationId, ...collectDescendants(locationId, s.locations)])
      return {
        locations: recomputePaths(s.locations.filter(l => !toDelete.has(l.locationId))),
      }
    })
  },

  // ── Trade ──────────────────────────────────────────────────────────────────

  addTrade: (projectId, tradeName, color) => {
    const trade: Trade = { tradeId: `trade-${uid()}`, projectId, tradeName, color }
    set(s => ({ trades: [...s.trades, trade] }))
    return trade
  },

  updateTrade: (tradeId, patch) => {
    set(s => ({ trades: s.trades.map(t => t.tradeId === tradeId ? { ...t, ...patch } : t) }))
  },

  deleteTrade: (tradeId) => {
    set(s => ({ trades: s.trades.filter(t => t.tradeId !== tradeId) }))
  },

  // ── Team ───────────────────────────────────────────────────────────────────

  addTeam: (data) => {
    const team: Team = {
      teamId:            `team-${uid()}`,
      projectId:         data.projectId,
      tradeId:           data.tradeId,
      teamName:          data.teamName,
      subcontractorName: data.subcontractorName ?? null,
    }
    set(s => ({ teams: [...s.teams, team] }))
    return team
  },

  updateTeam: (teamId, patch) => {
    set(s => ({ teams: s.teams.map(t => t.teamId === teamId ? { ...t, ...patch } : t) }))
  },

  deleteTeam: (teamId) => {
    set(s => ({ teams: s.teams.filter(t => t.teamId !== teamId) }))
  },

  // ── TaktPeriod ─────────────────────────────────────────────────────────────

  addTaktPeriods: (periods) => {
    set(s => ({ taktPeriods: [...s.taktPeriods, ...periods] }))
  },

  updateTaktPeriod: (taktPeriodId, patch) => {
    set(s => ({
      taktPeriods: s.taktPeriods.map(p =>
        p.taktPeriodId === taktPeriodId ? { ...p, ...patch } : p
      ),
    }))
  },

  deleteTaktPeriod: (taktPeriodId) => {
    set(s => ({ taktPeriods: s.taktPeriods.filter(p => p.taktPeriodId !== taktPeriodId) }))
  },

  clearTaktPeriods: (projectId) => {
    set(s => ({ taktPeriods: s.taktPeriods.filter(p => p.projectId !== projectId) }))
  },

  // ── Event ──────────────────────────────────────────────────────────────────

  addEvent: (event) => {
    const resolved = resolveRelations(event, get())
    set(s => ({ events: [...s.events, resolved] }))
  },

  updateEvent: (eventId, patch) => {
    set(s => {
      const existing = s.events.find(e => e.eventId === eventId)
      if (!existing) return s
      const merged  = { ...existing, ...patch, updatedAt: new Date().toISOString() }
      const resolved = resolveRelations(merged, s)
      return { events: s.events.map(e => e.eventId === eventId ? resolved : e) }
    })
  },

  deleteEvent: (eventId) => {
    set(s => ({ events: s.events.filter(e => e.eventId !== eventId) }))
  },

  resetToDemo: () => {
    set(INITIAL_STATE)
  },
    }),
    {
      name:    'takt-setup-v1',
      storage: createJSONStorage(() => localStorage),
    }
  )
)

// ─── Selectors ────────────────────────────────────────────────────────────────

export function useProjectData(projectId: string | null) {
  return useSetupStore(s => ({
    project:     s.projects.find(p => p.projectId === projectId) ?? null,
    locations:   s.locations.filter(l => l.projectId === projectId),
    trades:      s.trades.filter(t => t.projectId === projectId),
    teams:       s.teams.filter(t => t.projectId === projectId),
    taktPeriods: s.taktPeriods.filter(p => p.projectId === projectId).sort((a, b) => a.sequenceNo - b.sequenceNo),
    events:      s.events.filter(e => e.projectId === projectId),
  }))
}
