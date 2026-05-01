// ─────────────────────────────────────────────────────────────────────────────
// TradesManager — CRUD for a project's trade list.
//
// - Inline add with name + color picker
// - Inline edit
// - Delete with event/team count guard
// ─────────────────────────────────────────────────────────────────────────────

import React, { useState } from 'react'
import { useSetupStore } from '../../stores/setupStore'

interface Props {
  projectId: string
}

const DEFAULT_COLORS = [
  '#3B82F6', '#10B981', '#F59E0B', '#EF4444',
  '#8B5CF6', '#EC4899', '#14B8A6', '#F97316',
]

export function TradesManager({ projectId }: Props) {
  const store  = useSetupStore()
  const trades = store.trades.filter(t => t.projectId === projectId)
  const teams  = store.teams.filter(t => t.projectId === projectId)
  const events = store.events.filter(e => e.projectId === projectId)

  // ── Add state ──────────────────────────────────────────────────────────────
  const [adding,   setAdding]   = useState(false)
  const [newName,  setNewName]  = useState('')
  const [newColor, setNewColor] = useState(DEFAULT_COLORS[0])

  // ── Edit state ─────────────────────────────────────────────────────────────
  const [editingId,    setEditingId]    = useState<string | null>(null)
  const [editName,     setEditName]     = useState('')
  const [editColor,    setEditColor]    = useState('')

  // ── Delete confirm ─────────────────────────────────────────────────────────
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  function handleAdd() {
    if (!newName.trim()) return
    store.addTrade(projectId, newName.trim(), newColor)
    setNewName('')
    setNewColor(DEFAULT_COLORS[(trades.length + 1) % DEFAULT_COLORS.length])
    setAdding(false)
  }

  function startEdit(tradeId: string, tradeName: string, color: string) {
    setEditingId(tradeId)
    setEditName(tradeName)
    setEditColor(color)
  }

  function commitEdit() {
    if (!editingId || !editName.trim()) return
    store.updateTrade(editingId, { tradeName: editName.trim(), color: editColor })
    setEditingId(null)
  }

  function handleDelete(tradeId: string) {
    const hasTeams  = teams.some(t => t.tradeId === tradeId)
    const hasEvents = events.some(e => e.tradeId === tradeId)
    if (hasTeams || hasEvents) {
      setConfirmDeleteId(tradeId)
    } else {
      store.deleteTrade(tradeId)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {trades.length} trade{trades.length !== 1 ? 's' : ''}
        </p>
        <button
          onClick={() => { setAdding(true); setEditingId(null) }}
          className="px-3 py-1.5 text-sm font-medium rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
        >
          + Add Trade
        </button>
      </div>

      {/* ── Add form ──────────────────────────────────────────────────────── */}
      {adding && (
        <div className="border rounded-md p-3 bg-muted/30 space-y-3">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">New Trade</p>
          <div className="flex gap-2 items-end">
            <div className="flex-1 space-y-1">
              <label className="text-xs font-medium text-muted-foreground">Name *</label>
              <input
                type="text"
                value={newName}
                autoFocus
                onChange={e => setNewName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleAdd()}
                placeholder="e.g. Electrical"
                className="w-full px-3 py-2 text-sm border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">Color</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={newColor}
                  onChange={e => setNewColor(e.target.value)}
                  className="w-9 h-9 rounded border cursor-pointer p-0.5 bg-background"
                />
                <div className="flex gap-1">
                  {DEFAULT_COLORS.map(c => (
                    <button
                      key={c}
                      onClick={() => setNewColor(c)}
                      className={`w-5 h-5 rounded-full border-2 transition-transform hover:scale-110 ${newColor === c ? 'border-foreground' : 'border-transparent'}`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleAdd}
              disabled={!newName.trim()}
              className="px-3 py-1.5 text-sm font-medium rounded-md bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-40 transition-colors"
            >
              Add
            </button>
            <button
              onClick={() => { setAdding(false); setNewName('') }}
              className="px-3 py-1.5 text-sm rounded-md border hover:bg-muted transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* ── Trade list ────────────────────────────────────────────────────── */}
      {trades.length === 0 ? (
        <div className="text-center py-10 space-y-2 text-sm border rounded-md bg-muted/10">
          <p className="font-medium text-foreground">No trades yet</p>
          <p className="text-muted-foreground">Trades represent types of work (e.g. Concrete, Electrical, HVAC).</p>
          <p className="text-xs text-muted-foreground">Events are tagged with a trade for colour-coding and filtering. Teams also belong to a trade.</p>
        </div>
      ) : (
        <div className="border rounded-md divide-y overflow-hidden">
          {trades.map(trade => {
            const teamCount  = teams.filter(t => t.tradeId === trade.tradeId).length
            const eventCount = events.filter(e => e.tradeId === trade.tradeId).length

            return (
              <div key={trade.tradeId} className="flex items-center gap-3 px-3 py-2.5">
                {/* Color swatch */}
                <div
                  className="w-4 h-4 rounded-full shrink-0 border border-black/10"
                  style={{ backgroundColor: trade.color }}
                />

                {/* Content */}
                {editingId === trade.tradeId ? (
                  <div className="flex-1 flex gap-2 items-center">
                    <input
                      type="text"
                      value={editName}
                      autoFocus
                      onChange={e => setEditName(e.target.value)}
                      onKeyDown={e => { if (e.key === 'Enter') commitEdit(); if (e.key === 'Escape') setEditingId(null) }}
                      className="flex-1 px-2 py-1 text-sm border rounded bg-background focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                    <input
                      type="color"
                      value={editColor}
                      onChange={e => setEditColor(e.target.value)}
                      className="w-8 h-8 rounded border cursor-pointer p-0.5 bg-background"
                    />
                    <button onClick={commitEdit} className="text-xs text-primary font-medium hover:underline">Save</button>
                    <button onClick={() => setEditingId(null)} className="text-xs text-muted-foreground hover:text-foreground">Cancel</button>
                  </div>
                ) : (
                  <div className="flex-1 flex items-center gap-2 min-w-0">
                    <span className="text-sm font-medium truncate">{trade.tradeName}</span>
                    <span className="text-xs text-muted-foreground shrink-0">
                      {teamCount} team{teamCount !== 1 ? 's' : ''}
                      {eventCount > 0 ? ` · ${eventCount} event${eventCount !== 1 ? 's' : ''}` : ''}
                    </span>
                  </div>
                )}

                {/* Actions */}
                {editingId !== trade.tradeId && (
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => startEdit(trade.tradeId, trade.tradeName, trade.color)}
                      className="text-xs text-muted-foreground hover:text-foreground px-1.5 py-0.5 rounded hover:bg-muted transition-colors"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(trade.tradeId)}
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
          message="This trade has teams or events assigned to it. Deleting it will not remove those, but they will lose their trade assignment. Continue?"
          onConfirm={() => { store.deleteTrade(confirmDeleteId); setConfirmDeleteId(null) }}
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
