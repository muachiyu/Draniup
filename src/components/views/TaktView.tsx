// ─────────────────────────────────────────────────────────────────────────────
// TaktView — the hero view
//
// Two modes:
//   'location' — rows = location hierarchy (default)
//   'team'     — rows = teams grouped by trade
//
// Column width presets: compact (120px) / normal (168px) / wide (220px)
//
// CSS sticky pitfall:
//   Sticky headers ONLY work when the scroll container (overflow:auto) is the
//   DIRECT parent of the grid. Do not wrap the grid in extra divs.
// ─────────────────────────────────────────────────────────────────────────────

import React, { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { EventChip } from '../EventChip'
import { flattenLocationTree, buildTaktMatrix } from '../../utils/locationUtils'
import { isTaktPeriodCurrent } from '../../utils/dateUtils'
import { useCalendarStore } from '../../stores/calendarStore'
import { useSetupStore } from '../../stores/setupStore'
import type { CalendarEvent, Location, TaktPeriod, Trade, Team } from '../../types'
import type { TaktViewMode, TaktColWidth } from '../../stores/calendarStore'

// ─── Layout constants ─────────────────────────────────────────────────────────

const ROW_HEIGHT     = 88   // px
const LOC_COL_WIDTH  = 240  // px
const HEADER_HEIGHT  = 56   // px
const CHIP_OVERFLOW  = 3

const COL_WIDTH_PX: Record<TaktColWidth, number> = {
  compact: 120,
  normal:  168,
  wide:    220,
}

// ─── Props ────────────────────────────────────────────────────────────────────

interface TaktViewProps {
  events:      CalendarEvent[]
  locations:   Location[]
  taktPeriods: TaktPeriod[]
  trades:      Trade[]
  teams:       Team[]
  viewMode:    TaktViewMode
  colWidth:    TaktColWidth
  onEventClick: (eventId: string) => void
  onCellClick:  (locationId: string, period: TaktPeriod) => void
}

// ─── Component ───────────────────────────────────────────────────────────────

export function TaktView({
  events,
  locations,
  taktPeriods,
  trades,
  teams,
  viewMode,
  colWidth,
  onEventClick,
  onCellClick,
}: TaktViewProps) {
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())

  const COL_WIDTH = COL_WIDTH_PX[colWidth]

  const tradeMap = useMemo(
    () => new Map(trades.map(t => [t.tradeId, t])),
    [trades]
  )

  // ── Location mode data ───────────────────────────────────────────────────

  const flatLocations = useMemo(
    () => flattenLocationTree(locations, collapsed),
    [locations, collapsed]
  )

  const locationMatrix = useMemo(
    () => buildTaktMatrix(
      events,
      flatLocations.map(l => l.locationId),
      taktPeriods.map(p => p.taktPeriodId)
    ),
    [events, flatLocations, taktPeriods]
  )

  // ── Team mode data ───────────────────────────────────────────────────────

  const teamMatrix = useMemo(() => {
    const matrix = new Map<string, Map<string, CalendarEvent[]>>()
    for (const team of teams) {
      const periodMap = new Map<string, CalendarEvent[]>()
      for (const p of taktPeriods) periodMap.set(p.taktPeriodId, [])
      matrix.set(team.teamId, periodMap)
    }
    for (const event of events) {
      if (!event.teamId || !event.taktPeriodId) continue
      matrix.get(event.teamId)?.get(event.taktPeriodId)?.push(event)
    }
    return matrix
  }, [events, teams, taktPeriods])

  // Unassigned events (no location or no takt period)
  const unassignedEvents = events.filter(
    e => e.locationId === null || e.taktPeriodId === null
  )
  const unassignedCount = unassignedEvents.length

  const toggleCollapse = (locationId: string) => {
    setCollapsed(prev => {
      const next = new Set(prev)
      next.has(locationId) ? next.delete(locationId) : next.add(locationId)
      return next
    })
  }

  // ── Empty states ────────────────────────────────────────────────────────

  if (taktPeriods.length === 0) {
    return (
      <EmptyState
        icon="calendar"
        heading="No TAKT periods defined"
        body="Add TAKT periods in Project Setup to see the schedule matrix."
      />
    )
  }

  if (viewMode === 'location' && flatLocations.length === 0) {
    return (
      <EmptyState
        icon="map-pin"
        heading="No active locations"
        body="Add locations in Project Setup, then come back to schedule work by location."
      />
    )
  }

  if (viewMode === 'team' && teams.length === 0) {
    return (
      <EmptyState
        icon="users"
        heading="No teams defined"
        body="Add trades and teams in Project Setup to view the schedule by team."
      />
    )
  }

  // ── Grid dimensions ─────────────────────────────────────────────────────

  const totalCols = taktPeriods.length
  const totalRows = viewMode === 'location' ? flatLocations.length : teams.length

  const gridStyle: React.CSSProperties = {
    display:             'grid',
    gridTemplateColumns: `${LOC_COL_WIDTH}px repeat(${totalCols}, ${COL_WIDTH}px)`,
    gridTemplateRows:    `${HEADER_HEIGHT}px repeat(${totalRows}, ${ROW_HEIGHT}px)`,
    width:               'max-content',
    minWidth:            '100%',
  }

  return (
    <div className="flex flex-col h-full">
      {/* Unassigned events notice */}
      {unassignedCount > 0 && (
        <UnassignedNotice
          events={unassignedEvents}
          onEventClick={onEventClick}
        />
      )}

      {/* Scrollable grid — must be direct parent for sticky to work */}
      <div className="flex-1 overflow-auto">
        <div style={gridStyle}>

          {/* ── Corner cell ───────────────────────────────────────────── */}
          <div
            className="sticky left-0 top-0 z-30 bg-muted border-b border-r flex items-end px-3 pb-2"
            style={{ height: HEADER_HEIGHT }}
          >
            <span className="text-xs font-medium text-muted-foreground tracking-wide uppercase">
              {viewMode === 'location' ? 'Location' : 'Team'}
            </span>
          </div>

          {/* ── Period header cells ───────────────────────────────────── */}
          {taktPeriods.map(period => {
            const isCurrent = isTaktPeriodCurrent(period)
            return (
              <div
                key={period.taktPeriodId}
                className={[
                  'sticky top-0 z-20 border-b border-r px-3 py-2 flex flex-col justify-end',
                  isCurrent
                    ? 'bg-primary/5 border-b-2 border-b-primary'
                    : 'bg-muted',
                ].join(' ')}
                style={{ height: HEADER_HEIGHT }}
              >
                <p className={`text-sm font-bold ${isCurrent ? 'text-primary' : 'text-foreground'}`}>
                  {period.label}
                </p>
                <p className="text-[11px] text-muted-foreground leading-tight mt-0.5">
                  {period.startDate} – {period.endDate}
                </p>
              </div>
            )
          })}

          {/* ── Rows ─────────────────────────────────────────────────── */}
          {viewMode === 'location'
            ? flatLocations.map(loc => (
                <React.Fragment key={loc.locationId}>
                  {/* Location name cell */}
                  <div
                    className="sticky left-0 z-10 bg-background border-b border-r flex items-center overflow-hidden"
                    style={{ height: ROW_HEIGHT, paddingLeft: `${8 + loc.depth * 14}px`, paddingRight: 8 }}
                  >
                    {loc.isParent ? (
                      <button
                        onClick={() => toggleCollapse(loc.locationId)}
                        className="shrink-0 mr-1 text-muted-foreground hover:text-foreground transition-colors"
                        aria-label={collapsed.has(loc.locationId) ? 'Expand' : 'Collapse'}
                      >
                        <CollapseIcon expanded={!collapsed.has(loc.locationId)} />
                      </button>
                    ) : (
                      <span className="shrink-0 w-4 mr-1" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm truncate ${loc.depth === 0 ? 'font-semibold' : 'font-normal'}`}>
                        {loc.locationName}
                      </p>
                      {loc.locationType && (
                        <p className="text-[10px] text-muted-foreground leading-none mt-0.5 truncate">
                          {loc.locationType}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Data cells */}
                  {taktPeriods.map(period => {
                    const cellEvents = locationMatrix.get(loc.locationId)?.get(period.taktPeriodId) ?? []
                    return (
                      <TaktCell
                        key={`${loc.locationId}-${period.taktPeriodId}`}
                        events={cellEvents}
                        tradeMap={tradeMap}
                        isParentRow={loc.isParent}
                        onClick={() => onCellClick(loc.locationId, period)}
                        onEventClick={onEventClick}
                      />
                    )
                  })}
                </React.Fragment>
              ))
            : teams.map(team => {
                const trade = tradeMap.get(team.tradeId)
                return (
                  <React.Fragment key={team.teamId}>
                    {/* Team name cell */}
                    <div
                      className="sticky left-0 z-10 bg-background border-b border-r flex items-center gap-2 px-3 overflow-hidden"
                      style={{ height: ROW_HEIGHT }}
                    >
                      {/* Trade color dot */}
                      <span
                        className="shrink-0 w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: trade?.color ?? '#94A3B8' }}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{team.teamName}</p>
                        {trade && (
                          <p className="text-[10px] text-muted-foreground leading-none mt-0.5 truncate">
                            {trade.tradeName}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Data cells */}
                    {taktPeriods.map(period => {
                      const cellEvents = teamMatrix.get(team.teamId)?.get(period.taktPeriodId) ?? []
                      return (
                        <TaktCell
                          key={`${team.teamId}-${period.taktPeriodId}`}
                          events={cellEvents}
                          tradeMap={tradeMap}
                          isParentRow={false}
                          onClick={() => onCellClick('', period)}
                          onEventClick={onEventClick}
                        />
                      )
                    })}
                  </React.Fragment>
                )
              })
          }
        </div>
      </div>
    </div>
  )
}

// ─── UnassignedNotice ─────────────────────────────────────────────────────────

function UnassignedNotice({
  events,
  onEventClick,
}: {
  events: CalendarEvent[]
  onEventClick: (eventId: string) => void
}) {
  const [expanded, setExpanded] = React.useState(false)
  const count = events.length

  return (
    <div className="bg-amber-50 border-b border-amber-200 text-amber-800 text-sm shrink-0">
      <div className="flex items-start gap-2 px-4 py-2">
        <WarningIcon />
        <div className="flex-1 min-w-0">
          {count === 1 ? (
            <span>
              <strong>1 event not shown</strong> —{' '}
              <button
                className="font-medium underline underline-offset-2 hover:text-amber-900"
                onClick={() => onEventClick(events[0].eventId)}
              >
                &ldquo;{events[0].title}&rdquo;
              </button>{' '}
              is missing a location or TAKT period assignment.
            </span>
          ) : (
            <span>
              <strong>{count} events not shown</strong> — missing location or TAKT period assignment.{' '}
              <button
                className="underline underline-offset-2 hover:text-amber-900 font-medium"
                onClick={() => setExpanded(e => !e)}
              >
                {expanded ? 'Hide' : 'View all'}
              </button>
            </span>
          )}
        </div>
      </div>
      {expanded && count > 1 && (
        <div className="px-8 pb-2 flex flex-wrap gap-1.5">
          {events.map(e => (
            <button
              key={e.eventId}
              onClick={() => onEventClick(e.eventId)}
              className="text-xs font-medium bg-amber-100 border border-amber-300 rounded px-2 py-0.5 hover:bg-amber-200 transition-colors truncate max-w-[200px]"
            >
              {e.title}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── TaktCell ────────────────────────────────────────────────────────────────

interface TaktCellProps {
  events:       CalendarEvent[]
  tradeMap:     Map<string, Trade>
  isParentRow:  boolean
  onClick:      () => void
  onEventClick: (eventId: string) => void
}

function TaktCell({ events, tradeMap, isParentRow, onClick, onEventClick }: TaktCellProps) {
  const visible  = events.slice(0, CHIP_OVERFLOW)
  const overflow = events.length - CHIP_OVERFLOW

  return (
    <div
      onClick={onClick}
      className={[
        'border-b border-r px-1 pt-1 pb-0.5 cursor-pointer overflow-hidden',
        'hover:bg-muted/40 transition-colors',
        isParentRow ? 'bg-muted/20' : 'bg-background',
      ].join(' ')}
      style={{ height: ROW_HEIGHT }}
    >
      <div className="flex flex-col gap-0.5 h-full overflow-hidden">
        {visible.map(event => (
          <EventChip
            key={event.eventId}
            event={event}
            variant="compact"
            tradeColor={tradeMap.get(event.tradeId ?? '')?.color ?? '#94A3B8'}
            onClick={e => { e.stopPropagation(); onEventClick(event.eventId) }}
          />
        ))}
        {overflow > 0 && (
          <button
            onClick={e => { e.stopPropagation(); onClick() }}
            className="text-[11px] text-muted-foreground hover:text-foreground px-1 text-left"
          >
            +{overflow} more
          </button>
        )}
      </div>
    </div>
  )
}

// ─── EmptyState ───────────────────────────────────────────────────────────────

type EmptyStateIcon = 'calendar' | 'map-pin' | 'users'

function EmptyState({
  icon,
  heading,
  body,
}: {
  icon:    EmptyStateIcon
  heading: string
  body:    string
}) {
  const navigate = useNavigate()
  const { selectedProjectId } = useCalendarStore()
  const store = useSetupStore()

  function loadDemo() {
    store.resetToDemo()
    // Navigate to first project after reset
    const projects = useSetupStore.getState().projects
    if (projects.length > 0) {
      useCalendarStore.getState().selectProject(projects[0].projectId)
      navigate(`/projects/${projects[0].projectId}/calendar`)
    }
  }

  return (
    <div className="flex flex-col items-center justify-center h-full gap-4 p-8 text-center">
      <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center text-muted-foreground">
        {icon === 'calendar' && (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <rect x="3" y="4" width="18" height="18" rx="2" />
            <line x1="3" y1="9" x2="21" y2="9" />
            <line x1="8" y1="2" x2="8" y2="6" />
            <line x1="16" y1="2" x2="16" y2="6" />
          </svg>
        )}
        {icon === 'map-pin' && (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" />
            <circle cx="12" cy="9" r="2.5" />
          </svg>
        )}
        {icon === 'users' && (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <circle cx="9" cy="7" r="3" />
            <path d="M3 20v-2a6 6 0 0 1 12 0v2" />
            <circle cx="17" cy="8" r="2.5" />
            <path d="M21 20v-1.5a5 5 0 0 0-4-4.9" />
          </svg>
        )}
      </div>
      <div className="space-y-1.5 max-w-xs">
        <p className="text-sm font-semibold">{heading}</p>
        <p className="text-sm text-muted-foreground leading-relaxed">{body}</p>
      </div>
      {selectedProjectId && (
        <button
          onClick={() => navigate(`/projects/${selectedProjectId}/setup`)}
          className="text-sm font-medium px-4 py-2 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
        >
          Go to Setup →
        </button>
      )}
      <button
        onClick={loadDemo}
        className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-2"
      >
        Or load the demo project
      </button>
    </div>
  )
}

// ─── Icons ────────────────────────────────────────────────────────────────────

function CollapseIcon({ expanded }: { expanded: boolean }) {
  return (
    <svg
      width="14" height="14" viewBox="0 0 14 14"
      fill="none" stroke="currentColor" strokeWidth="2"
      className="transition-transform"
      style={{ transform: expanded ? 'rotate(0deg)' : 'rotate(-90deg)' }}
    >
      <polyline points="2 5 7 10 12 5" />
    </svg>
  )
}

function WarningIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="shrink-0">
      <path d="M8 2 L14 13 H2 Z" />
      <line x1="8" y1="7" x2="8" y2="10" />
      <circle cx="8" cy="12" r="0.5" fill="currentColor" />
    </svg>
  )
}
