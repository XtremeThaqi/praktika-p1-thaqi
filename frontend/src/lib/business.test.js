import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  coordinates,
  directionsUrl,
  hasContactDetails,
  placeLine,
  phoneUrl,
  emailUrl,
  profilePath,
  renamedProfilePath,
} from './business.js'

test('coordinates preserve stored numeric values including zero', () => {
  assert.deepEqual(
    coordinates({ latitude: '42.5012000', longitude: '21.1112000' }),
    [42.5012, 21.1112],
  )
  assert.deepEqual(coordinates({ latitude: 0, longitude: 0 }), [0, 0])
})
test('missing and invalid coordinates never become invented markers', () => {
  for (const latitude of [null, undefined, '', ' ', NaN, Infinity, 91, -91, 'invalid'])
    assert.equal(coordinates({ latitude, longitude: 21 }), null)
  for (const longitude of [null, '', 181, -181])
    assert.equal(coordinates({ latitude: 42, longitude }), null)
})
test('directions use the selected coordinates or remain unavailable', () => {
  assert.equal(
    directionsUrl({ latitude: 42.5, longitude: 21.1 }),
    'https://www.google.com/maps/dir/?api=1&destination=42.5,21.1',
  )
  assert.equal(directionsUrl({ latitude: null, longitude: null }), null)
})
test('phone links retain digits and reject URI injection', () => {
  assert.equal(phoneUrl('+383 00 000 004'), 'tel:+38300000004')
  for (const value of [null, '', '123?x=1', 'javascript:alert(1)', '++383123'])
    assert.equal(phoneUrl(value), null)
})
test('email links use the stored address without injected headers', () => {
  assert.equal(emailUrl('demo@example.com'), 'mailto:demo@example.com')
  for (const value of [null, 'bad', 'a@example.com?subject=bad', 'a@example.com\r\nBcc:x@y.com'])
    assert.equal(emailUrl(value), null)
})

test('an old profile URL is replaced with the current slug', () => {
  assert.equal(profilePath('kafja-te-bliri'), '/bizneset/kafja-te-bliri')
  assert.equal(
    renamedProfilePath('demo-biznes-01', { slug: 'kafja-te-bliri' }),
    '/bizneset/kafja-te-bliri',
  )
  assert.equal(renamedProfilePath('kafja-te-bliri', { slug: 'kafja-te-bliri' }), null)
  assert.equal(renamedProfilePath('x', {}), null)
  assert.equal(renamedProfilePath('x', null), null)
})

test('without a pin, directions search for the published address', () => {
  assert.equal(
    directionsUrl({ address: 'Rruga Skënderbeu 12', settlement: { name: 'Lipjan' } }),
    'https://www.google.com/maps/search/?api=1&query=Rruga%20Sk%C3%ABnderbeu%2012%2C%20Lipjan%2C%20Kosov%C3%AB',
  )
  assert.equal(directionsUrl({ address: '  ', settlement: { name: 'Lipjan' } }), null)
  assert.equal(directionsUrl({ settlement: { name: 'Lipjan' } }), null)
  assert.match(
    directionsUrl({ latitude: 42.5, longitude: 21.1, address: 'Rruga 1' }),
    /maps\/dir\/.*destination=42\.5,21\.1$/,
  )
})

test('a business has contact details only with something to contact', () => {
  assert.equal(hasContactDetails({}), false)
  assert.equal(
    hasContactDetails({ phone: 'abc', email: 'jo', website: ' ', social_links: { facebook: '' } }),
    false,
  )
  assert.equal(hasContactDetails({ phone: '+383 44 123 456' }), true)
  assert.equal(hasContactDetails({ social_links: { instagram: 'https://instagram.com/x' } }), true)
})

test('the place line names the settlement once', () => {
  const janjeve = { name: 'Janjevë' }
  assert.equal(
    placeLine({ settlement: janjeve, address: 'Nallban Qeshme' }),
    'Janjevë · Nallban Qeshme',
  )
  assert.equal(
    placeLine({ settlement: janjeve, address: 'Nallban Qeshme, Janjevë, Lipjan' }),
    'Nallban Qeshme, Janjevë, Lipjan',
  )
  assert.equal(
    placeLine({ settlement: { name: 'Lipjan' }, address: 'Rr. Lipjani 4' }),
    'Lipjan · Rr. Lipjani 4',
  )
  assert.equal(placeLine({ settlement: janjeve, address: null }), 'Janjevë')
  assert.equal(placeLine({ settlement: null, address: '' }), '')
  assert.equal(
    directionsUrl({ settlement: janjeve, address: 'Nallban Qeshme, Janjevë' }),
    'https://www.google.com/maps/search/?api=1&query=Nallban%20Qeshme%2C%20Janjev%C3%AB%2C%20Kosov%C3%AB',
  )
})
