import test from 'node:test'
import assert from 'node:assert/strict'
import {
  findConflictingReservation,
  findOverlappingReservation,
  formatDateInput,
  getBookingStartError,
  getPeriodError,
  periodsOverlap,
  updateVisitPeriod,
} from './booking.js'
import { defaultVisitDate, initialReservations, parkingSpaces } from '../data/mockData.js'

const date = '2026-11-04'
const period = (startTime, endTime, visitDate = date) => ({
  date: visitDate, startTime, endTime,
})
const reservation = period('10:00', '11:00')

test('changing times preserves the selected space while the visit is edited', () => {
  const next = updateVisitPeriod({ ...reservation, spaceId: 'A1' }, 'startTime', '22:00')
  assert.equal(next.endTime, '11:00')
  assert.equal(next.spaceId, 'A1')
  assert.equal(getPeriodError(next), '')
})

test('editing the time or date of a selected space can resolve an overlapping reservation', () => {
  const original = { ...reservation, spaceId: 'A1', status: 'reserved' }
  const draft = { ...reservation, spaceId: 'A2' }
  assert.equal(findOverlappingReservation(draft, [original]), original)

  const nextDate = updateVisitPeriod(draft, 'date', '2026-11-05')
  assert.equal(nextDate.spaceId, 'A2')
  assert.equal(findOverlappingReservation(nextDate, [original]), undefined)

  const newEnd = updateVisitPeriod(draft, 'endTime', '12:00')
  const nextTime = updateVisitPeriod(newEnd, 'startTime', '11:00')
  assert.equal(nextTime.spaceId, 'A2')
  assert.equal(findOverlappingReservation(nextTime, [original]), undefined)
})

test('overnight bookings overlap visits on either side of midnight', () => {
  const overnight = period('22:00', '02:00')
  assert.equal(getPeriodError(overnight), '')
  assert.equal(periodsOverlap(overnight, period('23:00', '23:30')), true)
  assert.equal(periodsOverlap(overnight, period('01:00', '03:00', '2026-11-05')), true)
  assert.equal(periodsOverlap(overnight, period('02:00', '03:00', '2026-11-05')), false)
  assert.equal(periodsOverlap(overnight, period('01:00', '03:00')), false)
  assert.equal(periodsOverlap(period('23:00', '01:00', '2026-12-31'), period('00:00', '00:30', '2027-01-01')), true)
})

test('date input formatting uses the local calendar date', () => {
  assert.equal(formatDateInput(new Date(2026, 0, 2, 0, 30)), '2026-01-02')
  assert.equal(formatDateInput(new Date(2026, 0, 2, 23, 30)), '2026-01-02')
})

test('valid same-day periods, leap dates, and past dates can be browsed', () => {
  assert.equal(getPeriodError(period('10:00', '11:00')), '')
  assert.equal(getPeriodError(period('00:00', '23:59', '2024-02-29')), '')
  assert.equal(getPeriodError(period('10:00', '11:00', '2000-01-01')), '')
})

test('booking rejects starts that have passed while allowing future and current starts', () => {
  const now = new Date(2026, 10, 4, 10)
  assert.equal(getBookingStartError(period('10:00', '11:00'), now), '')
  assert.equal(getBookingStartError(period('10:01', '11:00'), now), '')
  assert.equal(getBookingStartError(period('09:00', '11:00', '2026-11-05'), now), '')
  assert.notEqual(getBookingStartError(period('09:59', '11:00'), now), '')
  assert.notEqual(getBookingStartError(period('23:00', '11:00', '2026-11-03'), now), '')
  assert.notEqual(getBookingStartError(period('10:00', '11:00'), new Date(2026, 10, 4, 10, 0, 1)), '')
})

test('a user can book different spaces before or after other reservations', () => {
  const first = { ...reservation, spaceId: 'A1', status: 'reserved' }
  const second = { ...period('13:00', '14:00'), spaceId: 'A2', status: 'reserved' }
  const bookings = [first, second]

  assert.equal(findOverlappingReservation({ ...reservation, spaceId: 'B1' }, bookings), first)
  assert.equal(findOverlappingReservation(period('12:30', '13:30'), bookings), second)
  assert.equal(findOverlappingReservation(period('09:00', '10:00'), bookings), undefined)
  assert.equal(findOverlappingReservation(period('11:00', '13:00'), bookings), undefined)
  assert.equal(findOverlappingReservation(period('10:00', '11:00', '2026-11-05'), bookings), undefined)
})

test('a user cannot overlap an overnight reservation unless it is cancelled', () => {
  const booking = { ...period('22:00', '02:00'), spaceId: 'A1' }
  const duringVisit = period('01:00', '03:00', '2026-11-05')

  assert.equal(findOverlappingReservation(duringVisit, [booking]), booking)
  assert.equal(findOverlappingReservation(period('02:00', '03:00', '2026-11-05'), [booking]), undefined)
  assert.equal(findOverlappingReservation(duringVisit, [{ ...booking, status: 'cancelled' }]), undefined)
})

test('missing and malformed period values are rejected', () => {
  for (const candidate of [
    undefined,
    null,
    {},
    { date },
    { date, startTime: '10:00' },
    { date, endTime: '11:00' },
    period('9:00', '11:00'),
    period('10:00', '24:00'),
    period('10:60', '11:00'),
    period('10:00:00', '11:00'),
  ]) {
    assert.notEqual(getPeriodError(candidate), '')
  }
})

test('dates must be real calendar days in YYYY-MM-DD format', () => {
  for (const invalidDate of [
    '2026-02-29', '2026-02-30', '2026-04-31', '2026-13-01',
    '2026-00-01', '2026-01-00', '0000-01-01', '2026-1-04', 'not-a-date',
  ]) {
    assert.notEqual(getPeriodError(period('10:00', '11:00', invalidDate)), '')
  }
})

test('zero-length periods are rejected', () => {
  assert.notEqual(getPeriodError(period('10:00', '10:00')), '')
})

test('overlap includes equal intervals and full containment in either direction', () => {
  assert.equal(periodsOverlap(reservation, reservation), true)
  assert.equal(periodsOverlap(period('09:00', '12:00'), reservation), true)
  assert.equal(periodsOverlap(period('10:15', '10:45'), reservation), true)
})

test('partial overlap at either end blocks the requested period', () => {
  assert.equal(periodsOverlap(period('09:30', '10:30'), reservation), true)
  assert.equal(periodsOverlap(period('10:30', '11:30'), reservation), true)
})

test('adjacent bookings and separated periods do not overlap', () => {
  assert.equal(periodsOverlap(period('09:00', '10:00'), reservation), false)
  assert.equal(periodsOverlap(period('11:00', '12:00'), reservation), false)
  assert.equal(periodsOverlap(period('12:00', '13:00'), reservation), false)
})

test('identical times on different dates do not overlap', () => {
  assert.equal(periodsOverlap(period('10:00', '11:00', '2026-11-05'), reservation), false)
})

test('invalid periods never report an overlap', () => {
  assert.equal(periodsOverlap(period('bad', '10:00'), reservation), false)
  assert.equal(periodsOverlap(reservation, period('10:00', '10:00')), false)
  assert.equal(periodsOverlap(null, reservation), false)
})

test('reservation lookup only blocks the same space and date', () => {
  const records = [{ ...reservation, spaceId: 'A1', status: 'reserved' }]
  assert.equal(findConflictingReservation('A1', reservation, records), records[0])
  assert.equal(findConflictingReservation('A2', reservation, records), undefined)
  assert.equal(findConflictingReservation('A1', period('10:00', '11:00', '2026-11-05'), records), undefined)
})

test('occupied samples block only their time interval', () => {
  const records = [{ ...reservation, spaceId: 'A1', status: 'occupied' }]
  assert.equal(findConflictingReservation('A1', period('10:30', '11:30'), records), records[0])
  assert.equal(findConflictingReservation('A1', period('11:00', '12:00'), records), undefined)
})

test('lookup supports confirmed records without a status and ignores other statuses', () => {
  const record = { ...reservation, spaceId: 'A1' }
  assert.equal(findConflictingReservation('A1', reservation, [record]), record)
  assert.equal(findConflictingReservation('A1', reservation, [{ ...record, status: 'draft' }]), undefined)
  assert.equal(findConflictingReservation('A1', reservation), undefined)
})

test('all sixteen spaces are available when there are no confirmed reservations', () => {
  assert.equal(parkingSpaces.length, 16)
  assert.equal(new Set(parkingSpaces.map((space) => space.id)).size, 16)
  assert.deepEqual(initialReservations, [])

  const unavailable = parkingSpaces.filter((space) => (
    findConflictingReservation(space.id, period('10:00', '11:00', defaultVisitDate), initialReservations)
  ))
  assert.equal(unavailable.length, 0)
})

test('a confirmed reservation blocks only its space during overlapping periods', () => {
  const confirmed = { ...reservation, id: 'test-booking', spaceId: 'A1', status: 'reserved' }
  const records = [...initialReservations, confirmed]

  const unavailable = parkingSpaces.filter((space) => (
    findConflictingReservation(space.id, reservation, records)
  ))
  assert.deepEqual(unavailable.map((space) => space.id), ['A1'])
  assert.equal(findConflictingReservation('A1', period('09:30', '10:30'), records), confirmed)
  assert.equal(findConflictingReservation('A1', period('10:30', '11:30'), records), confirmed)

  assert.equal(findConflictingReservation('A1', period('09:00', '10:00'), records), undefined)
  assert.equal(findConflictingReservation('A1', period('11:00', '12:00'), records), undefined)
  assert.equal(findConflictingReservation('A1', period('12:00', '13:00'), records), undefined)
  assert.equal(findConflictingReservation('A1', period('10:00', '11:00', '2026-11-05'), records), undefined)
  assert.deepEqual(initialReservations, [])
})
