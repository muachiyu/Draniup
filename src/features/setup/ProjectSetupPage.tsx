// ─────────────────────────────────────────────────────────────────────────────
// ProjectSetupPage — tabbed settings page for a project.
//
// Tabs: Project Settings / Locations / Trades / Teams / Takt Periods
// Each tab shows a completion badge and cross-links to dependent tabs (F1).
// Route: /projects/:projectId/setup
// ─────────────────────────────────────────────────────────────────────────────

import React, { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useSetupStore } from '../../stores/setupStore'
import { LocationTreeEditor } from './LocationTreeEditor'
import { TradesManager } from './TradesManager'
import { TeamsManager } from './TeamsManager'
import { TaktPeriodsManager } from './TaktPeriodsManager'

type Tab = 'project' | 'locations' | 'trades' | 'teams' | 'takt'

const TIMEZONES = [
  'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles',
  'America/Anchorage', 'Pacific/Honolulu', 'Europe/London', 'Europe/Paris',
  'Asia/Tokyo', 'Asia/Singapore', 'Australia/Sydney', 'UTC',
]

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export function ProjectSetupPage() {
  const { projectId } = useParams<{ projectId: string }>()
  const navigate = useNavigate()
  const store = useSetupStore()
  const project = store.projects.find(p => p.projectId === projectId)

  const [activeTab, setActiveTab] = useState<Tab>('project')

  // ── Project settings form state ────────────────────────────────────────────
  const [projectName,   setProjectName]   = useState(project?.projectName ?? '')
  const [startDate,     setStartDate]     = useState(project?.startDate ?? '')
  const [targetEndDate, setTargetEndDate] = useState(project?.targetEndDate ?? '')
  const [timezone,      setTimezone]      = useState(project?.timezone ?? 'America/New_York')
  const [defaultUnit,   setDefaultUnit]   = useState(project?.defaultTaktUnit ?? 'week')
  const [workingDays,   setWorkingDays]   = useState<number[]>(project?.workingDays ?? [1, 2, 3, 4, 5])
  const [saved,         setSaved]         = useState(false)

  if (!project || !projectId) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-muted-foreground">
        Project not found.
      </div>
    )
  }

  // ── Completion counts for badge display (F1) ───────────────────────────────
  const locationCount  = store.locations.filter(l => l.projectId === projectId && l.isActive).length
  const tradeCount     = store.trades.filter(t => t.projectId === projectId).length
  const teamCount      = store.teams.filter(t => t.projectId === projectId).length
  const periodCount    = store.taktPeriods.filter(p => p.projectId === projectId).length

  const TABS: { id: Tab; label: string; count?: number; warn?: boolean }[] = [
    { id: 'project',   label: 'Project' },
    { id: 'locations', label: 'Locations', count: locationCount },
    { id: 'trades',    label: 'Trades',    count: tradeCount },
    { id: 'teams',     label: 'Teams',     count: teamCount },
    { id: 'takt',      label: 'TAKT Periods', count: periodCount, warn: periodCount === 0 },
  ]

  function toggleDay(day: number) {
    setWorkingDays(prev =>
      prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day].sort()
    )
  }

  function saveProjectSettings() {
    if (!projectName.trim() || !startDate || !projectId) return
    store.updateProject(projectId, {
      projectName:     projectName.trim(),
      startDate,
      targetEndDate:   targetEndDate || null,
      timezone,
      defaultTaktUnit: defaultUnit as 'day' | 'week' | '2week' | 'month',
      workingDays,
    })
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className="min-h-screen bg-muted/30">
      {/* ── Top nav ─────────────────────────────────────────────────────────── */}
      <header className="bg-background border-b px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            onClick={() => navigate('/projects')}
            className="text-sm text-muted-foreground hover:text-foreground transition-colors shrink-0"
          >
            ← Projects
          </button>
          <span className="text-muted-foreground/40 shrink-0">/</span>
          <span className="text-sm font-semibold truncate">{project.projectName}</span>
          <span className="text-muted-foreground/40 shrink-0 hidden sm:inline">/</span>
          <span className="text-sm text-muted-foreground hidden sm:inline">Setup</span>
        </div>
        <button
          onClick={() => navigate(`/projects/${projectId}/calendar`)}
          className="px-3 py-1.5 text-sm font-medium rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shrink-0"
        >
          Open Calendar →
        </button>
      </header>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* ── Tab bar — scrollable on small screens ─────────────────────────── */}
        <div className="overflow-x-auto -mx-1 px-1">
          <div className="flex gap-1 border-b min-w-max">
            {TABS.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={[
                  'flex items-center gap-1.5 px-3 sm:px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px whitespace-nowrap',
                  activeTab === tab.id
                    ? 'border-primary text-primary'
                    : 'border-transparent text-muted-foreground hover:text-foreground',
                ].join(' ')}
              >
                {tab.label}
                {tab.count !== undefined && (
                  <span className={[
                    'text-[10px] font-semibold px-1.5 py-0.5 rounded-full',
                    tab.warn
                      ? 'bg-amber-100 text-amber-700'
                      : tab.count > 0
                        ? 'bg-primary/10 text-primary'
                        : 'bg-muted text-muted-foreground',
                  ].join(' ')}>
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* ── Tab content ───────────────────────────────────────────────────── */}
        <div className="bg-background border rounded-xl p-4 sm:p-6">

          {/* Project Settings tab */}
          {activeTab === 'project' && (
            <div className="space-y-5 max-w-xl">
              <h2 className="text-base font-semibold">Project Settings</h2>

              <div className="space-y-1">
                <label className="text-sm font-medium">Project Name *</label>
                <input
                  type="text"
                  value={projectName}
                  onChange={e => setProjectName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-sm font-medium">Start Date *</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={e => setStartDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm border rounded-md bg-background focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium">Target End Date</label>
                  <input
                    type="date"
                    value={targetEndDate}
                    onChange={e => setTargetEndDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm border rounded-md bg-background focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium">Timezone</label>
                <select
                  value={timezone}
                  onChange={e => setTimezone(e.target.value)}
                  className="w-full px-3 py-2 text-sm border rounded-md bg-background focus:outline-none"
                >
                  {TIMEZONES.map(tz => <option key={tz} value={tz}>{tz}</option>)}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Default Takt Unit</label>
                <div className="flex gap-2">
                  {([['day', '1 Day'], ['week', '1 Week'], ['2week', '2 Weeks'], ['month', '1 Month']] as const).map(([v, l]) => (
                    <button
                      key={v}
                      onClick={() => setDefaultUnit(v)}
                      className={[
                        'px-3 py-1.5 text-sm rounded-md border transition-colors',
                        defaultUnit === v
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'hover:bg-muted',
                      ].join(' ')}
                    >
                      {l}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Working Days</label>
                <div className="flex gap-1.5">
                  {WEEKDAYS.map((label, i) => {
                    const day = i + 1
                    return (
                      <button
                        key={day}
                        onClick={() => toggleDay(day)}
                        className={[
                          'w-10 h-9 text-xs font-medium rounded border transition-colors',
                          workingDays.includes(day)
                            ? 'bg-primary text-primary-foreground border-primary'
                            : 'hover:bg-muted text-muted-foreground',
                        ].join(' ')}
                      >
                        {label}
                      </button>
                    )
                  })}
                </div>
              </div>

              <button
                onClick={saveProjectSettings}
                disabled={!projectName.trim() || !startDate}
                className="px-4 py-2 text-sm font-medium rounded-md bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-40 transition-colors"
              >
                {saved ? 'Saved ✓' : 'Save Changes'}
              </button>

              {/* Quick nav to next setup steps (F1) */}
              <div className="border-t pt-4 space-y-2">
                <p className="text-xs font-medium text-muted-foreground">Next setup steps</p>
                <div className="flex flex-wrap gap-2">
                  {locationCount === 0 && (
                    <CrossLink onClick={() => setActiveTab('locations')} label="Add locations" />
                  )}
                  {tradeCount === 0 && (
                    <CrossLink onClick={() => setActiveTab('trades')} label="Add trades" />
                  )}
                  {tradeCount > 0 && teamCount === 0 && (
                    <CrossLink onClick={() => setActiveTab('teams')} label="Add teams" />
                  )}
                  {periodCount === 0 && (
                    <CrossLink onClick={() => setActiveTab('takt')} label="Generate TAKT periods" warn />
                  )}
                  {locationCount > 0 && tradeCount > 0 && periodCount > 0 && (
                    <button
                      onClick={() => navigate(`/projects/${projectId}/calendar`)}
                      className="text-xs text-primary hover:underline font-medium"
                    >
                      Ready — Open Calendar →
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Locations tab */}
          {activeTab === 'locations' && (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-base font-semibold">Location Hierarchy</h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    Define your project's physical structure. Max 3 levels — e.g. Building → Floor → Zone.
                    The TAKT view rows represent your active locations.
                  </p>
                </div>
              </div>
              <LocationTreeEditor projectId={projectId} />
            </div>
          )}

          {/* Trades tab */}
          {activeTab === 'trades' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-base font-semibold">Trades</h2>
                <p className="text-sm text-muted-foreground mt-1">
                  Trades represent types of work. Each event is tagged with a trade for colour-coding and filtering.
                  {teamCount === 0 && tradeCount > 0 && (
                    <> Once you've added trades, <button onClick={() => setActiveTab('teams')} className="text-primary hover:underline font-medium">add teams</button> to assign to events.</>
                  )}
                </p>
              </div>
              <TradesManager projectId={projectId} />
            </div>
          )}

          {/* Teams tab */}
          {activeTab === 'teams' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-base font-semibold">Teams</h2>
                <p className="text-sm text-muted-foreground mt-1">
                  Site crews and subcontractor groups — not user accounts.
                  Teams are used for scheduling and TAKT planning. Each team belongs to a trade.
                  {tradeCount === 0 && (
                    <> <button onClick={() => setActiveTab('trades')} className="text-primary hover:underline font-medium">Add trades first</button> before creating teams.</>
                  )}
                </p>
              </div>
              <TeamsManager projectId={projectId} />
            </div>
          )}

          {/* Takt Periods tab */}
          {activeTab === 'takt' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-base font-semibold">TAKT Periods</h2>
                <p className="text-sm text-muted-foreground mt-1">
                  TAKT periods define your schedule rhythm (T1, T2, …). Events are assigned to a period,
                  and the TAKT board view organises work by period columns.
                  {periodCount === 0 && (
                    <span className="ml-1 text-amber-700 font-medium">
                      No periods yet — the TAKT view will be empty until you generate them.
                    </span>
                  )}
                </p>
              </div>
              <TaktPeriodsManager projectId={projectId} />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Small helper components ──────────────────────────────────────────────────

function CrossLink({ onClick, label, warn }: { onClick: () => void; label: string; warn?: boolean }) {
  return (
    <button
      onClick={onClick}
      className={[
        'text-xs px-2.5 py-1 rounded-md border transition-colors',
        warn
          ? 'border-amber-300 bg-amber-50 text-amber-700 hover:bg-amber-100'
          : 'border-border text-muted-foreground hover:bg-muted hover:text-foreground',
      ].join(' ')}
    >
      {label} →
    </button>
  )
}
