import { Router, Request, Response, NextFunction } from 'express'
import { prisma } from '../lib/prisma'
import { createEventSchema, updateEventSchema, listEventsQuerySchema } from '../schemas'
import { AppError } from '../middleware/errorHandler'
import { resolveTaktPeriod } from '../services/taktPeriodResolver'

const router = Router({ mergeParams: true })

// ─── Include shape for all event queries ─────────────────────────────────────

const EVENT_INCLUDE = {
  location:   { select: { locationId: true, locationName: true } },
  trade:      { select: { tradeId: true, tradeName: true, color: true } },
  team:       { select: { teamId: true, teamName: true } },
  taktPeriod: { select: { taktPeriodId: true, label: true, sequenceNo: true } },
} as const

// ─── GET /api/v1/projects/:projectId/events ───────────────────────────────────

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const q = listEventsQuerySchema.parse(req.query)

    // Build filter
    const where: any = {
      projectId: req.params.projectId,
      // Overlap filter: event spans any part of the requested date range
      startDatetime: { lte: new Date(`${q.endDate}T23:59:59.999Z`) },
      endDatetime:   { gte: new Date(`${q.startDate}T00:00:00.000Z`) },
    }

    if (q.locationIds) {
      where.locationId = { in: q.locationIds.split(',') }
    }
    if (q.tradeIds) {
      where.tradeId = { in: q.tradeIds.split(',') }
    }
    if (q.teamIds) {
      where.teamId = { in: q.teamIds.split(',') }
    }
    if (q.statuses) {
      where.status = { in: q.statuses.split(',') }
    }
    if (q.eventTypes) {
      where.eventType = { in: q.eventTypes.split(',') }
    }
    if (q.hasTaktPeriod === 'true') {
      where.taktPeriodId = { not: null }
      where.locationId   = { ...(where.locationId ?? {}), not: null }
    }

    const [events, unassignedCount] = await Promise.all([
      prisma.event.findMany({ where, include: EVENT_INCLUDE, orderBy: { startDatetime: 'asc' } }),
      // unassignedCount always computed regardless of filters
      prisma.event.count({
        where: {
          projectId: req.params.projectId,
          OR: [{ locationId: null }, { taktPeriodId: null }],
        },
      }),
    ])

    res.json({
      data: events.map(toEventDto),
      meta: { total: events.length, unassignedCount },
    })
  } catch (err) { next(err) }
})

// ─── POST /api/v1/projects/:projectId/events ──────────────────────────────────

router.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = createEventSchema.parse(req.body)

    // Auto-resolve taktPeriodId if not explicitly provided
    let taktPeriodId = body.taktPeriodId ?? null
    let taktPeriodResolved = false

    if (!body.taktPeriodId) {
      const resolved = await resolveTaktPeriod(req.params.projectId, body.startDatetime)
      taktPeriodId         = resolved.taktPeriodId
      taktPeriodResolved   = resolved.resolved
    }

    // Normalize Milestone: endDatetime = startDatetime
    const endDatetime = body.eventType === 'Milestone' ? body.startDatetime : body.endDatetime

    const event = await prisma.event.create({
      data: {
        projectId:     req.params.projectId,
        title:         body.title,
        description:   body.description ?? null,
        eventType:     body.eventType,
        status:        body.status,
        startDatetime: new Date(body.startDatetime),
        endDatetime:   new Date(endDatetime),
        isAllDay:      body.isAllDay ?? false,
        locationId:    body.locationId ?? null,
        tradeId:       body.tradeId ?? null,
        teamId:        body.teamId ?? null,
        taktPeriodId,
        blockerReason: body.blockerReason ?? null,
        notes:         body.notes ?? null,
        createdBy:     req.user!.userId,
      },
      include: EVENT_INCLUDE,
    })

    res.status(201).json({
      data: toEventDto(event),
      meta: { taktPeriodResolved },
    })
  } catch (err) { next(err) }
})

// ─── GET /api/v1/projects/:projectId/events/:eventId ─────────────────────────

router.get('/:eventId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const event = await getEventOrThrow(req.params.eventId, req.params.projectId)
    res.json({ data: toEventDto(event) })
  } catch (err) { next(err) }
})

// ─── PATCH /api/v1/projects/:projectId/events/:eventId ───────────────────────

router.patch('/:eventId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const existing = await getEventOrThrow(req.params.eventId, req.params.projectId)
    const body = updateEventSchema.parse(req.body)

    // Re-resolve taktPeriodId if startDatetime changed AND taktPeriodId was NOT in the patch body
    let taktPeriodId: string | null | undefined = body.taktPeriodId
    let taktPeriodResolved = false

    if (body.startDatetime && !('taktPeriodId' in body)) {
      const resolved = await resolveTaktPeriod(req.params.projectId, body.startDatetime)
      taktPeriodId       = resolved.taktPeriodId
      taktPeriodResolved = resolved.resolved
    }

    // Normalize Milestone endDatetime
    const eventType  = body.eventType ?? existing.eventType
    const endDatetime = eventType === 'Milestone'
      ? (body.startDatetime ?? existing.startDatetime.toISOString())
      : body.endDatetime

    const event = await prisma.event.update({
      where: { eventId: req.params.eventId },
      data: {
        ...body,
        ...(endDatetime ? { endDatetime: new Date(endDatetime) } : {}),
        ...(body.startDatetime ? { startDatetime: new Date(body.startDatetime) } : {}),
        ...(taktPeriodId !== undefined ? { taktPeriodId } : {}),
      },
      include: EVENT_INCLUDE,
    })

    res.json({
      data: toEventDto(event),
      meta: { taktPeriodResolved },
    })
  } catch (err) { next(err) }
})

// ─── DELETE /api/v1/projects/:projectId/events/:eventId ──────────────────────

router.delete('/:eventId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    await getEventOrThrow(req.params.eventId, req.params.projectId)
    await prisma.event.delete({ where: { eventId: req.params.eventId } })
    res.status(204).end()
  } catch (err) { next(err) }
})

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function getEventOrThrow(eventId: string, projectId: string) {
  const e = await prisma.event.findFirst({
    where: { eventId, projectId },
    include: EVENT_INCLUDE,
  })
  if (!e) throw new AppError(404, 'NOT_FOUND', 'Event not found')
  return e
}

function toEventDto(event: any) {
  return {
    eventId:       event.eventId,
    projectId:     event.projectId,
    title:         event.title,
    description:   event.description,
    eventType:     event.eventType,
    status:        event.status,
    startDatetime: event.startDatetime.toISOString(),
    endDatetime:   event.endDatetime.toISOString(),
    isAllDay:      event.isAllDay,
    locationId:    event.locationId,
    taktPeriodId:  event.taktPeriodId,
    tradeId:       event.tradeId,
    teamId:        event.teamId,
    blockerReason: event.blockerReason,
    notes:         event.notes,
    createdBy:     event.createdBy,
    createdAt:     event.createdAt.toISOString(),
    updatedAt:     event.updatedAt.toISOString(),
    // Resolved relations (computed fullPath attached client-side for location)
    location:   event.location
      ? { ...event.location, fullPath: event.location.locationName }
      : null,
    trade:      event.trade      ?? null,
    team:       event.team       ?? null,
    taktPeriod: event.taktPeriod ?? null,
  }
}

export { router as eventsRouter }
