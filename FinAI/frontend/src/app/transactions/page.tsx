'use client'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { AppShell } from '@/components/layout/AppShell'
import { txApi, apiError } from '@/lib/api'

const PAYMENT_METHODS = ['UPI', 'Credit Card', 'Debit Card', 'Net Banking', 'Cash', 'Wallet', 'Other']

export default function TransactionsPage() {
  const qc = useQueryClient()
  const [showAdd, setShowAdd] = useState(false)
  const [page, setPage]       = useState(1)
  const [form, setForm] = useState({
    merchant: '', amount: '', date: new Date().toISOString().slice(0, 10),
    payment_method: 'UPI', notes: '', currency: 'INR', source: 'manual',
  })

  const { data, isLoading } = useQuery({
    queryKey: ['transactions', page],
    queryFn: () => txApi.list({ page, limit: 20 }),
  })

  const addMut = useMutation({
    mutationFn: () => txApi.create({ ...form, amount: parseFloat(form.amount) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['transactions'] })
      qc.invalidateQueries({ queryKey: ['dashboard-stats'] })
      setShowAdd(false)
      setForm({ merchant: '', amount: '', date: new Date().toISOString().slice(0, 10), payment_method: 'UPI', notes: '', currency: 'INR', source: 'manual' })
    },
  })

  const delMut = useMutation({
    mutationFn: (id: string) => txApi.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['transactions'] }),
  })

  const update = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))
  const txns   = data?.items ?? []
  const total  = data?.total ?? 0
  const pages  = data?.pages ?? 1

  return (
    <AppShell>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Transactions</h1>
          <p className="text-slate-500 text-sm mt-0.5">{total} total records</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="btn-primary">+ Add Transaction</button>
      </div>

      {/* Add Modal */}
      {showAdd && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="card w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">Add Transaction</h2>
              <button onClick={() => setShowAdd(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>
            <div className="space-y-3">
              {([
                ['Merchant', 'merchant', 'text', 'Swiggy, Amazon…'],
                ['Amount (₹)', 'amount', 'number', '500'],
                ['Date', 'date', 'date', ''],
                ['Notes', 'notes', 'text', 'Optional'],
              ] as [string, string, string, string][]).map(([label, key, type, ph]) => (
                <div key={key}>
                  <label className="block text-sm font-medium text-slate-700 mb-1">{label}</label>
                  <input type={type} value={(form as any)[key]} onChange={e => update(key, e.target.value)}
                    placeholder={ph} className="input text-sm" />
                </div>
              ))}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Payment Method</label>
                <select value={form.payment_method} onChange={e => update('payment_method', e.target.value)} className="input text-sm">
                  {PAYMENT_METHODS.map(m => <option key={m}>{m}</option>)}
                </select>
              </div>
              {addMut.error && <p className="text-red-500 text-sm">{apiError(addMut.error)}</p>}
              <div className="flex gap-2 pt-2">
                <button onClick={() => addMut.mutate()} disabled={!form.merchant || !form.amount || addMut.isPending}
                  className="btn-primary flex-1">{addMut.isPending ? 'Saving…' : 'Save'}</button>
                <button onClick={() => setShowAdd(false)} className="btn-secondary flex-1">Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                {['Date', 'Merchant', 'Category', 'Amount', 'Method', 'Anomaly', ''].map(h => (
                  <th key={h} className="text-left px-4 py-3 font-medium text-slate-600">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={7} className="text-center py-12 text-slate-400">Loading…</td></tr>
              ) : txns.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-12 text-slate-400">No transactions yet. Add one above!</td></tr>
              ) : txns.map((t: any) => (
                <tr key={t.transaction_id} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="px-4 py-3 text-slate-500">{t.date}</td>
                  <td className="px-4 py-3 font-medium text-slate-800">{t.merchant}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded-full text-xs font-medium">
                      {t.ai_category ?? '—'}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-semibold text-slate-900">₹{parseFloat(t.amount).toLocaleString('en-IN')}</td>
                  <td className="px-4 py-3 text-slate-500">{t.payment_method}</td>
                  <td className="px-4 py-3">
                    {t.is_anomaly && <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-full font-medium">⚠️ Alert</span>}
                  </td>
                  <td className="px-4 py-3">
                    <button onClick={() => delMut.mutate(t.transaction_id)}
                      className="text-slate-400 hover:text-red-500 transition-colors text-xs">Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100">
            <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="btn-secondary text-sm disabled:opacity-40">← Prev</button>
            <span className="text-sm text-slate-500">Page {page} of {pages}</span>
            <button disabled={page === pages} onClick={() => setPage(p => p + 1)} className="btn-secondary text-sm disabled:opacity-40">Next →</button>
          </div>
        )}
      </div>
    </AppShell>
  )
}
