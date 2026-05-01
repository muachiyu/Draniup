// ─────────────────────────────────────────────────────────────────────────────
// TAKT MVP — Shared TypeScript Types
// Used by both frontend components and backend API contracts.
// ─────────────────────────────────────────────────────────────────────────────

// ─── Enums ───────────────────────────────────────────────────────────────────

export type EventType =
  | 'Task'
  | 'Milestone'
  | 'Inspection'
  | 'Blocker'

export type EventStatus =
  | 'Planned'
  | 'Ready'
  | 'InProgress'
  | 'Done'
  | 'Delayed'
  | 'Blocked'

export type TaktUnit = 'day' | 'week' | '2week' | 'month'

export type CalendarView = 'day' | 'week' | 'month' | 'takt'

export const EVENT_TYPES: EventType[] = ['Task', 'Milestone', 'Inspection', 'Blocker']
export const EVENT_STATUSES: EventStatus[] = [
  'Planned', 'Ready', 'InProgress', 'Done', 'Delayed', 'Blocked',
]

// Display config for statuses — used for badges and chips
export const STATUS_CONFIG: Record<
  EventStatus,
  { label: string; color: string; bgColor: string; borderColor: string }
> = {
  Planned:    { label: 'Planned',     color: '#475569', bgColor: '#F1F5F9', borderColor: '#CBD5E1' },
  Ready:      { label: 'Ready',       color: '#1D4ED8', bgColor: '#EFF6FF', borderColor: '#BFDBFE' },
  InProgress: { label: 'In Progress', color: '#B45309', bgColor: '#FFFBEB', borderColor: '#FDE68A' },
  Done:       { label: 'Done',        color: '#15803D', bgColor: '#F0FDF4', borderColor: '#BBF7D0' },
  Delayed:    { label: 'Delayed',     color: '#C2410C', bgColor: '#FFF7ED', borderColor: '#FED7AA' },
  Blocked:    { label: 'Blocked',     color: '#FFFFFF', bgColor: '#DC2626', borderColor: '#DC2626' },
}

// ─── Domain Types ─────────────────────────────────────────────────────────────

export interface User {
  userId:    string
  email:     string
  name:      string
  createdAt: string
}

export interface Project {
  projectId:       string
  projectName:     string
  startDate:       string        // "YYYY-MM-DD"
  targetEndDate:   string | null // "YYYY-MM-DD"
  timezone:        string        // IANA e.g. "America/New_York"
  workingDays:     number[]      // [1..7], Mon=1
  defaultTaktUnit: TaktUnit
  isActive:        boolean
  createdBy:       string        // userId
  createdAt:       string        // ISO UTC
  updatedAt:       string
}

export interface Location {
  locationId:       string
  projectId:        string
  parentLocationId: string | null
  locationName:     string
  locationType:     string | null  // free text: "Floor", "Zone", "Unit"
  sequenceOrder:    number
  isActive:         boolean
  // Computed fields returned by API
  fullPath:         string         // "Tower A / Floor 1 / North Wing"
  depth:            number         // 0 = root
  createdAt:        string
}

export interface Trade {
  tradeId:   string
  projectId: string
  tradeName: string
  color:     string  // "#4A90E2"
}

export interface Team {
  teamId:            string
  projectId:         string
  tradeId:           string
  teamName:          string
  subcontractorName: string | null
}

export interface TaktPeriod {
  taktPeriodId: string
  projectId:    string
  label:        string   // "T1", "Week 3"
  startDate:    string   // "YYYY-MM-DD"
  endDate:      string   // "YYYY-MM-DD"
  sequenceNo:   number
}

// Resolved relation objects embedded in CalendarEvent responses
export interface ResolvedLocation {
  locationId:   string
  locationName: string
  fullPath:     string
}

export interface ResolvedTrade {
  tradeId:   string
  tradeName: string
  color:     string
}

export interface ResolvedTeam {
  teamId:   string
  teamName: string
}

export interface ResolvedPeriod {
  taktPeriodId: string
  label:        string
  sequenceNo:   number
}

// The primary event type used throughout the frontend
export interface CalendarEvent {
  eventId:       string
  projectId:     string
  title:         string
  description:   string | null
  eventType:     EventType
  status:        EventStatus
  startDatetime: string          // ISO UTC
  endDatetime:   string          // ISO UTC
  isAllDay:      boolean
  locationId:    string | null
  taktPeriodId:  string | null
  tradeId:       string | null
  teamId:        string | null
  blockerReason: string | null
  notes:         string | null
  createdBy:     string
  createdAt:     string
  updatedAt:     string
  // Denormalized relations — always present in API responses
  location:   ResolvedLocation | null
  trade:      ResolvedTrade | null
  team:       ResolvedTeam | null
  taktPeriod: ResolvedPeriod | null
}

// ─── Request / DTO Types ──────────────────────────────────────────────────────

export interface CreateProjectRequest {
  projectName:      string
  startDate:        string
  targetEndDate?:   string
  timezone:         string
  workingDays?:     number[]
  defaultTaktUnit?: TaktUnit
}

export type UpdateProjectRequest = Partial<CreateProjectRequest & { isActive: boolean }>

export interface CreateLocationRequest {
  locationName:      string
  parentLocationId?: string
  locationType?:     string
  sequenceOrder?:    number
}

export type UpdateLocationRequest = Partial<{
  locationName:  string
  locationType:  string
  sequenceOrder: number
  isActive:      boolean
}>

export interface CreateTradeRequest {
  tradeName: string
  color:     string
}

export interface CreateTeamRequest {
  teamName:          string
  tradeId:           string
  subcontractorName?: string
}

export interface CreateTaktPeriodRequest {
  label:      string
  startDate:  string
  endDate:    string
  sequenceNo: number
}

export interface CreateEventRequest {
  title:          string
  startDatetime:  string
  endDatetime:    string
  eventType:      EventType
  status:         EventStatus
  isAllDay?:      boolean
  locationId?:    string
  tradeId?:       string
  teamId?:        string
  taktPeriodId?:  string
  description?:   string
  blockerReason?: string
  notes?:         string
}

export type UpdateEventRequest = Partial<CreateEventRequest>

// ─── API Response Wrappers ────────────────────────────────────────────────────

export interface ApiResponse<T> {
  data: T
  meta?: Record<string, unknown>
  warning?: string
}

export interface ApiListResponse<T> {
  data: T[]
  meta: {
    total: number
    [key: string]: unknown
  }
}

export interface ApiError {
  error: {
    code:     string
    message:  string
    details?: Record<string, string[]>
  }
}

export interface CreateEventResponse {
  data: CalendarEvent
  meta: {
    taktPeriodResolved: boolean
  }
}

export interface ListEventsResponse {
  data: CalendarEvent[]
  meta: {
    total:           number
    unassignedCount: number  // events missing locationId OR taktPeriodId
  }
}

// ─── Filter Types ─────────────────────────────────────────────────────────────

export interface EventFilters {
  locationIds: string[]
  tradeIds:    string[]
  teamIds:     string[]
  statuses:    EventStatus[]
  eventTypes:  EventType[]
}

export const EMPTY_FILTERS: EventFilters = {
  locationIds: [],
  tradeIds:    [],
  teamIds:     [],
  statuses:    [],
  eventTypes:  [],
}

// ─── Frontend View Model Types ────────────────────────────────────────────────

// Location with depth info — used for TAKT rows and filter tree
export interface FlatLocation extends Location {
  depth:      number
  isParent:   boolean  // true if this location has children
  isExpanded: boolean  // UI collapse state (not persisted)
}

// Event positioned in a time grid (Day / Week view)
export interface PositionedEvent {
  event:        CalendarEvent
  dayIndex:     number   // 0–6 for week view; always 0 for day view
  top:          number   // px from grid top (computed from startDatetime)
  height:       number   // px height (computed from duration, min 24)
  columnIndex:  number   // horizontal overlap column (0 = leftmost)
  totalColumns: number   // total overlapping columns in this overlap group
}

// Events grouped by date string for Month view
// key: "YYYY-MM-DD" in project timezone
export type EventsByDay = Record<string, CalendarEvent[]>

// Events grouped into TAKT matrix
// Map<locationId, Map<taktPeriodId, CalendarEvent[]>>
export type TaktMatrix = Map<string, Map<string, CalendarEvent[]>>

// Context passed to QuickCreateModal from a cell click
export interface QuickCreateContext {
  startDatetime: string   // UTC ISO pre-filled from click
  endDatetime:   string   // UTC ISO pre-filled
  locationId?:   string   // pre-filled from TAKT row
  taktPeriodId?: string   // pre-filled from TAKT column
}

// ─── Query Param Types ────────────────────────────────────────────────────────

export interface ListEventsParams {
  startDate:      string
  endDate:        string
  locationIds?:   string    // comma-separated UUIDs (already expanded to descendants)
  tradeIds?:      string
  teamIds?:       string
  statuses?:      string
  eventTypes?:    string
  hasTaktPeriod?: 'true'
}
