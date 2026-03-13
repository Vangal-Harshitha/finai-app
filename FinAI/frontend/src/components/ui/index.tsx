'use client'
import { motion, AnimatePresence } from 'framer-motion'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

// ── Card ─────────────────────────────────────────────────
export function Card({ children, className, hover, onClick }: { children: ReactNode; className?: string; hover?: boolean; onClick?: () => void }) {
  return (
    <div onClick={onClick} className={cn('card', hover && 'card-hover', onClick && 'cursor-pointer', className)}>
      {children}
    </div>
  )
}

// ── Skeleton ──────────────────────────────────────────────
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton', className)} />
}
export function SkeletonCard({ rows = 3 }: { rows?: number }) {
  return (
    <div className="card p-5 space-y-3">
      <Skeleton className="h-4 w-1/3" />
      {Array.from({ length: rows }).map((_, i) => <Skeleton key={i} className={cn('h-3', i === 0 ? 'w-2/3' : 'w-1/2')} />)}
    </div>
  )
}

// ── StatCard ──────────────────────────────────────────────
const STAT_COLORS: Record<string, { icon: string; glow: string }> = {
  violet:  { icon: 'from-violet-500 to-violet-400',   glow: 'rgba(108,85,232,0.2)'   },
  mint:    { icon: 'from-mint-600 to-mint-400',       glow: 'rgba(24,199,155,0.2)'   },
  amber:   { icon: 'from-amber-500 to-amber-400',     glow: 'rgba(240,180,41,0.2)'   },
  crimson: { icon: 'from-crimson-500 to-crimson-400', glow: 'rgba(227,69,69,0.2)'    },
}
export function StatCard({ label, value, sub, icon: Icon, color = 'violet', loading }: {
  label: string; value: string | number; sub?: ReactNode; icon: LucideIcon; color?: string; loading?: boolean
}) {
  if (loading) return <SkeletonCard />
  const c = STAT_COLORS[color] ?? STAT_COLORS.violet
  return (
    <motion.div initial={{ opacity:0, y:12 }} animate={{ opacity:1, y:0 }} transition={{ duration:0.4 }}
      className="card card-hover p-5 flex flex-col gap-4">
      <div className="flex items-start justify-between">
        <p className="label">{label}</p>
        <div className={cn('w-9 h-9 rounded-xl flex items-center justify-center bg-gradient-to-br flex-shrink-0', c.icon)}
          style={{ boxShadow: `0 4px 16px ${c.glow}` }}>
          <Icon size={17} className="text-white" />
        </div>
      </div>
      <div>
        <p className="text-2xl font-display font-semibold text-1 leading-none">{typeof value === 'number' ? value.toLocaleString() : value}</p>
        {sub && <div className="mt-1.5 text-xs text-2">{sub}</div>}
      </div>
    </motion.div>
  )
}

// ── Badge ─────────────────────────────────────────────────
export function Badge({ children, variant = 'default', className }: { children: ReactNode; variant?: string; className?: string }) {
  return <span className={cn('badge', `badge-${variant}`, className)}>{children}</span>
}

// ── ProgressBar ───────────────────────────────────────────
export function ProgressBar({ value, max = 100, color, label, showPct, size = 'md' }: {
  value: number; max?: number; color?: string; label?: string; showPct?: boolean; size?: 'sm' | 'md'
}) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100))
  const auto = pct >= 85 ? 'var(--crimson)' : pct >= 65 ? 'var(--amber)' : 'var(--accent)'
  const fill = color ?? auto
  const h = size === 'sm' ? 'h-1' : 'h-1.5'
  return (
    <div className="space-y-1.5">
      {(label || showPct) && (
        <div className="flex justify-between text-xs">
          {label && <span className="text-2">{label}</span>}
          {showPct && <span className="text-3 font-mono">{pct.toFixed(0)}%</span>}
        </div>
      )}
      <div className={cn('w-full bg-surface-3 rounded-full overflow-hidden', h)} style={{ backgroundColor: 'var(--surface-3)' }}>
        <motion.div
          initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.7, ease: 'easeOut' }}
          className={cn('h-full rounded-full')} style={{ backgroundColor: fill }}
        />
      </div>
    </div>
  )
}

// ── EmptyState ────────────────────────────────────────────
export function EmptyState({ icon: Icon, title, desc, action }: {
  icon: LucideIcon; title: string; desc?: string; action?: { label: string; onClick: () => void }
}) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="w-14 h-14 rounded-2xl bg-surface-2 flex items-center justify-center mb-4" style={{ background: 'var(--surface-2)' }}>
        <Icon size={24} className="text-3" />
      </div>
      <p className="font-display text-base font-semibold text-1 mb-1">{title}</p>
      {desc && <p className="text-sm text-3 max-w-xs mb-5">{desc}</p>}
      {action && <button className="btn-primary text-sm" onClick={action.onClick}>{action.label}</button>}
    </div>
  )
}

// ── Spinner ───────────────────────────────────────────────
export function Spinner({ size = 20 }: { size?: number }) {
  return (
    <div style={{ width: size, height: size, borderWidth: 2, borderRadius: '50%', borderColor: 'var(--border-strong)', borderTopColor: 'var(--accent)', animation: 'spin 0.7s linear infinite' }} />
  )
}

// ── SectionHeader ─────────────────────────────────────────
export function SectionHeader({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="flex items-start justify-between mb-5">
      <div>
        <h2 className="text-base font-semibold text-1 font-display">{title}</h2>
        {sub && <p className="text-xs text-3 mt-0.5">{sub}</p>}
      </div>
      {action}
    </div>
  )
}

// ── Modal ─────────────────────────────────────────────────
export function Modal({ open, onClose, title, children, maxW = 'max-w-md' }: {
  open: boolean; onClose: () => void; title?: string; children: ReactNode; maxW?: string
}) {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="absolute inset-0 bg-ink/40 dark:bg-black/60 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            className={cn('relative card shadow-card-lg w-full', maxW)}
          >
            {title && (
              <div className="flex items-center justify-between px-5 pt-5 pb-4 border-b" style={{ borderColor: 'var(--border)' }}>
                <h3 className="font-display text-base font-semibold text-1">{title}</h3>
                <button onClick={onClose} className="text-3 hover:text-1 transition-colors"><X size={18} /></button>
              </div>
            )}
            <div className="p-5">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

// ── PageHeader ────────────────────────────────────────────
export function PageHeader({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between mb-7">
      <div>
        <h1 className="text-2xl font-display font-semibold text-1">{title}</h1>
        {sub && <p className="text-sm text-3 mt-0.5">{sub}</p>}
      </div>
      {action}
    </div>
  )
}
