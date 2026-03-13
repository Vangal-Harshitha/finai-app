'use client'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { AppShell } from '@/components/layout/AppShell'
import { goalsApi, apiError } from '@/lib/api'

export default function GoalsPage() {
  const qc = useQueryClient()
  const [showAdd, setShowAdd] = useState(false)
  const [form, setForm] = useState({ goal_name: '', goal_category: 'custom', target_amount: '', current_savings: '0', deadline_months: '12', priority: 'medium', notes: '' })
  const { data, isLoading } = useQuery({ queryKey: ['goals'], queryFn: () => goalsApi.list() })
  const addMut = useMutation({
    mutationFn: () => goalsApi.create({ ...form, target_amount: parseFloat(form.target_amount), current_savings: parseFloat(form.current_savings), deadline_months: parseInt(form.deadline_months) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['goals'] }); setShowAdd(false) },
  })
  const delMut = useMutation({ mutationFn: (id: string) => goalsApi.delete(id), onSuccess: () => qc.invalidateQueries({ queryKey: ['goals'] }) })
  const goals  = data?.items ?? []
  const update = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))

  return (
    <AppShell>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Financial Goals</h1>
          <p className="text-slate-500 text-sm">{goals.length} active goals</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="btn-primary">+ New Goal</button>
      </div>

      {showAdd && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="card w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">New Goal</h2>
              <button onClick={() => setShowAdd(false)} className="text-slate-400">✕</button>
            </div>
            <div className="space-y-3">
              {([['Goal Name', 'goal_name', 'text', 'Buy a car…'], ['Target Amount (₹)', 'target_amount', 'number', '500000'], ['Current Savings (₹)', 'current_savings', 'number', '0'], ['Deadline (months)', 'deadline_months', 'number', '24']] as [string,string,string,string][]).map(([l, k, t, ph]) => (
                <div key={k}>
                  <label className="block text-sm font-medium text-slate-700 mb-1">{l}</label>
                  <input type={t} value={(form as any)[k]} onChange={e => update(k, e.target.value)} placeholder={ph} className="input text-sm" />
                </div>
              ))}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Priority</label>
                <select value={form.priority} onChange={e => update('priority', e.target.value)} className="input text-sm">
                  {['high', 'medium', 'low'].map(p => <option key={p}>{p}</option>)}
                </select>
              </div>
              <div className="flex gap-2 pt-2">
                <button onClick={() => addMut.mutate()} disabled={!form.goal_name || !form.target_amount || addMut.isPending} className="btn-primary flex-1">
                  {addMut.isPending ? 'Saving…' : 'Create Goal'}
                </button>
                <button onClick={() => setShowAdd(false)} className="btn-secondary flex-1">Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {isLoading ? <div className="text-slate-400">Loading goals…</div> :
        goals.length === 0 ? (
          <div className="card p-8 text-center text-slate-400">No goals yet. Create your first financial goal!</div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {goals.map((g: any) => {
              const pct = Math.min(100, (parseFloat(g.current_savings) / parseFloat(g.target_amount)) * 100)
              return (
                <div key={g.goal_id} className="card p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="font-semibold text-slate-800">{g.goal_name}</h3>
                      <p className="text-xs text-slate-400 capitalize">{g.priority} priority · {g.deadline_months}mo</p>
                    </div>
                    <button onClick={() => delMut.mutate(g.goal_id)} className="text-slate-300 hover:text-red-400 text-xs">✕</button>
                  </div>
                  <div className="mb-3">
                    <div className="flex justify-between text-sm text-slate-600 mb-1">
                      <span>₹{parseFloat(g.current_savings).toLocaleString('en-IN')}</span>
                      <span>₹{parseFloat(g.target_amount).toLocaleString('en-IN')}</span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-indigo-500 rounded-full transition-all" style={{ width: `${pct}%` }} />
                    </div>
                    <p className="text-xs text-slate-400 mt-1">{pct.toFixed(1)}% complete</p>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${g.status === 'completed' ? 'bg-green-50 text-green-700' : 'bg-blue-50 text-blue-700'}`}>{g.status}</span>
                </div>
              )
            })}
          </div>
        )
      }
    </AppShell>
  )
}
