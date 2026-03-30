'use client'

import { useState, useEffect } from 'react'
import { Trash2, RotateCcw, AlertTriangle } from 'lucide-react'
import { getTrashItems, restoreItem, permanentDelete, emptyTrash, daysUntilDeletion } from '@/lib/data/trash'
import type { Task, Idea } from '@/types/supabase'
import { formatDateShort, CATEGORY_CONFIG } from '@/lib/utils'

export default function TrashPage() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [ideas, setIdeas] = useState<Idea[]>([])
  const [loading, setLoading] = useState(true)
  const [confirming, setConfirming] = useState(false)

  useEffect(() => {
    getTrashItems().then(({ tasks, ideas }) => {
      setTasks(tasks); setIdeas(ideas); setLoading(false)
    }).catch(console.error)
  }, [])

  async function handleRestore(type: 'task' | 'idea', id: string) {
    await restoreItem(type, id)
    if (type === 'task') setTasks(prev => prev.filter(t => t.id !== id))
    else setIdeas(prev => prev.filter(i => i.id !== id))
  }

  async function handlePermanentDelete(type: 'task' | 'idea', id: string) {
    await permanentDelete(type, id)
    if (type === 'task') setTasks(prev => prev.filter(t => t.id !== id))
    else setIdeas(prev => prev.filter(i => i.id !== id))
  }

  async function handleEmptyTrash() {
    await emptyTrash()
    setTasks([]); setIdeas([])
    setConfirming(false)
  }

  const total = tasks.length + ideas.length

  return (
    <div style={{ padding: '24px', maxWidth: '700px', margin: '0 auto' }} className="grid-bg">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
        <div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: '#ff3c5c', letterSpacing: '0.15em', marginBottom: '4px' }}>// TRASH BIN</div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', fontWeight: 700, color: '#f7f7f7', margin: 0 }}>Trash</h1>
          <p style={{ color: '#878787', fontSize: '12px', margin: '4px 0 0' }}>Items auto-delete after 7 days</p>
        </div>
        {total > 0 && (
          confirming ? (
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <span style={{ fontSize: '12px', color: '#ff3c5c', fontFamily: 'var(--font-mono)' }}>Confirm?</span>
              <button onClick={handleEmptyTrash} style={{ padding: '6px 12px', background: '#ff3c5c', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '12px', fontWeight: 700 }}>Yes, delete all</button>
              <button onClick={() => setConfirming(false)} style={{ padding: '6px 12px', background: 'none', border: '1px solid #2a2a2a', borderRadius: '6px', color: '#878787', cursor: 'pointer', fontSize: '12px' }}>Cancel</button>
            </div>
          ) : (
            <button
              onClick={() => setConfirming(true)}
              style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '7px 14px', background: 'rgba(255,60,92,0.08)', border: '1px solid rgba(255,60,92,0.2)', borderRadius: '6px', color: '#ff3c5c', cursor: 'pointer', fontSize: '12px', fontFamily: 'var(--font-mono)' }}
            >
              <Trash2 size={13} /> Empty Trash
            </button>
          )
        )}
      </div>

      {loading && <div style={{ color: '#878787', fontFamily: 'var(--font-mono)', fontSize: '12px' }}>Loading...</div>}

      {!loading && total === 0 && (
        <div style={{ textAlign: 'center', padding: '80px 0' }}>
          <div style={{ fontSize: '40px', marginBottom: '12px' }}>🗑</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '13px', color: '#333' }}>Trash is empty</div>
        </div>
      )}

      {/* Tasks */}
      {tasks.length > 0 && (
        <div style={{ marginBottom: '24px' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: '#878787', letterSpacing: '0.1em', marginBottom: '10px' }}>
            TASKS — {tasks.length}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {tasks.map(task => (
              <TrashItem
                key={task.id}
                title={task.title}
                meta={`${CATEGORY_CONFIG[task.category].icon} ${task.category} · ${task.status.replace('_', ' ')}`}
                deletedAt={task.deleted_at!}
                onRestore={() => handleRestore('task', task.id)}
                onDelete={() => handlePermanentDelete('task', task.id)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Ideas */}
      {ideas.length > 0 && (
        <div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: '#878787', letterSpacing: '0.1em', marginBottom: '10px' }}>
            IDEAS — {ideas.length}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {ideas.map(idea => (
              <TrashItem
                key={idea.id}
                title={idea.title}
                meta={`Idea · ${idea.status}`}
                deletedAt={idea.deleted_at!}
                onRestore={() => handleRestore('idea', idea.id)}
                onDelete={() => handlePermanentDelete('idea', idea.id)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function TrashItem({ title, meta, deletedAt, onRestore, onDelete }: {
  title: string
  meta: string
  deletedAt: string
  onRestore: () => void
  onDelete: () => void
}) {
  const days = daysUntilDeletion(deletedAt)
  const urgent = days <= 1

  return (
    <div style={{
      background: '#111',
      border: '1px solid #1e1e1e',
      borderRadius: '8px',
      padding: '12px 14px',
      display: 'flex',
      alignItems: 'center',
      gap: '12px',
    }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: '13px', color: '#878787', textDecoration: 'line-through', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {title}
        </div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: '#333', marginTop: '3px' }}>
          {meta}
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
        <div style={{
          fontFamily: 'var(--font-mono)',
          fontSize: '9px',
          color: urgent ? '#ff3c5c' : '#333',
          display: 'flex',
          alignItems: 'center',
          gap: '3px',
        }}>
          {urgent && <AlertTriangle size={9} />}
          {days}d left
        </div>
        <button
          onClick={onRestore}
          title="Restore"
          style={{ background: 'rgba(77,224,72,0.08)', border: '1px solid rgba(77,224,72,0.2)', borderRadius: '4px', color: '#4de048', cursor: 'pointer', padding: '4px 8px', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', fontFamily: 'var(--font-mono)' }}
        >
          <RotateCcw size={11} /> Restore
        </button>
        <button
          onClick={onDelete}
          title="Delete permanently"
          style={{ background: 'rgba(255,60,92,0.08)', border: '1px solid rgba(255,60,92,0.2)', borderRadius: '4px', color: '#ff3c5c', cursor: 'pointer', padding: '4px', display: 'flex', alignItems: 'center' }}
        >
          <Trash2 size={11} />
        </button>
      </div>
    </div>
  )
}
