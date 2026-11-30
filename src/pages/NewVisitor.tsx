import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ApiError, api } from '../lib/api'
import type { Visitor, Wrapped } from '../types'

const dateOnly = (date: Date) => date.toLocaleDateString('en-CA')

export default function NewVisitor() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [plate, setPlate] = useState('')
  const [visitDate, setVisitDate] = useState(dateOnly(new Date()))
  const [unitId, setUnitId] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({})

  const today = dateOnly(new Date())
  const latest = dateOnly(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000))
  const fieldClass = 'mt-2 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10'
  const labelClass = 'block text-sm font-medium text-slate-700'
  const fieldErrorClass = 'mt-1.5 block text-sm font-normal text-red-700'

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    setFieldErrors({})

    try {
      await api<Wrapped<Visitor>>('/visitors', {
        method: 'POST',
        body: {
          name,
          vehicle_plate: plate || null,
          visit_date: visitDate,
          unit_id: unitId ? Number(unitId) : null,
        },
      })
      navigate('/visitors')
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message)
        setFieldErrors(err.errors)
      } else {
        setError('Could not create the pass.')
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="mx-auto max-w-3xl">
      <Link to="/visitors" className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-slate-900">
        <span aria-hidden="true">←</span> Visitor passes
      </Link>

      <div className="mb-6 mt-5">
        <p className="text-sm font-medium text-brand-700">Security</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">New visitor pass</h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">Add your visitor’s details and choose the day they’ll arrive.</p>
      </div>

      {error && (
        <p role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </p>
      )}

      <form onSubmit={submit} className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <label className={labelClass}>
          Visitor name
          <input
            value={name}
            maxLength={100}
            onChange={(event) => setName(event.target.value)}
            placeholder="Full name"
            className={fieldClass}
            required
          />
          {fieldErrors.name && <span className={fieldErrorClass}>{fieldErrors.name[0]}</span>}
        </label>

        <label className={labelClass}>
          Vehicle plate <span className="font-normal text-slate-400">(optional)</span>
          <input
            value={plate}
            maxLength={20}
            onChange={(event) => setPlate(event.target.value)}
            placeholder="e.g. ABC 1234"
            className={fieldClass}
          />
          {fieldErrors.vehicle_plate && <span className={fieldErrorClass}>{fieldErrors.vehicle_plate[0]}</span>}
        </label>

        <label className={labelClass}>
          Visit date
          <input
            type="date"
            min={today}
            max={latest}
            value={visitDate}
            onChange={(event) => setVisitDate(event.target.value)}
            className={fieldClass}
            required
          />
          <span className="mt-1.5 block text-xs font-normal text-slate-400">Passes can be created up to 30 days in advance.</span>
          {fieldErrors.visit_date && <span className={fieldErrorClass}>{fieldErrors.visit_date[0]}</span>}
        </label>

        {/* A resident of two units is asked which one after the first attempt fails. */}
        {fieldErrors.unit_id && (
          <label className={labelClass}>
            Unit ID
            <input
              type="number"
              value={unitId}
              onChange={(event) => setUnitId(event.target.value)}
              className={fieldClass}
              required
            />
            <span className={fieldErrorClass}>{fieldErrors.unit_id[0]}</span>
          </label>
        )}

        <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
          <Link to="/visitors" className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50">
            Cancel
          </Link>
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 focus:outline-none focus:ring-4 focus:ring-brand-500/20 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy ? 'Creating…' : 'Create pass'}
          </button>
        </div>
      </form>
    </section>
  )
}
