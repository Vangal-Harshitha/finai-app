'use client'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { AppShell } from '@/components/layout/AppShell'
import { fraudApi } from '@/lib/api'

const SEV_COLOR: Record<string, string> = {
  low: 'bg-yellow-50 text-yellow-700', medium: 'bg-orange-50 text-orange-700',
  high: 'bg-red-50 text-red-700', critical: 'bg-red-100 text-red-800',
}

export default function FraudPage() {
  const qc = useQueryClient()
  const { data, isLoading } = useQuery({ queryKey: ['fraud-alerts'], queryFn: fraudApi.alerts })
  const resolveMut = useMutation({
    mutationFn: (id: string) => fraudApi.resolve(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['fraud-alerts'] }),
  })

  const alerts = Array.isArray(data) ? data : []
  const open   = alerts.filter((a: any) => a.status === 'open')

  return (
    <AppShell>
      <h1 className="text-2xl font-bold text-slate-900 mb-2">Fraud & Anomaly Alerts</h1>
      <p className="text-slate-500 text-sm mb-6">{open.length} open alert{open.length !== 1 ? 's' : ''}</p>
      {isLoading ? <div className="text-slate-400">Loading alerts…</div> :
        alerts.length === 0 ? (
          <div className="card p-8 text-center">
            <p className="text-4xl mb-3">✅</p>
            <p className="text-slate-600 font-medium">No anomalies detected</p>
            <p className="text-slate-400 text-sm mt-1">Your transactions look normal.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {alerts.map((a: any) => (
              <div key={a.alert_id} className="card p-5">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${SEV_COLOR[a.severity] ?? SEV_COLOR.medium}`}>
                        {a.severity?.toUpperCase()}
                      </span>
                      <span className="text-xs text-slate-400">{a.alert_type}</span>
                      {a.status !== 'open' && (
                        <span className="text-xs bg-green-50 text-green-600 px-2 py-0.5 rounded-full">{a.status}</span>
                      )}
                    </div>
                    <p className="text-slate-700 text-sm">{a.description}</p>
                    {a.txn_amount && (
                      <p className="text-slate-500 text-xs mt-1">
                        ₹{parseFloat(a.txn_amount).toLocaleString('en-IN')} · {a.txn_merchant} · {a.txn_date}
                      </p>
                    )}
                    <p className="text-slate-400 text-xs mt-1">Score: {parseFloat(a.anomaly_score ?? 0).toFixed(3)}</p>
                  </div>
                  {a.status === 'open' && (
                    <button onClick={() => resolveMut.mutate(a.alert_id)}
                      disabled={resolveMut.isPending}
                      className="ml-4 text-sm text-indigo-600 hover:text-indigo-800 font-medium whitespace-nowrap">
                      Mark Resolved
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )
      }
    </AppShell>
  )
}
