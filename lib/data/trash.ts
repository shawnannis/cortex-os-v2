import { createClient } from '@/lib/supabase/client'
import type { Task, Idea } from '@/types/supabase'

function supabase() { return createClient() }

export async function getTrashItems(): Promise<{ tasks: Task[]; ideas: Idea[] }> {
  const db = supabase()

  const [{ data: tasks }, { data: ideas }] = await Promise.all([
    db.from('tasks').select('*, project:projects(id,name,color)').not('deleted_at', 'is', null).order('deleted_at', { ascending: false }),
    db.from('ideas').select('*').not('deleted_at', 'is', null).order('deleted_at', { ascending: false }),
  ])

  // Filter out items older than 7 days (or handle via Supabase cron)
  const cutoff = new Date()
  cutoff.setDate(cutoff.getDate() - 7)

  const filterRecent = <T extends { deleted_at: string | null }>(items: T[]) =>
    (items ?? []).filter(i => i.deleted_at && new Date(i.deleted_at) > cutoff)

  return {
    tasks: filterRecent(tasks ?? []) as unknown as Task[],
    ideas: filterRecent(ideas ?? []) as Idea[],
  }
}

export async function restoreItem(type: 'task' | 'idea', id: string): Promise<void> {
  const table = type === 'task' ? 'tasks' : 'ideas'
  await supabase().from(table).update({ deleted_at: null }).eq('id', id)
}

export async function permanentDelete(type: 'task' | 'idea', id: string): Promise<void> {
  const table = type === 'task' ? 'tasks' : 'ideas'
  await supabase().from(table).delete().eq('id', id)
}

export async function emptyTrash(): Promise<void> {
  const db = supabase()
  await Promise.all([
    db.from('tasks').delete().not('deleted_at', 'is', null),
    db.from('ideas').delete().not('deleted_at', 'is', null),
  ])
}

export function daysUntilDeletion(deletedAt: string): number {
  const deleted = new Date(deletedAt)
  const expiry = new Date(deleted)
  expiry.setDate(expiry.getDate() + 7)
  const now = new Date()
  return Math.max(0, Math.ceil((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)))
}
