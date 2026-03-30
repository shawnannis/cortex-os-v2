'use client'

import { useState, useEffect } from 'react'
import { Menu, Plus, LogOut, X } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { Sidebar } from './Sidebar'

interface TopBarProps {
  onCapture: () => void
}

export function TopBar({ onCapture }: TopBarProps) {
  const [time, setTime] = useState('')
  const [date, setDate] = useState('')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const router = useRouter()

  useEffect(() => {
    function tick() {
      const now = new Date()
      setTime(now.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' }))
      setDate(now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }))
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [])

  async function signOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
  }

  return (
    <>
      <header style={{
        height: '52px',
        background: '#0c0c0c',
        borderBottom: '1px solid #1e1e1e',
        display: 'flex',
        alignItems: 'center',
        padding: '0 16px',
        gap: '12px',
        position: 'sticky',
        top: 0,
        zIndex: 40,
        flexShrink: 0,
      }}>
        {/* Mobile hamburger */}
        <button
          onClick={() => setMobileNavOpen(true)}
          className="md:hidden"
          style={{
            background: 'none',
            border: 'none',
            color: '#878787',
            padding: '4px',
            display: 'flex',
            alignItems: 'center',
          }}
        >
          <Menu size={18} />
        </button>

        {/* Clock */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1 }}>
          <div style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '13px',
            color: '#4de048',
            letterSpacing: '0.08em',
          }}>
            {time}
          </div>
          <div style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '11px',
            color: '#878787',
            letterSpacing: '0.05em',
          }}>
            {date}
          </div>
        </div>

        {/* Quick capture */}
        <button
          onClick={onCapture}
          title="Quick Capture (Ctrl+K)"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '6px 12px',
            background: '#4de048',
            color: '#0c0c0c',
            border: 'none',
            borderRadius: '6px',
            fontSize: '12px',
            fontWeight: 700,
            fontFamily: 'var(--font-body)',
            cursor: 'pointer',
            boxShadow: '0 0 10px rgba(77,224,72,0.3)',
            transition: 'all 0.15s',
          }}
          onMouseEnter={e => {
            (e.currentTarget as HTMLElement).style.boxShadow = '0 0 16px rgba(77,224,72,0.5)'
          }}
          onMouseLeave={e => {
            (e.currentTarget as HTMLElement).style.boxShadow = '0 0 10px rgba(77,224,72,0.3)'
          }}
        >
          <Plus size={14} />
          <span>Capture</span>
          <span style={{ opacity: 0.6, fontSize: '10px', fontFamily: 'var(--font-mono)' }}>⌘K</span>
        </button>

        {/* Sign out */}
        <button
          onClick={signOut}
          title="Sign out"
          style={{
            background: 'none',
            border: '1px solid #1e1e1e',
            borderRadius: '6px',
            color: '#878787',
            padding: '6px',
            display: 'flex',
            alignItems: 'center',
            cursor: 'pointer',
            transition: 'all 0.15s',
          }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#f7f7f7' }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = '#878787' }}
        >
          <LogOut size={14} />
        </button>
      </header>

      {/* Mobile nav overlay */}
      {mobileNavOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.8)',
            zIndex: 100,
            display: 'flex',
          }}
          onClick={() => setMobileNavOpen(false)}
        >
          <div
            style={{ width: '240px', height: '100%', background: '#111' }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '12px' }}>
              <button
                onClick={() => setMobileNavOpen(false)}
                style={{ background: 'none', border: 'none', color: '#878787', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>
            <Sidebar onNavClick={() => setMobileNavOpen(false)} />
          </div>
        </div>
      )}
    </>
  )
}
