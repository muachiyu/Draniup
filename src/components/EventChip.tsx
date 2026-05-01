// ─────────────────────────────────────────────────────────────────────────────
// EventChip — shared event renderer used in ALL calendar views
//
// Variants:
//   'compact' — 1-line chip used in Month cells and TAKT cells
//   'block'   — 2-line block used in Day/Week time grid (absolutely positioned)
//
// The caller is responsible for absolute positioning styles in Day/Week view.
// In Month/TAKT view, the chip fills the natural flow of its container.
// ─────────────────────────────────────────────────────────────────────────────

import React from 'react'
import { STATUS_CONFIG } from '../types'
import type { CalendarEvent } from '../types'

interface EventChipProps {
  event:      CalendarEvent
  variant:    'compact' | 'block'
  tradeColor: string             // hex color from trade (e.g. "#4A90E2")
  onClick:    (e: React.MouseEvent) => void
  style?:     React.CSSProperties  // absolute positioning for Day/Week view
  className?: string
}

export function EventChip({
  event,
  variant,
  tradeColor,
  onClick,
  style,
  className = '',
}: EventChipProps) {
  const isBlocked   = event.status === 'Blocked'
  const isMilestone = event.eventType === 'Milestone'
  const statusCfg   = STATUS_CONFIG[event.status]

  // Blocked events always use red border regardless of trade color
  const borderColor = isBlocked ? '#DC2626' : tradeColor

  // ── Milestone chip (diamond shape, single line) ──────────────────────────
  if (isMilestone) {
    return (
      <div
        onClick={onClick}
        className={[
          'flex items-center gap-1 cursor-pointer select-none',
          'px-1.5 py-0.5 rounded-sm text-xs font-medium',
          'border border-current hover:opacity-80 transition-opacity',
          'overflow-hidden whitespace-nowrap',
          className,
        ].join(' ')}
        style={{
          ...style,
          color:           tradeColor,
          backgroundColor: `${tradeColor}18`,
          borderColor:     tradeColor,
        }}
        title={event.title}
      >
        <span className="shrink-0">◆</span>
        <span className="truncate">{event.title}</span>
      </div>
    )
  }

  // ── Compact chip (Month / TAKT cells) ────────────────────────────────────
  if (variant === 'compact') {
    return (
      <div
        onClick={onClick}
        style={{
          ...style,
          borderLeftColor:  borderColor,
          backgroundColor:  isBlocked ? '#FEF2F2' : '#FFFFFF',
        }}
        className={[
          'relative flex items-center border-l-[3px] rounded-sm cursor-pointer',
          'px-1.5 py-0.5 text-xs leading-tight select-none overflow-hidden',
          'hover:brightness-95 transition-[filter] shadow-sm',
          className,
        ].join(' ')}
        title={event.title}
      >
        <span className="truncate flex-1 font-medium text-gray-800">
          {event.title}
        </span>
        {/* Status dot */}
        <span
          className="shrink-0 ml-1 h-1.5 w-1.5 rounded-full"
          style={{ backgroundColor: statusCfg.color }}
          aria-label={statusCfg.label}
        />
      </div>
    )
  }

  // ── Block chip (Day / Week time grid, absolutely positioned) ─────────────
  return (
    <div
      onClick={onClick}
      style={{
        ...style,
        borderLeftColor:  borderColor,
        backgroundColor:  isBlocked ? '#FEF2F2' : '#F8FAFC',
      }}
      className={[
        'absolute border-l-[3px] rounded-sm cursor-pointer select-none overflow-hidden',
        'px-2 py-1 shadow-sm hover:brightness-95 transition-[filter]',
        'flex flex-col justify-start',
        className,
      ].join(' ')}
      title={event.title}
    >
      {/* Title */}
      <p className="text-xs font-semibold text-gray-800 leading-snug truncate">
        {event.title}
      </p>

      {/* Time range (only shown if there's vertical space) */}
      {(style?.height as number) > 32 && (
        <p className="text-[11px] text-gray-500 leading-none mt-0.5 truncate">
          {formatChipTime(event.startDatetime)}
        </p>
      )}

      {/* Status badge (only shown if there's vertical space) */}
      {(style?.height as number) > 48 && (
        <span
          className="inline-block mt-1 self-start text-[10px] px-1 py-0.5 rounded font-medium leading-none"
          style={{ backgroundColor: statusCfg.bgColor, color: statusCfg.color }}
        >
          {statusCfg.label}
        </span>
      )}

      {/* Blocker icon overlay */}
      {isBlocked && (
        <span
          className="absolute top-1 right-1 text-red-500 text-[10px] font-bold"
          title="Blocked"
        >
          ✕
        </span>
      )}
    </div>
  )
}

// Quick time format without timezone dependency (for the chip — precision not needed)
function formatChipTime(utcIso: string): string {
  const d     = new Date(utcIso)
  const hours = d.getUTCHours()
  const mins  = d.getUTCMinutes()
  const ampm  = hours < 12 ? 'AM' : 'PM'
  const h     = hours === 0 ? 12 : hours > 12 ? hours - 12 : hours
  const m     = mins.toString().padStart(2, '0')
  return `${h}:${m} ${ampm}`
}
