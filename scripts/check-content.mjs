import { pathToFileURL } from 'node:url'
import { resolve, basename } from 'node:path'

const TYPES = new Set(['h', 'h3', 'p', 'list', 'note', 'table', 'code', 'flow', 'arch', 'compare', 'steps', 'scenario', 'calc', 'qa', 'dodont', 'sim', 'when', 'decide', 'incident', 'solved', 'deep'])
const KINDS = new Set(['client', 'web', 'dns', 'cdn', 'lb', 'gateway', 'service', 'worker', 'cache', 'queue', 'db', 'storage', 'search', 'group', 'other'])
const NOTE = new Set(['info', 'tip', 'warn', 'real', 'analogy'])
const SIMS = new Set(['estimation', 'load-balancer', 'lru-cache', 'consistent-hashing', 'rate-limiter', 'sharding', 'fanout', 'cap', 'circuit-breaker', 'replication-lag', 'kafka', 'quorum'])

const errors = []
const warns = []
const err = (w, m) => errors.push(`${w}: ${m}`)
const warn = (w, m) => warns.push(`${w}: ${m}`)

function walk(blocks, where, counts) {
  if (!Array.isArray(blocks)) return err(where, 'blocks is not an array')
  blocks.forEach((b, i) => {
    const w = `${where}[${i}]`
    if (!b || !TYPES.has(b.t)) return err(w, `unknown block type ${b && b.t}`)
    counts[b.t] = (counts[b.t] || 0) + 1
    if (b.t === 'note' && b.kind && !NOTE.has(b.kind)) err(w, `bad note kind ${b.kind}`)
    if (b.t === 'sim' && !SIMS.has(b.name)) err(w, `unknown sim ${b.name}`)
    if (b.t === 'table' && (!Array.isArray(b.head) || !Array.isArray(b.rows))) err(w, 'table needs head and rows')
    if (b.t === 'table') b.rows?.forEach((r, j) => Array.isArray(r) || err(w, `row ${j} not array`))
    if (b.t === 'flow') (b.steps || []).forEach((s) => typeof s === 'object' && s.kind && !KINDS.has(s.kind) && err(w, `bad kind ${s.kind}`))
    if (b.t === 'arch')
      (b.tiers || []).forEach((t) => (Array.isArray(t) ? t : t.nodes || []).forEach((n) => typeof n === 'object' && n.kind && !KINDS.has(n.kind) && err(w, `bad kind ${n.kind}`)))
    if (b.t === 'compare' && (!b.items || b.items.length < 2 || b.items.length > 3)) err(w, 'compare needs 2-3 items')
    if (b.t === 'when' && (!b.use?.length || !b.avoid?.length)) err(w, 'when needs use[] and avoid[]')
    if (b.t === 'when') [...(b.use || []), ...(b.avoid || [])].forEach((x) => (!x.s || !x.why) && err(w, 'when items need s and why'))
    if (b.t === 'decide') {
      if (!b.situation || !b.options?.length) err(w, 'decide needs situation and options')
      if ((b.options || []).filter((o) => o.ok).length < 1) err(w, 'decide needs at least one ok option')
      ;(b.options || []).forEach((o) => (!o.label || !o.why) && err(w, 'decide options need label and why'))
    }
    if (b.t === 'solved' && (!b.problem || !b.solution || !b.company)) err(w, 'solved needs company, problem, solution')
    if (b.t === 'incident' && (!b.company || !b.what)) err(w, 'incident needs company and what')
    if (b.t === 'qa') (b.items || []).forEach((x) => (!x.q || !x.a) && err(w, 'qa items need q and a'))
    if (b.t === 'deep') walk(b.blocks, w + '.blocks', counts)
  })
}

function checkQuiz(quiz, where) {
  ;(quiz || []).forEach((q, i) => {
    if (!q.q || !Array.isArray(q.options) || q.options.length !== 4) err(`${where}.quiz[${i}]`, 'needs q and exactly 4 options')
    if (!(q.answer >= 0 && q.answer < (q.options || []).length)) err(`${where}.quiz[${i}]`, 'answer index out of range')
    if (!q.why) warn(`${where}.quiz[${i}]`, 'missing why')
  })
}

function requireRich(where, counts, l) {
  const need = { when: 1, decide: 1 }
  for (const [k, n] of Object.entries(need)) if ((counts[k] || 0) < n) err(where, `needs at least ${n} '${k}' block`)
  if ((l.interview || []).length < 5) err(where, `needs >=5 interview Q&A (has ${(l.interview || []).length})`)
}

const files = process.argv.slice(2)
if (!files.length) {
  console.log('usage: node scripts/check-content.mjs src/content/<file>.js [...]')
  process.exit(1)
}

for (const f of files) {
  const name = basename(f)
  let mod
  try {
    mod = (await import(pathToFileURL(resolve(f)).href + '?t=' + Date.now())).default
  } catch (e) {
    err(name, 'IMPORT FAILED: ' + e.message)
    continue
  }
  if (/\.deep[a-z]?\.js$/.test(name)) {
    for (const [id, d] of Object.entries(mod)) {
      const counts = {}
      walk(d.deep || [], `${name}:${id}.deep`, counts)
      checkQuiz(d.quiz, `${name}:${id}`)
      ;(d.interview || []).forEach((x, i) => (!x.q || !x.a) && err(`${name}:${id}.interview[${i}]`, 'needs q and a'))
      requireRich(`${name}:${id}`, counts, d)
      console.log(`${id}: deep=${(d.deep || []).length} blocks, interview=${(d.interview || []).length}, extra quiz=${(d.quiz || []).length}`)
    }
  } else {
    if (typeof mod.num !== 'number') err(name, 'missing num')
    const ids = new Set()
    for (const l of mod.lessons || []) {
      const where = `${name}:${l.id}`
      if (!l.id || ids.has(l.id)) err(where, 'missing or duplicate id')
      ids.add(l.id)
      if (!l.title || !l.summary) err(where, 'needs title and summary')
      const counts = {}
      walk(l.blocks, where + '.blocks', counts)
      if (l.deep) walk(l.deep, where + '.deep', counts)
      checkQuiz(l.quiz, where)
      if (!(l.quiz || []).length) err(where, 'needs quiz')
      if (!(l.takeaways || []).length) err(where, 'needs takeaways')
      if (!counts.scenario) err(where, 'needs a scenario block')
      if (!counts.flow && !counts.arch) err(where, 'needs a flow or arch diagram')
      if (process.env.RICH !== '0') requireRich(where, counts, l)
      console.log(`${l.id}: blocks=${l.blocks.length}, deep=${(l.deep || []).length}, interview=${(l.interview || []).length}, quiz=${(l.quiz || []).length}`)
    }
  }
}

if (warns.length) console.log('\nWARNINGS:\n' + warns.slice(0, 40).join('\n'))
if (errors.length) {
  console.log('\nERRORS:\n' + errors.join('\n'))
  process.exit(1)
}
console.log('\nOK')
