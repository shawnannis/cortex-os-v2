'use client'

import { useState, useEffect } from 'react'
import { Sidebar } from '@/components/layout/Sidebar'
import { TopBar } from '@/components/layout/TopBar'
import { QuickCapture } from '@/components/modals/QuickCapture'

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [captureOpen, setCaptureOpen] = useState(false)

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault()
        setCaptureOpen(prev => !prev)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div style={{ display: 'flex', height: '100dvh', background: '#0c0c0c', overflow: 'hidden' }}>
      {/* Sidebar — desktop only */}
      <div
        className="hidden md:flex"
        style={{ flexDirection: 'column', height: '100%' }}
      >
        <Sidebar />
      </div>

      {/* Main column */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <TopBar onCapture={() => setCaptureOpen(true)} />
        <main
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '0',
          }}
        >
          {children}
        </main>
      </div>

      <QuickCapture
        open={captureOpen}
        onClose={() => setCaptureOpen(false)}
      />
    </div>
  )
}
