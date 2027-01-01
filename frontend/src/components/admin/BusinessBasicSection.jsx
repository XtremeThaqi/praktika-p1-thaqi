import { isRequired } from '../../lib/businessForm'
import { BusinessField, FieldError, TextField, fieldAttributes } from './BusinessField'
import FormSection from './FormSection'

export default function BusinessBasicSection({ open, onToggle, lookups, ...fieldProps }) {
  const { form, errors, intent, onChange } = fieldProps
  const descriptionAttributes = fieldAttributes('description', errors.description)

  return (
    <FormSection name="basic" title="01 — Informacioni bazë" open={open} onToggle={onToggle}>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField field="name" label="Emri i biznesit" {...fieldProps} />
        <SelectField
          field="category_id"
          label="Kategoria"
          options={lookups.categories}
          {...fieldProps}
        />
        <SelectField
          field="settlement_id"
          label="Vendbanimi"
          options={lookups.settlements}
          {...fieldProps}
        />
        <TextField field="phone" label="Telefoni" type="tel" {...fieldProps} />
        <div className="sm:col-span-2">
          <TextField field="address" label="Adresa" {...fieldProps} />
        </div>
        <BusinessField
          field="description"
          label="Përshkrimi"
          className="sm:col-span-2"
          form={form}
          errors={errors}
          intent={intent}
        >
          <textarea
            {...descriptionAttributes}
            aria-required={isRequired('description', intent, form.status, form.is_demo)}
            className={`${descriptionAttributes.className} min-h-28`}
            value={form.description || ''}
            onChange={(event) => onChange('description', event.target.value)}
          />
        </BusinessField>
        <div className="sm:col-span-2">
          <label className="check-row font-semibold">
            <input
              id="business-is_featured"
              type="checkbox"
              checked={Boolean(form.is_featured)}
              aria-describedby="is-featured-help"
              onChange={(event) => onChange('is_featured', event.target.checked)}
            />
            I veçuar
          </label>
          <p id="is-featured-help" className="text-xs text-muted">
            Shfaqet në ballinë (deri në 6 biznese). Nëse janë më pak, ballina plotësohet me bizneset
            më të reja të publikuara.
          </p>
          <FieldError field="is_featured" messages={errors.is_featured} />
        </div>
      </div>
    </FormSection>
  )
}

function SelectField({ field, label, options, form, errors, intent, onChange }) {
  return (
    <BusinessField field={field} label={label} form={form} errors={errors} intent={intent}>
      <select
        {...fieldAttributes(field, errors[field])}
        aria-required={isRequired(field, intent, form.status, form.is_demo)}
        value={form[field]}
        onChange={(event) => onChange(field, event.target.value)}
      >
        <option value="">Zgjidhni</option>
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.name}
          </option>
        ))}
      </select>
    </BusinessField>
  )
}
