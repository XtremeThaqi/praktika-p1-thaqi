export const businessStatusLabels = {
  draft: 'Draft',
  published: 'I publikuar',
  archived: 'I arkivuar',
}

export function coordinates(business) {
  const { latitude, longitude } = business
  if (
    latitude == null ||
    longitude == null ||
    String(latitude).trim() === '' ||
    String(longitude).trim() === ''
  )
    return null
  const lat = Number(latitude)
  const lng = Number(longitude)
  return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180
    ? [lat, lng]
    : null
}

function mentions(text, name) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`(^|[^\\p{L}])${escaped}($|[^\\p{L}])`, 'iu').test(text)
}

// "Janjevë · Rruga X", but only the address when it already names the settlement.
export function placeLine(business) {
  const settlement = business.settlement?.name?.trim() || ''
  const address = typeof business.address === 'string' ? business.address.trim() : ''
  if (settlement && address && mentions(address, settlement)) return address
  return [settlement, address].filter(Boolean).join(' · ')
}

// Directions to the pin; without a pin, a map search for the published address.
export function directionsUrl(business) {
  const point = coordinates(business)
  if (point) return `https://www.google.com/maps/dir/?api=1&destination=${point.join(',')}`
  const address = typeof business.address === 'string' ? business.address.trim() : ''
  if (!address) return null
  const settlement = business.settlement?.name?.trim() || ''
  const place = settlement && !mentions(address, settlement) ? settlement : ''
  const query = [address, place, 'Kosovë'].filter(Boolean).join(', ')
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`
}

export function hasContactDetails(business) {
  return Boolean(
    phoneUrl(business.phone) ||
    emailUrl(business.email) ||
    (typeof business.website === 'string' && business.website.trim()) ||
    Object.values(business.social_links || {}).some(Boolean),
  )
}

export function phoneUrl(phone) {
  if (typeof phone !== 'string' || !/^\+?[\d\s().-]+$/.test(phone.trim())) return null
  const number = phone.replace(/[\s().-]/g, '')
  return /^\+?\d{3,15}$/.test(number) ? `tel:${number}` : null
}

export function emailUrl(email) {
  return typeof email === 'string' && /^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(email)
    ? `mailto:${encodeURIComponent(email).replace('%40', '@')}`
    : null
}

export function profilePath(slug) {
  return `/bizneset/${encodeURIComponent(slug)}`
}

// The API follows an old slug to the current profile; the address bar should too.
export function renamedProfilePath(requestedSlug, business) {
  return business?.slug && business.slug !== requestedSlug ? profilePath(business.slug) : null
}
