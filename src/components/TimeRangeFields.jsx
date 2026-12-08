const fields = [
  { name: 'date', label: 'Date', type: 'date' },
  { name: 'startTime', label: 'Start time', type: 'time' },
  { name: 'endTime', label: 'End time', type: 'time' },
]

function TimeRangeFields({ period, onChange, error }) {
  return (
    <div className="visit-fields">
      {fields.map((field) => (
        <label key={field.name} className="form-field" htmlFor={'visit-' + field.name}>
          <span>{field.label}</span>
          <input
            id={'visit-' + field.name}
            name={field.name}
            type={field.type}
            value={period[field.name]}
            onChange={(event) => onChange(field.name, event.target.value)}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? 'visit-error' : 'visit-hint'}
            required
          />
        </label>
      ))}
    </div>
  )
}

export default TimeRangeFields
