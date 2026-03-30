'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Home, CheckSquare, Radio, Lightbulb, Trash2 } from 'lucide-react'
import { cn } from '@/lib/utils'

const NAV = [
  { href: '/dashboard',        label: 'Mission Control', icon: Home },
  { href: '/dashboard/tasks',  label: 'Task Manager',    icon: CheckSquare },
  { href: '/dashboard/radar',  label: 'Project Radar',   icon: Radio },
  { href: '/dashboard/vault',  label: 'Idea Vault',      icon: Lightbulb },
  { href: '/dashboard/trash',  label: 'Trash',           icon: Trash2 },
]

interface SidebarProps {
  onNavClick?: () => void
}

export function Sidebar({ onNavClick }: SidebarProps) {
  const pathname = usePathname()

  return (
    <aside
      style={{
        width: '220px',
        background: '#111111',
        borderRight: '1px solid #1e1e1e',
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        padding: '0',
        flexShrink: 0,
      }}
    >
      {/* Logo */}
      <div style={{
        padding: '24px 20px 20px',
        borderBottom: '1px solid #1e1e1e',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{
            width: '28px',
            height: '28px',
            background: '#4de048',
            borderRadius: '6px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 0 16px rgba(77,224,72,0.5)',
            flexShrink: 0,
          }}>
            <span style={{ color: '#0c0c0c', fontSize: '13px', fontWeight: 800, fontFamily: 'var(--font-display)' }}>CX</span>
          </div>
          <div>
            <div style={{
              fontFamily: 'var(--font-display)',
              fontSize: '15px',
              fontWeight: 700,
              color: '#f7f7f7',
              letterSpacing: '0.05em',
            }}>
              CORTEX OS
            </div>
            <div style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '9px',
              color: '#4de048',
              letterSpacing: '0.15em',
              marginTop: '1px',
            }}>
              MISSION CONTROL
            </div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: '12px 10px' }}>
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href !== '/dashboard' && pathname.startsWith(href))
          return (
            <Link
              key={href}
              href={href}
              onClick={onNavClick}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '9px 12px',
                borderRadius: '6px',
                marginBottom: '2px',
                color: active ? '#4de048' : '#878787',
                background: active ? 'rgba(77,224,72,0.08)' : 'transparent',
                textDecoration: 'none',
                fontSize: '13px',
                fontWeight: active ? 600 : 400,
                transition: 'all 0.15s',
                borderLeft: active ? '2px solid #4de048' : '2px solid transparent',
              }}
            >
              <Icon size={15} />
              <span>{label}</span>
              {active && (
                <div style={{
                  marginLeft: 'auto',
                  width: '4px',
                  height: '4px',
                  borderRadius: '50%',
                  background: '#4de048',
                  boxShadow: '0 0 6px rgba(77,224,72,0.8)',
                }} />
              )}
            </Link>
          )
        })}
      </nav>

      {/* Footer */}
      <div style={{
        padding: '12px 20px',
        borderTop: '1px solid #1e1e1e',
        fontFamily: 'var(--font-mono)',
        fontSize: '9px',
        color: '#333',
        letterSpacing: '0.1em',
      }}>
        v0.1.0 — ALPHA BUILD
      </div>
    </aside>
  )
}
