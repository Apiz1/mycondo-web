import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import StatusBadge from '../components/StatusBadge'
import QrScannerPanel from '../components/QrScannerPanel'
import { ApiError, api } from '../lib/api'
import { usePolling } from '../lib/usePolling'
import type { GateVisitor, Wrapped } from '../types'

type Result = { kind: 'success' | 'error'; message: string; visitor?: GateVisitor }

export default function Gate() {
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<Result | null>(null)
  const [expected, setExpected] = useState<GateVisitor[]>([])
  const [loadError, setLoadError] = useState<string | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const [scanning, setScanning] = useState(false)

  const load = useCallback(async () => {
    try {
      const response = await api<Wrapped<GateVisitor[]>>('/gate/expected')
      setExpected(response.data)
      setLoadError(null)
    } catch {
      setLoadError('Could not load the expected visitors.')
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  usePolling(load)

  async function act(action: 'check-in' | 'check-out') {
    if (!code.trim()) return

    setBusy(true)
    setResult(null)

    try {
      const response = await api<Wrapped<GateVisitor>>(`/gate/${action}`, {
        method: 'POST',
        body: { code: code.trim() },
      })

      setResult({
        kind: 'success',
        message: action === 'check-in' ? 'Visitor checked in' : 'Visitor checked out',
        visitor: response.data,
      })
      setCode('')
      await load()
    } catch (err) {
      // 404 unknown code, 409 already used / cancelled / wrong day / not checked in, 429 too many attempts.
      setResult({
        kind: 'error',
        message: err instanceof ApiError ? err.message : 'Could not reach the server.',
      })
    } finally {
      setBusy(false)
      input.current?.focus()
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    void act('check-in')
  }

  function handleScan(text: string) {
    setCode(text.trim().toUpperCase().slice(0, 20))
    setResult(null)
    setScanning(false)
    input.current?.focus()
  }

  const waiting = expected.filter((visitor) => visitor.status === 'pending')
  const inside = expected.filter((visitor) => visitor.status === 'checked_in')
  const inputClass = 'mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 font-mono text-lg tracking-[0.16em] text-slate-900 outline-none transition placeholder:font-sans placeholder:text-sm placeholder:tracking-normal placeholder:text-slate-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10'

  return (
    <section className="mx-auto max-w-5xl space-y-6">
      <header>
        <p className="text-sm font-medium text-brand-700">Security</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">Gate</h1>
        <p className="mt-2 text-sm text-slate-500">Enter or scan a visitor’s pass code to record their arrival or departure.</p>
      </header>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <form onSubmit={submit}>
          <label htmlFor="visitor-pass-code" className="block text-sm font-semibold text-slate-800">
            Pass code
            <input
              id="visitor-pass-code"
              ref={input}
              value={code}
              onChange={(event) => { setCode(event.target.value.toUpperCase()); setResult(null) }}
              maxLength={20}
              autoFocus
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              placeholder="Enter visitor code"
              className={inputClass}
            />
          </label>

          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <button
              type="submit"
              disabled={busy || !code.trim()}
              className="rounded-lg bg-brand-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-700 focus:outline-none focus:ring-4 focus:ring-brand-500/20 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy ? 'Checking…' : 'Check in'}
            </button>
            <button
              type="button"
              disabled={busy || !code.trim()}
              onClick={() => void act('check-out')}
              className="rounded-lg border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-4 focus:ring-brand-500/10 disabled:cursor-not-allowed disabled:opacity-50"
            >
                           Check out
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => setScanning((on) => !on)}
              className="rounded-lg border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-4 focus:ring-brand-500/10 disabled:cursor-not-allowed disabled:opacity-50 sm:ml-auto"
            >
              {scanning ? 'Hide scanner' : 'Scan QR'}
            </button>
          </div>
        </form>

        {scanning && (
          <QrScannerPanel onScan={handleScan} onClose={() => setScanning(false)} />
        )}

        {result && (
          <div
            role={result.kind === 'error' ? 'alert' : 'status'}
            className={`mt-5 rounded-xl border p-4 ${result.kind === 'success' ? 'border-emerald-200 bg-emerald-50' : 'border-red-200 bg-red-50'}`}
          >
            <p className={`font-semibold ${result.kind === 'success' ? 'text-emerald-900' : 'text-red-800'}`}>{result.message}</p>
            {result.visitor && (
              <div className="mt-2 text-sm text-slate-700">
                <p>{result.visitor.name}</p>
                <p className="mt-0.5 text-slate-500">
                  Unit {result.visitor.unit?.label || '—'}
                  {result.visitor.vehicle_plate && ` · ${result.visitor.vehicle_plate}`}
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {loadError && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{loadError}</p>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        <section aria-labelledby="expected-heading">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div>
              <h2 id="expected-heading" className="text-lg font-semibold text-slate-900">Expected today</h2>
              <p className="mt-1 text-sm text-slate-500">Visitors who have not checked in yet.</p>
            </div>
            <span className="rounded-full bg-brand-50 px-3 py-1 text-sm font-semibold text-brand-700">{waiting.length}</span>
          </div>
          <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            {waiting.map((visitor) => (
              <li key={visitor.id} className="px-5 py-4">
                <p className="font-medium text-slate-900">{visitor.name}</p>
                <p className="mt-1 text-sm text-slate-500">
                  Unit {visitor.unit?.label || '—'}{visitor.vehicle_plate && ` · ${visitor.vehicle_plate}`}
                </p>
              </li>
            ))}
            {waiting.length === 0 && (
              <li className="px-5 py-9 text-center text-sm text-slate-500">No one waiting.</li>
            )}
          </ul>
        </section>

        <section aria-labelledby="inside-heading">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div>
              <h2 id="inside-heading" className="text-lg font-semibold text-slate-900">Inside now</h2>
              <p className="mt-1 text-sm text-slate-500">Visitors currently checked in.</p>
            </div>
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-700">{inside.length}</span>
          </div>
          <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            {inside.map((visitor) => (
              <li key={visitor.id} className="flex items-start justify-between gap-3 px-5 py-4">
                <div>
                  <p className="font-medium text-slate-900">{visitor.name}</p>
                  <p className="mt-1 text-sm text-slate-500">
                    Unit {visitor.unit?.label || '—'}{visitor.vehicle_plate && ` · ${visitor.vehicle_plate}`}
                  </p>
                  {visitor.checked_in_at && <p className="mt-1 text-xs text-slate-400">In since {new Date(visitor.checked_in_at).toLocaleTimeString('en-MY')}</p>}
                </div>
                <StatusBadge status={visitor.status} />
              </li>
            ))}
            {inside.length === 0 && (
              <li className="px-5 py-9 text-center text-sm text-slate-500">No one inside.</li>
            )}
          </ul>
        </section>
      </div>
    </section>
  )
}
