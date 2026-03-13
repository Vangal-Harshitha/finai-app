'use client'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { forecastApi, healthApi, fraudApi } from '@/lib/api'

export default function DashboardPage() {
  const router = useRouter()

  useEffect(() => {
    if (typeof window !== 'undefined' && !localStorage.getItem('finai_token')) {
      router.push('/auth/login')
    }
  }, [router])

  const { data: stats }  = useQuery({ queryKey: ['dashboard-stats'],  queryFn: forecastApi.stats })
  const { data: health } = useQuery({ queryKey: ['health-score'],      queryFn: healthApi.score })
  const { data: alerts } = useQuery({ queryKey: ['fraud-alerts'],      queryFn: fraudApi.alerts })

  const openAlerts = Array.isArray(alerts) ? alerts.filter((a: any) => a.status === 'open').length : 0

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-slate-500 mt-1">Your AI-powered financial overview</p>
        </div>

        {/* Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard
            label="Monthly Spend"
            value={`₹${(stats?.total_spend_30d ?? 0).toLocaleString('en-IN')}`}
            sub={`${stats?.spend_change_pct ?? 0 > 0 ? '+' : ''}${stats?.spend_change_pct ?? 0}% vs last month`}
            color="indigo"
          />
          <StatCard
            label="Health Score"
            value={`${health?.overall_score ?? '--'}`}
            sub={health?.score_band ?? 'Loading…'}
            color={health?.overall_score >= 80 ? 'green' : health?.overall_score >= 60 ? 'yellow' : 'red'}
          />
          <StatCard
            label="Open Alerts"
            value={String(openAlerts)}
            sub="Anomalies to review"
            color={openAlerts > 0 ? 'red' : 'green'}
          />
          <StatCard
            label="Monthly Income"
            value={`₹${(stats?.monthly_income ?? 0).toLocaleString('en-IN')}`}
            sub="Configured income"
            color="purple"
          />
        </div>

        {/* Quick Nav */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { href: '/transactions', label: '💳 Transactions' },
            { href: '/budget',       label: '📊 Budget' },
            { href: '/forecast',     label: '📈 Forecast' },
            { href: '/goals',        label: '🎯 Goals' },
            { href: '/receipts',     label: '🧾 Receipts' },
            { href: '/fraud',        label: '🚨 Fraud Alerts' },
            { href: '/health',       label: '💡 Health Score' },
            { href: '/voice',        label: '🎙️ Voice Entry' },
          ].map(({ href, label }) => (
            <a key={href} href={href}
              className="card p-4 text-center hover:bg-indigo-50 hover:border-indigo-200 transition-colors cursor-pointer font-medium text-slate-700">
              {label}
            </a>
          ))}
        </div>

        {/* Insights */}
        {health?.top_insights && (
          <div className="card p-6">
            <h2 className="text-lg font-semibold text-slate-800 mb-4">💡 AI Insights</h2>
            <ul className="space-y-2">
              {health.top_insights.map((insight: string, i: number) => (
                <li key={i} className="flex items-start gap-2 text-slate-600">
                  <span className="text-indigo-500 font-bold mt-0.5">•</span>
                  <span>{insight}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}

function StatCard({ label, value, sub, color }: { label: string; value: string; sub: string; color: string }) {
  const colors: Record<string, string> = {
    indigo: 'border-l-indigo-500',
    green:  'border-l-green-500',
    red:    'border-l-red-500',
    yellow: 'border-l-yellow-500',
    purple: 'border-l-purple-500',
  }
  return (
    <div className={`card p-5 border-l-4 ${colors[color] ?? colors.indigo}`}>
      <p className="text-sm text-slate-500 font-medium">{label}</p>
      <p className="text-2xl font-bold text-slate-900 mt-1">{value}</p>
      <p className="text-xs text-slate-400 mt-1">{sub}</p>
    </div>
  )
}
