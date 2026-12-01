import { useCallback, useEffect, useState } from 'react'
import { ApiError, api } from '../../lib/api'
import type { ActivityLogEntry, Paginated } from '../../types'

const CATEGORIES = [
  'auth', 'security', 'payment', 'booking', 'complaint',
  'visitor', 'announcement', 'facility', 'resident', 'user',
]

export default function ActivityLog() {
  const [items, setItems] = useState<ActivityLogEntry[]>([])
  const [page, setPage] = useState(1)
  const [lastPage, setLastPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [category, setCategory] = useState('')
  const [search, setSearch] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')

  const load = useCallback(async (pageNumber: number) => {
    setLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams({ page: String(pageNumber) })
      if (category) params.set('category', category)
      if (search.trim()) params.set('search', search.trim())
      if (from) params.set('from', from)
      if (to) params.set('to', to)

      const result = await api<Paginated<ActivityLogEntry>>(`/activity-logs?${params}`)
      setItems((previous) => (pageNumber === 1 ? result.data : [...previous, ...result.data]))
      setPage(result.meta.current_page)
      setLastPage(result.meta.last_page)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load the activity log.')
    } finally {
      setLoading(false)
    }
  }, [category, search, from, to])

  useEffect(() => {
    const timer = window.setTimeout(() => void load(1), 400)
    return () => window.clearTimeout(timer)
  }, [load])

  const fieldClass = 'w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-700 outline-none transition hover:border-slate-300 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10'

  return (
    <section className="mx-auto max-w-5xl space-y-6">
      <header>
        <p className="text-sm font-medium text-brand-700">Administration</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">Activity log</h1>
        <p className="mt-2 text-sm text-slate-500">Review account and community activity.</p>
      </header>

      <section aria-label="Filter activity" className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block text-sm font-medium text-slate-700">
            Category
            <select value={category} onChange={(event) => setCategory(event.target.value)} className={`${fieldClass} mt-2 capitalize`}>
              <option value="">All categories</option>
              {CATEGORIES.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>

          <label className="block text-sm font-medium text-slate-700">
            Search
            <input placeholder="Search descriptions" value={search} onChange={(event) => setSearch(event.target.value)} className={`${fieldClass} mt-2`} />
          </label>

          <label className="block text-sm font-medium text-slate-700">
            From
            <input type="date" value={from} onChange={(event) => setFrom(event.target.value)} className={`${fieldClass} mt-2`} />
          </label>

          <label className="block text-sm font-medium text-slate-700">
            To
            <input type="date" value={to} min={from || undefined} onChange={(event) => setTo(event.target.value)} className={`${fieldClass} mt-2`} />
          </label>
        </div>
        <div className="mt-4 flex justify-end border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={() => void load(1)}
            disabled={loading}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-4 focus:ring-brand-500/10 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? 'Refreshing…' : 'Refresh'}
          </button>
        </div>
      </section>

      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}

      <ul className="space-y-3">
        {items.map((entry) => (
          <li key={entry.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-semibold text-slate-900">{entry.action}</h2>
                  <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium capitalize text-brand-700">{entry.category}</span>
                </div>
                <p className="mt-2 text-sm leading-6 text-slate-700">{entry.description}</p>
                <p className="mt-2 text-xs text-slate-500">
                  {entry.user ? `${entry.user.name} (${entry.user.role})` : 'No signed-in user'}
                  {entry.ip_address && ` · ${entry.ip_address}`}
                </p>
              </div>
              <time dateTime={entry.created_at} className="shrink-0 text-xs text-slate-400">
                {new Date(entry.created_at).toLocaleString('en-MY')}
              </time>
            </div>

            {entry.meta && Object.keys(entry.meta).length > 0 && (
              <details className="mt-4 border-t border-slate-100 pt-3">
                <summary className="w-fit cursor-pointer text-sm font-medium text-brand-700 hover:text-brand-800">View details</summary>
                <pre className="mt-3 overflow-x-auto rounded-xl bg-slate-50 p-4 text-xs leading-5 text-slate-700">{JSON.stringify(entry.meta, null, 2)}</pre>
              </details>
            )}
          </li>
        ))}

        {!loading && items.length === 0 && !error && (
          <li className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center">
            <p className="font-medium text-slate-900">No activity found</p>
            <p className="mt-1 text-sm text-slate-500">Try adjusting the filters or search terms.</p>
          </li>
        )}
        {loading && items.length === 0 && <li className="rounded-2xl border border-slate-200 bg-white px-5 py-10 text-center text-sm text-slate-500">Loading activity…</li>}
      </ul>

      {loading && items.length > 0 && <p className="text-center text-sm text-slate-500">Loading…</p>}
      {!loading && page < lastPage && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => void load(page + 1)}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 focus:outline-none focus:ring-4 focus:ring-brand-500/10"
          >
            Load more activity
          </button>
        </div>
      )}
    </section>
  )
}
