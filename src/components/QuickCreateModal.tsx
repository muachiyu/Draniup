// ─────────────────────────────────────────────────────────────────────────────
// QuickCreateModal — fast event creation wired to setupStore
//
// Minimal form: title (required), start/end datetime, location, trade, team.
// Location and taktPeriodId can be pre-filled from the click context.
// After creation, the modal closes and the side panel opens.
// ─────────────────────────────────────────────────────────────────────────────

import React, { useEffect, useRef, useState } from 'react'
import { utcToLocalInput, localInputToUtc } from '../utils/dateUtils'
import { useSetupStore } from '../stores/setupStore'
import { useCalendarStore } from '../stores/calendarStore'
import { EVENT_TYPES } from '../types'
import type { QuickCreateContext, EventType } from '../types'

interface QuickCreateModalProps {
  context:   QuickCreateContext
  timezone:  string
  onClose:   () => void
  onCreated: (eventId: string) => void
}

export function QuickCreateModal({
  context,
  timezone,
  onClose,
  onCreated,
}: QuickCreateModalProps) {
  const store     = useSetupStore()
  const { selectedProjectId } = useCalendarStore()

  const projectId  = selectedProjectId ?? ''
  const locations  = store.locations.filter(l => l.projectId === projectId && l.isActive)
  const trades     = store.trades.filter(t => t.projectId === projectId)
  const allTeams   = store.teams.filter(t => t.projectId === projectId)
  const taktPeriods = store.taktPeriods
    .filter(p => p.projectId === projectId)
    .sort((a, b) => a.sequenceNo - b.sequenceNo)

  const [title,        setTitle]        = useState('')
  const [eventType,    setEventType]    = useState<EventType>('Task')
  const [startLocal,   setStartLocal]   = useState(utcToLocalInput(context.startDatetime, timezone))
  const [endLocal,     setEndLocal]     = useState(utcToLocalInput(context.endDatetime, timezone))
  const [locationId,   setLocationId]   = useState(context.locationId ?? '')
  const [taktPeriodId, setTaktPeriodId] = useState(context.taktPeriodId ?? '')
  const [tradeId,      setTradeId]      = useState('')
  const [teamId,       setTeamId]       = useState('')
  const [error,        setError]        = useState<string | null>(null)

  const titleRef = useRef<HTMLInputElement>(null)

  useEffect(() => { titleRef.current?.focus() }, [])

  useEffect(() => {
    function handleKey(e: KeyboardEvent) { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [onClose])

  // Filter teams by selected trade
  const teams = tradeId ? allTeams.filter(t => t.tradeId === tradeId) : allTeams

  // When trade changes, reset team if it no longer belongs to that trade
  function handleTradeChange(newTradeId: string) {
    setTradeId(newTradeId)
    if (teamId) {
      const stillValid = allTeams.find(t => t.teamId === teamId && t.tradeId === newTradeId)
      if (!stillValid) setTeamId('')
    }
  }

  function handleStartChange(value: string) {
    setStartLocal(value)
    if (value > endLocal) {
      const d = new Date(value)
      d.setHours(d.getHours() + 1)
      setEndLocal(d.toISOString().slice(0, 16))
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (!title.trim()) {
      setError('Title is required.')
      titleRef.current?.focus()
      return
    }
    if (endLocal < startLocal) {
      setError('End time must be after start time.')
      return
    }
    if (!projectId) {
      setError('No project selected.')
      return
    }

    const startDatetime = localInputToUtc(startLocal, timezone)
    const endDatetime   = localInputToUtc(endLocal,   timezone)

    const eventId = `ev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`

    store.addEvent({
      eventId,
      projectId,
      title:         title.trim(),
      description:   null,
      eventType:     eventType,
      status:        'Planned',
      startDatetime,
      // Milestone: end = start (spec EVENT-5)
      endDatetime:   eventType === 'Milestone' ? startDatetime : endDatetime,
      isAllDay:      false,
      locationId:    locationId || null,
      taktPeriodId:  taktPeriodId || null,
      tradeId:       tradeId || null,
      teamId:        teamId || null,
      blockerReason: null,
      notes:         null,
      createdBy:     'user-001',
      createdAt:     new Date().toISOString(),
      updatedAt:     new Date().toISOString(),
      location:      null,
      trade:         null,
      team:          null,
      taktPeriod:    null,
    })

    onCreated(eventId)
  }

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/20 backdrop-blur-[1px]" onClick={onClose} aria-hidden />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="New Event"
        className="fixed z-50 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md bg-background border rounded-xl shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b">
          <h2 className="text-sm font-semibold">New Event</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-xl leading-none" aria-label="Close">×</button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-4 space-y-3">
          {/* Title + Event Type */}
          <div className="flex gap-2 items-end">
            <div className="flex-1 space-y-1">
              <label className="text-xs font-medium text-muted-foreground" htmlFor="qc-title">
                Title <span className="text-destructive">*</span>
              </label>
              <input
                id="qc-title"
                ref={titleRef}
                type="text"
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="e.g. Pour floor slab"
                maxLength={200}
                className="w-full px-3 py-2 text-sm border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <div className="w-32 space-y-1">
              <label className="text-xs font-medium text-muted-foreground">Type</label>
              <select
                value={eventType}
                onChange={e => setEventType(e.target.value as EventType)}
                className="w-full px-2 py-2 text-sm border rounded-md bg-background focus:outline-none"
              >
                {EVENT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
          </div>

          {/* Start / End — hide end for Milestone */}
          <div className={eventType === 'Milestone' ? '' : 'grid grid-cols-2 gap-3'}>
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground" htmlFor="qc-start">
                {eventType === 'Milestone' ? 'Date' : 'Start'}
              </label>
              <input
                id="qc-start"
                type="datetime-local"
                value={startLocal}
                onChange={e => handleStartChange(e.target.value)}
                className="w-full px-2 py-1.5 text-sm border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            {eventType !== 'Milestone' && (
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground" htmlFor="qc-end">End</label>
                <input
                  id="qc-end"
                  type="datetime-local"
                  value={endLocal}
                  min={startLocal}
                  onChange={e => setEndLocal(e.target.value)}
                  className="w-full px-2 py-1.5 text-sm border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            )}
          </div>

          {/* Location */}
          {locations.length > 0 && (
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">Location</label>
              <select
                value={locationId}
                onChange={e => setLocationId(e.target.value)}
                className="w-full px-2 py-2 text-sm border rounded-md bg-background focus:outline-none"
              >
                <option value="">(no location)</option>
                {locations.map(l => (
                  <option key={l.locationId} value={l.locationId}>
                    {'  '.repeat(l.depth)}{l.fullPath}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Trade + Team */}
          {trades.length > 0 && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">Trade</label>
                <select
                  value={tradeId}
                  onChange={e => handleTradeChange(e.target.value)}
                  className="w-full px-2 py-2 text-sm border rounded-md bg-background focus:outline-none"
                >
                  <option value="">(no trade)</option>
                  {trades.map(t => (
                    <option key={t.tradeId} value={t.tradeId}>{t.tradeName}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">Team</label>
                <select
                  value={teamId}
                  onChange={e => setTeamId(e.target.value)}
                  disabled={teams.length === 0}
                  className="w-full px-2 py-2 text-sm border rounded-md bg-background focus:outline-none disabled:opacity-50"
                >
                  <option value="">(no team)</option>
                  {teams.map(t => (
                    <option key={t.teamId} value={t.teamId}>{t.teamName}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* Takt period */}
          {taktPeriods.length > 0 && (
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">Takt Period</label>
              <select
                value={taktPeriodId}
                onChange={e => setTaktPeriodId(e.target.value)}
                className="w-full px-2 py-2 text-sm border rounded-md bg-background focus:outline-none"
              >
                <option value="">(none)</option>
                {taktPeriods.map(p => (
                  <option key={p.taktPeriodId} value={p.taktPeriodId}>
                    {p.label} ({p.startDate} – {p.endDate})
                  </option>
                ))}
              </select>
            </div>
          )}

          {error && <p className="text-xs text-destructive" role="alert">{error}</p>}

          {/* Actions */}
          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2 text-sm rounded-md border hover:bg-muted transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!title.trim()}
              className="flex-1 py-2 text-sm rounded-md bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              Create
            </button>
          </div>
        </form>
      </div>
    </>
  )
}
