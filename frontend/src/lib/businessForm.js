export const days = ['E diel', 'E hënë', 'E martë', 'E mërkurë', 'E enjte', 'E premte', 'E shtunë']
// The database counts from Sunday (0), but the form starts on Monday.
const displayDays = [1, 2, 3, 4, 5, 6, 0]
const hourParts = ['day_of_week', 'is_closed', 'opens_at', 'closes_at']

export const emptyBusinessForm = {
  name: '',
  description: '',
  category_id: '',
  settlement_id: '',
  phone: '',
  address: '',
  latitude: '',
  longitude: '',
  location_verified: false,
  is_demo: false,
  is_featured: false,
  email: '',
  website: '',
  social_links: { facebook: '', instagram: '', linkedin: '' },
  services: [],
  status: 'draft',
}

// Form fields can't hold null, so empty database values become ''.
export function formFromBusiness(business) {
  return {
    ...emptyBusinessForm,
    ...business,
    category_id: business.category_id || '',
    settlement_id: business.settlement_id || '',
    latitude: business.latitude ?? '',
    longitude: business.longitude ?? '',
    social_links: { ...emptyBusinessForm.social_links, ...(business.social_links || {}) },
    services: business.services.map((service) => service.id),
  }
}

// The form always shows seven days; the database has only the days with known hours.
export function hoursFromBusiness(business) {
  return blankHours().map((blankDay) => {
    const savedDay = business.hours.find((hour) => hour.day_of_week === blankDay.day_of_week)
    if (!savedDay) return blankDay
    return {
      ...savedDay,
      enabled: true,
      opens_at: savedDay.opens_at?.slice(0, 5) || '',
      closes_at: savedDay.closes_at?.slice(0, 5) || '',
    }
  })
}

// The opposite of formFromBusiness: empty fields go to the server as null.
export function businessDetails(form, hours) {
  const filledLinks = Object.entries(form.social_links).filter(([, url]) => url)
  return {
    ...form,
    status: 'draft',
    category_id: form.category_id ? Number(form.category_id) : null,
    settlement_id: form.settlement_id ? Number(form.settlement_id) : null,
    latitude: form.latitude === '' ? null : form.latitude,
    longitude: form.longitude === '' ? null : form.longitude,
    website: form.website || null,
    email: form.email || null,
    description: form.description || null,
    address: form.address || null,
    phone: form.phone || null,
    social_links: Object.fromEntries(filledLinks),
    hours: activeHours(hours),
  }
}

export function isRequired(field, intent, status, isDemo = false) {
  if (field === 'name') return true
  if (intent !== 'publish' && status !== 'published') return false
  if (['phone', 'address', 'latitude', 'longitude', 'location_verified'].includes(field)) {
    return !isDemo
  }
  return ['description', 'category_id', 'settlement_id'].includes(field)
}

export function blankHours() {
  return displayDays.map((day_of_week) => ({
    day_of_week,
    enabled: false,
    is_closed: false,
    opens_at: '08:00',
    closes_at: '17:00',
  }))
}

export function activeHours(hours) {
  return hours
    .filter((hour) => hour.enabled)
    .map(({ day_of_week, is_closed, opens_at, closes_at }) => ({
      day_of_week,
      is_closed,
      opens_at: is_closed ? null : opens_at,
      closes_at: is_closed ? null : closes_at,
    }))
}

// "services.0" and "hours.0" are about one entry of a list: show them with the whole list.
export function listErrors(list, errors) {
  const keys = Object.keys(errors).filter((key) => {
    const parts = key.split('.')
    return parts[0] === list && parts.length <= 2
  })
  return keys.flatMap((key) => errors[key])
}

// The server numbers only the days it received, so "hours.1" is the second enabled day.
export function errorsOfDay(day, hours, errors) {
  const index = activeHours(hours).findIndex((hour) => hour.day_of_week === day)
  const dayErrors = {}
  if (index === -1) return dayErrors
  for (const part of hourParts) dayErrors[part] = errors[`hours.${index}.${part}`]
  return dayErrors
}

// From the server's name of an error to the name of the field in the form.
export function fieldForError(key, hours) {
  if (/^hours(?:\.\d+)?$/.test(key)) return 'hours'
  const hour = /^hours\.(\d+)\.(.+)$/.exec(key)
  if (hour) {
    const row = activeHours(hours)[Number(hour[1])]
    return row ? `hours-${row.day_of_week}-${hour[2]}` : 'hours'
  }
  if (key.startsWith('services.')) return 'services'
  if (key.startsWith('social_links.')) return key.replace('.', '-')
  return key
}

export function sectionForField(field) {
  if (['latitude', 'longitude', 'location_verified'].includes(field)) return 'location'
  if (field === 'services' || field.startsWith('hours')) return 'schedule'
  if (
    ['image', 'alt_text', 'kind', 'email', 'website'].includes(field) ||
    field.startsWith('social_links-')
  )
    return 'media'
  return 'basic'
}

export function firstInvalidField(errors, hours) {
  const fields = Object.keys(errors).map((key) => fieldForError(key, hours))
  const order = [
    'name',
    'description',
    'category_id',
    'settlement_id',
    'phone',
    'address',
    'latitude',
    'longitude',
    'location_verified',
    'services',
    ...displayDays.flatMap((day) => hourParts.map((part) => `hours-${day}-${part}`)),
    'image',
    'kind',
    'alt_text',
    'website',
    'email',
    'social_links-facebook',
    'social_links-instagram',
    'social_links-linkedin',
  ]
  return order.find((field) => fields.includes(field)) || fields[0]
}

export function focusInvalidField(field, root = document) {
  const target = root.getElementById(`business-${field}`)
  if (!target) return false
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  target.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth', block: 'center' })
  target.focus({ preventScroll: true })
  return true
}

export function applyWeekdayHours(hours, opens_at, closes_at) {
  return hours.map((hour) =>
    hour.day_of_week >= 1 && hour.day_of_week <= 5
      ? { ...hour, enabled: true, is_closed: false, opens_at, closes_at }
      : hour,
  )
}

export function mapPoint(point) {
  return [point.lat.toFixed(7), point.lng.toFixed(7)]
}

export function validPoint(latitude, longitude) {
  const lat = Number(latitude)
  const lng = Number(longitude)
  return (
    latitude !== '' &&
    latitude != null &&
    longitude !== '' &&
    longitude != null &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180
  )
}

export function hasNewImage(images, knownIds, altText, kind) {
  return images.some(
    (image) => !knownIds.has(image.id) && image.alt_text === altText && image.kind === kind,
  )
}

export function confirmArchiveAction(name, dirty, confirm) {
  return confirm(
    dirty
      ? `Ndryshimet e paruajtura do të humbin. Të arkivohet biznesi “${name}”?`
      : `A dëshironi ta arkivoni biznesin “${name}”?`,
  )
}

export function confirmLogoutAction(dirty, confirm) {
  return (
    !dirty || confirm('Ndryshimet e paruajtura do të humbin nëse dilni nga paneli. Të vazhdohet?')
  )
}

export function guardUnsavedHistory(event, dirty, restoringHistory, history, confirmLeave) {
  if (restoringHistory.current) {
    restoringHistory.current = false
    event.stopImmediatePropagation()
  } else if (dirty && !confirmLeave()) {
    event.stopImmediatePropagation()
    restoringHistory.current = true
    history.forward()
  }
}
