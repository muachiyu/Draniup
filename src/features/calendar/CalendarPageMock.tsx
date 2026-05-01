// ─────────────────────────────────────────────────────────────────────────────
// CalendarPageMock — wires CalendarPage to setupStore for the active project.
//
// Uses useProjectData(projectId) so setup changes are reflected live.
// Replace with real TanStack Query hooks once backend is live.
// ─────────────────────────────────────────────────────────────────────────────

import React from 'react'
import { useParams } from 'react-router-dom'
import { CalendarPage } from '../../components/CalendarPage'
import { useProjectData } from '../../stores/setupStore'
import { useCalendarStore } from '../../stores/calendarStore'

export function CalendarPageMock() {
  const { projectId: routeProjectId } = useParams<{ projectId: string }>()
  const { selectProject } = useCalendarStore()

  // Sync route → store on mount
  React.useEffect(() => {
    if (routeProjectId) selectProject(routeProjectId)
  }, [routeProjectId, selectProject])

  const { project, events, locations, trades, teams, taktPeriods } = useProjectData(routeProjectId ?? null)

  if (!project) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-muted-foreground">
        Project not found.
      </div>
    )
  }

  return (
    <CalendarPage
      events={events}
      locations={locations}
      trades={trades}
      teams={teams}
      taktPeriods={taktPeriods}
      timezone={project.timezone}
      isLoading={false}
    />
  )
}
