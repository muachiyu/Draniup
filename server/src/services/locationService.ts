// ─────────────────────────────────────────────────────────────────────────────
// locationService — fullPath computation, depth validation
// ─────────────────────────────────────────────────────────────────────────────

import { prisma } from '../lib/prisma'
import { AppError } from '../middleware/errorHandler'

// Build fullPath by walking up the parent chain
export async function computeFullPath(locationId: string): Promise<string> {
  const parts: string[] = []
  let currentId: string | null = locationId

  while (currentId) {
    const loc: { locationName: string; parentLocationId: string | null } | null =
      await prisma.location.findUnique({
        where:  { locationId: currentId },
        select: { locationName: true, parentLocationId: true },
      })
    if (!loc) break
    parts.unshift(loc.locationName)
    currentId = loc.parentLocationId
  }

  return parts.join(' / ')
}

// Returns depth of the location (0 = root)
export async function computeDepth(locationId: string): Promise<number> {
  let depth = 0
  let currentId: string | null = locationId

  while (currentId) {
    const loc: { parentLocationId: string | null } | null =
      await prisma.location.findUnique({
        where:  { locationId: currentId },
        select: { parentLocationId: true },
      })
    if (!loc?.parentLocationId) break
    depth++
    currentId = loc.parentLocationId
  }

  return depth
}

// Guard: depth of parentId must be < 2 (so child would be ≤ 2 = depth 3 max)
export async function assertDepthAllowed(parentLocationId: string | undefined): Promise<void> {
  if (!parentLocationId) return
  const parentDepth = await computeDepth(parentLocationId)
  if (parentDepth >= 2) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Location tree max depth is 3 levels')
  }
}

// Attach computed fullPath and depth to each location
export async function attachComputedFields(location: { locationId: string; parentLocationId: string | null }) {
  const [fullPath, depth] = await Promise.all([
    computeFullPath(location.locationId),
    computeDepth(location.locationId),
  ])
  return { ...location, fullPath, depth }
}
