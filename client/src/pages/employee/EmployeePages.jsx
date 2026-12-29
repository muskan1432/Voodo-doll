import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import AppLayout from '../../layouts/AppLayout'
import api from '../../services/api'
import { date, money, time, errorMessage } from '../../services/format'

function useRequest(url) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  useEffect(() => { api.get(url).then((res) => setData(res.data)).catch((err) => setError(errorMessage(err))).finally(() => setLoading(false)) }, [url])
  return { data, setData, error, setError, loading }
}

export function EmployeeDashboard() {
  const { data, error, loading } = useRequest('/employee/dashboard')
  const employee = data?.employee
  if (loading) return <div className="route-loading">Loading...</div>
  return <div className="page-employee-dashboard"><AppLayout title="Dashboard" subtitle={`Welcome back, ${employee?.name || ''}`} active="/employee/dashboard" headerExtra={employee ? <div className="user-badge">{employee.profilePicture ? <img src={employee.profilePicture} alt="Profile" style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} /> : employee.name.charAt(0).toUpperCase()}</div> : null}>
    {error && <div className="error">{error}</div>}
    {employee && <>
      <section className="stats">
        <div className="card"><span className="card-label">Employee ID</span><strong>{employee.employeeId}</strong></div>
        <div className="card"><span className="card-label">Department</span><strong>{employee.department || 'Not assigned'}</strong></div>
        <div className="card"><span className="card-label">Job Title</span><strong>{employee.jobTitle || 'Employee'}</strong></div>
        <div className="card"><span className="card-label">Salary</span><strong>₹{money(employee.salary)}</strong></div>
      </section>
      <section className="content-grid">
        <div className="panel"><div className="panel-header"><h2>Quick Actions</h2></div><div className="quick-actions">
          <Link to="/employee/attendance" className="action"><span>📅</span><div><strong>Attendance</strong><small>View your attendance</small></div></Link>
          <Link to="/employee/leave" className="action"><span>📝</span><div><strong>Apply Leave</strong><small>Submit a leave request</small></div></Link>
          <Link to="/employee/payroll" className="action"><span>💰</span><div><strong>Payroll</strong><small>View salary details</small></div></Link>
          <Link to="/employee/profile" className="action"><span>👤</span><div><strong>My Profile</strong><small>View your information</small></div></Link>
        </div></div>
        <div className="panel"><div className="panel-header"><h2>Employee Information</h2></div><div className="info-list">
          <div><span>Name</span><strong>{employee.name}</strong></div><div><span>Email</span><strong>{employee.email}</strong></div><div><span>Phone</span><strong>{employee.phone || 'Not provided'}</strong></div><div><span>Joining Date</span><strong>{date(employee.joiningDate)}</strong></div>
        </div></div>
      </section>
    </>}
  </AppLayout></div>
}

export function EmployeeProfile() {
  const { data, setData, error, setError, loading } = useRequest('/employee/profile')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [form, setForm] = useState({ phone: '', address: '' })
  useEffect(() => { if (data?.employee) setForm({ phone: data.employee.phone || '', address: data.employee.address || '' }) }, [data])
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError(''); setMessage('')
    const formElement = event.currentTarget
    const body = new FormData(formElement)
    try { const response = await api.put('/employee/profile', body); setData({ employee: response.data.employee }); setMessage(response.data.message) }
    catch (err) { setError(errorMessage(err)) } finally { setBusy(false) }
  }
  if (loading) return <div className="route-loading">Loading...</div>
  const employee = data?.employee
  return <div className="page-employee-profile"><AppLayout title="My Profile" subtitle="View and manage your employee information" active="/employee/profile">
    {error && <div className="error">{error}</div>}
    {employee && <div className="panel profile-panel">
      {message && <div className="success">{message}</div>}
      <div className="profile-header"><div className="profile-avatar">{employee.profilePicture ? <img src={employee.profilePicture} alt="Profile picture" /> : employee.name.charAt(0).toUpperCase()}</div><div><h2>{employee.name}</h2><p>{employee.jobTitle || 'Employee'}</p></div></div>
      <div className="profile-grid">
        <div className="profile-field"><label>Employee ID</label><p>{employee.employeeId}</p></div>
        <div className="profile-field"><label>Email</label><p>{employee.email}</p></div>
        <div className="profile-field"><label>Department</label><p>{employee.department || 'Not assigned'}</p></div>
        <div className="profile-field"><label>Job Title</label><p>{employee.jobTitle || 'Not assigned'}</p></div>
        <div className="profile-field"><label>Salary</label><p>₹{money(employee.salary)}</p></div>
        <div className="profile-field"><label>Joining Date</label><p>{date(employee.joiningDate)}</p></div>
      </div>
      <div className="editable"><h2>Edit Personal Information</h2><form onSubmit={submit} encType="multipart/form-data">
        <div className="form-group"><label>Phone Number</label><input type="tel" name="phone" value={form.phone} placeholder="Enter phone number" onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
        <div className="form-group"><label>Address</label><textarea name="address" value={form.address} placeholder="Enter your address" onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
        <div className="form-group"><label>Profile Picture</label><input type="file" name="profilePicture" accept="image/jpeg,image/png,image/webp" /><small style={{ color: '#6b7280' }}>JPG, PNG or WebP. Maximum 5 MB.</small></div>
        <button type="submit" className="save-btn" disabled={busy}>{busy ? 'Saving...' : 'Save Changes'}</button>
      </form></div>
    </div>}
  </AppLayout></div>
}

export function EmployeeAttendance() {
  const { data, setData, error, setError, loading } = useRequest('/employee/attendance')
  const [busy, setBusy] = useState(false)
  async function mark(action) {
    setBusy(true); setError('')
    try { await api.post(`/employee/attendance/${action}`); const response = await api.get('/employee/attendance'); setData(response.data) }
    catch (err) { setError(errorMessage(err)) } finally { setBusy(false) }
  }
  if (loading) return <div className="route-loading">Loading...</div>
  const { records = [], todayRecord } = data || {}
  return <div className="page-employee-attendance"><AppLayout title="Attendance" subtitle="Track your daily attendance" active="/employee/attendance">
    {error && <div className="error">{error}</div>}
    <div className="panel"><h2>Today's Attendance</h2><div className="attendance-actions">
      <form onSubmit={(e) => { e.preventDefault(); mark('check-in') }}><button className="btn btn-primary" type="submit" disabled={busy || Boolean(todayRecord?.checkIn)}>Check In</button></form>
      <form onSubmit={(e) => { e.preventDefault(); mark('check-out') }}><button className="btn btn-secondary" type="submit" disabled={busy || !todayRecord?.checkIn || Boolean(todayRecord?.checkOut)}>Check Out</button></form>
    </div>
    {todayRecord && <div style={{ marginTop: 20 }}><p>Check-in: <strong>{todayRecord.checkIn ? time(todayRecord.checkIn) : 'Not yet'}</strong></p><p>Check-out: <strong>{todayRecord.checkOut ? time(todayRecord.checkOut) : 'Not yet'}</strong></p></div>}
    </div>
    <div className="panel" style={{ marginTop: 20 }}><div className="panel-header"><h2>Attendance History</h2></div><div className="table-container"><table><thead><tr><th>Date</th><th>Check In</th><th>Check Out</th><th>Status</th></tr></thead><tbody>
      {records.length === 0 ? <tr><td colSpan="4">No attendance records yet.</td></tr> : records.map((record) => <tr key={record._id}><td>{date(record.date)}</td><td>{time(record.checkIn)}</td><td>{time(record.checkOut)}</td><td><span className={`status ${record.status === 'Present' ? 'present' : 'absent'}`}>{record.status}</span></td></tr>)}
    </tbody></table></div></div>
  </AppLayout></div>
}

export function EmployeeLeave() {
  const { data, setData, error, setError, loading } = useRequest('/employee/leave')
  const [busy, setBusy] = useState(false)
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError('')
    const form = Object.fromEntries(new FormData(event.currentTarget).entries())
    const formElement = event.currentTarget
    try { await api.post('/employee/leave/apply', form); const response = await api.get('/employee/leave'); setData(response.data); formElement.reset() }
    catch (err) { setError(errorMessage(err)) } finally { setBusy(false) }
  }
  if (loading) return <div className="route-loading">Loading...</div>
  const leaves = data?.leaves || []
  return <div className="page-employee-leave"><AppLayout title="Leave Management" subtitle="Apply for leave and track your requests" active="/employee/leave">
    {error && <div className="error">{error}</div>}
    <div className="panel"><div className="panel-header"><h2>Apply for Leave</h2></div><form onSubmit={submit}><div className="form-grid">
      <div className="form-group"><label>Leave Type</label><select name="type" required defaultValue=""><option value="">Select leave type</option><option value="Casual">Casual Leave</option><option value="Sick">Sick Leave</option><option value="Paid">Paid Leave</option><option value="Unpaid">Unpaid Leave</option></select></div>
      <div className="form-group"><label>Start Date</label><input type="date" name="startDate" required /></div>
      <div className="form-group"><label>End Date</label><input type="date" name="endDate" required /></div>
      <div className="form-group full"><label>Reason</label><textarea name="reason" placeholder="Enter reason for leave..." required /></div>
    </div><button className="submit-btn" type="submit" disabled={busy}>{busy ? 'Submitting...' : 'Submit Leave Request'}</button></form></div>
    <div className="panel" style={{ marginTop: 20 }}><div className="panel-header"><h2>My Leave Requests</h2></div><div className="table-container"><table><thead><tr><th>Type</th><th>From</th><th>To</th><th>Reason</th><th>Status</th><th>Admin Comment</th></tr></thead><tbody>
      {leaves.length === 0 ? <tr><td colSpan="6">No leave requests yet.</td></tr> : leaves.map((leave) => <tr key={leave._id}><td>{leave.type}</td><td>{date(leave.startDate)}</td><td>{date(leave.endDate)}</td><td>{leave.reason}</td><td><span className={`status ${leave.status.toLowerCase()}`}>{leave.status}</span></td><td>{leave.adminComment ? <span className="admin-comment">{leave.adminComment}</span> : <span className="no-comment">—</span>}</td></tr>)}
    </tbody></table></div></div>
  </AppLayout></div>
}

export function EmployeePayroll() {
  const { data, error, loading } = useRequest('/employee/payroll')
  if (loading) return <div className="route-loading">Loading...</div>
  const salaries = data?.salaries || []; const latestSalary = data?.latestSalary
  return <div className="page-employee-payroll"><AppLayout title="Payroll" subtitle="View your salary and payroll information" active="/employee/payroll">
    {error && <div className="error">{error}</div>}
    {latestSalary ? <><section className="salary-summary">
      <div className="salary-card"><span>Basic Salary</span><strong>₹{money(latestSalary.basicSalary)}</strong></div><div className="salary-card"><span>Allowances</span><strong>₹{money(latestSalary.allowances)}</strong></div><div className="salary-card"><span>Deductions</span><strong>₹{money(latestSalary.deductions)}</strong></div>
    </section><div className="salary-card net-card" style={{ marginBottom: 20 }}><span>Net Salary</span><strong>₹{money(latestSalary.netSalary)}</strong><p style={{ marginTop: 8, color: '#6b7280' }}>Payroll for {latestSalary.month}</p></div></> : <div className="panel"><h2>No payroll records yet</h2><p style={{ marginTop: 8, color: '#6b7280' }}>Your payroll information will appear here once it has been processed.</p></div>}
    <div className="panel" style={{ marginTop: 20 }}><div className="panel-header"><h2>Payroll History</h2></div><div className="table-container"><table><thead><tr><th>Month</th><th>Basic</th><th>Allowances</th><th>Deductions</th><th>Net Salary</th><th>Status</th></tr></thead><tbody>
      {salaries.length === 0 ? <tr><td colSpan="6">No payroll records available.</td></tr> : salaries.map((salary) => <tr key={salary._id}><td>{salary.month}</td><td>₹{money(salary.basicSalary)}</td><td>₹{money(salary.allowances)}</td><td>₹{money(salary.deductions)}</td><td><strong>₹{money(salary.netSalary)}</strong></td><td><span className="status">{salary.status}</span></td></tr>)}
    </tbody></table></div></div>
  </AppLayout></div>
}
