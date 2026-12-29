import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import api from '../services/api'
import { useAuth } from '../hooks/useAuth'
import { errorMessage } from '../services/format'

export function LoginPage() {
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const { user, setUser, loading } = useAuth()
  const navigate = useNavigate()
  if (!loading && user) return <Navigate to={user.role === 'admin' ? '/admin/dashboard' : '/employee/dashboard'} replace />

  async function submit(event) {
    event.preventDefault(); setError(''); setBusy(true)
    try {
      const { data } = await api.post('/auth/login', form)
      setUser(data.user); navigate(data.redirectTo, { replace: true })
    } catch (err) { setError(errorMessage(err)) } finally { setBusy(false) }
  }

  return <div className="auth-login-page"><div className="login-container">
    <div className="brand"><h1>Voodo</h1><p>Human Resource Management System</p></div>
    <div className="login-card">
      <h2>Welcome back</h2><p className="subtitle">Sign in to your Voodo account</p>
      {error && <div className="error">{error}</div>}
      <form onSubmit={submit}>
        <div className="form-group"><label htmlFor="email">Email</label><input id="email" type="email" placeholder="you@example.com" autoComplete="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
        <div className="form-group"><label htmlFor="password">Password</label><input id="password" type="password" placeholder="Enter your password" autoComplete="current-password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
        <button type="submit" className="login-btn" disabled={busy}>{busy ? 'Signing In...' : 'Sign In'}</button>
      </form>
      <p className="signup-text">Don't have an account? <Link to="/signup">Create account</Link></p>
    </div>
    <div className="footer">Voodo HRMS</div>
  </div></div>
}

export function SignupPage() {
  const [form, setForm] = useState({ name: '', employeeId: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const { user, setUser, loading } = useAuth()
  const navigate = useNavigate()
  if (!loading && user) return <Navigate to={user.role === 'admin' ? '/admin/dashboard' : '/employee/dashboard'} replace />

  async function submit(event) {
    event.preventDefault(); setError(''); setBusy(true)
    try {
      const { data } = await api.post('/auth/signup', form)
      setUser(data.user); navigate(data.redirectTo, { replace: true })
    } catch (err) { setError(errorMessage(err)) } finally { setBusy(false) }
  }

  return <div className="auth-signup-page"><div className="signup-container">
    <div className="brand"><h1>Voodo</h1><p>Human Resource Management System</p></div>
    <div className="signup-card">
      <h2>Create Employee Account</h2><p className="subtitle">Set up your Voodo employee account</p>
      {error && <div className="error">{error}</div>}
      <form onSubmit={submit}>
        <div className="form-group"><label htmlFor="name">Full Name</label><input id="name" type="text" placeholder="Enter your full name" autoComplete="name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
        <div className="form-group"><label htmlFor="employeeId">Employee ID</label><input id="employeeId" type="text" placeholder="e.g. EMP001" autoComplete="off" required value={form.employeeId} onChange={(e) => setForm({ ...form, employeeId: e.target.value })} /></div>
        <div className="form-group"><label htmlFor="signup-email">Email</label><input id="signup-email" type="email" placeholder="you@example.com" autoComplete="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
        <div className="form-group"><label htmlFor="signup-password">Password</label><input id="signup-password" type="password" placeholder="Create a password" autoComplete="new-password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
        <button type="submit" className="signup-btn" disabled={busy}>{busy ? 'Creating Account...' : 'Create Account'}</button>
      </form>
      <p className="login-text">Already have an account? <Link to="/login">Sign in</Link></p>
    </div>
    <div className="footer">Voodo HRMS</div>
  </div></div>
}
