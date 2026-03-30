'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { CheckSquare, Radio, Lightbulb, Flame, Clock, Layers, Brain } from 'lucide-react'
import { getTodayTasks } from '@/lib/data/tasks'
import { getProjects } from '@/lib/data/projects'
import { getIdeas } from '@/lib/data/ideas'
import { getStreak } from '@/lib/data/momentum'
import type { Task, Project, Idea } from '@/types/supabase'
import { PRIORITY_CONFIG, TASK_STATUS_CONFIG, formatDateShort, isOverdue, daysAgo, cn } from '@/lib/utils'

export default function HomePage() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [ideas, setIdeas] = useState<Idea[]>([])
  const [streak, setStreak] = useState(0)
  const [greeting, setGreeting] = useState('')

  useEffect(() => {
    const hour = new Date().getHours()
    if (hour < 12) setGreeting('Good morning')
    else if (hour < 17) setGreeting('Good afternoon')
    else setGreeting('Good evening')

    Promise.all([
      getTodayTasks(),
      getProjects(),
      getIdeas(),
      getStreak(),
    ]).then(([t, p, i, s]) => {
      setTasks(t)
      setProjects(p)
      setIdeas(i)
      setStreak(s)
    }).catch(console.error)
  }, [])

  const todayDue = tasks.filter(t => t.status !== 'done' && t.status !== 'cancelled').length
  const activeProjects = projects.filter(p => p.status === 'active').length
  const rawIdeas = ideas.filter(i => i.status === 'raw').length
  const doneTasks = tasks.filter(t => t.status === 'done').length

  return (
    <div style={{ padding: '28px 24px', minHeight: '100%' }} className="grid-bg">
      {/* Header */}
      <div style={{ marginBottom: '28px' }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: '#4de048', letterSpacing: '0.15em', marginBottom: '6px' }}>
          // MISSION CONTROL
        </div>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '26px', fontWeight: 700, color: '#f7f7f7', margin: 0 }}>
          {greeting}.
        </h1>
        <p style={{ color: '#878787', fontSize: '13px', marginTop: '4px', margin: '4px 0 0' }}>
          {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
        </p>
      </div>

      {/* Stats bar */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(4, 1fr)',
        gap: '10px',
        marginBottom: '28px',
      }}>
        {[
          { label: 'Active Tasks', value: todayDue, icon: Clock, color: '#4de048' },
          { label: 'Active Projects', value: activeProjects, icon: Layers, color: '#3b82f6' },
          { label: 'Raw Ideas', value: rawIdeas, icon: Brain, color: '#8b5cf6' },
          { label: 'Day Streak', value: streak, icon: Flame, color: '#ffb040', suffix: streak === 1 ? 'day' : 'days' },
        ].map(({ label, value, icon: Icon, color, suffix }) => (
          <div
            key={label}
            style={{
              background: '#111',
              border: '1px solid #1e1e1e',
              borderRadius: '8px',
              padding: '14px 16px',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <div style={{
              width: '32px',
              height: '32px',
              background: `${color}15`,
              borderRadius: '6px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}>
              <Icon size={15} style={{ color }} />
            </div>
            <div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '20px', fontWeight: 700, color: '#f7f7f7', lineHeight: 1 }}>
                {value}{suffix ? ` ${suffix}` : ''}
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: '#878787', marginTop: '3px', letterSpacing: '0.05em' }}>
                {label.toUpperCase()}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Three columns */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: '16px',
      }}
        className="sm:grid-cols-1 md:grid-cols-1"
      >
        {/* Tasks column */}
        <OverviewColumn
          icon={<CheckSquare size={14} />}
          label="Today's Tasks"
          count={tasks.length}
          href="/dashboard/tasks"
          accentColor="#4de048"
        >
          {tasks.slice(0, 5).map(task => (
            <TaskRow key={task.id} task={task} />
          ))}
          {tasks.length === 0 && <EmptyState text="No tasks today" />}
        </OverviewColumn>

        {/* Projects column */}
        <OverviewColumn
          icon={<Radio size={14} />}
          label="Active Projects"
          count={projects.length}
          href="/dashboard/radar"
          accentColor="#3b82f6"
        >
          {projects.slice(0, 5).map(project => (
            <ProjectRow key={project.id} project={project} />
          ))}
          {projects.length === 0 && <EmptyState text="No projects yet" />}
        </OverviewColumn>

        {/* Ideas column */}
        <OverviewColumn
          icon={<Lightbulb size={14} />}
          label="Ideas"
          count={ideas.length}
          href="/dashboard/vault"
          accentColor="#8b5cf6"
        >
          {ideas.slice(0, 5).map(idea => (
            <IdeaRow key={idea.id} idea={idea} />
          ))}
          {ideas.length === 0 && <EmptyState text="No ideas captured" />}
        </OverviewColumn>
      </div>
    </div>
  )
}

function OverviewColumn({
  icon, label, count, href, accentColor, children
}: {
  icon: React.ReactNode
  label: string
  count: number
  href: string
  accentColor: string
  children: React.ReactNode
}) {
  return (
    <div style={{
      background: '#111',
      border: '1px solid #1e1e1e',
      borderRadius: '10px',
      overflow: 'hidden',
    }}>
      <div style={{
        padding: '14px 16px',
        borderBottom: '1px solid #1e1e1e',
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        borderLeft: `3px solid ${accentColor}`,
      }}>
        <span style={{ color: accentColor }}>{icon}</span>
        <span style={{ fontFamily: 'var(--font-display)', fontSize: '13px', fontWeight: 600, color: '#f7f7f7' }}>
          {label}
        </span>
        <span style={{
          marginLeft: '4px',
          background: '#1e1e1e',
          color: '#878787',
          borderRadius: '10px',
          padding: '1px 7px',
          fontSize: '11px',
          fontFamily: 'var(--font-mono)',
        }}>
          {count}
        </span>
        <Link
          href={href}
          style={{
            marginLeft: 'auto',
            fontSize: '11px',
            color: '#878787',
            textDecoration: 'none',
            fontFamily: 'var(--font-mono)',
          }}
        >
          View all →
        </Link>
      </div>
      <div style={{ padding: '8px' }}>
        {children}
      </div>
    </div>
  )
}

function TaskRow({ task }: { task: Task }) {
  const cfg = PRIORITY_CONFIG[task.priority]
  const isDone = task.status === 'done'
  return (
    <div style={{
      padding: '9px 10px',
      borderRadius: '6px',
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      opacity: isDone ? 0.5 : 1,
    }}>
      <div style={{ width: '3px', height: '20px', background: cfg.color, borderRadius: '2px', flexShrink: 0 }} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{
          fontSize: '12px',
          color: isDone ? '#878787' : '#f7f7f7',
          textDecoration: isDone ? 'line-through' : 'none',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}>
          {task.title}
        </div>
      </div>
      <div style={{
        fontFamily: 'var(--font-mono)',
        fontSize: '9px',
        color: TASK_STATUS_CONFIG[task.status].color,
        flexShrink: 0,
      }}>
        {task.status.replace('_', ' ')}
      </div>
    </div>
  )
}

function ProjectRow({ project }: { project: Project }) {
  return (
    <div style={{
      padding: '9px 10px',
      borderRadius: '6px',
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
    }}>
      <div style={{
        width: '8px',
        height: '8px',
        borderRadius: '50%',
        background: project.color,
        flexShrink: 0,
      }} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: '12px', color: '#f7f7f7', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {project.name}
        </div>
      </div>
      <div style={{
        fontSize: '11px',
        fontFamily: 'var(--font-mono)',
        color: '#4de048',
      }}>
        {project.progress}%
      </div>
    </div>
  )
}

function IdeaRow({ idea }: { idea: Idea }) {
  const statusColor: Record<string, string> = {
    raw: '#878787',
    developing: '#ffb040',
    promoted: '#4de048',
    shelved: '#333',
  }
  return (
    <div style={{
      padding: '9px 10px',
      borderRadius: '6px',
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
    }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: '12px', color: '#f7f7f7', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {idea.title}
        </div>
      </div>
      <div style={{
        fontFamily: 'var(--font-mono)',
        fontSize: '9px',
        color: statusColor[idea.status] ?? '#878787',
        flexShrink: 0,
      }}>
        {idea.status}
      </div>
    </div>
  )
}

function EmptyState({ text }: { text: string }) {
  return (
    <div style={{
      padding: '24px',
      textAlign: 'center',
      color: '#333',
      fontSize: '12px',
      fontFamily: 'var(--font-mono)',
    }}>
      {text}
    </div>
  )
}
