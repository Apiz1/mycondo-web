import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useAuth } from '../auth/auth-context'
import { ApiError, api } from '../lib/api'
import type { Announcement, Paginated } from '../types'

export default function Announcements() {
  const { user } = useAuth()
  const isStaff = user?.role === 'committee' || user?.role === 'admin'
  const [items, setItems] = useState<Announcement[]>([])
  const [page, setPage] = useState(1)
  const [lastPage, setLastPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [pinned, setPinned] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({})
  const [busy, setBusy] = useState(false)
  const [confirmPostOpen, setConfirmPostOpen] = useState(false)
  const [announcementToDelete, setAnnouncementToDelete] = useState<Announcement | null>(null)

  const load = useCallback(async (pageNumber: number) => {
    setLoading(true)
    try {
      const result = await api<Paginated<Announcement>>(`/announcements?page=${pageNumber}`)
      setItems((previous) => (pageNumber === 1 ? result.data : [...previous, ...result.data]))
      setPage(result.meta.current_page)
      setLastPage(result.meta.last_page)
    } catch {
      setError('Could not load announcements.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load(1)
  }, [load])

  function resetForm() {
    setEditingId(null)
    setTitle('')
    setBody('')
    setPinned(false)
    setFieldErrors({})
  }

  function startEdit(announcement: Announcement) {
    setEditingId(announcement.id)
    setTitle(announcement.title)
    setBody(announcement.body)
    setPinned(announcement.is_pinned)
    setFieldErrors({})
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!editingId) {
      setConfirmPostOpen(true)
      return
    }
    void saveAnnouncement()
  }

  async function saveAnnouncement() {
    setBusy(true)
    setError(null)
    setFieldErrors({})
    try {
      await api(editingId ? `/announcements/${editingId}` : '/announcements', {
        method: editingId ? 'PUT' : 'POST',
        body: { title, body, is_pinned: pinned },
      })
      resetForm()
      await load(1)
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message)
        setFieldErrors(err.errors)
      } else setError('Could not save the announcement.')
    } finally {
      setBusy(false)
    }
  }

  async function remove(id: number) {
    try {
      await api(`/announcements/${id}`, { method: 'DELETE' })
      setItems((previous) => previous.filter((announcement) => announcement.id !== id))
      setAnnouncementToDelete(null)
    } catch {
      setError('Could not delete the announcement.')
      setAnnouncementToDelete(null)
    }
  }

  const inputClass = 'mt-2 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10'
  const labelClass = 'block text-sm font-medium text-slate-700'

  return (
    <section className="mx-auto max-w-5xl space-y-6">
      <header>
        <p className="text-sm font-medium text-brand-700">Community</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">Announcements</h1>
        <p className="mt-2 text-sm text-slate-500">News and updates from your building.</p>
      </header>

      {error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </p>
      )}

      {isStaff && (
        <form onSubmit={submit} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5">
            <p className="text-sm font-medium text-brand-700">Staff workspace</p>
            <h2 className="mt-1 text-lg font-semibold text-slate-900">{editingId ? 'Edit announcement' : 'New announcement'}</h2>
          </div>

          <div className="space-y-4">
            <label className={labelClass}>
              Title
              <input value={title} maxLength={150} onChange={(event) => setTitle(event.target.value)} className={inputClass} required />
              {fieldErrors.title && <span className="mt-1.5 block text-sm font-normal text-red-700">{fieldErrors.title[0]}</span>}
            </label>

            <label className={labelClass}>
              Message
              <textarea value={body} maxLength={5000} onChange={(event) => setBody(event.target.value)} rows={4} className={`${inputClass} resize-y leading-6`} required />
              {fieldErrors.body && <span className="mt-1.5 block text-sm font-normal text-red-700">{fieldErrors.body[0]}</span>}
            </label>

            <div className="flex flex-col gap-4 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={pinned}
                    onChange={(event) => setPinned(event.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                  />
                  Pin to the top
                </label>
                {!editingId && <p className="mt-1.5 text-xs text-slate-500">Posting sends a notification to every active resident.</p>}
              </div>
              <div className="flex gap-2">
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
                  {busy ? 'Saving…' : editingId ? 'Save changes' : 'Post announcement'}
                </button>
              </div>
            </div>
          </div>
        </form>
      )}

      <section aria-label="Announcement list">
        <ul className="space-y-3">
          {items.map((announcement) => (
            <li key={announcement.id} className={`rounded-2xl border bg-white p-5 shadow-sm sm:p-6 ${announcement.is_pinned ? 'border-brand-200' : 'border-slate-200'}`}>
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    {announcement.is_pinned && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700">
                        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true"><path d="M10.8 1.7a.7.7 0 0 1 1 0l2.5 2.5a.7.7 0 0 1 0 1l-1.1 1.1-1.1-.2-2.3 2.3.3 2-1 1-3-3-4.3 4.3-.7-.7 4.3-4.3-3-3 1-1 2 .3 2.3-2.3-.2-1.1 1.1-1.1Z" /></svg>
                        Pinned
                      </span>
                    )}
                    <h2 className="text-lg font-semibold tracking-tight text-slate-900">{announcement.title}</h2>
                  </div>
                  <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-700">{announcement.body}</p>
                  <p className="mt-4 text-xs text-slate-400">
                    {announcement.author?.name || 'MyCondo'} · {new Date(announcement.created_at).toLocaleDateString('en-MY')}
                  </p>
                </div>

                {isStaff && (
                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => startEdit(announcement)}
                      className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setAnnouncementToDelete(announcement)}
                      className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                    >
                      Delete
                    </button>
                  </div>
                )}
              </div>
            </li>
          ))}

          {!loading && items.length === 0 && (
            <li className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center">
              <p className="font-medium text-slate-900">No announcements yet</p>
              <p className="mt-1 text-sm text-slate-500">Community updates will appear here.</p>
            </li>
          )}
          {loading && items.length === 0 && <li className="rounded-2xl border border-slate-200 bg-white px-5 py-10 text-center text-sm text-slate-500">Loading announcements…</li>}
        </ul>

        {loading && items.length > 0 && <p className="mt-4 text-center text-sm text-slate-500">Loading…</p>}
        {!loading && page < lastPage && (
          <div className="mt-5 flex justify-center">
            <button
              type="button"
              onClick={() => void load(page + 1)}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 focus:outline-none focus:ring-4 focus:ring-brand-500/10"
            >
              Load more announcements
            </button>
          </div>
        )}
      </section>
      {confirmPostOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 px-4 py-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setConfirmPostOpen(false)
          }}
        >
          <section role="alertdialog" aria-modal="true" aria-labelledby="post-confirm-title" aria-describedby="post-confirm-description" className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <h2 id="post-confirm-title" className="text-lg font-semibold tracking-tight text-slate-900">Post this announcement?</h2>
            <p id="post-confirm-description" className="mt-2 text-sm leading-6 text-slate-500">
              This will notify every active resident. Please make sure the title and message are ready to share.
            </p>
            {title.trim() && <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700">{title.trim()}</p>}
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" autoFocus onClick={() => setConfirmPostOpen(false)} className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50">Go back</button>
              <button type="button" disabled={busy} onClick={() => { setConfirmPostOpen(false); void saveAnnouncement() }} className="rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60">Yes, post</button>
            </div>
          </section>
        </div>
      )}

      {announcementToDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 px-4 py-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setAnnouncementToDelete(null)
          }}
        >
          <section role="alertdialog" aria-modal="true" aria-labelledby="delete-announcement-title" aria-describedby="delete-announcement-description" className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <h2 id="delete-announcement-title" className="text-lg font-semibold tracking-tight text-slate-900">Delete this announcement?</h2>
            <p id="delete-announcement-description" className="mt-2 text-sm leading-6 text-slate-500">
              Are you sure you want to delete “{announcementToDelete.title}”? This cannot be undone.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" autoFocus onClick={() => setAnnouncementToDelete(null)} className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50">Keep announcement</button>
              <button type="button" onClick={() => void remove(announcementToDelete.id)} className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700">Yes, delete</button>
            </div>
          </section>
        </div>
      )}
    </section>
  )
}

