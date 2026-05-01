// ─────────────────────────────────────────────────────────────────────────────
// FilterPanel — collapsible left sidebar with all filter controls
//
// Filters: Status, Event Type, Trade, Location (tree)
// All filters are AND logic (event must match every active filter).
// Location filter auto-expands to descendants (resolved before API call).
//
// State: reads and writes to Zustand calendarStore.
// The caller renders this conditionally (only when isFilterPanelOpen).
// ─────────────────────────────────────────────────────────────────────────────

import React, { useState } from 'react'
import { useCalendarStore, useActiveFilterCount } from '../stores/calendarStore'
import { flattenLocationTree } from '../utils/locationUtils'
import { STATUS_CONFIG, EVENT_TYPES, EVENT_STATUSES } from '../types'
import type { Location, Trade, Team, EventStatus, EventType } from '../types'

interface FilterPanelProps {
  locations: Location[]  // active locations only
  trades:    Trade[]
  teams:     Team[]
}

export function FilterPanel({ locations, trades, teams }: FilterPanelProps) {
  const { filters, setFilters, clearFilters } = useCalendarStore()
  const activeCount = useActiveFilterCount()

  // Flatten location tree for display (fully expanded in filter panel)
  const flatLocations = flattenLocationTree(locations)

  // ── Toggle helpers ─────────────────────────────────────────────────────

  function toggleStringFilter(key: 'locationIds' | 'tradeIds' | 'teamIds', value: string) {
    const current = filters[key]
    const next = current.includes(value)
      ? current.filter(v => v !== value)
      : [...current, value]
    setFilters({ [key]: next })
  }

  function toggleStatusFilter(value: EventStatus) {
    const next = filters.statuses.includes(value)
      ? filters.statuses.filter(v => v !== value)
      : [...filters.statuses, value]
    setFilters({ statuses: next })
  }

  function toggleTypeFilter(value: EventType) {
    const next = filters.eventTypes.includes(value)
      ? filters.eventTypes.filter(v => v !== value)
      : [...filters.eventTypes, value]
    setFilters({ eventTypes: next })
  }

  return (
    <div className="flex flex-col h-full">
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-4 py-3 border-b shrink-0">
        <span className="text-sm font-semibold">Filters</span>
        {activeCount > 0 && (
          <button
            onClick={clearFilters}
            className="text-xs text-muted-foreground hover:text-foreground underline-offset-2 hover:underline"
          >
            Clear all
          </button>
        )}
      </div>

      {/* ── Scrollable sections ─────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto py-2">

        {/* ── Status ──────────────────────────────────────────────────── */}
        <FilterSection label="Status" defaultOpen>
          {EVENT_STATUSES.map(status => {
            const cfg     = STATUS_CONFIG[status]
            const checked = filters.statuses.includes(status)
            return (
              <CheckRow
                key={status}
                id={`f-status-${status}`}
                label={cfg.label}
                checked={checked}
                onToggle={() => toggleStatusFilter(status)}
                dot={cfg.bgColor !== '#F1F5F9' ? cfg.bgColor : undefined}
                dotBorder={cfg.borderColor}
              />
            )
          })}
        </FilterSection>

        <Divider />

        {/* ── Event Type ──────────────────────────────────────────────── */}
        <FilterSection label="Event Type">
          {EVENT_TYPES.map(type => (
            <CheckRow
              key={type}
              id={`f-type-${type}`}
              label={type}
              checked={filters.eventTypes.includes(type)}
              onToggle={() => toggleTypeFilter(type)}
            />
          ))}
        </FilterSection>

        <Divider />

        {/* ── Trade ───────────────────────────────────────────────────── */}
        <FilterSection label="Trade">
          {trades.length === 0 ? (
            <p className="text-xs text-muted-foreground px-1">No trades configured.</p>
          ) : (
            trades.map(trade => (
              <CheckRow
                key={trade.tradeId}
                id={`f-trade-${trade.tradeId}`}
                label={trade.tradeName}
                checked={filters.tradeIds.includes(trade.tradeId)}
                onToggle={() => toggleStringFilter('tradeIds', trade.tradeId)}
                colorSwatch={trade.color}
              />
            ))
          )}
        </FilterSection>

        <Divider />

        {/* ── Location ────────────────────────────────────────────────── */}
        <FilterSection label="Location">
          {flatLocations.length === 0 ? (
            <p className="text-xs text-muted-foreground px-1">No active locations.</p>
          ) : (
            flatLocations.map(loc => (
              <div
                key={loc.locationId}
                style={{ paddingLeft: `${loc.depth * 12}px` }}
              >
                <CheckRow
                  id={`f-loc-${loc.locationId}`}
                  label={loc.locationName}
                  checked={filters.locationIds.includes(loc.locationId)}
                  onToggle={() => toggleStringFilter('locationIds', loc.locationId)}
                  secondary={loc.locationType ?? undefined}
                  bold={loc.depth === 0}
                />
              </div>
            ))
          )}
        </FilterSection>
      </div>

      {/* ── Active summary footer ────────────────────────────────────────── */}
      {activeCount > 0 && (
        <div className="px-4 py-2 border-t text-xs text-muted-foreground shrink-0">
          {activeCount} filter{activeCount > 1 ? 's' : ''} active
        </div>
      )}
    </div>
  )
}

// ─── FilterSection ────────────────────────────────────────────────────────────

function FilterSection({
  label,
  children,
  defaultOpen = false,
}: {
  label:        string
  children:     React.ReactNode
  defaultOpen?: boolean
}) {
  const [open, setOpen] = useState(defaultOpen)

  return (
    <div>
      <button
        onClick={() => setOpen(v => !v)}
        className="w-full flex items-center justify-between px-4 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground hover:text-foreground transition-colors"
      >
        {label}
        <svg
          width="12"
          height="12"
          viewBox="0 0 12 12"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          style={{ transform: open ? 'rotate(0)' : 'rotate(-90deg)', transition: 'transform 150ms' }}
        >
          <polyline points="2 4 6 8 10 4" />
        </svg>
      </button>

      {open && (
        <div className="px-4 pb-3 space-y-1">
          {children}
        </div>
      )}
    </div>
  )
}

// ─── CheckRow ─────────────────────────────────────────────────────────────────

function CheckRow({
  id, label, checked, onToggle, colorSwatch, dot, dotBorder, secondary, bold = false,
}: {
  id:           string
  label:        string
  checked:      boolean
  onToggle:     () => void
  colorSwatch?: string   // trade color circle
  dot?:         string   // status dot background color
  dotBorder?:   string
  secondary?:   string   // secondary label (location type)
  bold?:        boolean
}) {
  return (
    <label
      htmlFor={id}
      className="flex items-center gap-2 cursor-pointer group py-0.5"
    >
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={onToggle}
        className="h-3.5 w-3.5 rounded border-border accent-primary cursor-pointer"
      />

      {colorSwatch && (
        <span
          className="h-2.5 w-2.5 rounded-full shrink-0"
          style={{ backgroundColor: colorSwatch }}
        />
      )}

      {dot && (
        <span
          className="h-2 w-2 rounded-full shrink-0 border"
          style={{ backgroundColor: dot, borderColor: dotBorder }}
        />
      )}

      <span className={[
        'text-sm text-foreground truncate group-hover:text-foreground',
        bold ? 'font-medium' : 'font-normal',
      ].join(' ')}>
        {label}
        {secondary && (
          <span className="ml-1 text-muted-foreground text-[11px]">({secondary})</span>
        )}
      </span>
    </label>
  )
}

// ─── Divider ──────────────────────────────────────────────────────────────────

function Divider() {
  return <div className="mx-4 my-1 border-t border-border/50" />
}
