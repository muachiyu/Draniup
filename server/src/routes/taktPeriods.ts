import { Router, Request, Response, NextFunction } from 'express'
import { prisma } from '../lib/prisma'
import { createTaktPeriodSchema, updateTaktPeriodSchema } from '../schemas'
import { AppError } from '../middleware/errorHandler'

const router = Router({ mergeParams: true })

// GET /api/v1/projects/:projectId/takt-periods
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const periods = await prisma.taktPeriod.findMany({
      where:   { projectId: req.params.projectId },
      orderBy: { sequenceNo: 'asc' },
    })
    res.json({ data: periods, meta: { total: periods.length } })
  } catch (err) { next(err) }
})

// POST /api/v1/projects/:projectId/takt-periods
router.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = createTaktPeriodSchema.parse(req.body)

    // Check for overlapping periods (warn but don't block)
    const overlapping = await prisma.taktPeriod.findFirst({
      where: {
        projectId: req.params.projectId,
        startDate: { lte: body.endDate },
        endDate:   { gte: body.startDate },
      },
    })

    const period = await prisma.taktPeriod.create({
      data: { projectId: req.params.projectId, ...body },
    })

    res.status(201).json({
      data: period,
      ...(overlapping ? { warning: 'OVERLAPPING_PERIODS' } : {}),
    })
  } catch (err) { next(err) }
})

// PATCH /api/v1/projects/:projectId/takt-periods/:taktPeriodId
router.patch('/:taktPeriodId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    await getPeriodOrThrow(req.params.taktPeriodId, req.params.projectId)
    const body = updateTaktPeriodSchema.parse(req.body)
    const period = await prisma.taktPeriod.update({
      where: { taktPeriodId: req.params.taktPeriodId },
      data:  body,
    })
    res.json({ data: period })
  } catch (err) { next(err) }
})

// DELETE /api/v1/projects/:projectId/takt-periods/:taktPeriodId
// Nulls orphaned event taktPeriodIds automatically (via DB FK ON DELETE SET NULL)
router.delete('/:taktPeriodId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    await getPeriodOrThrow(req.params.taktPeriodId, req.params.projectId)
    await prisma.taktPeriod.delete({ where: { taktPeriodId: req.params.taktPeriodId } })
    res.status(204).end()
  } catch (err) { next(err) }
})

async function getPeriodOrThrow(taktPeriodId: string, projectId: string) {
  const p = await prisma.taktPeriod.findFirst({ where: { taktPeriodId, projectId } })
  if (!p) throw new AppError(404, 'NOT_FOUND', 'Takt period not found')
  return p
}

export { router as taktPeriodsRouter }
