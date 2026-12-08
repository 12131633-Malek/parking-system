import { Link } from 'react-router'

const visitDateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' })

function ReservationConflictNotice({ reservation }) {
  const { date, startTime, endTime, spaceId } = reservation
  const visitDate = visitDateFormat.format(new Date(date + 'T12:00:00'))

  return (
    <div className="reservation-conflict">
      <p role="status">
        This visit overlaps your reservation for space <strong>{spaceId}</strong> on{' '}
        <time dateTime={date}>{visitDate}</time> from {startTime} to {endTime}{endTime < startTime && ' (next day)'}.
        {' '}Choose a different visit time.
      </p>
      <Link to={'/booking/' + reservation.id} className="text-link">View overlapping reservation</Link>
    </div>
  )
}

export default ReservationConflictNotice
