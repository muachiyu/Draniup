// ─────────────────────────────────────────────────────────────────────────────
// TAKT MVP — Date Utilities
//
// All date formatting and conversion goes through these functions.
// NEVER format dates inline in components — always use a function from here.
//
// Dependencies: date-fns, date-fns-tz
//   pnpm add date-fns date-fns-tz
// ─────────────────────────────────────────────────────────────────────────────

import {
  format, parseISO, isToday, isSameMonth, isSameDay,
  startOfWeek, endOfWeek, startOfMonth, endOfMonth, eachDayOfInterval,
} from 'date-fns'
import { formatInTimeZone, fromZonedTime, toZonedTime } from 'date-fns-tz'
import type { CalendarEvent, TaktPeriod } from '../types'

// ─── UTC ↔ local datetime-input conversion ────────────────────────────────────

/**
 * Convert a UTC ISO string to the format expected by <input type="datetime-local">.
 * The returned value is in the project's timezone, not the browser's timezone.
 *
 * @example utcToLocalInput('2025-06-03T12:00:00.000Z', 'America/New_York') → '2025-06-03T08:00'
 */
export function utcToLocalInput(utcIso: string, projectTimezone: string): string {
  return formatInTimeZone(parseISO(utcIso), projectTimezone, "yyyy-MM-dd'T'HH:mm")
}

/**
 * Convert a datetime-local input value + project timezone → UTC ISO string.
 * Use this before sending startDatetime/endDatetime to the API.
 *
 * @example localInputToUtc('2025-06-03T08:00', 'America/New_York') → '2025-06-03T12:00:00.000Z'
 */
export function localInputToUtc(localStr: string, projectTimezone: string): string {
  // localStr is "YYYY-MM-DDTHH:mm" (no timezone info)
  return fromZonedTime(new Date(localStr), projectTimezone).toISOString()
}

// ─── Display formatting ───────────────────────────────────────────────────────

/**
 * Format an event's date/time range for display in the side panel.
 * Uses project timezone.
 *
 * @example "Mon, Jun 3 · 8:00 AM – 5:00 PM"
 * @example "Mon, Jun 3 (All Day)" for isAllDay events
 */
export function formatEventDateRange(event: CalendarEvent, projectTimezone: string): string {
  if (event.isAllDay) {
    const dateStr = formatInTimeZone(parseISO(event.startDatetime), projectTimezone, 'EEE, MMM d')
    return `${dateStr} · All Day`
  }

  const start = parseISO(event.startDatetime)
  const end   = parseISO(event.endDatetime)

  const startStr = formatInTimeZone(start, projectTimezone, 'EEE, MMM d · h:mm a')
  const endStr   = isSameDay(
    toZonedTime(start, projectTimezone),
    toZonedTime(end, projectTimezone)
  )
    ? formatInTimeZone(end, projectTimezone, 'h:mm a')        // same day: just the end time
    : formatInTimeZone(end, projectTimezone, 'EEE, MMM d · h:mm a')  // different day: full label

  return `${startStr} – ${endStr}`
}

/**
 * Format a time for display in a time grid cell.
 * @example "8:00 AM"
 */
export function formatTime(utcIso: string, projectTimezone: string): string {
  return formatInTimeZone(parseISO(utcIso), projectTimezone, 'h:mm a')
}

/**
 * Format a date as "Jun 3" (short month + day).
 */
export function formatShortDate(utcIso: string, projectTimezone: string): string {
  return formatInTimeZone(parseISO(utcIso), projectTimezone, 'MMM d')
}

/**
 * Format a date as "YYYY-MM-DD" in project timezone.
 * Used as keys in EventsByDay maps.
 */
export function formatDateKey(utcIso: string, projectTimezone: string): string {
  return formatInTimeZone(parseISO(utcIso), projectTimezone, 'yyyy-MM-dd')
}

/**
 * Format a takt period for display in the TAKT view column header.
 * @example "T1 · Jun 2–6"
 */
export function formatTaktPeriodHeader(period: TaktPeriod): string {
  const start = format(parseISO(period.startDate), 'MMM d')
  const end   = format(parseISO(period.endDate),   'd')
  return `${period.label} · ${start}–${end}`
}

// ─── TAKT period utilities ────────────────────────────────────────────────────

/**
 * Returns true if today falls within the given takt period's date range.
 * Used to highlight the current period column.
 */
export function isTaktPeriodCurrent(period: TaktPeriod): boolean {
  const today = new Date()
  const start = parseISO(period.startDate)
  const end   = parseISO(period.endDate)
  return today >= start && today <= end
}

// ─── Calendar grid helpers ────────────────────────────────────────────────────

/**
 * Returns the 42 dates (6 weeks × 7 days) for a month view grid.
 * The grid always starts on Monday and covers the full visible range
 * including days from adjacent months.
 */
export function getMonthGridDates(anchorDate: Date): Date[] {
  const start = startOfWeek(startOfMonth(anchorDate), { weekStartsOn: 1 })
  const end   = endOfWeek(endOfMonth(anchorDate),     { weekStartsOn: 1 })
  return eachDayOfInterval({ start, end })
}

/**
 * Returns the 7 dates for a week view grid (Mon–Sun).
 */
export function getWeekGridDates(anchorDate: Date): Date[] {
  const start = startOfWeek(anchorDate, { weekStartsOn: 1 })
  const end   = endOfWeek(anchorDate,   { weekStartsOn: 1 })
  return eachDayOfInterval({ start, end })
}

/**
 * Generate time slot labels for the Day/Week view left column.
 * Returns labels from startHour to endHour (exclusive), one per hour.
 * @example getTimeSlotLabels(6, 20) → ['6:00 AM', '7:00 AM', ..., '7:00 PM']
 */
export function getTimeSlotLabels(startHour = 6, endHour = 20): string[] {
  const labels: string[] = []
  for (let h = startHour; h < endHour; h++) {
    const ampm  = h < 12 ? 'AM' : 'PM'
    const hour  = h <= 12 ? h : h - 12
    labels.push(`${hour}:00 ${ampm}`)
  }
  return labels
}

// ─── Day/Week positioning math ────────────────────────────────────────────────

const HOUR_HEIGHT    = 60   // px per hour in the time grid
const GRID_START_HR  = 6    // 06:00 AM is the top of the visible grid

/**
 * Compute the top offset (px) for an event in the time grid.
 * Events before GRID_START_HR are clamped to 0.
 */
export function getEventTop(startDatetime: string, projectTimezone: string): number {
  const zoned = toZonedTime(parseISO(startDatetime), projectTimezone)
  const minutesFromGridStart = zoned.getHours() * 60 + zoned.getMinutes() - GRID_START_HR * 60
  return Math.max(0, (minutesFromGridStart / 60) * HOUR_HEIGHT)
}

/**
 * Compute the height (px) for an event in the time grid.
 * Minimum height is 24px (so short events are always clickable).
 */
export function getEventHeight(startDatetime: string, endDatetime: string): number {
  const durationMs   = parseISO(endDatetime).getTime() - parseISO(startDatetime).getTime()
  const durationMins = durationMs / 60000
  return Math.max(24, (durationMins / 60) * HOUR_HEIGHT)
}

export const TIME_GRID_HOUR_HEIGHT   = HOUR_HEIGHT
export const TIME_GRID_START_HOUR    = GRID_START_HR
export const TIME_GRID_END_HOUR      = 20
export const TIME_GRID_TOTAL_HEIGHT  = (TIME_GRID_END_HOUR - TIME_GRID_START_HOUR) * HOUR_HEIGHT
