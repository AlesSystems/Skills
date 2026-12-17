import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join } from 'node:path'

const read = file => readFileSync(join(import.meta.dirname, file))
const load = file => JSON.parse(read(file))
const hash = data => createHash('sha256').update(data).digest('hex')
const entrance = load('entrance/recording.json').runs
const holds = load('entrance-holds.json').runs
const results = load('viewer.json')
const dusk = load('dusk.json')
const boundary = load('boundary.json').results
const verifyJpeg = (folder, frame) => assert.equal(hash(read(join(folder, frame.file))), frame.sha256)
const targets = [0, 1000, 5000]

for (const layout of ['desktop', 'portrait']) {
  const edges = boundary.filter(row => row.layout === layout)
  assert.deepEqual(edges.map(row => row.y), [5799, 5800, 5801, 6400, 5801, 5800, 5799])
  assert.ok(edges.every(row => row.visit && row.invite === (row.y >= 5800)))
  assert.equal(edges.at(-1).focus, 'Visit')
  for (const pace of ['slow1', 'slow2', 'fast1', 'fast2']) {
    const key = layout + '-' + pace
    const receipt = holds.find(row => row.key === key)
    const run = entrance.find(item => item.id === key)
    assert.deepEqual(receipt.commands.map(c => c.observed), [400, 800, 400, 1200, 800])
    assert.deepEqual(run.frames.map(f => f.nativePx), [400, 800, 800, 800, 1200, 800, 800, 800])
    for (const frame of run.frames) verifyJpeg('entrance', frame)
    for (const leg of ['forward', 'return']) {
      const stop = receipt[leg]
      assert.deepEqual(stop.offsetRange, [800, 800])
      assert.deepEqual(stop.samples.map(s => s.targetMs), targets)
      for (const sample of stop.samples) {
        const f = run.frames.find(frame => frame.id === key + '-' + leg + sample.targetMs)
        assert.equal(f.pngSha256, sample.sha256)
      }
    }
  }

  for (const variant of ['normal', 'slow2', 'fast1', 'fast2', 'persistent', 'truncated', 'plain']) {
    const id = layout + '-' + variant
    const run = load('dusk/' + id + '.json').runs[0]
    const observed = results.find(row => row.id === id)
    const missing = variant === 'truncated'
    const plain = variant === 'plain'
    const fault = variant === 'persistent'
    assert.deepEqual(run.travel.map(leg => [leg.fromPx, leg.toPx]), [[4400, 5000], [5000, 6400], [6400, 5000]])
    const receipt = dusk.find(item => item.id === id)
    if (!missing) assert.equal(hash(JSON.stringify(run.poses)), receipt.poseTraceSha256)
    if (plain) assert.equal(run.poses.length, 0)
    else {
      assert.equal(run.poses.length, run.scroll.length)
      assert.equal(run.poses.length, run.input.length + 1)
      for (const pose of run.poses) {
        for (const field of ['world', 'projection']) {
          assert.equal(pose[field].length, 16)
          assert.deepEqual(pose[field], run.poses[0][field])
        }
      }
    }
    const turn = run.frames.find(f => f.id === 'turn-0')
    assert.ok(turn.invitation && turn.nativePx === 6400)
    const expected = []
    for (const ms of targets) {
      const pair = ['forward', 'return'].map(prefix => run.frames.find(f => f.id === prefix + '-' + ms))
      assert.equal(pair[0].invitation, false)
      if (missing && ms > 0) {
        assert.ok(pair[1].gap && !pair[1].file)
        expected.push('Unknown')
      } else {
        assert.equal(pair[1].invitation, fault)
        expected.push(fault ? 'Fail' : 'Pass')
      }
    }
    for (const f of run.frames.filter(f => f.file)) {
      verifyJpeg('dusk', f)
      assert.equal(f.nativePx, f === turn ? 6400 : 5000)
      assert.equal(f.endPx, f.nativePx)
      if (receipt) assert.equal(f.sha256, receipt.samples.find(sample => sample.id === f.id).sha256)
    }
    assert.deepEqual(observed.manual, expected)
    assert.deepEqual(observed.checklist, expected)
    assert.deepEqual(observed.exported, expected.map(s => s.toLowerCase()))
    assert.equal(observed.camera, missing || plain ? 'Unknown' : 'Pass')
    assert.equal(observed.light, plain ? 'Unknown' : fault ? 'Fail' : 'Pass')
  }
}
console.log('Verified both boundaries, eight entrance runs, fourteen dusk archives and recorded viewer outcomes.')
