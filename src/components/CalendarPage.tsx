// ─────────────────────────────────────────────────────────────────────────────
// CalendarPage — the main working view of the TAKT app
//
// Layout:
//   [FilterPanel?] [CalendarHeader + ActiveView + EventSidePanel?]
//
// All data fetching happens here; views receive pre-fetched data as props.
// ─────────────────────────────────────────────────────────────────────────────

import React, { useMemo, useCallback, useEffect } from 'react'
import { parseISO } from 'date-fns'
import { fromZonedTime } from 'date-fns-tz'
import { useCalendarStore } from '../stores/calendarStore'
import { useCalendarUrlSync } from '../hooks/useCalendarUrlSync'
import { resolveLocationFilter } from '../utils/locationUtils'
import { CalendarHeader } from './CalendarHeader'
import { FilterPanel } from './FilterPanel'
import { TaktView } from './views/TaktView'
import { MonthView } from './views/MonthView'
import { WeekView } from './views/WeekView'
import { DayView } from './views/DayView'
import { EventSidePanel } from './EventSidePanel'
import { QuickCreateModal } from './QuickCreateModal'
import type { CalendarEvent, Location, Trade, Team, TaktPeriod } from '../types'

// ─── Props ────────────────────────────────────────────────────────────────────
// In the real app these come from TanStack Query hooks.
// During mock development, pass MOCK_* values directly.

interface CalendarPageProps {
  events:      CalendarEvent[]
  locations:   Location[]
  trades:      Trade[]
  teams:       Team[]
  taktPeriods: TaktPeriod[]
  timezone:    string           // project timezone e.g. "America/New_York"
  isLoading:   boolean
}

// ─── Component ───────────────────────────────────────────────────────────────

export function CalendarPage({
  events,
  locations,
  trades,
  teams,
  taktPeriods,
  timezone,
  isLoading,
}: CalendarPageProps) {
  useCalendarUrlSync()

  const {
    currentView,
    currentDate,
    filters,
    isFilterPanelOpen,
    selectedEventId,
    quickCreateContext,
    openEventPanel,
    openQuickCreate,
    closeQuickCreate,
    setDate,
    taktViewMode,
    taktColWidth,
  } = useCalendarStore()

  // ── Auto-snap to first event date when Day/Week/Month shows nothing ─────────
  // When currentDate is today (or any date) with no events while the project has
  // events, set currentDate to the date of the first event so the view isn't empty.
  // Only runs when view is day/week/month and only if there are no events near today.
  useEffect(() => {
    if (currentView === 'takt') return
    if (events.length === 0) return

    // Check if any event falls within ±31 days of currentDate
    const anchorMs = currentDate.getTime()
    const withinRange = events.some(e => {
      const diff = Math.abs(new Date(e.startDatetime).getTime() - anchorMs)
      return diff < 31 * 24 * 60 * 60 * 1000
    })

    if (!withinRange) {
      // Snap to date of the first event (chronologically)
      const sorted = [...events].sort(
        (a, b) => new Date(a.startDatetime).getTime() - new Date(b.startDatetime).getTime()
      )
      const firstDate = new Date(sorted[0].startDatetime)
      // Use local-date midnight to avoid isSameDay offset issues
      const snapped = new Date(
        firstDate.getFullYear(),
        firstDate.getMonth(),
        firstDate.getDate(),
      )
      setDate(snapped)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentView]) // only runs when switching views

  // ── Apply filters to events ─────────────────────────────────────────────────
  // Filters are AND logic — each active filter category must match.
  // Location filter expands to include all descendant locations.
  const filteredEvents = useMemo(() => {
    let result = events

    if (filters.statuses.length > 0) {
      result = result.filter(e => filters.statuses.includes(e.status as any))
    }
    if (filters.eventTypes.length > 0) {
      result = result.filter(e => filters.eventTypes.includes(e.eventType as any))
    }
    if (filters.tradeIds.length > 0) {
      result = result.filter(e => e.tradeId != null && filters.tradeIds.includes(e.tradeId))
    }
    if (filters.teamIds.length > 0) {
      result = result.filter(e => e.teamId != null && filters.teamIds.includes(e.teamId))
    }
    if (filters.locationIds.length > 0) {
      // Expand parent selections to include descendant locations
      const expandedIds = new Set(resolveLocationFilter(filters.locationIds, locations))
      result = result.filter(e => e.locationId != null && expandedIds.has(e.locationId))
    }

    return result
  }, [events, filters, locations])

  // Derive the currently selected event from the events array (avoid extra fetch)
  const selectedEvent = selectedEventId
    ? events.find(e => e.eventId === selectedEventId) ?? null
    : null

  // ── TAKT view: period-index-based windowing ───────────────────────────────
  //
  // currentDate is used as an anchor to identify a PAGE of periods, not as a
  // calendar date filter. This way navigation works regardless of whether the
  // project data is in the past, present, or future.
  //
  // Algorithm:
  //   1. Find the first period whose endDate >= currentDate.
  //      That gives us the page index (snapped to TAKT_PAGE_SIZE boundaries).
  //   2. If currentDate is past all periods → show the last page.
  //   3. If currentDate is before all periods → show the first page.

  const TAKT_PAGE_SIZE = 8

  const taktPageStartIdx = useMemo(() => {
    if (taktPeriods.length === 0) return 0
    // Normalise currentDate to midnight for clean comparisons
    const anchor = new Date(currentDate)
    anchor.setHours(0, 0, 0, 0)

    // Find first period whose endDate is on or after the anchor
    const idx = taktPeriods.findIndex(p => parseISO(p.endDate) >= anchor)
    if (idx === -1) {
      // All periods are before anchor → last page
      return Math.max(0, taktPeriods.length - TAKT_PAGE_SIZE)
    }
    // Snap down to the nearest page boundary
    return Math.floor(idx / TAKT_PAGE_SIZE) * TAKT_PAGE_SIZE
  }, [taktPeriods, currentDate])

  const visibleTaktPeriods = useMemo(
    () => taktPeriods.slice(taktPageStartIdx, taktPageStartIdx + TAKT_PAGE_SIZE),
    [taktPeriods, taktPageStartIdx]
  )

  // ── TAKT-aware navigation handlers ───────────────────────────────────────
  // CalendarHeader calls these instead of the generic navigateDate for takt view.
  // Boundary checks for disabled nav arrows
  const canGoPrev = taktPeriods.length === 0 || taktPageStartIdx > 0
  const canGoNext = taktPeriods.length === 0 || taktPageStartIdx + TAKT_PAGE_SIZE < taktPeriods.length

  const handleTaktNavigate = useCallback((direction: 'prev' | 'next' | 'today') => {
    if (taktPeriods.length === 0) return

    if (direction === 'today') {
      // Reset to actual today. The taktPageStartIdx algorithm already handles:
      //   - today within a period  → shows that period's page
      //   - today after all periods → idx=-1 path → max(0, length-PAGE_SIZE) [last full page]
      //   - today before all periods → idx=0 → page 0
      // Previously this tried to snap to a specific period's start date, which
      // caused the last-period page (idx 8-9 for 10 periods) to show only 2 cols.
      setDate(new Date())
      return
    }

    const nextStart = direction === 'next'
      ? taktPageStartIdx + TAKT_PAGE_SIZE
      : taktPageStartIdx - TAKT_PAGE_SIZE
    const clamped = Math.max(0, Math.min(nextStart, taktPeriods.length - 1))
    setDate(parseISO(taktPeriods[clamped].startDate))
  }, [taktPeriods, taktPageStartIdx, setDate])

  return (
    <div className="flex h-screen overflow-hidden bg-background text-foreground">
      {/* ── Filter sidebar — inline on md+, overlay drawer on small screens ── */}
      {isFilterPanelOpen && (
        <>
          {/* Backdrop (mobile only) */}
          <div
            className="fixed inset-0 z-40 bg-black/30 md:hidden"
            onClick={() => useCalendarStore.getState().toggleFilterPanel()}
          />
          <aside className={[
            'overflow-y-auto border-r bg-background',
            // On small screens: fixed drawer from left; on md+: inline sidebar
            'fixed inset-y-0 left-0 z-50 w-72 md:relative md:z-auto md:w-60 md:shrink-0',
          ].join(' ')}>
            <FilterPanel
              locations={locations.filter(l => l.isActive)}
              trades={trades}
              teams={teams}
            />
          </aside>
        </>
      )}

      {/* ── Main content ────────────────────────────────────────────────── */}
      <div className="flex flex-col flex-1 min-w-0">
        <CalendarHeader
          taktPeriods={visibleTaktPeriods}
          onTaktNavigate={currentView === 'takt' ? handleTaktNavigate : undefined}
          canGoPrev={canGoPrev}
          canGoNext={canGoNext}
        />

        <div className="flex flex-1 overflow-hidden">
          {/* Active calendar view */}
          <main className="flex-1 overflow-auto relative">
            {isLoading ? (
              <CalendarSkeleton view={currentView} />
            ) : (
              <>
                {currentView === 'day' && (
                  <DayView
                    events={filteredEvents}
                    trades={trades}
                    currentDate={currentDate}
                    timezone={timezone}
                    onEventClick={openEventPanel}
                    onSlotClick={(datetime) =>
                      openQuickCreate({
                        startDatetime: datetime,
                        endDatetime:   addHour(datetime),
                      })
                    }
                  />
                )}

                {currentView === 'week' && (
                  <WeekView
                    events={filteredEvents}
                    trades={trades}
                    currentDate={currentDate}
                    timezone={timezone}
                    onEventClick={openEventPanel}
                    onSlotClick={(datetime) =>
                      openQuickCreate({
                        startDatetime: datetime,
                        endDatetime:   addHour(datetime),
                      })
                    }
                  />
                )}

                {currentView === 'month' && (
                  <MonthView
                    events={filteredEvents}
                    trades={trades}
                    currentDate={currentDate}
                    timezone={timezone}
                    onEventClick={openEventPanel}
                    onDayClick={(date) =>
                      openQuickCreate({
                        startDatetime: toAllDayStart(date, timezone),
                        endDatetime:   toAllDayEnd(date, timezone),
                      })
                    }
                  />
                )}

                {currentView === 'takt' && (
                  <TaktView
                    events={filteredEvents}
                    locations={locations.filter(l => l.isActive)}
                    taktPeriods={visibleTaktPeriods}
                    trades={trades}
                    teams={teams}
                    viewMode={taktViewMode}
                    colWidth={taktColWidth}
                    onEventClick={openEventPanel}
                    onCellClick={(locationId, taktPeriod) =>
                      openQuickCreate({
                        startDatetime: `${taktPeriod.startDate}T12:00:00.000Z`,
                        endDatetime:   `${taktPeriod.startDate}T21:00:00.000Z`,
                        locationId,
                        taktPeriodId:  taktPeriod.taktPeriodId,
                      })
                    }
                  />
                )}
              </>
            )}
          </main>

          {/* Event detail side panel — inline on lg+, overlay on small screens */}
          {selectedEventId && (
            <>
              {/* Backdrop (mobile/tablet) */}
              <div
                className="fixed inset-0 z-40 bg-black/30 lg:hidden"
                onClick={() => useCalendarStore.getState().closeEventPanel()}
              />
              <div className="fixed inset-y-0 right-0 z-50 lg:relative lg:z-auto lg:inset-auto">
                <EventSidePanel
                  event={selectedEvent}
                  trades={trades}
                  teams={teams}
                  taktPeriods={taktPeriods}
                  timezone={timezone}
                />
              </div>
            </>
          )}
        </div>
      </div>

      {/* Quick create modal */}
      {quickCreateContext && (
        <QuickCreateModal
          context={quickCreateContext}
          timezone={timezone}
          onClose={closeQuickCreate}
          onCreated={(eventId) => {
            closeQuickCreate()
            openEventPanel(eventId)
          }}
        />
      )}
    </div>
  )
}

// ─── Loading skeleton ─────────────────────────────────────────────────────────

function CalendarSkeleton({ view }: { view: string }) {
  if (view === 'month') {
    return (
      <div className="grid grid-cols-7 gap-px bg-border h-full">
        {Array.from({ length: 42 }).map((_, i) => (
          <div key={i} className="bg-background p-2 space-y-1">
            <div className="h-4 w-5 bg-muted rounded animate-pulse" />
            <div className="h-5 bg-muted rounded animate-pulse opacity-60" />
            <div className="h-5 bg-muted rounded animate-pulse opacity-40" />
          </div>
        ))}
      </div>
    )
  }

  if (view === 'takt') {
    return (
      <div className="p-4 space-y-2">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="flex gap-2">
            <div className="h-12 w-48 bg-muted rounded animate-pulse" />
            {Array.from({ length: 6 }).map((_, j) => (
              <div
                key={j}
                className="h-12 flex-1 bg-muted rounded animate-pulse"
                style={{ opacity: 1 - j * 0.1 }}
              />
            ))}
          </div>
        ))}
      </div>
    )
  }

  // Day / Week skeleton
  return (
    <div className="flex h-full">
      <div className="w-14 shrink-0" />
      <div className="flex-1 space-y-px pt-2">
        {Array.from({ length: 14 }).map((_, i) => (
          <div key={i} className="h-[60px] relative">
            {i % 3 === 0 && (
              <div
                className="absolute left-2 top-2 bg-muted rounded animate-pulse"
                style={{
                  height: `${60 + Math.random() * 60}px`,
                  width:  `${40 + Math.random() * 40}%`,
                  opacity: 0.5 + Math.random() * 0.3,
                }}
              />
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function addHour(isoString: string): string {
  const d = new Date(isoString)
  d.setHours(d.getHours() + 1)
  return d.toISOString()
}

function toAllDayStart(date: Date, timezone: string): string {
  const str = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}T00:00:00`
  return fromZonedTime(new Date(str), timezone).toISOString()
}

function toAllDayEnd(date: Date, timezone: string): string {
  const str = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}T23:59:59`
  return fromZonedTime(new Date(str), timezone).toISOString()
}
