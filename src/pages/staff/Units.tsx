import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ApiError, api } from '../../lib/api'
import type { Paginated, Unit, UnitType, Wrapped } from '../../types'

const fieldClass =
  'mt-2 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10'
const labelClass = 'block text-sm font-medium text-slate-700'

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
  const [editingId, setEditingId] = useState<number | null>(null)

  const load = useCallback(async (pageNumber: number) => {
    setLoading(true)
    setError(null)
    try {
      const result = await api<Paginated<Unit>>(`/units?page=${pageNumber}`)
      setItems((previous) => pageNumber === 1 ? result.data : [...previous, ...result.data])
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
    api<Wrapped<UnitType[]>>('/unit-types')
      .then((result) => setTypes(result.data))
      .catch(() => undefined)
  }, [load])

  function resetForm() {
    setEditingId(null)
    setTypeId('')
    setBlock('')
    setUnitNumber('')
    setFieldErrors({})
  }

  function startEdit(unit: Unit) {
    setEditingId(unit.id)
    setTypeId(String(unit.unit_type?.id ?? ''))
    setBlock(unit.block ?? '')
    setUnitNumber(unit.unit_number)
    setError(null)
    setFieldErrors({})
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    setFieldErrors({})

    try {
      await api(editingId ? `/units/${editingId}` : '/units', {
        method: editingId ? 'PUT' : 'POST',
        body: {
          unit_type_id: Number(typeId),
          block: block.trim() || null,
          unit_number: unitNumber.trim(),
        },
      })
      resetForm()
      await load(1)
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message)
        setFieldErrors(err.errors ?? {})
      } else {
        setError(editingId ? 'Could not update the unit.' : 'Could not create the unit.')
      }
    } finally {
      setBusy(false)
    }
  }

  async function remove(unit: Unit) {
    if (!window.confirm(`Delete unit ${unit.label}?`)) return
    setError(null)
    try {
      await api(`/units/${unit.id}`, { method: 'DELETE' })
      setItems((previous) => previous.filter((item) => item.id !== unit.id))
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not delete the unit.')
    }
  }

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

      <form onSubmit={submit} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">Unit details</p>
          <h2 className="mt-1 text-lg font-semibold text-slate-900">{editingId ? 'Edit unit' : 'Add a unit'}</h2>
          <p className="mt-1 text-sm text-slate-500">Choose a type and enter the unit’s location.</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <label className={labelClass}>
            Unit type
            <select value={typeId} onChange={(event) => setTypeId(event.target.value)} className={fieldClass} required>
              <option value="">Choose a type</option>
              {types.map((type) => <option key={type.id} value={type.id}>{type.name}</option>)}
            </select>
            {fieldErrors.unit_type_id?.[0] && <span className="mt-1.5 block text-sm font-normal text-red-700">{fieldErrors.unit_type_id[0]}</span>}
          </label>

          <label className={labelClass}>
            Block <span className="font-normal text-slate-400">(optional)</span>
            <input value={block} onChange={(event) => setBlock(event.target.value)} className={fieldClass} placeholder="e.g. A" />
            {fieldErrors.block?.[0] && <span className="mt-1.5 block text-sm font-normal text-red-700">{fieldErrors.block[0]}</span>}
          </label>

          <label className={labelClass}>
            Unit number
            <input value={unitNumber} onChange={(event) => setUnitNumber(event.target.value)} className={fieldClass} placeholder="e.g. 12-03" required />
            {fieldErrors.unit_number?.[0] && <span className="mt-1.5 block text-sm font-normal text-red-700">{fieldErrors.unit_number[0]}</span>}
          </label>
        </div>

        <div className="mt-6 flex justify-end gap-3 border-t border-slate-100 pt-4">
          {editingId !== null && (
            <button type="button" onClick={resetForm} className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50">
              Cancel
            </button>
          )}
          <button type="submit" disabled={busy} className="rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 focus:outline-none focus:ring-4 focus:ring-brand-500/20 disabled:cursor-not-allowed disabled:opacity-60">
            {busy ? 'Saving…' : editingId !== null ? 'Save changes' : 'Add unit'}
          </button>
        </div>
      </form>

      <section aria-labelledby="unit-list-heading">
        <div className="mb-3">
          <h2 id="unit-list-heading" className="text-lg font-semibold text-slate-900">All units</h2>
          <p className="mt-1 text-sm text-slate-500">Manage residents or update a unit’s details.</p>
        </div>

        <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {items.map((unit) => (
            <li key={unit.id} className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700" aria-hidden="true">
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7">
                    <path d="M4 20V5l8-2 8 2v15M2 20h20M8 8h1m6 0h1M8 12h1m6 0h1M10 20v-4h4v4" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900">{unit.label}</p>
                  <p className="mt-1 text-sm text-slate-500">{unit.unit_type?.name || 'Unit type not set'}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                <Link to={`/manage/units/${unit.id}`} className="inline-flex items-center gap-1.5 rounded-lg bg-brand-50 px-3.5 py-2 text-sm font-semibold text-brand-700 transition hover:bg-brand-100 focus:outline-none focus:ring-4 focus:ring-brand-500/10">
                  Manage residents <span aria-hidden="true">→</span>
                </Link>
                <button type="button" onClick={() => startEdit(unit)} className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 focus:outline-none focus:ring-4 focus:ring-brand-500/10">
                  Edit
                </button>
                <button type="button" onClick={() => void remove(unit)} className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700 focus:outline-none focus:ring-4 focus:ring-red-500/10">
                  Delete
                </button>
              </div>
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
            <button type="button" onClick={() => void load(page + 1)} className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 focus:outline-none focus:ring-4 focus:ring-brand-500/10">
              Load more units
            </button>
          </div>
        )}
      </section>
    </section>
  )
}
