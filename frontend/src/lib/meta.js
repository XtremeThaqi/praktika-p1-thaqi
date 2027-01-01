const descriptions = {
  '/': 'Projekt studentor për katalogun e bizneseve të komunës së Lipjanit.',
  '/bizneset': 'Kërko bizneset e Lipjanit sipas kategorisë, vendbanimit, shërbimeve dhe orarit.',
  '/kontakt':
    'Na shkruaj për të regjistruar një biznes, për korrigjime të të dhënave ose për reklamim.',
}

// Search results show about 155 characters; cut at a word boundary.
export function summarize(text, max = 155) {
  const clean = String(text ?? '')
    .replace(/\s+/g, ' ')
    .trim()
  if (clean.length <= max) return clean
  const cut = clean.slice(0, max - 1)
  const space = cut.lastIndexOf(' ')
  return `${(space > max / 2 ? cut.slice(0, space) : cut).replace(/[\s.,;:–-]+$/, '')}…`
}

export function pageDescription(pathname, text) {
  return summarize(text) || descriptions[pathname] || descriptions['/']
}

export function describePage(pathname, text) {
  document
    .querySelector('meta[name="description"]')
    ?.setAttribute('content', pageDescription(pathname, text))
}
