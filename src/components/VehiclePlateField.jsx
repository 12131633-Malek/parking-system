import { getVehiclePlateError, normalizeVehiclePlate } from '../utils/vehiclePlate'

function VehiclePlateField({ id, defaultValue = '' }) {
  const hintId = id + '-hint'

  return (
    <label className="form-field" htmlFor={id}>
      <span>Lebanese vehicle plate (required)</span>
      <input
        id={id}
        name="vehiclePlate"
        type="text"
        defaultValue={defaultValue}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        required
        placeholder="B 123456"
        onChange={(event) => event.currentTarget.setCustomValidity('')}
        onBlur={(event) => {
          const field = event.currentTarget
          field.value = normalizeVehiclePlate(field.value)
          field.setCustomValidity(getVehiclePlateError(field.value))
        }}
        aria-describedby={hintId}
      />
      <small id={hintId}>Private Lebanese plates only. Enter the letter and 1–7 digits, e.g. B 123456.</small>
    </label>
  )
}

export default VehiclePlateField
