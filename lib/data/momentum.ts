import { createClient } from '@/lib/supabase/client'
import type { MomentumCheckin, DailyLog } from '@/types/supabase'

function supabase() { return createClient() }

export async function getRecentCheckins(days = 30): Promise<MomentumCheckin[]> {
  const from = new Date()
  from.setDate(from.getDate() - days)
  const { data } = await supabase()
    .from('momentum_checkins')
    .select('*')
    .gte('checkin_date', from.toISOString().split('T')[0])
    .order('checkin_date', { ascending: true })
  return (data ?? []) as MomentumCheckin[]
}

export async function upsertCheckin(tasksCompleted: number): Promise<void> {
  const db = supabase()
  const { data: { user } } = await db.auth.getUser()
  if (!user) return

  const today = new Date().toISOString().split('T')[0]
  await db.from('momentum_checkins').upsert({
    user_id: user.id,
    checkin_date: today,
    tasks_completed: tasksCompleted,
  }, { onConflict: 'user_id,checkin_date' })
}

export async function getTodayLog(): Promise<DailyLog | null> {
  const today = new Date().toISOString().split('T')[0]
  const { data } = await supabase()
    .from('daily_logs')
    .select('*')
    .eq('log_date', today)
    .single()
  return data as DailyLog | null
}

export async function upsertDailyLog(updates: Partial<DailyLog>): Promise<void> {
  const db = supabase()
  const { data: { user } } = await db.auth.getUser()
  if (!user) return

  const today = new Date().toISOString().split('T')[0]
  await db.from('daily_logs').upsert({
    user_id: user.id,
    log_date: today,
    ...updates,
  }, { onConflict: 'user_id,log_date' })
}

export async function getStreak(): Promise<number> {
  const checkins = await getRecentCheckins(60)
  if (checkins.length === 0) return 0

  let streak = 0
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  for (let i = 0; i < 60; i++) {
    const check = new Date(today)
    check.setDate(check.getDate() - i)
    const dateStr = check.toISOString().split('T')[0]
    const found = checkins.find(c => c.checkin_date === dateStr && c.tasks_completed > 0)
    if (found) streak++
    else if (i > 0) break
  }
  return streak
}
