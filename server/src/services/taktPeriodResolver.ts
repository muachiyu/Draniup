// ─────────────────────────────────────────────────────────────────────────────
// resolveTaktPeriod — auto-assign taktPeriodId from event startDatetime
//
// Finds the first takt period (ordered by sequenceNo) where:
//   period.startDate <= event.startDate <= period.endDate
//
// Returns { taktPeriodId, resolved: true } or { taktPeriodId: null, resolved: false }
// ─────────────────────────────────────────────────────────────────────────────

import { prisma } from '../lib/prisma'

export async function resolveTaktPeriod(
  projectId:     string,
  startDatetime: string   // UTC ISO
): Promise<{ taktPeriodId: string | null; resolved: boolean }> {
  const eventDate = startDatetime.split('T')[0]   // "YYYY-MM-DD"

  const period = await prisma.taktPeriod.findFirst({
    where: {
      projectId,
      startDate: { lte: eventDate },
      endDate:   { gte: eventDate },
    },
    orderBy: { sequenceNo: 'asc' },
    select:  { taktPeriodId: true },
  })

  if (!period) return { taktPeriodId: null, resolved: false }
  return { taktPeriodId: period.taktPeriodId, resolved: true }
}
