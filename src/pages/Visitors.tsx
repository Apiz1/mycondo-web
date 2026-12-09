import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import StatusBadge from '../components/StatusBadge'
import { ApiError, api } from '../lib/api'
import { formatDate } from '../lib/format'
import { usePolling } from '../lib/usePolling'
import type { Paginated, Visitor, Wrapped } from '../types'
import { QRCodeSVG } from 'qrcode.react'

const FILTERS = ['all', 'pending', 'checked_in', 'checked_out', 'cancelled'] as const
type Filter = (typeof FILTERS)[number]

export default function Visitors() {
  const [filter, setFilter] = useState<Filter>('all')
  const [items, setItems] = useState<Visitor[]>([])
  const [page, setPage] = useState(1)
  const [lastPage, setLastPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState<number | null>(null)
  const [visitorToCancel, setVisitorToCancel] = useState<Visitor | null>(null)
  const [qrId, setQrId] = useState<number | null>(null)

  const load = useCallback(async (pageNumber: number, status: Filter, silent = false) => {
    if (!silent) {
      setLoading(true)
      setError(null)
    }
    try {
      const query = `?page=${pageNumber}${status === 'all' ? '' : `&status=${status}`}`
      const result = await api<Paginated<Visitor>>(`/visitors${query}`)
      setItems((previous) => (pageNumber === 1 ? result.data : [...previous, ...result.data]))
      setPage(result.meta.current_page)
      setLastPage(result.meta.last_page)
    } catch {
      if (!silent) setError('Could not load visitor passes.')
    } finally {
      if (!silent) setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load(1, filter)
  }, [filter, load])

  // Picks up the moment security checks a visitor in.
  usePolling(() => {
    if (page === 1) void load(1, filter, true)
  })

  async function cancel(id: number) {
    try {
      const result = await api<Wrapped<Visitor>>(`/visitors/${id}/cancel`, { method: 'POST' })
      setItems((previous) => previous.map((visitor) => (visitor.id === id ? result.data : visitor)))
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not cancel the pass.')
    }
  }

  async function copy(visitor: Visitor) {
    if (!visitor.code) return
    try {
      await navigator.clipboard.writeText(visitor.code)
      setCopied(visitor.id)
      window.setTimeout(() => setCopied(null), 2000)
    } catch {
      // Clipboard can be blocked; the code remains visible to copy by hand.
    }
  }

  return (
    <section className="mx-auto max-w-5xl">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-medium text-brand-700">Security</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">Visitor passes</h1>
          <p className="mt-2 text-sm text-slate-500">Create a pass and share the entry code with your visitor.</p>
        </div>
        <Link
          to="/visitors/new"
          className="inline-flex w-fit items-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 focus:outline-none focus:ring-4 focus:ring-brand-500/20"
        >
          <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M10 4v12M4 10h12" strokeLinecap="round" />
          </svg>
          New pass
        </Link>
      </div>

      <div className="mt-6 flex flex-wrap gap-2" aria-label="Filter visitor passes">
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
            {value.replace('_', ' ')}
          </button>
        ))}
      </div>

      {error && (
        <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </p>
      )}

      <ul className="mt-5 space-y-3">
        {items.map((visitor) => (
          <li key={visitor.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-base font-semibold text-slate-900">{visitor.name}</h2>
                  {visitor.expired ? (
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">Expired</span>
                  ) : (
                    <StatusBadge status={visitor.status} />
                  )}
                </div>
                <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm text-slate-500">
                  {visitor.vehicle_plate && <span>Vehicle {visitor.vehicle_plate}</span>}
                  <span>{formatDate(visitor.visit_date)}</span>
                  {visitor.unit?.label && <span>Unit {visitor.unit.label}</span>}
                </div>
                {(visitor.checked_in_at || visitor.checked_out_at) && (
                  <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-500">
                    {visitor.checked_in_at && <p>Checked in {new Date(visitor.checked_in_at).toLocaleString('en-MY')}</p>}
                    {visitor.checked_out_at && <p>Checked out {new Date(visitor.checked_out_at).toLocaleString('en-MY')}</p>}
                  </div>
                )}
              </div>

              {visitor.status === 'pending' && (
                <button
                  type="button"
                  onClick={() => setVisitorToCancel(visitor)}
                  className="w-fit rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700 focus:outline-none focus:ring-4 focus:ring-red-500/10"
                >
                  Cancel pass
                </button>
              )}
            </div>

            {((visitor.status === 'pending' && !visitor.expired) || visitor.status === 'checked_in') && visitor.code && (
              <div className="mt-5 rounded-xl border border-dashed border-brand-200 bg-brand-50/60 p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                      {visitor.status === 'checked_in' ? 'Check-out code' : 'Visitor pass code'}
                    </p>
                    <p className="mt-1 font-mono text-xl font-semibold tracking-[0.16em] text-slate-900">{visitor.code}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setQrId(qrId === visitor.id ? null : visitor.id)}
                      className="inline-flex w-fit items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-4 focus:ring-brand-500/10"
                    >
                      {qrId === visitor.id ? 'Hide QR' : 'Show QR'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void copy(visitor)}
                      className="inline-flex w-fit items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-4 focus:ring-brand-500/10"
                    >
                      {copied === visitor.id ? (
                        <>
                          <svg viewBox="0 0 20 20" className="h-4 w-4 text-emerald-600" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m4 10 4 4 8-8" strokeLinecap="round" strokeLinejoin="round" /></svg>
                          Copied
                        </>
                      ) : 'Copy code'}
                    </button>
                  </div>
                </div>
                {qrId === visitor.id && (
                  <div className="mt-4 flex justify-center">
                    <div className="rounded-xl bg-white p-4">
                      <QRCodeSVG value={visitor.code} size={176} />
                    </div>
                  </div>
                )}
              </div>
            )}
          </li>
        ))}

        {!loading && items.length === 0 && !error && (
          <li className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700" aria-hidden="true">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7">
                <circle cx="9" cy="8" r="3" />
                <path d="M3.5 20v-1.5a5.5 5.5 0 0 1 11 0V20M16 5.5a3 3 0 0 1 0 5.8M17 14a4 4 0 0 1 3.5 4v2" strokeLinecap="round" />
              </svg>
            </div>
            <p className="mt-4 font-medium text-slate-900">No visitor passes</p>
            <p className="mt-1 text-sm text-slate-500">Passes you create will appear here.</p>
            {filter === 'all' && (
              <Link to="/visitors/new" className="mt-4 inline-flex text-sm font-semibold text-brand-700 hover:text-brand-800">Create a visitor pass</Link>
            )}
          </li>
        )}

        {loading && items.length === 0 && (
          <li className="rounded-2xl border border-slate-200 bg-white px-5 py-10 text-center text-sm text-slate-500">Loading visitor passes…</li>
        )}
      </ul>

      {visitorToCancel && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 px-4 py-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setVisitorToCancel(null)
          }}
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="cancel-pass-title"
            aria-describedby="cancel-pass-description"
            className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
          >
            <h2 id="cancel-pass-title" className="text-lg font-semibold tracking-tight text-slate-900">
              Cancel this visitor pass?
            </h2>
            <p id="cancel-pass-description" className="mt-2 text-sm leading-6 text-slate-500">
              Are you sure you want to cancel the pass for {visitorToCancel.name}?
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                autoFocus
                onClick={() => setVisitorToCancel(null)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-4 focus:ring-brand-500/10"
              >
                Keep pass
              </button>
              <button
                type="button"
                onClick={() => {
                  const visitor = visitorToCancel
                  setVisitorToCancel(null)
                  void cancel(visitor.id)
                }}
                className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 focus:outline-none focus:ring-4 focus:ring-red-500/20"
              >
                Yes, cancel pass
              </button>
            </div>
          </section>
        </div>
      )}
      {loading && items.length > 0 && <p className="mt-4 text-center text-sm text-slate-500">Loading…</p>}

      {!loading && page < lastPage && (
        <div className="mt-5 flex justify-center">
          <button
            type="button"
            onClick={() => void load(page + 1, filter)}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 focus:outline-none focus:ring-4 focus:ring-brand-500/10"
          >
            Load more passes
          </button>
        </div>
      )}
    </section>
  )
}

