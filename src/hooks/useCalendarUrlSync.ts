// ─────────────────────────────────────────────────────────────────────────────
// useCalendarUrlSync — bidirectional sync between URL params and Zustand store.
//
// Reads URL → store on mount.
// Writes store → URL on every state change (replace, not push).
//
// URL shape: ?view=takt&date=2025-06-02&statuses=Blocked&tradeIds=uuid1,uuid2
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useCalendarStore, toDateStr } from '../stores/calendarStore'
import type { CalendarView, EventStatus, EventType } from '../types'

const VALID_VIEWS = new Set<string>(['day', 'week', 'month', 'takt'])

export function useCalendarUrlSync() {
  const [searchParams, setSearchParams] = useSearchParams()
  const store = useCalendarStore()

  // ── Read URL → store on mount ───────────────────────────────────────────────
  useEffect(() => {
    const view = searchParams.get('view')
    const date = searchParams.get('date')

    if (view && VALID_VIEWS.has(view)) {
      store.setView(view as CalendarView)
    }
    if (date) {
      // Parse as LOCAL midnight, not UTC midnight.
      // new Date("YYYY-MM-DD") parses as UTC midnight which in negative-offset
      // timezones (e.g. US/ET) becomes the previous calendar day locally, causing
      // isSameDay() comparisons in DayView/WeekView to miss events by one day.
      const parsed = new Date(date + 'T00:00:00')
      if (!isNaN(parsed.getTime())) store.setDate(parsed)
    }

    const statuses    = splitParam(searchParams.get('statuses'))    as EventStatus[]
    const tradeIds    = splitParam(searchParams.get('tradeIds'))
    const teamIds     = splitParam(searchParams.get('teamIds'))
    const locationIds = splitParam(searchParams.get('locationIds'))
    const eventTypes  = splitParam(searchParams.get('eventTypes'))  as EventType[]

    store.setFilters({ statuses, tradeIds, teamIds, locationIds, eventTypes })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []) // only on mount

  // ── Write store → URL on state change ──────────────────────────────────────
  useEffect(() => {
    const { currentView, currentDate, filters } = store
    const params = new URLSearchParams()

    params.set('view', currentView)
    params.set('date', toDateStr(currentDate))

    if (filters.statuses.length)    params.set('statuses',    filters.statuses.join(','))
    if (filters.tradeIds.length)    params.set('tradeIds',    filters.tradeIds.join(','))
    if (filters.teamIds.length)     params.set('teamIds',     filters.teamIds.join(','))
    if (filters.locationIds.length) params.set('locationIds', filters.locationIds.join(','))
    if (filters.eventTypes.length)  params.set('eventTypes',  filters.eventTypes.join(','))

    setSearchParams(params, { replace: true })
  }, [
    store.currentView,
    store.currentDate,
    store.filters,
    setSearchParams,
  ])
}

function splitParam(value: string | null): string[] {
  if (!value) return []
  return value.split(',').filter(Boolean)
}
