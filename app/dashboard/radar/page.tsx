'use client'

import { useState, useEffect } from 'react'
import { Plus, X, Pencil, Trash2, CheckSquare } from 'lucide-react'
import { getProjects, createProject, updateProject, softDeleteProject } from '@/lib/data/projects'
import type { Project, ProjectStatus, Priority } from '@/types/supabase'
import { PRIORITY_CONFIG, formatDateShort, isOverdue, daysAgo, randomProjectColor } from '@/lib/utils'

const STATUSES: ProjectStatus[] = ['active', 'paused', 'idea', 'completed']
const PRIORITIES: Priority[] = ['critical', 'high', 'medium', 'low']

const STATUS_CONFIG: Record<ProjectStatus, { label: string; color: string }> = {
  active:    { label: 'ACTIVE',     color: '#4de048' },
  paused:    { label: 'PAUSED',     color: '#ffb040' },
  idea:      { label: 'IDEA',       color: '#878787' },
  completed: { label: 'DONE',       color: '#4de048' },
  archived:  { label: 'ARCHIVED',   color: '#333' },
}

type SortMode = 'last_touched' | 'priority' | 'progress' | 'name'

export default function RadarPage() {
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | 'all'>('all')
  const [sortMode, setSortMode] = useState<SortMode>('last_touched')
  const [addOpen, setAddOpen] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)

  useEffect(() => {
    getProjects().then(p => { setProjects(p); setLoading(false) }).catch(console.error)
  }, [])

  function getDisplayProjects(): Project[] {
    let list = projects
    if (statusFilter !== 'all') list = list.filter(p => p.status === statusFilter)
    switch (sortMode) {
      case 'priority': {
        const order: Record<string, number> = { critical: 0, high: 1, medium: 2, low: 3 }
        return [...list].sort((a, b) => order[a.priority] - order[b.priority])
      }
      case 'progress': return [...list].sort((a, b) => b.progress - a.progress)
      case 'name': return [...list].sort((a, b) => a.name.localeCompare(b.name))
      default: return [...list].sort((a, b) => new Date(b.last_touched_at).getTime() - new Date(a.last_touched_at).getTime())
    }
  }

  async function handleCreate(data: {
    name: string; description: string; status: ProjectStatus; priority: Priority; color: string; due_date: string
  }) {
    const project = await createProject(data)
    setProjects(prev => [project, ...prev])
    setAddOpen(false)
  }

  async function handleUpdate(id: string, updates: Partial<Project>) {
    await updateProject(id, updates)
    setProjects(prev => prev.map(p => p.id === id ? { ...p, ...updates } : p))
    setEditId(null)
  }

  async function handleDelete(id: string) {
    await softDeleteProject(id)
    setProjects(prev => prev.filter(p => p.id !== id))
  }

  const display = getDisplayProjects()

  return (
    <div style={{ padding: '24px' }} className="grid-bg">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
        <div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: '#4de048', letterSpacing: '0.15em', marginBottom: '4px' }}>// PROJECT RADAR</div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', fontWeight: 700, color: '#f7f7f7', margin: 0 }}>Projects</h1>
        </div>
        <button
          onClick={() => setAddOpen(true)}
          style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 14px', background: '#4de048', color: '#0c0c0c', border: 'none', borderRadius: '6px', fontSize: '12px', fontWeight: 700, cursor: 'pointer', boxShadow: '0 0 10px rgba(77,224,72,0.3)' }}
        >
          <Plus size={14} /> New Project
        </button>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '20px', flexWrap: 'wrap', alignItems: 'center' }}>
        {(['all', ...STATUSES] as const).map(s => (
          <button key={s} onClick={() => setStatusFilter(s)} style={{ padding: '4px 12px', borderRadius: '20px', border: '1px solid', borderColor: statusFilter === s ? '#4de048' : '#1e1e1e', background: statusFilter === s ? 'rgba(77,224,72,0.08)' : 'transparent', color: statusFilter === s ? '#4de048' : '#878787', fontSize: '11px', fontFamily: 'var(--font-mono)', cursor: 'pointer', textTransform: 'capitalize' }}>
            {s}
          </button>
        ))}
        <div style={{ marginLeft: 'auto', display: 'flex', gap: '6px' }}>
          {(['last_touched', 'priority', 'progress', 'name'] as SortMode[]).map(m => (
            <button key={m} onClick={() => setSortMode(m)} style={{ padding: '4px 10px', borderRadius: '4px', border: '1px solid', borderColor: sortMode === m ? '#4de048' : '#1e1e1e', background: sortMode === m ? 'rgba(77,224,72,0.08)' : 'transparent', color: sortMode === m ? '#4de048' : '#878787', fontSize: '10px', fontFamily: 'var(--font-mono)', cursor: 'pointer', textTransform: 'capitalize' }}>
              {m.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {loading && <div style={{ color: '#878787', fontFamily: 'var(--font-mono)', fontSize: '12px' }}>Loading projects...</div>}

      {/* Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '14px' }}>
        {display.map(project => (
          editId === project.id
            ? <EditProjectCard key={project.id} project={project} onSave={updates => handleUpdate(project.id, updates)} onCancel={() => setEditId(null)} />
            : <ProjectCard key={project.id} project={project} onEdit={() => setEditId(project.id)} onDelete={() => handleDelete(project.id)} />
        ))}
        {!loading && display.length === 0 && (
          <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '60px 0', color: '#333', fontFamily: 'var(--font-mono)', fontSize: '13px' }}>
            No projects — create one above
          </div>
        )}
      </div>

      {addOpen && <AddProjectModal onSubmit={handleCreate} onClose={() => setAddOpen(false)} />}
    </div>
  )
}

function ProjectCard({ project, onEdit, onDelete }: { project: Project; onEdit: () => void; onDelete: () => void }) {
  const statusCfg = STATUS_CONFIG[project.status]
  const overdue = isOverdue(project.due_date)

  return (
    <div style={{ background: '#111', border: '1px solid #1e1e1e', borderRadius: '10px', overflow: 'hidden', transition: 'border-color 0.15s' }}
      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = '#2a2a2a' }}
      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = '#1e1e1e' }}
    >
      {/* Color bar */}
      <div style={{ height: '3px', background: project.color }} />

      <div style={{ padding: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: 0 }}>
            <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: project.color, flexShrink: 0 }} />
            <span style={{ fontFamily: 'var(--font-display)', fontSize: '14px', fontWeight: 600, color: '#f7f7f7', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {project.name}
            </span>
          </div>
          <div style={{ display: 'flex', gap: '4px', flexShrink: 0, marginLeft: '8px' }}>
            <button onClick={onEdit} style={{ background: 'none', border: 'none', color: '#878787', cursor: 'pointer', padding: '3px' }} title="Edit">
              <Pencil size={12} />
            </button>
            <button onClick={onDelete} style={{ background: 'none', border: 'none', color: '#878787', cursor: 'pointer', padding: '3px' }} title="Archive">
              <Trash2 size={12} />
            </button>
          </div>
        </div>

        {project.description && (
          <p style={{ fontSize: '12px', color: '#878787', margin: '0 0 12px', lineHeight: 1.5, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
            {project.description}
          </p>
        )}

        {/* Progress */}
        <div style={{ marginBottom: '12px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: '#878787' }}>PROGRESS</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: '#4de048' }}>{project.progress}%</span>
          </div>
          <div style={{ height: '4px', background: '#1e1e1e', borderRadius: '2px', overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${project.progress}%`, background: project.color, borderRadius: '2px', transition: 'width 0.4s' }} />
          </div>
        </div>

        {/* Meta */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', padding: '2px 6px', borderRadius: '3px', background: `${statusCfg.color}15`, color: statusCfg.color, border: `1px solid ${statusCfg.color}30` }}>
            {statusCfg.label}
          </span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', padding: '2px 6px', borderRadius: '3px', background: `${PRIORITY_CONFIG[project.priority].color}15`, color: PRIORITY_CONFIG[project.priority].color }}>
            {PRIORITY_CONFIG[project.priority].label}
          </span>
          {project.due_date && (
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: overdue ? '#ff3c5c' : '#878787', marginLeft: 'auto' }}>
              {overdue ? '⚠ ' : ''}{formatDateShort(project.due_date)}
            </span>
          )}
          {!project.due_date && (
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: '#333', marginLeft: 'auto' }}>
              {daysAgo(project.last_touched_at)}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

function EditProjectCard({ project, onSave, onCancel }: {
  project: Project
  onSave: (updates: Partial<Project>) => void
  onCancel: () => void
}) {
  const [name, setName] = useState(project.name)
  const [description, setDescription] = useState(project.description ?? '')
  const [status, setStatus] = useState(project.status)
  const [priority, setPriority] = useState(project.priority)
  const [color, setColor] = useState(project.color)
  const [dueDate, setDueDate] = useState(project.due_date ?? '')

  return (
    <div style={{ background: '#111', border: '1px solid #4de048', borderRadius: '10px', overflow: 'hidden' }}>
      <div style={{ height: '3px', background: color }} />
      <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <input value={name} onChange={e => setName(e.target.value)} placeholder="Project name" style={{ background: '#0c0c0c', border: '1px solid #2a2a2a', borderRadius: '6px', padding: '7px 10px', fontSize: '13px', color: '#f7f7f7', fontWeight: 600, width: '100%' }} />
        <textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Description..." rows={2} style={{ background: '#0c0c0c', border: '1px solid #2a2a2a', borderRadius: '6px', padding: '7px 10px', fontSize: '12px', color: '#d3d3d3', resize: 'vertical', fontFamily: 'var(--font-body)', width: '100%' }} />
        <div style={{ display: 'flex', gap: '6px' }}>
          {STATUSES.map(s => (
            <button key={s} onClick={() => setStatus(s)} style={{ flex: 1, padding: '4px', borderRadius: '4px', border: '1px solid', borderColor: status === s ? STATUS_CONFIG[s].color : '#2a2a2a', background: status === s ? `${STATUS_CONFIG[s].color}15` : 'transparent', color: status === s ? STATUS_CONFIG[s].color : '#878787', fontSize: '9px', cursor: 'pointer', fontFamily: 'var(--font-mono)' }}>
              {STATUS_CONFIG[s].label}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', gap: '6px' }}>
          {PRIORITIES.map(p => (
            <button key={p} onClick={() => setPriority(p)} style={{ flex: 1, padding: '4px', borderRadius: '4px', border: '1px solid', borderColor: priority === p ? PRIORITY_CONFIG[p].color : '#2a2a2a', background: priority === p ? PRIORITY_CONFIG[p].bg : 'transparent', color: priority === p ? PRIORITY_CONFIG[p].color : '#878787', fontSize: '9px', cursor: 'pointer', fontFamily: 'var(--font-mono)' }}>
              {PRIORITY_CONFIG[p].label}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <input type="color" value={color} onChange={e => setColor(e.target.value)} style={{ width: '32px', height: '28px', background: 'none', border: '1px solid #2a2a2a', borderRadius: '4px', cursor: 'pointer', padding: '2px' }} />
          <input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} style={{ flex: 1, background: '#0c0c0c', border: '1px solid #2a2a2a', borderRadius: '4px', padding: '5px 8px', fontSize: '11px', color: '#f7f7f7', colorScheme: 'dark' }} />
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button onClick={onCancel} style={{ flex: 1, padding: '7px', background: 'none', border: '1px solid #2a2a2a', borderRadius: '6px', color: '#878787', cursor: 'pointer', fontSize: '12px' }}>Cancel</button>
          <button onClick={() => onSave({ name, description: description || null, status, priority, color, due_date: dueDate || null })} style={{ flex: 1, padding: '7px', background: '#4de048', color: '#0c0c0c', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '12px', fontWeight: 700 }}>Save</button>
        </div>
      </div>
    </div>
  )
}

function AddProjectModal({ onSubmit, onClose }: {
  onSubmit: (data: { name: string; description: string; status: ProjectStatus; priority: Priority; color: string; due_date: string }) => void
  onClose: () => void
}) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [status, setStatus] = useState<ProjectStatus>('active')
  const [priority, setPriority] = useState<Priority>('medium')
  const [color, setColor] = useState(randomProjectColor())
  const [dueDate, setDueDate] = useState('')

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', backdropFilter: 'blur(4px)' }} onClick={onClose}>
      <div style={{ width: '100%', maxWidth: '460px', background: '#161616', border: '1px solid #2a2a2a', borderRadius: '12px', overflow: 'hidden', animation: 'scaleIn 0.15s ease-out' }} onClick={e => e.stopPropagation()}>
        <div style={{ padding: '16px', borderBottom: '1px solid #1e1e1e', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#4de048', letterSpacing: '0.1em' }}>NEW PROJECT</span>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#878787', cursor: 'pointer' }}><X size={14} /></button>
        </div>
        <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <input autoFocus value={name} onChange={e => setName(e.target.value)} placeholder="Project name *" style={{ background: '#0c0c0c', border: '1px solid #2a2a2a', borderRadius: '6px', padding: '10px 12px', fontSize: '14px', color: '#f7f7f7', width: '100%' }} />
          <textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Description (optional)" rows={3} style={{ background: '#0c0c0c', border: '1px solid #2a2a2a', borderRadius: '6px', padding: '9px 12px', fontSize: '13px', color: '#d3d3d3', resize: 'vertical', fontFamily: 'var(--font-body)', width: '100%' }} />
          <div style={{ display: 'flex', gap: '6px' }}>
            {STATUSES.map(s => <button key={s} onClick={() => setStatus(s)} style={{ flex: 1, padding: '6px', borderRadius: '4px', border: '1px solid', borderColor: status === s ? STATUS_CONFIG[s].color : '#2a2a2a', background: status === s ? `${STATUS_CONFIG[s].color}15` : 'transparent', color: status === s ? STATUS_CONFIG[s].color : '#878787', fontSize: '10px', cursor: 'pointer', fontFamily: 'var(--font-mono)' }}>{STATUS_CONFIG[s].label}</button>)}
          </div>
          <div style={{ display: 'flex', gap: '6px' }}>
            {PRIORITIES.map(p => <button key={p} onClick={() => setPriority(p)} style={{ flex: 1, padding: '6px', borderRadius: '4px', border: '1px solid', borderColor: priority === p ? PRIORITY_CONFIG[p].color : '#2a2a2a', background: priority === p ? PRIORITY_CONFIG[p].bg : 'transparent', color: priority === p ? PRIORITY_CONFIG[p].color : '#878787', fontSize: '10px', cursor: 'pointer', fontFamily: 'var(--font-mono)' }}>{PRIORITY_CONFIG[p].label}</button>)}
          </div>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <input type="color" value={color} onChange={e => setColor(e.target.value)} style={{ width: '36px', height: '32px', background: 'none', border: '1px solid #2a2a2a', borderRadius: '4px', cursor: 'pointer', padding: '2px' }} />
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: '#878787' }}>Color</span>
            <input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} placeholder="Due date (optional)" style={{ flex: 1, background: '#0c0c0c', border: '1px solid #2a2a2a', borderRadius: '6px', padding: '7px 10px', fontSize: '12px', color: '#f7f7f7', colorScheme: 'dark' }} />
          </div>
        </div>
        <div style={{ padding: '14px 20px', borderTop: '1px solid #1e1e1e', display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
          <button onClick={onClose} style={{ padding: '8px 16px', background: 'none', border: '1px solid #2a2a2a', borderRadius: '6px', color: '#878787', cursor: 'pointer', fontSize: '13px' }}>Cancel</button>
          <button onClick={() => name.trim() && onSubmit({ name, description, status, priority, color, due_date: dueDate })} disabled={!name.trim()} style={{ padding: '8px 20px', background: name.trim() ? '#4de048' : '#1e1e1e', color: name.trim() ? '#0c0c0c' : '#878787', border: 'none', borderRadius: '6px', fontSize: '13px', fontWeight: 700, cursor: name.trim() ? 'pointer' : 'default' }}>
            Create Project
          </button>
        </div>
      </div>
    </div>
  )
}
