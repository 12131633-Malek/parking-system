function BookingVisitDetails({ visit }) {
  const date = new Date(visit.date + 'T12:00:00').toLocaleDateString(undefined, {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  })

  return (
    <>
      <div><dt>Parking space</dt><dd>{visit.spaceId} · Main facility, ground level</dd></div>
      <div><dt>Date</dt><dd><time dateTime={visit.date}>{date}</time></dd></div>
      <div><dt>Time</dt><dd>{visit.startTime} – {visit.endTime}{visit.endTime < visit.startTime && ' (next day)'}</dd></div>
    </>
  )
}

export default BookingVisitDetails
