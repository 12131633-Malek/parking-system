import { formatDateInput } from '../utils/booking.js'
const today = new Date()
const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1)

export const defaultVisitDate = formatDateInput(tomorrow)

export const parkingSpaces = [
  { id: 'A1', row: 'A' },
  { id: 'A2', row: 'A' },
  { id: 'A3', row: 'A' },
  { id: 'A4', row: 'A' },
  { id: 'A5', row: 'A' },
  { id: 'A6', row: 'A' },
  { id: 'A7', row: 'A' },
  { id: 'A8', row: 'A' },
  { id: 'B1', row: 'B' },
  { id: 'B2', row: 'B' },
  { id: 'B3', row: 'B' },
  { id: 'B4', row: 'B' },
  { id: 'B5', row: 'B' },
  { id: 'B6', row: 'B' },
  { id: 'B7', row: 'B' },
  { id: 'B8', row: 'B' },
]
export const initialReservations = []
