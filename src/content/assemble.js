// Shared by the Vite plugin (Node, build time) and the browser loader, so ordering and merging never diverge.

export const BASE_RE = /^level(\d+)([a-z]?)\.js$/
export const DEEP_RE = /^level(\d+)\.deep([a-z]?)\.js$/

export function mergeDeep(mods) {
  const out = {}
  for (const m of mods) {
    for (const [id, d] of Object.entries(m || {})) {
      const prev = out[id] || {}
      out[id] = {
        stage: prev.stage || d.stage,
        deep: [...(prev.deep || []), ...(d.deep || [])],
        interview: [...(prev.interview || []), ...(d.interview || [])],
        quiz: [...(prev.quiz || []), ...(d.quiz || [])],
      }
    }
  }
  return out
}

export function partSort(a, b) {
  return a.localeCompare(b)
}

export function assembleLevel(num, parts, deep) {
  const sorted = [...parts].sort((a, b) => partSort(a.file, b.file))
  const head = sorted.find((p) => p.mod.title && p.mod.title !== 'শীঘ্রই আসছে' && p.mod.intro) || sorted[0]?.mod || {}
  const lessons = []
  for (const { mod } of sorted) {
    for (const ls of mod.lessons || []) {
      const at = ls.after ? lessons.findIndex((x) => x.id === ls.after) : -1
      if (at >= 0) {
        let pos = at + 1
        while (pos < lessons.length && lessons[pos].after === ls.after) pos++
        lessons.splice(pos, 0, ls)
      } else lessons.push(ls)
    }
  }
  const merged = lessons.map((ls) => {
    const d = deep?.[ls.id]
    if (!d) return ls
    return {
      ...ls,
      deep: [...(ls.deep || []), ...(d.deep || [])],
      interview: [...(ls.interview || []), ...(d.interview || [])],
      quiz: [...(ls.quiz || []), ...(d.quiz || [])],
      stage: ls.stage || d.stage,
    }
  })
  return {
    num,
    title: head.title,
    tagline: head.tagline,
    intro: head.intro,
    outcomes: head.outcomes,
    lessons: merged,
  }
}

function blockText(b) {
  if (!b) return ''
  const parts = [b.text, b.title, b.caption, b.intro, b.result, b.what, b.why, b.company, b.problem, b.impact, b.solution, b.situation]
  for (const k of ['use', 'avoid', 'options']) if (b[k]) parts.push(...b[k].map((o) => [o.s, o.label, o.why].join(' ')))
  if (b.concepts) parts.push(...b.concepts)
  if (b.items) parts.push(...b.items.map((i) => (typeof i === 'string' ? i : [i.title, i.text, i.q, i.a, ...(i.pros || []), ...(i.cons || [])].join(' '))))
  if (b.rows) parts.push(...b.rows.flat().map((r) => (r && typeof r === 'object' ? [r.label, r.value].join(' ') : r)))
  if (b.steps) parts.push(...b.steps.map((s) => (typeof s === 'string' ? s : [s.label, s.sub].join(' '))))
  if (b.blocks) parts.push(...b.blocks.map(blockText))
  if (b.lessons) parts.push(...b.lessons)
  return parts.filter(Boolean).join(' ')
}

export function lessonMeta(ls) {
  return { id: ls.id, title: ls.title, summary: ls.summary, minutes: ls.minutes, tags: ls.tags, stage: ls.stage, hasDeep: !!ls.deep?.length }
}

export function lessonHaystack(ls) {
  return [ls.title, ls.summary, ...(ls.tags || []), ...(ls.blocks || []).map(blockText), ...(ls.deep || []).map(blockText), ...(ls.interview || []).map((q) => q.q + ' ' + q.a)]
    .join(' ')
    .toLowerCase()
    .replace(/[*`|(){}[\],.;:!?'"“”‘’—–\-/\\=<>]+/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1)
    .reduce((set, w) => set.add(w), new Set())
    .keys()
    .reduce((s, w) => s + ' ' + w, '')
    .trim()
}
