// ─────────────────────────────────────────────────────────────────────────────
// TAKT MVP — Calendar Zustand Store
//
// All UI state for the calendar module lives here.
// Server state (events, locations, trades, etc.) is managed by TanStack Query.
//
// Persistence:
//   - selectedProjectId + currentView → localStorage (via zustand/middleware persist)
//   - currentDate → NOT persisted (always restores to today)
//   - filters → NOT persisted (synced to URL instead)
//
// URL sync:
//   - currentView, currentDate, and filters are synced to URL params
//   - See useCalendarUrlSync hook
// ─────────────────────────────────────────────────────────────────────────────

import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import {
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  addDays,
  addWeeks,
  addMonths,
  subDays,
  subWeeks,
  subMonths,
} from 'date-fns'
import { EMPTY_FILTERS } from '../types'
import type { CalendarView, EventFilters, QuickCreateContext, EventStatus, EventType } from '../types'

export type TaktViewMode  = 'location' | 'team'
export type TaktColWidth  = 'compact' | 'normal' | 'wide'

// ─── State shape ─────────────────────────────────────────────────────────────

interface CalendarState {
  // Project selection — persisted to localStorage
  selectedProjectId: string | null

  // View navigation
  currentView: CalendarView
  currentDate: Date   // Anchor date. Date range is derived from view + this.

  // Active filters — synced to URL params
  filters: EventFilters

  // Panel state
  isFilterPanelOpen:  boolean
  selectedEventId:    string | null          // null = panel closed
  quickCreateContext: QuickCreateContext | null  // null = modal closed

  // TAKT view configuration
  taktViewMode: TaktViewMode
  taktColWidth: TaktColWidth
}

// ─── Actions shape ────────────────────────────────────────────────────────────

interface CalendarActions {
  // Project
  selectProject: (projectId: string) => void

  // Navigation
  setView:      (view: CalendarView) => void
  setDate:      (date: Date) => void
  navigateDate: (direction: 'prev' | 'next' | 'today') => void

  // Filters
  setFilters:   (patch: Partial<EventFilters>) => void
  clearFilters: () => void

  // Panels
  toggleFilterPanel: () => void
  openEventPanel:    (eventId: string) => void
  closeEventPanel:   () => void
  openQuickCreate:   (context: QuickCreateContext) => void
  closeQuickCreate:  () => void

  // TAKT view configuration
  setTaktViewMode: (mode: TaktViewMode) => void
  setTaktColWidth: (width: TaktColWidth) => void
}

type CalendarStore = CalendarState & CalendarActions

// ─── Store ────────────────────────────────────────────────────────────────────

export const useCalendarStore = create<CalendarStore>()(
  persist(
    (set, get) => ({
      // ── Initial state ──────────────────────────────────────────────────────

      selectedProjectId:  null,
      currentView:        'takt',         // TAKT is the hero view — show first
      currentDate:        new Date(),
      filters:            { ...EMPTY_FILTERS },
      isFilterPanelOpen:  false,
      selectedEventId:    null,
      quickCreateContext: null,
      taktViewMode:       'location',
      taktColWidth:       'normal',

      // ── Project ────────────────────────────────────────────────────────────

      selectProject: (projectId) =>
        set({ selectedProjectId: projectId, selectedEventId: null, quickCreateContext: null }),

      // ── Navigation ─────────────────────────────────────────────────────────

      setView: (view) =>
        set({ currentView: view, selectedEventId: null, quickCreateContext: null }),

      setDate: (date) => set({ currentDate: date }),

      navigateDate: (direction) => {
        const { currentView, currentDate } = get()

        if (direction === 'today') {
          set({ currentDate: new Date() })
          return
        }

        const forward = direction === 'next'

        let next: Date
        switch (currentView) {
          case 'day':
            next = forward ? addDays(currentDate, 1) : subDays(currentDate, 1)
            break
          case 'week':
            next = forward ? addWeeks(currentDate, 1) : subWeeks(currentDate, 1)
            break
          case 'month':
            next = forward ? addMonths(currentDate, 1) : subMonths(currentDate, 1)
            break
          case 'takt':
            // Advance by 3 months — matches the 3-month window in CalendarPage
            next = forward ? addMonths(currentDate, 3) : subMonths(currentDate, 3)
            break
        }
        set({ currentDate: next })
      },

      // ── Filters ────────────────────────────────────────────────────────────

      setFilters: (patch) =>
        set((s) => ({ filters: { ...s.filters, ...patch } })),

      clearFilters: () => set({ filters: { ...EMPTY_FILTERS } }),

      // ── Panels ─────────────────────────────────────────────────────────────

      toggleFilterPanel: () =>
        set((s) => ({ isFilterPanelOpen: !s.isFilterPanelOpen })),

      openEventPanel: (eventId) =>
        set({ selectedEventId: eventId, quickCreateContext: null }),

      closeEventPanel: () => set({ selectedEventId: null }),

      openQuickCreate: (context) =>
        set({ quickCreateContext: context, selectedEventId: null }),

      closeQuickCreate: () => set({ quickCreateContext: null }),

      setTaktViewMode: (mode) => set({ taktViewMode: mode }),
      setTaktColWidth: (width) => set({ taktColWidth: width }),
    }),
    {
      name:    'takt-calendar-v1',
      storage: createJSONStorage(() => localStorage),
      // Only persist project selection and view preference.
      // currentDate always restores to today.
      // Filters are restored from URL params by useCalendarUrlSync.
      partialize: (state) => ({
        selectedProjectId: state.selectedProjectId,
        currentView:       state.currentView,
        taktViewMode:      state.taktViewMode,
        taktColWidth:      state.taktColWidth,
      }),
    }
  )
)

// ─── Selectors ────────────────────────────────────────────────────────────────
// Use these in components instead of accessing state fields directly.
// They are stable references and won't cause unnecessary re-renders.

/** Returns the number of active filters (for the badge on the filter button) */
export function useActiveFilterCount(): number {
  return useCalendarStore((s) =>
    s.filters.locationIds.length +
    s.filters.tradeIds.length +
    s.filters.teamIds.length +
    s.filters.statuses.length +
    s.filters.eventTypes.length
  )
}

/** Returns the date range for the current view + anchor date */
export function useCalendarDateRange(): { startDate: string; endDate: string } | null {
  return useCalendarStore((s) => {
    const { currentView, currentDate } = s
    return getCalendarDateRange(currentView, currentDate)
  })
}

// ─── Pure helpers (also usable outside the store) ────────────────────────────

/** Compute query date range for a given view + anchor date */
export function getCalendarDateRange(
  view: CalendarView,
  date: Date
): { startDate: string; endDate: string } | null {
  switch (view) {
    case 'day':
      return { startDate: toDateStr(date), endDate: toDateStr(date) }
    case 'week': {
      const start = startOfWeek(date, { weekStartsOn: 1 })
      const end   = endOfWeek(date,   { weekStartsOn: 1 })
      return { startDate: toDateStr(start), endDate: toDateStr(end) }
    }
    case 'month': {
      const start = startOfWeek(startOfMonth(date), { weekStartsOn: 1 })
      const end   = endOfWeek(endOfMonth(date),     { weekStartsOn: 1 })
      return { startDate: toDateStr(start), endDate: toDateStr(end) }
    }
    case 'takt':
      // TAKT view derives its date range from the loaded takt periods array.
      // Return null here; TaktView passes startDate/endDate from taktPeriods[0/N].
      return null
  }
}

/** Format a Date as "YYYY-MM-DD" in LOCAL timezone (not UTC).
 *  Used for URL params and display labels. Keeps consistency with
 *  isSameDay() and date-fns functions that also work in local time.
 */
export function toDateStr(d: Date): string {
  const y   = d.getFullYear()
  const m   = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/** Format a Date as a human-readable label per view */
export function formatDateRangeLabel(view: CalendarView, date: Date): string {
  switch (view) {
    case 'day':
      return date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
    case 'week': {
      const start = startOfWeek(date, { weekStartsOn: 1 })
      const end   = endOfWeek(date,   { weekStartsOn: 1 })
      const startLabel = start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
      const endLabel   = end.toLocaleDateString('en-US',   { month: 'short', day: 'numeric', year: 'numeric' })
      return `${startLabel} – ${endLabel}`
    }
    case 'month':
      return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    case 'takt':
      return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
  }
}

// ─── URL sync hook (to be placed in apps/web/src/hooks/) ─────────────────────
// Paste this into useCalendarUrlSync.ts in the frontend app.

/*
import { useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useCalendarStore } from '@/stores/calendarStore'
import type { CalendarView, EventStatus, EventType } from '@takt/types'

export function useCalendarUrlSync() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { setView, setDate, setFilters, currentView, currentDate, filters } = useCalendarStore()

  // Read URL → store on mount only
  useEffect(() => {
    const view  = searchParams.get('view') as CalendarView | null
    const date  = searchParams.get('date')
    if (view) setView(view)
    if (date) setDate(new Date(date))

    const statuses    = searchParams.get('statuses')?.split(',').filter(Boolean) as EventStatus[]
    const tradeIds    = searchParams.get('tradeIds')?.split(',').filter(Boolean) ?? []
    const teamIds     = searchParams.get('teamIds')?.split(',').filter(Boolean) ?? []
    const locationIds = searchParams.get('locationIds')?.split(',').filter(Boolean) ?? []
    const eventTypes  = searchParams.get('eventTypes')?.split(',').filter(Boolean) as EventType[]

    if (statuses?.length)    setFilters({ statuses })
    if (tradeIds?.length)    setFilters({ tradeIds })
    if (teamIds?.length)     setFilters({ teamIds })
    if (locationIds?.length) setFilters({ locationIds })
    if (eventTypes?.length)  setFilters({ eventTypes })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []) // intentionally only on mount

  // Write store → URL on state change
  useEffect(() => {
    const params = new URLSearchParams()
    params.set('view', currentView)
    params.set('date', toDateStr(currentDate))
    if (filters.statuses.length)    params.set('statuses',    filters.statuses.join(','))
    if (filters.tradeIds.length)    params.set('tradeIds',    filters.tradeIds.join(','))
    if (filters.teamIds.length)     params.set('teamIds',     filters.teamIds.join(','))
    if (filters.locationIds.length) params.set('locationIds', filters.locationIds.join(','))
    if (filters.eventTypes.length)  params.set('eventTypes',  filters.eventTypes.join(','))
    setSearchParams(params, { replace: true })
  }, [currentView, currentDate, filters, setSearchParams])
}
*/
