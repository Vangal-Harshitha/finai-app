'use client'
import { useState, useRef } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AppShell } from '@/components/layout/AppShell'
import { receiptsApi, apiError } from '@/lib/api'

export default function ReceiptsPage() {
  const qc   = useQueryClient()
  const ref  = useRef<HTMLInputElement>(null)
  const [result, setResult] = useState<any>(null)
  const { data } = useQuery({ queryKey: ['receipts'], queryFn: () => receiptsApi.history() })

  const uploadMut = useMutation({
    mutationFn: (file: File) => receiptsApi.upload(file),
    onSuccess: (d) => { setResult(d); qc.invalidateQueries({ queryKey: ['receipts'] }) },
  })

  return (
    <AppShell>
      <h1 className="text-2xl font-bold text-slate-900 mb-2">Receipt OCR</h1>
      <p className="text-slate-500 text-sm mb-6">Upload receipts to auto-extract transaction data</p>

      <div className="card p-8 text-center mb-6 border-2 border-dashed border-slate-200 hover:border-indigo-300 transition-colors cursor-pointer"
        onClick={() => ref.current?.click()}>
        <input ref={ref} type="file" accept="image/*,.pdf" className="hidden"
          onChange={e => e.target.files?.[0] && uploadMut.mutate(e.target.files[0])} />
        <p className="text-4xl mb-3">{uploadMut.isPending ? '⏳' : '📸'}</p>
        <p className="font-medium text-slate-700">{uploadMut.isPending ? 'Processing…' : 'Click to upload receipt'}</p>
        <p className="text-slate-400 text-sm mt-1">JPG, PNG or PDF · Max 10MB</p>
      </div>

      {uploadMut.error && <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 mb-4 text-sm">{apiError(uploadMut.error)}</div>}

      {result && (
        <div className="card p-5 mb-6 bg-green-50 border-green-200">
          <h3 className="font-semibold text-green-800 mb-2">✅ Receipt Parsed</h3>
          {result.parsed_receipt && Object.entries(result.parsed_receipt).map(([k, v]: any) => (
            v?.value && <p key={k} className="text-sm text-green-700"><span className="font-medium capitalize">{k}:</span> {v.value} ({(v.confidence * 100).toFixed(0)}% conf)</p>
          ))}
        </div>
      )}

      <h2 className="font-semibold text-slate-800 mb-3">Upload History</h2>
      {(data?.items ?? []).length === 0 ? (
        <div className="card p-6 text-center text-slate-400">No receipts uploaded yet.</div>
      ) : (
        <div className="space-y-3">
          {(data?.items ?? []).map((r: any) => (
            <div key={r.receipt_id} className="card p-4 flex items-center justify-between">
              <div>
                <p className="font-medium text-slate-700">{r.merchant ?? 'Unknown merchant'}</p>
                <p className="text-sm text-slate-400">{r.date ?? '—'} · {r.parse_status}</p>
              </div>
              {r.total_amount && <p className="font-semibold text-slate-800">₹{parseFloat(r.total_amount).toLocaleString('en-IN')}</p>}
            </div>
          ))}
        </div>
      )}
    </AppShell>
  )
}
