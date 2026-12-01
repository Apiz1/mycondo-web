import { Route, Routes } from 'react-router-dom'
import { ProtectedRoute } from './auth/ProtectedRoute'
import AppLayout from './components/AppLayout'
import Home from './pages/Home'
import InvoiceDetail from './pages/InvoiceDetail'
import Invoices from './pages/Invoices'
import Login from './pages/Login'
import Notifications from './pages/Notifications'
import Bookings from './pages/Bookings'
import NewBooking from './pages/NewBooking'
import ComplaintDetail from './pages/ComplaintDetail'
import Complaints from './pages/Complaints'
import NewComplaint from './pages/NewComplaint'
import NewVisitor from './pages/NewVisitor'
import Visitors from './pages/Visitors'
import { RoleRoute } from './auth/RoleRoute'
import StaffBookings from './pages/staff/Bookings'
import StaffPayments from './pages/staff/Payments'
import Announcements from './pages/Announcements'
import StaffFacilities from './pages/staff/Facilities'
import StaffUnits from './pages/staff/Units'
import UnitResidents from './pages/staff/UnitResidents'
import Gate from './pages/Gate'
import ActivityLog from './pages/admin/ActivityLog'
import AdminUsers from './pages/admin/Users'
import Account from './pages/Account'
import NotFound from './pages/NotFound'


export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/account" element={<Account />} />
          <Route path="*" element={<NotFound />} />
          <Route path="/" element={<Home />} />
          <Route path="/invoices" element={<Invoices />} />
          <Route path="/invoices/:id" element={<InvoiceDetail />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/bookings" element={<Bookings />} />
          <Route path="/bookings/new" element={<NewBooking />} />
          <Route path="/complaints" element={<Complaints />} />
          <Route path="/complaints/new" element={<NewComplaint />} />
          <Route path="/complaints/:id" element={<ComplaintDetail />} />
          <Route path="/visitors" element={<Visitors />} />
          <Route path="/visitors/new" element={<NewVisitor />} />
          <Route path="/announcements" element={<Announcements />} />

          <Route element={<RoleRoute allow={['committee', 'admin']} />}>
            <Route path="/manage/payments" element={<StaffPayments />} />
            <Route path="/manage/bookings" element={<StaffBookings />} />
            <Route path="/manage/units" element={<StaffUnits />} />
            <Route path="/manage/units/:id" element={<UnitResidents />} />
            <Route path="/manage/facilities" element={<StaffFacilities />} />
          </Route>

          <Route element={<RoleRoute allow={['security', 'admin']} />}>
            <Route path="/gate" element={<Gate />} />
          </Route>

          <Route element={<RoleRoute allow={['admin']} />}>
            <Route path="/admin/users" element={<AdminUsers />} />
            <Route path="/admin/activity" element={<ActivityLog />} />
          </Route>
        </Route>
      </Route>
    </Routes>
  )
}