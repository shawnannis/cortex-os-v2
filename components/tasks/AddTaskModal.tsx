'use client'

import { useState, useEffect } from 'react'
import { X, Plus } from 'lucide-react'
import { createTask } from '@/lib/data/tasks'
import { getAllProjects } from '@/lib/data/projects'
import type { Task, TaskCategory, Priority, Project } from '@/types/supabase'
import { EFFORT_PRESETS } from '@/types/supabase'
import { PRIORITY_CONFIG, CATEGORY_CONFIG } from '@/lib/utils'

interface AddTaskModalProps {
  open: boolean
  onClose: () => void
  onSuccess: (task: Task) => void
}

const CATEGORIES: TaskCategory[] = ['dev', 'design', 'research', 'chore', 'admin', 'personal', 'other']
const PRIORITIES: Priority[] = ['critical', 'high', 'medium', 'low']

export function AddTaskModal({ open, onClose, onSuccess }: AddTaskModalProps) {
  const [title, setTitle] = useState('')
  const [notes, setNotes] = useState('')
  const [category, setCategory] = useState<TaskCategory>('dev')
  const [priority, setPriority] = useState<Priority>('medium')
  const [effortMins, setEffortMins] = useState<number | null>(null)
  const [projectId, setProjectId] = useState('')
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date(); d.setDate(d.getDate() + 5); return d.toISOString().split('T')[0]
  })
  const [projects, setProjects] = useState<Project[]>([])
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (open) {
      getAllProjects().then(setProjects).catch(() => {})
    } else {
      setTitle(''); setNotes(''); setEffortMins(null); setProjectId('')
    }
  }, [open])

  async function handleSubmit() {
    if (!title.trim() || submitting) return
    setSubmitting(true)
    try {
      const task = await createTask({
        title: title.trim(),
        notes: notes || undefined,
        category,
        priority,
        project_id: projectId || null,
        estimated_minutes: effortMins,
        due_date: dueDate || null,
        is_today: true,
      })
      onSuccess(task)
      onClose()
    } catch (err) {
      console.error(err)
    } finally {
      setSubmitting(false)
    }
  }

  if (!open) return null

  const labelStyle: React.CSSProperties = {
    display: 'block',
    fontSize: '10px',
    color: '#878787',
    marginBottom: '6px',
    fontFamily: 'var(--font-mono)',
    letterSpacing: '0.08em',
  }

  return (
    <div
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', backdropFilter: 'blur(4px)' }}
      onClick={onClose}
    >
      <div
        style={{ width: '100%', maxWidth: '520px', background: '#161616', border: '1px solid #2a2a2a', borderRadius: '12px', overflow: 'hidden', animation: 'scaleIn 0.15s ease-out' }}
        onClick={e => e.stopPropagation()}
      >
        <div style={{ padding: '16px', borderBottom: '1px solid #1e1e1e', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Plus size={14} style={{ color: '#4de048' }} />
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#4de048', letterSpacing: '0.1em' }}>ADD TASK</span>
          <div style={{ flex: 1 }} />
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#878787', cursor: 'pointer' }}><X size={14} /></button>
        </div>

        <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px', maxHeight: '70vh', overflowY: 'auto' }}>
          <div>
            <label style={labelStyle}>TITLE *</label>
            <input
              autoFocus
              value={title}
              onChange={e => setTitle(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSubmit()}
              placeholder="What needs to be done?"
              style={{ width: '100%', background: '#0c0c0c', border: '1px solid #2a2a2a', borderRadius: '6px', padding: '9px 12px', fontSize: '14px', color: '#f7f7f7' }}
            />
          </div>

          <div>
            <label style={labelStyle}>NOTES</label>
            <textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="Optional details..."
              rows={3}
              style={{ width: '100%', background: '#0c0c0c', border: '1px solid #2a2a2a', borderRadius: '6px', padding: '9px 12px', fontSize: '13px', color: '#d3d3d3', resize: 'vertical', fontFamily: 'var(--font-body)' }}
            />
          </div>

          <div>
            <label style={labelStyle}>CATEGORY</label>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {CATEGORIES.map(cat => (
                <button key={cat} onClick={() => setCategory(cat)} style={{ padding: '5px 10px', borderRadius: '4px', border: '1px solid', borderColor: category === cat ? '#4de048' : '#2a2a2a', background: category === cat ? 'rgba(77,224,72,0.08)' : 'transparent', color: category === cat ? '#4de048' : '#878787', fontSize: '11px', cursor: 'pointer', fontFamily: 'var(--font-mono)' }}>
                  {CATEGORY_CONFIG[cat].icon} {cat}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label style={labelStyle}>PRIORITY</label>
            <div style={{ display: 'flex', gap: '6px' }}>
              {PRIORITIES.map(p => (
                <button key={p} onClick={() => setPriority(p)} style={{ flex: 1, padding: '6px', borderRadius: '4px', border: '1px solid', borderColor: priority === p ? PRIORITY_CONFIG[p].color : '#2a2a2a', background: priority === p ? PRIORITY_CONFIG[p].bg : 'transparent', color: priority === p ? PRIORITY_CONFIG[p].color : '#878787', fontSize: '10px', cursor: 'pointer', fontFamily: 'var(--font-mono)' }}>
                  {PRIORITY_CONFIG[p].label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label style={labelStyle}>EFFORT ESTIMATE</label>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {EFFORT_PRESETS.map(({ minutes, label, description }) => (
                <button key={minutes} onClick={() => setEffortMins(effortMins === minutes ? null : minutes)} style={{ padding: '6px 10px', borderRadius: '4px', border: '1px solid', borderColor: effortMins === minutes ? '#ffb040' : '#2a2a2a', background: effortMins === minutes ? 'rgba(255,176,64,0.08)' : 'transparent', color: effortMins === minutes ? '#ffb040' : '#878787', fontSize: '11px', cursor: 'pointer', fontFamily: 'var(--font-mono)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1px' }}>
                  <span>{label}</span>
                  <span style={{ fontSize: '9px', opacity: 0.6 }}>{description}</span>
                </button>
              ))}
            </div>
          </div>

          {projects.length > 0 && (
            <div>
              <label style={labelStyle}>PROJECT (OPTIONAL)</label>
              <select value={projectId} onChange={e => setProjectId(e.target.value)} style={{ width: '100%', background: '#0c0c0c', border: '1px solid #2a2a2a', borderRadius: '6px', padding: '8px 12px', fontSize: '13px', color: projectId ? '#f7f7f7' : '#878787' }}>
                <option value="">No project</option>
                {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
          )}

          <div>
            <label style={labelStyle}>DUE DATE</label>
            <input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} style={{ background: '#0c0c0c', border: '1px solid #2a2a2a', borderRadius: '6px', padding: '8px 12px', fontSize: '13px', color: '#f7f7f7', colorScheme: 'dark' }} />
          </div>
        </div>

        <div style={{ padding: '14px 20px', borderTop: '1px solid #1e1e1e', display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
          <button onClick={onClose} style={{ padding: '8px 16px', background: 'none', border: '1px solid #2a2a2a', borderRadius: '6px', color: '#878787', cursor: 'pointer', fontSize: '13px' }}>Cancel</button>
          <button onClick={handleSubmit} disabled={!title.trim() || submitting} style={{ padding: '8px 20px', background: title.trim() ? '#4de048' : '#1e1e1e', color: title.trim() ? '#0c0c0c' : '#878787', border: 'none', borderRadius: '6px', fontSize: '13px', fontWeight: 700, cursor: title.trim() ? 'pointer' : 'default' }}>
            {submitting ? 'Adding...' : 'Add Task'}
          </button>
        </div>
      </div>
    </div>
  )
}
