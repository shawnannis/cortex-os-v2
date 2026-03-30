import { createClient } from '@/lib/supabase/client'
import type { Task, TaskStatus, TaskCategory, Priority, SortMode, TimeFilter } from '@/types/supabase'
import { CATEGORY_PRIORITY } from '@/types/supabase'
import { formatDuration } from '@/lib/utils'

export { formatDuration as formatEstimate }

function supabase() { return createClient() }

export async function getTodayTasks(): Promise<Task[]> {
  const { data, error } = await supabase()
    .from('tasks')
    .select('*, project:projects(id,name,color)')
    .eq('is_today', true)
    .is('deleted_at', null)
    .order('sort_order', { ascending: true })
  if (error) throw error
  return (data ?? []) as unknown as Task[]
}

export async function getAllTasks(): Promise<Task[]> {
  const { data, error } = await supabase()
    .from('tasks')
    .select('*, project:projects(id,name,color)')
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as unknown as Task[]
}

export async function createTask(payload: {
  title: string
  notes?: string
  category: TaskCategory
  priority: Priority
  project_id?: string | null
  estimated_minutes?: number | null
  due_date?: string | null
  is_today?: boolean
}): Promise<Task> {
  const db = supabase()
  const { data: { user } } = await db.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const { data: maxRow } = await db
    .from('tasks')
    .select('sort_order')
    .eq('is_today', true)
    .is('deleted_at', null)
    .order('sort_order', { ascending: false })
    .limit(1)
    .single()

  const sort_order = ((maxRow?.sort_order ?? 0) as number) + 1

  const { data, error } = await db
    .from('tasks')
    .insert({
      user_id: user.id,
      title: payload.title,
      notes: payload.notes ?? null,
      category: payload.category,
      priority: payload.priority,
      project_id: payload.project_id ?? null,
      estimated_minutes: payload.estimated_minutes ?? null,
      due_date: payload.due_date ?? null,
      is_today: payload.is_today ?? true,
      status: 'todo',
      progress: 0,
      time_spent_minutes: 0,
      sort_order,
    })
    .select('*, project:projects(id,name,color)')
    .single()
  if (error) throw error
  return data as unknown as Task
}

export async function updateTask(id: string, updates: Partial<Task>): Promise<void> {
  const { error } = await supabase()
    .from('tasks')
    .update(updates as Record<string, unknown>)
    .eq('id', id)
  if (error) throw error

  if (updates.status !== undefined && updates.project_id !== undefined) {
    await recalcProjectProgress(updates.project_id as string)
  }
}

export async function toggleTaskDone(task: Task): Promise<Task> {
  const newStatus: TaskStatus = task.status === 'done' ? 'todo' : 'done'
  const newProgress = newStatus === 'done' ? 100 : task.progress === 100 ? 0 : task.progress
  const updates: Partial<Task> = {
    status: newStatus,
    progress: newProgress,
    completed_at: newStatus === 'done' ? new Date().toISOString() : null,
  }
  const { data, error } = await supabase()
    .from('tasks')
    .update(updates as Record<string, unknown>)
    .eq('id', task.id)
    .select('*, project:projects(id,name,color)')
    .single()
  if (error) throw error
  if (task.project_id) await recalcProjectProgress(task.project_id)
  return data as unknown as Task
}

export async function softDeleteTask(id: string, projectId?: string | null): Promise<void> {
  const { error } = await supabase()
    .from('tasks')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', id)
  if (error) throw error
  if (projectId) await recalcProjectProgress(projectId)
}

export async function restoreTask(id: string): Promise<void> {
  const { error } = await supabase()
    .from('tasks')
    .update({ deleted_at: null })
    .eq('id', id)
  if (error) throw error
}

export async function reorderTasks(orderedIds: string[]): Promise<void> {
  const updates = orderedIds.map((id, index) =>
    supabase().from('tasks').update({ sort_order: index }).eq('id', id)
  )
  await Promise.all(updates)
}

export async function updateTimeSpent(id: string, additionalSeconds: number): Promise<void> {
  const { data } = await supabase()
    .from('tasks')
    .select('time_spent_minutes')
    .eq('id', id)
    .single()
  const current = (data?.time_spent_minutes as number) ?? 0
  const additionalMinutes = Math.round(additionalSeconds / 60)
  await supabase()
    .from('tasks')
    .update({ time_spent_minutes: current + additionalMinutes })
    .eq('id', id)
}

export function filterByTime(tasks: Task[], filter: TimeFilter): Task[] {
  if (!filter) return tasks
  return tasks.filter(t => t.estimated_minutes !== null && t.estimated_minutes! <= filter)
}

export function sortTasks(tasks: Task[], mode: SortMode): Task[] {
  const priorityOrder: Record<string, number> = { critical: 0, high: 1, medium: 2, low: 3 }
  switch (mode) {
    case 'manual':
      return [...tasks].sort((a, b) => a.sort_order - b.sort_order)
    case 'priority':
      return [...tasks].sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority])
    case 'effort':
      return [...tasks].sort((a, b) => (a.estimated_minutes ?? 9999) - (b.estimated_minutes ?? 9999))
    case 'progress':
      return [...tasks].sort((a, b) => b.progress - a.progress)
    case 'category':
      return [...tasks].sort((a, b) => CATEGORY_PRIORITY[a.category] - CATEGORY_PRIORITY[b.category])
    case 'time_spent':
      return [...tasks].sort((a, b) => b.time_spent_minutes - a.time_spent_minutes)
    default:
      return tasks
  }
}

async function recalcProjectProgress(projectId: string): Promise<void> {
  if (!projectId) return
  const { data: tasks } = await supabase()
    .from('tasks')
    .select('status')
    .eq('project_id', projectId)
    .is('deleted_at', null)

  if (!tasks) return
  const total = tasks.length
  const done = tasks.filter((t: { status: string }) => t.status === 'done').length
  const progress = total === 0 ? 0 : Math.round((done / total) * 100)

  await supabase()
    .from('projects')
    .update({ progress, last_touched_at: new Date().toISOString() })
    .eq('id', projectId)
}
