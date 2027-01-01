import BusinessLocationPicker from '../BusinessLocationPicker'
import { isRequired } from '../../lib/businessForm'
import { FieldError, RequiredMark, TextField } from './BusinessField'
import FormSection from './FormSection'

export default function BusinessLocationSection({
  open,
  onToggle,
  coordinatesOpen,
  onToggleCoordinates,
  onPointChange,
  ...fieldProps
}) {
  const { form, errors, intent, onChange } = fieldProps
  const hasPoint = form.latitude !== '' && form.longitude !== ''
  const checkRequired = isRequired('location_verified', intent, form.status, form.is_demo)

  return (
    <FormSection name="location" title="02 — Vendndodhja" open={open} onToggle={onToggle}>
      <BusinessLocationPicker
        latitude={form.latitude}
        longitude={form.longitude}
        onChange={onPointChange}
      />
      <p className="mt-3 text-sm text-muted">
        {hasPoint
          ? `Pini: ${form.latitude}, ${form.longitude}`
          : 'Nuk është zgjedhur ende një pin.'}
      </p>
      <button
        type="button"
        className="mt-4 min-h-11 font-semibold text-forest underline"
        aria-expanded={coordinatesOpen}
        aria-controls="manual-coordinates"
        onClick={onToggleCoordinates}
      >
        Koordinatat manuale {coordinatesOpen ? '−' : '+'}
      </button>
      {coordinatesOpen && (
        <div id="manual-coordinates" className="mt-3 grid gap-4 sm:grid-cols-2">
          <TextField
            field="latitude"
            label="Gjerësia gjeografike"
            type="number"
            min={-90}
            max={90}
            step="any"
            {...fieldProps}
          />
          <TextField
            field="longitude"
            label="Gjatësia gjeografike"
            type="number"
            min={-180}
            max={180}
            step="any"
            {...fieldProps}
          />
        </div>
      )}
      <label className="check-row mt-4">
        <input
          id="business-is_demo"
          type="checkbox"
          checked={Boolean(form.is_demo)}
          onChange={(event) => onChange('is_demo', event.target.checked)}
        />
        Të dhëna demonstrimi të simuluara
      </label>
      <label className="check-row mt-2 font-semibold">
        <input
          id="business-location_verified"
          type="checkbox"
          checked={Boolean(form.location_verified)}
          aria-invalid={Boolean(errors.location_verified)}
          aria-describedby={errors.location_verified ? 'error-location_verified' : undefined}
          aria-required={checkRequired}
          onChange={(event) => onChange('location_verified', event.target.checked)}
        />
        Kam kontrolluar që pini përputhet me adresën {checkRequired && <RequiredMark />}
      </label>
      <FieldError field="location_verified" messages={errors.location_verified} />
    </FormSection>
  )
}
