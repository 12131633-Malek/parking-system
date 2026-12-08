import { Link } from 'react-router'
import ParkingSpace from '../components/ParkingSpace'
import ReservationConflictNotice from '../components/ReservationConflictNotice'
import SectionLink from '../components/SectionLink'
import TimeRangeFields from '../components/TimeRangeFields'
import { findConflictingReservation, getBookingStartError, getPeriodError, updateVisitPeriod } from '../utils/booking'
import './ParkingMap.css'

function formatDisplayDate(date) {
  return new Date(date + 'T12:00:00').toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function ParkingRow({ row, spaces, onSelect }) {
  const rowSpaces = spaces.filter((space) => space.row === row)
  return (
    <div role="group" aria-label={'Row ' + row + ' parking spaces'}>
      <p className="map-row-heading">ROW {row}</p>
      <div className="parking-bays">
        {rowSpaces.map((space) => (
          <ParkingSpace
            key={space.id}
            space={space}
            status={space.status}
            unavailableReason={space.conflict?.status === 'occupied' ? 'Occupied' : 'Reserved'}
            onSelect={onSelect}
          />
        ))}
      </div>
      {rowSpaces.length === 0 && <p className="map-empty-row">No spaces in this row.</p>}
    </div>
  )
}

function ParkingMap({ draft, onDraftChange, parkingSpaces, reservations, isSignedIn, overlappingReservation }) {
  const periodError = getPeriodError(draft)
  const bookingError = periodError || getBookingStartError(draft)
  const bookingConflict = bookingError ? undefined : overlappingReservation
  const spaces = parkingSpaces.map((space) => {
    const conflict = periodError
      ? undefined
      : findConflictingReservation(space.id, draft, reservations)

    let status = 'available'
    if (periodError) status = 'unknown'
    else if (conflict) status = 'unavailable'
    else if (space.id === draft.spaceId) status = 'selected'

    return { ...space, conflict, status }
  })

  const unavailableCount = spaces.filter((space) => space.status === 'unavailable').length
  const availableCount = parkingSpaces.length - unavailableCount
  const requestedSpace = spaces.find((space) => space.id === draft.spaceId)
  const selectedSpace = requestedSpace?.status === 'selected' ? requestedSpace : undefined
  const visitDateLabel = periodError ? '—' : formatDisplayDate(draft.date)
  let selectionMessage = parkingSpaces.length > 0
    ? 'Select a green space on the map to plan your visit.'
    : 'There are no parking spaces to book right now.'
  if (selectedSpace) selectionMessage = `Space ${selectedSpace.id} selected.`
  else if (requestedSpace?.conflict) {
    selectionMessage = `Space ${requestedSpace.id} is unavailable for this visit. Choose another space or change your visit time.`
  }

  function handlePeriodChange(field, value) {
    onDraftChange((current) => updateVisitPeriod(current, field, value))
  }

  function handleSpaceSelect(spaceId) {
    if (periodError || findConflictingReservation(spaceId, draft, reservations)) return

    onDraftChange((current) => ({
      ...current,
      spaceId: current.spaceId === spaceId ? null : spaceId,
    }))
  }

  return (
    <main id="main-content" className="container parking-page">
      <header className="parking-page-header">
        <div>
          <span className="section-label">PARKING MAP</span>
          <h1>A space for your plans.</h1>
          <p>Choose your visit time, explore the layout, and select an available space.</p>
        </div>
        <div className="facility-label">
          <span aria-hidden="true">P</span>
          <div><strong>Main facility</strong><small>Ground level · {parkingSpaces.length} {parkingSpaces.length === 1 ? 'space' : 'spaces'}</small></div>
        </div>
      </header>

      <section className="visit-panel" aria-labelledby="visit-heading">
        <div className="visit-panel-heading">
          <h2 id="visit-heading">Your visit</h2>
          <p>Availability is checked for your entire parking period.</p>
        </div>
        <TimeRangeFields period={draft} onChange={handlePeriodChange} error={bookingError} />
        {bookingError && <p id="visit-error" className="visit-error" role="alert">{bookingError}</p>}
        {bookingConflict && <ReservationConflictNotice reservation={bookingConflict} />}
        <p id="visit-hint" className="visit-hint">
          An end time earlier than the start time means the next day.
        </p>
      </section>

      <div className="availability-summary" aria-label="Availability for your selected visit">
        <div className="availability-stat"><strong>{periodError ? '—' : availableCount}</strong><span>Available spaces</span></div>
        <div className="availability-stat"><strong>{periodError ? '—' : unavailableCount}</strong><span>Unavailable spaces</span></div>
        <div className="availability-stat"><strong>{selectedSpace ? 1 : 0}</strong><span>Selected, not booked</span></div>
      </div>

      <div className="parking-content">
        <section className="map-panel" aria-labelledby="layout-heading">
          <div className="map-panel-header">
            <div>
              <h2 id="layout-heading">Ground level</h2>
              <p>{parkingSpaces.length > 0 ? 'Choose a green space to get started.' : 'There are no spaces on this level.'}</p>
            </div>
          </div>
          <ul className="map-legend" aria-label="Parking space colors">
            <li><span className="map-legend-dot map-legend-dot--available" />Available</li>
            <li><span className="map-legend-dot map-legend-dot--unavailable" />Unavailable</li>
            <li><span className="map-legend-dot map-legend-dot--selected" />Selected</li>
          </ul>

          {periodError && <p className="map-period-notice">Enter a valid visit period to view availability and select a space.</p>}

          <div className="lot-scroll" role="region" aria-label="Parking layout. Scroll horizontally to see all spaces on a small screen." tabIndex={0}>
            <div className="parking-lot">
              <div className="lot-edge"><span>PEDESTRIAN WALKWAY</span><span className="lot-mark" aria-hidden="true">P</span></div>
              <ParkingRow row="A" spaces={spaces} onSelect={handleSpaceSelect} />

              <div className="map-driving-lane" aria-hidden="true">
                <span>ENTRY</span><span className="direction-arrow">→</span>
                <span className="lane-rule" /><span>ONE WAY</span>
                <span className="lane-rule" /><span className="direction-arrow">→</span><span>EXIT</span>
              </div>

              <ParkingRow row="B" spaces={spaces} onSelect={handleSpaceSelect} />
              <div className="lot-end"><span>MAIN ENTRANCE</span><span>SMARTPARK</span></div>
            </div>
          </div>
          <p className="mobile-map-hint">Swipe or scroll across the layout to see every space.</p>
          <p className="map-caption">Red spaces have a confirmed booking that overlaps your visit. Blue means selected, not reserved.</p>
        </section>

        <aside className="parking-sidebar" aria-label="Your parking selection">
          <section className="selection-panel" aria-labelledby="selection-heading">
            <span className="section-label">YOUR SELECTION</span>
            <h2 id="selection-heading">{selectedSpace ? 'Space ' + selectedSpace.id : 'Choose your space'}</h2>
            {selectedSpace && <div className="selected-space-badge" aria-hidden="true">{selectedSpace.id}</div>}
            <p className="selection-status" role="status">{selectionMessage}</p>

            <dl className="visit-summary">
              <div><dt>Date</dt><dd>{visitDateLabel}</dd></div>
              <div><dt>Start time</dt><dd>{draft.startTime || '—'}</dd></div>
              <div><dt>End time</dt><dd>{draft.endTime || '—'}</dd></div>
            </dl>

            {bookingError || bookingConflict ? (
              <>
                <p className="selection-error">{bookingError || 'You already have a reservation during this visit.'}</p>
                <SectionLink target="visit-date" className="button button-primary selection-action">Change visit time</SectionLink>
              </>
            ) : selectedSpace ? (
              <Link
                to={isSignedIn ? '/booking/review' : '/login'}
                state={isSignedIn ? undefined : { from: '/booking' }}
                className="button button-primary selection-action selection-continue"
              >
                Continue to booking
              </Link>
            ) : (
              <button type="button" className="button button-primary selection-action" disabled>
                {parkingSpaces.length > 0 ? 'Select a space first' : 'No spaces to book'}
              </button>
            )}
            <p className="selection-note">Your space is only reserved after booking confirmation.</p>
          </section>

          <section className="availability-note" aria-labelledby="availability-note-heading">
            <h3 id="availability-note-heading">How availability works</h3>
            <p>A space turns red only when a confirmed booking overlaps your chosen date and time.</p>
            <p>Selecting a space turns it blue. It stays unbooked until confirmation.</p>
          </section>
        </aside>
      </div>
    </main>
  )
}

export default ParkingMap
