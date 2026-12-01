import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useAuth } from '../../auth/auth-context'
import StatusBadge from '../../components/StatusBadge'
import { ApiError, api } from '../../lib/api'
import type { Paginated, Role, User, Wrapped } from '../../types'

const ROLES: Role[] = ['admin', 'committee', 'resident', 'security']

export default function AdminUsers() {
  const { user: me } = useAuth()
  const [items, setItems] = useState<User[]>([])
  const [page, setPage] = useState(1)
  const [lastPage, setLastPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [roleFilter, setRoleFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [search, setSearch] = useState('')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<'committee' | 'security'>('security')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({})
  const [busy, setBusy] = useState(false)
  const [resettingId, setResettingId] = useState<number | null>(null)
  const [newPassword, setNewPassword] = useState('')

  const load = useCallback(async (pageNumber: number) => {
    setLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams({ page: String(pageNumber) })
      if (roleFilter) params.set('role', roleFilter)
      if (statusFilter) params.set('status', statusFilter)
      if (search.trim()) params.set('search', search.trim())

      const result = await api<Paginated<User>>(`/users?${params}`)
      setItems((previous) => (pageNumber === 1 ? result.data : [...previous, ...result.data]))
      setPage(result.meta.current_page)
      setLastPage(result.meta.last_page)
    } catch {
      setError('Could not load users.')
    } finally {
      setLoading(false)
    }
  }, [roleFilter, statusFilter, search])

  // Reload when a filter changes; typing in the search box waits half a second.
  useEffect(() => {
    const timer = window.setTimeout(() => void load(1), 400)
    return () => window.clearTimeout(timer)
  }, [load])

  async function create(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    setFieldErrors({})
    try {
      await api('/users', { method: 'POST', body: { name, email, role, password } })
      setName('')
      setEmail('')
      setPassword('')
      await load(1)
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message)
        setFieldErrors(err.errors)
      } else setError('Could not create the account.')
    } finally {
      setBusy(false)
    }
  }

  async function setActive(target: User, active: boolean) {
    setError(null)
    try {
      const result = await api<Wrapped<User>>(`/users/${target.id}/${active ? 'activate' : 'deactivate'}`, { method: 'PATCH' })
      setItems((previous) => previous.map((item) => (item.id === target.id ? result.data : item)))
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not update the account.')
    }
  }

  async function resetPassword(target: User) {
    setError(null)
    try {
      await api(`/users/${target.id}/reset-password`, { method: 'POST', body: { password: newPassword } })
      setResettingId(null)
      setNewPassword('')
    } catch (err) {
      setError(err instanceof ApiError ? (err.errors.password?.[0] ?? err.message) : 'Could not reset the password.')
    }
  }

  const inputClass = 'mt-2 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10'
  const labelClass = 'block text-sm font-medium text-slate-700'

  return (
    <section className="mx-auto max-w-5xl space-y-6">
      <header>
        <p className="text-sm font-medium text-brand-700">Admin workspace</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">Users</h1>
        <p className="mt-2 text-sm text-slate-500">Manage staff access and find accounts across your community.</p>
      </header>

      {error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </p>
      )}

      <form onSubmit={create} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5">
          <h2 className="text-base font-semibold text-slate-900">New staff account</h2>
          <p className="mt-1 text-sm text-slate-500">Residents are added from their unit’s residents page.</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className={labelClass}>
            Name
            <input value={name} onChange={(event) => setName(event.target.value)} className={inputClass} autoComplete="name" required />
            {fieldErrors.name && <span className="mt-1.5 block text-sm font-normal text-red-700">{fieldErrors.name[0]}</span>}
          </label>
          <label className={labelClass}>
            Email
            <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} className={inputClass} autoComplete="email" required />
            {fieldErrors.email && <span className="mt-1.5 block text-sm font-normal text-red-700">{fieldErrors.email[0]}</span>}
          </label>
          <label className={labelClass}>
            Role
            <select value={role} onChange={(event) => setRole(event.target.value as 'committee' | 'security')} className={inputClass}>
              <option value="security">Security</option>
              <option value="committee">Committee</option>
            </select>
            {fieldErrors.role && <span className="mt-1.5 block text-sm font-normal text-red-700">{fieldErrors.role[0]}</span>}
          </label>
          <label className={labelClass}>
            Temporary password
            <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} className={inputClass} autoComplete="new-password" required />
            {fieldErrors.password && <span className="mt-1.5 block text-sm font-normal text-red-700">{fieldErrors.password[0]}</span>}
          </label>
        </div>

        <div className="mt-5 flex justify-end border-t border-slate-100 pt-4">
          <button type="submit" disabled={busy} className="rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 focus:outline-none focus:ring-4 focus:ring-brand-500/20 disabled:cursor-not-allowed disabled:opacity-60">
            {busy ? 'Creating…' : 'Create account'}
          </button>
        </div>
      </form>

      <section aria-labelledby="all-users-heading">
        <div className="mb-4">
          <h2 id="all-users-heading" className="text-lg font-semibold text-slate-900">All users</h2>
          <p className="mt-1 text-sm text-slate-500">Search by name or email, then narrow the list by role or status.</p>
        </div>

        <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-[minmax(0,1fr)_180px_160px]">
          <label className="sr-only" htmlFor="user-search">Search name or email</label>
          <input id="user-search" placeholder="Search name or email" value={search} onChange={(event) => setSearch(event.target.value)} className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10" />
          <label className="sr-only" htmlFor="role-filter">Filter by role</label>
          <select id="role-filter" value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)} className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-700 outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10">
            <option value="">All roles</option>
            {ROLES.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
          <label className="sr-only" htmlFor="status-filter">Filter by status</label>
          <select id="status-filter" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-700 outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10">
            <option value="">Any status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        <ul className="mt-4 space-y-3">
          {items.map((account) => (
            <li key={account.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-sm font-semibold uppercase text-brand-700" aria-hidden="true">
                    {account.name.trim().charAt(0) || 'U'}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-slate-900">{account.name}</h3>
                      {account.id === me?.id && <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700">You</span>}
                      <StatusBadge status={account.status} />
                    </div>
                    <p className="mt-1 break-words text-sm text-slate-500">{account.email}</p>
                    <p className="mt-1 text-xs capitalize text-slate-400">{account.role}</p>
                  </div>
                </div>

                {account.id !== me?.id && (
                  <div className="flex flex-wrap gap-2">
                    {account.status === 'active' ? (
                      <button type="button" onClick={() => void setActive(account, false)} className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:border-amber-200 hover:bg-amber-50 hover:text-amber-800">
                        Deactivate
                      </button>
                    ) : (
                      <button type="button" onClick={() => void setActive(account, true)} className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-800">
                        Reactivate
                      </button>
                    )}
                    <button type="button" onClick={() => { setResettingId(account.id); setNewPassword('') }} className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50">
                      Reset password
                    </button>
                  </div>
                )}
              </div>

              {resettingId === account.id && (
                <div className="mt-5 border-t border-slate-100 pt-4">
                  <label className={labelClass}>
                    New password
                    <input type="password" placeholder="Enter a new password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} className={inputClass} autoComplete="new-password" />
                  </label>
                  <div className="mt-3 flex justify-end gap-2">
                    <button type="button" onClick={() => { setResettingId(null); setNewPassword('') }} className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50">Cancel</button>
                    <button type="button" onClick={() => void resetPassword(account)} disabled={!newPassword} className="rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50">Save password</button>
                  </div>
                </div>
              )}
            </li>
          ))}

          {!loading && items.length === 0 && (
            <li className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center">
              <p className="font-medium text-slate-900">No users match</p>
              <p className="mt-1 text-sm text-slate-500">Try changing your search or filters.</p>
            </li>
          )}
          {loading && items.length === 0 && <li className="rounded-2xl border border-slate-200 bg-white px-5 py-10 text-center text-sm text-slate-500">Loading users…</li>}
        </ul>

        {loading && items.length > 0 && <p className="mt-4 text-center text-sm text-slate-500">Loading…</p>}
        {!loading && page < lastPage && (
          <div className="mt-5 flex justify-center">
            <button type="button" onClick={() => void load(page + 1)} className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 focus:outline-none focus:ring-4 focus:ring-brand-500/10">
              Load more users
            </button>
          </div>
        )}
      </section>
    </section>
  )
}
