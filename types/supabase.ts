export type Priority = 'critical' | 'high' | 'medium' | 'low'
export type ProjectStatus = 'active' | 'paused' | 'completed' | 'archived' | 'idea'
export type TaskStatus = 'todo' | 'in_progress' | 'blocked' | 'done' | 'cancelled'
export type TaskCategory = 'dev' | 'design' | 'research' | 'chore' | 'admin' | 'personal' | 'other'
export type IdeaStatus = 'raw' | 'developing' | 'promoted' | 'shelved'
export type Recurrence = 'daily' | 'weekly' | 'monthly' | null
export type TimeFilter = 15 | 30 | 60 | 120 | null
export type SortMode = 'manual' | 'priority' | 'effort' | 'progress' | 'category' | 'time_spent'
export type CaptureType = 'task' | 'idea'

export interface Profile {
  id: string
  display_name: string | null
  avatar_url: string | null
  timezone: string | null
}

export interface Project {
  id: string
  user_id: string
  name: string
  description: string | null
  status: ProjectStatus
  priority: Priority
  color: string
  tags: string[]
  progress: number
  due_date: string | null
  last_touched_at: string
  created_at: string
}

export interface Task {
  id: string
  user_id: string
  project_id: string | null
  title: string
  notes: string | null
  status: TaskStatus
  priority: Priority
  category: TaskCategory
  is_today: boolean
  due_date: string | null
  due_time: string | null
  completed_at: string | null
  recurrence: Recurrence
  sort_order: number
  estimated_minutes: number | null
  progress: number
  time_spent_minutes: number
  deleted_at: string | null
  created_at: string
  project?: Pick<Project, 'id' | 'name' | 'color'>
}

export interface Idea {
  id: string
  user_id: string
  title: string
  content: string | null
  status: IdeaStatus
  tags: string[]
  linked_project_id: string | null
  deleted_at: string | null
  created_at: string
  sort_order?: number
}

export interface DailyLog {
  id: string
  user_id: string
  log_date: string
  focus_score: number | null
  notes: string | null
  wins: string[]
  blockers: string[]
}

export interface MomentumCheckin {
  id: string
  user_id: string
  checkin_date: string
  tasks_completed: number
}

// Constants
export const EFFORT_PRESETS = [
  { minutes: 15, label: '15m', description: 'Quick' },
  { minutes: 30, label: '30m', description: 'Short' },
  { minutes: 60, label: '1h', description: 'Focus' },
  { minutes: 120, label: '2h', description: 'Deep' },
  { minutes: 240, label: '4h', description: 'Half day' },
  { minutes: 480, label: '8h', description: 'Full day' },
] as const

export const CATEGORY_PRIORITY: Record<TaskCategory, number> = {
  dev: 1,
  design: 2,
  research: 3,
  chore: 4,
  admin: 5,
  personal: 6,
  other: 7,
}

export interface Database {
  public: {
    Tables: {
      profiles: { Row: Profile }
      projects: { Row: Project }
      tasks: { Row: Task }
      ideas: { Row: Idea }
      daily_logs: { Row: DailyLog }
      momentum_checkins: { Row: MomentumCheckin }
    }
  }
}
