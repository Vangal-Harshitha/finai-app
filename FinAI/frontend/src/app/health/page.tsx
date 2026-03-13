'use client'
import { useQuery } from '@tanstack/react-query'
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, Tooltip } from 'recharts'
import { AppShell } from '@/components/layout/AppShell'
import { healthApi } from '@/lib/api'

const BAND_COLOR: Record<string, string> = {
  Excellent: 'text-green-600', Good: 'text-blue-600', Fair: 'text-yellow-600', Poor: 'text-red-600'
}

export default function HealthPage() {
  const { data, isLoading } = useQuery({ queryKey: ['health-score'], queryFn: healthApi.score })
  const sub = data?.sub_scores ?? {}
  const radarData = Object.entries(sub).map(([name, value]) => ({
    subject: name.replace(/_/g, ' ').replace(/\b\w/g, (c: string) => c.toUpperCase()),
    value: value as number,
  }))

  return (
    <AppShell>
      <h1 className="text-2xl font-bold text-slate-900 mb-2">Financial Health Score</h1>
      <p className="text-slate-500 text-sm mb-6">SHAP-explained composite score</p>
      {isLoading ? <div className="text-slate-400">Calculating score…</div> : (
        <div className="grid md:grid-cols-2 gap-6">
          {/* Score circle */}
          <div className="card p-8 flex flex-col items-center justify-center">
            <div className="relative w-40 h-40">
              <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
                <circle cx="60" cy="60" r="50" fill="none" stroke="#e2e8f0" strokeWidth="12"/>
                <circle cx="60" cy="60" r="50" fill="none" stroke="#6366f1" strokeWidth="12"
                  strokeDasharray={`${(data?.overall_score ?? 0) * 3.14} 314`}
                  strokeLinecap="round" className="transition-all duration-700"/>
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-4xl font-bold text-slate-900">{data?.overall_score ?? '--'}</span>
                <span className={`text-sm font-medium ${BAND_COLOR[data?.score_band] ?? 'text-slate-500'}`}>
                  {data?.score_band}
                </span>
              </div>
            </div>
            <p className="text-slate-500 text-sm mt-4">Overall Score / 100</p>
          </div>

          {/* Radar chart */}
          <div className="card p-6">
            <h2 className="font-semibold text-slate-800 mb-2">Sub-Score Breakdown</h2>
            <ResponsiveContainer width="100%" height={220}>
              <RadarChart data={radarData}>
                <PolarGrid />
                <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11 }} />
                <Radar dataKey="value" stroke="#6366f1" fill="#6366f1" fillOpacity={0.2} />
                <Tooltip />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          {/* AI Insights */}
          {data?.top_insights?.length > 0 && (
            <div className="card p-6 md:col-span-2">
              <h2 className="font-semibold text-slate-800 mb-3">💡 AI Insights</h2>
              <ul className="space-y-2">
                {data.top_insights.map((s: string, i: number) => (
                  <li key={i} className="flex items-start gap-2 text-slate-600 text-sm">
                    <span className="text-indigo-500 mt-0.5">•</span>{s}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </AppShell>
  )
}
