'use client'

import { useState, useEffect, useRef } from 'react'
import { X, Zap } from 'lucide-react'
import { createTask } from '@/lib/data/tasks'
import { createIdea } from '@/lib/data/ideas'
import { getAllProjects } from '@/lib/data/projects'
import type { Project, TaskCategory, CaptureType } from '@/types/supabase'
import { EFFORT_PRESETS } from '@/types/supabase'
import { CATEGORY_CONFIG } from '@/lib/utils'

interface QuickCaptureProps {
  open: boolean
  onClose: () => void
  onSuccess?: () => void
}

const CATEGORIES: TaskCategory[] = ['dev', 'design', 'research', 'chore', 'admin', 'personal', 'other']

export function QuickCapture({ open, onClose, onSuccess }: QuickCaptureProps) {
  const [type, setType] = useState<CaptureType>('task')
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState<TaskCategory>('dev')
  const [projectId, setProjectId] = useState<string>('')
  const [effortMins, setEffortMins] = useState<number | null>(null)
  const [projects, setProjects] = useState<Project[]>([])
  const [submitting, setSubmitting] = useState(false)
  const titleRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) {
      titleRef.current?.focus()
      getAllProjects().then(setProjects).catch(() => {})
    } else {
      setTitle('')
      setEffortMins(null)
      setProjectId('')
    }
  }, [open])

  async function handleSubmit() {
    if (!title.trim() || submitting) return
    setSubmitting(true)
    try {
      if (type === 'task') {
        await createTask({
          title: title.trim(),
          category,
          priority: 'medium',
          project_id: projectId || null,
          estimated_minutes: effortMins,
          is_today: true,
        })
      } else {
        await createIdea({ title: title.trim(), status: 'raw' })
      }
      onSuccess?.()
      onClose()
    } catch (err) {
      console.error(err)
    } finally {
      setSubmitting(false)
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSubmit() }
    if (e.key === 'Escape') onClose()
  }

  if (!open) return null

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.7)',
        zIndex: 200,
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        paddingTop: '15vh',
        backdropFilter: 'blur(4px)',
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '520px',
          background: '#161616',
          border: '1px solid #2a2a2a',
          borderRadius: '12px',
          boxShadow: '0 24px 60px rgba(0,0,0,0.8), 0 0 0 1px rgba(77,224,72,0.1)',
          overflow: 'hidden',
          animation: 'scaleIn 0.15s ease-out',
          margin: '0 16px',
        }}
        onClick={e => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {/* Header */}
        <div style={{
          padding: '14px 16px',
          borderBottom: '1px solid #1e1e1e',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
        }}>
          <Zap size={14} style={{ color: '#4de048' }} />
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#4de048', letterSpacing: '0.1em' }}>
            QUICK CAPTURE
          </span>
          <div style={{ flex: 1 }} />
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#878787', cursor: 'pointer', padding: '2px' }}>
            <X size={14} />
          </button>
        </div>

        {/* Type toggle */}
        <div style={{ padding: '12px 16px 0', display: 'flex', gap: '6px' }}>
          {(['task', 'idea'] as CaptureType[]).map(t => (
            <button
              key={t}
              onClick={() => setType(t)}
              style={{
                padding: '5px 14px',
                borderRadius: '20px',
                border: '1px solid',
                borderColor: type === t ? '#4de048' : '#2a2a2a',
                background: type === t ? 'rgba(77,224,72,0.1)' : 'transparent',
                color: type === t ? '#4de048' : '#878787',
                fontSize: '12px',
                fontWeight: 500,
                cursor: 'pointer',
                transition: 'all 0.15s',
                textTransform: 'capitalize',
              }}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Title */}
        <div style={{ padding: '12px 16px' }}>
          <input
            ref={titleRef}
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder={type === 'task' ? 'What needs to be done?' : 'What's the idea?'}
            style={{
              width: '100%',
              background: '#0c0c0c',
              border: '1px solid #2a2a2a',
              borderRadius: '8px',
              padding: '10px 14px',
              fontSize: '15px',
              color: '#f7f7f7',
              fontFamily: 'var(--font-body)',
            }}
          />
        </div>

        {type === 'task' && (
          <div style={{ padding: '0 16px 12px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {/* Category */}
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {CATEGORIES.map(cat => (
                <button
                  key={cat}
                  onClick={() => setCategory(cat)}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '4px',
                    border: '1px solid',
                    borderColor: category === cat ? '#4de048' : '#2a2a2a',
                    background: category === cat ? 'rgba(77,224,72,0.08)' : 'transparent',
                    color: category === cat ? '#4de048' : '#878787',
                    fontSize: '11px',
                    fontFamily: 'var(--font-mono)',
                    cursor: 'pointer',
                  }}
                >
                  {CATEGORY_CONFIG[cat].icon} {cat}
                </button>
              ))}
            </div>

            {/* Effort presets */}
            <div style={{ display: 'flex', gap: '6px' }}>
              {EFFORT_PRESETS.map(({ minutes, label }) => (
                <button
                  key={minutes}
                  onClick={() => setEffortMins(effortMins === minutes ? null : minutes)}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '4px',
                    border: '1px solid',
                    borderColor: effortMins === minutes ? '#ffb040' : '#2a2a2a',
                    background: effortMins === minutes ? 'rgba(255,176,64,0.08)' : 'transparent',
                    color: effortMins === minutes ? '#ffb040' : '#878787',
                    fontSize: '11px',
                    fontFamily: 'var(--font-mono)',
                    cursor: 'pointer',
                  }}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Project */}
            {projects.length > 0 && (
              <select
                value={projectId}
                onChange={e => setProjectId(e.target.value)}
                style={{
                  background: '#0c0c0c',
                  border: '1px solid #2a2a2a',
                  borderRadius: '6px',
                  padding: '6px 10px',
                  fontSize: '12px',
                  color: projectId ? '#f7f7f7' : '#878787',
                  width: '100%',
                }}
              >
                <option value="">No project (optional)</option>
                {projects.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            )}
          </div>
        )}

        {/* Submit */}
        <div style={{
          padding: '10px 16px',
          borderTop: '1px solid #1e1e1e',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: '#333' }}>
            ↵ to capture • Esc to dismiss
          </span>
          <button
            onClick={handleSubmit}
            disabled={!title.trim() || submitting}
            style={{
              padding: '7px 16px',
              background: title.trim() ? '#4de048' : '#1e1e1e',
              color: title.trim() ? '#0c0c0c' : '#878787',
              border: 'none',
              borderRadius: '6px',
              fontSize: '12px',
              fontWeight: 700,
              cursor: title.trim() ? 'pointer' : 'default',
              transition: 'all 0.15s',
            }}
          >
            {submitting ? 'Capturing...' : 'Capture →'}
          </button>
        </div>
      </div>
    </div>
  )
}
