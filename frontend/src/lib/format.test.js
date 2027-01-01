import assert from 'node:assert/strict'
import { test } from 'node:test'
import { countLabel, hoursRange, mapSummary, plural, socialLabel } from './format.js'

test('one takes the singular, every other count the plural', () => {
  assert.equal(plural(1, 'biznes', 'biznese'), 'biznes')
  for (const count of [0, 2, 11, 21, 101])
    assert.equal(plural(count, 'biznes', 'biznese'), 'biznese')
  assert.equal(countLabel(1, 'rezultat', 'rezultate'), '1 rezultat')
  assert.equal(countLabel(26, 'rezultat', 'rezultate'), '26 rezultate')
})

test('map summary speaks plainly about pins on this page', () => {
  assert.equal(mapSummary(0, 12), 'Asnjë biznes në këtë faqe nuk ka ende vendndodhje në hartë.')
  assert.equal(mapSummary(1, 12), '1 nga 12 bizneset e kësaj faqeje është në hartë.')
  assert.equal(mapSummary(3, 12), '3 nga 12 bizneset e kësaj faqeje janë në hartë.')
  assert.equal(mapSummary(1, 1), 'Biznesi i kësaj faqeje është në hartë.')
  assert.equal(mapSummary(0, 1), 'Asnjë biznes në këtë faqe nuk ka ende vendndodhje në hartë.')
})

test('hours past midnight say they end the next day', () => {
  assert.equal(hoursRange('08:00:00', '17:00:00'), '08:00–17:00')
  assert.equal(hoursRange('22:00', '02:00'), '22:00–02:00 (të nesërmen)')
  assert.equal(hoursRange('18:00', '00:00'), '18:00–00:00 (të nesërmen)')
  assert.equal(hoursRange(null, '02:00'), '')
})

test('social networks get their proper names', () => {
  assert.equal(socialLabel('facebook'), 'Facebook')
  assert.equal(socialLabel('linkedin'), 'LinkedIn')
  assert.equal(socialLabel('tiktok'), 'Tiktok')
})
