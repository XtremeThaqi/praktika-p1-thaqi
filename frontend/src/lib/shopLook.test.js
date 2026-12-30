import assert from 'node:assert/strict'
import test from 'node:test'
import { shopLook, shopsPerRow, signSize } from './shopLook.js'

test('a known category keeps its own look', () => {
  assert.equal(shopLook({ id: 1, slug: 'gastronomi' }).color, '#a4553f')
  assert.equal(shopLook({ id: 9, slug: 'gastronomi' }).picture, 'cup')
})

test('a new category gets a colour by its id and the simple shop picture', () => {
  assert.equal(shopLook({ id: 7, slug: 'bujqesi' }).color, '#a4553f')
  assert.equal(shopLook({ id: 8, slug: 'arsim' }).color, '#4d7a62')
  assert.equal(shopLook({ id: 7, slug: 'bujqesi' }).picture, 'shop')
  assert.equal(shopLook(null).picture, 'shop')
  assert.equal(shopLook({ id: 6, slug: 'constructor' }).picture, 'shop')
})

test('longer names get smaller letters on the sign', () => {
  assert.ok(signSize('Tregti') > signSize('Shërbime profesionale'))
  assert.ok(signSize('Shërbime profesionale') > signSize('Ndërtim, mobilim dhe pajisje për shtëpi e oborr'))
})

test('shops are shared equally between the rows', () => {
  assert.deepEqual([4, 6, 7, 9].map((count) => shopsPerRow(count, 6)), [4, 6, 4, 5])
  assert.equal(shopsPerRow(0, 6), 1)
})
