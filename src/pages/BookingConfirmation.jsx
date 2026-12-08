import { useRef } from 'react'
import { Link, useParams } from 'react-router'
import BookingVisitDetails from '../components/BookingVisitDetails'

function BookingConfirmation({ reservations, onCancel }) {
  const cancelDialog = useRef(null)
  const parkingLink = useRef(null)
  const { bookingId } = useParams()
  const booking = bookingId
    ? reservations.find((reservation) => reservation.id === bookingId)
    : reservations.at(-1)

  if (!booking) {
    return (
      <main id="main-content" className="container auth-page">
        <section className="auth-card">
          <span className="section-label">MY BOOKING</span>
          <h1>{bookingId ? 'Booking not found' : 'No booking yet'}</h1>
          <p className="auth-description">
            {bookingId ? 'Open your dashboard to find your reservations.' : 'Choose a parking space and visit time to make your booking.'}
          </p>
          {bookingId ? (
            <Link to="/dashboard" className="button button-primary booking-action">Go to dashboard</Link>
          ) : (
            <Link to="/parking" className="button button-primary booking-action">Find a parking space</Link>
          )}
        </section>
      </main>
    )
  }

  const isCancelled = booking.status === 'cancelled'

  function confirmCancellation() {
    cancelDialog.current.close()
    onCancel(booking.id)
    parkingLink.current.focus()
  }

  return (
    <main id="main-content" className="container auth-page">
      <section className="auth-card booking-card" aria-labelledby="booking-title">
        <span className="section-label">MY BOOKING</span>
        <div className="booking-check" aria-hidden="true">✓</div>
        <h1 id="booking-title">{isCancelled ? 'Reservation cancelled' : 'Booking confirmed'}</h1>
        <p className="auth-description" role="status">
          {isCancelled
            ? 'Your reservation has been cancelled. The space is available to book again.'
            : (booking.name ? booking.name + ', your' : 'Your') + ' space is ready for your planned visit.'}
        </p>
        <dl className="booking-details">
          <div><dt>Booking reference</dt><dd>{booking.id}</dd></div>
          <BookingVisitDetails visit={booking} />
          <div><dt>Email</dt><dd>{booking.email}</dd></div>
          {booking.vehiclePlate && <div><dt>Vehicle plate</dt><dd>{booking.vehiclePlate}</dd></div>}
          <div><dt>Status</dt><dd>{isCancelled ? 'Cancelled' : 'Confirmed'}</dd></div>
        </dl>
        <div className="booking-actions">
          <Link ref={parkingLink} to="/parking" className="button button-primary">Back to parking map</Link>
          {!isCancelled && (
            <button type="button" className="button booking-cancel" onClick={() => cancelDialog.current.showModal()}>
              Cancel reservation
            </button>
          )}
        </div>
        <Link to="/dashboard" className="text-link">Go to dashboard</Link>

        {!isCancelled && (
          <dialog ref={cancelDialog} className="booking-cancel-dialog" aria-labelledby="cancel-title" aria-describedby="cancel-description">
            <h2 id="cancel-title">Cancel your reservation?</h2>
            <p id="cancel-description" className="auth-description">Cancelling will release space {booking.spaceId} for this visit.</p>
            <form method="dialog" className="booking-actions">
              <button type="submit" className="button button-primary">Keep reservation</button>
              <button type="button" className="button booking-cancel" onClick={confirmCancellation}>Cancel reservation</button>
            </form>
          </dialog>
        )}
      </section>
    </main>
  )
}

export default BookingConfirmation
