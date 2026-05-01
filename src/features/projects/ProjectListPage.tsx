// ─────────────────────────────────────────────────────────────────────────────
// ProjectListPage — lists all projects from setupStore.
//
// Shows per-project stats, links to calendar and setup.
// ─────────────────────────────────────────────────────────────────────────────

import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { useSetupStore } from '../../stores/setupStore'
import { useCalendarStore } from '../../stores/calendarStore'

export function ProjectListPage() {
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const store = useSetupStore()
  const { selectProject } = useCalendarStore()
  const [showResetConfirm, setShowResetConfirm] = useState(false)

  const projects = store.projects

  function openCalendar(projectId: string) {
    selectProject(projectId)
    navigate(`/projects/${projectId}/calendar`)
  }

  return (
    <div className="min-h-screen bg-muted/30 p-6">
      {/* ── Top nav ─────────────────────────────────────────────────────────── */}
      <header className="flex items-center justify-between mb-8">
        <h1 className="text-xl font-bold tracking-tight">TAKT</h1>
        <div className="flex items-center gap-3">
          <span className="text-sm text-muted-foreground">{user?.email}</span>
          <button
            onClick={() => { logout(); navigate('/login') }}
            className="text-sm text-muted-foreground hover:text-foreground underline-offset-2 hover:underline"
          >
            Sign out
          </button>
        </div>
      </header>

      {/* ── Project list ────────────────────────────────────────────────────── */}
      <div className="max-w-3xl mx-auto space-y-3">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold">Projects</h2>
          <div className="flex items-center gap-2">
            {projects.length > 0 && (
              <button
                onClick={() => setShowResetConfirm(true)}
                className="px-3 py-1.5 text-sm rounded-md border text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                title="Reset all data to the built-in demo project"
              >
                Load demo data
              </button>
            )}
            <button
              onClick={() => navigate('/projects/new')}
              className="px-3 py-1.5 text-sm font-medium rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
            >
              + New Project
            </button>
          </div>
        </div>

        {/* Reset to demo confirm */}
        {showResetConfirm && (
          <div className="border rounded-lg p-4 bg-muted/30 space-y-3 mb-4">
            <p className="text-sm">This will replace all current data with the demo project (Riverside Tower A). Your existing projects will be lost.</p>
            <div className="flex gap-2">
              <button
                onClick={() => { store.resetToDemo(); setShowResetConfirm(false) }}
                className="px-3 py-1.5 text-sm font-medium rounded-md bg-destructive text-destructive-foreground hover:opacity-90 transition-opacity"
              >
                Reset to demo
              </button>
              <button
                onClick={() => setShowResetConfirm(false)}
                className="px-3 py-1.5 text-sm rounded-md border hover:bg-muted transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {projects.length === 0 ? (
          <div className="border rounded-xl bg-background overflow-hidden">
            {/* Hero empty state */}
            <div className="text-center py-12 px-6 space-y-3 border-b">
              <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mx-auto text-muted-foreground">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <rect x="3" y="4" width="18" height="18" rx="2" />
                  <line x1="3" y1="9" x2="21" y2="9" />
                  <line x1="8" y1="2" x2="8" y2="6" />
                  <line x1="16" y1="2" x2="16" y2="6" />
                </svg>
              </div>
              <p className="text-base font-semibold">No projects yet</p>
              <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                Create a project to start scheduling with TAKT. Define your locations, trades, teams, and schedule rhythm.
              </p>
              <button
                onClick={() => navigate('/projects/new')}
                className="px-5 py-2 text-sm font-semibold rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
              >
                + Create your first project
              </button>
            </div>
            {/* Demo path */}
            <div className="px-6 py-4 bg-muted/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium">Not sure where to start?</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Load the demo project to explore a realistic example — Riverside Tower A with locations, trades, teams, and events pre-filled.
                </p>
              </div>
              <button
                onClick={() => { store.resetToDemo(); }}
                className="px-4 py-1.5 text-sm font-medium rounded-md border hover:bg-muted transition-colors shrink-0"
              >
                Load demo project
              </button>
            </div>
          </div>
        ) : (
          projects.map(project => {
            const locationCount  = store.locations.filter(l => l.projectId === project.projectId).length
            const tradeCount     = store.trades.filter(t => t.projectId === project.projectId).length
            const teamCount      = store.teams.filter(t => t.projectId === project.projectId).length
            const periodCount    = store.taktPeriods.filter(p => p.projectId === project.projectId).length
            const eventCount     = store.events.filter(e => e.projectId === project.projectId).length

            return (
              <div
                key={project.projectId}
                onClick={() => openCalendar(project.projectId)}
                className="bg-background border rounded-xl p-5 hover:border-primary/50 hover:shadow-sm transition-all group cursor-pointer"
                role="button"
                tabIndex={0}
                onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') openCalendar(project.projectId) }}
              >
                <div className="flex items-start justify-between">
                  <div className="space-y-1 min-w-0">
                    <h3 className="font-semibold group-hover:text-primary transition-colors">
                      {project.projectName}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {project.startDate} – {project.targetEndDate ?? 'Ongoing'}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {project.timezone}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 ml-4">
                    <span className={[
                      'text-[11px] font-medium px-2 py-0.5 rounded-full',
                      project.isActive
                        ? 'bg-green-50 text-green-700 border border-green-200'
                        : 'bg-muted text-muted-foreground',
                    ].join(' ')}>
                      {project.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between">
                  <div className="flex gap-4 text-xs text-muted-foreground">
                    <span>{locationCount} location{locationCount !== 1 ? 's' : ''}</span>
                    <span>{tradeCount} trade{tradeCount !== 1 ? 's' : ''}</span>
                    <span>{teamCount} team{teamCount !== 1 ? 's' : ''}</span>
                    <span>{periodCount} takt period{periodCount !== 1 ? 's' : ''}</span>
                    <span>{eventCount} event{eventCount !== 1 ? 's' : ''}</span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={e => { e.stopPropagation(); navigate(`/projects/${project.projectId}/setup`) }}
                      className="text-xs text-muted-foreground hover:text-foreground px-2 py-1 rounded border hover:bg-muted transition-colors"
                    >
                      Setup
                    </button>
                    <button
                      onClick={e => { e.stopPropagation(); openCalendar(project.projectId) }}
                      className="text-xs font-medium text-primary hover:underline px-2 py-1 transition-colors"
                    >
                      Open Calendar →
                    </button>
                  </div>
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
