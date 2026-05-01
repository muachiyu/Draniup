import { z } from 'zod'

// ─── Reusable primitives ──────────────────────────────────────────────────────

const uuid      = z.string().uuid()
const dateStr   = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be YYYY-MM-DD')
const hexColor  = z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Must be #RRGGBB hex color')
const ianaZone  = z.string().min(1)

// ─── Auth ─────────────────────────────────────────────────────────────────────

export const loginSchema = z.object({
  email:    z.string().email(),
  password: z.string().min(1),
})

// ─── Projects ─────────────────────────────────────────────────────────────────

export const createProjectSchema = z.object({
  projectName:      z.string().trim().min(1).max(200),
  startDate:        dateStr,
  targetEndDate:    dateStr.optional(),
  timezone:         ianaZone,
  workingDays:      z.array(z.number().int().min(1).max(7)).optional(),
  defaultTaktUnit:  z.enum(['day', 'week', '2week', 'month']).optional(),
})

export const updateProjectSchema = createProjectSchema.partial().extend({
  isActive: z.boolean().optional(),
})

// ─── Locations ────────────────────────────────────────────────────────────────

export const createLocationSchema = z.object({
  locationName:      z.string().trim().min(1),
  parentLocationId:  uuid.optional(),
  locationType:      z.string().trim().optional(),
  sequenceOrder:     z.number().int().optional(),
})

export const updateLocationSchema = z.object({
  locationName:  z.string().trim().min(1).optional(),
  locationType:  z.string().trim().optional(),
  sequenceOrder: z.number().int().optional(),
  isActive:      z.boolean().optional(),
})

// ─── Trades ───────────────────────────────────────────────────────────────────

export const createTradeSchema = z.object({
  tradeName: z.string().trim().min(1),
  color:     hexColor,
})

export const updateTradeSchema = createTradeSchema.partial()

// ─── Teams ────────────────────────────────────────────────────────────────────

export const createTeamSchema = z.object({
  teamName:          z.string().trim().min(1),
  tradeId:           uuid,
  subcontractorName: z.string().trim().optional(),
})

export const updateTeamSchema = createTeamSchema.partial()

// ─── Takt Periods ─────────────────────────────────────────────────────────────

export const createTaktPeriodSchema = z.object({
  label:      z.string().trim().min(1),
  startDate:  dateStr,
  endDate:    dateStr,
  sequenceNo: z.number().int().min(1),
}).refine(d => d.endDate > d.startDate, {
  message: 'endDate must be after startDate',
  path:    ['endDate'],
})

export const updateTaktPeriodSchema = z.object({
  label:      z.string().trim().min(1).optional(),
  startDate:  dateStr.optional(),
  endDate:    dateStr.optional(),
  sequenceNo: z.number().int().min(1).optional(),
})

// ─── Events ───────────────────────────────────────────────────────────────────

const EVENT_TYPES   = ['Task', 'Milestone', 'Inspection', 'Blocker'] as const
const EVENT_STATUSES = ['Planned', 'Ready', 'InProgress', 'Done', 'Delayed', 'Blocked'] as const

export const createEventSchema = z.object({
  title:          z.string().trim().min(1).max(200),
  startDatetime:  z.string().datetime(),
  endDatetime:    z.string().datetime(),
  eventType:      z.enum(EVENT_TYPES).default('Task'),
  status:         z.enum(EVENT_STATUSES).default('Planned'),
  isAllDay:       z.boolean().optional(),
  locationId:     uuid.optional(),
  tradeId:        uuid.optional(),
  teamId:         uuid.optional(),
  taktPeriodId:   uuid.optional(),
  description:    z.string().trim().optional(),
  blockerReason:  z.string().trim().optional(),
  notes:          z.string().trim().optional(),
}).refine(d => d.endDatetime >= d.startDatetime, {
  message: 'endDatetime must be >= startDatetime',
  path:    ['endDatetime'],
}).refine(d => d.status !== 'Blocked' || (d.blockerReason && d.blockerReason.length > 0), {
  message: 'blockerReason is required when status is Blocked',
  path:    ['blockerReason'],
})

export const updateEventSchema = z.object({
  title:          z.string().trim().min(1).max(200).optional(),
  startDatetime:  z.string().datetime().optional(),
  endDatetime:    z.string().datetime().optional(),
  eventType:      z.enum(EVENT_TYPES).optional(),
  status:         z.enum(EVENT_STATUSES).optional(),
  isAllDay:       z.boolean().optional(),
  locationId:     uuid.nullable().optional(),
  tradeId:        uuid.nullable().optional(),
  teamId:         uuid.nullable().optional(),
  taktPeriodId:   uuid.nullable().optional(),
  description:    z.string().trim().nullable().optional(),
  blockerReason:  z.string().trim().nullable().optional(),
  notes:          z.string().trim().nullable().optional(),
})

// ─── Event query params ───────────────────────────────────────────────────────

export const listEventsQuerySchema = z.object({
  startDate:     dateStr,
  endDate:       dateStr,
  locationIds:   z.string().optional(),
  tradeIds:      z.string().optional(),
  teamIds:       z.string().optional(),
  statuses:      z.string().optional(),
  eventTypes:    z.string().optional(),
  hasTaktPeriod: z.enum(['true']).optional(),
})
