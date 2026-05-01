import { Router, Request, Response, NextFunction } from 'express'
import { prisma } from '../lib/prisma'
import { createTradeSchema, updateTradeSchema } from '../schemas'
import { AppError } from '../middleware/errorHandler'

const router = Router({ mergeParams: true })

// GET /api/v1/projects/:projectId/trades
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const trades = await prisma.trade.findMany({
      where:   { projectId: req.params.projectId },
      orderBy: { tradeName: 'asc' },
    })
    res.json({ data: trades, meta: { total: trades.length } })
  } catch (err) { next(err) }
})

// POST /api/v1/projects/:projectId/trades
router.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = createTradeSchema.parse(req.body)
    const trade = await prisma.trade.create({
      data: { projectId: req.params.projectId, ...body },
    })
    res.status(201).json({ data: trade })
  } catch (err) { next(err) }
})

// PATCH /api/v1/projects/:projectId/trades/:tradeId
router.patch('/:tradeId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    await getTradeOrThrow(req.params.tradeId, req.params.projectId)
    const body = updateTradeSchema.parse(req.body)
    const trade = await prisma.trade.update({
      where: { tradeId: req.params.tradeId },
      data:  body,
    })
    res.json({ data: trade })
  } catch (err) { next(err) }
})

// DELETE /api/v1/projects/:projectId/trades/:tradeId
router.delete('/:tradeId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    await getTradeOrThrow(req.params.tradeId, req.params.projectId)

    const [eventCount, teamCount] = await Promise.all([
      prisma.event.count({ where: { tradeId: req.params.tradeId } }),
      prisma.team.count(  { where: { tradeId: req.params.tradeId } }),
    ])
    if (eventCount > 0 || teamCount > 0) {
      throw new AppError(409, 'CONFLICT', 'Cannot delete: trade is referenced by events or teams')
    }

    await prisma.trade.delete({ where: { tradeId: req.params.tradeId } })
    res.status(204).end()
  } catch (err) { next(err) }
})

async function getTradeOrThrow(tradeId: string, projectId: string) {
  const t = await prisma.trade.findFirst({ where: { tradeId, projectId } })
  if (!t) throw new AppError(404, 'NOT_FOUND', 'Trade not found')
  return t
}

export { router as tradesRouter }
