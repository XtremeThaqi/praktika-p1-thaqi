// Albanian count words: 1 biznes, 0 / 2 biznese.
export function plural(count, one, many) {
  return count === 1 ? one : many
}

export function countLabel(count, one, many) {
  return `${count} ${plural(count, one, many)}`
}

// Directory map: how many of the businesses on this page have a pin.
export function mapSummary(onMap, total) {
  if (onMap === 0) return 'Asnjë biznes në këtë faqe nuk ka ende vendndodhje në hartë.'
  if (total === 1) return 'Biznesi i kësaj faqeje është në hartë.'
  return `${onMap} nga ${total} bizneset e kësaj faqeje ${plural(onMap, 'është', 'janë')} në hartë.`
}

// "22:00–02:00 (të nesërmen)" when the closing time is past midnight.
export function hoursRange(opensAt, closesAt) {
  const opens = opensAt?.slice(0, 5)
  const closes = closesAt?.slice(0, 5)
  if (!opens || !closes) return ''
  return `${opens}–${closes}${closes < opens ? ' (të nesërmen)' : ''}`
}

const socialNames = { facebook: 'Facebook', instagram: 'Instagram', linkedin: 'LinkedIn' }

export function socialLabel(key) {
  return socialNames[key] || `${key.charAt(0).toUpperCase()}${key.slice(1)}`
}
