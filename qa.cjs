const assert = require('node:assert/strict')
const { db } = require('./assets.js'),
  { inspect } = require('./logic.js')
const zero = Array(8).fill(0)
let count = 0
function test(ids) {
  let report = inspect(ids)
  let [cpu, cool, mb, gpu, ram, ssd, psu, cs] = ids.map((n, k) => db[k][n])
  assert(Number.isFinite(report.watts))
  assert([0, 1, 2].includes(report.level))
  assert(!/NaN|undefined|null/.test(report.rows.map((r) => r.note).join(' ')))
  let conflict =
    cpu.w > cool.w ||
    cool.h > cs.h ||
    gpu.l > cs.l ||
    ram.a > mb.s ||
    ram.a * ram.b > mb.m ||
    ram.a * ram.b > (cpu.apu ? 64 : 128) ||
    mb.name === 'Biostar B450MHC' ||
    report.watts > psu.w
  assert.equal(report.level === 2, conflict, [ids, JSON.stringify(report)].join(' '))
  count++
}
assert.equal(inspect(zero).level, 0)
assert.equal(inspect(zero).watts, 373)
for (let k = 0; k < 8; k++)
  for (let i = 0; i < db[k].length; i++) {
    const part = db[k][i]
    assert(!/NaN|undefined|null/.test(part.name + part.spec))
    assert(Number.isFinite(part.p) && part.p > 0)
    const ids = zero.slice()
    ids[k] = i
    test(ids)
    for (let l = k + 1; l < 8; l++)
      for (let j = 0; j < db[l].length; j++) {
        let pair = ids.slice()
        pair[l] = j
        test(pair)
      }
  }
console.log('PASS', count, 'individual and pair configurations evaluated')
