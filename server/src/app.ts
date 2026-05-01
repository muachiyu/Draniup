import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import { authenticate } from './middleware/authenticate'
import { errorHandler } from './middleware/errorHandler'
import { authRouter }       from './routes/auth'
import { projectsRouter }   from './routes/projects'
import { locationsRouter }  from './routes/locations'
import { tradesRouter }     from './routes/trades'
import { teamsRouter }      from './routes/teams'
import { taktPeriodsRouter } from './routes/taktPeriods'
import { eventsRouter }     from './routes/events'

export function createApp() {
  const app = express()

  // ── Middleware ───────────────────────────────────────────────────────────────
  app.use(cors({
    origin:      process.env.CORS_ORIGIN ?? 'http://localhost:5173',
    credentials: true,
  }))
  app.use(express.json())
  app.use(cookieParser())

  // ── Public routes ────────────────────────────────────────────────────────────
  app.use('/api/v1/auth', authRouter)

  // ── Protected routes ─────────────────────────────────────────────────────────
  app.use('/api/v1', authenticate)

  app.use('/api/v1/projects',                                   projectsRouter)
  app.use('/api/v1/projects/:projectId/locations',              locationsRouter)
  app.use('/api/v1/projects/:projectId/trades',                 tradesRouter)
  app.use('/api/v1/projects/:projectId/teams',                  teamsRouter)
  app.use('/api/v1/projects/:projectId/takt-periods',           taktPeriodsRouter)
  app.use('/api/v1/projects/:projectId/events',                 eventsRouter)

  // ── Health check ─────────────────────────────────────────────────────────────
  app.get('/health', (_req, res) => res.json({ status: 'ok' }))

  // ── Error handler (must be last) ─────────────────────────────────────────────
  app.use(errorHandler)

  return app
}
