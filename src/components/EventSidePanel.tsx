// ─────────────────────────────────────────────────────────────────────────────
// EventSidePanel — event detail + inline edit panel, wired to setupStore
//
// Fixed right-side panel (w-96). All mutations go through setupStore.updateEvent
// and setupStore.deleteEvent so the calendar grid reflects changes immediately.
//
// Status flow for Blocked:
//   Select "Blocked" → reveal reason textarea → explicit "Confirm" saves it.
//   Other statuses apply on select without extra confirmation.
// ─────────────────────────────────────────────────────────────────────────────

import React, { useState, useEffect } from 'react'
import { STATUS_CONFIG, EVENT_STATUSES, EVENT_TYPES } from '../types'
import { formatEventDateRange } from '../utils/dateUtils'
import { useCalendarStore } from '../stores/calendarStore'
import { useSetupStore } from '../stores/setupStore'
import type { CalendarEvent, EventStatus, Trade, Team, TaktPeriod } from '../types'

interface EventSidePanelProps {
  event:       CalendarEvent | null
  trades:      Trade[]
  teams:       Team[]
  taktPeriods: TaktPeriod[]
  timezone:    string
}

export function EventSidePanel({
  event,
  trades,
  teams,
  taktPeriods,
  timezone,
}: EventSidePanelProps) {
  const { closeEventPanel, selectedProjectId } = useCalendarStore()
  const store = useSetupStore()

  const locations = store.locations.filter(
    l => l.projectId === (selectedProjectId ?? '') && l.isActive
  )

  // ── Status ─────────────────────────────────────────────────────────────────
  const [pendingStatus,      setPendingStatus]      = useState<EventStatus | null>(null)
  const [blockerReason,      setBlockerReason]      = useState('')
  const [blockerReasonError, setBlockerReasonError] = useState(false)

  // ── Editing field state ────────────────────────────────────────────────────
  const [editTitle,   setEditTitle]   = useState('')
  const [editingTitle, setEditingTitle] = useState(false)
  const [editNotes,   setEditNotes]   = useState('')
  const [editingNotes, setEditingNotes] = useState(false)

  // ── Delete ─────────────────────────────────────────────────────────────────
  const [isDeleting,        setIsDeleting]        = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

  // Reset state when event changes
  useEffect(() => {
    setPendingStatus(null)
    setBlockerReason('')
    setEditingTitle(false)
    setEditingNotes(false)
    setShowDeleteConfirm(false)
  }, [event?.eventId])

  // ── Loading state ──────────────────────────────────────────────────────────
  if (!event) {
    return (
      <aside className="w-96 shrink-0 border-l flex flex-col">
        <div className="p-4 space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-5 bg-muted rounded animate-pulse" style={{ width: `${70 - i * 10}%` }} />
          ))}
        </div>
      </aside>
    )
  }

  // ── Status change ──────────────────────────────────────────────────────────

  function handleStatusSelect(status: EventStatus) {
    if (status === 'Blocked') {
      setPendingStatus('Blocked')
      setBlockerReason(event!.blockerReason ?? '')
      setBlockerReasonError(false)
    } else {
      store.updateEvent(event!.eventId, { status, blockerReason: null })
      setPendingStatus(null)
    }
  }

  function handleBlockedConfirm() {
    if (!blockerReason.trim()) { setBlockerReasonError(true); return }
    store.updateEvent(event!.eventId, { status: 'Blocked', blockerReason: blockerReason.trim() })
    setPendingStatus(null)
  }

  // ── Field edits ────────────────────────────────────────────────────────────

  function saveTitle() {
    if (editTitle.trim()) store.updateEvent(event!.eventId, { title: editTitle.trim() })
    setEditingTitle(false)
  }

  function saveNotes() {
    store.updateEvent(event!.eventId, { notes: editNotes || null })
    setEditingNotes(false)
  }

  // ── Delete ─────────────────────────────────────────────────────────────────

  function handleDeleteConfirm() {
    setIsDeleting(true)
    store.deleteEvent(event!.eventId)
    closeEventPanel()
  }

  // ── Inline selectors ───────────────────────────────────────────────────────

  function handleLocationChange(locationId: string) {
    store.updateEvent(event!.eventId, { locationId: locationId || null })
  }

  function handleTradeChange(tradeId: string) {
    store.updateEvent(event!.eventId, { tradeId: tradeId || null, teamId: null })
  }

  function handleTeamChange(teamId: string) {
    store.updateEvent(event!.eventId, { teamId: teamId || null })
  }

  function handleTaktPeriodChange(taktPeriodId: string) {
    store.updateEvent(event!.eventId, { taktPeriodId: taktPeriodId || null })
  }

  function handleTypeChange(eventType: string) {
    store.updateEvent(event!.eventId, { eventType: eventType as CalendarEvent['eventType'] })
  }

  const statusCfg  = STATUS_CONFIG[event.status]
  const isBlocked  = event.status === 'Blocked'
  const dateRange  = formatEventDateRange(event, timezone)

  // Teams filtered by the event's current trade
  const filteredTeams = event.tradeId
    ? teams.filter(t => t.tradeId === event.tradeId)
    : teams

  return (
    <aside className="w-96 shrink-0 border-l flex flex-col bg-background overflow-hidden">

      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <div className="px-4 py-3 border-b">
        <div className="flex items-start gap-2">
          {editingTitle ? (
            <input
              type="text"
              value={editTitle}
              autoFocus
              onChange={e => setEditTitle(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') saveTitle(); if (e.key === 'Escape') setEditingTitle(false) }}
              onBlur={saveTitle}
              className="flex-1 text-sm font-semibold px-1 py-0.5 border rounded focus:outline-none focus:ring-1 focus:ring-primary"
            />
          ) : (
            <h2
              className="flex-1 text-sm font-semibold leading-snug text-foreground cursor-pointer hover:text-primary"
              onClick={() => { setEditTitle(event.title); setEditingTitle(true) }}
              title="Click to edit"
            >
              {event.title}
            </h2>
          )}
          <button
            onClick={closeEventPanel}
            className="shrink-0 text-muted-foreground hover:text-foreground mt-0.5 text-lg leading-none"
            aria-label="Close panel"
          >
            ×
          </button>
        </div>

        <div className="flex items-center gap-2 mt-2">
          <select
            value={event.eventType}
            onChange={e => handleTypeChange(e.target.value)}
            className="text-[11px] font-medium px-2 py-0.5 rounded-full border text-muted-foreground bg-background focus:outline-none cursor-pointer"
          >
            {EVENT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
          <span
            className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
            style={{ backgroundColor: statusCfg.bgColor, color: statusCfg.color }}
          >
            {statusCfg.label}
          </span>
        </div>
      </div>

      {/* ── Scrollable body ──────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">

        {/* ── Status control ────────────────────────────────────────────────── */}
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Status</p>
          <select
            value={pendingStatus ?? event.status}
            onChange={e => handleStatusSelect(e.target.value as EventStatus)}
            className="w-full px-3 py-2 text-sm border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary cursor-pointer"
          >
            {EVENT_STATUSES.map(s => (
              <option key={s} value={s}>{STATUS_CONFIG[s].label}</option>
            ))}
          </select>

          {(pendingStatus === 'Blocked' || (isBlocked && !pendingStatus)) && (
            <div className="space-y-1.5 p-3 bg-red-50 border border-red-200 rounded-md">
              <p className="text-xs font-semibold text-red-700">
                Blocker Reason <span className="text-red-500">*</span>
              </p>
              <textarea
                value={isBlocked && !pendingStatus ? (event.blockerReason ?? '') : blockerReason}
                onChange={e => { setBlockerReason(e.target.value); setBlockerReasonError(false) }}
                readOnly={isBlocked && !pendingStatus}
                rows={3}
                placeholder="Describe the blocker…"
                className={[
                  'w-full text-sm p-2 border rounded bg-white resize-none',
                  'focus:outline-none focus:ring-2 focus:ring-red-400',
                  blockerReasonError && 'border-red-500',
                ].join(' ')}
              />
              {blockerReasonError && <p className="text-xs text-red-600">Blocker reason is required.</p>}
              {pendingStatus === 'Blocked' && (
                <div className="flex gap-2 pt-1">
                  <button
                    onClick={() => { setPendingStatus(null); setBlockerReason('') }}
                    className="flex-1 py-1.5 text-xs border rounded hover:bg-muted transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleBlockedConfirm}
                    className="flex-1 py-1.5 text-xs bg-red-600 text-white rounded hover:bg-red-700 transition-colors font-medium"
                  >
                    Confirm Blocked
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="border-t" />

        {/* ── Details ───────────────────────────────────────────────────────── */}
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Details</p>

          <MetaRow icon="🗓" label="When">{dateRange}</MetaRow>

          {/* Location selector */}
          <MetaRow icon="📍" label="Location">
            {locations.length > 0 ? (
              <select
                value={event.locationId ?? ''}
                onChange={e => handleLocationChange(e.target.value)}
                className="text-sm bg-transparent focus:outline-none cursor-pointer border-b border-dashed border-muted-foreground/30 hover:border-muted-foreground/70 transition-colors max-w-[200px]"
              >
                <option value="">(none)</option>
                {locations.map(l => (
                  <option key={l.locationId} value={l.locationId}>{l.fullPath}</option>
                ))}
              </select>
            ) : (
              <span className="text-muted-foreground text-xs">No locations set up</span>
            )}
          </MetaRow>

          {/* Trade selector */}
          <MetaRow icon="🎨" label="Trade">
            {trades.length > 0 ? (
              <div className="flex items-center gap-1.5">
                {event.trade && (
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: event.trade.color }}
                  />
                )}
                <select
                  value={event.tradeId ?? ''}
                  onChange={e => handleTradeChange(e.target.value)}
                  className="text-sm bg-transparent focus:outline-none cursor-pointer border-b border-dashed border-muted-foreground/30 hover:border-muted-foreground/70 transition-colors max-w-[180px]"
                >
                  <option value="">(none)</option>
                  {trades.map(t => (
                    <option key={t.tradeId} value={t.tradeId}>{t.tradeName}</option>
                  ))}
                </select>
              </div>
            ) : (
              <span className="text-muted-foreground text-xs">No trades set up</span>
            )}
          </MetaRow>

          {/* Team selector */}
          <MetaRow icon="👷" label="Team">
            {(event.tradeId ? filteredTeams : teams).length > 0 ? (
              <select
                value={event.teamId ?? ''}
                onChange={e => handleTeamChange(e.target.value)}
                className="text-sm bg-transparent focus:outline-none cursor-pointer border-b border-dashed border-muted-foreground/30 hover:border-muted-foreground/70 transition-colors max-w-[180px]"
              >
                <option value="">(none)</option>
                {filteredTeams.map(t => (
                  <option key={t.teamId} value={t.teamId}>{t.teamName}</option>
                ))}
              </select>
            ) : (
              <span className="text-muted-foreground text-xs">{event.tradeId ? 'No teams for this trade' : 'No teams set up'}</span>
            )}
          </MetaRow>

          {/* Takt period selector */}
          <MetaRow icon="📊" label="Takt Period">
            {taktPeriods.length > 0 ? (
              <select
                value={event.taktPeriodId ?? ''}
                onChange={e => handleTaktPeriodChange(e.target.value)}
                className="text-sm bg-transparent focus:outline-none cursor-pointer border-b border-dashed border-muted-foreground/30 hover:border-muted-foreground/70 transition-colors max-w-[150px]"
              >
                <option value="">(none)</option>
                {taktPeriods.map(p => (
                  <option key={p.taktPeriodId} value={p.taktPeriodId}>
                    {p.label} ({p.startDate})
                  </option>
                ))}
              </select>
            ) : (
              <span className="text-muted-foreground text-xs">No takt periods set up</span>
            )}
          </MetaRow>
        </div>

        {/* ── Notes ─────────────────────────────────────────────────────────── */}
        <div className="border-t" />
        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Notes</p>
          {editingNotes ? (
            <div className="space-y-1.5">
              <textarea
                value={editNotes}
                autoFocus
                onChange={e => setEditNotes(e.target.value)}
                rows={4}
                placeholder="Add notes…"
                className="w-full text-sm p-2 border rounded resize-none bg-background focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <div className="flex gap-2">
                <button onClick={saveNotes} className="text-xs text-primary font-medium hover:underline">Save</button>
                <button onClick={() => setEditingNotes(false)} className="text-xs text-muted-foreground hover:text-foreground">Cancel</button>
              </div>
            </div>
          ) : (
            <div
              onClick={() => { setEditNotes(event.notes ?? ''); setEditingNotes(true) }}
              className="text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed cursor-pointer hover:text-foreground min-h-[2rem]"
            >
              {event.notes || <span className="italic text-muted-foreground/60">Click to add notes…</span>}
            </div>
          )}
        </div>
      </div>

      {/* ── Footer actions ────────────────────────────────────────────────────── */}
      <div className="px-4 py-3 border-t space-y-2">
        {showDeleteConfirm ? (
          <div className="space-y-2">
            <p className="text-xs text-center text-muted-foreground">Delete this event? This cannot be undone.</p>
            <div className="flex gap-2">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="flex-1 py-2 text-sm border rounded-md hover:bg-muted transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteConfirm}
                disabled={isDeleting}
                className="flex-1 py-2 text-sm bg-destructive text-destructive-foreground rounded-md font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                {isDeleting ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setShowDeleteConfirm(true)}
            className="w-full py-2 text-sm text-muted-foreground hover:text-destructive border rounded-md hover:border-destructive transition-colors"
          >
            Delete Event
          </button>
        )}
      </div>
    </aside>
  )
}

// ─── MetaRow ─────────────────────────────────────────────────────────────────

function MetaRow({ icon, label, children }: { icon: string; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2 text-sm">
      <span className="text-base leading-snug shrink-0" aria-hidden>{icon}</span>
      <div className="min-w-0">
        <span className="text-muted-foreground text-xs">{label}  </span>
        <span className="text-foreground">{children}</span>
      </div>
    </div>
  )
}
