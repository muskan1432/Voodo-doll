import { Link, useLocation, useNavigate } from 'react-router-dom'
import api from '../services/api'
import { useAuth } from '../hooks/useAuth'
import Chatbot from '../components/Chatbot'

const adminLinks = [
  ['/admin/dashboard', 'Dashboard'],
  ['/admin/employees', 'Employees'],
  ['/admin/attendance', 'Attendance'],
  ['/admin/payroll', 'Payroll'],
  ['/admin/leaves', 'Leave Requests'],
  ['/admin/admins', 'Administrators'],
]
const employeeLinks = [
  ['/employee/dashboard', 'Dashboard'],
  ['/employee/profile', 'My Profile'],
  ['/employee/attendance', 'Attendance'],
  ['/employee/leave', 'Leave'],
  ['/employee/payroll', 'Payroll'],
]

export default function AppLayout({ children, title, subtitle, active, headerExtra }) {
  const { user, setUser } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const links = user?.role === 'admin' ? adminLinks : employeeLinks

  async function logout() {
    try { await api.post('/auth/logout') } finally {
      setUser(null)
      navigate('/login', { replace: true })
    }
  }

  return <div className="app">
    <aside className="sidebar">
      <div className="brand">Voodo</div>
      <nav>
        {links.map(([to, label]) => <Link key={to} to={to} className={(active || location.pathname) === to ? 'active' : ''}>{label}</Link>)}
      </nav>
      <a href="/logout" className="logout" onClick={(event) => { event.preventDefault(); logout() }}>Logout</a>
    </aside>
    <main className="main">
      <header className="topbar">
        <div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>
        {headerExtra}
      </header>
      {children}
    </main>
    <Chatbot />
  </div>
}
