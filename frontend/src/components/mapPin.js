import L from 'leaflet'

export function mapPin(color) {
  return L.divIcon({
    className: '',
    html: `<svg viewBox="-24 -61 48 63" width="34" height="45" aria-hidden="true"><path d="M0 0C-26-30-22-58 0-58S26-30 0 0z" fill="${color}" stroke="#fff" stroke-width="3"/><circle cy="-37" r="8" fill="#fff"/></svg>`,
    iconSize: [34, 45],
    iconAnchor: [17, 44],
    popupAnchor: [0, -40],
  })
}
