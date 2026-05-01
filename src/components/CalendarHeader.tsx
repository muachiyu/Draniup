// ─────────────────────────────────────────────────────────────────────────────
// CalendarHeader — view switcher + date navigator + filter toggle
// Also shows project switcher, takt view mode toggle, and column width preset.
// ─────────────────────────────────────────────────────────────────────────────

import React, { useRef, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { format } from 'date-fns'
import {
  useCalendarStore,
  useActiveFilterCount,
  formatDateRangeLabel,
} from '../stores/calendarStore'
import type { TaktViewMode, TaktColWidth } from '../stores/calendarStore'
import { useSetupStore } from '../stores/setupStore'
import type { TaktPeriod, CalendarView } from '../types'

interface CalendarHeaderProps {
  taktPeriods:      TaktPeriod[]
  onTaktNavigate?:  (direction: 'prev' | 'next' | 'today') => void
  canGoPrev?:       boolean
  canGoNext?:       boolean
}

const VIEWS: { value: CalendarView; label: string }[] = [
  { value: 'day',   label: 'Day'   },
  { value: 'week',  label: 'Week'  },
  { value: 'month', label: 'Month' },
  { value: 'takt',  label: 'TAKT'  },
]

const COL_WIDTH_OPTIONS: { value: TaktColWidth; label: string }[] = [
  { value: 'compact', label: 'S' },
  { value: 'normal',  label: 'M' },
  { value: 'wide',    label: 'L' },
]

export function CalendarHeader({
  taktPeriods,
  onTaktNavigate,
  canGoPrev = true,
  canGoNext = true,
}: CalendarHeaderProps) {
  const navigate = useNavigate()
  const {
    currentView,
    currentDate,
    setView,
    setDate,
    navigateDate,
    toggleFilterPanel,
    isFilterPanelOpen,
    selectedProjectId,
    taktViewMode,
    taktColWidth,
    setTaktViewMode,
    setTaktColWidth,
  } = useCalendarStore()

  const allProjects = useSetupStore(s => s.projects)

  // For TAKT view, delegate to the period-aware handler; otherwise use generic store action
  function handleNavigate(direction: 'prev' | 'next' | 'today') {
    if (onTaktNavigate) {
      onTaktNavigate(direction)
    } else {
      navigateDate(direction)
    }
  }

  const project = allProjects.find(p => p.projectId === selectedProjectId) ?? null

  const activeFilterCount = useActiveFilterCount()

  const dateLabel = currentView === 'takt' && taktPeriods.length > 0
    ? buildTaktLabel(taktPeriods)
    : formatDateRangeLabel(currentView, currentDate)

  const isPrevDisabled = currentView === 'takt' && !canGoPrev
  const isNextDisabled = currentView === 'takt' && !canGoNext

  return (
    <header className="flex items-center justify-between px-3 h-14 border-b shrink-0 bg-background gap-2 sm:gap-4 sm:px-4">

      {/* ── Left: project switcher + filter toggle ───────────────────────── */}
      <div className="flex items-center gap-2 min-w-0 shrink-0">
        {/* Back to projects */}
        <button
          onClick={() => navigate('/projects')}
          className="text-sm text-muted-foreground hover:text-foreground transition-colors shrink-0"
          title="All projects"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="10 4 6 8 10 12" />
          </svg>
        </button>

        {/* Project switcher dropdown */}
        {project && (
          <ProjectSwitcher
            currentProject={project}
            allProjects={allProjects}
            onSwitch={(pid) => {
              useCalendarStore.getState().selectProject(pid)
              navigate(`/projects/${pid}/calendar`)
            }}
          />
        )}

        {project && (
          <button
            onClick={() => navigate(`/projects/${selectedProjectId}/setup`)}
            className="hidden sm:inline-flex text-xs text-muted-foreground hover:text-foreground px-2 py-0.5 rounded border hover:bg-muted transition-colors shrink-0"
          >
            Setup
          </button>
        )}

        {/* Filter toggle */}
        <button
          onClick={toggleFilterPanel}
          className={[
            'relative flex items-center gap-1.5 px-2.5 py-1.5 text-sm rounded-md border',
            'transition-colors font-medium shrink-0',
            isFilterPanelOpen
              ? 'bg-primary text-primary-foreground border-primary'
              : 'bg-background text-foreground border-border hover:bg-muted',
          ].join(' ')}
          aria-pressed={isFilterPanelOpen}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
            <line x1="1" y1="3.5" x2="13" y2="3.5" />
            <line x1="3" y1="7"   x2="11" y2="7"   />
            <line x1="5" y1="10.5" x2="9" y2="10.5" />
          </svg>
          <span className="hidden sm:inline">Filters</span>
          {activeFilterCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 bg-primary text-primary-foreground text-[10px] font-bold rounded-full h-4 w-4 flex items-center justify-center leading-none">
              {activeFilterCount}
            </span>
          )}
        </button>

        {/* TAKT view controls — only when in takt view */}
        {currentView === 'takt' && (
          <>
            {/* View mode toggle: by Location / by Team */}
            <div className="hidden sm:flex items-center rounded-md border overflow-hidden shrink-0">
              {(['location', 'team'] as TaktViewMode[]).map(mode => (
                <button
                  key={mode}
                  onClick={() => setTaktViewMode(mode)}
                  className={[
                    'px-2.5 py-1 text-xs font-medium transition-colors border-r last:border-r-0',
                    taktViewMode === mode
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-background text-foreground hover:bg-muted',
                  ].join(' ')}
                  title={`Group by ${mode === 'location' ? 'Location' : 'Team'}`}
                >
                  {mode === 'location' ? 'Location' : 'Team'}
                </button>
              ))}
            </div>

            {/* Column width preset */}
            <div className="hidden sm:flex items-center rounded-md border overflow-hidden shrink-0" title="Column width">
              {COL_WIDTH_OPTIONS.map(opt => (
                <button
                  key={opt.value}
                  onClick={() => setTaktColWidth(opt.value)}
                  className={[
                    'w-7 py-1 text-xs font-medium transition-colors border-r last:border-r-0',
                    taktColWidth === opt.value
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-background text-foreground hover:bg-muted',
                  ].join(' ')}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {/* ── Center: date navigator ───────────────────────────────────────── */}
      <div className="flex items-center gap-1">
        <button
          onClick={() => handleNavigate('prev')}
          disabled={isPrevDisabled}
          className={[
            'p-1.5 rounded transition-colors',
            isPrevDisabled
              ? 'text-muted-foreground/30 cursor-not-allowed'
              : 'hover:bg-muted',
          ].join(' ')}
          aria-label="Previous"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="10 4 6 8 10 12" />
          </svg>
        </button>

        <button
          onClick={() => handleNavigate('today')}
          className="px-2 py-1 text-sm font-medium rounded hover:bg-muted transition-colors whitespace-nowrap"
        >
          Today
        </button>

        {/* Date label */}
        <span className="text-sm font-semibold min-w-[120px] sm:min-w-[180px] text-center select-none">
          {dateLabel}
        </span>

        {/* Visible date jump control — calendar icon button with native date input */}
        <DateJumpButton
          currentDate={currentDate}
          onDateChange={d => {
            setDate(d)
            // For TAKT, setDate is enough — taktPageStartIdx recalculates in CalendarPage
          }}
        />

        <button
          onClick={() => handleNavigate('next')}
          disabled={isNextDisabled}
          className={[
            'p-1.5 rounded transition-colors',
            isNextDisabled
              ? 'text-muted-foreground/30 cursor-not-allowed'
              : 'hover:bg-muted',
          ].join(' ')}
          aria-label="Next"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="6 4 10 8 6 12" />
          </svg>
        </button>
      </div>

      {/* ── Right: view switcher ─────────────────────────────────────────── */}
      <nav className="flex items-center rounded-md border overflow-hidden shrink-0">
        {VIEWS.map((v) => (
          <button
            key={v.value}
            onClick={() => setView(v.value)}
            className={[
              'px-2.5 py-1.5 text-sm font-medium transition-colors border-r last:border-r-0',
              currentView === v.value
                ? 'bg-primary text-primary-foreground'
                : 'bg-background text-foreground hover:bg-muted',
            ].join(' ')}
            aria-pressed={currentView === v.value}
          >
            {v.label}
          </button>
        ))}
      </nav>
    </header>
  )
}

// ─── DateJumpButton ──────────────────────────────────────────────────────────
// A clearly visible calendar icon button that opens a native date picker.
// The input is transparent but occupies the button area; the SVG icon is the
// visible affordance. This is reliable cross-browser.

function DateJumpButton({
  currentDate,
  onDateChange,
}: {
  currentDate: Date
  onDateChange: (d: Date) => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)

  return (
    <div className="relative" title="Jump to date">
      <button
        type="button"
        onClick={() => {
          inputRef.current?.showPicker?.()
          inputRef.current?.click()
        }}
        className="flex items-center gap-1.5 px-2 py-1 text-xs font-medium border rounded-md hover:bg-muted transition-colors text-muted-foreground hover:text-foreground shrink-0"
        aria-label="Jump to date"
      >
        <svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
          <rect x="1" y="2" width="12" height="11" rx="1.5" />
          <line x1="1" y1="6" x2="13" y2="6" />
          <line x1="4" y1="0.5" x2="4" y2="3.5" />
          <line x1="10" y1="0.5" x2="10" y2="3.5" />
        </svg>
        <span className="hidden sm:inline">Go to date</span>
      </button>
      <input
        ref={inputRef}
        type="date"
        value={format(currentDate, 'yyyy-MM-dd')}
        onChange={e => {
          if (!e.target.value) return
          const d = new Date(e.target.value + 'T00:00:00')
          if (!isNaN(d.getTime())) onDateChange(d)
        }}
        className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
        tabIndex={-1}
        aria-hidden="true"
      />
    </div>
  )
}

// ─── ProjectSwitcher ─────────────────────────────────────────────────────────

interface ProjectSwitcherProps {
  currentProject: { projectId: string; projectName: string }
  allProjects:    { projectId: string; projectName: string; isActive: boolean }[]
  onSwitch:       (projectId: string) => void
}

function ProjectSwitcher({ currentProject, allProjects, onSwitch }: ProjectSwitcherProps) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [open])

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(o => !o)}
        className="flex items-center gap-1 text-sm font-semibold hover:text-primary transition-colors max-w-[140px] sm:max-w-[180px]"
        title="Switch project"
      >
        <span className="truncate">{currentProject.projectName}</span>
        <svg
          width="12"
          height="12"
          viewBox="0 0 12 12"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className={`shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
        >
          <polyline points="2 4 6 8 10 4" />
        </svg>
      </button>

      {open && (
        <div className="absolute top-full left-0 mt-1 z-50 bg-background border rounded-lg shadow-lg min-w-[200px] py-1">
          {allProjects.map(p => (
            <button
              key={p.projectId}
              onClick={() => { onSwitch(p.projectId); setOpen(false) }}
              className={[
                'w-full text-left px-3 py-2 text-sm hover:bg-muted transition-colors flex items-center justify-between gap-2',
                p.projectId === currentProject.projectId ? 'font-semibold text-primary' : '',
              ].join(' ')}
            >
              <span className="truncate">{p.projectName}</span>
              {p.projectId === currentProject.projectId && (
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="2 6 5 9 10 3" />
                </svg>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function buildTaktLabel(taktPeriods: TaktPeriod[]): string {
  if (taktPeriods.length === 0) return 'TAKT View'
  const first = taktPeriods[0]
  const last  = taktPeriods[taktPeriods.length - 1]
  return `${first.label} – ${last.label}`
}
