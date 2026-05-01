// ─────────────────────────────────────────────────────────────────────────────
// NewProjectWizard — 6-step onboarding flow for creating a new project.
//
// Step 1: Project details
// Step 2: Locations (hierarchy + quick generate + copy from project)
// Step 3: Trades (presets or custom)
// Step 4: Teams (linked to trades)
// Step 5: Generate Takt Periods
// Step 6: Done → go to calendar
// ─────────────────────────────────────────────────────────────────────────────

import React, { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { format, addDays, addMonths, parseISO } from 'date-fns'
import { useCalendarStore } from '../../stores/calendarStore'
import { useSetupStore, generateTaktPeriods } from '../../stores/setupStore'
import type { TaktUnit, Location, Trade, Team, TaktPeriod } from '../../types'

// ─── Constants ────────────────────────────────────────────────────────────────

const TRADE_PRESETS: { tradeName: string; color: string }[] = [
  { tradeName: 'General',    color: '#64748B' },
  { tradeName: 'Structural', color: '#E8704A' },
  { tradeName: 'Concrete',   color: '#92400E' },
  { tradeName: 'Framing',    color: '#3B82F6' },
  { tradeName: 'Electrical', color: '#F5A623' },
  { tradeName: 'Plumbing',   color: '#4A90E2' },
  { tradeName: 'HVAC',       color: '#50C878' },
  { tradeName: 'Drywall',    color: '#8B5CF6' },
  { tradeName: 'Ceiling',    color: '#A855F7' },
  { tradeName: 'Painting',   color: '#EC4899' },
  { tradeName: 'Flooring',   color: '#14B8A6' },
  { tradeName: 'Landscaping',color: '#22C55E' },
]

const LOCATION_TYPE_PRESETS = [
  'Building', 'Tower', 'Block', 'Phase',
  'Basement', 'Ground Floor', 'Floor', 'Level', 'Penthouse', 'Roof',
  'Zone', 'Wing', 'Unit', 'Apartment', 'Suite', 'Bay',
  'Section', 'Area', 'Room', 'Corridor', 'Lobby', 'Stairwell',
  'Mechanical', 'Parking',
]

const TAKT_UNIT_OPTIONS: { value: TaktUnit; label: string }[] = [
  { value: 'day',   label: '1 Day'   },
  { value: 'week',  label: '1 Week'  },
  { value: '2week', label: '2 Weeks' },
  { value: 'month', label: '1 Month' },
]

const TIMEZONE_OPTIONS = [
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Phoenix',
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'Asia/Tokyo',
  'Asia/Shanghai',
  'Asia/Singapore',
  'Australia/Sydney',
]

const WORKING_DAYS = [
  { label: 'Mon', value: 1 },
  { label: 'Tue', value: 2 },
  { label: 'Wed', value: 3 },
  { label: 'Thu', value: 4 },
  { label: 'Fri', value: 5 },
  { label: 'Sat', value: 6 },
  { label: 'Sun', value: 7 },
]

// ─── Component ───────────────────────────────────────────────────────────────

export function NewProjectWizard() {
  const navigate       = useNavigate()
  const { selectProject } = useCalendarStore()
  const store          = useSetupStore()

  const [step, setStep] = useState(1)

  // ── Step 1: Project ────────────────────────────────────────────────────────
  const [projectName,     setProjectName]     = useState('')
  const [startDate,       setStartDate]       = useState(format(new Date(), 'yyyy-MM-dd'))
  const [targetEndDate,   setTargetEndDate]   = useState('')
  const [timezone,        setTimezone]        = useState('America/New_York')
  const [workingDays,     setWorkingDays]     = useState<number[]>([1,2,3,4,5])
  const [defaultTaktUnit, setDefaultTaktUnit] = useState<TaktUnit>('week')
  const [step1Error,      setStep1Error]      = useState('')

  // Holds the created project ID
  const [projectId, setProjectId] = useState<string | null>(null)

  // ── Step 2: Locations ──────────────────────────────────────────────────────
  const [locations, setLocations] = useState<Location[]>([])
  const [locName,   setLocName]   = useState('')
  const [locType,   setLocType]   = useState('Building')
  const [locParent, setLocParent] = useState('')

  // Quick floor generation
  const [showFloorGen,    setShowFloorGen]    = useState(false)
  const [floorCount,      setFloorCount]      = useState(3)
  const [floorPrefix,     setFloorPrefix]     = useState('Floor')
  const [floorParent,     setFloorParent]     = useState('')
  const [floorStartNum,   setFloorStartNum]   = useState(1)

  // Copy from project
  const [showCopyProject, setShowCopyProject] = useState(false)
  const [copyFromId,      setCopyFromId]      = useState('')

  // ── Step 3: Trades ─────────────────────────────────────────────────────────
  const [selectedPresets, setSelectedPresets] = useState<Set<string>>(new Set())
  const [customTrades,    setCustomTrades]    = useState<Array<{ tradeName: string; color: string }>>([])
  const [customName,      setCustomName]      = useState('')
  const [customColor,     setCustomColor]     = useState('#4A90E2')
  const [trades, setTrades] = useState<Trade[]>([])

  // ── Step 4: Teams ──────────────────────────────────────────────────────────
  const [teamsByTrade, setTeamsByTrade] = useState<Record<string, Array<{ teamName: string; subcontractorName: string }>>>({})
  const [activeTradeTab, setActiveTradeTab] = useState('')
  const [teamInput, setTeamInput] = useState('')
  const [subInput,  setSubInput]  = useState('')

  // ── Step 5: Takt Periods ───────────────────────────────────────────────────
  const [tpStart, setTpStart] = useState(startDate)
  const [tpUnit,  setTpUnit]  = useState<TaktUnit>(defaultTaktUnit)
  const [tpCount, setTpCount] = useState(8)
  const [tpPreview, setTpPreview] = useState<TaktPeriod[]>([])
  const [tpGenerated, setTpGenerated] = useState(false)

  // ─── Step helpers ──────────────────────────────────────────────────────────

  function commitStep1() {
    if (!projectName.trim()) { setStep1Error('Project name is required.'); return }
    if (!startDate)          { setStep1Error('Start date is required.'); return }

    const proj = store.createProject({
      projectName:     projectName.trim(),
      startDate,
      targetEndDate:   targetEndDate || null,
      timezone,
      workingDays,
      defaultTaktUnit,
      createdBy:       'user-001',
    })
    setProjectId(proj.projectId)
    setTpStart(startDate)
    setTpUnit(defaultTaktUnit)
    setStep1Error('')
    setStep(2)
  }

  function addLocation() {
    if (!locName.trim() || !projectId) return
    const newLoc = store.addLocation({
      projectId,
      parentLocationId: locParent || null,
      locationName:     locName.trim(),
      locationType:     locType || null,
    })
    setLocations(prev => [...prev, newLoc])
    setLocName('')
  }

  function removeLocation(locationId: string) {
    store.deleteLocation(locationId)
    // Remove this location and all its children from local state too
    const toRemove = new Set<string>()
    toRemove.add(locationId)
    // Collect descendants from local state
    const collectDesc = (id: string) => {
      locations.forEach(l => {
        if (l.parentLocationId === id) {
          toRemove.add(l.locationId)
          collectDesc(l.locationId)
        }
      })
    }
    collectDesc(locationId)
    setLocations(prev => prev.filter(l => !toRemove.has(l.locationId)))
  }

  function handleGenerateFloors() {
    if (!projectId) return
    const parentId = floorParent || null
    const added: Location[] = []
    for (let i = 0; i < floorCount; i++) {
      const num = floorStartNum + i
      const name = `${floorPrefix} ${num}`
      const newLoc = store.addLocation({
        projectId,
        parentLocationId: parentId,
        locationName: name,
        locationType: 'Floor',
        sequenceOrder: locations.filter(l => l.parentLocationId === parentId).length + i,
      })
      added.push(newLoc)
    }
    setLocations(prev => [...prev, ...added])
    setShowFloorGen(false)
  }

  function handleCopyLocations() {
    if (!projectId || !copyFromId) return
    // Copy locations from source project, re-parenting them under the new projectId
    const sourceLocations = store.locations.filter(l => l.projectId === copyFromId)
    // Sort by depth so parents are added before children
    const sorted = [...sourceLocations].sort((a, b) => a.depth - b.depth)
    // Map old locationId → new locationId
    const idMap = new Map<string, string>()
    const added: Location[] = []
    for (const loc of sorted) {
      const newParentId = loc.parentLocationId ? (idMap.get(loc.parentLocationId) ?? null) : null
      const newLoc = store.addLocation({
        projectId,
        parentLocationId: newParentId,
        locationName:     loc.locationName,
        locationType:     loc.locationType,
        sequenceOrder:    loc.sequenceOrder,
      })
      idMap.set(loc.locationId, newLoc.locationId)
      added.push(newLoc)
    }
    setLocations(prev => [...prev, ...added])
    setShowCopyProject(false)
    setCopyFromId('')
  }

  function commitStep3() {
    if (!projectId) return
    const all: Trade[] = []

    for (const name of selectedPresets) {
      const preset = TRADE_PRESETS.find(p => p.tradeName === name)!
      const t = store.addTrade(projectId, preset.tradeName, preset.color)
      all.push(t)
    }
    for (const c of customTrades) {
      const t = store.addTrade(projectId, c.tradeName, c.color)
      all.push(t)
    }

    setTrades(all)
    const init: Record<string, Array<{ teamName: string; subcontractorName: string }>> = {}
    for (const t of all) init[t.tradeId] = []
    setTeamsByTrade(init)
    if (all.length > 0) setActiveTradeTab(all[0].tradeId)
    setStep(4)
  }

  function addTeam() {
    if (!teamInput.trim() || !activeTradeTab) return
    setTeamsByTrade(prev => ({
      ...prev,
      [activeTradeTab]: [
        ...(prev[activeTradeTab] ?? []),
        { teamName: teamInput.trim(), subcontractorName: subInput.trim() },
      ],
    }))
    setTeamInput('')
    setSubInput('')
  }

  function commitStep4() {
    if (!projectId) return
    for (const [tradeId, teams] of Object.entries(teamsByTrade)) {
      for (const t of teams) {
        store.addTeam({
          projectId,
          tradeId,
          teamName:          t.teamName,
          subcontractorName: t.subcontractorName || null,
        })
      }
    }
    setTpPreview(generateTaktPeriods(tpStart, tpUnit, tpCount, projectId))
    setStep(5)
  }

  function handleGeneratePreview() {
    if (!projectId) return
    setTpPreview(generateTaktPeriods(tpStart, tpUnit, tpCount, projectId))
    setTpGenerated(true)
  }

  function commitStep5() {
    if (!projectId) return
    // Generate fresh from current settings before saving
    const periods = generateTaktPeriods(tpStart, tpUnit, tpCount, projectId)
    store.addTaktPeriods(periods)
    setTpPreview(periods)
    setTpGenerated(true)
    setStep(6)
  }

  function skipStep5() {
    setStep(6)
  }

  function finishWizard() {
    if (!projectId) return
    selectProject(projectId)
    navigate(`/projects/${projectId}/calendar`)
  }

  // Other projects (for copy feature)
  const otherProjects = store.projects.filter(p => p.projectId !== projectId)

  // ─── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-muted/30 flex flex-col">
      {/* Top bar */}
      <header className="px-6 py-4 bg-background border-b flex items-center justify-between">
        <span className="font-bold text-lg tracking-tight">TAKT</span>
        <button
          onClick={() => navigate('/projects')}
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          ← Back to Projects
        </button>
      </header>

      <div className="flex-1 flex items-start justify-center pt-8 sm:pt-10 px-4 pb-10">
        <div className="w-full max-w-xl">
          {/* Progress */}
          <div className="flex items-center gap-2 mb-8">
            {[1,2,3,4,5,6].map(n => (
              <React.Fragment key={n}>
                <div className={[
                  'h-7 w-7 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0',
                  n < step  ? 'bg-primary text-primary-foreground' :
                  n === step ? 'bg-primary text-primary-foreground ring-2 ring-primary ring-offset-2' :
                               'bg-muted text-muted-foreground',
                ].join(' ')}>
                  {n < step ? '✓' : n}
                </div>
                {n < 6 && <div className={`flex-1 h-0.5 ${n < step ? 'bg-primary' : 'bg-border'}`} />}
              </React.Fragment>
            ))}
          </div>

          {/* ── Step 1: Project ─────────────────────────────────────────────── */}
          {step === 1 && (
            <WizardCard title="Create your project" subtitle="Fill in the basics — you can always change these later.">
              <Field label="Project Name *">
                <input
                  type="text"
                  value={projectName}
                  onChange={e => setProjectName(e.target.value)}
                  placeholder="e.g. Riverside Tower A"
                  autoFocus
                  className={inputCls}
                />
              </Field>

              <div className="grid grid-cols-2 gap-3">
                <Field label="Start Date *">
                  <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className={inputCls} />
                </Field>
                <Field label="Target End Date">
                  <input type="date" value={targetEndDate} onChange={e => setTargetEndDate(e.target.value)} className={inputCls} />
                </Field>
              </div>

              <Field label="Timezone">
                <select value={timezone} onChange={e => setTimezone(e.target.value)} className={inputCls}>
                  {TIMEZONE_OPTIONS.map(tz => (
                    <option key={tz} value={tz}>{tz}</option>
                  ))}
                </select>
              </Field>

              <Field label="Default Takt Unit">
                <div className="flex gap-2">
                  {TAKT_UNIT_OPTIONS.map(u => (
                    <button
                      key={u.value}
                      type="button"
                      onClick={() => setDefaultTaktUnit(u.value)}
                      className={[
                        'flex-1 py-2 text-xs font-medium rounded-md border transition-colors',
                        defaultTaktUnit === u.value
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'bg-background hover:bg-muted border-border',
                      ].join(' ')}
                    >
                      {u.label}
                    </button>
                  ))}
                </div>
              </Field>

              <Field label="Working Days">
                <div className="flex gap-1.5">
                  {WORKING_DAYS.map(d => (
                    <button
                      key={d.value}
                      type="button"
                      onClick={() => setWorkingDays(prev =>
                        prev.includes(d.value) ? prev.filter(x => x !== d.value) : [...prev, d.value]
                      )}
                      className={[
                        'flex-1 py-1.5 text-xs font-medium rounded border transition-colors',
                        workingDays.includes(d.value)
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'bg-background hover:bg-muted border-border text-muted-foreground',
                      ].join(' ')}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </Field>

              {step1Error && <p className="text-xs text-destructive">{step1Error}</p>}
              <WizardNav onNext={commitStep1} nextLabel="Create Project →" />
            </WizardCard>
          )}

          {/* ── Step 2: Locations ───────────────────────────────────────────── */}
          {step === 2 && (
            <WizardCard
              title="Set up locations"
              subtitle="Build your location hierarchy — Building → Floor → Zone → Unit. Events are scheduled to a specific location."
            >
              {/* Quick actions row */}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => { setShowFloorGen(g => !g); setShowCopyProject(false) }}
                  className={[
                    'text-xs px-3 py-1.5 rounded-md border transition-colors',
                    showFloorGen
                      ? 'bg-primary/10 border-primary text-primary'
                      : 'bg-background border-border hover:bg-muted text-muted-foreground',
                  ].join(' ')}
                >
                  ⚡ Quick generate floors
                </button>
                {otherProjects.length > 0 && (
                  <button
                    type="button"
                    onClick={() => { setShowCopyProject(g => !g); setShowFloorGen(false) }}
                    className={[
                      'text-xs px-3 py-1.5 rounded-md border transition-colors',
                      showCopyProject
                        ? 'bg-primary/10 border-primary text-primary'
                        : 'bg-background border-border hover:bg-muted text-muted-foreground',
                    ].join(' ')}
                  >
                    📋 Copy from project
                  </button>
                )}
              </div>

              {/* Floor generator panel */}
              {showFloorGen && (
                <div className="border rounded-lg p-3 bg-muted/20 space-y-3">
                  <p className="text-xs font-medium text-muted-foreground">Generate floors automatically</p>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <div className="space-y-1">
                      <label className="text-xs text-muted-foreground">Prefix</label>
                      <input
                        type="text"
                        value={floorPrefix}
                        onChange={e => setFloorPrefix(e.target.value)}
                        placeholder="Floor"
                        className={inputCls}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs text-muted-foreground">Start #</label>
                      <input
                        type="number"
                        min={0}
                        max={99}
                        value={floorStartNum}
                        onChange={e => setFloorStartNum(parseInt(e.target.value) || 1)}
                        className={inputCls}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs text-muted-foreground">Count</label>
                      <input
                        type="number"
                        min={1}
                        max={50}
                        value={floorCount}
                        onChange={e => setFloorCount(Math.max(1, parseInt(e.target.value) || 1))}
                        className={inputCls}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs text-muted-foreground">Parent</label>
                      <select value={floorParent} onChange={e => setFloorParent(e.target.value)} className={inputCls}>
                        <option value="">(root)</option>
                        {locations.filter(l => l.depth < 2).map(l => (
                          <option key={l.locationId} value={l.locationId}>
                            {'—'.repeat(l.depth)} {l.locationName}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <p className="text-xs text-muted-foreground flex-1">
                      Will create: <span className="font-medium text-foreground">
                        {Array.from({ length: Math.min(floorCount, 4) }, (_, i) => `${floorPrefix} ${floorStartNum + i}`).join(', ')}
                        {floorCount > 4 ? `, … (+${floorCount - 4} more)` : ''}
                      </span>
                    </p>
                    <button
                      type="button"
                      onClick={handleGenerateFloors}
                      disabled={!floorPrefix.trim()}
                      className="px-3 py-1.5 text-xs font-medium rounded-md bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-40 transition-colors"
                    >
                      Generate
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowFloorGen(false)}
                      className="px-3 py-1.5 text-xs rounded-md border hover:bg-muted transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {/* Copy from project panel */}
              {showCopyProject && (
                <div className="border rounded-lg p-3 bg-muted/20 space-y-3">
                  <p className="text-xs font-medium text-muted-foreground">Copy location structure from another project</p>
                  <div className="flex gap-2">
                    <select
                      value={copyFromId}
                      onChange={e => setCopyFromId(e.target.value)}
                      className={`${inputCls} flex-1`}
                    >
                      <option value="">Select a project…</option>
                      {otherProjects.map(p => (
                        <option key={p.projectId} value={p.projectId}>
                          {p.projectName} ({store.locations.filter(l => l.projectId === p.projectId).length} locations)
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={handleCopyLocations}
                      disabled={!copyFromId}
                      className="px-3 py-1.5 text-xs font-medium rounded-md bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-40 transition-colors shrink-0"
                    >
                      Copy
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowCopyProject(false)}
                      className="px-3 py-1.5 text-xs rounded-md border hover:bg-muted transition-colors shrink-0"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {/* Manual add form */}
              <div className="border-t pt-3 space-y-2">
                <p className="text-xs font-medium text-muted-foreground">Add location manually</p>
                {/* Row 1: Name */}
                <input
                  type="text"
                  value={locName}
                  onChange={e => setLocName(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && addLocation()}
                  placeholder="Location name, e.g. Floor 1"
                  className={inputCls}
                />
                {/* Row 2: Type + Parent + Add */}
                <div className="flex gap-2">
                  <div className="flex-1 min-w-0">
                    <label className="text-xs text-muted-foreground block mb-1">Type</label>
                    <select value={locType} onChange={e => setLocType(e.target.value)} className={inputCls}>
                      {LOCATION_TYPE_PRESETS.map(t => <option key={t} value={t}>{t}</option>)}
                      <option value="">Custom…</option>
                    </select>
                  </div>
                  <div className="flex-1 min-w-0">
                    <label className="text-xs text-muted-foreground block mb-1">Parent</label>
                    <select value={locParent} onChange={e => setLocParent(e.target.value)} className={inputCls}>
                      <option value="">(root)</option>
                      {locations.filter(l => l.depth < 2).map(l => (
                        <option key={l.locationId} value={l.locationId}>
                          {'—'.repeat(l.depth)} {l.locationName}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-end">
                    <button
                      type="button"
                      onClick={addLocation}
                      disabled={!locName.trim()}
                      className="px-3 py-2 text-sm font-medium rounded-md bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-40 transition-colors"
                    >
                      Add
                    </button>
                  </div>
                </div>
              </div>

              {/* Tree list */}
              {locations.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4 border rounded-md bg-muted/10">
                  No locations yet. Use the tools above or add one manually.
                </p>
              ) : (
                <div className="border rounded-md divide-y max-h-56 overflow-y-auto">
                  {locations.map(loc => (
                    <div
                      key={loc.locationId}
                      className="flex items-center justify-between px-3 py-2 text-sm"
                      style={{ paddingLeft: `${12 + loc.depth * 16}px` }}
                    >
                      <span>
                        <span className="font-medium">{loc.locationName}</span>
                        {loc.locationType && (
                          <span className="ml-2 text-[11px] text-muted-foreground">({loc.locationType})</span>
                        )}
                      </span>
                      <button
                        onClick={() => removeLocation(loc.locationId)}
                        className="text-muted-foreground hover:text-destructive transition-colors text-lg leading-none"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <WizardNav
                onBack={() => setStep(1)}
                onNext={() => setStep(3)}
                onSkip={() => setStep(3)}
                nextLabel="Next: Trades →"
                skipLabel="Skip for now"
              />
            </WizardCard>
          )}

          {/* ── Step 3: Trades ──────────────────────────────────────────────── */}
          {step === 3 && (
            <WizardCard
              title="Set up trades"
              subtitle="Select from common trades or add your own. Trades are used to color-code events."
            >
              {/* Preset grid */}
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-2">Quick add (click to select)</p>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {TRADE_PRESETS.map(p => {
                    const on = selectedPresets.has(p.tradeName)
                    return (
                      <button
                        key={p.tradeName}
                        type="button"
                        onClick={() => setSelectedPresets(prev => {
                          const next = new Set(prev)
                          on ? next.delete(p.tradeName) : next.add(p.tradeName)
                          return next
                        })}
                        className={[
                          'flex items-center gap-1.5 px-2 py-2 rounded-md border text-xs font-medium transition-all',
                          on ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-background hover:bg-muted',
                        ].join(' ')}
                      >
                        <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: p.color }} />
                        {p.tradeName}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Custom trade */}
              <div className="border-t pt-3">
                <p className="text-xs font-medium text-muted-foreground mb-2">Add custom trade</p>
                <div className="flex gap-2 items-end">
                  <div className="flex-1 space-y-1">
                    <label className="text-xs font-medium text-muted-foreground">Name</label>
                    <input
                      type="text"
                      value={customName}
                      onChange={e => setCustomName(e.target.value)}
                      placeholder="Trade name"
                      className={inputCls}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-muted-foreground">Color</label>
                    <input
                      type="color"
                      value={customColor}
                      onChange={e => setCustomColor(e.target.value)}
                      className="h-9 w-12 rounded border border-border cursor-pointer"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (!customName.trim()) return
                      setCustomTrades(prev => [...prev, { tradeName: customName.trim(), color: customColor }])
                      setCustomName('')
                    }}
                    disabled={!customName.trim()}
                    className="px-3 py-2 text-sm font-medium rounded-md bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-40 transition-colors"
                  >
                    Add
                  </button>
                </div>
              </div>

              {/* Selected list */}
              {(selectedPresets.size > 0 || customTrades.length > 0) && (
                <div className="flex flex-wrap gap-1.5">
                  {[...selectedPresets].map(name => {
                    const p = TRADE_PRESETS.find(t => t.tradeName === name)!
                    return (
                      <span key={name} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs border bg-background">
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: p.color }} />
                        {name}
                        <button onClick={() => setSelectedPresets(prev => { const n = new Set(prev); n.delete(name); return n })} className="ml-0.5 text-muted-foreground hover:text-foreground">×</button>
                      </span>
                    )
                  })}
                  {customTrades.map((t, i) => (
                    <span key={i} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs border bg-background">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: t.color }} />
                      {t.tradeName}
                      <button onClick={() => setCustomTrades(prev => prev.filter((_, j) => j !== i))} className="ml-0.5 text-muted-foreground hover:text-foreground">×</button>
                    </span>
                  ))}
                </div>
              )}

              <WizardNav
                onBack={() => setStep(2)}
                onNext={commitStep3}
                onSkip={() => { setTrades([]); setStep(4) }}
                nextLabel="Next: Teams →"
                skipLabel="Skip"
              />
            </WizardCard>
          )}

          {/* ── Step 4: Teams ───────────────────────────────────────────────── */}
          {step === 4 && (
            <WizardCard
              title="Set up teams"
              subtitle="Create crews or subcontractors for each trade. Teams are assigned to events."
            >
              {trades.length === 0 ? (
                <p className="text-sm text-muted-foreground py-2 border rounded-md bg-muted/10 text-center px-4">
                  No trades were added. You can add teams later from Project Setup.
                </p>
              ) : (
                <>
                  {/* Trade selector — scrollable on narrow screens, wraps on wide */}
                  <div className="overflow-x-auto -mx-1 px-1">
                    <div className="flex gap-1 border-b min-w-max pb-0">
                      {trades.map(t => (
                        <button
                          key={t.tradeId}
                          onClick={() => setActiveTradeTab(t.tradeId)}
                          className={[
                            'flex items-center gap-1.5 px-3 py-2 text-sm font-medium border-b-2 -mb-px transition-colors whitespace-nowrap',
                            activeTradeTab === t.tradeId
                              ? 'border-primary text-primary'
                              : 'border-transparent text-muted-foreground hover:text-foreground hover:border-muted-foreground/30',
                          ].join(' ')}
                        >
                          <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: t.color }} />
                          {t.tradeName}
                          {(teamsByTrade[t.tradeId]?.length ?? 0) > 0 && (
                            <span className="ml-0.5 text-[10px] bg-primary/15 text-primary rounded-full px-1.5 py-0.5 font-semibold">
                              {teamsByTrade[t.tradeId].length}
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Team add form — stacks on mobile */}
                  <div className="space-y-2">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-muted-foreground">Team Name</label>
                        <input
                          type="text"
                          value={teamInput}
                          onChange={e => setTeamInput(e.target.value)}
                          onKeyDown={e => e.key === 'Enter' && addTeam()}
                          placeholder="e.g. Concrete Crew A"
                          className={inputCls}
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-muted-foreground">Subcontractor (optional)</label>
                        <input
                          type="text"
                          value={subInput}
                          onChange={e => setSubInput(e.target.value)}
                          onKeyDown={e => e.key === 'Enter' && addTeam()}
                          placeholder="Company name"
                          className={inputCls}
                        />
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={addTeam}
                      disabled={!teamInput.trim()}
                      className="w-full sm:w-auto px-4 py-2 text-sm font-medium rounded-md bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-40 transition-colors"
                    >
                      Add Team
                    </button>
                  </div>

                  {/* Team list for active trade */}
                  {(teamsByTrade[activeTradeTab] ?? []).length > 0 ? (
                    <div className="border rounded-md divide-y max-h-44 overflow-y-auto">
                      {(teamsByTrade[activeTradeTab] ?? []).map((t, i) => (
                        <div key={i} className="flex items-center justify-between px-3 py-2 text-sm">
                          <span>
                            <span className="font-medium">{t.teamName}</span>
                            {t.subcontractorName && (
                              <span className="ml-2 text-xs text-muted-foreground">{t.subcontractorName}</span>
                            )}
                          </span>
                          <button
                            onClick={() => setTeamsByTrade(prev => ({
                              ...prev,
                              [activeTradeTab]: (prev[activeTradeTab] ?? []).filter((_, j) => j !== i),
                            }))}
                            className="text-muted-foreground hover:text-destructive text-lg leading-none"
                          >×</button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground text-center py-3 border rounded-md bg-muted/10">
                      No teams for this trade yet.
                    </p>
                  )}
                </>
              )}

              <WizardNav
                onBack={() => setStep(3)}
                onNext={commitStep4}
                onSkip={commitStep4}
                nextLabel="Next: TAKT Periods →"
                skipLabel="Skip"
              />
            </WizardCard>
          )}

          {/* ── Step 5: Takt Periods ────────────────────────────────────────── */}
          {step === 5 && (
            <WizardCard
              title="Generate TAKT periods"
              subtitle="Define the rhythm of your schedule. Periods divide the project timeline into equal-duration slots."
            >
              <div className="grid grid-cols-3 gap-3">
                <Field label="Start Date">
                  <input
                    type="date"
                    value={tpStart}
                    onChange={e => { setTpStart(e.target.value); setTpGenerated(false) }}
                    className={inputCls}
                  />
                </Field>
                <Field label="Takt Unit">
                  <select
                    value={tpUnit}
                    onChange={e => { setTpUnit(e.target.value as TaktUnit); setTpGenerated(false) }}
                    className={inputCls}
                  >
                    {TAKT_UNIT_OPTIONS.map(u => <option key={u.value} value={u.value}>{u.label}</option>)}
                  </select>
                </Field>
                <Field label="# of Periods">
                  <input
                    type="number"
                    min={1}
                    max={52}
                    value={tpCount}
                    onChange={e => { setTpCount(Math.max(1, parseInt(e.target.value) || 1)); setTpGenerated(false) }}
                    className={inputCls}
                  />
                </Field>
              </div>

              {/* Preview button — secondary, only pre-commit */}
              <button
                type="button"
                onClick={handleGeneratePreview}
                className="w-full py-2 text-sm font-medium rounded-md border bg-background hover:bg-muted transition-colors"
              >
                Preview {tpCount} period{tpCount !== 1 ? 's' : ''}
              </button>

              {tpPreview.length > 0 && (
                <div className="border rounded-md overflow-hidden max-h-52 overflow-y-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-muted sticky top-0">
                      <tr>
                        <th className="text-left px-3 py-2 font-medium text-muted-foreground w-10">#</th>
                        <th className="text-left px-3 py-2 font-medium text-muted-foreground">Label</th>
                        <th className="text-left px-3 py-2 font-medium text-muted-foreground">Start</th>
                        <th className="text-left px-3 py-2 font-medium text-muted-foreground">End</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {tpPreview.map(p => (
                        <tr key={p.taktPeriodId}>
                          <td className="px-3 py-1.5 text-muted-foreground">{p.sequenceNo}</td>
                          <td className="px-3 py-1.5 font-medium">{p.label}</td>
                          <td className="px-3 py-1.5 text-muted-foreground">{p.startDate}</td>
                          <td className="px-3 py-1.5 text-muted-foreground">{p.endDate}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* CTA: Generate is primary; Skip is subtle secondary */}
              <div className="pt-2 border-t space-y-2">
                <div className="flex items-center justify-between">
                  <button
                    onClick={() => setStep(4)}
                    className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                  >
                    ← Back
                  </button>
                  <button
                    onClick={commitStep5}
                    className="px-5 py-2 text-sm font-semibold rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
                  >
                    Generate &amp; Continue →
                  </button>
                </div>
                <div className="text-center">
                  <button
                    onClick={skipStep5}
                    className="text-xs text-muted-foreground hover:text-foreground transition-colors underline-offset-2 hover:underline"
                  >
                    Skip for now — I'll add periods in Setup
                  </button>
                </div>
              </div>
            </WizardCard>
          )}

          {/* ── Step 6: Done ────────────────────────────────────────────────── */}
          {step === 6 && (
            <WizardCard
              title="You're ready to schedule"
              subtitle="Your project is configured. Choose how you'd like to continue."
            >
              {projectId && (
                <div className="space-y-2">
                  <SummaryRow label="Project"      value={projectName} />
                  <SummaryRow label="Locations"    value={`${locations.length} location${locations.length !== 1 ? 's' : ''}`} />
                  <SummaryRow label="Trades"       value={`${trades.length} trade${trades.length !== 1 ? 's' : ''}`} />
                  <SummaryRow label="TAKT Periods" value={tpPreview.length > 0 ? `${tpPreview.length} periods` : 'None — add in Setup'} dim={tpPreview.length === 0} />
                </div>
              )}

              <div className="pt-2 space-y-2">
                {/* Primary: Start scheduling */}
                <button
                  onClick={finishWizard}
                  className="w-full py-2.5 text-sm font-semibold rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
                >
                  Start Scheduling →
                </button>
                {/* Secondary: Stay in Setup */}
                <button
                  onClick={() => projectId && navigate(`/projects/${projectId}/setup`)}
                  className="w-full py-2 text-sm font-medium rounded-md border hover:bg-muted transition-colors"
                >
                  Continue in Setup
                </button>
              </div>

              {/* Back — don't trap the user */}
              <div className="pt-1 text-center">
                <button
                  onClick={() => setStep(5)}
                  className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                >
                  ← Back to TAKT Periods
                </button>
              </div>
            </WizardCard>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Sub-components ───────────────────────────────────────────────────────────

const inputCls = 'w-full px-3 py-2 text-sm border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary'

function WizardCard({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="bg-background border rounded-xl shadow-sm p-5 sm:p-6 space-y-5">
      <div>
        <h2 className="text-xl font-bold">{title}</h2>
        <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>
      </div>
      {children}
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <label className="text-xs font-medium text-muted-foreground">{label}</label>
      {children}
    </div>
  )
}

function WizardNav({
  onBack, onNext, onSkip, nextLabel, skipLabel,
}: {
  onBack?:    () => void
  onNext?:    () => void
  onSkip?:    () => void
  nextLabel?: string
  skipLabel?: string
}) {
  return (
    <div className="flex items-center justify-between pt-2 border-t">
      <div>
        {onBack && (
          <button onClick={onBack} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
            ← Back
          </button>
        )}
      </div>
      <div className="flex gap-2">
        {onSkip && skipLabel && (
          <button onClick={onSkip} className="px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
            {skipLabel}
          </button>
        )}
        {onNext && (
          <button
            onClick={onNext}
            className="px-4 py-1.5 text-sm font-medium rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            {nextLabel ?? 'Next →'}
          </button>
        )}
      </div>
    </div>
  )
}

function SummaryRow({ label, value, dim }: { label: string; value: string; dim?: boolean }) {
  return (
    <div className="flex items-center justify-between py-2 border-b last:border-0">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className={`text-sm font-medium ${dim ? 'text-muted-foreground' : ''}`}>{value}</span>
    </div>
  )
}
