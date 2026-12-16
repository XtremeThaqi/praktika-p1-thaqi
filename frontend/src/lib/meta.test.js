import assert from 'node:assert/strict'
import { test } from 'node:test'
import { pageDescription, summarize } from './meta.js'

test('long text is cut at a word with an ellipsis', () => {
  const text = 'Kafene e lagjes me kafe të përgatitur në vend. '.repeat(6)
  const summary = summarize(text)
  assert.ok(summary.length <= 155)
  assert.match(summary, /\S…$/)
  assert.equal(summarize('  Furrë   buke\n në Lipjan. '), 'Furrë buke në Lipjan.')
})

test('each public route has its own description; a profile uses its text', () => {
  assert.notEqual(pageDescription('/bizneset'), pageDescription('/kontakt'))
  assert.equal(pageDescription('/bizneset/furra', 'Furrë buke.'), 'Furrë buke.')
  assert.equal(pageDescription('/bizneset/furra', null), pageDescription('/'))
  assert.equal(pageDescription('/admin/dashboard'), pageDescription('/'))
})
