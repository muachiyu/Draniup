// ─────────────────────────────────────────────────────────────────────────────
// MonthView — 6×7 grid calendar
//
// - Shows Mon–Sun column headers
// - 6 rows of day cells (may include adjacent-month days, shown dimmed)
// - Max 3 event chips per cell; "+N more" opens a popover
// - Clicking a day cell (not on an event) triggers quick-create (all-day)
// ─────────────────────────────────────────────────────────────────────────────

import React, { useState, useMemo } from 'react'
import {
  startOfWeek, endOfWeek, startOfMonth, endOfMonth,
  eachDayOfInterval, isSameMonth, isToday, isSameDay, format,
} from 'date-fns'
import { EventChip } from '../EventChip'
import { groupEventsByDay } from '../../utils/locationUtils'
import type { CalendarEvent, Trade } from '../../types'

const DAY_HEADERS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const CHIP_LIMIT  = 3

interface MonthViewProps {
  events:      CalendarEvent[]
  trades:      Trade[]
  currentDate: Date
  timezone:    string
  onEventClick: (eventId: string) => void
  onDayClick:   (date: Date) => void
}

export function MonthView({
  events,
  trades,
  currentDate,
  timezone,
  onEventClick,
  onDayClick,
}: MonthViewProps) {
  const [popoverDate, setPopoverDate] = useState<Date | null>(null)
  const [popoverEvents, setPopoverEvents] = useState<CalendarEvent[]>([])

  const gridDates = useMemo(() => {
    const start = startOfWeek(startOfMonth(currentDate), { weekStartsOn: 1 })
    const end   = endOfWeek(endOfMonth(currentDate),     { weekStartsOn: 1 })
    return eachDayOfInterval({ start, end })
  }, [currentDate])

  const tradeMap = useMemo(
    () => new Map(trades.map(t => [t.tradeId, t])),
    [trades]
  )

  const eventsByDay = useMemo(
    () => groupEventsByDay(events, timezone),
    [events, timezone]
  )

  function handleOverflow(date: Date, dayEvents: CalendarEvent[]) {
    setPopoverDate(date)
    setPopoverEvents(dayEvents)
  }

  function closePopover() {
    setPopoverDate(null)
    setPopoverEvents([])
  }

  return (
    <div className="flex flex-col h-full relative">
      {/* ── Day column headers ─────────────────────────────────────────── */}
      <div className="grid grid-cols-7 border-b shrink-0">
        {DAY_HEADERS.map(day => (
          <div
            key={day}
            className="py-2 text-center text-xs font-semibold text-muted-foreground uppercase tracking-wide"
          >
            {day}
          </div>
        ))}
      </div>

      {/* ── Day cells grid ────────────────────────────────────────────── */}
      <div className="grid grid-cols-7 flex-1 divide-x divide-y border-b">
        {gridDates.map(date => {
          const dateKey    = format(date, 'yyyy-MM-dd')
          const dayEvents  = eventsByDay[dateKey] ?? []
          const inMonth    = isSameMonth(date, currentDate)
          const isCurrentDay = isToday(date)
          const visible    = dayEvents.slice(0, CHIP_LIMIT)
          const overflow   = dayEvents.length - CHIP_LIMIT

          return (
            <div
              key={dateKey}
              onClick={() => onDayClick(date)}
              className={[
                'flex flex-col p-1.5 cursor-pointer min-h-[100px]',
                'hover:bg-muted/30 transition-colors',
                !inMonth && 'opacity-40',
              ].filter(Boolean).join(' ')}
            >
              {/* Date number — left-aligned, consistent with week header columns */}
              <div className="flex items-center mb-1">
                <span
                  className={[
                    'text-xs leading-none h-5 w-5 flex items-center justify-center rounded-full font-medium',
                    isCurrentDay
                      ? 'bg-primary text-primary-foreground font-bold'
                      : 'text-muted-foreground',
                  ].join(' ')}
                >
                  {format(date, 'd')}
                </span>
              </div>

              {/* Event chips */}
              <div className="flex flex-col gap-0.5 flex-1">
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
                    onClick={e => { e.stopPropagation(); handleOverflow(date, dayEvents) }}
                    className="text-left text-[11px] text-muted-foreground hover:text-foreground px-1"
                  >
                    +{overflow} more
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* ── Overflow popover ──────────────────────────────────────────── */}
      {popoverDate && (
        <DayOverflowPopover
          date={popoverDate}
          events={popoverEvents}
          tradeMap={tradeMap}
          onEventClick={onEventClick}
          onClose={closePopover}
        />
      )}
    </div>
  )
}

// ─── Overflow popover ─────────────────────────────────────────────────────────

interface DayOverflowPopoverProps {
  date:         Date
  events:       CalendarEvent[]
  tradeMap:     Map<string, Trade>
  onEventClick: (eventId: string) => void
  onClose:      () => void
}

function DayOverflowPopover({
  date, events, tradeMap, onEventClick, onClose,
}: DayOverflowPopoverProps) {
  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40"
        onClick={onClose}
        aria-hidden
      />

      {/* Popover card */}
      <div className="fixed z-50 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 bg-background border rounded-lg shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-3 py-2 border-b bg-muted/50">
          <span className="text-sm font-semibold">
            {format(date, 'EEEE, MMMM d')}
          </span>
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground text-lg leading-none"
          >
            ×
          </button>
        </div>
        <div className="p-2 space-y-1 max-h-72 overflow-y-auto">
          {events.map(event => (
            <EventChip
              key={event.eventId}
              event={event}
              variant="compact"
              tradeColor={tradeMap.get(event.tradeId ?? '')?.color ?? '#94A3B8'}
              onClick={e => { e.stopPropagation(); onClose(); onEventClick(event.eventId) }}
            />
          ))}
        </div>
      </div>
    </>
  )
}
