// ─────────────────────────────────────────────────────────────────────────────
// DB seed — creates a demo user + project matching the frontend mock data
// Run: cd server && npm run db:seed
// ─────────────────────────────────────────────────────────────────────────────

import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding database…')

  // ── Demo user ──────────────────────────────────────────────────────────────
  const passwordHash = await bcrypt.hash('demo', 10)
  const user = await prisma.user.upsert({
    where:  { email: 'demo@takt.app' },
    update: {},
    create: {
      userId:       'user-001',
      email:        'demo@takt.app',
      name:         'Demo User',
      passwordHash,
    },
  })
  console.log('User:', user.email)

  // ── Project ────────────────────────────────────────────────────────────────
  const project = await prisma.project.upsert({
    where:  { projectId: 'proj-001' },
    update: {},
    create: {
      projectId:       'proj-001',
      projectName:     'Riverside Tower A',
      startDate:       '2025-06-02',
      targetEndDate:   '2025-08-29',
      timezone:        'America/New_York',
      workingDays:     [1, 2, 3, 4, 5],
      defaultTaktUnit: 'week',
      createdBy:       user.userId,
    },
  })
  console.log('Project:', project.projectName)

  // ── Locations ──────────────────────────────────────────────────────────────
  const locDefs = [
    { locationId: 'loc-tower', parentLocationId: null,        locationName: 'Tower A',    locationType: 'Building', sequenceOrder: 0 },
    { locationId: 'loc-f1',    parentLocationId: 'loc-tower', locationName: 'Floor 1',    locationType: 'Floor',    sequenceOrder: 0 },
    { locationId: 'loc-f2',    parentLocationId: 'loc-tower', locationName: 'Floor 2',    locationType: 'Floor',    sequenceOrder: 1 },
    { locationId: 'loc-f3',    parentLocationId: 'loc-tower', locationName: 'Floor 3',    locationType: 'Floor',    sequenceOrder: 2 },
    { locationId: 'loc-f1-n',  parentLocationId: 'loc-f1',    locationName: 'North Wing', locationType: 'Zone',     sequenceOrder: 0 },
    { locationId: 'loc-f1-s',  parentLocationId: 'loc-f1',    locationName: 'South Wing', locationType: 'Zone',     sequenceOrder: 1 },
    { locationId: 'loc-f2-n',  parentLocationId: 'loc-f2',    locationName: 'North Wing', locationType: 'Zone',     sequenceOrder: 0 },
    { locationId: 'loc-f2-s',  parentLocationId: 'loc-f2',    locationName: 'South Wing', locationType: 'Zone',     sequenceOrder: 1 },
    { locationId: 'loc-f3-n',  parentLocationId: 'loc-f3',    locationName: 'North Wing', locationType: 'Zone',     sequenceOrder: 0 },
    { locationId: 'loc-f3-s',  parentLocationId: 'loc-f3',    locationName: 'South Wing', locationType: 'Zone',     sequenceOrder: 1 },
  ]

  for (const loc of locDefs) {
    await prisma.location.upsert({
      where:  { locationId: loc.locationId },
      update: {},
      create: { projectId: project.projectId, ...loc },
    })
  }
  console.log('Locations: 10')

  // ── Trades ─────────────────────────────────────────────────────────────────
  const tradeDefs = [
    { tradeId: 'trade-concrete', tradeName: 'Concrete',  color: '#E8704A' },
    { tradeId: 'trade-framing',  tradeName: 'Framing',   color: '#4A90E2' },
    { tradeId: 'trade-mep',      tradeName: 'MEP',       color: '#50C878' },
    { tradeId: 'trade-drywall',  tradeName: 'Drywall',   color: '#F5A623' },
    { tradeId: 'trade-painting', tradeName: 'Painting',  color: '#9B59B6' },
  ]

  for (const t of tradeDefs) {
    await prisma.trade.upsert({
      where:  { tradeId: t.tradeId },
      update: {},
      create: { projectId: project.projectId, ...t },
    })
  }
  console.log('Trades: 5')

  // ── Teams ──────────────────────────────────────────────────────────────────
  const teamDefs = [
    { teamId: 'team-c1', tradeId: 'trade-concrete', teamName: 'Concrete Crew A',  subcontractorName: 'Apex Concrete Inc.'  },
    { teamId: 'team-c2', tradeId: 'trade-concrete', teamName: 'Concrete Crew B',  subcontractorName: 'Apex Concrete Inc.'  },
    { teamId: 'team-f1', tradeId: 'trade-framing',  teamName: 'Steel Team 1',     subcontractorName: 'IronFrame LLC'        },
    { teamId: 'team-f2', tradeId: 'trade-framing',  teamName: 'Steel Team 2',     subcontractorName: 'IronFrame LLC'        },
    { teamId: 'team-m1', tradeId: 'trade-mep',      teamName: 'MEP Alpha',        subcontractorName: 'TechMech Solutions'   },
    { teamId: 'team-d1', tradeId: 'trade-drywall',  teamName: 'Drywall Crew',     subcontractorName: null                   },
    { teamId: 'team-p1', tradeId: 'trade-painting', teamName: 'Paint Team Alpha', subcontractorName: 'ColorRight Co.'       },
  ]

  for (const t of teamDefs) {
    await prisma.team.upsert({
      where:  { teamId: t.teamId },
      update: {},
      create: { projectId: project.projectId, ...t },
    })
  }
  console.log('Teams: 7')

  // ── Takt Periods ───────────────────────────────────────────────────────────
  const periodDefs = [
    { taktPeriodId: 'tp-1', label: 'T1', startDate: '2025-06-02', endDate: '2025-06-06', sequenceNo: 1 },
    { taktPeriodId: 'tp-2', label: 'T2', startDate: '2025-06-09', endDate: '2025-06-13', sequenceNo: 2 },
    { taktPeriodId: 'tp-3', label: 'T3', startDate: '2025-06-16', endDate: '2025-06-20', sequenceNo: 3 },
    { taktPeriodId: 'tp-4', label: 'T4', startDate: '2025-06-23', endDate: '2025-06-27', sequenceNo: 4 },
    { taktPeriodId: 'tp-5', label: 'T5', startDate: '2025-06-30', endDate: '2025-07-04', sequenceNo: 5 },
    { taktPeriodId: 'tp-6', label: 'T6', startDate: '2025-07-07', endDate: '2025-07-11', sequenceNo: 6 },
    { taktPeriodId: 'tp-7', label: 'T7', startDate: '2025-07-14', endDate: '2025-07-18', sequenceNo: 7 },
    { taktPeriodId: 'tp-8', label: 'T8', startDate: '2025-07-21', endDate: '2025-07-25', sequenceNo: 8 },
  ]

  for (const p of periodDefs) {
    await prisma.taktPeriod.upsert({
      where:  { taktPeriodId: p.taktPeriodId },
      update: {},
      create: { projectId: project.projectId, ...p },
    })
  }
  console.log('Takt periods: 8')

  console.log('\nSeed complete.')
  console.log('Login: demo@takt.app / demo')
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
