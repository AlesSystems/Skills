import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const root = import.meta.dirname
const read = file => readFileSync(join(root, file))
const digest = file => createHash('sha256').update(read(file)).digest('hex')
const expected = JSON.parse(read('sha256.json'))

for (const [file, hash] of Object.entries(expected)) assert.equal(digest(file), hash, file)
for (const [index, count] of [2, 3, 3, 4, 4].entries()) {
  const id = '0' + (index + 1)
  const folder = 'pack/' + id
  const files = ['data.txt', ...Array.from({ length: count }, (_, n) => (n + 1) + '.jpg')]
  assert.deepEqual(readdirSync(join(root, folder)).sort(), files.sort())
  const text = read(folder + '/data.txt').toString()
  assert.doesNotMatch(text, /igloo|room|atmos|landing|resumed|interrupt|idle|https?:|\.js\b/i)
  assert.equal(text.includes('targetY2'), id === '03')
  if (id === '01') {
    assert.equal(text.trim().split('\n').length, 4)
    assert.ok(text.endsWith('2.jpg B [63123,63150] [0,0]\n'))
    assert.ok([...text.matchAll(/\d{5,}/g)].every(([n]) => Number(n) <= 63150))
  }
  for (const suffix of ['a', 'b', 'c']) {
    const note = read('answers/' + id + suffix + '.md').toString()
    assert.match(note, /astra/i)
    assert.ok(note.length > 200)
  }
}
for (const [left, right, count] of [['01', '02', 2], ['02', '03', 3]]) {
  for (let i = 1; i <= count; i++) assert.equal(digest('pack/' + left + '/' + i + '.jpg'), digest('pack/' + right + '/' + i + '.jpg'))
  assert.ok(read('pack/' + right + '/data.txt').toString().startsWith(read('pack/' + left + '/data.txt').toString()))
}
console.log('Verified selection hashes, cutoffs, shared frames and 15 notes. Claim quality requires independent review.')
