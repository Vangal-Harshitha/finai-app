'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { AppShell } from '@/components/layout/AppShell'
import { authApi, apiError } from '@/lib/api'

export default function ProfilePage() {
  const router  = useRouter()
  const [user, setUser]     = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    authApi.me().then(setUser).catch(() => router.push('/auth/login')).finally(() => setLoading(false))
  }, [router])

  if (loading) return <AppShell><div className="text-slate-400">Loading profile…</div></AppShell>

  return (
    <AppShell>
      <h1 className="text-2xl font-bold text-slate-900 mb-6">Profile</h1>
      {user && (
        <div className="card p-6 max-w-md">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center text-2xl font-bold text-indigo-600">
              {user.full_name?.[0] ?? user.email[0].toUpperCase()}
            </div>
            <div>
              <p className="font-semibold text-slate-800">{user.full_name ?? 'User'}</p>
              <p className="text-slate-500 text-sm">{user.email}</p>
            </div>
          </div>
          <div className="space-y-3">
            {[
              ['City', user.city],
              ['Monthly Income', user.monthly_income ? `₹${parseFloat(user.monthly_income).toLocaleString('en-IN')}` : null],
              ['Occupation', user.occupation_segment?.replace(/_/g, ' ')],
              ['Risk Appetite', user.risk_appetite],
              ['Account Status', user.is_active ? 'Active' : 'Inactive'],
            ].filter(([, v]) => v).map(([l, v]) => (
              <div key={l} className="flex justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500 text-sm">{l}</span>
                <span className="text-slate-800 text-sm font-medium capitalize">{String(v)}</span>
              </div>
            ))}
          </div>
          <button onClick={() => { authApi.logout(); router.push('/auth/login') }}
            className="mt-6 w-full btn-secondary text-red-600 hover:bg-red-50">Sign Out</button>
        </div>
      )}
    </AppShell>
  )
}
