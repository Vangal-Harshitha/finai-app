'use client'
import { useQuery } from '@tanstack/react-query'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { AppShell } from '@/components/layout/AppShell'
import { forecastApi } from '@/lib/api'

export default function ForecastPage() {
  const { data, isLoading } = useQuery({ queryKey: ['forecast'], queryFn: forecastApi.expenses })
  const cats = data?.by_category ?? []
  const chartData = cats.map((c: any) => ({
    name: c.category.split(' ')[0],
    current: parseFloat(c.current_month),
    forecast: parseFloat(c.forecast_amount),
  }))

  return (
    <AppShell>
      <h1 className="text-2xl font-bold text-slate-900 mb-2">Expense Forecast</h1>
      <p className="text-slate-500 text-sm mb-6">Next-month AI predictions ({data?.model_used ?? 'model'})</p>
      {isLoading ? <div className="text-slate-400">Loading forecast…</div> : (
        <>
          <div className="grid grid-cols-3 gap-4 mb-6">
            {[
              ['Forecast Total', `₹${parseFloat(data?.total_forecast ?? 0).toLocaleString('en-IN')}`],
              ['Previous Total', `₹${parseFloat(data?.previous_total ?? 0).toLocaleString('en-IN')}`],
              ['Change', `${data?.change_pct ?? 0 > 0 ? '+' : ''}${data?.change_pct ?? 0}%`],
            ].map(([l, v]) => (
              <div key={l} className="card p-4">
                <p className="text-sm text-slate-500">{l}</p>
                <p className="text-xl font-bold text-slate-900 mt-1">{v}</p>
              </div>
            ))}
          </div>
          {chartData.length > 0 && (
            <div className="card p-6">
              <h2 className="font-semibold text-slate-800 mb-4">Category Breakdown</h2>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={chartData}>
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(v: any) => `₹${v.toLocaleString('en-IN')}`} />
                  <Bar dataKey="current" name="Current" fill="#e0e7ff" radius={[4,4,0,0]} />
                  <Bar dataKey="forecast" name="Forecast" fill="#6366f1" radius={[4,4,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
          {cats.length === 0 && (
            <div className="card p-8 text-center text-slate-400">Add transactions to generate forecasts.</div>
          )}
        </>
      )}
    </AppShell>
  )
}
