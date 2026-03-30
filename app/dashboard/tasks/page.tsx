'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { Plus, GripVertical, ChevronDown, ChevronUp, AlignStartVertical, Clock, Layers, Tag, BarChart2, Timer } from 'lucide-react'
import {
  getTodayTasks,
  toggleTaskDone,
  softDeleteTask,
  updateTask,
  reorderTasks,
  filterByTime,
  sortTasks,
} from '@/lib/data/tasks'
import type { Task, TaskCategory, SortMode, TimeFilter } from '@/types/supabase'
import { TaskItem } from '@/components/tasks/TaskItem'
import { AddTaskModal } from '@/components/tasks/AddTaskModal'
import { formatDuration } from '@/lib/utils'

const SORT_MODES: { mode: SortMode; icon: React.ReactNode; label: string }[] = [
  { mode: 'manual',     icon: <GripVertical size={13} />, label: 'Manual' },
  { mode: 'priority',   icon: <AlignStartVertical size={13} />, label: 'Priority' },
  { mode: 'effort',     icon: <Clock size={13} />, label: 'Effort' },
  { mode: 'progress',   icon: <BarChart2 size={13} />, label: 'Progress' },
  { mode: 'category',   icon: <Tag size={13} />, label: 'Category' },
  { mode: 'time_spent', icon: <Timer size={13} />, label: 'Time Spent' },
]

const CATEGORIES: (TaskCategory | 'all')[] = ['all', 'dev', 'design', 'chore', 'personal']
const TIME_FILTERS: { value: TimeFilter; label: string }[] = [
  { value: 15,  label: '15m' },
  { value: 30,  label: '30m' },
  { value: 60,  label: '1h' },
  { value: 120, label: '2h' },
]

export default function TaskManagerPage() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [sortMode, setSortMode] = useState<SortMode>('manual')
  const [timeFilter, setTimeFilter] = useState<TimeFilter>(null)
  const [categoryFilter, setCategoryFilter] = useState<TaskCategory | 'all'>('all')
  const [addModalOpen, setAddModalOpen] = useState(false)
  const [doneCollapsed, setDoneCollapsed] = useState(false)
  const [activeTimerTaskId, setActiveTimerTaskId] = useState<string | null>(null)
  const stopPrevTimerRef = useRef<(() => void) | null>(null)

  // Drag state refs - not React state for perf
  const draggingIdRef = useRef<string | null>(null)
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    getTodayTasks().then(t => { setTasks(t); setLoading(false) }).catch(console.error)
  }, [])

  // --- Derived lists ---
  const activeTasks = tasks.filter(t => t.status !== 'done' && t.status !== 'cancelled')
  const doneTasks = tasks.filter(t => t.status === 'done' || t.status === 'cancelled')

  function applyFiltersAndSort(list: Task[]): Task[] {
    let result = list
    if (categoryFilter !== 'all') result = result.filter(t => t.category === categoryFilter)
    if (timeFilter) result = filterByTime(result, timeFilter)
    return sortTasks(result, timeFilter ? 'category' : sortMode)
  }

  const displayActive = applyFiltersAndSort(activeTasks)
  const hiddenCount = activeTasks.length - displayActive.length

  const total = tasks.length
  const doneCount = doneTasks.length
  const blockedCount = activeTasks.filter(t => t.status === 'blocked').length
  const progressPct = total > 0 ? Math.round((doneCount / total) * 100) : 0

  // --- Timer handlers ---
  function handleTimerStart(taskId: string, stopPrev: () => void) {
    if (stopPrevTimerRef.current) stopPrevTimerRef.current()
    stopPrevTimerRef.current = stopPrev
    setActiveTimerTaskId(taskId)
  }
  function handleTimerStop() {
    stopPrevTimerRef.current = null
    setActiveTimerTaskId(null)
  }
  function handleTimerUpdate(taskId: string, minutes: number) {
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, time_spent_minutes: minutes } : t))
  }

  // --- Task CRUD ---
  async function handleToggleDone(task: Task) {
    const updated = await toggleTaskDone(task)
    setTasks(prev => prev.map(t => t.id === updated.id ? updated : t))
  }

  async function handleDelete(id: string, projectId?: string | null) {
    setTasks(prev => prev.filter(t => t.id !== id))
    await softDeleteTask(id, projectId)
  }

  function handleUpdate(id: string, updates: Partial<Task>) {
    setTasks(prev => prev.map(t => t.id === id ? { ...t, ...updates } : t))
    updateTask(id, updates).catch(console.error)
  }

  function handleTaskAdded(task: Task) {
    setTasks(prev => [...prev, task])
  }

  // ============================================================
  // HTML5 DRAG AND DROP — Critical implementation
  // Only active in 'manual' sort mode with no time filter
  // ============================================================
  const canDrag = sortMode === 'manual' && !timeFilter

  function getIndicators(): HTMLElement[] {
    if (!listRef.current) return []
    return Array.from(listRef.current.querySelectorAll('.drop-indicator'))
  }

  function getNearestIndicator(e: React.DragEvent): HTMLElement | null {
    const indicators = getIndicators()
    if (indicators.length === 0) return null

    let closest: HTMLElement | null = null
    let closestDist = Infinity

    for (const ind of indicators) {
      const rect = ind.getBoundingClientRect()
      // Use center of indicator + 50px offset upward
      const indicatorY = rect.top + rect.height / 2
      const dist = Math.abs(e.clientY - indicatorY)
      if (dist < closestDist) {
        closestDist = dist
        closest = ind as HTMLElement
      }
    }
    return closest
  }

  function clearHighlights() {
    getIndicators().forEach(el => { el.style.opacity = '0' })
  }

  function onDragStart(e: React.DragEvent, taskId: string) {
    draggingIdRef.current = taskId
    e.dataTransfer.setData('taskId', taskId)
    e.dataTransfer.effectAllowed = 'move'
    // Small delay so the drag image isn't the highlight state
    setTimeout(() => {
      const el = document.querySelector(`[data-task-id="${taskId}"]`) as HTMLElement
      if (el) el.style.opacity = '0.4'
    }, 0)
  }

  function onDragEnd(taskId: string) {
    draggingIdRef.current = null
    clearHighlights()
    const el = document.querySelector(`[data-task-id="${taskId}"]`) as HTMLElement
    if (el) el.style.opacity = '1'
  }

  function onDragOver(e: React.DragEvent) {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    clearHighlights()
    const nearest = getNearestIndicator(e)
    if (nearest) nearest.style.opacity = '1'
  }

  function onDragLeave(e: React.DragEvent) {
    // Only clear if leaving the list entirely
    if (!listRef.current?.contains(e.relatedTarget as Node)) {
      clearHighlights()
    }
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault()
    clearHighlights()

    const taskId = e.dataTransfer.getData('taskId')
    if (!taskId) return

    const nearest = getNearestIndicator(e)
    if (!nearest) return

    const beforeId = nearest.dataset.before ?? '-1'

    // SYNCHRONOUS reorder
    setTasks(prev => {
      const active = prev.filter(t => t.status !== 'done' && t.status !== 'cancelled')
      const done = prev.filter(t => t.status === 'done' || t.status === 'cancelled')

      const dragging = active.find(t => t.id === taskId)
      if (!dragging) return prev

      const without = active.filter(t => t.id !== taskId)
      let insertIndex: number

      if (beforeId === '-1') {
        insertIndex = without.length
      } else {
        insertIndex = without.findIndex(t => t.id === beforeId)
        if (insertIndex === -1) insertIndex = without.length
      }

      const reordered = [
        ...without.slice(0, insertIndex),
        dragging,
        ...without.slice(insertIndex),
      ]

      // Fire-and-forget persistence
      reorderTasks(reordered.map(t => t.id))

      return [...reordered, ...done]
    })
  }

  // Render task list with drop indicators between each item
  function renderTaskList(taskList: Task[]) {
    if (taskList.length === 0) return null

    const elements: React.ReactNode[] = []

    taskList.forEach((task, index) => {
      // Drop indicator before each item
      if (canDrag) {
        elements.push(
          <div
            key={`ind-${task.id}`}
            className="drop-indicator"
            data-before={task.id}
            style={{
              height: '2px',
              background: '#4de048',
              borderRadius: '1px',
              opacity: 0,
              transition: 'opacity 0.1s',
              margin: '2px 0',
              boxShadow: '0 0 8px rgba(77,224,72,0.6)',
            }}
          />
        )
      }

      elements.push(
        <div
          key={task.id}
          draggable={canDrag}
          onDragStart={canDrag ? e => onDragStart(e, task.id) : undefined}
          onDragEnd={canDrag ? () => onDragEnd(task.id) : undefined}
          style={{ cursor: canDrag ? 'grab' : 'default' }}
        >
          <TaskItem
            task={task}
            draggable={canDrag}
            activeTimerTaskId={activeTimerTaskId}
            onTimerStart={handleTimerStart}
            onTimerStop={handleTimerStop}
            onTimerUpdate={handleTimerUpdate}
            onToggleDone={handleToggleDone}
            onDelete={handleDelete}
            onUpdate={handleUpdate}
          />
        </div>
      )
    })

    // Final drop indicator (drop after last item)
    if (canDrag) {
      elements.push(
        <div
          key="ind-final"
          className="drop-indicator"
          data-before="-1"
          style={{
            height: '2px',
            background: '#4de048',
            borderRadius: '1px',
            opacity: 0,
            transition: 'opacity 0.1s',
            margin: '2px 0',
            boxShadow: '0 0 8px rgba(77,224,72,0.6)',
          }}
        />
      )
    }

    return elements
  }

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#878787', fontFamily: 'var(--font-mono)', fontSize: '12px' }}>
      Loading tasks...
    </div>
  )

  return (
    <div style={{ padding: '24px', maxWidth: '800px', margin: '0 auto' }} className="grid-bg">
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
        <div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: '#4de048', letterSpacing: '0.15em', marginBottom: '4px' }}>// TASK MANAGER</div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', fontWeight: 700, color: '#f7f7f7', margin: 0 }}>
            Today&apos;s Launchpad
          </h1>
        </div>
        <button
          onClick={() => setAddModalOpen(true)}
          style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 14px', background: '#4de048', color: '#0c0c0c', border: 'none', borderRadius: '6px', fontSize: '12px', fontWeight: 700, cursor: 'pointer', boxShadow: '0 0 10px rgba(77,224,72,0.3)' }}
        >
          <Plus size={14} /> Add Task
        </button>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px', marginBottom: '16px' }}>
        {[
          { label: 'Queued',    value: activeTasks.length,  color: '#f7f7f7' },
          { label: 'Done',      value: doneCount,            color: '#4de048' },
          { label: 'Blocked',   value: blockedCount,         color: '#ff3c5c' },
          { label: 'Progress',  value: `${progressPct}%`,   color: '#4de048' },
        ].map(({ label, value, color }) => (
          <div key={label} style={{ background: '#111', border: '1px solid #1e1e1e', borderRadius: '6px', padding: '10px 14px', textAlign: 'center' }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '20px', fontWeight: 700, color }}>{value}</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: '#878787', marginTop: '2px', letterSpacing: '0.06em' }}>{label.toUpperCase()}</div>
          </div>
        ))}
      </div>

      {/* Progress bar */}
      <div style={{ height: '4px', background: '#1e1e1e', borderRadius: '2px', marginBottom: '20px', overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${progressPct}%`, background: '#4de048', borderRadius: '2px', transition: 'width 0.4s ease', boxShadow: progressPct > 0 ? '0 0 8px rgba(77,224,72,0.5)' : 'none' }} />
      </div>

      {/* Time filter */}
      <div style={{ background: '#0f0f0f', border: '1px solid #1a1a1a', borderRadius: '8px', padding: '12px 14px', marginBottom: '14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: '#ffb040', letterSpacing: '0.1em', flexShrink: 0 }}>
            ⏱ I HAVE:
          </span>
          <div style={{ display: 'flex', gap: '6px' }}>
            {TIME_FILTERS.map(({ value, label }) => (
              <button
                key={value}
                onClick={() => setTimeFilter(timeFilter === value ? null : value)}
                style={{
                  padding: '4px 12px',
                  borderRadius: '20px',
                  border: '1px solid',
                  borderColor: timeFilter === value ? '#ffb040' : '#2a2a2a',
                  background: timeFilter === value ? 'rgba(255,176,64,0.1)' : 'transparent',
                  color: timeFilter === value ? '#ffb040' : '#878787',
                  fontSize: '11px',
                  fontFamily: 'var(--font-mono)',
                  cursor: 'pointer',
                }}
              >
                {label}
              </button>
            ))}
          </div>
          {timeFilter && hiddenCount > 0 && (
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: '#878787', marginLeft: 'auto' }}>
              {displayActive.length} fit · {hiddenCount} hidden
            </span>
          )}
        </div>
      </div>

      {/* Sort + Category filters */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px', flexWrap: 'wrap' }}>
        {/* Sort modes */}
        <div style={{ display: 'flex', gap: '4px' }}>
          {SORT_MODES.map(({ mode, icon, label }) => (
            <button
              key={mode}
              onClick={() => setSortMode(mode)}
              title={label}
              style={{
                padding: '5px 8px',
                borderRadius: '4px',
                border: '1px solid',
                borderColor: sortMode === mode ? '#4de048' : '#1e1e1e',
                background: sortMode === mode ? 'rgba(77,224,72,0.08)' : 'transparent',
                color: sortMode === mode ? '#4de048' : '#878787',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              {icon}
            </button>
          ))}
        </div>

        <div style={{ width: '1px', height: '20px', background: '#1e1e1e' }} />

        {/* Category tabs */}
        <div style={{ display: 'flex', gap: '4px' }}>
          {CATEGORIES.map(cat => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              style={{
                padding: '4px 10px',
                borderRadius: '20px',
                border: '1px solid',
                borderColor: categoryFilter === cat ? '#4de048' : '#1e1e1e',
                background: categoryFilter === cat ? 'rgba(77,224,72,0.08)' : 'transparent',
                color: categoryFilter === cat ? '#4de048' : '#878787',
                fontSize: '11px',
                cursor: 'pointer',
                fontFamily: 'var(--font-mono)',
                textTransform: 'capitalize',
              }}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Task list with drag-and-drop */}
      <div
        ref={listRef}
        onDragOver={canDrag ? onDragOver : undefined}
        onDrop={canDrag ? onDrop : undefined}
        onDragLeave={canDrag ? onDragLeave : undefined}
        style={{ display: 'flex', flexDirection: 'column', gap: '6px', minHeight: '40px' }}
      >
        {displayActive.length === 0 && (
          <div style={{ textAlign: 'center', padding: '40px 0', color: '#333', fontFamily: 'var(--font-mono)', fontSize: '12px' }}>
            {timeFilter ? `No tasks fit in ${formatDuration(timeFilter)}` : 'No active tasks — add one above'}
          </div>
        )}
        {renderTaskList(displayActive)}
      </div>

      {/* Done section */}
      {doneTasks.length > 0 && (
        <div style={{ marginTop: '24px' }}>
          <button
            onClick={() => setDoneCollapsed(!doneCollapsed)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              width: '100%',
              background: 'none',
              border: 'none',
              color: '#878787',
              cursor: 'pointer',
              padding: '8px 0',
              marginBottom: '8px',
              borderTop: '1px solid #1e1e1e',
            }}
          >
            {doneCollapsed ? <ChevronDown size={13} /> : <ChevronUp size={13} />}
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', letterSpacing: '0.1em' }}>
              COMPLETED & CANCELLED ({doneTasks.length})
            </span>
          </button>

          {!doneCollapsed && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              {doneTasks.map(task => (
                <TaskItem
                  key={task.id}
                  task={task}
                  draggable={false}
                  activeTimerTaskId={activeTimerTaskId}
                  onTimerStart={handleTimerStart}
                  onTimerStop={handleTimerStop}
                  onTimerUpdate={handleTimerUpdate}
                  onToggleDone={handleToggleDone}
                  onDelete={handleDelete}
                  onUpdate={handleUpdate}
                />
              ))}
            </div>
          )}
        </div>
      )}

      <AddTaskModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onSuccess={handleTaskAdded}
      />
    </div>
  )
}
