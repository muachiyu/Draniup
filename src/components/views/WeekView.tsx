// ─────────────────────────────────────────────────────────────────────────────
// WeekView — 7-column time grid (Mon–Sun)
//
// Events are positioned absolutely within each day column based on their
// start/end time. Overlapping events are split into equal-width columns.
//
// Time grid range: 06:00–20:00 (configurable via TIME_GRID_* constants in dateUtils)
// ─────────────────────────────────────────────────────────────────────────────

import React, { useMemo } from 'react'
import {
  startOfWeek, endOfWeek, eachDayOfInterval,
  isToday, format, isSameDay,
} from 'date-fns'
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

const TIME_LABEL_WIDTH = 72   // px — left column width

/** Local-timezone date key for an ISO string, for same-day comparisons */
function localDateKey(utcIso: string): string {
  const d = new Date(utcIso)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

interface WeekViewProps {
  events:      CalendarEvent[]
  trades:      Trade[]
  currentDate: Date
  timezone:    string
  onEventClick: (eventId: string) => void
  onSlotClick:  (datetime: string) => void  // UTC ISO of clicked slot
}

export function WeekView({
  events,
  trades,
  currentDate,
  timezone,
  onEventClick,
  onSlotClick,
}: WeekViewProps) {
  const weekDays = useMemo(() => {
    const start = startOfWeek(currentDate, { weekStartsOn: 1 })
    const end   = endOfWeek(currentDate,   { weekStartsOn: 1 })
    return eachDayOfInterval({ start, end })
  }, [currentDate])

  const tradeMap = useMemo(
    () => new Map(trades.map(t => [t.tradeId, t])),
    [trades]
  )

  const timeSlots = getTimeSlotLabels(TIME_GRID_START_HOUR, TIME_GRID_END_HOUR)

  // Separate multi-day events (span >1 calendar day) from single-day events
  const { multiDayEvents, singleDayEvents } = useMemo(() => {
    const multi: CalendarEvent[] = []
    const single: CalendarEvent[] = []
    for (const e of events) {
      if (localDateKey(e.startDatetime) !== localDateKey(e.endDatetime)) {
        multi.push(e)
      } else {
        single.push(e)
      }
    }
    return { multiDayEvents: multi, singleDayEvents: single }
  }, [events])

  // Group single-day events by day and compute overlap columns
  const positionedByDay = useMemo(() => {
    const result = new Map<string, ReturnType<typeof assignOverlapColumns>>()
    for (const [dayIndex, day] of weekDays.entries()) {
      const dayKey    = format(day, 'yyyy-MM-dd')
      const dayEvents = singleDayEvents.filter(e =>
        isSameDay(new Date(e.startDatetime), day)
      )
      result.set(dayKey, assignOverlapColumns(dayEvents, timezone, dayIndex))
    }
    return result
  }, [singleDayEvents, weekDays, timezone])

  // Multi-day events visible on this week (for all-day banner)
  const weekStart = weekDays[0]
  const weekEnd   = weekDays[weekDays.length - 1]
  const weekStartKey = format(weekStart, 'yyyy-MM-dd')
  const weekEndKey   = format(weekEnd,   'yyyy-MM-dd')
  const visibleMultiDay = useMemo(() => multiDayEvents.filter(e => {
    const s = localDateKey(e.startDatetime)
    const en = localDateKey(e.endDatetime)
    return s <= weekEndKey && en >= weekStartKey
  }), [multiDayEvents, weekStartKey, weekEndKey])

  return (
    <div className="flex flex-col h-full">
      {/* ── Day column headers ──────────────────────────────────────────── */}
      <div
        className="flex shrink-0 border-b"
        style={{ paddingLeft: TIME_LABEL_WIDTH }}
      >
        {weekDays.map(day => {
          const today = isToday(day)
          return (
            <div
              key={format(day, 'yyyy-MM-dd')}
              className="flex-1 py-2 text-center"
            >
              <p className="text-xs text-muted-foreground uppercase font-medium">
                {format(day, 'EEE')}
              </p>
              <p className={[
                'text-lg font-semibold leading-none mt-0.5',
                today ? 'text-primary' : 'text-foreground',
              ].join(' ')}>
                {format(day, 'd')}
              </p>
            </div>
          )
        })}
      </div>

      {/* ── All-day / multi-day event banner ────────────────────────────── */}
      {visibleMultiDay.length > 0 && (
        <div className="flex shrink-0 border-b bg-muted/10" style={{ paddingLeft: TIME_LABEL_WIDTH }}>
          {weekDays.map(day => {
            const dayKey = format(day, 'yyyy-MM-dd')
            const dayMulti = visibleMultiDay.filter(e => {
              const s  = localDateKey(e.startDatetime)
              const en = localDateKey(e.endDatetime)
              return dayKey >= s && dayKey <= en
            })
            return (
              <div key={dayKey} className="flex-1 py-0.5 px-0.5 min-h-[22px] space-y-px">
                {dayMulti.map(e => {
                  const isStart = localDateKey(e.startDatetime) === dayKey
                  const isEnd   = localDateKey(e.endDatetime)   === dayKey
                  const color   = tradeMap.get(e.tradeId ?? '')?.color ?? '#94A3B8'
                  return (
                    <button
                      key={e.eventId}
                      onClick={() => onEventClick(e.eventId)}
                      className={[
                        'w-full text-left text-[11px] font-medium py-0.5 px-1.5 truncate text-white leading-none',
                        isStart ? 'rounded-l' : '',
                        isEnd   ? 'rounded-r' : '',
                      ].join(' ')}
                      style={{
                        backgroundColor: color,
                        opacity: 0.9,
                        borderRadius: isStart && isEnd ? '3px' : isStart ? '3px 0 0 3px' : isEnd ? '0 3px 3px 0' : '0',
                      }}
                      title={e.title}
                    >
                      {isStart ? e.title : ''}
                    </button>
                  )
                })}
              </div>
            )
          })}
        </div>
      )}

      {/* ── Scrollable time grid ────────────────────────────────────────── */}
      <div className="flex-1 overflow-auto">
        <div className="flex" style={{ height: TIME_GRID_TOTAL_HEIGHT }}>

          {/* Time labels column */}
          <div
            className="shrink-0 relative"
            style={{ width: TIME_LABEL_WIDTH }}
          >
            {timeSlots.map((label, i) => (
              <div
                key={label}
                className="absolute right-2 text-[11px] text-muted-foreground"
                style={{ top: i * TIME_GRID_HOUR_HEIGHT - 7 }}  // -7 to vertically center on the line
              >
                {label}
              </div>
            ))}
          </div>

          {/* Day columns */}
          {weekDays.map(day => {
            const dayKey    = format(day, 'yyyy-MM-dd')
            const positioned = positionedByDay.get(dayKey) ?? []

            return (
              <div
                key={dayKey}
                className="flex-1 relative border-l"
                style={{ height: TIME_GRID_TOTAL_HEIGHT }}
                onClick={e => {
                  // Calculate clicked time from mouse Y position
                  const rect = (e.currentTarget as HTMLDivElement).getBoundingClientRect()
                  const y    = e.clientY - rect.top
                  const clickedMinutes = (y / TIME_GRID_HOUR_HEIGHT) * 60
                  const roundedMinutes = Math.round(clickedMinutes / 30) * 30
                  const totalMins = TIME_GRID_START_HOUR * 60 + roundedMinutes
                  const h = Math.floor(totalMins / 60)
                  const m = totalMins % 60
                  const datetime = new Date(day)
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

                {/* Positioned event chips */}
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
                        left:  `${columnIndex * colWidth}%`,
                        width: `${colWidth}%`,
                        paddingRight: 2,
                      }}
                    />
                  )
                })}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
