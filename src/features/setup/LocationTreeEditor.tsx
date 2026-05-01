// ─────────────────────────────────────────────────────────────────────────────
// LocationTreeEditor — CRUD for a project's location hierarchy.
//
// - Displays as indented tree (depth 0/1/2, max 3 levels)
// - Inline add row at root level; "Add child" on each row
// - Shows parent context when adding child (E1)
// - Inline name/type edit
// - Toggle active/inactive
// - Delete with event-count guard
// ─────────────────────────────────────────────────────────────────────────────

import React, { useState } from 'react'
import { useSetupStore } from '../../stores/setupStore'
import { flattenLocationTree } from '../../utils/locationUtils'
import type { FlatLocation } from '../../types'

// Expanded preset list (E2)
const LOCATION_TYPES = [
  'Building', 'Tower', 'Block', 'Phase', 'Wing',
  'Basement', 'Ground Floor', 'Floor', 'Level', 'Mezzanine', 'Penthouse', 'Roof',
  'Zone', 'Unit', 'Apartment', 'Suite', 'Bay',
  'Section', 'Area', 'Room', 'Corridor', 'Lobby', 'Stairwell',
  'Parking', 'Mechanical',
]

interface Props {
  projectId: string
}

export function LocationTreeEditor({ projectId }: Props) {
  const store         = useSetupStore()
  const locations     = store.locations.filter(l => l.projectId === projectId)
  const events        = store.events.filter(e => e.projectId === projectId)
  const flatLocations = flattenLocationTree(locations)

  // ── Add state ──────────────────────────────────────────────────────────────
  // 'root' = adding at root, string = parent locationId, null = form closed
  const [addingParentId, setAddingParentId] = useState<string | null | 'root'>(null)
  const [newName,        setNewName]        = useState('')
  const [newType,        setNewType]        = useState('Building')

  // Quick floor generator
  const [showFloorGen,  setShowFloorGen]  = useState(false)
  const [floorPrefix,   setFloorPrefix]   = useState('Floor')
  const [floorStartNum, setFloorStartNum] = useState(1)
  const [floorCount,    setFloorCount]    = useState(3)
  const [floorParentId, setFloorParentId] = useState<string>('')

  // Copy from project
  const [showCopyFrom,     setShowCopyFrom]     = useState(false)
  const [copyFromProjectId, setCopyFromProjectId] = useState('')
  const allProjects = store.projects.filter(p => p.projectId !== projectId)

  // ── Edit state ─────────────────────────────────────────────────────────────
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName,  setEditName]  = useState('')
  const [editType,  setEditType]  = useState('')

  // ── Delete confirm ─────────────────────────────────────────────────────────
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  // Resolve parent context for display (E1)
  const parentContext = addingParentId && addingParentId !== 'root'
    ? locations.find(l => l.locationId === addingParentId) ?? null
    : null

  function handleAdd(parentId: string | null) {
    if (!newName.trim()) return
    store.addLocation({
      projectId,
      parentLocationId: parentId,
      locationName:     newName.trim(),
      locationType:     newType || null,
    })
    setNewName('')
    // Keep form open for fast multi-add; close by clicking Cancel
  }

  function handleGenerateFloors() {
    const parentId = floorParentId || null
    for (let i = 0; i < floorCount; i++) {
      store.addLocation({
        projectId,
        parentLocationId: parentId,
        locationName:     `${floorPrefix} ${floorStartNum + i}`,
        locationType:     'Floor',
        sequenceOrder:    (locations.filter(l => l.parentLocationId === parentId).length) + i,
      })
    }
    setShowFloorGen(false)
  }

  function startEdit(loc: FlatLocation) {
    setEditingId(loc.locationId)
    setEditName(loc.locationName)
    setEditType(loc.locationType ?? '')
    setAddingParentId(null)
    setShowFloorGen(false)
  }

  function commitEdit(locationId: string) {
    if (!editName.trim()) return
    store.updateLocation(locationId, {
      locationName: editName.trim(),
      locationType: editType || null,
    })
    setEditingId(null)
  }

  function handleDelete(locationId: string) {
    const usedByEvents = events.some(e => e.locationId === locationId)
    const hasChildren  = locations.some(l => l.parentLocationId === locationId)
    if (usedByEvents || hasChildren) {
      setConfirmDeleteId(locationId)
    } else {
      store.deleteLocation(locationId)
    }
  }

  function handleCopyFromProject() {
    if (!copyFromProjectId) return
    const sourceLocations = store.locations.filter(l => l.projectId === copyFromProjectId)
    // Sort by depth so parents are inserted before children
    const sorted = [...sourceLocations].sort((a, b) => (a.depth ?? 0) - (b.depth ?? 0))
    const idMap = new Map<string, string>()
    for (const loc of sorted) {
      const newId = `loc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
      idMap.set(loc.locationId, newId)
      store.addLocation({
        projectId,
        parentLocationId: loc.parentLocationId ? (idMap.get(loc.parentLocationId) ?? null) : null,
        locationName: loc.locationName,
        locationType: loc.locationType,
        sequenceOrder: loc.sequenceOrder,
      })
    }
    setShowCopyFrom(false)
  }

  function openAddRoot() {
    setAddingParentId('root')
    setNewType('Building')
    setNewName('')
    setEditingId(null)
    setShowFloorGen(false)
  }

  function openAddChild(parentId: string) {
    setAddingParentId(parentId)
    setNewType('Floor')
    setNewName('')
    setEditingId(null)
    setShowFloorGen(false)
  }

  function closeAddForm() {
    setAddingParentId(null)
    setNewName('')
  }

  const resolvedParentForFloorGen = floorParentId
    ? locations.find(l => l.locationId === floorParentId)
    : null

  return (
    <div className="space-y-4">
      {/* ── Toolbar ─────────────────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          {flatLocations.length} location{flatLocations.length !== 1 ? 's' : ''} — max 3 levels deep.
        </p>
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => { setShowFloorGen(g => !g); setShowCopyFrom(false); closeAddForm() }}
            className={[
              'px-3 py-1.5 text-xs rounded-md border transition-colors',
              showFloorGen
                ? 'bg-primary/10 border-primary text-primary'
                : 'bg-background border-border text-muted-foreground hover:bg-muted',
            ].join(' ')}
          >
            ⚡ Generate floors
          </button>
          {allProjects.length > 0 && (
            <button
              onClick={() => { setShowCopyFrom(c => !c); setShowFloorGen(false); closeAddForm() }}
              className={[
                'px-3 py-1.5 text-xs rounded-md border transition-colors',
                showCopyFrom
                  ? 'bg-primary/10 border-primary text-primary'
                  : 'bg-background border-border text-muted-foreground hover:bg-muted',
              ].join(' ')}
            >
              📋 Copy from project
            </button>
          )}
          <button
            onClick={openAddRoot}
            className="px-3 py-1.5 text-sm font-medium rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            + Add Location
          </button>
        </div>
      </div>

      {/* ── Floor generator panel ────────────────────────────────────────────── */}
      {showFloorGen && (
        <div className="border rounded-md p-3 bg-muted/20 space-y-3">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
            Quick generate floors
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">Prefix</label>
              <input
                type="text"
                value={floorPrefix}
                onChange={e => setFloorPrefix(e.target.value)}
                className="w-full px-2 py-1.5 text-sm border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">Start #</label>
              <input
                type="number" min={0} max={99}
                value={floorStartNum}
                onChange={e => setFloorStartNum(parseInt(e.target.value) || 1)}
                className="w-full px-2 py-1.5 text-sm border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">Count</label>
              <input
                type="number" min={1} max={50}
                value={floorCount}
                onChange={e => setFloorCount(Math.max(1, parseInt(e.target.value) || 1))}
                className="w-full px-2 py-1.5 text-sm border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">Parent</label>
              <select
                value={floorParentId}
                onChange={e => setFloorParentId(e.target.value)}
                className="w-full px-2 py-1.5 text-sm border rounded-md bg-background focus:outline-none"
              >
                <option value="">(root)</option>
                {locations.filter(l => l.depth < 2).map(l => (
                  <option key={l.locationId} value={l.locationId}>
                    {'—'.repeat(l.depth)} {l.locationName}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-xs text-muted-foreground flex-1">
              Generates: <span className="font-medium text-foreground">
                {Array.from({ length: Math.min(floorCount, 4) }, (_, i) =>
                  `${floorPrefix} ${floorStartNum + i}`
                ).join(', ')}
                {floorCount > 4 ? ` … (+${floorCount - 4} more)` : ''}
              </span>
              {resolvedParentForFloorGen ? ` under ${resolvedParentForFloorGen.locationName}` : ' at root'}
            </p>
            <button
              onClick={handleGenerateFloors}
              disabled={!floorPrefix.trim()}
              className="px-3 py-1.5 text-xs font-medium rounded-md bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-40 transition-colors"
            >
              Generate
            </button>
            <button
              onClick={() => setShowFloorGen(false)}
              className="px-3 py-1.5 text-xs rounded-md border hover:bg-muted transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* ── Copy from project panel ──────────────────────────────────────────── */}
      {showCopyFrom && (
        <div className="border rounded-md p-3 bg-muted/20 space-y-3">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
            Copy locations from another project
          </p>
          <p className="text-xs text-muted-foreground">
            Copies the full location hierarchy. Existing locations are kept — new ones are appended.
          </p>
          <div className="flex gap-2 flex-wrap items-end">
            <div className="flex-1 min-w-[180px] space-y-1">
              <label className="text-xs text-muted-foreground">Source project</label>
              <select
                value={copyFromProjectId}
                onChange={e => setCopyFromProjectId(e.target.value)}
                className="w-full px-2 py-1.5 text-sm border rounded-md bg-background focus:outline-none"
              >
                <option value="">— choose project —</option>
                {allProjects.map(p => (
                  <option key={p.projectId} value={p.projectId}>{p.projectName}</option>
                ))}
              </select>
            </div>
            <button
              onClick={handleCopyFromProject}
              disabled={!copyFromProjectId}
              className="px-3 py-1.5 text-xs font-medium rounded-md bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-40 transition-colors"
            >
              Copy locations
            </button>
            <button
              onClick={() => setShowCopyFrom(false)}
              className="px-3 py-1.5 text-xs rounded-md border hover:bg-muted transition-colors"
            >
              Cancel
            </button>
          </div>
          {copyFromProjectId && (() => {
            const count = store.locations.filter(l => l.projectId === copyFromProjectId).length
            return <p className="text-xs text-muted-foreground">{count} location{count !== 1 ? 's' : ''} will be copied.</p>
          })()}
        </div>
      )}

      {/* ── Add form ─────────────────────────────────────────────────────────── */}
      {addingParentId !== null && (
        <div className="border rounded-md p-3 bg-muted/30 space-y-3">
          {/* (E1) Parent context — shown when adding a child */}
          {parentContext ? (
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                Add child location
              </span>
              <span className="text-[11px] bg-muted border rounded px-2 py-0.5 text-muted-foreground">
                under: <span className="font-semibold text-foreground">{parentContext.locationName}</span>
                {parentContext.fullPath && parentContext.fullPath !== parentContext.locationName && (
                  <span className="ml-1 opacity-70">· {parentContext.fullPath}</span>
                )}
              </span>
            </div>
          ) : (
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
              Add root location
            </p>
          )}

          <div className="flex flex-col sm:flex-row gap-2">
            <div className="flex-1 space-y-1">
              <label className="text-xs font-medium text-muted-foreground">Name *</label>
              <input
                type="text"
                value={newName}
                autoFocus
                onChange={e => setNewName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleAdd(
                  addingParentId === 'root' ? null : addingParentId
                )}
                placeholder={parentContext ? `e.g. North Wing` : 'e.g. Tower A'}
                className="w-full px-3 py-2 text-sm border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <div className="sm:w-44 space-y-1">
              <label className="text-xs font-medium text-muted-foreground">Type</label>
              <select
                value={newType}
                onChange={e => setNewType(e.target.value)}
                className="w-full px-2 py-2 text-sm border rounded-md bg-background focus:outline-none"
              >
                {LOCATION_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                <option value="">Custom…</option>
              </select>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => handleAdd(addingParentId === 'root' ? null : addingParentId)}
              disabled={!newName.trim()}
              className="px-3 py-1.5 text-sm font-medium rounded-md bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-40 transition-colors"
            >
              Add
            </button>
            <button
              onClick={closeAddForm}
              className="px-3 py-1.5 text-sm rounded-md border hover:bg-muted transition-colors"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* ── Location tree ──────────────────────────────────────────────────────── */}
      {flatLocations.length === 0 ? (
        <div className="text-center py-10 text-sm text-muted-foreground border rounded-md bg-muted/10 space-y-2">
          <p className="font-medium text-foreground">No locations yet</p>
          <p>Define your project's physical structure — Building → Floor → Zone → Unit.</p>
          <p className="text-xs">Events can be assigned to any location. The TAKT view rows represent your locations.</p>
          <button
            onClick={openAddRoot}
            className="mt-2 px-4 py-1.5 text-sm font-medium rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            Add first location
          </button>
        </div>
      ) : (
        <div className="border rounded-md divide-y overflow-hidden">
          {flatLocations.map(loc => (
            <div
              key={loc.locationId}
              className={['flex items-center gap-2 py-2 pr-3 transition-colors', !loc.isActive && 'opacity-50'].join(' ')}
              style={{ paddingLeft: `${12 + loc.depth * 20}px` }}
            >
              {loc.depth > 0 && <span className="text-muted-foreground/40 text-xs shrink-0">└</span>}

              {editingId === loc.locationId ? (
                <div className="flex-1 flex flex-wrap gap-2 items-center">
                  <input
                    type="text"
                    value={editName}
                    autoFocus
                    onChange={e => setEditName(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') commitEdit(loc.locationId)
                      if (e.key === 'Escape') setEditingId(null)
                    }}
                    className="flex-1 min-w-[120px] px-2 py-1 text-sm border rounded bg-background focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                  <select
                    value={editType}
                    onChange={e => setEditType(e.target.value)}
                    className="w-36 px-2 py-1 text-sm border rounded bg-background"
                  >
                    {LOCATION_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                    <option value="">—</option>
                  </select>
                  <button onClick={() => commitEdit(loc.locationId)} className="text-xs text-primary font-medium hover:underline">Save</button>
                  <button onClick={() => setEditingId(null)} className="text-xs text-muted-foreground hover:text-foreground">Cancel</button>
                </div>
              ) : (
                <div className="flex-1 flex items-center gap-2 min-w-0">
                  <span className={`text-sm truncate ${loc.depth === 0 ? 'font-semibold' : 'font-normal'}`}>
                    {loc.locationName}
                  </span>
                  {loc.locationType && (
                    <span className="text-[10px] text-muted-foreground shrink-0 px-1.5 py-0.5 rounded bg-muted">
                      {loc.locationType}
                    </span>
                  )}
                  {!loc.isActive && (
                    <span className="text-[10px] text-muted-foreground shrink-0 px-1.5 py-0.5 rounded border border-muted-foreground/20">
                      inactive
                    </span>
                  )}
                </div>
              )}

              {editingId !== loc.locationId && (
                <div className="flex items-center gap-1 shrink-0">
                  {loc.depth < 2 && (
                    <button
                      onClick={() => openAddChild(loc.locationId)}
                      className="text-xs text-muted-foreground hover:text-primary px-1.5 py-0.5 rounded hover:bg-muted transition-colors"
                      title={`Add child location under ${loc.locationName}`}
                    >
                      + child
                    </button>
                  )}
                  <button
                    onClick={() => startEdit(loc)}
                    className="text-xs text-muted-foreground hover:text-foreground px-1.5 py-0.5 rounded hover:bg-muted transition-colors"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => store.updateLocation(loc.locationId, { isActive: !loc.isActive })}
                    className="text-xs text-muted-foreground hover:text-foreground px-1.5 py-0.5 rounded hover:bg-muted transition-colors"
                    title={loc.isActive ? 'Deactivate this location' : 'Activate this location'}
                  >
                    {loc.isActive ? 'Deactivate' : 'Activate'}
                  </button>
                  <button
                    onClick={() => handleDelete(loc.locationId)}
                    className="text-xs text-muted-foreground hover:text-destructive px-1.5 py-0.5 rounded hover:bg-muted transition-colors"
                  >
                    Delete
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {confirmDeleteId && (
        <ConfirmDialog
          message="This location has events or child locations. Deleting will also remove all its children. Continue?"
          onConfirm={() => { store.deleteLocation(confirmDeleteId); setConfirmDeleteId(null) }}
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
