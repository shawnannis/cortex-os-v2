'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Eye, EyeOff, Terminal, AlertCircle } from 'lucide-react'

type Tab = 'signin' | 'register'

export default function LoginPage() {
  const [tab, setTab] = useState<Tab>('signin')
  const [email, setEmail] = useState(process.env.NEXT_PUBLIC_DEV_EMAIL ?? '')
  const [password, setPassword] = useState(process.env.NEXT_PUBLIC_DEV_PASSWORD ?? '')
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)

    const supabase = createClient()
    try {
      if (tab === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
      } else {
        const { error } = await supabase.auth.signUp({ email, password })
        if (error) throw error
      }
      router.push('/dashboard')
      router.refresh()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Authentication failed')
    } finally {
      setLoading(false)
    }
  }

  const inputStyle: React.CSSProperties = {
    width: '100%',
    background: '#0c0c0c',
    border: '1px solid #2a2a2a',
    borderRadius: '8px',
    padding: '11px 14px',
    fontSize: '14px',
    color: '#f7f7f7',
    fontFamily: 'DM Sans, sans-serif',
    outline: 'none',
    transition: 'border-color 0.15s',
  }

  return (
    <div style={{
      minHeight: '100dvh',
      background: '#0c0c0c',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '16px',
      backgroundImage: `
        linear-gradient(rgba(255,255,255,0.012) 1px, transparent 1px),
        linear-gradient(90deg, rgba(255,255,255,0.012) 1px, transparent 1px)
      `,
      backgroundSize: '32px 32px',
    }}>
      <div style={{
        width: '100%',
        maxWidth: '400px',
        animation: 'fadeIn 0.3s ease-out',
      }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: '36px' }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '52px',
            height: '52px',
            background: '#4de048',
            borderRadius: '12px',
            marginBottom: '16px',
            boxShadow: '0 0 32px rgba(77,224,72,0.4)',
          }}>
            <span style={{ color: '#0c0c0c', fontSize: '20px', fontWeight: 800, fontFamily: 'Syne, sans-serif' }}>CX</span>
          </div>
          <div style={{ fontFamily: 'Syne, sans-serif', fontSize: '24px', fontWeight: 700, color: '#f7f7f7', letterSpacing: '0.05em' }}>
            CORTEX OS
          </div>
          <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '10px', color: '#4de048', letterSpacing: '0.2em', marginTop: '4px' }}>
            MISSION CONTROL
          </div>
        </div>

        {/* Card */}
        <div style={{
          background: '#111',
          border: '1px solid #1e1e1e',
          borderRadius: '12px',
          overflow: 'hidden',
          boxShadow: '0 20px 60px rgba(0,0,0,0.6)',
        }}>
          {/* Tabs */}
          <div style={{ display: 'flex', borderBottom: '1px solid #1e1e1e' }}>
            {(['signin', 'register'] as Tab[]).map(t => (
              <button
                key={t}
                onClick={() => { setTab(t); setError('') }}
                style={{
                  flex: 1,
                  padding: '13px',
                  background: 'none',
                  border: 'none',
                  borderBottom: `2px solid ${tab === t ? '#4de048' : 'transparent'}`,
                  color: tab === t ? '#f7f7f7' : '#878787',
                  fontSize: '13px',
                  fontWeight: tab === t ? 600 : 400,
                  cursor: 'pointer',
                  transition: 'all 0.15s',
                  fontFamily: 'DM Sans, sans-serif',
                }}
              >
                {t === 'signin' ? 'Sign In' : 'Register'}
              </button>
            ))}
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} style={{ padding: '24px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '11px', color: '#878787', marginBottom: '6px', fontFamily: 'JetBrains Mono, monospace', letterSpacing: '0.08em' }}>
                  EMAIL
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', color: '#878787', marginBottom: '6px', fontFamily: 'JetBrains Mono, monospace', letterSpacing: '0.08em' }}>
                  PASSWORD
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showPw ? 'text' : 'password'}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    style={{ ...inputStyle, paddingRight: '40px' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw(!showPw)}
                    style={{
                      position: 'absolute',
                      right: '10px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      color: '#878787',
                      cursor: 'pointer',
                      padding: '2px',
                    }}
                  >
                    {showPw ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
              </div>

              {error && (
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '10px 12px',
                  background: 'rgba(255,60,92,0.08)',
                  border: '1px solid rgba(255,60,92,0.2)',
                  borderRadius: '6px',
                  color: '#ff3c5c',
                  fontSize: '12px',
                }}>
                  <AlertCircle size={13} />
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                style={{
                  width: '100%',
                  padding: '11px',
                  background: loading ? '#1e1e1e' : '#4de048',
                  color: loading ? '#878787' : '#0c0c0c',
                  border: 'none',
                  borderRadius: '8px',
                  fontSize: '14px',
                  fontWeight: 700,
                  cursor: loading ? 'default' : 'pointer',
                  transition: 'all 0.15s',
                  boxShadow: loading ? 'none' : '0 0 16px rgba(77,224,72,0.3)',
                  fontFamily: 'DM Sans, sans-serif',
                  marginTop: '4px',
                }}
              >
                {loading ? 'Authenticating...' : tab === 'signin' ? 'Sign In →' : 'Create Account →'}
              </button>
            </div>
          </form>

          <div style={{
            padding: '12px 24px',
            borderTop: '1px solid #111',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
          }}>
            <Terminal size={11} style={{ color: '#333' }} />
            <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '9px', color: '#333', letterSpacing: '0.1em' }}>
              SECURE AUTH — SUPABASE
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
