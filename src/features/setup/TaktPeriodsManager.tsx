// ─────────────────────────────────────────────────────────────────────────────
// TaktPeriodsManager — ordered list with inline add/edit + bulk generator.
//
// - Shows ordered list of takt periods (T1, T2, ...)
// - "Add Next Period" pre-fills startDate = prevEnd+1, label = T{N+1}
// - Inline edit of label, startDate, endDate
// - Bulk generator: start date + takt unit + count → preview + commit
// - Delete with event guard
// ─────────────────────────────────────────────────────────────────────────────

import React, { useState } from 'react'
import { addDays, format, parseISO } from 'date-fns'
import { useSetupStore, generateTaktPeriods } from '../../stores/setupStore'
import type { TaktUnit } from '../../types'

interface Props {
  projectId: string
}

const UNIT_LABELS: Record<TaktUnit, string> = {
  day:    '1 day',
  week:   '1 week',
  '2week': '2 weeks',
  month:  '1 month',
}

export function TaktPeriodsManager({ projectId }: Props) {
  const store   = useSetupStore()
  const project = store.projects.find(p => p.projectId === projectId)
  const periods = store.taktPeriods
    .filter(p => p.projectId === projectId)
    .sort((a, b) => a.sequenceNo - b.sequenceNo)
  const events  = store.events.filter(e => e.projectId === projectId)

  // ── Add single state ───────────────────────────────────────────────────────
  const [addingOne,  setAddingOne]  = useState(false)
  const [oneLabel,   setOneLabel]   = useState('')
  const [oneStart,   setOneStart]   = useState('')
  const [oneEnd,     setOneEnd]     = useState('')

  // ── Edit state ─────────────────────────────────────────────────────────────
  const [editingId,    setEditingId]    = useState<string | null>(null)
  const [editLabel,    setEditLabel]    = useState('')
  const [editStart,    setEditStart]    = useState('')
  const [editEnd,      setEditEnd]      = useState('')

  // ── Bulk generator state ───────────────────────────────────────────────────
  const [showBulk,    setShowBulk]    = useState(false)
  const [bulkStart,   setBulkStart]   = useState(project?.startDate ?? '')
  const [bulkUnit,    setBulkUnit]    = useState<TaktUnit>(project?.defaultTaktUnit ?? 'week')
  const [bulkCount,   setBulkCount]   = useState(8)
  const [bulkPreview, setBulkPreview] = useState<ReturnType<typeof generateTaktPeriods>>([])

  // ── Delete confirm ─────────────────────────────────────────────────────────
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  function openAddOne() {
    const last = periods[periods.length - 1]
    const nextStart = last ? format(addDays(parseISO(last.endDate), 1), 'yyyy-MM-dd') : (project?.startDate ?? '')
    const nextLabel = `T${periods.length + 1}`
    setOneLabel(nextLabel)
    setOneStart(nextStart)
    setOneEnd(nextStart)
    setAddingOne(true)
    setEditingId(null)
    setShowBulk(false)
  }

  function handleAddOne() {
    if (!oneStart || !oneEnd || !oneLabel.trim()) return
    const nextSeq = (periods[periods.length - 1]?.sequenceNo ?? 0) + 1
    store.addTaktPeriods([{
      taktPeriodId: `tp-${Date.now().toString(36)}`,
      projectId,
      label:      oneLabel.trim(),
      startDate:  oneStart,
      endDate:    oneEnd,
      sequenceNo: nextSeq,
    }])
    setAddingOne(false)
  }

  function startEdit(p: typeof periods[0]) {
    setEditingId(p.taktPeriodId)
    setEditLabel(p.label)
    setEditStart(p.startDate)
    setEditEnd(p.endDate)
    setAddingOne(false)
  }

  function commitEdit() {
    if (!editingId || !editLabel.trim() || !editStart || !editEnd) return
    store.updateTaktPeriod(editingId, { label: editLabel.trim(), startDate: editStart, endDate: editEnd })
    setEditingId(null)
  }

  function handleDelete(taktPeriodId: string) {
    const hasEvents = events.some(e => e.taktPeriodId === taktPeriodId)
    if (hasEvents) {
      setConfirmDeleteId(taktPeriodId)
    } else {
      store.deleteTaktPeriod(taktPeriodId)
    }
  }

  function previewBulk() {
    if (!bulkStart || bulkCount < 1) return
    const startSeq = (periods[periods.length - 1]?.sequenceNo ?? 0) + 1
    setBulkPreview(generateTaktPeriods(bulkStart, bulkUnit, bulkCount, projectId, startSeq))
  }

  function commitBulk() {
    if (!bulkPreview.length) return
    store.clearTaktPeriods(projectId)
    const startSeq = 1
    const fresh = generateTaktPeriods(bulkStart, bulkUnit, bulkCount, projectId, startSeq)
    store.addTaktPeriods(fresh)
    setBulkPreview([])
    setShowBulk(false)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {periods.length} period{periods.length !== 1 ? 's' : ''}
        </p>
        <div className="flex gap-2">
          <button
            onClick={() => { setShowBulk(!showBulk); setAddingOne(false) }}
            className="px-3 py-1.5 text-sm rounded-md border hover:bg-muted transition-colors"
          >
            Regenerate All
          </button>
          <button
            onClick={openAddOne}
            className="px-3 py-1.5 text-sm font-medium rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            + Add Next Period
          </button>
        </div>
      </div>

      {/* ── Bulk generator ────────────────────────────────────────────────── */}
      {showBulk && (
        <div className="border rounded-md p-4 bg-muted/30 space-y-4">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
            Regenerate All Takt Periods
          </p>
          <p className="text-xs text-destructive">
            Warning: this will replace all existing takt periods (T1, T2, ...) for this project.
          </p>
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">Start Date</label>
              <input
                type="date"
                value={bulkStart}
                onChange={e => setBulkStart(e.target.value)}
                className="w-full px-3 py-2 text-sm border rounded-md bg-background focus:outline-none"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">Takt Unit</label>
              <select
                value={bulkUnit}
                onChange={e => setBulkUnit(e.target.value as TaktUnit)}
                className="w-full px-2 py-2 text-sm border rounded-md bg-background focus:outline-none"
              >
                {(Object.entries(UNIT_LABELS) as [TaktUnit, string][]).map(([v, l]) => (
                  <option key={v} value={v}>{l}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">Count</label>
              <input
                type="number"
                value={bulkCount}
                min={1}
                max={52}
                onChange={e => setBulkCount(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm border rounded-md bg-background focus:outline-none"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={previewBulk}
              disabled={!bulkStart || bulkCount < 1}
              className="px-3 py-1.5 text-sm rounded-md border hover:bg-muted disabled:opacity-40 transition-colors"
            >
              Preview
            </button>
            {bulkPreview.length > 0 && (
              <button
                onClick={commitBulk}
                className="px-3 py-1.5 text-sm font-medium rounded-md bg-destructive text-destructive-foreground hover:opacity-90 transition-opacity"
              >
                Replace All ({bulkPreview.length} periods)
              </button>
            )}
            <button
              onClick={() => { setShowBulk(false); setBulkPreview([]) }}
              className="px-3 py-1.5 text-sm rounded-md border hover:bg-muted transition-colors"
            >
              Cancel
            </button>
          </div>
          {bulkPreview.length > 0 && (
            <div className="max-h-48 overflow-y-auto border rounded-md divide-y text-xs">
              {bulkPreview.map(p => (
                <div key={p.taktPeriodId} className="flex items-center gap-3 px-3 py-1.5">
                  <span className="w-8 font-semibold text-primary">{p.label}</span>
                  <span className="text-muted-foreground">{p.startDate} – {p.endDate}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Add single period ─────────────────────────────────────────────── */}
      {addingOne && (
        <div className="border rounded-md p-3 bg-muted/30 space-y-3">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Add Next Period</p>
          <div className="grid grid-cols-3 gap-2">
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">Label</label>
              <input
                type="text"
                value={oneLabel}
                autoFocus
                onChange={e => setOneLabel(e.target.value)}
                className="w-full px-3 py-2 text-sm border rounded-md bg-background focus:outline-none"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">Start Date</label>
              <input
                type="date"
                value={oneStart}
                onChange={e => setOneStart(e.target.value)}
                className="w-full px-3 py-2 text-sm border rounded-md bg-background focus:outline-none"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">End Date</label>
              <input
                type="date"
                value={oneEnd}
                onChange={e => setOneEnd(e.target.value)}
                className="w-full px-3 py-2 text-sm border rounded-md bg-background focus:outline-none"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleAddOne}
              disabled={!oneStart || !oneEnd || !oneLabel.trim()}
              className="px-3 py-1.5 text-sm font-medium rounded-md bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-40 transition-colors"
            >
              Add
            </button>
            <button
              onClick={() => setAddingOne(false)}
              className="px-3 py-1.5 text-sm rounded-md border hover:bg-muted transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* ── Period list ───────────────────────────────────────────────────── */}
      {periods.length === 0 ? (
        <div className="text-center py-10 space-y-2 text-sm border rounded-md bg-amber-50/50 border-amber-200">
          <p className="font-medium text-amber-900">No TAKT periods yet</p>
          <p className="text-amber-700">TAKT periods are required to use the TAKT view.</p>
          <p className="text-xs text-amber-600">Use "Regenerate All" above to generate periods automatically from your project start date.</p>
        </div>
      ) : (
        <div className="border rounded-md divide-y overflow-hidden">
          {periods.map(period => {
            const eventCount = events.filter(e => e.taktPeriodId === period.taktPeriodId).length

            return (
              <div key={period.taktPeriodId} className="flex items-center gap-3 px-3 py-2.5">
                {editingId === period.taktPeriodId ? (
                  <div className="flex-1 flex gap-2 items-center">
                    <input
                      type="text"
                      value={editLabel}
                      autoFocus
                      onChange={e => setEditLabel(e.target.value)}
                      onKeyDown={e => { if (e.key === 'Escape') setEditingId(null) }}
                      className="w-16 px-2 py-1 text-sm border rounded bg-background focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                    <input
                      type="date"
                      value={editStart}
                      onChange={e => setEditStart(e.target.value)}
                      className="px-2 py-1 text-sm border rounded bg-background focus:outline-none"
                    />
                    <span className="text-xs text-muted-foreground">–</span>
                    <input
                      type="date"
                      value={editEnd}
                      onChange={e => setEditEnd(e.target.value)}
                      className="px-2 py-1 text-sm border rounded bg-background focus:outline-none"
                    />
                    <button onClick={commitEdit} className="text-xs text-primary font-medium hover:underline">Save</button>
                    <button onClick={() => setEditingId(null)} className="text-xs text-muted-foreground hover:text-foreground">Cancel</button>
                  </div>
                ) : (
                  <div className="flex-1 flex items-center gap-3 min-w-0">
                    <span className="text-sm font-semibold text-primary w-10 shrink-0">{period.label}</span>
                    <span className="text-sm text-muted-foreground">
                      {period.startDate} – {period.endDate}
                    </span>
                    {eventCount > 0 && (
                      <span className="text-xs text-muted-foreground ml-auto shrink-0">
                        {eventCount} event{eventCount !== 1 ? 's' : ''}
                      </span>
                    )}
                  </div>
                )}

                {editingId !== period.taktPeriodId && (
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => startEdit(period)}
                      className="text-xs text-muted-foreground hover:text-foreground px-1.5 py-0.5 rounded hover:bg-muted transition-colors"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(period.taktPeriodId)}
                      className="text-xs text-muted-foreground hover:text-destructive px-1.5 py-0.5 rounded hover:bg-muted transition-colors"
                    >
                      Delete
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* ── Delete confirm dialog ──────────────────────────────────────────── */}
      {confirmDeleteId && (
        <ConfirmDialog
          message="This takt period has events assigned to it. Deleting it will not remove those events, but they will lose their takt period assignment. Continue?"
          onConfirm={() => { store.deleteTaktPeriod(confirmDeleteId); setConfirmDeleteId(null) }}
          onCancel={() => setConfirmDeleteId(null)}
        />
      )}
    </div>
  )
}

function ConfirmDialog({ message, onConfirm, onCancel }: {
  message: string; onConfirm: () => void; onCancel: () => void
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
      <div className="bg-background border rounded-xl shadow-xl p-5 max-w-sm w-full mx-4 space-y-4">
        <p className="text-sm">{message}</p>
        <div className="flex gap-2">
          <button onClick={onCancel} className="flex-1 py-2 text-sm border rounded-md hover:bg-muted transition-colors">Cancel</button>
          <button onClick={onConfirm} className="flex-1 py-2 text-sm font-medium bg-destructive text-destructive-foreground rounded-md hover:opacity-90 transition-opacity">Delete</button>
        </div>
      </div>
    </div>
  )
}
