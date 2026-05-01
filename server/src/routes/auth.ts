import { Router, Request, Response, NextFunction } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { prisma } from '../lib/prisma'
import { loginSchema } from '../schemas'
import { AppError } from '../middleware/errorHandler'

const router = Router()

// POST /api/v1/auth/login
router.post('/login', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = loginSchema.parse(req.body)

    const user = await prisma.user.findUnique({ where: { email } })
    if (!user) throw new AppError(401, 'UNAUTHORIZED', 'Invalid credentials')

    const valid = await bcrypt.compare(password, user.passwordHash)
    if (!valid) throw new AppError(401, 'UNAUTHORIZED', 'Invalid credentials')

    const accessToken = jwt.sign(
      { userId: user.userId, email: user.email },
      process.env.JWT_ACCESS_SECRET!,
      { expiresIn: '15m' }
    )

    const refreshToken = jwt.sign(
      { userId: user.userId },
      process.env.JWT_REFRESH_SECRET!,
      { expiresIn: '7d' }
    )

    // Store hashed refresh token
    await prisma.refreshToken.create({
      data: {
        userId:    user.userId,
        tokenHash: await bcrypt.hash(refreshToken, 10),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    })

    // Set refresh token as HttpOnly cookie
    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure:   process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge:   7 * 24 * 60 * 60 * 1000,
      path:     '/api/v1/auth',
    })

    res.json({
      data: {
        accessToken,
        user: { userId: user.userId, email: user.email, name: user.name },
      },
    })
  } catch (err) {
    next(err)
  }
})

// POST /api/v1/auth/refresh
router.post('/refresh', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = req.cookies?.refreshToken
    if (!token) throw new AppError(401, 'UNAUTHORIZED', 'No refresh token')

    const payload = jwt.verify(token, process.env.JWT_REFRESH_SECRET!) as { userId: string }

    // Verify token exists in DB
    const stored = await prisma.refreshToken.findFirst({
      where: { userId: payload.userId, expiresAt: { gt: new Date() } },
    })
    if (!stored) throw new AppError(401, 'UNAUTHORIZED', 'Refresh token revoked or expired')

    const user = await prisma.user.findUnique({ where: { userId: payload.userId } })
    if (!user) throw new AppError(401, 'UNAUTHORIZED', 'User not found')

    const accessToken = jwt.sign(
      { userId: user.userId, email: user.email },
      process.env.JWT_ACCESS_SECRET!,
      { expiresIn: '15m' }
    )

    res.json({ data: { accessToken } })
  } catch (err) {
    next(err)
  }
})

// POST /api/v1/auth/logout
router.post('/logout', (req: Request, res: Response) => {
  res.clearCookie('refreshToken', { path: '/api/v1/auth' })
  res.status(204).end()
})

export { router as authRouter }
