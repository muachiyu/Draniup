import { Router, Request, Response, NextFunction } from 'express'
import { prisma } from '../lib/prisma'
import { createTeamSchema, updateTeamSchema } from '../schemas'
import { AppError } from '../middleware/errorHandler'

const router = Router({ mergeParams: true })

// GET /api/v1/projects/:projectId/teams  (?tradeId= optional)
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const teams = await prisma.team.findMany({
      where: {
        projectId: req.params.projectId,
        ...(req.query.tradeId ? { tradeId: req.query.tradeId as string } : {}),
      },
      orderBy: { teamName: 'asc' },
    })
    res.json({ data: teams, meta: { total: teams.length } })
  } catch (err) { next(err) }
})

// POST /api/v1/projects/:projectId/teams
router.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = createTeamSchema.parse(req.body)
    const team = await prisma.team.create({
      data: {
        projectId:         req.params.projectId,
        tradeId:           body.tradeId,
        teamName:          body.teamName,
        subcontractorName: body.subcontractorName ?? null,
      },
    })
    res.status(201).json({ data: team })
  } catch (err) { next(err) }
})

// PATCH /api/v1/projects/:projectId/teams/:teamId
router.patch('/:teamId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    await getTeamOrThrow(req.params.teamId, req.params.projectId)
    const body = updateTeamSchema.parse(req.body)
    const team = await prisma.team.update({
      where: { teamId: req.params.teamId },
      data:  body,
    })
    res.json({ data: team })
  } catch (err) { next(err) }
})

// DELETE /api/v1/projects/:projectId/teams/:teamId
router.delete('/:teamId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    await getTeamOrThrow(req.params.teamId, req.params.projectId)
    await prisma.team.delete({ where: { teamId: req.params.teamId } })
    res.status(204).end()
  } catch (err) { next(err) }
})

async function getTeamOrThrow(teamId: string, projectId: string) {
  const t = await prisma.team.findFirst({ where: { teamId, projectId } })
  if (!t) throw new AppError(404, 'NOT_FOUND', 'Team not found')
  return t
}

export { router as teamsRouter }
