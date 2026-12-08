import { useRef, useState } from 'react'
import { Link } from 'react-router'
import BookingVisitDetails from '../components/BookingVisitDetails'
import ReservationConflictNotice from '../components/ReservationConflictNotice'
import VehiclePlateField from '../components/VehiclePlateField'
import { getBookingStartError, getPeriodError } from '../utils/booking'

function BookingReview({ draft, account, overlappingReservation, onConfirm }) {
  const [message, setMessage] = useState('')
  const submitted = useRef(false)

  if (!draft.spaceId) {
    return (
      <main id="main-content" className="container auth-page">
        <section className="auth-card">
          <h1>Choose a parking space</h1>
          <p className="auth-description">Select a space and visit time on the parking map.</p>
          <Link to="/parking" className="button button-primary booking-action">Go to parking map</Link>
        </section>
      </main>
    )
  }

  const periodError = getPeriodError(draft) || getBookingStartError(draft)

  if (!periodError && overlappingReservation) {
    return (
      <main id="main-content" className="container auth-page">
        <section className="auth-card booking-card" aria-labelledby="reservation-conflict-title">
          <h1 id="reservation-conflict-title">Overlapping reservation</h1>
          <ReservationConflictNotice reservation={overlappingReservation} />
          <Link to="/parking" className="text-link">Back to parking map</Link>
        </section>
      </main>
    )
  }

  function handleSubmit(event) {
    event.preventDefault()
    if (submitted.current) return
    const fields = new FormData(event.currentTarget)
    const error = onConfirm(String(fields.get('vehiclePlate') || ''))
    submitted.current = !error
    setMessage(error)
  }

  return (
    <main id="main-content" className="container auth-page">
      <section className="auth-card booking-card" aria-labelledby="review-title">
        <h1 id="review-title">Review your booking</h1>
        <dl className="booking-details">
          <BookingVisitDetails visit={draft} />
          <div><dt>Email</dt><dd>{account.email}</dd></div>
        </dl>

        <form className="booking-review-form" onSubmit={handleSubmit}>
          <VehiclePlateField id="booking-vehicle-plate" defaultValue={account.vehiclePlate} />
          {(periodError || message) && <p className="form-message" role="alert">{periodError || message}</p>}
          <div className="booking-actions">
            <button type="submit" className="button button-primary" disabled={Boolean(periodError)}>
              Confirm reservation
            </button>
            <Link to="/parking" className="button button-secondary">Back to parking map</Link>
          </div>
        </form>
      </section>
    </main>
  )
}

export default BookingReview
