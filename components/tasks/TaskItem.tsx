'use client'

import { useState, useRef, useEffect } from 'react'
import { GripVertical, ChevronDown, ChevronRight, Trash2, MoreHorizontal } from 'lucide-react'
import type { Task, TaskStatus } from '@/types/supabase'
import { PRIORITY_CONFIG, TASK_STATUS_CONFIG, CATEGORY_CONFIG, formatDuration } from '@/lib/utils'
import { updateTask, softDeleteTask, toggleTaskDone } from '@/lib/data/tasks'
import { TimeTracker } from './TimeTracker'

interface TaskItemProps {
  task: Task
  draggable?: boolean
  activeTimerTaskId: string | null
  onTimerStart: (id: string, stopPrev: () => void) => void
  onTimerStop: () => void
  onTimerUpdate: (id: string, mins: number) => void
  onToggleDone: (task: Task) => void
  onDelete: (id: string, projectId?: string | null) => void
  onUpdate: (id: string, updates: Partial<Task>) => void
  dragHandleProps?: React.HTMLAttributes<HTMLDivElement>
}

const STATUSES: TaskStatus[] = ['todo', 'in_progress', 'blocked', 'done', 'cancelled']

export function TaskItem({
  task,
  draggable = false,
  activeTimerTaskId,
  onTimerStart,
  onTimerStop,
  onTimerUpdate,
  onToggleDone,
  onDelete,
  onUpdate,
}: TaskItemProps) {
  const [notesOpen, setNotesOpen] = useState(false)
  const [editingTitle, setEditingTitle] = useState(false)
  const [editingNotes, setEditingNotes] = useState(false)
  const [titleVal, setTitleVal] = useState(task.title)
  const [notesVal, setNotesVal] = useState(task.notes ?? '')
  const [showMenu, setShowMenu] = useState(false)
  const [localProgress, setLocalProgress] = useState(task.progress)
  const titleInputRef = useRef<HTMLInputElement>(null)
  const notesRef = useRef<HTMLTextAreaElement>(null)

  const isDone = task.status === 'done'
  const priorityCfg = PRIORITY_CONFIG[task.priority]
  const catCfg = CATEGORY_CONFIG[task.category]

  useEffect(() => { setLocalProgress(task.progress) }, [task.progress])

  function saveTitle() {
    if (titleVal.trim() && titleVal !== task.title) {
      onUpdate(task.id, { title: titleVal.trim() })
    } else {
      setTitleVal(task.title)
    }
    setEditingTitle(false)
  }

  function saveNotes() {
    onUpdate(task.id, { notes: notesVal || null })
    setEditingNotes(false)
  }

  function handleProgressChange(val: number) {
    setLocalProgress(val)
    onUpdate(task.id, { progress: val })
  }

  async function handleStatusChange(status: TaskStatus) {
    onUpdate(task.id, { status })
    setShowMenu(false)
  }

  return (
    <div
      data-task-id={task.id}
      style={{
        background: isDone ? 'transparent' : '#141414',
        border: '1px solid',
        borderColor: isDone ? '#1a1a1a' : '#222',
        borderRadius: '8px',
        transition: 'all 0.15s',
        opacity: isDone ? 0.55 : 1,
        position: 'relative',
      }}
    >
      {/* Main row */}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0', padding: '10px 10px 10px 0' }}>
        {/* Priority bar + drag handle */}
        <div style={{ display: 'flex', alignItems: 'stretch', flexShrink: 0 }}>
          <div style={{
            width: '3px',
            alignSelf: 'stretch',
            background: priorityCfg.color,
            borderRadius: '2px',
            marginLeft: '8px',
            marginRight: '6px',
            minHeight: '20px',
          }} />
          {draggable && (
            <div
              className="drag-handle"
              style={{
                color: '#333',
                cursor: 'grab',
                padding: '0 4px',
                display: 'flex',
                alignItems: 'center',
                userSelect: 'none',
              }}
            >
              <GripVertical size={12} />
            </div>
          )}
        </div>

        {/* Checkbox */}
        <button
          onClick={() => onToggleDone(task)}
          style={{
            width: '18px',
            height: '18px',
            borderRadius: '4px',
            border: `1.5px solid ${isDone ? '#4de048' : '#333'}`,
            background: isDone ? '#4de048' : 'transparent',
            flexShrink: 0,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginTop: '1px',
            transition: 'all 0.15s',
            boxShadow: isDone ? '0 0 6px rgba(77,224,72,0.3)' : 'none',
          }}
        >
          {isDone && <span style={{ color: '#0c0c0c', fontSize: '10px', fontWeight: 700 }}>✓</span>}
        </button>

        {/* Content */}
        <div style={{ flex: 1, minWidth: 0, marginLeft: '10px' }}>
          {/* Title row */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            {/* Category icon */}
            <span style={{ color: '#878787', fontSize: '12px', flexShrink: 0 }} title={catCfg.label}>
              {catCfg.icon}
            </span>

            {editingTitle ? (
              <input
                ref={titleInputRef}
                value={titleVal}
                onChange={e => setTitleVal(e.target.value)}
                onBlur={saveTitle}
                onKeyDown={e => { if (e.key === 'Enter') saveTitle(); if (e.key === 'Escape') { setTitleVal(task.title); setEditingTitle(false) } }}
                autoFocus
                style={{
                  flex: 1,
                  background: '#0c0c0c',
                  border: '1px solid #4de048',
                  borderRadius: '4px',
                  padding: '2px 6px',
                  fontSize: '13px',
                  color: '#f7f7f7',
                  minWidth: '100px',
                }}
              />
            ) : (
              <span
                onClick={() => !isDone && setEditingTitle(true)}
                style={{
                  fontSize: '13px',
                  color: isDone ? '#878787' : '#f7f7f7',
                  textDecoration: isDone ? 'line-through' : 'none',
                  cursor: isDone ? 'default' : 'text',
                  flex: 1,
                  minWidth: 0,
                }}
              >
                {task.title}
              </span>
            )}

            {/* Chips */}
            {task.project && (
              <span style={{
                fontSize: '9px',
                fontFamily: 'var(--font-mono)',
                padding: '2px 6px',
                borderRadius: '3px',
                background: `${task.project.color}20`,
                color: task.project.color,
                border: `1px solid ${task.project.color}40`,
                flexShrink: 0,
                whiteSpace: 'nowrap',
              }}>
                {task.project.name}
              </span>
            )}
            {task.estimated_minutes && (
              <span style={{
                fontSize: '9px',
                fontFamily: 'var(--font-mono)',
                padding: '2px 6px',
                borderRadius: '3px',
                background: 'rgba(255,176,64,0.08)',
                color: '#ffb040',
                border: '1px solid rgba(255,176,64,0.2)',
                flexShrink: 0,
              }}>
                {formatDuration(task.estimated_minutes)}
              </span>
            )}
          </div>

          {/* Meta row */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '6px', flexWrap: 'wrap' }}>
            <span style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '9px',
              color: TASK_STATUS_CONFIG[task.status].color,
              letterSpacing: '0.05em',
            }}>
              {task.status.replace('_', ' ').toUpperCase()}
            </span>

            <TimeTracker
              taskId={task.id}
              timeSpentMinutes={task.time_spent_minutes}
              activeTaskId={activeTimerTaskId}
              onStart={onTimerStart}
              onStop={onTimerStop}
              onUpdate={onTimerUpdate}
            />

            {/* Notes toggle */}
            <button
              onClick={() => setNotesOpen(!notesOpen)}
              style={{
                background: 'none',
                border: 'none',
                color: '#878787',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '3px',
                fontSize: '10px',
                padding: '0',
                fontFamily: 'var(--font-mono)',
              }}
            >
              {notesOpen ? <ChevronDown size={10} /> : <ChevronRight size={10} />}
              notes
            </button>

            {/* Progress if > 0 */}
            {localProgress > 0 && !isDone && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginLeft: '4px' }}>
                <div style={{ width: '40px', height: '3px', background: '#1e1e1e', borderRadius: '2px', overflow: 'hidden' }}>
                  <div style={{ width: `${localProgress}%`, height: '100%', background: '#4de048', borderRadius: '2px' }} />
                </div>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: '#878787' }}>{localProgress}%</span>
              </div>
            )}
          </div>

          {/* Progress slider - shown on hover or when > 0 */}
          {!isDone && (
            <div style={{ marginTop: '8px' }}>
              <input
                type="range"
                min={0}
                max={100}
                value={localProgress}
                onChange={e => handleProgressChange(Number(e.target.value))}
                onClick={e => e.stopPropagation()}
                style={{
                  width: '100%',
                  height: '3px',
                  accentColor: '#4de048',
                  cursor: 'pointer',
                }}
              />
            </div>
          )}

          {/* Notes section */}
          {notesOpen && (
            <div style={{ marginTop: '8px' }}>
              {editingNotes ? (
                <textarea
                  ref={notesRef}
                  value={notesVal}
                  onChange={e => setNotesVal(e.target.value)}
                  onBlur={saveNotes}
                  autoFocus
                  rows={3}
                  placeholder="Add notes..."
                  style={{
                    width: '100%',
                    background: '#0c0c0c',
                    border: '1px solid #4de048',
                    borderRadius: '4px',
                    padding: '6px 8px',
                    fontSize: '12px',
                    color: '#d3d3d3',
                    resize: 'vertical',
                    fontFamily: 'var(--font-body)',
                  }}
                />
              ) : (
                <div
                  onClick={() => setEditingNotes(true)}
                  style={{
                    fontSize: '12px',
                    color: task.notes ? '#d3d3d3' : '#333',
                    cursor: 'text',
                    padding: '4px 0',
                    lineHeight: 1.5,
                    minHeight: '20px',
                  }}
                >
                  {task.notes || 'Click to add notes...'}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginLeft: '8px', flexShrink: 0 }}>
          {/* Status menu */}
          <div style={{ position: 'relative' }}>
            <button
              onClick={() => setShowMenu(!showMenu)}
              style={{
                background: 'none',
                border: '1px solid #222',
                borderRadius: '4px',
                color: '#878787',
                cursor: 'pointer',
                padding: '4px',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <MoreHorizontal size={12} />
            </button>
            {showMenu && (
              <div style={{
                position: 'absolute',
                right: 0,
                top: '100%',
                marginTop: '4px',
                background: '#1a1a1a',
                border: '1px solid #2a2a2a',
                borderRadius: '6px',
                overflow: 'hidden',
                zIndex: 50,
                minWidth: '130px',
              }}>
                {STATUSES.map(s => (
                  <button
                    key={s}
                    onClick={() => handleStatusChange(s)}
                    style={{
                      display: 'block',
                      width: '100%',
                      textAlign: 'left',
                      padding: '7px 12px',
                      background: task.status === s ? '#222' : 'none',
                      border: 'none',
                      color: TASK_STATUS_CONFIG[s].color,
                      fontSize: '11px',
                      cursor: 'pointer',
                      fontFamily: 'var(--font-mono)',
                    }}
                  >
                    {s.replace('_', ' ')}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Delete */}
          <button
            onClick={() => onDelete(task.id, task.project_id)}
            style={{
              background: 'none',
              border: '1px solid #222',
              borderRadius: '4px',
              color: '#878787',
              cursor: 'pointer',
              padding: '4px',
              display: 'flex',
              alignItems: 'center',
              transition: 'all 0.15s',
            }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#ff3c5c'; (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,60,92,0.3)' }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = '#878787'; (e.currentTarget as HTMLElement).style.borderColor = '#222' }}
          >
            <Trash2 size={12} />
          </button>
        </div>
      </div>
    </div>
  )
}
