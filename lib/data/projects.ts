import { createClient } from '@/lib/supabase/client'
import type { Project, ProjectStatus, Priority } from '@/types/supabase'
import { randomProjectColor } from '@/lib/utils'

function supabase() { return createClient() }

export async function getProjects(): Promise<Project[]> {
  const { data, error } = await supabase()
    .from('projects')
    .select('*')
    .not('status', 'eq', 'archived')
    .order('last_touched_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as Project[]
}

export async function getProjectById(id: string): Promise<Project | null> {
  const { data } = await supabase()
    .from('projects')
    .select('*')
    .eq('id', id)
    .single()
  return data as Project | null
}

export async function getAllProjects(): Promise<Project[]> {
  const { data, error } = await supabase()
    .from('projects')
    .select('id, name, color, status')
    .order('name')
  if (error) throw error
  return (data ?? []) as Project[]
}

export async function createProject(payload: {
  name: string
  description?: string
  status?: ProjectStatus
  priority?: Priority
  color?: string
  due_date?: string | null
  tags?: string[]
}): Promise<Project> {
  const db = supabase()
  const { data: { user } } = await db.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const { data, error } = await db
    .from('projects')
    .insert({
      user_id: user.id,
      name: payload.name,
      description: payload.description ?? null,
      status: payload.status ?? 'active',
      priority: payload.priority ?? 'medium',
      color: payload.color ?? randomProjectColor(),
      tags: payload.tags ?? [],
      progress: 0,
      due_date: payload.due_date ?? null,
      last_touched_at: new Date().toISOString(),
    })
    .select()
    .single()
  if (error) throw error
  return data as Project
}

export async function updateProject(id: string, updates: Partial<Project>): Promise<void> {
  const { error } = await supabase()
    .from('projects')
    .update({ ...updates as Record<string, unknown>, last_touched_at: new Date().toISOString() })
    .eq('id', id)
  if (error) throw error
}

export async function softDeleteProject(id: string): Promise<void> {
  await supabase()
    .from('projects')
    .update({ status: 'archived' })
    .eq('id', id)
}

export async function recalculateProgress(projectId: string): Promise<number> {
  const { data: tasks } = await supabase()
    .from('tasks')
    .select('status')
    .eq('project_id', projectId)
    .is('deleted_at', null)

  const total = tasks?.length ?? 0
  const done = tasks?.filter((t: { status: string }) => t.status === 'done').length ?? 0
  const progress = total === 0 ? 0 : Math.round((done / total) * 100)

  await supabase()
    .from('projects')
    .update({ progress })
    .eq('id', projectId)

  return progress
}
