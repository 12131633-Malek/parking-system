export function formatDateInput(date = new Date()) {
  const year = String(date.getFullYear()).padStart(4, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

export function updateVisitPeriod(current, field, value) {
  return { ...current, [field]: value }
}

export function getPeriodError(period = {}) {
  const { date, startTime, endTime } = period ?? {}

  if (!date) return 'Choose a parking date.'

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return 'Choose a valid parking date.'
  }

  const calendarDate = new Date(`${date}T00:00:00`)
  if (
    Number(date.slice(0, 4)) < 1 ||
    Number.isNaN(calendarDate.getTime()) ||
    formatDateInput(calendarDate) !== date
  ) {
    return 'Choose a valid parking date.'
  }

  if (!startTime || !endTime) return 'Choose both a start time and an end time.'

  const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/
  if (!timePattern.test(startTime) || !timePattern.test(endTime)) {
    return 'Choose valid start and end times.'
  }

  if (endTime === startTime) {
    return 'Choose different start and end times.'
  }

  return ''
}

export function getBookingStartError(period, now = new Date()) {
  const startsAt = new Date(`${period.date}T${period.startTime}:00`)
  return startsAt < now ? 'Choose a start time that has not passed.' : ''
}

export function periodsOverlap(first, second) {
  if (getPeriodError(first) || getPeriodError(second)) return false
  const firstRange = getPeriodRange(first)
  const secondRange = getPeriodRange(second)
  return firstRange.start < secondRange.end && firstRange.end > secondRange.start
}

export function isConfirmedReservation({ status }) {
  return status === undefined || status === 'reserved' || status === 'occupied'
}

export function findConflictingReservation(spaceId, period, reservations = []) {
  return reservations.find((reservation) => (
    reservation.spaceId === spaceId &&
    isConfirmedReservation(reservation) &&
    periodsOverlap(period, reservation)
  ))
}

export function findOverlappingReservation(period, reservations) {
  return reservations.find((reservation) => (
    isConfirmedReservation(reservation) && periodsOverlap(period, reservation)
  ))
}

export function getPeriodRange(period) {
  const [year, month, day] = period.date.split('-').map(Number)
  const dayMinutes = Date.UTC(year, month - 1, day) / 60000
  const toMinutes = (time) => {
    const [hours, minutes] = time.split(':').map(Number)
    return hours * 60 + minutes
  }
  const start = dayMinutes + toMinutes(period.startTime)
  let end = dayMinutes + toMinutes(period.endTime)
  if (end < start) end += 1440
  return { start, end }
}
