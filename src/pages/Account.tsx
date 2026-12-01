import { useState, type FormEvent } from 'react'
import { useAuth } from '../auth/auth-context'
import { ApiError, api } from '../lib/api'

export default function Account() {
  const { user } = useAuth()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({})

  async function submit(event: FormEvent) {
    event.preventDefault()
    setMessage(null)
    setError(null)
    setFieldErrors({})

    if (next !== confirm) {
      setFieldErrors({ confirm: ['The two new passwords do not match.'] })
      return
    }

    setBusy(true)
    try {
      const result = await api<{ message: string }>('/me/password', {
        method: 'PATCH',
        body: { current_password: current, password: next },
      })
      setMessage(result.message)
      setCurrent('')
      setNext('')
      setConfirm('')
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.status === 429 ? 'Too many attempts. Wait a minute and try again.' : err.message)
        setFieldErrors(err.errors)
      } else setError('Could not reach the server.')
    } finally {
      setBusy(false)
    }
  }

  const fieldClass = 'mt-2 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10'
  const labelClass = 'block text-sm font-medium text-slate-700'

  return (
    <section className="mx-auto max-w-3xl space-y-6">
      <header>
        <p className="text-sm font-medium text-brand-700">Settings</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">My account</h1>
        <p className="mt-2 text-sm text-slate-500">Manage your sign-in details.</p>
      </header>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6" aria-labelledby="profile-heading">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-50 text-lg font-semibold uppercase text-brand-700" aria-hidden="true">
            {user?.name?.trim().charAt(0) || 'U'}
          </div>
          <div className="min-w-0">
            <h2 id="profile-heading" className="font-semibold text-slate-900">{user?.name}</h2>
            <p className="mt-1 break-words text-sm text-slate-500">{user?.email}</p>
          </div>
          <span className="ml-auto rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium capitalize text-slate-600">{user?.role}</span>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6" aria-labelledby="password-heading">
        <div className="mb-5">
          <h2 id="password-heading" className="text-lg font-semibold text-slate-900">Change password</h2>
          <p className="mt-1 text-sm text-slate-500">Use your current password to set a new one.</p>
        </div>

        {message && <p role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{message}</p>}
        {error && <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}

        <form onSubmit={submit} className="space-y-4">
          <label className={labelClass}>
            Current password
            <input type="password" autoComplete="current-password" value={current} onChange={(event) => setCurrent(event.target.value)} className={fieldClass} required />
            {fieldErrors.current_password && <span className="mt-1.5 block text-sm font-normal text-red-700">{fieldErrors.current_password[0]}</span>}
          </label>

          <label className={labelClass}>
            New password
            <input type="password" autoComplete="new-password" minLength={8} value={next} onChange={(event) => setNext(event.target.value)} className={fieldClass} required />
            {fieldErrors.password && <span className="mt-1.5 block text-sm font-normal text-red-700">{fieldErrors.password[0]}</span>}
          </label>

          <label className={labelClass}>
            Confirm new password
            <input type="password" autoComplete="new-password" value={confirm} onChange={(event) => setConfirm(event.target.value)} className={fieldClass} required />
            {fieldErrors.confirm && <span className="mt-1.5 block text-sm font-normal text-red-700">{fieldErrors.confirm[0]}</span>}
          </label>

          <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs leading-5 text-slate-500">Changing your password signs out other devices.</p>
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 focus:outline-none focus:ring-4 focus:ring-brand-500/20 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? 'Saving…' : 'Update password'}
            </button>
          </div>
        </form>
      </section>
    </section>
  )
}
