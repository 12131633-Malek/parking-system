import { formatDateInput } from '../utils/booking.js'
import { parkingSpaces } from './mockData.js'

const drivers = [
  { name: 'Maya Haddad', email: 'maya@example.com', vehiclePlate: 'B 204681' },
  { name: 'Karim Nasser', email: 'karim@example.com', vehiclePlate: 'G 715402' },
  { name: 'Lina Khoury', email: 'lina@example.com', vehiclePlate: 'J 883092' },
  { name: 'Omar Saleh', email: 'omar@example.com', vehiclePlate: 'B 456210' },
  { name: 'Nour Mansour', email: 'nour@example.com', vehiclePlate: 'A 103714' },
  { name: 'Samir Daher', email: 'samir@example.com', vehiclePlate: 'N 778291' },
]

function formatTime(date) {
  return [date.getHours(), date.getMinutes()].map((part) => String(part).padStart(2, '0')).join(':')
}

export function createDemoReservations(now = new Date()) {
  const reservations = []

  function addReservation(spaceId, startsAt, endsAt, status = 'reserved') {
    const driver = drivers[reservations.length % drivers.length]
    reservations.push({
      ...driver,
      id: `SP-${1041 + reservations.length}`,
      spaceId,
      date: formatDateInput(startsAt),
      startTime: formatTime(startsAt),
      endTime: formatTime(endsAt),
      status,
    })
  }

  const dailyCounts = [11, 17, 13, 19, 14, 9, 12, 10, 16, 12, 19, 15, 21]
  dailyCounts.forEach((count, dayIndex) => {
    for (let index = 0; index < count; index += 1) {
      const hour = index < parkingSpaces.length ? 9 : 14
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dailyCounts.length + dayIndex, hour)
      const end = new Date(start)
      end.setHours(hour + 2)
      const space = parkingSpaces[(index + dayIndex) % parkingSpaces.length]
      addReservation(space.id, start, end, index % 13 === 6 ? 'cancelled' : 'reserved')
    }
  })

  function offsetMinutes(minutes) {
    const date = new Date(now)
    date.setMinutes(now.getMinutes() + minutes, 0, 0)
    return date
  }

  const activeSpaces = ['A2', 'A5', 'A6', 'B1', 'B4', 'B7']
  activeSpaces.forEach((space, index) => {
    addReservation(space, offsetMinutes(-30 - index * 7), offsetMinutes(45 + index * 10))
  })
  addReservation('A4', offsetMinutes(90), offsetMinutes(150))
  addReservation('B3', offsetMinutes(75), offsetMinutes(165), 'cancelled')
  addReservation('B6', offsetMinutes(40), offsetMinutes(100))

  return reservations
}
