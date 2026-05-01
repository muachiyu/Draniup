// ─────────────────────────────────────────────────────────────────────────────
// TAKT MVP — Location & TAKT Matrix Utilities
// ─────────────────────────────────────────────────────────────────────────────

import type { Location, CalendarEvent, FlatLocation, TaktMatrix } from '../types'

// ─── Location Tree ────────────────────────────────────────────────────────────

/**
 * Flatten a location tree into a depth-annotated, ordered list.
 *
 * Used for:
 * - TAKT view row list (left column)
 * - Filter panel location checkbox tree
 *
 * The list is sorted by sequenceOrder within each parent group.
 * If a node is in `collapsed`, its children are omitted from the result.
 *
 * @param locations   Flat array of all locations (as returned by the API)
 * @param collapsed   Set of locationIds whose children should be hidden
 * @param parentId    Internal — start with null for the full tree
 * @param depth       Internal — start with 0
 */
export function flattenLocationTree(
  locations: Location[],
  collapsed: Set<string> = new Set(),
  parentId:  string | null = null,
  depth:     number = 0
): FlatLocation[] {
  const children = locations
    .filter(l => l.parentLocationId === parentId)
    .sort((a, b) => a.sequenceOrder - b.sequenceOrder)

  return children.flatMap(loc => {
    const isParent = locations.some(l => l.parentLocationId === loc.locationId)
    const flat: FlatLocation = {
      ...loc,
      depth,
      isParent,
      isExpanded: !collapsed.has(loc.locationId),
    }

    // If this parent is collapsed, include the parent row but skip children
    if (isParent && collapsed.has(loc.locationId)) {
      return [flat]
    }

    return [flat, ...flattenLocationTree(locations, collapsed, loc.locationId, depth + 1)]
  })
}

/**
 * Get all descendant locationIds for a given locationId.
 * Used to expand a selected parent into all its children for filter queries.
 */
export function getDescendantIds(locationId: string, allLocations: Location[]): string[] {
  const directChildren = allLocations.filter(l => l.parentLocationId === locationId)
  return directChildren.flatMap(child => [
    child.locationId,
    ...getDescendantIds(child.locationId, allLocations),
  ])
}

/**
 * Expand a list of selected location IDs to include all their descendants.
 * Call this before building the `locationIds` query param string.
 *
 * @example
 *   // User selected "Floor 1" — expand to include North Wing + South Wing
 *   resolveLocationFilter(['loc-f1'], allLocations)
 *   // → ['loc-f1', 'loc-f1-n', 'loc-f1-s']
 */
export function resolveLocationFilter(
  selectedIds:  string[],
  allLocations: Location[]
): string[] {
  const result = new Set<string>(selectedIds)
  for (const id of selectedIds) {
    getDescendantIds(id, allLocations).forEach(d => result.add(d))
  }
  return Array.from(result)
}

/**
 * Get the depth of a location by walking up the parent chain.
 * Useful for validating max depth (3) when creating new locations.
 */
export function getLocationDepth(locationId: string, allLocations: Location[]): number {
  let depth = 0
  let current: Location | undefined = allLocations.find(l => l.locationId === locationId)
  while (current?.parentLocationId) {
    depth++
    current = allLocations.find(l => l.locationId === current!.parentLocationId)
  }
  return depth
}

/**
 * Returns true if adding a child to the given location would exceed max depth (3).
 */
export function wouldExceedMaxDepth(parentId: string, allLocations: Location[]): boolean {
  return getLocationDepth(parentId, allLocations) >= 2  // depth 2 = 3rd level (max)
}

/**
 * Build a human-readable fullPath string for a location.
 * Used client-side when the API doesn't provide it (e.g., after creating a new location).
 *
 * @example 'Tower A / Floor 1 / North Wing'
 */
export function buildFullPath(locationId: string, allLocations: Location[]): string {
  const parts: string[] = []
  let current: Location | undefined = allLocations.find(l => l.locationId === locationId)

  while (current) {
    parts.unshift(current.locationName)
    current = current.parentLocationId
      ? allLocations.find(l => l.locationId === current!.parentLocationId)
      : undefined
  }

  return parts.join(' / ')
}

// ─── TAKT Matrix ──────────────────────────────────────────────────────────────

/**
 * Build the TAKT matrix for efficient cell rendering.
 *
 * Returns a nested Map:
 *   Map<locationId, Map<taktPeriodId, CalendarEvent[]>>
 *
 * All cells are pre-initialized to empty arrays so cell components can
 * safely access `matrix.get(locId)?.get(periodId) ?? []` without null checks.
 *
 * Events with null locationId or null taktPeriodId are silently skipped.
 * (They appear in Day/Week/Month but not in TAKT view.)
 */
export function buildTaktMatrix(
  events:        CalendarEvent[],
  locationIds:   string[],
  taktPeriodIds: string[]
): TaktMatrix {
  // Initialize all cells to empty arrays
  const matrix: TaktMatrix = new Map()
  for (const locId of locationIds) {
    const row = new Map<string, CalendarEvent[]>()
    for (const periodId of taktPeriodIds) {
      row.set(periodId, [])
    }
    matrix.set(locId, row)
  }

  // Fill cells with events
  for (const event of events) {
    if (!event.locationId || !event.taktPeriodId) continue
    const row  = matrix.get(event.locationId)
    if (!row) continue
    const cell = row.get(event.taktPeriodId)
    if (!cell) continue
    cell.push(event)
  }

  return matrix
}

/**
 * Count events in the TAKT matrix that belong to a parent location row.
 * Used to display aggregate event counts on collapsed parent rows.
 *
 * @param parentLocationId   The parent location's ID
 * @param allLocations       Full location array (to find descendants)
 * @param taktPeriodId       The period column to count in (or null for all periods)
 * @param matrix             The pre-built TaktMatrix
 */
export function countEventsInSubtree(
  parentLocationId: string,
  allLocations:     Location[],
  taktPeriodId:     string | null,
  matrix:           TaktMatrix
): number {
  const descendantIds = getDescendantIds(parentLocationId, allLocations)
  const allIds        = [parentLocationId, ...descendantIds]

  let count = 0
  for (const locId of allIds) {
    const row = matrix.get(locId)
    if (!row) continue
    if (taktPeriodId) {
      count += row.get(taktPeriodId)?.length ?? 0
    } else {
      for (const cell of row.values()) count += cell.length
    }
  }
  return count
}

// ─── Overlap column algorithm for Day/Week view ───────────────────────────────

import type { PositionedEvent } from '../types'
import { getEventTop, getEventHeight } from './dateUtils'

/**
 * Assign overlap columns to a list of events that share the same day column.
 *
 * IMPORTANT: Call this per-day only. Do NOT call on a multi-day event array.
 * Events on different days cannot visually overlap.
 *
 * Algorithm:
 * 1. Sort events by start time.
 * 2. For each event, find the first column whose last event has ended.
 *    If no column has ended, start a new column.
 * 3. Assign totalColumns = number of columns used.
 *
 * Result: each event gets `columnIndex` (0-based) and `totalColumns`.
 * Render width = (1 / totalColumns) of the column width.
 * Render left  = (columnIndex / totalColumns) * columnWidth.
 */
export function assignOverlapColumns(
  dayEvents:       CalendarEvent[],
  projectTimezone: string,
  dayIndex:        number = 0
): PositionedEvent[] {
  const sorted = [...dayEvents].sort((a, b) =>
    new Date(a.startDatetime).getTime() - new Date(b.startDatetime).getTime()
  )

  const positioned: PositionedEvent[] = sorted.map(event => ({
    event,
    dayIndex,
    top:          getEventTop(event.startDatetime, projectTimezone),
    height:       getEventHeight(event.startDatetime, event.endDatetime),
    columnIndex:  0,
    totalColumns: 1,
  }))

  const columns: PositionedEvent[][] = []

  for (const ev of positioned) {
    let placed = false
    for (let i = 0; i < columns.length; i++) {
      const lastInColumn = columns[i][columns[i].length - 1]!
      if (
        new Date(ev.event.startDatetime).getTime() >=
        new Date(lastInColumn.event.endDatetime).getTime()
      ) {
        columns[i].push(ev)
        ev.columnIndex = i
        placed = true
        break
      }
    }
    if (!placed) {
      ev.columnIndex = columns.length
      columns.push([ev])
    }
  }

  const totalColumns = Math.max(1, columns.length)
  positioned.forEach(ev => { ev.totalColumns = totalColumns })

  return positioned
}

// ─── Event grouping for Month view ───────────────────────────────────────────

import type { EventsByDay } from '../types'
import { formatDateKey } from './dateUtils'
import { parseISO, addDays, format as dateFnsFormat, isAfter } from 'date-fns'

/**
 * Group a flat event array by date string for Month view rendering.
 * Keys are "YYYY-MM-DD" in the project's timezone.
 *
 * Multi-day events are added to EVERY day they span, so they visually appear
 * on each covered date cell in the month grid.
 *
 * Sorting within each day:
 * - Multi-day events first (so they appear above single-day events)
 * - Milestones next
 * - Then by startDatetime ascending
 */
export function groupEventsByDay(
  events:          CalendarEvent[],
  projectTimezone: string
): EventsByDay {
  const result: EventsByDay = {}

  for (const event of events) {
    const startKey = formatDateKey(event.startDatetime, projectTimezone)
    const endKey   = formatDateKey(event.endDatetime,   projectTimezone)

    if (startKey === endKey) {
      // Single-day event — original fast path
      if (!result[startKey]) result[startKey] = []
      result[startKey].push(event)
    } else {
      // Multi-day event — add to each day from start to end (inclusive)
      let cursor = parseISO(startKey)
      const endDate = parseISO(endKey)
      while (!isAfter(cursor, endDate)) {
        const key = dateFnsFormat(cursor, 'yyyy-MM-dd')
        if (!result[key]) result[key] = []
        // Avoid duplicates if somehow called twice
        if (!result[key].some(e => e.eventId === event.eventId)) {
          result[key].push(event)
        }
        cursor = addDays(cursor, 1)
      }
    }
  }

  for (const key of Object.keys(result)) {
    result[key].sort((a, b) => {
      // Multi-day events first
      const aMulti = formatDateKey(a.startDatetime, projectTimezone) !== formatDateKey(a.endDatetime, projectTimezone)
      const bMulti = formatDateKey(b.startDatetime, projectTimezone) !== formatDateKey(b.endDatetime, projectTimezone)
      if (aMulti && !bMulti) return -1
      if (!aMulti && bMulti) return 1
      // Milestones before regular tasks
      if (a.eventType === 'Milestone' && b.eventType !== 'Milestone') return -1
      if (b.eventType === 'Milestone' && a.eventType !== 'Milestone') return 1
      return new Date(a.startDatetime).getTime() - new Date(b.startDatetime).getTime()
    })
  }

  return result
}
