function ParkingSpace({ space, status, onSelect, unavailableReason = 'Reserved' }) {
  const isUnavailable = status === 'unavailable'
  const isDisabled = !onSelect || isUnavailable || status === 'unknown'
  const labels = {
    available: 'Available',
    unavailable: unavailableReason,
    selected: 'Selected',
    unknown: 'Set time',
  }
  const label = labels[status]
  const description = status === 'selected'
    ? 'Selected, not booked'
    : isUnavailable ? label + ' during your visit' : label

  return (
    <button
      type="button"
      className={'parking-space parking-space--' + status}
      disabled={isDisabled}
      aria-pressed={status === 'selected'}
      aria-label={space.id + ', ' + description}
      title={space.id + ': ' + description}
      onClick={() => onSelect?.(space.id)}
    >
      <strong className="parking-space-number">{space.id}</strong>
      <span className="parking-space-icon" aria-hidden="true">
        {status === 'selected' ? '✓' : isUnavailable ? (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
            <path d="m5 9 2-5h10l2 5M4 9h16v9H4zM7 13h2m6 0h2M6 18v2m12-2v2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ) : status === 'unknown' ? '—' : 'P'}
      </span>
      <span className="parking-space-status">{label}</span>
    </button>
  )
}

export default ParkingSpace
