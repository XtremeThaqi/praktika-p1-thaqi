import { days } from '../../lib/businessForm'
import { FieldError } from './BusinessField'

// One day of the opening hours. "errors" has only the errors of this day.
export default function BusinessHoursRow({ hour, errors, onChange }) {
  const day = hour.day_of_week

  function inputAttributes(part) {
    return {
      id: `business-hours-${day}-${part}`,
      'aria-invalid': Boolean(errors[part]),
      'aria-describedby': errors[part] ? `error-hours-${day}-${part}` : undefined,
    }
  }

  function timeInput(part, label) {
    return (
      <label className="min-w-0 text-sm">
        {label}
        <input
          {...inputAttributes(part)}
          type="time"
          className={`field mt-1 ${errors[part] ? 'border-red-700' : ''}`}
          disabled={!hour.enabled || hour.is_closed}
          value={hour[part] || ''}
          onChange={(event) => onChange(part, event.target.value)}
        />
        <FieldError field={`hours-${day}-${part}`} messages={errors[part]} />
      </label>
    )
  }

  return (
    <div className="grid grid-cols-2 gap-2 rounded-xl border border-line p-3 sm:grid-cols-[120px_110px_1fr_1fr] sm:items-center">
      <div>
        <label className="check-row gap-2 font-semibold">
          <input
            {...inputAttributes('day_of_week')}
            type="checkbox"
            checked={hour.enabled}
            onChange={(event) => onChange('enabled', event.target.checked)}
          />
          {days[day]}
        </label>
        <FieldError field={`hours-${day}-day_of_week`} messages={errors.day_of_week} />
      </div>
      <div>
        <label className="check-row gap-2">
          <input
            {...inputAttributes('is_closed')}
            type="checkbox"
            disabled={!hour.enabled}
            checked={hour.is_closed}
            onChange={(event) => onChange('is_closed', event.target.checked)}
          />
          Mbyllur
        </label>
        <FieldError field={`hours-${day}-is_closed`} messages={errors.is_closed} />
      </div>
      {timeInput('opens_at', 'Hapet')}
      {timeInput('closes_at', 'Mbyllet')}
    </div>
  )
}
