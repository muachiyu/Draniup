import { Router, Request, Response, NextFunction } from 'express'
import { prisma } from '../lib/prisma'
import { createLocationSchema, updateLocationSchema } from '../schemas'
import { AppError } from '../middleware/errorHandler'
import { assertDepthAllowed, attachComputedFields } from '../services/locationService'

const router = Router({ mergeParams: true })

// GET /api/v1/projects/:projectId/locations
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const locations = await prisma.location.findMany({
      where:   { projectId: req.params.projectId },
      orderBy: [{ sequenceOrder: 'asc' }, { createdAt: 'asc' }],
    })
    const withComputed = await Promise.all(locations.map(attachComputedFields))
    res.json({ data: withComputed, meta: { total: locations.length } })
  } catch (err) { next(err) }
})

// POST /api/v1/projects/:projectId/locations
router.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = createLocationSchema.parse(req.body)
    await assertDepthAllowed(body.parentLocationId)

    const location = await prisma.location.create({
      data: {
        projectId:        req.params.projectId,
        parentLocationId: body.parentLocationId ?? null,
        locationName:     body.locationName,
        locationType:     body.locationType ?? null,
        sequenceOrder:    body.sequenceOrder ?? 0,
      },
    })
    res.status(201).json({ data: await attachComputedFields(location) })
  } catch (err) { next(err) }
})

// PATCH /api/v1/projects/:projectId/locations/:locationId
router.patch('/:locationId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    await getLocationOrThrow(req.params.locationId, req.params.projectId)
    const body = updateLocationSchema.parse(req.body)
    const location = await prisma.location.update({
      where: { locationId: req.params.locationId },
      data:  body,
    })
    res.json({ data: await attachComputedFields(location) })
  } catch (err) { next(err) }
})

// DELETE /api/v1/projects/:projectId/locations/:locationId
router.delete('/:locationId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    await getLocationOrThrow(req.params.locationId, req.params.projectId)

    const eventCount = await prisma.event.count({
      where: { locationId: req.params.locationId },
    })
    if (eventCount > 0) {
      throw new AppError(409, 'CONFLICT', `Cannot delete: ${eventCount} event(s) reference this location`, {
        eventCount: [String(eventCount)],
      })
    }

    await prisma.location.delete({ where: { locationId: req.params.locationId } })
    res.status(204).end()
  } catch (err) { next(err) }
})

async function getLocationOrThrow(locationId: string, projectId: string) {
  const l = await prisma.location.findFirst({ where: { locationId, projectId } })
  if (!l) throw new AppError(404, 'NOT_FOUND', 'Location not found')
  return l
}

export { router as locationsRouter }
