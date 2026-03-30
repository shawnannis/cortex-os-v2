import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import type { Priority, TaskStatus, TaskCategory } from '@/types/supabase'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: string | Date | null): string {
  if (!date) return ''
  const d = typeof date === 'string' ? new Date(date) : date
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

export function formatDateShort(date: string | Date | null): string {
  if (!date) return ''
  const d = typeof date === 'string' ? new Date(date) : date
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export function formatTime(seconds: number): string {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export function formatDuration(minutes: number): string {
  if (!minutes || minutes === 0) return '0m'
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h > 0 && m > 0) return `${h}h ${m}m`
  if (h > 0) return `${h}h`
  return `${m}m`
}

export function isOverdue(dueDate: string | null): boolean {
  if (!dueDate) return false
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return new Date(dueDate) < today
}

export function randomProjectColor(): string {
  const colors = [
    '#4de048', '#3b82f6', '#8b5cf6', '#f59e0b',
    '#ef4444', '#06b6d4', '#ec4899', '#10b981',
    '#f97316', '#6366f1',
  ]
  return colors[Math.floor(Math.random() * colors.length)]
}

export function calculateProjectProgress(done: number, total: number): number {
  if (total === 0) return 0
  return Math.round((done / total) * 100)
}

export function daysAgo(dateStr: string): string {
  const date = new Date(dateStr)
  const now = new Date()
  const diff = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24))
  if (diff === 0) return 'today'
  if (diff === 1) return 'yesterday'
  if (diff < 7) return `${diff}d ago`
  if (diff < 30) return `${Math.floor(diff / 7)}w ago`
  return `${Math.floor(diff / 30)}mo ago`
}

export const PRIORITY_CONFIG: Record<Priority, { label: string; color: string; bg: string }> = {
  critical: { label: 'CRITICAL', color: '#ff3c5c', bg: 'rgba(255,60,92,0.1)' },
  high:     { label: 'HIGH',     color: '#ffb040', bg: 'rgba(255,176,64,0.1)' },
  medium:   { label: 'MED',      color: '#4de048', bg: 'rgba(77,224,72,0.1)' },
  low:      { label: 'LOW',      color: '#878787', bg: 'rgba(135,135,135,0.1)' },
}

export const TASK_STATUS_CONFIG: Record<TaskStatus, { label: string; color: string }> = {
  todo:        { label: 'Todo',        color: '#878787' },
  in_progress: { label: 'In Progress', color: '#4de048' },
  blocked:     { label: 'Blocked',     color: '#ff3c5c' },
  done:        { label: 'Done',        color: '#4de048' },
  cancelled:   { label: 'Cancelled',   color: '#878787' },
}

export const CATEGORY_CONFIG: Record<TaskCategory, { label: string; icon: string }> = {
  dev:      { label: 'Dev',      icon: '⌨' },
  design:   { label: 'Design',   icon: '◈' },
  research: { label: 'Research', icon: '⊛' },
  chore:    { label: 'Chore',    icon: '⟳' },
  admin:    { label: 'Admin',    icon: '⊞' },
  personal: { label: 'Personal', icon: '◎' },
  other:    { label: 'Other',    icon: '○' },
}
