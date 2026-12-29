import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import AppLayout from '../../layouts/AppLayout'
import api from '../../services/api'
import { date, money, time, errorMessage } from '../../services/format'

function useAdminData(url) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  useEffect(() => { setLoading(true); api.get(url).then((res) => setData(res.data)).catch((err) => setError(errorMessage(err))).finally(() => setLoading(false)) }, [url])
  return { data, setData, error, setError, loading }
}

export function AdminDashboard() {
  const { data, error, loading } = useAdminData('/admin/dashboard')
  if (loading) return <div className="route-loading">Loading...</div>
  const { employeeCount = 0, pendingLeaves = 0, todayAttendance = 0, employees = [] } = data || {}
  return <div className="page-admin-dashboard"><AppLayout title="Admin Dashboard" subtitle="Welcome to Voodo administration" active="/admin/dashboard" headerExtra={<div className="user-badge">A</div>}>
    {error && <div className="error">{error}</div>}
    <section className="admin-stats">
      <div className="admin-stat"><span>Total Employees</span><strong>{employeeCount}</strong></div>
      <div className="admin-stat"><span>Present Today</span><strong>{todayAttendance}</strong></div>
      <div className="admin-stat"><span>Pending Leave Requests</span><strong>{pendingLeaves}</strong></div>
    </section>
    <section className="quick-actions">
      <Link to="/admin/employees" className="quick-action"><div className="icon">👥</div><strong>Manage Employees</strong><small>View and update employee information</small></Link>
      <Link to="/admin/leaves" className="quick-action"><div className="icon">📝</div><strong>Leave Requests</strong><small>Review and approve employee leaves</small></Link>
      <Link to="/admin/payroll" className="quick-action"><div className="icon">💰</div><strong>Payroll</strong><small>Manage employee salary information</small></Link>
    </section>
    <div className="panel"><div className="panel-header"><h2>Recent Employees</h2></div><div className="table-container"><table><thead><tr><th>Employee ID</th><th>Name</th><th>Department</th><th>Job Title</th><th>Action</th></tr></thead><tbody>
      {employees.length === 0 ? <tr><td colSpan="5" className="empty-state">No employees registered yet.</td></tr> : employees.map((employee) => <tr key={employee._id}><td>{employee.employeeId}</td><td><strong>{employee.name}</strong></td><td>{employee.department || 'Not assigned'}</td><td>{employee.jobTitle || 'Employee'}</td><td><Link className="view-btn" to={`/admin/employees/${employee._id}`}>View</Link></td></tr>)}
    </tbody></table></div></div>
  </AppLayout></div>
}

export function AdminEmployees() {
  const [searchParams, setSearchParams] = useSearchParams()
  const search = searchParams.get('search') || ''
  const [input, setInput] = useState(search)
  const { data, error, loading } = useAdminData(`/admin/employees${search ? `?search=${encodeURIComponent(search)}` : ''}`)
  useEffect(() => setInput(search), [search])
  if (loading) return <div className="route-loading">Loading...</div>
  const employees = data?.employees || []
  return <div className="page-admin-employees"><AppLayout title="Employees" subtitle="Manage employee information" active="/admin/employees">
    {error && <div className="error">{error}</div>}
    <div className="panel"><div className="panel-header"><h2>Employee Directory</h2><p className="employee-count">{employees.length} employee(s)</p>
      <form className="search-form" onSubmit={(e) => { e.preventDefault(); setSearchParams(input.trim() ? { search: input.trim() } : {}) }}><input type="text" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Search by name, employee ID or email..." /><button type="submit">Search</button>{search && <Link to="/admin/employees" className="clear-search">Clear</Link>}</form>
    </div><div className="table-container"><table><thead><tr><th>Employee ID</th><th>Name</th><th>Email</th><th>Department</th><th>Job Title</th><th>Action</th></tr></thead><tbody>
      {employees.length === 0 ? <tr><td colSpan="6" className="empty-state">{search ? `No employees found for "${search}".` : 'No employees registered yet.'}</td></tr> : employees.map((employee) => <tr key={employee._id}><td>{employee.employeeId}</td><td><strong>{employee.name}</strong></td><td>{employee.email}</td><td>{employee.department || 'Not assigned'}</td><td>{employee.jobTitle || 'Employee'}</td><td><Link className="view-btn" to={`/admin/employees/${employee._id}`}>Manage</Link></td></tr>)}
    </tbody></table></div></div>
  </AppLayout></div>
}

export function AdminEmployeeDetail() {
  const { id } = useParams()
  const { data, error, setError, loading } = useAdminData(`/admin/employees/${id}`)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [form, setForm] = useState(null)
  useEffect(() => { if (data?.employee) setForm({ name: data.employee.name || '', phone: data.employee.phone || '', address: data.employee.address || '', department: data.employee.department || '', jobTitle: data.employee.jobTitle || '', salary: data.employee.salary || 0 }) }, [data])
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError(''); setMessage('')
    try { const { data: response } = await api.put(`/admin/employees/${id}`, form); setMessage(response.message) }
    catch (err) { setError(errorMessage(err)) } finally { setBusy(false) }
  }
  if (loading || !form) return <div className="route-loading">Loading...</div>
  const { employee, attendance = [], leaves = [] } = data || {}
  return <div className="page-admin-employee-detail"><AppLayout title={employee?.name || 'Employee'} subtitle={employee?.employeeId} active="/admin/employees">
    {error && <div className="error">{error}</div>}{message && <div className="success">{message}</div>}
    <div className="panel"><div className="panel-header"><h2>Employee Information</h2></div><form onSubmit={submit}><div className="profile-grid">
      <div className="field"><label>Full Name</label><input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
      <div className="field"><label>Email</label><input type="email" value={employee.email} disabled /></div>
      <div className="field"><label>Phone</label><input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
      <div className="field"><label>Department</label><input type="text" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} /></div>
      <div className="field"><label>Job Title</label><input type="text" value={form.jobTitle} onChange={(e) => setForm({ ...form, jobTitle: e.target.value })} /></div>
      <div className="field"><label>Salary</label><input type="number" min="0" value={form.salary} onChange={(e) => setForm({ ...form, salary: e.target.value })} /></div>
      <div className="field full"><label>Address</label><textarea value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
    </div><button type="submit" className="save-btn" disabled={busy}>{busy ? 'Saving...' : 'Save Changes'}</button></form></div>
    <div className="panel" style={{ marginTop: 20 }}><div className="panel-header"><h2>Recent Attendance</h2></div><div className="table-container"><table><thead><tr><th>Date</th><th>Check In</th><th>Check Out</th><th>Status</th></tr></thead><tbody>
      {attendance.length === 0 ? <tr><td colSpan="4">No attendance records.</td></tr> : attendance.map((record) => <tr key={record._id}><td>{date(record.date)}</td><td>{time(record.checkIn)}</td><td>{time(record.checkOut)}</td><td>{record.status}</td></tr>)}
    </tbody></table></div></div>
    <div className="panel" style={{ marginTop: 20 }}><div className="panel-header"><h2>Leave History</h2></div><div className="table-container"><table><thead><tr><th>Type</th><th>From</th><th>To</th><th>Reason</th><th>Status</th></tr></thead><tbody>
      {leaves.length === 0 ? <tr><td colSpan="5">No leave records.</td></tr> : leaves.map((leave) => <tr key={leave._id}><td>{leave.type}</td><td>{date(leave.startDate)}</td><td>{date(leave.endDate)}</td><td>{leave.reason}</td><td><span className={`status ${leave.status.toLowerCase()}`}>{leave.status}</span></td></tr>)}
    </tbody></table></div></div>
  </AppLayout></div>
}

export function AdminAttendance() {
  const { data, error, loading } = useAdminData('/admin/attendance')
  if (loading) return <div className="route-loading">Loading...</div>
  const attendance = data?.attendance || []
  return <div className="page-admin-attendance"><AppLayout title="Attendance" subtitle="Monitor employee attendance" active="/admin/attendance">
    {error && <div className="error">{error}</div>}
    <div className="panel"><div className="panel-header"><h2>Attendance Records</h2></div><div className="table-container"><table><thead><tr><th>Employee</th><th>Department</th><th>Date</th><th>Check In</th><th>Check Out</th><th>Status</th></tr></thead><tbody>
      {attendance.length === 0 ? <tr><td colSpan="6" className="empty-state">No attendance records available.</td></tr> : attendance.map((record) => <tr key={record._id}><td><strong>{record.employee?.name || 'Unknown'}</strong><br /><small>{record.employee?.employeeId || '-'}</small></td><td>{record.employee?.department || '-'}</td><td>{date(record.date)}</td><td>{time(record.checkIn)}</td><td>{time(record.checkOut)}</td><td><span className={`status ${record.status.toLowerCase().replace(' ', '-')}`}>{record.status}</span></td></tr>)}
    </tbody></table></div></div>
  </AppLayout></div>
}

export function AdminLeaves() {
  const { data, setData, error, setError, loading } = useAdminData('/admin/leaves')
  const [comments, setComments] = useState({})
  const [busyId, setBusyId] = useState('')
  async function decide(id, decision) {
    setBusyId(id); setError('')
    try { await api.post(`/admin/leaves/${id}/${decision}`, { adminComment: comments[id] || '' }); const { data: next } = await api.get('/admin/leaves'); setData(next) }
    catch (err) { setError(errorMessage(err)) } finally { setBusyId('') }
  }
  if (loading) return <div className="route-loading">Loading...</div>
  const leaves = data?.leaves || []
  return <div className="page-admin-leaves"><AppLayout title="Leave Requests" subtitle="Review and manage employee leave applications" active="/admin/leaves">
    {error && <div className="error">{error}</div>}
    <div className="panel"><div className="panel-header"><h2>Employee Leave Requests</h2></div><div className="table-container"><table><thead><tr><th>Employee</th><th>Department</th><th>Type</th><th>Dates</th><th>Reason</th><th>Status</th><th>Action</th></tr></thead><tbody>
      {leaves.length === 0 ? <tr><td colSpan="7" className="empty-state">No leave requests found.</td></tr> : leaves.map((leave) => <tr key={leave._id}>
        <td><strong>{leave.employee?.name || 'Unknown'}</strong><br /><small>{leave.employee?.employeeId || '-'}</small></td><td>{leave.employee?.department || '-'}</td><td>{leave.type}</td><td>{date(leave.startDate)} - {date(leave.endDate)}</td><td>{leave.reason}</td><td><span className={`status ${leave.status.toLowerCase()}`}>{leave.status}</span></td>
        <td>{leave.status === 'Pending' ? <div className="leave-action"><form onSubmit={(e) => { e.preventDefault(); decide(leave._id, 'approve') }}><textarea rows="2" placeholder="Add admin comment..." value={comments[leave._id] || ''} onChange={(e) => setComments({ ...comments, [leave._id]: e.target.value })} /><button className="approve" disabled={busyId === leave._id}>Approve</button></form><form onSubmit={(e) => { e.preventDefault(); decide(leave._id, 'reject') }}><textarea rows="2" placeholder="Reason for rejection..." value={comments[leave._id] || ''} onChange={(e) => setComments({ ...comments, [leave._id]: e.target.value })} /><button className="reject" disabled={busyId === leave._id}>Reject</button></form></div> : <div><span className={`status ${leave.status.toLowerCase()}`}>{leave.status}</span>{leave.adminComment && <small className="admin-comment">{leave.adminComment}</small>}</div>}</td>
      </tr>)}
    </tbody></table></div></div>
  </AppLayout></div>
}

export function AdminPayroll() {
  const { data, setData, error, setError, loading } = useAdminData('/admin/payroll')
  const [busy, setBusy] = useState(false)
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError('')
    const formElement = event.currentTarget
    const form = Object.fromEntries(new FormData(formElement).entries())
    try { await api.post('/admin/payroll', form); const { data: next } = await api.get('/admin/payroll'); setData(next); formElement.reset() }
    catch (err) { setError(errorMessage(err)) } finally { setBusy(false) }
  }
  if (loading) return <div className="route-loading">Loading...</div>
  const employees = data?.employees || []; const salaries = data?.salaries || []
  return <div className="page-admin-payroll"><AppLayout title="Payroll" subtitle="Manage employee salary and payroll records" active="/admin/payroll">
    {error && <div className="error">{error}</div>}
    <div className="panel"><div className="panel-header"><h2>Create Payroll Record</h2></div><form onSubmit={submit}><div className="form-grid">
      <div className="form-group full"><label>Employee</label><select name="employee" required defaultValue=""><option value="">Select employee</option>{employees.map((employee) => <option value={employee._id} key={employee._id}>{employee.name} - {employee.employeeId}</option>)}</select></div>
      <div className="form-group"><label>Month</label><input type="month" name="month" required /></div><div className="form-group"><label>Basic Salary</label><input type="number" name="basicSalary" min="0" placeholder="40000" required /></div><div className="form-group"><label>Allowances</label><input type="number" name="allowances" min="0" defaultValue="0" /></div><div className="form-group"><label>Deductions</label><input type="number" name="deductions" min="0" defaultValue="0" /></div>
    </div><div className="calculation"><span>Net Salary = Basic Salary + Allowances - Deductions</span></div><button type="submit" className="submit-btn" disabled={busy}>{busy ? 'Processing...' : 'Process Payroll'}</button></form></div>
    <div className="panel" style={{ marginTop: 20 }}><div className="panel-header"><h2>Payroll Records</h2></div><div className="table-container"><table><thead><tr><th>Employee</th><th>Month</th><th>Basic</th><th>Allowances</th><th>Deductions</th><th>Net Salary</th><th>Status</th></tr></thead><tbody>
      {salaries.length === 0 ? <tr><td colSpan="7">No payroll records yet.</td></tr> : salaries.map((salary) => <tr key={salary._id}><td><strong>{salary.employee?.name || 'Unknown'}</strong><br /><small>{salary.employee?.employeeId || '-'}</small></td><td>{salary.month}</td><td>₹{money(salary.basicSalary)}</td><td>₹{money(salary.allowances)}</td><td>₹{money(salary.deductions)}</td><td><strong>₹{money(salary.netSalary)}</strong></td><td><span className="status">{salary.status}</span></td></tr>)}
    </tbody></table></div></div>
  </AppLayout></div>
}

export function AdminsPage() {
  const { data, setData, error, setError, loading } = useAdminData('/admin/admins')
  const [busy, setBusy] = useState(false)
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError('')
    const formElement = event.currentTarget
    const form = Object.fromEntries(new FormData(formElement).entries())
    try { await api.post('/admin/admins', form); const { data: next } = await api.get('/admin/admins'); setData(next); formElement.reset() }
    catch (err) { setError(errorMessage(err)) } finally { setBusy(false) }
  }
  if (loading) return <div className="route-loading">Loading...</div>
  const admins = data?.admins || []
  return <div className="page-admin-admins"><AppLayout title="Administrators" subtitle="Manage Voodo administrator accounts" active="/admin/admins">
    {error && <div className="error">{error}</div>}
    <div className="panel"><div className="panel-header"><h2>Add Administrator</h2></div><form onSubmit={submit}><div className="form-grid">
      <div className="form-group"><label>Full Name</label><input type="text" name="name" placeholder="Administrator name" required /></div><div className="form-group"><label>Email</label><input type="email" name="email" placeholder="admin@company.com" required /></div><div className="form-group"><label>Password</label><input type="password" name="password" placeholder="Minimum 6 characters" minLength="6" required /></div><div className="form-group"><label>Department</label><input type="text" name="department" defaultValue="Administration" /></div><div className="form-group"><label>Job Title</label><input type="text" name="jobTitle" defaultValue="HR Administrator" /></div>
    </div><button type="submit" className="submit-btn" disabled={busy}>{busy ? 'Creating...' : 'Create Administrator'}</button></form></div>
    <div className="panel" style={{ marginTop: 20 }}><div className="panel-header"><h2>Administrator Accounts</h2></div><div className="table-container"><table><thead><tr><th>Admin ID</th><th>Name</th><th>Email</th><th>Department</th><th>Role</th></tr></thead><tbody>
      {admins.map((admin) => <tr key={admin._id}><td>{admin.employeeId}</td><td><strong>{admin.name}</strong></td><td>{admin.email}</td><td>{admin.department || '-'}</td><td><span className="admin-badge">Administrator</span></td></tr>)}
    </tbody></table></div></div>
  </AppLayout></div>
}
