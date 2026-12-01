import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../auth/auth-context'
import { useUnreadCount } from '../notifications/useUnreadCount'

export interface LayoutContext {
  refreshUnread: () => Promise<void>
  unreadCount: number
}

export default function AppLayout() {
  const { user, logout } = useAuth()
  const { count, refresh } = useUnreadCount(10_000)
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false)

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `shrink-0 whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-medium transition ${
      isActive
        ? 'bg-brand-50 text-brand-700'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`

  function confirmLogout() {
    setLogoutDialogOpen(false)
    void logout()
  }

  const isStaff = user?.role === 'committee' || user?.role === 'admin'
  const isResident = user?.role === 'resident'
  const isSecurity = user?.role === 'security'
  const isAdmin = user?.role === 'admin'

  return (
    <div className="min-h-screen bg-brand-50/60 text-slate-900">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex min-h-[68px] items-center justify-between gap-4">
            <Link to="/" className="flex shrink-0 items-center gap-3 rounded-lg focus:outline-none focus:ring-4 focus:ring-brand-500/10">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-sm font-semibold text-white shadow-sm">
                M
              </span>
              <span className="text-base font-semibold tracking-tight text-slate-900">MyCondo</span>
            </Link>

            <div className="flex shrink-0 items-center gap-2 sm:gap-4">
              <Link
                to="/notifications"
                aria-label={`Notifications, ${count} unread`}
                className="relative rounded-xl p-2.5 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus:ring-4 focus:ring-brand-500/10"
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {count > 0 && (
                  <span className="absolute right-1 top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-semibold leading-none text-white ring-2 ring-white">
                    {count > 99 ? '99+' : count}
                  </span>
                )}
              </Link>

              <div className="hidden items-center gap-2 sm:flex">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-50 text-xs font-semibold uppercase text-brand-700" aria-hidden="true">
                  {user?.name?.trim().charAt(0) || 'U'}
                </span>
                <Link to="/account" className="hidden text-sm text-slate-600 hover:underline sm:inline">{user?.name}</Link>
              </div>

              <button
                type="button"
                onClick={() => setLogoutDialogOpen(true)}
                className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 focus:outline-none focus:ring-4 focus:ring-brand-500/10"
              >
                Sign out
              </button>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-100">
          <nav aria-label="Main navigation" className="mx-auto flex max-w-7xl gap-1.5 overflow-x-auto px-4 py-2 sm:flex-wrap sm:overflow-visible sm:px-6">
            {isResident && <NavLink to="/invoices" className={navClass}>Invoices</NavLink>}
            {isStaff && <NavLink to="/manage/payments" className={navClass}>Payments</NavLink>}
            {isStaff && <NavLink to="/manage/bookings" className={navClass}>Bookings</NavLink>}
            {isResident && <NavLink to="/bookings" className={navClass}>My bookings</NavLink>}
            <NavLink to="/announcements" className={navClass}>Announcements</NavLink>
            {isStaff && <NavLink to="/manage/units" className={navClass}>Units</NavLink>}
            {isStaff && <NavLink to="/manage/facilities" className={navClass}>Facilities</NavLink>}
            {isSecurity && <NavLink to="/gate" className={navClass}>Gate</NavLink>}
            {!isSecurity && <NavLink to="/complaints" className={navClass}>Complaints</NavLink>}
            {!isSecurity && <NavLink to="/visitors" className={navClass}>Visitors</NavLink>}
            {isAdmin && <NavLink to="/admin/users" className={navClass}>Users</NavLink>}
            {isAdmin && <NavLink to="/admin/activity" className={navClass}>Activity</NavLink>}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-9">
        <Outlet context={{ refreshUnread: refresh, unreadCount: count } satisfies LayoutContext} />
      </main>

      {logoutDialogOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 px-4 py-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setLogoutDialogOpen(false)
          }}
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="logout-dialog-title"
            aria-describedby="logout-dialog-description"
            className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
          >
            <h2 id="logout-dialog-title" className="text-lg font-semibold tracking-tight text-slate-900">Sign out of MyCondo?</h2>
            <p id="logout-dialog-description" className="mt-2 text-sm leading-6 text-slate-500">Are you sure you want to sign out?</p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                autoFocus
                onClick={() => setLogoutDialogOpen(false)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-4 focus:ring-brand-500/10"
              >
                Stay signed in
              </button>
              <button
                type="button"
                onClick={confirmLogout}
                className="rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 focus:outline-none focus:ring-4 focus:ring-brand-500/20"
              >
                Yes, sign out
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}

