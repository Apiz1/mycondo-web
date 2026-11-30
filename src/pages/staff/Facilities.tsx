import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { ApiError, api } from '../../lib/api'
import type { Facility, Wrapped } from '../../types'

export default function StaffFacilities() {
  const [items, setItems] = useState<Facility[]>([])
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({})
  const [busy, setBusy] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [name, setName] = useState('')
  const [open, setOpen] = useState('08:00')
  const [close, setClose] = useState('22:00')
  const [maxMinutes, setMaxMinutes] = useState(120)
  const [needsApproval, setNeedsApproval] = useState(false)
  const [active, setActive] = useState(true)

  const load = useCallback(async () => {
    try {
      const result = await api<Wrapped<Facility[]>>('/facilities')
      setItems(result.data)
    } catch {
      setError('Could not load facilities.')
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  function resetForm() {
    setEditingId(null)
    setName('')
    setOpen('08:00')
    setClose('22:00')
    setMaxMinutes(120)
    setNeedsApproval(false)
    setActive(true)
    setFieldErrors({})
    setFormOpen(false)
  }

  function startEdit(facility: Facility) {
    setEditingId(facility.id)
    setName(facility.name)
    setOpen(facility.open_time)
    setClose(facility.close_time)
    setMaxMinutes(facility.max_duration_minutes)
    setNeedsApproval(facility.needs_approval)
    setActive(facility.is_active)
    setFieldErrors({})
    setFormOpen(true)
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    setFieldErrors({})
    try {
      await api(editingId ? `/facilities/${editingId}` : '/facilities', {
        method: editingId ? 'PUT' : 'POST',
        body: {
          name,
          open_time: open,
          close_time: close,
          max_duration_minutes: maxMinutes,
          needs_approval: needsApproval,
          is_active: active,
        },
      })
      resetForm()
      await load()
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message)
        setFieldErrors(err.errors)
      } else setError('Could not save the facility.')
    } finally {
      setBusy(false)
    }
  }

  const inputClass = 'mt-2 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition hover:border-slate-300 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10'
  const labelClass = 'block text-sm font-medium text-slate-700'
  const fieldErrorClass = 'mt-1.5 block text-sm font-normal text-red-700'

  return (
    <section className="mx-auto max-w-5xl space-y-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-medium text-brand-700">Staff workspace</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">Facilities</h1>
          <p className="mt-2 text-sm text-slate-500">Manage the shared spaces residents can book.</p>
        </div>
        <button
          type="button"
          onClick={() => { resetForm(); setFormOpen(true) }}
          className="inline-flex w-fit items-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 focus:outline-none focus:ring-4 focus:ring-brand-500/20"
        >
          <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M10 4v12M4 10h12" strokeLinecap="round" /></svg>
          Add facility
        </button>
      </header>

      {error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </p>
      )}

      {formOpen && (
      <form onSubmit={submit} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5">
          <p className="text-sm font-medium text-brand-700">Facility setup</p>
          <h2 className="mt-1 text-lg font-semibold text-slate-900">{editingId ? 'Edit facility' : 'New facility'}</h2>
          <p className="mt-1 text-sm text-slate-500">Set its name, opening hours, and booking rules.</p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <label className={`${labelClass} sm:col-span-2`}>
            Facility name
            <input value={name} maxLength={100} onChange={(event) => setName(event.target.value)} className={inputClass} placeholder="e.g. Swimming pool" required />
            {fieldErrors.name && <span className={fieldErrorClass}>{fieldErrors.name[0]}</span>}
          </label>

          <label className={labelClass}>
            Opens
            <input type="time" value={open} onChange={(event) => setOpen(event.target.value)} className={inputClass} required />
          </label>

          <label className={labelClass}>
            Closes
            <input type="time" value={close} onChange={(event) => setClose(event.target.value)} className={inputClass} required />
            {fieldErrors.close_time && <span className={fieldErrorClass}>{fieldErrors.close_time[0]}</span>}
          </label>

          <label className={labelClass}>
            Longest booking
            <span className="ml-1 font-normal text-slate-400">(minutes)</span>
            <input
              type="number"
              min={30}
              max={720}
              step={30}
              value={maxMinutes}
              onChange={(event) => setMaxMinutes(Number(event.target.value))}
              className={inputClass}
              required
            />
            {fieldErrors.max_duration_minutes && <span className={fieldErrorClass}>{fieldErrors.max_duration_minutes[0]}</span>}
          </label>
        </div>

        <div className="mt-5 grid gap-3 rounded-xl bg-slate-50/80 p-4 sm:grid-cols-2">
          <label className="inline-flex items-start gap-3 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={needsApproval}
              onChange={(event) => setNeedsApproval(event.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
            />
            <span><span className="font-medium">Committee approval</span><span className="mt-0.5 block text-xs text-slate-500">Bookings need to be reviewed before they are confirmed.</span></span>
          </label>
          <label className="inline-flex items-start gap-3 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={active}
              onChange={(event) => setActive(event.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
            />
            <span><span className="font-medium">Open for booking</span><span className="mt-0.5 block text-xs text-slate-500">Residents can see and reserve this facility.</span></span>
          </label>
        </div>

        <div className="mt-5 flex justify-end gap-2 border-t border-slate-100 pt-4">
          {editingId && (
            <button type="button" onClick={resetForm} className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50">
              Cancel edit
            </button>
          )}
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 focus:outline-none focus:ring-4 focus:ring-brand-500/20 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy ? 'Saving…' : editingId ? 'Save changes' : 'Create facility'}
          </button>
        </div>
      </form>
      )}

      <section aria-labelledby="facilities-heading">
        <div className="mb-3">
          <h2 id="facilities-heading" className="text-lg font-semibold text-slate-900">All facilities</h2>
          <p className="mt-1 text-sm text-slate-500">Current booking settings for each shared space.</p>
        </div>

        <ul className="space-y-3">
          {items.map((facility) => (
            <li key={facility.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700" aria-hidden="true">
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M4 20V5l8-2 8 2v15M2 20h20M8 8h1m6 0h1M8 12h1m6 0h1M10 20v-4h4v4" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-slate-900">{facility.name}</h3>
                      <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${facility.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                        {facility.is_active ? 'Open' : 'Inactive'}
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-slate-600">{facility.open_time.slice(0, 5)}–{facility.close_time.slice(0, 5)}</p>
                    <div className="mt-2 flex flex-wrap gap-2 text-xs text-slate-500">
                      <span className="rounded-full bg-slate-100 px-2.5 py-1">Up to {facility.max_duration_minutes} min</span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-1">{facility.needs_approval ? 'Approval required' : 'Instant booking'}</span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => startEdit(facility)}
                  className="w-fit rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-4 focus:ring-brand-500/10"
                >
                  Edit facility
                </button>
              </div>
            </li>
          ))}
          {items.length === 0 && (
            <li className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center">
              <p className="font-medium text-slate-900">No facilities yet</p>
              <p className="mt-1 text-sm text-slate-500">Create a facility using the form above.</p>
            </li>
          )}
        </ul>
      </section>
    </section>
  )
}




