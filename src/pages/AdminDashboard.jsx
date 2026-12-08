import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Navigate, Route, Routes, useLocation, useMatch, useNavigate } from 'react-router'
import { AdminAccess, AdminUsers } from './AdminAccounts'
import { createDemoReservations } from '../data/adminDemo'
import { parkingSpaces as demoParkingSpaces } from '../data/mockData'
import { canCancelVisit, cancelOpenReservation, getAdminVisit, getReservationActivity, getSpaceRemovalError } from '../utils/admin'
import { formatDateInput } from '../utils/booking'
import './AdminDashboard.css'

const demoStorageKey = 'smartpark:admin-demo'
const weekdayDate = new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric' })
const shortDate = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' })
const detailDate = new Intl.DateTimeFormat('en', { month: 'long', day: 'numeric', year: 'numeric' })
const weekday = new Intl.DateTimeFormat('en', { weekday: 'short' })
const statusLabels = {
  upcoming: 'Upcoming',
  'in-progress': 'In progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
  unknown: 'Unknown',
}
const navigation = [
  { to: '/admin', label: 'Overview', icon: 'grid' },
  { to: '/admin/reservations', label: 'Reservations', icon: 'calendar' },
  { to: '/admin/spaces', label: 'Parking spaces', icon: 'parking' },
  { to: '/admin/users', label: 'Users', icon: 'user' },
]

function loadDemoReservations() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(demoStorageKey))
    if (Array.isArray(saved)) return saved
  } catch {
    // The demo also works in memory when browser storage is unavailable.
  }
  return createDemoReservations()
}

function Icon({ name }) {
  return <span className={`admin-icon admin-icon--${name}`} aria-hidden="true" />
}

function Status({ status }) {
  return <span className={`admin-status admin-status--${status}`}>{statusLabels[status]}</span>
}

function visitDate(date, formatter = shortDate) {
  const localDate = new Date(`${date}T12:00:00`)
  return Number.isNaN(localDate.getTime()) ? 'Unknown date' : formatter.format(localDate)
}

function visitTime({ startTime, endTime }) {
  if (!startTime || !endTime) return 'Time unavailable'
  return `${startTime}–${endTime}${endTime < startTime ? ' (+1 day)' : ''}`
}

function PageHeading({ title, description, now }) {
  return (
    <header className="admin-page-heading">
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {now && (
        <time className="admin-date" dateTime={formatDateInput(now)}>
          <Icon name="calendar" />{weekdayDate.format(now)}
        </time>
      )}
    </header>
  )
}

function ReservationActivity({ reservations, now }) {
  const [range, setRange] = useState(7)
  const activity = getReservationActivity(reservations, now, range)
  const tickStep = Math.max(1, Math.ceil(Math.max(...activity.map(({ count }) => count)) / 4))
  const maximum = tickStep * 4

  return (
    <section className="admin-panel admin-activity" aria-labelledby="admin-activity-title">
      <header className="admin-panel-heading">
        <div>
          <h2 id="admin-activity-title">Reservation activity</h2>
          <p>Reservations by scheduled arrival date</p>
        </div>
        <select className="admin-select" aria-label="Reservation activity date range" value={range} onChange={(event) => setRange(Number(event.target.value))}>
          <option value={7}>Last 7 days</option>
          <option value={14}>Last 14 days</option>
        </select>
      </header>

      <div className="admin-chart">
        <div className="admin-chart-lines" aria-hidden="true">
          {[0, 1, 2, 3, 4].map((index) => (
            <div key={index} style={{ '--level': `${index * 25}%` }}><span>{index * tickStep}</span></div>
          ))}
        </div>
        <ol className="admin-chart-bars" aria-label={`Reservation counts for the last ${range} days`}>
          {activity.map(({ date, count }, index) => {
            const isToday = index === range - 1
            return (
              <li key={formatDateInput(date)} className={isToday ? 'admin-chart-today' : ''} tabIndex={0}
                aria-label={`${weekdayDate.format(date)}, ${count} reservations`}>
                <div className="admin-chart-column">
                  <span className="admin-chart-bar" style={{ '--height': `${count / maximum * 100}%` }}>
                    <span className="admin-chart-tooltip" aria-hidden="true">{shortDate.format(date)} · {count}</span>
                  </span>
                </div>
                <span className="admin-chart-label" aria-hidden="true">
                  {isToday ? 'Today' : range === 7 ? weekday.format(date) : index % 2 === 0 && date.getDate()}
                </span>
              </li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}

function Occupancy({ occupiedCount, availableCount }) {
  const total = occupiedCount + availableCount
  const percentage = total ? Math.round(occupiedCount / total * 100) : 0

  return (
    <section className="admin-panel admin-occupancy" aria-labelledby="admin-occupancy-title">
      <header className="admin-panel-heading">
        <div>
          <h2 id="admin-occupancy-title">Parking occupancy</h2>
          <p>Main facility · Ground level</p>
        </div>
        <Link to="/admin/spaces" className="admin-icon-link" aria-label="View parking spaces"><Icon name="external" /></Link>
      </header>
      <div className="admin-donut" style={{ '--percentage': `${percentage}%` }}>
        <div><strong>{percentage}%</strong><span>In use</span></div>
      </div>
      <dl className="admin-occupancy-legend">
        <div><dt><span className="admin-dot admin-dot--purple" />Occupied</dt><dd>{occupiedCount}</dd></div>
        <div><dt><span className="admin-dot admin-dot--light" />Available</dt><dd>{availableCount}</dd></div>
      </dl>
    </section>
  )
}

function ReservationTable({ visits, onView, emptyMessage }) {
  if (visits.length === 0) return <p className="admin-empty" role="status">{emptyMessage}</p>

  return (
    <div className="admin-table-scroll" role="region" aria-label="Reservations table" tabIndex={0}>
      <table className="admin-table">
        <thead><tr><th scope="col">Reservation</th><th scope="col">Driver</th><th scope="col">Space</th><th scope="col">Scheduled visit</th><th scope="col">Status</th><th scope="col"><span className="admin-visually-hidden">Details</span></th></tr></thead>
        <tbody>
          {visits.map(({ reservation, status }) => {
            const initials = reservation.name?.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('')
            return (
              <tr key={reservation.id}>
                <th scope="row">#{reservation.id}</th>
                <td><span className="admin-driver"><span className="admin-initials" aria-hidden="true">{initials || '–'}</span>{reservation.name || reservation.email || 'Unknown driver'}</span></td>
                <td><span className="admin-space-tag">{reservation.spaceId}</span></td>
                <td><span className="admin-visit-date">{visitDate(reservation.date)}</span><small>{visitTime(reservation)}</small></td>
                <td><Status status={status} /></td>
                <td><button type="button" className="admin-table-action" aria-label={`View reservation ${reservation.id}`} onClick={() => onView(reservation.id)}>View<Icon name="chevron" /></button></td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function Overview({ visits, spaces, now, onView }) {
  const occupiedCount = spaces.filter(({ currentVisit }) => currentVisit).length
  const availableCount = spaces.length - occupiedCount
  const upcoming = visits.filter(({ status }) => status === 'upcoming')
  const upcomingToday = upcoming.filter(({ reservation }) => reservation.date === formatDateInput(now)).length
  const stats = [
    { label: 'Total spaces', value: spaces.length, note: 'Ground level · Rows A & B', icon: 'parking', color: 'purple' },
    { label: 'Available now', value: availableCount, note: `${availableCount} of ${spaces.length} spaces`, icon: 'check', color: 'green' },
    { label: 'Occupied now', value: occupiedCount, note: 'Based on active reservations', icon: 'car', color: 'orange' },
    { label: 'Upcoming reservations', value: upcoming.length, note: `${upcomingToday} scheduled for today`, icon: 'calendar', color: 'blue' },
  ]

  return (
    <>
      <PageHeading title="Admin dashboard" description="Monitor parking activity and manage reservations." now={now} />
      <dl className="admin-stats" aria-label="Facility summary">
        {stats.map(({ label, value, note, icon, color }) => (
          <div key={label} className="admin-stat">
            <dt><span className={`admin-stat-icon admin-stat-icon--${color}`}><Icon name={icon} /></span>{label}</dt>
            <dd>{value}<span>{note}</span></dd>
          </div>
        ))}
      </dl>

      <div className="admin-charts">
        <ReservationActivity reservations={visits.map(({ reservation }) => reservation)} now={now} />
        <Occupancy occupiedCount={occupiedCount} availableCount={availableCount} />
      </div>

      <section className="admin-panel admin-reservations" aria-labelledby="admin-recent-title">
        <header className="admin-panel-heading">
          <h2 id="admin-recent-title">Recent reservations</h2>
          <Link to="/admin/reservations" className="admin-outline-button">All reservations <Icon name="arrow" /></Link>
        </header>
        <ReservationTable visits={visits.slice(0, 5)} onView={onView} emptyMessage="New reservations from this browser session will appear here." />
      </section>
    </>
  )
}

function Reservations({ visits, onView }) {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('all')
  const [page, setPage] = useState(1)
  const search = query.trim().replace(/^#/, '').toLowerCase()
  const filtered = visits.filter(({ reservation, status: visitStatus }) => (
    (status === 'all' || status === visitStatus) &&
    [reservation.id, reservation.name, reservation.email, reservation.spaceId, reservation.vehiclePlate]
      .some((field) => field?.toLowerCase().includes(search))
  ))
  const pageSize = 10
  const lastPage = Math.max(1, Math.ceil(filtered.length / pageSize))
  const currentPage = Math.min(page, lastPage)
  const offset = (currentPage - 1) * pageSize

  return (
    <>
      <PageHeading title="Reservations" description="Find a booking, review its details, or cancel an active visit." />
      <section className="admin-panel admin-reservations" aria-label="Facility reservations">
        <header className="admin-table-controls">
          <label className="admin-search">
            <Icon name="search" />
            <input
              type="search"
              aria-label="Search reservations"
              placeholder="Search ID, driver, space or plate"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                setPage(1)
              }}
            />
          </label>
          <select
            className="admin-select"
            aria-label="Filter reservations by status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value)
              setPage(1)
            }}
          >
            <option value="all">All statuses</option>
            {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </header>
        <ReservationTable visits={filtered.slice(offset, offset + pageSize)} onView={onView} emptyMessage={visits.length ? 'No reservations match your search.' : 'There are no reservations in this browser session yet.'} />
        {filtered.length > 0 && (
          <div className="admin-pagination">
            <p aria-live="polite">{offset + 1}–{Math.min(offset + pageSize, filtered.length)} of {filtered.length} reservations</p>
            <div>
              <button type="button" className="admin-outline-button" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>Previous</button>
              <button type="button" className="admin-outline-button" disabled={currentPage === lastPage} onClick={() => setPage(currentPage + 1)}>Next</button>
            </div>
          </div>
        )}
      </section>
    </>
  )
}

function Spaces({ spaces, reservations, now, onView, onAdd, onRemove, onManage }) {
  const [filter, setFilter] = useState('all')
  const [action, setAction] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const dialog = useRef(null)
  const addButton = useRef(null)
  const rows = [...new Set(spaces.map(({ row }) => row))]
  const shown = spaces.filter(({ currentVisit }) => filter === 'all' || Boolean(currentVisit) === (filter === 'occupied'))
  const removing = Boolean(action?.id)
  const removalError = removing ? getSpaceRemovalError(action.id, reservations, now) : ''

  useEffect(() => {
    if (action) dialog.current.querySelector('input, button')?.focus()
  }, [action])

  function openEditor(id) {
    setNotice('')
    setError('')
    setAction({ id })
    dialog.current.showModal()
  }

  function saveSpace(event) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const id = removing ? action.id : String(fields.get('spaceId') ?? '').trim().toUpperCase()
    const message = removing ? onRemove(id) : onAdd(id)
    if (message) {
      setError(message)
      return
    }

    if (!removing) setFilter('all')
    setNotice(`Space ${id} ${removing ? 'removed' : 'added'}.`)
    dialog.current.close()
    addButton.current.focus()
  }

  return (
    <>
      <PageHeading title="Parking spaces" description="Check availability and manage the layout of the main facility." />
      <section className="admin-panel admin-spaces-panel" aria-labelledby="admin-spaces-title">
        <header className="admin-panel-heading">
          <div><h2 id="admin-spaces-title">Ground level</h2><p>{spaces.length} spaces in {rows.length} rows</p></div>
          <div className="admin-space-controls">
            <select className="admin-select" aria-label="Filter parking spaces" value={filter} onChange={(event) => setFilter(event.target.value)}>
              <option value="all">All spaces</option><option value="available">Available</option><option value="occupied">Occupied</option>
            </select>
            {onManage
              ? <button type="button" className="admin-outline-button" onClick={onManage}>Manage session spaces</button>
              : <button ref={addButton} type="button" className="admin-primary-button" onClick={() => openEditor(null)}>Add space</button>}
          </div>
        </header>
        {notice && <p className="admin-management-notice" role="status">{notice}</p>}
        {shown.length === 0 && <p className="admin-empty" role="status">{spaces.length ? 'No spaces match this filter.' : 'Add a parking space to open it for booking.'}</p>}
        {rows.map((row) => {
          const rowSpaces = shown.filter((space) => space.row === row)
          if (!rowSpaces.length) return null
          return (
            <section className="admin-space-row" key={row} aria-labelledby={`admin-row-${row}`}>
              <h3 id={`admin-row-${row}`}>Row {row}</h3>
              <ul className="admin-space-grid">
                {rowSpaces.map(({ id, currentVisit }) => (
                  <li key={id} className={currentVisit ? 'admin-space-card admin-space-card--occupied' : 'admin-space-card'}>
                    <Icon name={currentVisit ? 'car' : 'parking'} />
                    <strong>{id}</strong>
                    {currentVisit
                      ? <button type="button" aria-label={`View current reservation for space ${id}`} onClick={() => onView(currentVisit.reservation.id)}>Occupied <Icon name="chevron" /></button>
                      : <span>Available</span>}
                    {!onManage && <button type="button" className="admin-space-remove" aria-label={`Remove space ${id}`} onClick={() => openEditor(id)}>Remove</button>}
                  </li>
                ))}
              </ul>
            </section>
          )
        })}
      </section>
      {!onManage && (
        <dialog ref={dialog} className="admin-dialog" aria-labelledby="admin-space-dialog-title" onClose={() => setAction(null)}>
          <header className="admin-panel-heading">
            <h2 id="admin-space-dialog-title">{removing ? `Remove space ${action.id}?` : 'Add a parking space'}</h2>
          </header>
          {action && (
            <form className="admin-edit-form" onSubmit={saveSpace}>
              {removing ? (
                <p className={removalError ? 'admin-form-error' : undefined}>
                  {removalError || `Space ${action.id} will disappear from the driver’s parking map.`}
                </p>
              ) : (
                <label className="form-field">
                  <span>Space ID</span>
                  <input name="spaceId" placeholder="A9" autoComplete="off" autoCapitalize="characters" required />
                  <small>Use row A or B followed by the space number.</small>
                </label>
              )}
              {error && <p className="admin-form-error" role="alert">{error}</p>}
              <div className="admin-form-actions">
                <button type="button" className="admin-outline-button" onClick={() => dialog.current.close()}>{removalError ? 'Close' : 'Cancel'}</button>
                {!removalError && (
                  <button type="submit" className={removing ? 'admin-danger-button' : 'admin-primary-button'}>
                    {removing ? 'Remove space' : 'Add space'}
                  </button>
                )}
              </div>
            </form>
          )}
        </dialog>
      )}
    </>
  )
}

function ReservationDialog({ dialog, visit, onClose, onCancel }) {
  const [confirming, setConfirming] = useState(false)
  const closeButton = useRef(null)
  const reservation = visit?.reservation

  function confirmCancel() {
    onCancel(reservation.id)
    setConfirming(false)
    closeButton.current.focus()
  }

  return (
    <dialog ref={dialog} className="admin-dialog" aria-labelledby="admin-dialog-title" onClose={() => { setConfirming(false); onClose() }}>
      <header className="admin-panel-heading">
        <div><h2 id="admin-dialog-title">Reservation details</h2><p>{reservation && `#${reservation.id}`}</p></div>
        <form method="dialog"><button ref={closeButton} type="submit" className="admin-icon-link" aria-label="Close reservation details"><Icon name="close" /></button></form>
      </header>
      {visit && (
        <>
          <dl className="admin-dialog-details">
            <div><dt>Driver</dt><dd>{reservation.name || 'Unknown driver'}</dd></div>
            <div><dt>Email</dt><dd>{reservation.email || 'Unavailable'}</dd></div>
            <div><dt>Vehicle plate</dt><dd>{reservation.vehiclePlate || 'Unavailable'}</dd></div>
            <div><dt>Parking space</dt><dd>{reservation.spaceId}</dd></div>
            <div><dt>Scheduled visit</dt><dd>{visitDate(reservation.date, detailDate)} · {visitTime(reservation)}</dd></div>
            <div><dt>Status</dt><dd aria-live="polite"><Status status={visit.status} /></dd></div>
          </dl>
          {canCancelVisit(visit) && (
            <div className="admin-dialog-actions">
              {confirming ? (
                <>
                  <p role="status">Cancelling will release space {reservation.spaceId} for this visit.</p>
                  <button type="button" className="admin-outline-button" onClick={() => { setConfirming(false); closeButton.current.focus() }}>Keep reservation</button>
                  <button type="button" className="admin-danger-button" onClick={confirmCancel}>Confirm cancellation</button>
                </>
              ) : <button type="button" className="admin-outline-button admin-cancel-button" onClick={() => { setConfirming(true); closeButton.current.focus() }}>Cancel reservation</button>}
            </div>
          )}
        </>
      )}
    </dialog>
  )
}

function AdminDashboard({ adminAccess, accounts, parkingSpaces, reservations, onAddSpace, onRemoveSpace, onResetPassword, onCancel }) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const isUsersPage = Boolean(useMatch('/admin/users'))
  const [scope, setScope] = useState(() => adminAccess.configured || isUsersPage ? 'session' : 'demo')
  const [demoReservations, setDemoReservations] = useState(loadDemoReservations)
  const [selectedId, setSelectedId] = useState(null)
  const [now, setNow] = useState(() => new Date())
  const detailsDialog = useRef(null)
  const currentPath = pathname.toLowerCase().replace(/\/+$/, '')
  const isDemo = scope === 'demo' && !isUsersPage
  const canAccess = isDemo || adminAccess.unlocked
  const currentReservations = isDemo ? demoReservations : reservations
  const visits = canAccess ? currentReservations.map((reservation) => getAdminVisit(reservation, now)).reverse() : []
  const spaces = (isDemo ? demoParkingSpaces : parkingSpaces).map((space) => ({
    ...space,
    currentVisit: visits.find(({ reservation, status }) => reservation.spaceId === space.id && status === 'in-progress'),
  }))
  const currentPage = navigation.find(({ to }) => to === currentPath)?.label ?? 'Overview'

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    try {
      sessionStorage.setItem(demoStorageKey, JSON.stringify(demoReservations))
    } catch {
      // Keep the current demo in memory when browser storage is unavailable.
    }
  }, [demoReservations])

  function viewReservation(id) {
    setSelectedId(id)
    detailsDialog.current.showModal()
  }

  function cancelReservation(id) {
    if (isDemo) {
      const cancelledAt = new Date()
      setNow(cancelledAt)
      setDemoReservations((current) => cancelOpenReservation(current, id, cancelledAt))
    } else {
      setNow(new Date())
      onCancel(id)
    }
  }

  function changeScope(event) {
    const nextScope = event.target.value
    setScope(nextScope)
    if (isUsersPage && nextScope === 'demo') navigate('/admin')
  }

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <Link to="/admin" className="admin-brand" aria-label="SmartPark admin overview">
          <span className="brand-mark" aria-hidden="true">P<span className="brand-dot" /></span>
          <span><strong>SmartPark</strong><small>Administration</small></span>
        </Link>
        <nav className="admin-nav" aria-label="Admin navigation">
          {navigation.map(({ to, label, icon }) => (
            <NavLink to={to} end key={to} onClick={to === '/admin/users' ? () => setScope('session') : undefined}>
              <Icon name={icon} />{label}
            </NavLink>
          ))}
        </nav>
        <Link to="/" className="admin-driver-link"><Icon name="external" /> Driver site</Link>
      </aside>

      <div className="admin-workspace">
        <header className="admin-topbar">
          <div className="admin-breadcrumb"><span>Workspace</span><Icon name="chevron" /><strong>{currentPage}</strong></div>
          <div className="admin-topbar-actions">
            {!isDemo && adminAccess.unlocked && <button type="button" className="admin-outline-button" onClick={adminAccess.onLock}>Lock admin</button>}
            <label className="admin-source">
              <span className="admin-dot admin-dot--purple" />
              <select aria-label="Dashboard data source" value={isDemo ? 'demo' : 'session'} onChange={changeScope}>
                <option value="demo">Demo facility</option><option value="session">Browser session</option>
              </select>
            </label>
          </div>
        </header>

        <main id="main-content" className="admin-main">
          {canAccess ? (
            <Routes>
              <Route index element={<Overview visits={visits} spaces={spaces} now={now} onView={viewReservation} />} />
              <Route path="reservations" element={<Reservations key={scope} visits={visits} onView={viewReservation} />} />
              <Route path="spaces" element={
                <Spaces
                  key={scope}
                  spaces={spaces}
                  reservations={currentReservations}
                  now={now}
                  onView={viewReservation}
                  onAdd={onAddSpace}
                  onRemove={onRemoveSpace}
                  onManage={isDemo ? () => setScope('session') : undefined}
                />
              } />
              <Route path="users" element={
                <>
                  <PageHeading title="Users" description="Find a driver account and set a new password." />
                  {adminAccess.unlocked ? <AdminUsers accounts={accounts} onResetPassword={onResetPassword} />
                    : <AdminAccess configured={adminAccess.configured} onUnlock={adminAccess.onUnlock} />}
                </>
              } />
              <Route path="*" element={<Navigate to="/admin" replace />} />
            </Routes>
          ) : (
            <>
              <PageHeading title={currentPage} description="Manage the bookings, parking spaces, and accounts in this browser session." />
              <AdminAccess configured={adminAccess.configured} onUnlock={adminAccess.onUnlock} />
            </>
          )}
        </main>
      </div>

      <ReservationDialog dialog={detailsDialog} visit={visits.find(({ reservation }) => reservation.id === selectedId)} onClose={() => setSelectedId(null)} onCancel={cancelReservation} />
    </div>
  )
}

export default AdminDashboard
