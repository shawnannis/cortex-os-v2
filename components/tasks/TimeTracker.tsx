'use client'

import { useState, useEffect, useRef } from 'react'
import { Play, Square } from 'lucide-react'
import { updateTimeSpent } from '@/lib/data/tasks'
import { formatTime, formatDuration } from '@/lib/utils'

interface TimeTrackerProps {
  taskId: string
  timeSpentMinutes: number
  activeTaskId: string | null
  onStart: (taskId: string, stopPrev: () => void) => void
  onStop: () => void
  onUpdate: (taskId: string, minutes: number) => void
}

export function TimeTracker({
  taskId,
  timeSpentMinutes,
  activeTaskId,
  onStart,
  onStop,
  onUpdate,
}: TimeTrackerProps) {
  const isRunning = activeTaskId === taskId
  const [elapsed, setElapsed] = useState(0)
  const startRef = useRef<number>(0)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    if (isRunning) {
      startRef.current = Date.now() - elapsed * 1000
      intervalRef.current = setInterval(() => {
        setElapsed(Math.floor((Date.now() - startRef.current) / 1000))
      }, 1000)
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
  }, [isRunning])

  function handleToggle() {
    if (isRunning) {
      // Stop
      if (intervalRef.current) clearInterval(intervalRef.current)
      const seconds = elapsed
      setElapsed(0)
      updateTimeSpent(taskId, seconds).then(() => {
        const added = Math.round(seconds / 60)
        onUpdate(taskId, timeSpentMinutes + added)
      })
      onStop()
    } else {
      // Start - stop previous if any
      onStart(taskId, () => {
        if (intervalRef.current) clearInterval(intervalRef.current)
        setElapsed(0)
      })
      setElapsed(0)
    }
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
      <button
        onClick={e => { e.stopPropagation(); handleToggle() }}
        title={isRunning ? 'Stop timer' : 'Start timer'}
        style={{
          background: isRunning ? 'rgba(77,224,72,0.1)' : 'transparent',
          border: '1px solid',
          borderColor: isRunning ? '#4de048' : '#2a2a2a',
          borderRadius: '4px',
          padding: '3px 6px',
          color: isRunning ? '#4de048' : '#878787',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: '4px',
          fontSize: '10px',
          fontFamily: 'var(--font-mono)',
          animation: isRunning ? 'none' : undefined,
          boxShadow: isRunning ? '0 0 6px rgba(77,224,72,0.3)' : 'none',
          transition: 'all 0.15s',
        }}
      >
        {isRunning ? <Square size={9} /> : <Play size={9} />}
        {isRunning ? formatTime(elapsed) : formatDuration(timeSpentMinutes)}
      </button>
    </div>
  )
}
