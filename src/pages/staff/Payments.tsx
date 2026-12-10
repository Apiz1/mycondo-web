import { useCallback, useEffect, useState } from 'react'
import StatusBadge from '../../components/StatusBadge'
import { ApiError, api, apiBlob } from '../../lib/api'
import { formatPeriod, money } from '../../lib/format'
import { usePolling } from '../../lib/usePolling'
import type { Paginated, Payment } from '../../types'

const FILTERS = ['pending', 'approved', 'rejected', 'cancelled', 'all'] as const
type Filter = (typeof FILTERS)[number]

export default function StaffPayments() {
  const [filter, setFilter] = useState<Filter>('pending')
  const [items, setItems] = useState<Payment[]>([])
  const [page, setPage] = useState(1)
  const [lastPage, setLastPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [rejectingId, setRejectingId] = useState<number | null>(null)
  const [reason, setReason] = useState('')
  const [confirmAction, setConfirmAction] = useState<{ id: number; action: 'approve' | 'reject' } | null>(null)
  const [busyId, setBusyId] = useState<number | null>(null)
  const [proof, setProof] = useState<{ id: number; url: string } | null>(null)

  const load = useCallback(async (pageNumber: number, status: Filter, silent = false) => {
    if (!silent) {
      setLoading(true)
      setError(null)
    }
    try {
      const query = `?page=${pageNumber}${status === 'all' ? '' : `&status=${status}`}`
      const result = await api<Paginated<Payment>>(`/payments${query}`)
      setItems((previous) => (pageNumber === 1 ? result.data : [...previous, ...result.data]))
      setPage(result.meta.current_page)
      setLastPage(result.meta.last_page)
    } catch {
      if (!silent) setError('Could not load payments.')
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

  async function act(id: number, action: 'approve' | 'reject') {
    setBusyId(id)
    setError(null)
    try {
      await api(`/payments/${id}/${action}`, {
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

  async function viewProof(id: number) {
    try {
      const blob = await apiBlob(`/payments/${id}/proof`)
      setProof({ id, url: URL.createObjectURL(blob) })
    } catch {
      setError('Could not load the proof.')
    }
  }

  useEffect(() => {
    if (!proof) return
    return () => URL.revokeObjectURL(proof.url)
  }, [proof])

  function closeProof() {
    setProof(null)
  }

  return (
    <section className="mx-auto max-w-5xl">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-medium text-brand-700">Staff workspace</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">Payments</h1>
          <p className="mt-2 text-sm text-slate-500">Review payment submissions from residents.</p>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-2" aria-label="Filter payments">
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
        {items.map((payment) => (
          <li key={payment.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-base font-semibold text-slate-900">{payment.payer?.name || 'Resident'}</h2>
                  <StatusBadge status={payment.status} />
                </div>
                <p className="mt-1 text-sm text-slate-500">Unit {payment.invoice?.unit?.label || '—'}</p>
                <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-sm text-slate-600">
                  {payment.invoice && <span>{formatPeriod(payment.invoice.period)}</span>}
                  <span>{payment.method === 'transfer' ? 'Bank transfer' : 'Online payment'}</span>
                </div>
                <p className="mt-1 text-xs text-slate-400">Submitted {new Date(payment.submitted_at).toLocaleString('en-MY')}</p>
                {payment.note && <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">Resident note: {payment.note}</p>}
                {payment.review_note && <p className="mt-2 text-sm text-slate-500">Review note: {payment.review_note}</p>}
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-3 sm:flex-col sm:items-end">
                <p className="text-xl font-semibold tabular-nums text-slate-900">{money(payment.amount)}</p>
                {payment.method === 'transfer' && (
                  <button
                    type="button"
                    onClick={() => void viewProof(payment.id)}
                    className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-4 focus:ring-brand-500/10"
                  >
                    View proof
                  </button>
                )}
              </div>
            </div>

            {payment.status === 'pending' && payment.method === 'transfer' && (
              <div className="mt-5 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center">
                {rejectingId === payment.id ? (
                  <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-start">
                    <label className="min-w-0 flex-1 text-sm font-medium text-slate-700">
                      Rejection reason
                      <input
                        value={reason}
                        maxLength={500}
                        placeholder="Explain why this payment was rejected"
                        onChange={(event) => setReason(event.target.value)}
                        className="mt-2 w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10"
                      />
                    </label>
                    <div className="flex gap-2 sm:pt-6">
                      <button
                        type="button"
                        onClick={() => setConfirmAction({ id: payment.id, action: 'reject' })}
                        disabled={!reason.trim() || busyId === payment.id}
                        className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 focus:outline-none focus:ring-4 focus:ring-red-500/15 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {busyId === payment.id ? 'Submitting…' : 'Review rejection'}
                      </button>
                      <button
                        type="button"
                        onClick={() => { setRejectingId(null); setReason('') }}
                        disabled={busyId === payment.id}
                        className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmAction({ id: payment.id, action: 'approve' })}
                      disabled={busyId === payment.id}
                      className="rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 focus:outline-none focus:ring-4 focus:ring-brand-500/20 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {busyId === payment.id ? 'Approving…' : 'Approve payment'}
                    </button>
                    <button
                      type="button"
                      onClick={() => { setRejectingId(payment.id); setReason('') }}
                      disabled={busyId === payment.id}
                      className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>
            )}
          </li>
        ))}

        {!loading && items.length === 0 && !error && (
          <li className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700" aria-hidden="true">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 10h18m-13 5h3" strokeLinecap="round" /></svg>
            </div>
            <p className="mt-4 font-medium text-slate-900">Nothing to review</p>
            <p className="mt-1 text-sm text-slate-500">There are no payments in this category.</p>
          </li>
        )}

        {loading && items.length === 0 && (
          <li className="rounded-2xl border border-slate-200 bg-white px-5 py-10 text-center text-sm text-slate-500">Loading payments…</li>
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
            Load more payments
          </button>
        </div>
      )}

      {proof && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeProof()
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="payment-proof-title"
            className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h2 id="payment-proof-title" className="font-semibold text-slate-900">Payment proof</h2>
              <button
                type="button"
                onClick={closeProof}
                aria-label="Close payment proof"
                className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
              >
                <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15" strokeLinecap="round" /></svg>
              </button>
            </div>
            <div className="overflow-auto bg-slate-100 p-4 sm:p-6">
              <img src={proof.url} alt={`Payment proof for payment ${proof.id}`} className="mx-auto max-h-[70vh] max-w-full rounded-lg object-contain" />
            </div>
          </section>
        </div>
      )}
      {confirmAction && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/40 px-4 py-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setConfirmAction(null)
          }}
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="payment-action-title"
            aria-describedby="payment-action-description"
            className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
          >
            <h2 id="payment-action-title" className="text-lg font-semibold tracking-tight text-slate-900">
              {confirmAction.action === 'approve' ? 'Approve this payment?' : 'Reject this payment?'}
            </h2>
            <p id="payment-action-description" className="mt-2 text-sm leading-6 text-slate-500">
              {confirmAction.action === 'approve'
                ? 'Are you sure you want to approve this payment?'
                : 'Are you sure you want to reject this payment? The resident will see the review reason.'}
            </p>
            {confirmAction.action === 'reject' && reason.trim() && (
              <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">Reason: {reason.trim()}</p>
            )}
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                autoFocus
                onClick={() => setConfirmAction(null)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-4 focus:ring-brand-500/10"
              >
                Go back
              </button>
              <button
                type="button"
                disabled={busyId === confirmAction.id}
                onClick={() => {
                  const action = confirmAction
                  setConfirmAction(null)
                  void act(action.id, action.action)
                }}
                className={`rounded-lg px-4 py-2.5 text-sm font-semibold text-white transition focus:outline-none focus:ring-4 disabled:cursor-not-allowed disabled:opacity-60 ${confirmAction.action === 'approve' ? 'bg-brand-600 hover:bg-brand-700 focus:ring-brand-500/20' : 'bg-red-600 hover:bg-red-700 focus:ring-red-500/20'}`}
              >
                Yes, {confirmAction.action}
              </button>
            </div>
          </section>
        </div>
      )}
    </section>
  )
}


