import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../auth/auth-context'
import StatusBadge from '../components/StatusBadge'
import { api } from '../lib/api'
import { formatDate, money } from '../lib/format'
import { timeAgo } from '../lib/time'
import { usePolling } from '../lib/usePolling'
import type { AppNotification, Booking, Invoice, Paginated } from '../types'
import StaffHome from './StaffHome'


interface Dashboard {
  dueCount: number | null
  dueAmount: number | null
  nextDueDate: string | null
  nextBooking: Booking | null | undefined
  openComplaints: number | null
  passesToday: number | null
  notifications: AppNotification[] | null
}

const value = <T,>(result: PromiseSettledResult<T>): T | null =>
  result.status === 'fulfilled' ? result.value : null

function ArrowLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 transition hover:text-brand-800">
      {children}
      <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path d="M4 10h12m-5-5 5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </Link>
  )
}

function SummaryCard({
  label,
  value,
  detail,
  to,
  icon,
}: {
  label: string
  value: ReactNode
  detail: ReactNode
  to: string
  icon: ReactNode
}) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700" aria-hidden="true">{icon}</div>
      <h2 className="mt-4 text-sm font-medium text-slate-500">{label}</h2>
      <div className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">{value}</div>
      <div className="mt-2 min-h-5 text-sm text-slate-500">{detail}</div>
      <div className="mt-4"><ArrowLink to={to}>View details</ArrowLink></div>
    </article>
  )
}

function ResidentHome() {
  const { user } = useAuth()
  const [data, setData] = useState<Dashboard | null>(null)

  const load = useCallback(async () => {
    const today = new Date().toLocaleDateString('en-CA')

    const [unpaid, overdue, bookings, complaints, visitors, notifications] = await Promise.allSettled([
      api<Paginated<Invoice>>('/invoices?status=unpaid'),
      api<Paginated<Invoice>>('/invoices?status=overdue'),
      api<Paginated<Booking>>('/bookings'),
      api<Paginated<{ id: number }>>('/complaints?status=open'),
      api<Paginated<{ id: number }>>(`/visitors?status=pending&date=${today}`),
      api<Paginated<AppNotification>>('/notifications?unread=1'),
    ])

    const unpaidPage = value(unpaid)
    const overduePage = value(overdue)
    const unpaidAndOverdue = [...(unpaidPage?.data ?? []), ...(overduePage?.data ?? [])]
    const bookingsPage = value(bookings)

    setData({
      dueCount: unpaidPage && overduePage ? unpaidPage.meta.total + overduePage.meta.total : null,
      dueAmount: unpaidPage && overduePage ? unpaidAndOverdue.reduce((sum, invoice) => sum + Number(invoice.amount), 0) : null,
      nextDueDate: unpaidAndOverdue.map((invoice) => invoice.due_date).sort()[0] ?? null,
      nextBooking: bookingsPage
        ? (bookingsPage.data
            .filter((booking) => (booking.status === 'pending' || booking.status === 'approved') && new Date(booking.start_at) > new Date())
            .sort((a, b) => a.start_at.localeCompare(b.start_at))[0] ?? null)
        : undefined,
      openComplaints: value(complaints)?.meta.total ?? null,
      passesToday: value(visitors)?.meta.total ?? null,
      notifications: value(notifications)?.data.slice(0, 5) ?? null,
    })
  }, [])

  const isResident = user?.role === 'resident'

  useEffect(() => {
    if (isResident) void load()
  }, [isResident, load])

  usePolling(() => {
    if (isResident) void load()
  })

  if (!isResident) {
    return (
      <section className="mx-auto max-w-5xl">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <p className="text-sm font-medium text-brand-700">MyCondo</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">Hello, {user?.name}</h1>
          <p className="mt-2 text-sm text-slate-500">Signed in as {user?.role}.</p>
          <div className="mt-5"><ArrowLink to="/notifications">View notifications</ArrowLink></div>
        </div>
      </section>
    )
  }

  if (!data) {
    return (
      <section className="mx-auto max-w-5xl">
        <div className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-white" aria-label="Loading dashboard" />
        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((item) => <div key={item} className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white" />)}
        </div>
      </section>
    )
  }

  const greetingName = user?.name?.trim().split(/\s+/)[0]

  return (
    <section className="mx-auto max-w-5xl space-y-6">
      <header className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <p className="text-sm font-medium text-brand-700">Resident portal</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
          Hello{greetingName ? `, ${greetingName}` : ''}.
        </h1>
        <p className="mt-2 text-sm text-slate-500">Here’s what’s happening with your home and community.</p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label="Amount due"
          value={data.dueAmount === null ? '—' : data.dueCount === 0 ? 'All paid up' : money(data.dueAmount)}
          detail={data.dueAmount === null
            ? 'Could not load invoices.'
            : data.dueCount === 0
              ? 'No outstanding invoices.'
              : <>{data.dueCount} invoice{data.dueCount === 1 ? '' : 's'}{data.nextDueDate && <> · Due {formatDate(data.nextDueDate)}</>}</>}
          to="/invoices"
          icon={<svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7"><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M8 8h8M8 12h3m-3 4h8" strokeLinecap="round" /></svg>}
        />

        <SummaryCard
          label="Open complaints"
          value={data.openComplaints ?? '—'}
          detail={data.openComplaints === null ? 'Could not load complaints.' : 'Issues awaiting attention.'}
          to="/complaints"
          icon={<svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M5 4h14v13H8l-3 3V4Z" strokeLinejoin="round" /><path d="M9 9h6m-6 4h4" strokeLinecap="round" /></svg>}
        />

        <SummaryCard
          label="Visitor passes today"
          value={data.passesToday ?? '—'}
          detail={data.passesToday === null ? 'Could not load visitor passes.' : 'Pending passes for today.'}
          to="/visitors"
          icon={<svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7"><circle cx="9" cy="8" r="3" /><path d="M3.5 20v-1.5a5.5 5.5 0 0 1 11 0V20M16 5.5a3 3 0 0 1 0 5.8M17 14a4 4 0 0 1 3.5 4v2" strokeLinecap="round" /></svg>}
        />

        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700" aria-hidden="true">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7"><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" strokeLinecap="round" /></svg>
          </div>
          <h2 className="mt-4 text-sm font-medium text-slate-500">Next booking</h2>
          <div className="mt-1 min-h-8 text-lg font-semibold text-slate-900">
            {data.nextBooking === undefined ? 'Unavailable' : data.nextBooking === null ? 'Nothing scheduled' : data.nextBooking.facility?.name || 'Facility booking'}
          </div>
          <div className="mt-2 min-h-5 text-sm text-slate-500">
            {data.nextBooking === undefined
              ? 'Could not load bookings.'
              : data.nextBooking === null
                ? 'No upcoming bookings.'
                : new Date(data.nextBooking.start_at).toLocaleString('en-MY')}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <ArrowLink to="/bookings">My bookings</ArrowLink>
            {data.nextBooking && data.nextBooking !== undefined && <StatusBadge status={data.nextBooking.status} />}
          </div>
        </article>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm" aria-labelledby="latest-notifications-heading">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
          <div>
            <h2 id="latest-notifications-heading" className="font-semibold text-slate-900">Latest notifications</h2>
            <p className="mt-1 text-sm text-slate-500">Unread updates from your community.</p>
          </div>
          <ArrowLink to="/notifications">All notifications</ArrowLink>
        </div>

        {data.notifications === null ? (
          <p className="px-5 py-8 text-sm text-slate-500 sm:px-6">Could not load notifications.</p>
        ) : data.notifications.length === 0 ? (
          <p className="px-5 py-8 text-sm text-slate-500 sm:px-6">You’re all caught up.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {data.notifications.map((notification) => (
              <li key={notification.id} className="px-5 py-4 sm:px-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900">{notification.title}</p>
                    <p className="mt-1 text-sm leading-6 text-slate-600">{notification.message}</p>
                  </div>
                  <time dateTime={notification.created_at} className="shrink-0 pt-0.5 text-xs text-slate-400">
                    {timeAgo(notification.created_at)}
                  </time>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </section>
  )
}

export default function Home() {
  const { user } = useAuth()

  if (user?.role === 'resident') return <ResidentHome />
  if (user?.role === 'committee' || user?.role === 'admin') return <StaffHome />
  if (user?.role === 'security') return <Navigate to="/gate" replace />

  return (
    <section className="mx-auto max-w-5xl">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-50 text-lg font-semibold text-brand-700" aria-hidden="true">
            {user?.name?.trim().charAt(0).toUpperCase() || 'M'}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-brand-700">MyCondo</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
              Hello{user?.name ? `, ${user.name}` : ''}.
            </h1>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Your account is signed in{user?.role ? ` as ${user.role}` : ''}.
            </p>
            <div className="mt-5"><ArrowLink to="/notifications">View notifications</ArrowLink></div>
          </div>
        </div>
      </div>
    </section>
  )
}

