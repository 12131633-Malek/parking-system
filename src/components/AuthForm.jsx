import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import VehiclePlateField from './VehiclePlateField'

function AuthForm({ mode = 'login', onAccountSubmit }) {
  const isSignUp = mode === 'signup'
  const location = useLocation()
  const navigate = useNavigate()
  const isBooking = location.state?.from === '/booking'
  const [message, setMessage] = useState('')
  const [needsPasswordSetup, setNeedsPasswordSetup] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const submissionLifetime = useRef(null)
  const isNewPassword = isSignUp || needsPasswordSetup

  useEffect(() => {
    const controller = new AbortController()
    submissionLifetime.current = controller.signal
    return () => controller.abort()
  }, [])

  async function handleSubmit(event) {
    event.preventDefault()
    const signal = submissionLifetime.current
    if (!signal || signal.aborted || isSubmitting) return

    const form = event.currentTarget
    const fields = new FormData(form)
    setIsSubmitting(true)
    setMessage('')

    try {
      const result = await onAccountSubmit({
        name: String(fields.get('name') || ''),
        email: String(fields.get('email') || ''),
        vehiclePlate: String(fields.get('vehiclePlate') || '').trim(),
        password: String(fields.get('password') || ''),
        setPassword: needsPasswordSetup,
      }, signal)
      if (signal.aborted) return

      setNeedsPasswordSetup(Boolean(result?.needsPasswordSetup))
      if (result?.error) {
        setMessage(result.error)
      } else if (result?.needsPasswordSetup) {
        const passwordField = form.elements.namedItem('password')
        passwordField.value = ''
        passwordField.focus()
        setMessage('SmartPark did not save passwords when this account was created. Choose a new password to continue.')
      } else {
        navigate(isBooking ? '/booking/review' : '/dashboard', { replace: true })
      }
    } catch {
      if (!signal.aborted) setMessage('Could not process your password. Try again.')
    } finally {
      if (!signal.aborted) setIsSubmitting(false)
    }
  }

  return (
    <main id="main-content" className="container auth-page">
      <section className="auth-card" aria-labelledby="auth-title">
        <span className="section-label">YOUR SMARTPARK ACCOUNT</span>
        <h1 id="auth-title">{isSignUp ? 'Sign up' : 'Login'}</h1>
        <p className="auth-description">
          {isBooking
            ? 'Log in or sign up to continue your booking.'
            : 'Enter your account details to access your parking dashboard.'}
        </p>

        <form className="auth-form" onSubmit={handleSubmit}>
          {isSignUp && (
            <label className="form-field" htmlFor="auth-name">
              <span>Full name</span>
              <input id="auth-name" name="name" type="text" autoComplete="name" required />
            </label>
          )}

          <label className="form-field" htmlFor="auth-email">
            <span>Email address</span>
            <input
              id="auth-email"
              name="email"
              type="email"
              autoComplete={isSignUp ? 'email' : 'username'}
              required
            />
          </label>

          <VehiclePlateField id="auth-vehicle-plate" />

          <label className="form-field" htmlFor="auth-password">
            <span>{needsPasswordSetup ? 'New password' : 'Password'}</span>
            <input
              id="auth-password"
              name="password"
              type="password"
              autoComplete={isNewPassword ? 'new-password' : 'current-password'}
              minLength={isNewPassword ? 8 : undefined}
              aria-describedby={isNewPassword ? 'password-hint' : undefined}
              required
            />
            {isNewPassword && <small id="password-hint">Use at least 8 characters.</small>}
          </label>

          <button type="submit" className="button button-primary" disabled={isSubmitting}>
            {isSignUp ? 'Sign up' : needsPasswordSetup ? 'Set password' : 'Login'}
          </button>
          <p className="form-message" role="status">{message}</p>
        </form>

        <p className="auth-switch">
          {isSignUp ? 'Already have an account? ' : 'New to SmartPark? '}
          <Link to={isSignUp ? '/login' : '/signup'} state={isBooking ? { from: '/booking' } : null}>
            {isSignUp ? 'Login' : 'Sign up'}
          </Link>
        </p>
        <Link to={isBooking ? '/parking' : '/'} className="text-link">
          {isBooking ? 'Back to parking map' : 'Back to home'}
        </Link>
      </section>
    </main>
  )
}

export default AuthForm
