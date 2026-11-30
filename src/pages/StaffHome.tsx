import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/auth-context'
import { api } from '../lib/api'
import { usePolling } from '../lib/usePolling'
import type { Paginated } from '../types'

interface Counts {
  pendingPayments: number | null
  pendingBookings: number | null
  openComplaints: number | null
  visitorsToday: number | null
}

const total = async (path: string): Promise<number | null> => {
  try {
    return (await api<Paginated<unknown>>(path)).meta.total
  } catch {
    return null
  }
}

const cards = [
  {
    key: 'pendingPayments' as const,
    label: 'Payments to review',
    detail: 'Pending payment submissions',
    to: '/manage/payments',
    icon: <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 10h18m-13 5h3" strokeLinecap="round" /></svg>,
  },
  {
    key: 'pendingBookings' as const,
    label: 'Booking requests',
    detail: 'Waiting for a decision',
    to: '/manage/bookings',
    icon: <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7"><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" strokeLinecap="round" /></svg>,
  },
  {
    key: 'openComplaints' as const,
    label: 'Open complaints',
    detail: 'Issues needing attention',
    to: '/complaints',
    icon: <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M5 4h14v13H8l-3 3V4Z" strokeLinejoin="round" /><path d="M9 9h6m-6 4h4" strokeLinecap="round" /></svg>,
  },
  {
    key: 'visitorsToday' as const,
    label: 'Visitors today',
    detail: 'Visitor passes for today',
    to: '/visitors',
    icon: <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7"><circle cx="9" cy="8" r="3" /><path d="M3.5 20v-1.5a5.5 5.5 0 0 1 11 0V20M16 5.5a3 3 0 0 1 0 5.8M17 14a4 4 0 0 1 3.5 4v2" strokeLinecap="round" /></svg>,
  },
]

export default function StaffHome() {
  const { user } = useAuth()
  const [counts, setCounts] = useState<Counts | null>(null)

  const load = useCallback(async () => {
    const today = new Date().toLocaleDateString('en-CA')
    const [pendingPayments, pendingBookings, openComplaints, visitorsToday] = await Promise.all([
      total('/payments?status=pending'),
      total('/bookings?status=pending'),
      total('/complaints?status=open'),
      total(`/visitors?date=${today}`),
    ])
    setCounts({ pendingPayments, pendingBookings, openComplaints, visitorsToday })
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  usePolling(load)

  const firstName = user?.name?.trim().split(/\s+/)[0]

  if (!counts) {
    return (
      <section className="mx-auto max-w-5xl" aria-label="Loading staff dashboard">
        <div className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-white" />
        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((item) => <div key={item} className="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white" />)}
        </div>
      </section>
    )
  }

  return (
    <section className="mx-auto max-w-5xl space-y-6">
      <header className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <p className="text-sm font-medium text-brand-700">Staff workspace</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
          Hello{firstName ? `, ${firstName}` : ''}.
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Signed in as <span className="capitalize">{user?.role}</span>. Here’s what needs your attention.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <Link
            key={card.key}
            to={card.to}
            className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md focus:outline-none focus:ring-4 focus:ring-brand-500/10 sm:p-6"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700" aria-hidden="true">
              {card.icon}
            </div>
            <h2 className="mt-4 text-sm font-medium text-slate-500">{card.label}</h2>
            <p className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">
              {counts[card.key] ?? '–'}
            </p>
            <p className="mt-2 text-sm text-slate-500">{card.detail}</p>
            <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 group-hover:text-brand-800">
              Review
              <svg viewBox="0 0 20 20" className="h-4 w-4 transition group-hover:translate-x-0.5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M4 10h12m-5-5 5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          </Link>
        ))}
      </div>
    </section>
  )
}
