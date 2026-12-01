import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ApiError, api } from '../../lib/api'
import type { Paginated, Unit, UnitType, Wrapped } from '../../types'

export default function StaffUnits() {
  const [items, setItems] = useState<Unit[]>([])
  const [types, setTypes] = useState<UnitType[]>([])
  const [page, setPage] = useState(1)
  const [lastPage, setLastPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [typeId, setTypeId] = useState('')
  const [block, setBlock] = useState('')
  const [unitNumber, setUnitNumber] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({})
  const [busy, setBusy] = useState(false)

  const load = useCallback(async (pageNumber: number) => {
    setLoading(true)
    try {
      const result = await api<Paginated<Unit>>(`/units?page=${pageNumber}`)
      setItems((previous) => (pageNumber === 1 ? result.data : [...previous, ...result.data]))
      setPage(result.meta.current_page)
      setLastPage(result.meta.last_page)
    } catch {
      setError('Could not load units.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load(1)
    api<Wrapped<UnitType[]>>('/unit-types').then((result) => setTypes(result.data)).catch(() => undefined)
  }, [load])

  async function create(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    setFieldErrors({})
    try {
      await api('/units', {
        method: 'POST',
        body: { unit_type_id: Number(typeId), block: block || null, unit_number: unitNumber },
      })
      setBlock('')
      setUnitNumber('')
      await load(1)
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message)
        setFieldErrors(err.errors)
      } else setError('Could not create the unit.')
    } finally {
      setBusy(false)
    }
  }

  async function remove(unit: Unit) {
    if (!window.confirm(`Delete unit ${unit.label}?`)) return
    try {
      await api(`/units/${unit.id}`, { method: 'DELETE' })
      setItems((previous) => previous.filter((item) => item.id !== unit.id))
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not delete the unit.')
    }
  }

  const fieldClass = 'mt-2 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition hover:border-slate-300 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10'
  const labelClass = 'block text-sm font-medium text-slate-700'

  return (
    <section className="mx-auto max-w-5xl space-y-6">
      <header>
        <p className="text-sm font-medium text-brand-700">Staff workspace</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">Units</h1>
        <p className="mt-2 text-sm text-slate-500">Add and manage the units in your property.</p>
      </header>

      {error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </p>
      )}

      <form onSubmit={create} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5">
          <h2 className="text-base font-semibold text-slate-900">Add a unit</h2>
          <p className="mt-1 text-sm text-slate-500">Choose a unit type and enter its label details.</p>
        </div>

        <div className="grid gap-5 sm:grid-cols-3">
          <label className={labelClass}>
            Unit type
            <select value={typeId} onChange={(event) => setTypeId(event.target.value)} className={fieldClass} required>
              <option value="">Choose a type</option>
              {types.map((type) => <option key={type.id} value={type.id}>{type.name}</option>)}
            </select>
            {fieldErrors.unit_type_id && <span className="mt-1.5 block text-sm font-normal text-red-700">{fieldErrors.unit_type_id[0]}</span>}
          </label>

          <label className={labelClass}>
            Block <span className="font-normal text-slate-400">(optional)</span>
            <input value={block} onChange={(event) => setBlock(event.target.value)} className={fieldClass} placeholder="e.g. A" />
          </label>

          <label className={labelClass}>
            Unit number
            <input value={unitNumber} onChange={(event) => setUnitNumber(event.target.value)} className={fieldClass} placeholder="e.g. 12-03" required />
            {fieldErrors.unit_number && <span className="mt-1.5 block text-sm font-normal text-red-700">{fieldErrors.unit_number[0]}</span>}
          </label>
        </div>

        <div className="mt-5 flex justify-end border-t border-slate-100 pt-4">
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 focus:outline-none focus:ring-4 focus:ring-brand-500/20 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy ? 'Adding…' : 'Add unit'}
          </button>
        </div>
      </form>

      <section aria-labelledby="unit-list-heading">
        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            <h2 id="unit-list-heading" className="text-lg font-semibold text-slate-900">All units</h2>
            <p className="mt-1 text-sm text-slate-500">Select a unit to view or update its details.</p>
          </div>
        </div>

        <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {items.map((unit) => (
            <li key={unit.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700" aria-hidden="true">
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M4 20V5l8-2 8 2v15M2 20h20M8 8h1m6 0h1M8 12h1m6 0h1M10 20v-4h4v4" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </div>
                <div className="min-w-0">
                  <span className="font-medium text-slate-900">{unit.label}</span>
                  <p className="mt-1 text-sm text-slate-500">{unit.unit_type?.name || 'Unit type not set'}</p>
                </div>
              </div>
                <Link
                  to={`/manage/units/${unit.id}`}
                  className="inline-flex w-fit items-center gap-1.5 rounded-lg bg-brand-50 px-3.5 py-2 text-sm font-semibold text-brand-700 transition hover:bg-brand-100 focus:outline-none focus:ring-4 focus:ring-brand-500/10"
                >
                  Manage residents <span aria-hidden="true">→</span>
                </Link>              <button
                type="button"
                onClick={() => void remove(unit)}
                className="w-fit rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700 focus:outline-none focus:ring-4 focus:ring-red-500/10"
              >
                Delete
              </button>
            </li>
          ))}

          {!loading && items.length === 0 && (
            <li className="px-5 py-12 text-center sm:px-6">
              <p className="font-medium text-slate-900">No units yet</p>
              <p className="mt-1 text-sm text-slate-500">Add a unit using the form above.</p>
            </li>
          )}

          {loading && items.length === 0 && <li className="px-5 py-10 text-center text-sm text-slate-500">Loading units…</li>}
        </ul>

        {loading && items.length > 0 && <p className="mt-4 text-center text-sm text-slate-500">Loading…</p>}

        {!loading && page < lastPage && (
          <div className="mt-5 flex justify-center">
            <button
              type="button"
              onClick={() => void load(page + 1)}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 focus:outline-none focus:ring-4 focus:ring-brand-500/10"
            >
              Load more units
            </button>
          </div>
        )}
      </section>
    </section>
  )
}

