// ─────────────────────────────────────────────────────────────────────────────
// DayView — single-column time grid for a specific day
// Reuses the same positioning logic as WeekView (one column instead of seven).
// ─────────────────────────────────────────────────────────────────────────────

import React, { useMemo } from 'react'
import { isToday, format, isSameDay } from 'date-fns'
import { EventChip } from '../EventChip'
import { assignOverlapColumns } from '../../utils/locationUtils'
import {
  TIME_GRID_HOUR_HEIGHT,
  TIME_GRID_START_HOUR,
  TIME_GRID_END_HOUR,
  TIME_GRID_TOTAL_HEIGHT,
  getTimeSlotLabels,
} from '../../utils/dateUtils'
import type { CalendarEvent, Trade } from '../../types'

const TIME_LABEL_WIDTH = 72

function localDateKey(utcIso: string): string {
  const d = new Date(utcIso)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

interface DayViewProps {
  events:      CalendarEvent[]
  trades:      Trade[]
  currentDate: Date
  timezone:    string
  onEventClick: (eventId: string) => void
  onSlotClick:  (datetime: string) => void
}

export function DayView({
  events,
  trades,
  currentDate,
  timezone,
  onEventClick,
  onSlotClick,
}: DayViewProps) {
  const tradeMap = useMemo(
    () => new Map(trades.map(t => [t.tradeId, t])),
    [trades]
  )

  const timeSlots = getTimeSlotLabels(TIME_GRID_START_HOUR, TIME_GRID_END_HOUR)

  const thisDayKey = format(currentDate, 'yyyy-MM-dd')

  // Multi-day events: span more than one calendar day AND cover today
  const multiDayForThisDay = useMemo(() => events.filter(e => {
    const s  = localDateKey(e.startDatetime)
    const en = localDateKey(e.endDatetime)
    return s !== en && thisDayKey >= s && thisDayKey <= en
  }), [events, thisDayKey])

  // Single-day events that start on this day
  const positioned = useMemo(() => {
    const dayEvents = events.filter(e =>
      localDateKey(e.startDatetime) === thisDayKey &&
      localDateKey(e.endDatetime)   === thisDayKey
    )
    return assignOverlapColumns(dayEvents, timezone, 0)
  }, [events, thisDayKey, timezone])

  const today = isToday(currentDate)

  return (
    <div className="flex flex-col h-full">
      {/* ── Day header ─────────────────────────────────────────────────── */}
      <div
        className="flex items-end pb-2 pt-3 shrink-0 border-b"
        style={{ paddingLeft: TIME_LABEL_WIDTH }}
      >
        <div>
          <p className="text-xs text-muted-foreground uppercase font-medium">
            {format(currentDate, 'EEEE')}
          </p>
          <p className={[
            'text-3xl font-bold leading-none mt-0.5',
            today ? 'text-primary' : 'text-foreground',
          ].join(' ')}>
            {format(currentDate, 'd')}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            {format(currentDate, 'MMMM yyyy')}
          </p>
        </div>
      </div>

      {/* ── Multi-day / all-day events banner ───────────────────────────── */}
      {multiDayForThisDay.length > 0 && (
        <div className="shrink-0 border-b bg-muted/10 space-y-px px-1 py-0.5" style={{ paddingLeft: TIME_LABEL_WIDTH }}>
          {multiDayForThisDay.map(e => {
            const color = tradeMap.get(e.tradeId ?? '')?.color ?? '#94A3B8'
            return (
              <button
                key={e.eventId}
                onClick={() => onEventClick(e.eventId)}
                className="w-full text-left text-[11px] font-medium px-2 py-1 rounded text-white truncate leading-none"
                style={{ backgroundColor: color }}
                title={e.title}
              >
                {e.title}
              </button>
            )
          })}
        </div>
      )}

      {/* ── Empty state ─────────────────────────────────────────────────── */}
      {positioned.length === 0 && multiDayForThisDay.length === 0 && (
        <div className="flex items-center justify-center py-8 text-sm text-muted-foreground text-center px-6">
          No events scheduled for this day. Use the date navigator above to find scheduled work.
        </div>
      )}

      {/* ── Scrollable time grid ────────────────────────────────────────── */}
      <div className="flex-1 overflow-auto">
        <div className="flex" style={{ height: TIME_GRID_TOTAL_HEIGHT }}>

          {/* Time labels */}
          <div className="shrink-0 relative" style={{ width: TIME_LABEL_WIDTH }}>
            {timeSlots.map((label, i) => (
              <div
                key={label}
                className="absolute right-2 text-[11px] text-muted-foreground"
                style={{ top: i * TIME_GRID_HOUR_HEIGHT - 7 }}
              >
                {label}
              </div>
            ))}
          </div>

          {/* Single day column */}
          <div
            className="flex-1 relative border-l"
            style={{ height: TIME_GRID_TOTAL_HEIGHT }}
            onClick={e => {
              const rect = (e.currentTarget as HTMLDivElement).getBoundingClientRect()
              const y    = e.clientY - rect.top
              const clickedMinutes = (y / TIME_GRID_HOUR_HEIGHT) * 60
              const roundedMinutes = Math.round(clickedMinutes / 30) * 30
              const totalMins = TIME_GRID_START_HOUR * 60 + roundedMinutes
              const h = Math.floor(totalMins / 60)
              const m = totalMins % 60
              const datetime = new Date(currentDate)
              datetime.setHours(h, m, 0, 0)
              onSlotClick(datetime.toISOString())
            }}
          >
            {/* Hour lines */}
            {timeSlots.map((_, i) => (
              <div
                key={i}
                className="absolute left-0 right-0 border-t border-border/50"
                style={{ top: i * TIME_GRID_HOUR_HEIGHT }}
              />
            ))}

            {/* Current time indicator (today only) */}
            {today && <CurrentTimeIndicator />}

            {/* Event blocks */}
            {positioned.map(({ event, top, height, columnIndex, totalColumns }) => {
              const colWidth = 100 / totalColumns
              return (
                <EventChip
                  key={event.eventId}
                  event={event}
                  variant="block"
                  tradeColor={tradeMap.get(event.tradeId ?? '')?.color ?? '#94A3B8'}
                  onClick={e => { e.stopPropagation(); onEventClick(event.eventId) }}
                  style={{
                    top,
                    height,
                    left:  `${columnIndex * colWidth + 1}%`,
                    width: `${colWidth - 1}%`,
                  }}
                />
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Current time indicator ───────────────────────────────────────────────────

function CurrentTimeIndicator() {
  const now = new Date()
  const minutesFromStart = (now.getHours() - TIME_GRID_START_HOUR) * 60 + now.getMinutes()
  const top = (minutesFromStart / 60) * TIME_GRID_HOUR_HEIGHT

  if (top < 0 || top > TIME_GRID_TOTAL_HEIGHT) return null

  return (
    <div
      className="absolute left-0 right-0 z-10 pointer-events-none"
      style={{ top }}
    >
      <div className="relative flex items-center">
        <div className="h-2 w-2 rounded-full bg-red-500 shrink-0" />
        <div className="flex-1 h-px bg-red-500" />
      </div>
    </div>
  )
}
