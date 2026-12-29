import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './hooks/useAuth'
import ProtectedRoute from './components/ProtectedRoute'
import { LoginPage, SignupPage } from './pages/AuthPages'
import { EmployeeDashboard, EmployeeProfile, EmployeeAttendance, EmployeeLeave, EmployeePayroll } from './pages/employee/EmployeePages'
import { AdminDashboard, AdminEmployees, AdminEmployeeDetail, AdminAttendance, AdminLeaves, AdminPayroll, AdminsPage } from './pages/admin/AdminPages'

function App() {
  return <AuthProvider>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route element={<ProtectedRoute role="employee" />}>
          <Route path="/employee/dashboard" element={<EmployeeDashboard />} />
          <Route path="/employee/profile" element={<EmployeeProfile />} />
          <Route path="/employee/attendance" element={<EmployeeAttendance />} />
          <Route path="/employee/leave" element={<EmployeeLeave />} />
          <Route path="/employee/payroll" element={<EmployeePayroll />} />
        </Route>
        <Route element={<ProtectedRoute role="admin" />}>
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/employees" element={<AdminEmployees />} />
          <Route path="/admin/employees/:id" element={<AdminEmployeeDetail />} />
          <Route path="/admin/attendance" element={<AdminAttendance />} />
          <Route path="/admin/leaves" element={<AdminLeaves />} />
          <Route path="/admin/payroll" element={<AdminPayroll />} />
          <Route path="/admin/admins" element={<AdminsPage />} />
          <Route path="/payroll/admin" element={<Navigate to="/admin/payroll" replace />} />
        </Route>
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  </AuthProvider>
}

export default App
