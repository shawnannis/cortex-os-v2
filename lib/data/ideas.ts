import { createClient } from '@/lib/supabase/client'
import type { Idea, IdeaStatus } from '@/types/supabase'

function supabase() { return createClient() }

export async function getIdeas(): Promise<Idea[]> {
  const { data, error } = await supabase()
    .from('ideas')
    .select('*')
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as Idea[]
}

export async function createIdea(payload: {
  title: string
  content?: string
  status?: IdeaStatus
  tags?: string[]
  linked_project_id?: string | null
}): Promise<Idea> {
  const db = supabase()
  const { data: { user } } = await db.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const { data, error } = await db
    .from('ideas')
    .insert({
      user_id: user.id,
      title: payload.title,
      content: payload.content ?? null,
      status: payload.status ?? 'raw',
      tags: payload.tags ?? [],
      linked_project_id: payload.linked_project_id ?? null,
    })
    .select()
    .single()
  if (error) throw error
  return data as Idea
}

export async function updateIdea(id: string, updates: Partial<Idea>): Promise<void> {
  const { error } = await supabase()
    .from('ideas')
    .update(updates as Record<string, unknown>)
    .eq('id', id)
  if (error) throw error
}

export async function softDeleteIdea(id: string): Promise<void> {
  const { error } = await supabase()
    .from('ideas')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', id)
  if (error) throw error
}

export async function restoreIdea(id: string): Promise<void> {
  const { error } = await supabase()
    .from('ideas')
    .update({ deleted_at: null })
    .eq('id', id)
  if (error) throw error
}

export async function reorderIdeas(column: IdeaStatus, orderedIds: string[]): Promise<void> {
  const updates = orderedIds.map((id, index) =>
    supabase().from('ideas').update({ sort_order: index }).eq('id', id)
  )
  await Promise.all(updates)
}
