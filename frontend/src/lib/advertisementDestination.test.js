import assert from 'node:assert/strict'
import { test } from 'node:test'
import { previewAdvertisementDestination } from './advertisementDestination.js'

test('new advertisements preview the selected business profile by default', () => {
  assert.equal(
    previewAdvertisementDestination('', { slug: 'punetoria-rrota', is_demo: false }),
    '/bizneset/punetoria-rrota',
  )
})

test('illustrative advertisements preview the business profile by default', () => {
  assert.equal(
    previewAdvertisementDestination('', { slug: 'punetoria-rrota', is_demo: true }),
    '/bizneset/punetoria-rrota',
  )
})

test('an existing external destination remains unchanged', () => {
  assert.equal(
    previewAdvertisementDestination('https://example.com/sale', { slug: 'punetoria-rrota' }),
    'https://example.com/sale',
  )
})
