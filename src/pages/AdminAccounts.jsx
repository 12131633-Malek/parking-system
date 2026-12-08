import { useEffect, useRef, useState } from 'react'

function AdminPasswordForm({ label, confirm, submitLabel, onSubmit, onSuccess, onDismiss }) {
  const controller = useRef(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const lifetime = new AbortController()
    controller.current = lifetime
    return () => lifetime.abort()
  }, [])

  async function handleSubmit(event) {
    event.preventDefault()
    const signal = controller.current?.signal
    if (!signal || pending || signal.aborted) return

    const form = event.currentTarget
    const fields = new FormData(form)
    const password = String(fields.get('password') ?? '')
    if (confirm && password !== fields.get('confirmation')) {
      setError('The passwords do not match.')
      form.elements.namedItem('confirmation').focus()
      return
    }

    setError('')
    setPending(true)
    try {
      const message = await onSubmit(password, signal)
      if (signal.aborted) return
      if (message) setError(message)
      else onSuccess?.()
    } catch {
      if (!signal.aborted) setError('Could not save or verify the password. Try again.')
    } finally {
      if (!signal.aborted) setPending(false)
    }
  }

  return (
    <form className="admin-edit-form" onSubmit={handleSubmit}>
      <label className="form-field">
        <span>{label}</span>
        <input name="password" type="password" autoComplete={confirm ? 'new-password' : 'current-password'} minLength={8} required />
        {confirm && <small>Use at least 8 characters.</small>}
      </label>
      {confirm && (
        <label className="form-field">
          <span>Confirm password</span>
          <input name="confirmation" type="password" autoComplete="new-password" minLength={8} required />
        </label>
      )}
      {error && <p className="admin-form-error" role="alert">{error}</p>}
      <div className="admin-form-actions">
        {onDismiss && <button type="button" className="admin-outline-button" onClick={onDismiss}>Cancel</button>}
        <button type="submit" className="admin-primary-button" disabled={pending}>{pending ? 'Working…' : submitLabel}</button>
      </div>
    </form>
  )
}

export function AdminAccess({ configured, onUnlock }) {
  return (
    <section className="admin-panel admin-access" aria-labelledby="admin-access-title">
      <header className="admin-panel-heading">
        <div>
          <h2 id="admin-access-title">{configured ? 'Unlock administration' : 'Set up admin access'}</h2>
          <p>{configured
            ? 'Enter the admin password for this browser session.'
            : 'Create a separate password to manage parking spaces, reservations, and user accounts in this browser session.'}</p>
        </div>
      </header>
      <AdminPasswordForm
        label={configured ? 'Admin password' : 'Create admin password'}
        confirm={!configured}
        submitLabel={configured ? 'Unlock admin' : 'Set up admin access'}
        onSubmit={onUnlock}
      />
    </section>
  )
}

export function AdminUsers({ accounts, onResetPassword }) {
  const dialog = useRef(null)
  const [query, setQuery] = useState('')
  const [targetEmail, setTargetEmail] = useState(null)
  const [notice, setNotice] = useState('')
  const match = query.trim().toLowerCase()
  const users = accounts.filter((account) => (
    [account.name, account.email, account.vehiclePlate].some((value) => value?.toLowerCase().includes(match))
  ))

  useEffect(() => {
    if (targetEmail) dialog.current.querySelector('input')?.focus()
  }, [targetEmail])

  function openReset(account) {
    setNotice('')
    setTargetEmail(account.email)
    dialog.current.showModal()
  }

  function reportReset() {
    setNotice(`Password updated for ${targetEmail}.`)
    dialog.current.close()
  }

  return (
    <>
      <section className="admin-panel" aria-label="Driver accounts">
        <header className="admin-table-controls">
          <label className="admin-search">
            <span className="admin-icon admin-icon--search" aria-hidden="true" />
            <input type="search" aria-label="Search users" placeholder="Search name, email or plate" value={query} onChange={(event) => setQuery(event.target.value)} />
          </label>
        </header>
        {notice && <p className="admin-management-notice" role="status">{notice}</p>}
        {users.length > 0 ? (
          <div className="admin-table-scroll" role="region" aria-label="Users table" tabIndex={0}>
            <table className="admin-table">
              <thead><tr><th scope="col">Name</th><th scope="col">Email</th><th scope="col">Vehicle plate</th><th scope="col"><span className="admin-visually-hidden">Actions</span></th></tr></thead>
              <tbody>
                {users.map((account) => (
                  <tr key={account.email}>
                    <th scope="row">{account.name || 'Driver'}</th>
                    <td>{account.email}</td>
                    <td>{account.vehiclePlate || 'Unavailable'}</td>
                    <td><button type="button" className="admin-outline-button" aria-label={`Reset password for ${account.email}`} onClick={() => openReset(account)}>Reset password</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="admin-empty" role="status">{accounts.length ? 'No users match your search.' : 'No driver accounts have been created in this browser session.'}</p>}
      </section>

      <dialog ref={dialog} className="admin-dialog" aria-labelledby="admin-reset-title" onClose={() => setTargetEmail(null)}>
        <header className="admin-panel-heading">
          <div><h2 id="admin-reset-title">Reset user password</h2><p>{targetEmail}</p></div>
        </header>
        {targetEmail && (
          <AdminPasswordForm
            label="New password"
            confirm
            submitLabel="Save new password"
            onSubmit={(password, signal) => onResetPassword(targetEmail, password, signal)}
            onSuccess={reportReset}
            onDismiss={() => dialog.current.close()}
          />
        )}
      </dialog>
    </>
  )
}
