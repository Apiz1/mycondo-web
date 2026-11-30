import { useCallback, useEffect, useState } from 'react'
import StatusBadge from '../../components/StatusBadge'
import { ApiError, api } from '../../lib/api'
import { usePolling } from '../../lib/usePolling'
import type { Booking, Paginated } from '../../types'

const FILTERS = ['pending', 'approved', 'rejected', 'cancelled', 'all'] as const
type Filter = (typeof FILTERS)[number]

export default function StaffBookings() {
  const [filter, setFilter] = useState<Filter>('pending')
  const [items, setItems] = useState<Booking[]>([])
  const [page, setPage] = useState(1)
  const [lastPage, setLastPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [rejectingId, setRejectingId] = useState<number | null>(null)
  const [reason, setReason] = useState('')
  const [busyId, setBusyId] = useState<number | null>(null)

  const load = useCallback(async (pageNumber: number, status: Filter, silent = false) => {
    if (!silent) {
      setLoading(true)
      setError(null)
    }
    try {
      const query = `?page=${pageNumber}${status === 'all' ? '' : `&status=${status}`}`
      const result = await api<Paginated<Booking>>(`/bookings${query}`)
      setItems((previous) => (pageNumber === 1 ? result.data : [...previous, ...result.data]))
      setPage(result.meta.current_page)
      setLastPage(result.meta.last_page)
    } catch {
      if (!silent) setError('Could not load bookings.')
    } finally {
      if (!silent) setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load(1, filter)
  }, [filter, load])

  usePolling(() => {
    if (page === 1) void load(1, filter, true)
  })

  async function act(id: number, action: 'approve' | 'reject' | 'cancel') {
    setBusyId(id)
    setError(null)
    try {
      await api(`/bookings/${id}/${action}`, {
        method: 'POST',
        body: action === 'reject' ? { review_note: reason } : undefined,
      })
      setRejectingId(null)
      setReason('')
      await load(1, filter, true)
    } catch (err) {
      if (err instanceof ApiError) setError(err.errors.review_note?.[0] ?? err.message)
      else setError('Something went wrong.')
    } finally {
      setBusyId(null)
    }
  }

  const upcoming = (booking: Booking) => new Date(booking.start_at) > new Date()

  return (
    <section className="mx-auto max-w-5xl">
      <div>
        <p className="text-sm font-medium text-brand-700">Staff workspace</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">Booking requests</h1>
        <p className="mt-2 text-sm text-slate-500">Review facility reservations and manage upcoming bookings.</p>
      </div>

      <div className="mt-6 flex flex-wrap gap-2" aria-label="Filter bookings">
        {FILTERS.map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={filter === value}
            onClick={() => setFilter(value)}
            className={`rounded-lg px-3.5 py-2 text-sm font-medium capitalize transition focus:outline-none focus:ring-4 focus:ring-brand-500/10 ${
              filter === value
                ? 'bg-brand-600 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'
            }`}
          >
            {value}
          </button>
        ))}
      </div>

      {error && (
        <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </p>
      )}

      <ul className="mt-5 space-y-3">
        {items.map((booking) => (
          <li key={booking.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-base font-semibold text-slate-900">{booking.facility?.name || 'Facility booking'}</h2>
                  <StatusBadge status={booking.status} />
                </div>
                <p className="mt-1 text-sm text-slate-500">Requested by {booking.user?.name || 'Resident'}</p>
                <p className="mt-3 text-sm text-slate-700">
                  <time dateTime={booking.start_at}>{new Date(booking.start_at).toLocaleString('en-MY')}</time>
                  {' '}to{' '}
                  {new Date(booking.end_at).toLocaleTimeString('en-MY')}
                </p>
                {booking.purpose && <p className="mt-3 text-sm leading-6 text-slate-500">{booking.purpose}</p>}
                {booking.review_note && (
                  <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">Review note: {booking.review_note}</p>
                )}
              </div>

              <div className="flex shrink-0 flex-wrap gap-2">
                {booking.status === 'pending' && upcoming(booking) && (
                  <>
                    <button
                      type="button"
                      onClick={() => void act(booking.id, 'approve')}
                      disabled={busyId === booking.id}
                      className="rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 focus:outline-none focus:ring-4 focus:ring-brand-500/20 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {busyId === booking.id ? 'Approving…' : 'Approve'}
                    </button>
                    <button
                      type="button"
                      onClick={() => { setRejectingId(booking.id); setReason('') }}
                      disabled={busyId === booking.id}
                      className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
                    >
                      Reject
                    </button>
                  </>
                )}
                {(booking.status === 'pending' || booking.status === 'approved') && upcoming(booking) && (
                  <button
                    type="button"
                    onClick={() => void act(booking.id, 'cancel')}
                    disabled={busyId === booking.id}
                    className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 disabled:opacity-50"
                  >
                    {busyId === booking.id ? 'Working…' : 'Cancel booking'}
                  </button>
                )}
              </div>
            </div>

            {rejectingId === booking.id && (
              <div className="mt-5 border-t border-slate-100 pt-4">
                <label className="block text-sm font-medium text-slate-700">
                  Rejection reason
                  <input
                    value={reason}
                    maxLength={500}
                    placeholder="Explain why this request was rejected"
                    onChange={(event) => setReason(event.target.value)}
                    className="mt-2 w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10"
                  />
                </label>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => void act(booking.id, 'reject')}
                    disabled={!reason.trim() || busyId === booking.id}
                    className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 focus:outline-none focus:ring-4 focus:ring-red-500/15 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {busyId === booking.id ? 'Submitting…' : 'Confirm reject'}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setRejectingId(null); setReason('') }}
                    disabled={busyId === booking.id}
                    className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                  >
                    Keep request
                  </button>
                </div>
              </div>
            )}
          </li>
        ))}

        {!loading && items.length === 0 && !error && (
          <li className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700" aria-hidden="true">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7"><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" strokeLinecap="round" /></svg>
            </div>
            <p className="mt-4 font-medium text-slate-900">No booking requests</p>
            <p className="mt-1 text-sm text-slate-500">There are no bookings in this category.</p>
          </li>
        )}

        {loading && items.length === 0 && (
          <li className="rounded-2xl border border-slate-200 bg-white px-5 py-10 text-center text-sm text-slate-500">Loading bookings…</li>
        )}
      </ul>

      {loading && items.length > 0 && <p className="mt-4 text-center text-sm text-slate-500">Loading…</p>}

      {!loading && page < lastPage && (
        <div className="mt-5 flex justify-center">
          <button
            type="button"
            onClick={() => void load(page + 1, filter)}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 focus:outline-none focus:ring-4 focus:ring-brand-500/10"
          >
            Load more bookings
          </button>
        </div>
      )}
    </section>
  )
}
