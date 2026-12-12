import { useState } from 'react'
import { Activity, ArrowRight, Eye, EyeOff } from 'lucide-react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { errorMessage } from '../api/http'
import { useAuth } from '../auth/useAuth'

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register'
  const { user, login, register } = useAuth()
  const navigate = useNavigate()
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (user) return <Navigate to="/" replace />

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    const form = new FormData(event.currentTarget)
    const details = Object.fromEntries(form.entries())
    try {
      if (isRegister) await register(details)
      else await login({ email: details.email, password: details.password })
      navigate('/', { replace: true })
    } catch (requestError) {
      setError(errorMessage(requestError))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-visual">
        <Link className="brand auth-brand" to="/"><span className="brand-mark"><Activity size={20} /></span><span>dev<span className="brand-light">track</span></span></Link>
        <div className="auth-art">
          <div className="art-glow" />
          <div className="art-window">
            <div className="art-window-head"><i /><i /><i /><span>weekly progress</span></div>
            <div className="art-progress"><div><strong>82%</strong><span>Tasks completed</span></div><div className="progress-ring"><span>82%</span></div></div>
            <div className="art-bars"><i /><i /><i /><i /><i /><i /><i /></div>
          </div>
          <div className="art-note"><span className="art-check">✓</span><span><strong>Project milestone</strong><small>Completed just now</small></span></div>
        </div>
        <div className="auth-quote"><p>“A little progress each day adds up to big results.”</p><span>Your work, moving forward.</span></div>
      </div>
      <div className="auth-form-side">
        <div className="auth-form-wrap">
          <div className="auth-kicker">WELCOME {isRegister ? 'ABOARD' : 'BACK'}</div>
          <h1>{isRegister ? 'Create your account' : 'Sign in to DevTrack'}</h1>
          <p className="auth-subtitle">{isRegister ? 'Start turning your plans into progress.' : 'Pick up right where you left off.'}</p>
          {error && <div className="alert alert-error" role="alert">{error}</div>}
          <form className="auth-form" onSubmit={handleSubmit}>
            {isRegister && <label>Full name<input name="name" autoComplete="name" placeholder="Your name" minLength="2" maxLength="80" required /></label>}
            <label>Email address<input name="email" type="email" autoComplete="email" placeholder="you@company.com" required /></label>
            <label>Password<div className="password-wrap"><input name="password" type={showPassword ? 'text' : 'password'} autoComplete={isRegister ? 'new-password' : 'current-password'} placeholder="Enter your password" minLength={isRegister ? 8 : undefined} required /><button type="button" onClick={() => setShowPassword((show) => !show)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></label>
            {isRegister && <p className="form-hint">Use at least 8 characters, including a letter and a number.</p>}
            <button className="button button-primary auth-submit" disabled={submitting}>{submitting ? 'Please wait…' : isRegister ? 'Create account' : 'Sign in'} <ArrowRight size={17} /></button>
          </form>
          <p className="auth-switch">{isRegister ? 'Already have an account?' : 'New to DevTrack?'} <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Sign in' : 'Create an account'}</Link></p>
        </div>
        <div className="auth-footer"><span>© 2026 DevTrack</span><span>Built for focused work</span></div>
      </div>
    </div>
  )
}
