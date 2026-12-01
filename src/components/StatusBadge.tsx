const GREEN = 'bg-green-100 text-green-800'
const AMBER = 'bg-amber-100 text-amber-800'
const RED = 'bg-red-100 text-red-800'
const BLUE = 'bg-blue-100 text-blue-800'
const GREY = 'bg-slate-100 text-slate-700'

const STYLES: Record<string, string> = {
  // money
  paid: GREEN, approved: GREEN, unpaid: AMBER, pending: AMBER, overdue: RED, rejected: RED,
  // complaints
  open: AMBER, in_progress: BLUE, resolved: GREEN, closed: GREY,
  // visitors
  checked_in: BLUE, checked_out: GREY, cancelled: GREY,
  // accounts
  active: GREEN, inactive: RED,
}

export default function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
        STYLES[status] ?? GREY
      }`}
    >
      {status.replace('_', ' ')}
    </span>
  )
}