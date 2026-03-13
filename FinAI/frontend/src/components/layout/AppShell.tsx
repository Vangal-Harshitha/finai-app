'use client'
import { useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import { authApi } from '@/lib/api'

const NAV = [
  { href: '/dashboard',    icon: '🏠', label: 'Dashboard' },
  { href: '/transactions', icon: '💳', label: 'Transactions' },
  { href: '/budget',       icon: '📊', label: 'Budget' },
  { href: '/forecast',     icon: '📈', label: 'Forecast' },
  { href: '/goals',        icon: '🎯', label: 'Goals' },
  { href: '/receipts',     icon: '🧾', label: 'Receipts' },
  { href: '/voice',        icon: '🎙️', label: 'Voice Entry' },
  { href: '/fraud',        icon: '🚨', label: 'Fraud Alerts' },
  { href: '/health',       icon: '💡', label: 'Health Score' },
  { href: '/profile',      icon: '👤', label: 'Profile' },
]

export function AppShell({ children }: { children: React.ReactNode }) {
  const router    = useRouter()
  const pathname  = usePathname()
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (typeof window !== 'undefined' && !localStorage.getItem('finai_token')) {
      router.push('/auth/login')
    }
  }, [router])

  const logout = () => { authApi.logout(); router.push('/auth/login') }

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Sidebar */}
      <aside className="hidden md:flex flex-col w-64 bg-white border-r border-slate-200 fixed h-full z-20">
        <div className="p-6 border-b border-slate-100">
          <h1 className="text-2xl font-bold text-indigo-600">FinAI</h1>
          <p className="text-xs text-slate-400 mt-0.5">AI Finance Manager</p>
        </div>
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {NAV.map(({ href, icon, label }) => (
            <Link key={href} href={href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                pathname === href
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}>
              <span>{icon}</span>
              <span>{label}</span>
            </Link>
          ))}
        </nav>
        <div className="p-4 border-t border-slate-100">
          <button onClick={logout}
            className="w-full text-left px-3 py-2 text-sm text-slate-500 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors">
            🚪 Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile nav */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-30 bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between">
        <h1 className="text-xl font-bold text-indigo-600">FinAI</h1>
        <button onClick={() => setOpen(!open)} className="p-2 rounded-lg hover:bg-slate-100">
          {open ? '✕' : '☰'}
        </button>
      </div>
      {open && (
        <div className="md:hidden fixed inset-0 z-20 bg-white pt-16 p-4">
          <nav className="space-y-1">
            {NAV.map(({ href, icon, label }) => (
              <Link key={href} href={href} onClick={() => setOpen(false)}
                className="flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50">
                <span>{icon}</span><span>{label}</span>
              </Link>
            ))}
            <button onClick={logout} className="w-full text-left px-3 py-3 text-sm text-red-500">
              🚪 Sign Out
            </button>
          </nav>
        </div>
      )}

      {/* Main content */}
      <main className="flex-1 md:ml-64 pt-14 md:pt-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {children}
        </div>
      </main>
    </div>
  )
}
