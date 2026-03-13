'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LayoutDashboard, ArrowLeftRight, ScanLine, Mic, TrendingUp,
  ShieldAlert, Wallet, Activity, Target, User, LogOut,
  ChevronLeft, ChevronRight, Zap,
} from 'lucide-react'
import { useUIStore, useAuthStore } from '@/store'
import { authApi } from '@/lib/api'
import { cn, initials } from '@/lib/utils'

const NAV = [
  { href: '/dashboard',    icon: LayoutDashboard, label: 'Dashboard'       },
  { href: '/transactions', icon: ArrowLeftRight,  label: 'Transactions'    },
  { href: '/receipts',     icon: ScanLine,        label: 'Receipts'        },
  { href: '/voice',        icon: Mic,             label: 'Voice Entry'     },
  { href: '/forecast',     icon: TrendingUp,      label: 'Forecast'        },
  { href: '/fraud',        icon: ShieldAlert,     label: 'Fraud Alerts'    },
  { href: '/budget',       icon: Wallet,          label: 'Budget'          },
  { href: '/health',       icon: Activity,        label: 'Health Score'    },
  { href: '/goals',        icon: Target,          label: 'Goals'           },
  { href: '/profile',      icon: User,            label: 'Profile'         },
]

export function Sidebar() {
  const { sidebarCollapsed, toggleSidebar, alertCount } = useUIStore()
  const { user, clearAuth } = useAuthStore()
  const path = usePathname()

  const logout = () => { authApi.logout(); clearAuth(); window.location.href = '/auth/login' }
  const W = sidebarCollapsed ? 68 : 256

  return (
    <motion.aside
      animate={{ width: W }}
      transition={{ duration: 0.22, ease: [0.4, 0, 0.2, 1] }}
      className="fixed left-0 top-0 h-screen z-50 flex flex-col overflow-hidden"
      style={{ background: 'var(--surface)', borderRight: '1px solid var(--border)' }}
    >
      {/* Logo */}
      <div className="h-[60px] flex items-center px-3.5 gap-3 flex-shrink-0" style={{ borderBottom: '1px solid var(--border)' }}>
        <div className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ background: 'linear-gradient(135deg, var(--accent), #A89CF7)', boxShadow: '0 4px 16px rgba(108,85,232,0.3)' }}>
          <Zap size={15} className="text-white" />
        </div>
        <AnimatePresence initial={false}>
          {!sidebarCollapsed && (
            <motion.div initial={{ opacity:0, x:-8 }} animate={{ opacity:1, x:0 }} exit={{ opacity:0, x:-8 }}
              transition={{ duration: 0.16 }} className="overflow-hidden">
              <p className="font-display text-lg font-semibold text-1 leading-none">FinAI</p>
              <p className="text-[9px] text-3 font-mono uppercase tracking-[0.15em] mt-0.5">Finance AI</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-3 px-2 overflow-y-auto overflow-x-hidden space-y-0.5">
        {NAV.map(({ href, icon: Icon, label }) => {
          const active = path === href || path.startsWith(href + '/')
          const isFraud = href === '/fraud'
          return (
            <Link key={href} href={href}>
              <div className={cn('nav-item', active && 'active', sidebarCollapsed && 'justify-center px-2')}
                title={sidebarCollapsed ? label : undefined}>
                <div className="relative flex-shrink-0">
                  <Icon size={17} className={cn(active ? 'text-[var(--accent)]' : 'text-3')} />
                  {isFraud && alertCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-[var(--crimson)] border border-[var(--surface)]" />
                  )}
                </div>
                <AnimatePresence initial={false}>
                  {!sidebarCollapsed && (
                    <motion.span initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
                      transition={{ duration: 0.14 }} className="truncate">{label}</motion.span>
                  )}
                </AnimatePresence>
                {isFraud && !sidebarCollapsed && alertCount > 0 && (
                  <span className="ml-auto text-[10px] font-bold px-1.5 py-0.5 rounded-full text-white"
                    style={{ background: 'var(--crimson)', fontSize: '0.6rem', minWidth: '1.1rem', textAlign: 'center' }}>
                    {alertCount}
                  </span>
                )}
              </div>
            </Link>
          )
        })}
      </nav>

      {/* User footer */}
      <div className="p-2 flex-shrink-0" style={{ borderTop: '1px solid var(--border)' }}>
        <div className={cn('flex items-center gap-2.5 px-2.5 py-2 rounded-xl mb-1', sidebarCollapsed && 'justify-center')}>
          <div className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
            style={{ background: 'linear-gradient(135deg, var(--accent), var(--mint))' }}>
            {user ? initials(user.name) : '?'}
          </div>
          <AnimatePresence initial={false}>
            {!sidebarCollapsed && (
              <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }} className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-1 truncate leading-none">{user?.name}</p>
                <p className="text-[10px] text-3 truncate mt-0.5">{user?.email}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <button onClick={logout} title={sidebarCollapsed ? 'Logout' : undefined}
          className={cn('w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-medium text-3 transition-colors hover:text-[var(--crimson)] hover:bg-[var(--crimson-subtle)]', sidebarCollapsed && 'justify-center')}>
          <LogOut size={15} className="flex-shrink-0" />
          <AnimatePresence initial={false}>
            {!sidebarCollapsed && <motion.span initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}>Logout</motion.span>}
          </AnimatePresence>
        </button>
      </div>

      {/* Collapse toggle */}
      <button onClick={toggleSidebar}
        className="absolute top-[22px] -right-3 z-50 w-6 h-6 rounded-full flex items-center justify-center text-3 transition-all hover:text-[var(--accent)]"
        style={{ background: 'var(--surface)', border: '1px solid var(--border)', boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>
        {sidebarCollapsed ? <ChevronRight size={11} /> : <ChevronLeft size={11} />}
      </button>
    </motion.aside>
  )
}
