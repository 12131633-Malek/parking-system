import { formatDateInput, getPeriodError, getPeriodRange, isConfirmedReservation } from './booking.js'

export function getAdminVisit(reservation, now) {
  if (reservation.status === 'cancelled') return { reservation, status: 'cancelled' }
  if (!isConfirmedReservation(reservation) || getPeriodError(reservation)) return { reservation, status: 'unknown' }

  const { start, end } = getPeriodRange(reservation)
  const nowMinutes = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours(), now.getMinutes()) / 60_000
  const status = end <= nowMinutes ? 'completed' : start <= nowMinutes ? 'in-progress' : 'upcoming'
  return { reservation, status }
}

export function canCancelVisit(visit) {
  return visit.status === 'in-progress' || visit.status === 'upcoming'
}

export function getSpaceRemovalError(id, reservations, now) {
  const hasOpenVisit = reservations.some((reservation) => (
    reservation.spaceId === id && canCancelVisit(getAdminVisit(reservation, now))
  ))
  return hasOpenVisit ? `Space ${id} has active or upcoming reservations. Resolve those bookings before removing it.` : ''
}

export function cancelOpenReservation(reservations, id, now) {
  return reservations.map((reservation) => (
    reservation.id === id && canCancelVisit(getAdminVisit(reservation, now))
      ? { ...reservation, status: 'cancelled' }
      : reservation
  ))
}

export function getReservationActivity(reservations, today, numberOfDays) {
  const counts = new Map()
  for (const reservation of reservations) {
    counts.set(reservation.date, (counts.get(reservation.date) ?? 0) + 1)
  }

  return Array.from({ length: numberOfDays }, (_, index) => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - numberOfDays + index + 1)
    return { date, count: counts.get(formatDateInput(date)) ?? 0 }
  })
}
