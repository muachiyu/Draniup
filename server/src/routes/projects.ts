import { Router, Request, Response, NextFunction } from 'express'
import { prisma } from '../lib/prisma'
import { createProjectSchema, updateProjectSchema } from '../schemas'
import { AppError } from '../middleware/errorHandler'

const router = Router()

// GET /api/v1/projects
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const projects = await prisma.project.findMany({
      where:   { createdBy: req.user!.userId },
      orderBy: { createdAt: 'asc' },
    })
    res.json({ data: projects.map(toDto), meta: { total: projects.length } })
  } catch (err) { next(err) }
})

// POST /api/v1/projects
router.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = createProjectSchema.parse(req.body)
    const project = await prisma.project.create({
      data: {
        projectName:     body.projectName,
        startDate:       body.startDate,
        targetEndDate:   body.targetEndDate ?? null,
        timezone:        body.timezone,
        workingDays:     body.workingDays ?? [1, 2, 3, 4, 5],
        defaultTaktUnit: body.defaultTaktUnit ?? 'week',
        createdBy:       req.user!.userId,
      },
    })
    res.status(201).json({ data: toDto(project) })
  } catch (err) { next(err) }
})

// GET /api/v1/projects/:projectId
router.get('/:projectId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const project = await getProjectOrThrow(req.params.projectId)
    res.json({ data: toDto(project) })
  } catch (err) { next(err) }
})

// PATCH /api/v1/projects/:projectId
router.patch('/:projectId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    await getProjectOrThrow(req.params.projectId)
    const body = updateProjectSchema.parse(req.body)
    const project = await prisma.project.update({
      where: { projectId: req.params.projectId },
      data:  body,
    })
    res.json({ data: toDto(project) })
  } catch (err) { next(err) }
})

async function getProjectOrThrow(projectId: string) {
  const p = await prisma.project.findUnique({ where: { projectId } })
  if (!p) throw new AppError(404, 'NOT_FOUND', 'Project not found')
  return p
}

function toDto(p: any) {
  return {
    projectId:       p.projectId,
    projectName:     p.projectName,
    startDate:       p.startDate,
    targetEndDate:   p.targetEndDate,
    timezone:        p.timezone,
    workingDays:     p.workingDays,
    defaultTaktUnit: p.defaultTaktUnit,
    isActive:        p.isActive,
    createdBy:       p.createdBy,
    createdAt:       p.createdAt.toISOString(),
    updatedAt:       p.updatedAt.toISOString(),
  }
}

export { router as projectsRouter }
