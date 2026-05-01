import { PrismaClient } from '@prisma/client'

declare global {
  // Allow a single PrismaClient instance to persist across hot reloads in dev
  // eslint-disable-next-line no-var
  var prisma: PrismaClient | undefined
}

export const prisma: PrismaClient =
  global.prisma ?? new PrismaClient({ log: ['warn', 'error'] })

if (process.env.NODE_ENV !== 'production') {
  global.prisma = prisma
}
