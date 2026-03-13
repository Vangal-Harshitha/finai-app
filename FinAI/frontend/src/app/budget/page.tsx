'use client'
import { useQuery } from '@tanstack/react-query'
import { AppShell } from '@/components/layout/AppShell'
import { budgetApi } from '@/lib/api'

export default function BudgetPage() {
  const { data, isLoading } = useQuery({ queryKey: ['budget'], queryFn: budgetApi.optimization })
  const recs = data?.recommendations ?? []

  return (
    <AppShell>
      <h1 className="text-2xl font-bold text-slate-900 mb-2">Budget Optimizer</h1>
      <p className="text-slate-500 text-sm mb-6">AI-powered budget recommendations (RL agent)</p>
      {isLoading ? <div className="text-slate-400">Loading recommendations…</div> : (
        <>
          <div className="grid grid-cols-3 gap-4 mb-6">
            {[
              ['Total Income', `₹${parseFloat(data?.total_income ?? 0).toLocaleString('en-IN')}`],
              ['Total Allocated', `₹${parseFloat(data?.total_allocated ?? 0).toLocaleString('en-IN')}`],
              ['Total Spend', `₹${parseFloat(data?.total_spend ?? 0).toLocaleString('en-IN')}`],
            ].map(([l, v]) => (
              <div key={l} className="card p-4">
                <p className="text-sm text-slate-500">{l}</p>
                <p className="text-xl font-bold text-slate-900 mt-1">{v}</p>
              </div>
            ))}
          </div>
          {recs.length === 0 ? (
            <div className="card p-8 text-center text-slate-400">Add some transactions to get AI budget recommendations.</div>
          ) : (
            <div className="space-y-4">
              {recs.map((r: any) => (
                <div key={r.category} className="card p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="font-semibold text-slate-800">{r.category}</h3>
                      <p className="text-sm text-slate-500 mt-0.5">{r.insight}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-slate-500">Recommended</p>
                      <p className="text-lg font-bold text-indigo-600">₹{parseFloat(r.recommended_budget).toLocaleString('en-IN')}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 text-sm text-slate-600">
                    <span>Avg spend: ₹{parseFloat(r.current_spend_avg).toLocaleString('en-IN')}</span>
                    <span>·</span>
                    <span>Save opportunity: <span className="text-green-600 font-medium">₹{parseFloat(r.saving_opportunity).toLocaleString('en-IN')}</span></span>
                  </div>
                  {/* Utilisation bar */}
                  <div className="mt-3">
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${Math.min(r.utilisation_pct * 100, 100)}%` }} />
                    </div>
                    <p className="text-xs text-slate-400 mt-1">{(r.utilisation_pct * 100).toFixed(0)}% utilisation</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </AppShell>
  )
}
