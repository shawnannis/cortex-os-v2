'use client'

import { useState, useEffect, useRef } from 'react'
import { Trash2, Pencil, X, Check, Plus } from 'lucide-react'
import { getIdeas, createIdea, updateIdea, softDeleteIdea, reorderIdeas } from '@/lib/data/ideas'
import type { Idea, IdeaStatus } from '@/types/supabase'
import { formatDateShort } from '@/lib/utils'

const COLUMNS: { status: IdeaStatus; label: string; color: string; description: string }[] = [
  { status: 'raw',        label: 'Raw',        color: '#878787', description: 'Fresh captures' },
  { status: 'developing', label: 'Developing', color: '#ffb040', description: 'Being refined' },
  { status: 'promoted',   label: 'Promoted',   color: '#4de048', description: 'Became a project' },
  { status: 'shelved',    label: 'Shelved',    color: '#333',    description: 'Parked for later' },
]

export default function VaultPage() {
  const [ideas, setIdeas] = useState<Idea[]>([])
  const [loading, setLoading] = useState(true)
  const [editId, setEditId] = useState<string | null>(null)
  const [quickAddCol, setQuickAddCol] = useState<IdeaStatus | null>(null)
  const [quickAddTitle, setQuickAddTitle] = useState('')

  // Drag state
  const draggingIdRef = useRef<string | null>(null)

  useEffect(() => {
    getIdeas().then(i => { setIdeas(i); setLoading(false) }).catch(console.error)
  }, [])

  function getColIdeas(status: IdeaStatus) {
    return ideas.filter(i => i.status === status)
  }

  async function handleQuickAdd(status: IdeaStatus) {
    if (!quickAddTitle.trim()) return
    const idea = await createIdea({ title: quickAddTitle.trim(), status })
    setIdeas(prev => [idea, ...prev])
    setQuickAddTitle('')
    setQuickAddCol(null)
  }

  async function handleDelete(id: string) {
    setIdeas(prev => prev.filter(i => i.id !== id))
    await softDeleteIdea(id)
  }

  async function handleUpdate(id: string, updates: Partial<Idea>) {
    setIdeas(prev => prev.map(i => i.id === id ? { ...i, ...updates } : i))
    await updateIdea(id, updates)
    setEditId(null)
  }

  // --- HTML5 Drag between columns ---
  function onDragStart(e: React.DragEvent, ideaId: string) {
    draggingIdRef.current = ideaId
    e.dataTransfer.setData('ideaId', ideaId)
    e.dataTransfer.effectAllowed = 'move'
  }

  function onDragOver(e: React.DragEvent, colEl: HTMLDivElement | null) {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    if (colEl) {
      colEl.style.background = 'rgba(77,224,72,0.04)'
      colEl.style.borderColor = 'rgba(77,224,72,0.2)'
    }
  }

  function onDragLeave(colEl: HTMLDivElement | null) {
    if (colEl) {
      colEl.style.background = ''
      colEl.style.borderColor = ''
    }
  }

  function onDrop(e: React.DragEvent, targetStatus: IdeaStatus, colEl: HTMLDivElement | null) {
    e.preventDefault()
    if (colEl) { colEl.style.background = ''; colEl.style.borderColor = '' }

    const ideaId = e.dataTransfer.getData('ideaId')
    if (!ideaId) return

    const idea = ideas.find(i => i.id === ideaId)
    if (!idea || idea.status === targetStatus) return

    // Synchronous state update
    setIdeas(prev => prev.map(i => i.id === ideaId ? { ...i, status: targetStatus } : i))
    // Fire-and-forget
    updateIdea(ideaId, { status: targetStatus }).catch(console.error)
  }

  return (
    <div style={{ padding: '24px', height: '100%', display: 'flex', flexDirection: 'column' }} className="grid-bg">
      <div style={{ marginBottom: '24px' }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: '#4de048', letterSpacing: '0.15em', marginBottom: '4px' }}>// IDEA VAULT</div>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', fontWeight: 700, color: '#f7f7f7', margin: 0 }}>
          Idea Vault
        </h1>
        <p style={{ color: '#878787', fontSize: '12px', margin: '4px 0 0' }}>
          {ideas.length} ideas captured — drag between columns to update status
        </p>
      </div>

      {/* Kanban grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', flex: 1, minHeight: 0 }}>
        {COLUMNS.map(col => (
          <KanbanColumn
            key={col.status}
            col={col}
            ideas={getColIdeas(col.status)}
            editId={editId}
            quickAddActive={quickAddCol === col.status}
            quickAddTitle={quickAddTitle}
            onQuickAddTitle={setQuickAddTitle}
            onQuickAddOpen={() => { setQuickAddCol(col.status); setQuickAddTitle('') }}
            onQuickAddSubmit={() => handleQuickAdd(col.status)}
            onQuickAddClose={() => setQuickAddCol(null)}
            onEdit={setEditId}
            onUpdate={handleUpdate}
            onDelete={handleDelete}
            onDragStart={onDragStart}
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            onDrop={onDrop}
          />
        ))}
      </div>
    </div>
  )
}

function KanbanColumn({
  col, ideas, editId, quickAddActive, quickAddTitle,
  onQuickAddTitle, onQuickAddOpen, onQuickAddSubmit, onQuickAddClose,
  onEdit, onUpdate, onDelete,
  onDragStart, onDragOver, onDragLeave, onDrop,
}: {
  col: { status: IdeaStatus; label: string; color: string; description: string }
  ideas: Idea[]
  editId: string | null
  quickAddActive: boolean
  quickAddTitle: string
  onQuickAddTitle: (v: string) => void
  onQuickAddOpen: () => void
  onQuickAddSubmit: () => void
  onQuickAddClose: () => void
  onEdit: (id: string) => void
  onUpdate: (id: string, updates: Partial<Idea>) => void
  onDelete: (id: string) => void
  onDragStart: (e: React.DragEvent, id: string) => void
  onDragOver: (e: React.DragEvent, el: HTMLDivElement | null) => void
  onDragLeave: (el: HTMLDivElement | null) => void
  onDrop: (e: React.DragEvent, status: IdeaStatus, el: HTMLDivElement | null) => void
}) {
  const colRef = useRef<HTMLDivElement>(null)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      {/* Column header */}
      <div style={{ marginBottom: '10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: col.color }} />
          <span style={{ fontFamily: 'var(--font-display)', fontSize: '13px', fontWeight: 600, color: '#f7f7f7' }}>{col.label}</span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: '#878787', background: '#1e1e1e', borderRadius: '8px', padding: '1px 6px' }}>{ideas.length}</span>
        </div>
        <button onClick={onQuickAddOpen} style={{ background: 'none', border: 'none', color: '#878787', cursor: 'pointer', padding: '2px', display: 'flex', alignItems: 'center' }} title="Add idea">
          <Plus size={13} />
        </button>
      </div>

      {/* Drop zone */}
      <div
        ref={colRef}
        onDragOver={e => onDragOver(e, colRef.current)}
        onDragLeave={() => onDragLeave(colRef.current)}
        onDrop={e => onDrop(e, col.status, colRef.current)}
        style={{
          flex: 1,
          background: '#0e0e0e',
          border: '1px solid #1a1a1a',
          borderRadius: '8px',
          padding: '8px',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
          transition: 'all 0.15s',
          minHeight: '200px',
        }}
      >
        {/* Quick add */}
        {quickAddActive && (
          <div style={{ background: '#161616', border: '1px solid #4de048', borderRadius: '6px', padding: '10px' }}>
            <input
              autoFocus
              value={quickAddTitle}
              onChange={e => onQuickAddTitle(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') onQuickAddSubmit()
                if (e.key === 'Escape') onQuickAddClose()
              }}
              placeholder="Idea title..."
              style={{ width: '100%', background: 'none', border: 'none', fontSize: '12px', color: '#f7f7f7', marginBottom: '6px', outline: 'none' }}
            />
            <div style={{ display: 'flex', gap: '4px' }}>
              <button onClick={onQuickAddSubmit} style={{ padding: '4px 10px', background: '#4de048', color: '#0c0c0c', border: 'none', borderRadius: '4px', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}>Add</button>
              <button onClick={onQuickAddClose} style={{ padding: '4px', background: 'none', border: 'none', color: '#878787', cursor: 'pointer' }}><X size={12} /></button>
            </div>
          </div>
        )}

        {ideas.map(idea =>
          editId === idea.id
            ? <EditIdeaCard key={idea.id} idea={idea} onSave={updates => onUpdate(idea.id, updates)} onCancel={() => onEdit('')} />
            : <IdeaCard key={idea.id} idea={idea} colColor={col.color} onEdit={() => onEdit(idea.id)} onDelete={() => onDelete(idea.id)} onDragStart={onDragStart} />
        )}

        {ideas.length === 0 && !quickAddActive && (
          <div style={{ textAlign: 'center', padding: '20px 0', color: '#222', fontFamily: 'var(--font-mono)', fontSize: '11px' }}>
            Drop here
          </div>
        )}
      </div>
    </div>
  )
}

function IdeaCard({ idea, colColor, onEdit, onDelete, onDragStart }: {
  idea: Idea
  colColor: string
  onEdit: () => void
  onDelete: () => void
  onDragStart: (e: React.DragEvent, id: string) => void
}) {
  return (
    <div
      draggable
      onDragStart={e => onDragStart(e, idea.id)}
      style={{
        background: '#141414',
        border: '1px solid #1e1e1e',
        borderLeft: `3px solid ${colColor}`,
        borderRadius: '6px',
        padding: '10px',
        cursor: 'grab',
        transition: 'border-color 0.15s',
        animation: 'fadeIn 0.2s ease-out',
      }}
      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = '#2a2a2a' }}
      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = '#1e1e1e' }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '6px' }}>
        <span style={{ fontSize: '12px', color: '#f7f7f7', fontWeight: 500, flex: 1, lineHeight: 1.4 }}>{idea.title}</span>
        <div style={{ display: 'flex', gap: '2px', marginLeft: '6px', flexShrink: 0 }}>
          <button onClick={onEdit} style={{ background: 'none', border: 'none', color: '#333', cursor: 'pointer', padding: '2px' }}><Pencil size={11} /></button>
          <button onClick={onDelete} style={{ background: 'none', border: 'none', color: '#333', cursor: 'pointer', padding: '2px' }}><Trash2 size={11} /></button>
        </div>
      </div>
      {idea.content && (
        <p style={{ fontSize: '11px', color: '#878787', margin: '0 0 6px', lineHeight: 1.4, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
          {idea.content}
        </p>
      )}
      {idea.tags && idea.tags.length > 0 && (
        <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', marginBottom: '6px' }}>
          {idea.tags.slice(0, 3).map(tag => (
            <span key={tag} style={{ fontSize: '9px', fontFamily: 'var(--font-mono)', padding: '1px 5px', background: '#1e1e1e', color: '#878787', borderRadius: '3px' }}>
              {tag}
            </span>
          ))}
        </div>
      )}
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: '#333' }}>
        {formatDateShort(idea.created_at)}
      </div>
    </div>
  )
}

function EditIdeaCard({ idea, onSave, onCancel }: {
  idea: Idea
  onSave: (updates: Partial<Idea>) => void
  onCancel: () => void
}) {
  const [title, setTitle] = useState(idea.title)
  const [content, setContent] = useState(idea.content ?? '')
  const [tagsStr, setTagsStr] = useState(idea.tags?.join(', ') ?? '')

  return (
    <div style={{ background: '#161616', border: '1px solid #4de048', borderRadius: '6px', padding: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
      <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Title" style={{ background: '#0c0c0c', border: '1px solid #2a2a2a', borderRadius: '4px', padding: '6px 8px', fontSize: '12px', color: '#f7f7f7', fontWeight: 500, width: '100%' }} />
      <textarea value={content} onChange={e => setContent(e.target.value)} placeholder="Details..." rows={3} style={{ background: '#0c0c0c', border: '1px solid #2a2a2a', borderRadius: '4px', padding: '6px 8px', fontSize: '11px', color: '#d3d3d3', resize: 'vertical', fontFamily: 'var(--font-body)', width: '100%' }} />
      <input value={tagsStr} onChange={e => setTagsStr(e.target.value)} placeholder="Tags (comma-separated)" style={{ background: '#0c0c0c', border: '1px solid #2a2a2a', borderRadius: '4px', padding: '5px 8px', fontSize: '11px', color: '#878787', width: '100%' }} />
      <div style={{ display: 'flex', gap: '6px' }}>
        <button onClick={onCancel} style={{ flex: 1, padding: '5px', background: 'none', border: '1px solid #2a2a2a', borderRadius: '4px', color: '#878787', cursor: 'pointer', fontSize: '11px' }}>Cancel</button>
        <button onClick={() => onSave({ title, content: content || null, tags: tagsStr ? tagsStr.split(',').map(t => t.trim()).filter(Boolean) : [] })} style={{ flex: 1, padding: '5px', background: '#4de048', color: '#0c0c0c', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '11px', fontWeight: 700 }}>Save</button>
      </div>
    </div>
  )
}
