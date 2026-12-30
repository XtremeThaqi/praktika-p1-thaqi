// How the shop of each category looks. "top" is where the wall starts in the
// drawing, so a smaller number is a taller shop.
const looks = {
  automjete: { color: '#51708f', wall: '#f6f1e6', top: 56, roof: 'flat', picture: 'car' },
  gastronomi: { color: '#a4553f', wall: '#e9c3ae', top: 16, roof: 'gable', picture: 'cup' },
  shendetesi: { color: '#4d7a62', wall: '#c3d8c6', top: 44, roof: 'block', picture: 'cross' },
  'sherbime-profesionale': { color: '#8a6b35', wall: '#f1dfb4', top: 0, roof: 'flat', picture: 'briefcase' },
  teknologji: { color: '#46598a', wall: '#b9c6df', top: 50, roof: 'gable', picture: 'laptop' },
  tregti: { color: '#7b5682', wall: '#dcc7dc', top: 22, roof: 'block', picture: 'bag' },
}
const allLooks = Object.values(looks)

// A category added in the admin takes the colours of one from the list, by its id.
export function shopLook(category) {
  if (Object.hasOwn(looks, category?.slug ?? '')) return looks[category.slug]
  return { ...allLooks[(category?.id || 0) % allLooks.length], picture: 'shop' }
}

// Text size on the sign, as a percentage of the shop's width.
export function signSize(name) {
  if (name.length <= 12) return 10.5
  if (name.length <= 21) return 8.4
  if (name.length <= 40) return 7.6
  return 6
}

// The most equal rows with at most "max" shops in one: 7 with max 6 is 4 + 3.
export function shopsPerRow(count, max) {
  return Math.ceil(count / Math.ceil(count / max)) || 1
}
