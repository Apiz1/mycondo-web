export type Role = 'admin' | 'committee' | 'resident' | 'security'
export type InvoiceStatus = 'unpaid' | 'overdue' | 'paid'
export type PaymentStatus = 'pending' | 'approved' | 'rejected' | 'cancelled'
export type PaymentMethod = 'transfer' | 'billplz' | 'stripe'
export type BookingStatus = 'pending' | 'approved' | 'rejected' | 'cancelled'
export type ComplaintStatus = 'open' | 'in_progress' | 'resolved' | 'closed'
export type VisitorStatus = 'pending' | 'checked_in' | 'checked_out' | 'cancelled'

export interface User {
  id: number
  name: string
  email: string
  role: Role
  status: string
  phone?: string | null
}

export interface AppNotification {
  id: string
  type: string | null
  title: string | null
  message: string | null
  data: Record<string, unknown>
  read_at: string | null
  created_at: string
}

export interface Paginated<T> {
  data: T[]
  meta: { current_page: number; last_page: number; total: number }
}

export interface Payment {
    id: number
    invoice_id: number
    method: PaymentMethod
    amount: string
    status: PaymentStatus
    note: string | null
    review_note: string | null
    submitted_at: string
    reviewed_at: string | null
    payment_url?: string
    payer?: { id: number; name: string }
    invoice?: Invoice
  }

export interface Invoice {
    id: number
    period: string // "2026-11"
    amount: string
    due_date: string // "2026-11-15"
    status: InvoiceStatus
    payments?: Payment[]
    unit?: { id: number; label?: string }
  }

export interface Wrapped<T> {
    data: T
  }

  export interface Facility {
    id: number
    name: string
    open_time: string
    close_time: string
    max_duration_minutes: number
    needs_approval: boolean
    is_active: boolean 
  }

  export interface Booking {
    id: number
    facility?: Facility
    start_at: string
    end_at: string
    status: BookingStatus
    purpose: string | null
    review_note: string | null
    user?: { id: number; name: string }
  }

  export interface Availability {
    facility_id: number
    date: string
    open_time: string
    close_time: string
    booked: { start_at: string; end_at: string; status: BookingStatus }[]
  }

  export interface ComplaintComment {
    id: number
    body: string
    created_at: string
    author?: { id: number; name: string; role: Role }
  }

  export interface Complaint {
    id: number
    category: string
    title: string
    description: string
    status: ComplaintStatus
    has_photo: boolean
    unit?: { id: number }
    reporter?: { id: number; name: string }
    comments?: ComplaintComment[]
    created_at?: string
  }

export interface Visitor {
  id: number
  name: string
  vehicle_plate: string | null
  visit_date: string // "2026-12-01"
  status: VisitorStatus
  expired: boolean // a pending pass whose date has passed
  code?: string // only residents receive it
  unit?: { id: number; label: string }
  checked_in_at: string | null
  checked_out_at: string | null
}

export interface UnitType {
  id: number
  name: string
  monthly_fee?: string
}

export interface Unit {
  id: number
  block: string | null
  unit_number: string
  label: string
  unit_type?: UnitType
}

export interface Residency {
  id: number
  relationship: 'owner' | 'tenant'
  moved_in_at: string | null
  moved_out_at: string | null
  is_current: boolean
  user?: { id: number; name: string; email: string; phone: string | null }
}

export interface Announcement {
  id: number
  title: string
  body: string
  is_pinned: boolean
  author?: { id: number; name: string }
  created_at: string
}

export interface GateVisitor {
  id: number
  name: string
  vehicle_plate: string | null
  visit_date: string
  status: VisitorStatus
  unit?: { id: number; label: string }
  checked_in_at: string | null
  checked_out_at: string | null
}

export interface ActivityLogEntry {
  id: number
  action: string
  category: string
  description: string
  meta: Record<string, unknown> | null
  ip_address: string | null
  user?: { id: number; name: string; role: Role } | null
  created_at: string
}