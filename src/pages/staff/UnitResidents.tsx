import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ApiError, api } from '../../lib/api'
import { formatDate } from '../../lib/format'
import type { Residency, Unit, Wrapped } from '../../types'

export default function UnitResidents() {
  const { id } = useParams()
  const [unit, setUnit] = useState<Unit | null>(null)
  const [items, setItems] = useState<Residency[]>([])
  const [includePast, setIncludePast] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({})
  const [busy, setBusy] = useState(false)
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [relationship, setRelationship] = useState<'owner' | 'tenant'>('owner')
  const [residencyToMoveOut, setResidencyToMoveOut] = useState<Residency | null>(null)
  const [movingOutId, setMovingOutId] = useState<number | null>(null)

  const load = useCallback(async () => {
    try {
      const [unitResult, residencyResult] = await Promise.all([
        api<Wrapped<Unit>>(`/units/${id}`),
        api<Wrapped<Residency[]>>(`/units/${id}/residents${includePast ? '?include_past=1' : ''}`),
      ])
      setUnit(unitResult.data)
      setItems(residencyResult.data)
    } catch {
      setError('Could not load this unit.')
    }
  }, [id, includePast])

  useEffect(() => {
    void load()
  }, [load])

  async function add(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    setFieldErrors({})
    try {
      await api(`/units/${id}/residents`, {
        method: 'POST',
        body: {
          email,
          relationship,
          // Name and password are only used when the email is not an existing resident.
          ...(name && { name }),
          ...(phone && { phone }),
          ...(password && { password }),
        },
      })
      setEmail('')
      setName('')
      setPhone('')
      setPassword('')
      await load()
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message)
        setFieldErrors(err.errors)
      } else setError('Could not add the resident.')
    } finally {
      setBusy(false)
    }
  }

  async function moveOut(residency: Residency) {
    setMovingOutId(residency.id)
    try {
      await api(`/residencies/${residency.id}/move-out`, { method: 'PATCH', body: {} })
      setResidencyToMoveOut(null)
      await load()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not update the resident.')
    } finally {
      setMovingOutId(null)
    }
  }

  const fieldClass = 'mt-2 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10'
  const labelClass = 'block text-sm font-medium text-slate-700'
  const fieldErrorClass = 'mt-1.5 block text-sm font-normal text-red-700'

  return (
    <section className="mx-auto max-w-5xl space-y-6">
      <div>
        <Link to="/manage/units" className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-slate-900">
          <span aria-hidden="true">←</span> All units
        </Link>
        <p className="mt-5 text-sm font-medium text-brand-700">Unit management</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">
          {unit ? `Unit ${unit.label}` : 'Unit residents'}
        </h1>
        {unit?.unit_type?.name && <p className="mt-2 text-sm text-slate-500">{unit.unit_type.name}</p>}
      </div>

      {error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </p>
      )}

      <form onSubmit={add} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5">
          <h2 className="text-base font-semibold text-slate-900">Add a resident</h2>
          <p className="mt-1 text-sm leading-6 text-slate-500">
            Existing residents can be linked by email. For a new resident, include their name and a temporary password.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <label className={labelClass}>
            Email address
            <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} className={fieldClass} placeholder="name@example.com" required />
            {fieldErrors.email && <span className={fieldErrorClass}>{fieldErrors.email[0]}</span>}
          </label>

          <label className={labelClass}>
            Relationship
            <select value={relationship} onChange={(event) => setRelationship(event.target.value as 'owner' | 'tenant')} className={fieldClass}>
              <option value="owner">Owner</option>
              <option value="tenant">Tenant</option>
            </select>
          </label>

          <label className={labelClass}>
            Name <span className="font-normal text-slate-400">(for a new resident)</span>
            <input value={name} onChange={(event) => setName(event.target.value)} className={fieldClass} autoComplete="name" />
            {fieldErrors.name && <span className={fieldErrorClass}>{fieldErrors.name[0]}</span>}
          </label>

          <label className={labelClass}>
            Phone <span className="font-normal text-slate-400">(optional)</span>
            <input type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} className={fieldClass} autoComplete="tel" />
          </label>

          <label className={`${labelClass} sm:col-span-2`}>
            Password <span className="font-normal text-slate-400">(for a new resident)</span>
            <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} className={fieldClass} autoComplete="new-password" />
            {fieldErrors.password && <span className={fieldErrorClass}>{fieldErrors.password[0]}</span>}
          </label>
        </div>

        <div className="mt-5 flex justify-end border-t border-slate-100 pt-4">
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 focus:outline-none focus:ring-4 focus:ring-brand-500/20 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy ? 'Adding…' : 'Add resident'}
          </button>
        </div>
      </form>

      <section aria-labelledby="residents-heading">
        <div className="mb-3 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h2 id="residents-heading" className="text-lg font-semibold text-slate-900">Residents</h2>
            <p className="mt-1 text-sm text-slate-500">People currently or previously associated with this unit.</p>
          </div>
          <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-600">
            <input
              type="checkbox"
              checked={includePast}
              onChange={(event) => setIncludePast(event.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
            />
            Include past residents
          </label>
        </div>

        <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {items.map((residency) => (
            <li key={residency.id} className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div className="flex min-w-0 items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-sm font-semibold text-brand-700" aria-hidden="true">
                  {residency.user?.name?.trim().charAt(0).toUpperCase() || 'R'}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium text-slate-900">{residency.user?.name || 'Resident'}</p>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium capitalize text-slate-600">{residency.relationship}</span>
                    {residency.is_current && <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">Current</span>}
                  </div>
                  <p className="mt-1 break-words text-sm text-slate-500">
                    {residency.user?.email}{residency.user?.phone && ` · ${residency.user.phone}`}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Moved in {residency.moved_in_at ? formatDate(residency.moved_in_at) : '—'}
                    {residency.moved_out_at && ` · Moved out ${formatDate(residency.moved_out_at)}`}
                  </p>
                </div>
              </div>

              {residency.is_current && (
                <button
                  type="button"
                  onClick={() => setResidencyToMoveOut(residency)}
                  className="w-fit rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700 focus:outline-none focus:ring-4 focus:ring-red-500/10"
                >
                  Move out
                </button>
              )}
            </li>
          ))}
          {items.length === 0 && (
            <li className="px-5 py-12 text-center sm:px-6">
              <p className="font-medium text-slate-900">No residents found</p>
              <p className="mt-1 text-sm text-slate-500">Add a resident using the form above.</p>
            </li>
          )}
        </ul>
      </section>
      {residencyToMoveOut && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 px-4 py-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && movingOutId === null) setResidencyToMoveOut(null)
          }}
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="move-out-title"
            aria-describedby="move-out-description"
            className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
          >
            <h2 id="move-out-title" className="text-lg font-semibold tracking-tight text-slate-900">Move this resident out?</h2>
            <p id="move-out-description" className="mt-2 text-sm leading-6 text-slate-500">
              Mark {residencyToMoveOut.user?.name || 'this resident'} as moved out? They will lose access to this unit.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                autoFocus
                disabled={movingOutId !== null}
                onClick={() => setResidencyToMoveOut(null)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                Keep resident
              </button>
              <button
                type="button"
                disabled={movingOutId === residencyToMoveOut.id}
                onClick={() => void moveOut(residencyToMoveOut)}
                className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 focus:outline-none focus:ring-4 focus:ring-red-500/20 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {movingOutId === residencyToMoveOut.id ? 'Updating…' : 'Yes, move out'}
              </button>
            </div>
          </section>
        </div>
      )}
    </section>
  )
}

