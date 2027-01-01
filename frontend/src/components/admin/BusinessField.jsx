import { isRequired } from '../../lib/businessForm'

export function FieldError({ field, messages }) {
  if (!messages?.length) return null
  return (
    <p id={`error-${field}`} className="mt-1 text-sm font-medium text-red-900">
      {messages.join(' ')}
    </p>
  )
}

export function RequiredMark() {
  return (
    <span aria-hidden="true" className="text-red-900">
      *
    </span>
  )
}

// The attributes that every input needs: the id for the focus and the link to its error.
export function fieldAttributes(field, messages) {
  return {
    id: `business-${field}`,
    'aria-invalid': Boolean(messages),
    'aria-describedby': messages ? `error-${field}` : undefined,
    className: `field mt-2 scroll-mt-32 ${messages ? 'border-red-700 bg-red-50/40' : ''}`,
  }
}

// A label with *, (për publikim) or (opsionale), the input (the children) and the error.
export function BusinessField({ field, label, form, errors, intent, className = '', children }) {
  const requiredNow = isRequired(field, intent, form.status, form.is_demo)
  const requiredToPublish = isRequired(field, 'publish', 'draft', form.is_demo)
  return (
    <label className={`text-sm font-semibold ${className}`}>
      {label} {requiredNow && <RequiredMark />}
      {!requiredNow && (
        <span className="font-normal text-muted">
          {requiredToPublish ? '(për publikim)' : '(opsionale)'}
        </span>
      )}
      {children}
      <FieldError field={field} messages={errors[field]} />
    </label>
  )
}

// "inputProps" are extra attributes of the input, for example min and max.
export function TextField({ field, label, form, errors, intent, onChange, ...inputProps }) {
  return (
    <BusinessField
      field={field}
      label={label}
      form={form}
      errors={errors}
      intent={intent}
      className="block min-w-0"
    >
      <input
        type="text"
        {...inputProps}
        {...fieldAttributes(field, errors[field])}
        aria-required={isRequired(field, intent, form.status, form.is_demo)}
        value={form[field] ?? ''}
        onChange={(event) => onChange(field, event.target.value)}
      />
    </BusinessField>
  )
}
