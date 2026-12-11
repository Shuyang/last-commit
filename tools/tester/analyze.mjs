// Summarise a tester run: node tools/tester/analyze.mjs <run dir>
// Getting-lost measures per objective: actions, metres walked vs straight-line distance to the
// compass target when the objective appeared (path efficiency), blocked moves, longest blocked streak.
import fs from 'fs'
import path from 'path'
const dir = process.argv[2]
const L = fs.readFileSync(path.join(dir, 'log.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l))
const MOVES = new Set(['walk', 'forward', 'back', 'left', 'right', 'strafe-left', 'strafe-right'])
const segs = []
let cur = null
let prev = null
for (const r of L) {
  if (!cur || (r.objective || '(none)') !== cur.objective) {
    cur = { objective: r.objective || '(none)', from: r.step, t0: r.t, steps: 0, moves: 0, blocked: 0, streak: 0, maxStreak: 0, walked: 0, straight: null, start: r }
    if (r.target && r.where === 'outside') cur.straight = Math.hypot(r.target.x - r.x, r.target.z - r.z)
    segs.push(cur)
  }
  cur.steps++
  cur.to = r.step
  cur.t1 = r.t
  if (MOVES.has(r.cmd)) {
    cur.moves++
    if (r.blocked) { cur.blocked++; cur.streak++; cur.maxStreak = Math.max(cur.maxStreak, cur.streak) } else cur.streak = 0
  }
  if (prev && prev.where === r.where) cur.walked += Math.hypot(r.x - prev.x, r.z - prev.z)
  prev = r
}
const min = (a, b) => ((new Date(b) - new Date(a)) / 60000).toFixed(1)
const rows = segs.map((s) => `| ${s.from}-${s.to} | ${s.objective.slice(0, 60)} | ${s.steps} | ${s.moves} | ${s.blocked} | ${s.maxStreak} | ${s.walked.toFixed(0)} | ${s.straight == null ? '' : s.straight.toFixed(0)} | ${s.straight ? (s.walked / Math.max(1, s.straight)).toFixed(1) + 'x' : ''} | ${min(s.t0, s.t1)} |`)
const tot = (k) => segs.reduce((a, s) => a + s[k], 0)
console.log(`run ${dir}: ${L.length} actions, ${min(L[0].t, L[L.length - 1].t)} min, moves ${tot('moves')}, blocked ${tot('blocked')} (${(100 * tot('blocked') / Math.max(1, tot('moves'))).toFixed(0)}%), walked ${tot('walked').toFixed(0)} m, auto-recoveries ${L.filter((r) => r.recovered).length}, page errors ${L.reduce((a, r) => a + r.errors.length, 0)}\n`)
console.log('| steps | objective | actions | moves | blocked | worst streak | walked m | straight m | walked/straight | min |\n|---|---|---|---|---|---|---|---|---|---|')
console.log(rows.join('\n'))
