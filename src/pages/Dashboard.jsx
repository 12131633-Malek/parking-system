import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { getPeriodRange } from '../utils/booking'
import './Dashboard.css'

const groups = [
  { value: 'active', label: 'Active' },
  { value: 'past', label: 'Past' },
  { value: 'cancelled', label: 'Cancelled' },
]

const statusLabels = {
  upcoming: 'Upcoming',
  'in-progress': 'In progress',
  past: 'Past',
  cancelled: 'Cancelled',
}

const visitDateFormat = new Intl.DateTimeFormat(undefined, {
  weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
})

function getVisit(booking, nowMinutes) {
  const { start, end } = getPeriodRange(booking)
  if (booking.status === 'cancelled') return { booking, start, group: 'cancelled', status: 'cancelled' }
  if (end <= nowMinutes) return { booking, start, group: 'past', status: 'past' }

  return {
    booking,
    start,
    group: 'active',
    status: start <= nowMinutes ? 'in-progress' : 'upcoming',
  }
}

function ReservationCard({ booking, status }) {
  const date = visitDateFormat.format(new Date(booking.date + 'T12:00:00'))

  return (
    <li className="dashboard-reservation">
      <span className="dashboard-space" aria-hidden="true">{booking.spaceId}</span>
      <div className="dashboard-visit">
        <h3>Space {booking.spaceId}</h3>
        <p><time dateTime={booking.date}>{date}</time></p>
        <p>{booking.startTime}–{booking.endTime}{booking.endTime < booking.startTime && ' (next day)'}</p>
      </div>
      <div className="dashboard-reservation-end">
        <span className={'dashboard-status dashboard-status--' + status}>{statusLabels[status]}</span>
        <Link to={'/booking/' + booking.id} className="dashboard-details-link" aria-label={'View booking ' + booking.id + ' for space ' + booking.spaceId}>
          View booking
        </Link>
      </div>
    </li>
  )
}

function Dashboard({ account, reservations }) {
  const [filter, setFilter] = useState('all')
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000)
    return () => window.clearInterval(timer)
  }, [])

  // Parking times are stored as local wall-clock values.
  const nowMinutes = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours(), now.getMinutes()) / 60_000
  const visits = reservations.map((booking) => getVisit(booking, nowMinutes))
  const active = visits.filter((visit) => visit.group === 'active').sort((first, second) => first.start - second.start)
  const history = visits.filter((visit) => visit.group !== 'active').sort((first, second) => second.start - first.start)
  const orderedVisits = [...active, ...history]
  const visibleVisits = filter === 'all' ? orderedVisits : orderedVisits.filter((visit) => visit.group === filter)
  const firstName = account.name.split(/\s+/)[0]

  return (
    <main id="main-content" className="container dashboard-page">
      <header className="dashboard-header">
        <div>
          <h1>Dashboard</h1>
          {firstName && <p>Welcome, {firstName}.</p>}
        </div>
        <Link to="/parking" className="button dashboard-book">Book parking</Link>
      </header>

      <dl className="dashboard-summary" aria-label="Reservation summary">
        {groups.map(({ value, label }) => (
          <div className="dashboard-stat" key={value}>
            <dt>{label}</dt>
            <dd>{visits.filter((visit) => visit.group === value).length}</dd>
          </div>
        ))}
      </dl>

      <div className="dashboard-content">
        <section className="dashboard-panel" aria-labelledby="reservations-heading">
          <header className="dashboard-panel-header">
            <h2 id="reservations-heading">My reservations</h2>
            {reservations.length > 0 && (
              <label className="dashboard-filter">
                <select aria-label="Filter reservations" value={filter} onChange={(event) => setFilter(event.target.value)}>
                  <option value="all">All reservations</option>
                  {groups.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
            )}
          </header>

          {visibleVisits.length > 0 ? (
            <ul className="dashboard-reservations">
              {visibleVisits.map(({ booking, status }) => (
                <ReservationCard key={booking.id} booking={booking} status={status} />
              ))}
            </ul>
          ) : (
            <div className="dashboard-empty" role="status">
              {reservations.length > 0 ? (
                <p>No reservations match this filter.</p>
              ) : (
                <>
                  <h3>No reservations yet</h3>
                  <p>Choose a space and time on the parking map to make your first reservation.</p>
                </>
              )}
            </div>
          )}
        </section>

        <aside className="dashboard-panel dashboard-account" aria-labelledby="account-heading">
          <h2 id="account-heading">My account</h2>
          <dl>
            {account.name && <div><dt>Name</dt><dd>{account.name}</dd></div>}
            <div><dt>Email</dt><dd>{account.email}</dd></div>
            <div><dt>Vehicle plate</dt><dd className="dashboard-plate">{account.vehiclePlate}</dd></div>
          </dl>
        </aside>
      </div>
    </main>
  )
}

export default Dashboard
