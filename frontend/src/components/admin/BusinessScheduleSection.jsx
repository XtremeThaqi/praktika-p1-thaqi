import { applyWeekdayHours, errorsOfDay, listErrors } from '../../lib/businessForm'
import { FieldError } from './BusinessField'
import BusinessHoursRow from './BusinessHoursRow'
import FormSection from './FormSection'

export default function BusinessScheduleSection({
  open,
  onToggle,
  services,
  chosenServices,
  onServicesChange,
  hours,
  onHoursChange,
  weekdayHours,
  onWeekdayHoursChange,
  errors,
  onMessage,
}) {
  const serviceErrors = listErrors('services', errors)

  function toggleService(id, checked) {
    onServicesChange(
      checked ? [...chosenServices, id] : chosenServices.filter((chosenId) => chosenId !== id),
    )
  }

  function changeDay(day, part, value) {
    onHoursChange(
      hours.map((hour) => (hour.day_of_week === day ? { ...hour, [part]: value } : hour)),
    )
  }

  function applyToWeekdays() {
    const { opens_at, closes_at } = weekdayHours
    if (!opens_at || !closes_at || opens_at === closes_at) {
      onMessage('Orari kërkon dy orë të ndryshme.')
      return
    }
    const weekdaysHaveHours = hours.some(
      (hour) => hour.day_of_week >= 1 && hour.day_of_week <= 5 && hour.enabled,
    )
    if (
      weekdaysHaveHours &&
      !window.confirm('Të zëvendësohet orari ekzistues për ditët e punës?')
    ) {
      return
    }
    onHoursChange(applyWeekdayHours(hours, opens_at, closes_at))
    onMessage('Orari u aplikua për ditët e punës.')
  }

  return (
    <FormSection name="schedule" title="03 — Shërbimet dhe orari" open={open} onToggle={onToggle}>
      <p className="text-sm text-muted">
        Ditët pa shënuar kanë orar të panjohur; “Mbyllur” do të thotë mbyllur shprehimisht. Orari
        mund të kalojë mesnatën.
      </p>
      <fieldset className="mt-4">
        <legend
          id="business-services"
          tabIndex="-1"
          aria-invalid={serviceErrors.length > 0}
          aria-describedby={serviceErrors.length > 0 ? 'error-services' : undefined}
          className="font-semibold text-forest"
        >
          Shërbimet · {chosenServices.length} të zgjedhura
        </legend>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {services.map((service) => (
            <label key={service.id} className="check-row rounded-lg px-2 hover:bg-paper">
              <input
                type="checkbox"
                checked={chosenServices.includes(service.id)}
                onChange={(event) => toggleService(service.id, event.target.checked)}
              />
              {service.name}
            </label>
          ))}
        </div>
        <FieldError field="services" messages={serviceErrors} />
      </fieldset>
      <div className="mt-5 rounded-xl bg-paper p-3 sm:p-4">
        <p className="text-sm font-semibold">Apliko orarin për ditët e punës</p>
        <div className="mt-2 flex flex-wrap items-end gap-3">
          <label className="text-sm">
            Hapet
            <input
              type="time"
              className="field mt-1"
              value={weekdayHours.opens_at}
              onChange={(event) =>
                onWeekdayHoursChange({ ...weekdayHours, opens_at: event.target.value })
              }
            />
          </label>
          <label className="text-sm">
            Mbyllet
            <input
              type="time"
              className="field mt-1"
              value={weekdayHours.closes_at}
              onChange={(event) =>
                onWeekdayHoursChange({ ...weekdayHours, closes_at: event.target.value })
              }
            />
          </label>
          <button type="button" className="button-secondary" onClick={applyToWeekdays}>
            Apliko orarin
          </button>
        </div>
      </div>
      <div id="business-hours" tabIndex="-1" className="mt-4 space-y-2">
        <FieldError field="hours" messages={listErrors('hours', errors)} />
        {hours.map((hour) => (
          <BusinessHoursRow
            key={hour.day_of_week}
            hour={hour}
            errors={errorsOfDay(hour.day_of_week, hours, errors)}
            onChange={(part, value) => changeDay(hour.day_of_week, part, value)}
          />
        ))}
      </div>
    </FormSection>
  )
}
