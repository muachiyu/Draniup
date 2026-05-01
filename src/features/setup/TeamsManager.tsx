// ─────────────────────────────────────────────────────────────────────────────
// TeamsManager — CRUD for a project's teams, grouped by trade.
//
// Teams represent site crews and subcontractor groups — NOT user accounts.
// Each team belongs to a trade and is assigned to calendar events for
// scheduling and TAKT planning.
// ─────────────────────────────────────────────────────────────────────────────

import React, { useState } from 'react'
import { useSetupStore } from '../../stores/setupStore'

interface Props {
  projectId: string
}

export function TeamsManager({ projectId }: Props) {
  const store  = useSetupStore()
  const trades = store.trades.filter(t => t.projectId === projectId)
  const teams  = store.teams.filter(t => t.projectId === projectId)
  const events = store.events.filter(e => e.projectId === projectId)

  // ── Add state ──────────────────────────────────────────────────────────────
  const [adding,       setAdding]       = useState(false)
  const [newTradeId,   setNewTradeId]   = useState(trades[0]?.tradeId ?? '')
  const [newTeamName,  setNewTeamName]  = useState('')
  const [newSubcon,    setNewSubcon]    = useState('')

  // ── Edit state ─────────────────────────────────────────────────────────────
  const [editingId,    setEditingId]    = useState<string | null>(null)
  const [editName,     setEditName]     = useState('')
  const [editSubcon,   setEditSubcon]   = useState('')

  // ── Delete confirm ─────────────────────────────────────────────────────────
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  function handleAdd() {
    if (!newTeamName.trim() || !newTradeId) return
    store.addTeam({ projectId, tradeId: newTradeId, teamName: newTeamName.trim(), subcontractorName: newSubcon.trim() || null })
    setNewTeamName('')
    setNewSubcon('')
    setAdding(false)
  }

  function startEdit(teamId: string, teamName: string, subcontractorName: string | null) {
    setEditingId(teamId)
    setEditName(teamName)
    setEditSubcon(subcontractorName ?? '')
  }

  function commitEdit() {
    if (!editingId || !editName.trim()) return
    store.updateTeam(editingId, { teamName: editName.trim(), subcontractorName: editSubcon.trim() || null })
    setEditingId(null)
  }

  function handleDelete(teamId: string) {
    const hasEvents = events.some(e => e.teamId === teamId)
    if (hasEvents) {
      setConfirmDeleteId(teamId)
    } else {
      store.deleteTeam(teamId)
    }
  }

  if (trades.length === 0) {
    return (
      <div className="text-center py-10 space-y-2 text-sm border rounded-md bg-muted/10">
        <p className="font-medium text-foreground">No trades defined yet</p>
        <p className="text-muted-foreground">Teams belong to trades. Set up your trades first, then add teams here.</p>
        <p className="text-xs text-muted-foreground">Teams are site crews and subcontractor groups — not user accounts.</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {teams.length} team{teams.length !== 1 ? 's' : ''} across {trades.length} trade{trades.length !== 1 ? 's' : ''}
        </p>
        <button
          onClick={() => {
            setAdding(true)
            setEditingId(null)
            setNewTradeId(trades[0]?.tradeId ?? '')
          }}
          className="px-3 py-1.5 text-sm font-medium rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
        >
          + Add Team
        </button>
      </div>

      {/* ── Add form ──────────────────────────────────────────────────────── */}
      {adding && (
        <div className="border rounded-md p-3 bg-muted/30 space-y-3">
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">New crew / team</p>
            <p className="text-xs text-muted-foreground mt-0.5">Site crews and subcontractor groups — not user accounts.</p>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">Trade *</label>
              <select
                value={newTradeId}
                onChange={e => setNewTradeId(e.target.value)}
                className="w-full px-2 py-2 text-sm border rounded-md bg-background focus:outline-none"
              >
                {trades.map(t => (
                  <option key={t.tradeId} value={t.tradeId}>{t.tradeName}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">Team Name *</label>
              <input
                type="text"
                value={newTeamName}
                autoFocus
                onChange={e => setNewTeamName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleAdd()}
                placeholder="e.g. Elec Team A"
                className="w-full px-3 py-2 text-sm border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">Subcontractor</label>
              <input
                type="text"
                value={newSubcon}
                onChange={e => setNewSubcon(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleAdd()}
                placeholder="e.g. ABC Electric Co."
                className="w-full px-3 py-2 text-sm border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleAdd}
              disabled={!newTeamName.trim() || !newTradeId}
              className="px-3 py-1.5 text-sm font-medium rounded-md bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-40 transition-colors"
            >
              Add
            </button>
            <button
              onClick={() => { setAdding(false); setNewTeamName(''); setNewSubcon('') }}
              className="px-3 py-1.5 text-sm rounded-md border hover:bg-muted transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* ── Teams grouped by trade ────────────────────────────────────────── */}
      {teams.length === 0 && !adding ? (
        <div className="text-center py-10 space-y-2 text-sm border rounded-md bg-muted/10">
          <p className="font-medium text-foreground">No teams yet</p>
          <p className="text-muted-foreground">Create site crews or subcontractor teams for each trade.</p>
          <p className="text-xs text-muted-foreground">Teams are used for scheduling and TAKT planning — not user accounts.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {trades.map(trade => {
            const tradeTeams = teams.filter(t => t.tradeId === trade.tradeId)
            if (tradeTeams.length === 0) return null

            return (
              <div key={trade.tradeId} className="border rounded-md overflow-hidden">
                {/* Trade header */}
                <div className="flex items-center gap-2 px-3 py-2 bg-muted/40 border-b">
                  <div
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: trade.color }}
                  />
                  <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    {trade.tradeName}
                  </span>
                  <span className="text-xs text-muted-foreground ml-1">
                    ({tradeTeams.length})
                  </span>
                </div>

                {/* Teams under this trade */}
                <div className="divide-y">
                  {tradeTeams.map(team => {
                    const eventCount = events.filter(e => e.teamId === team.teamId).length

                    return (
                      <div key={team.teamId} className="flex items-center gap-3 px-3 py-2.5">
                        {editingId === team.teamId ? (
                          <div className="flex-1 flex gap-2 items-center">
                            <input
                              type="text"
                              value={editName}
                              autoFocus
                              onChange={e => setEditName(e.target.value)}
                              onKeyDown={e => { if (e.key === 'Enter') commitEdit(); if (e.key === 'Escape') setEditingId(null) }}
                              placeholder="Team name"
                              className="flex-1 px-2 py-1 text-sm border rounded bg-background focus:outline-none focus:ring-1 focus:ring-primary"
                            />
                            <input
                              type="text"
                              value={editSubcon}
                              onChange={e => setEditSubcon(e.target.value)}
                              placeholder="Subcontractor"
                              className="flex-1 px-2 py-1 text-sm border rounded bg-background focus:outline-none"
                            />
                            <button onClick={commitEdit} className="text-xs text-primary font-medium hover:underline">Save</button>
                            <button onClick={() => setEditingId(null)} className="text-xs text-muted-foreground hover:text-foreground">Cancel</button>
                          </div>
                        ) : (
                          <div className="flex-1 flex items-center gap-2 min-w-0">
                            <span className="text-sm font-medium truncate">{team.teamName}</span>
                            {team.subcontractorName && (
                              <span className="text-xs text-muted-foreground truncate">
                                {team.subcontractorName}
                              </span>
                            )}
                            {eventCount > 0 && (
                              <span className="text-xs text-muted-foreground shrink-0 ml-auto">
                                {eventCount} event{eventCount !== 1 ? 's' : ''}
                              </span>
                            )}
                          </div>
                        )}

                        {editingId !== team.teamId && (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              onClick={() => startEdit(team.teamId, team.teamName, team.subcontractorName)}
                              className="text-xs text-muted-foreground hover:text-foreground px-1.5 py-0.5 rounded hover:bg-muted transition-colors"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleDelete(team.teamId)}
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
              </div>
            )
          })}
        </div>
      )}

      {/* ── Delete confirm dialog ──────────────────────────────────────────── */}
      {confirmDeleteId && (
        <ConfirmDialog
          message="This team has events assigned to it. Deleting it will not remove those events, but they will lose their team assignment. Continue?"
          onConfirm={() => { store.deleteTeam(confirmDeleteId); setConfirmDeleteId(null) }}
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
