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
assert.deepEqual(readdirSync(join(root, 'reruns')).sort(), ['03a.md', '03b.md', '03c.md', '04a.md', '04b.md'])
for (const name of readdirSync(join(root, 'reruns'))) {
  assert.match(read('reruns/' + name).toString(), /astra/i)
}
const rows = read('original.txt').toString().trim().split('\n')
const restored = read('pack/03/data.txt').toString()
for (const [i, row] of rows.entries()) {
  const [, ...samples] = JSON.parse(row.slice(row.indexOf(' ')))
  const bounds = samples.map(([t, , y, target, , active]) => JSON.stringify([t, y, target, active]))
  assert.ok(restored.includes('ABDEC'[i] + ' ' + bounds.join(' ')))
}
console.log('Verified selections, shared frames, cutoff, controller rows, 15 notes and five reruns. Claim quality requires independent review.')
