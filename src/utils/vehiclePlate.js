export const lebanesePlatePattern = '[ABGHJKMNORSTYZ] ?[0-9]{1,7}'

export function normalizeVehiclePlate(value = '') {
  return value.trim().toUpperCase().replace(/[٠-٩۰-۹]/g, (digit) => (
    String(digit.charCodeAt(0) - (digit <= '٩' ? 0x0660 : 0x06f0))
  ))
}

export function getVehiclePlateError(value) {
  const plate = normalizeVehiclePlate(value)
  if (!new RegExp(`^${lebanesePlatePattern}$`).test(plate) || !/[1-9]/.test(plate)) {
    return 'Enter a Lebanese private vehicle plate: a valid letter followed by 1–7 digits, for example B 123456.'
  }
  return ''
}

export function areVehiclePlatesEqual(first, second) {
  return normalizeVehiclePlate(first).replace(' ', '') === normalizeVehiclePlate(second).replace(' ', '')
}
