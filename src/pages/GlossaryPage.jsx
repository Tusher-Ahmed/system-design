import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search } from 'lucide-react'
import { bn } from '../lib/theme.js'

export function GlossaryPage() {
  const [items, setItems] = useState(null)
  const [q, setQ] = useState('')

  useEffect(() => {
    import('../content/glossary.js').then((m) => setItems([...m.default].sort((a, b) => a.term.localeCompare(b.term, 'en', { sensitivity: 'base' }))))
  }, [])

  const groups = useMemo(() => {
    if (!items) return []
    const t = q.trim().toLowerCase()
    const list = t ? items.filter((i) => [i.term, i.bn, i.def].join(' ').toLowerCase().includes(t)) : items
    const map = new Map()
    for (const it of list) {
      const ch = /[a-z]/i.test(it.term[0]) ? it.term[0].toUpperCase() : '#'
      if (!map.has(ch)) map.set(ch, [])
      map.get(ch).push(it)
    }
    return [...map.entries()]
  }, [items, q])

  return (
    <div className="mx-auto max-w-3xl px-4 pt-10 pb-20 sm:px-6">
      <h1 className="text-[2rem] leading-tight font-bold text-ink">শব্দকোষ (Glossary)</h1>
      <p className="mt-2 text-lg text-ink-2">সিস্টেম ডিজাইনের সব গুরুত্বপূর্ণ টার্ম, সহজ বাংলা ব্যাখ্যা আর কোন লেসনে বিস্তারিত আছে।</p>
      <div className="sticky top-14 z-10 -mx-4 mt-6 bg-bg/90 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
        <label className="flex h-11 items-center gap-2 rounded-lg border border-line bg-surface px-3 focus-within:border-accent">
          <Search size={16} className="text-muted" aria-hidden="true" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="টার্ম খুঁজুন..." aria-label="টার্ম খুঁজুন" className="w-full bg-transparent text-[16px] text-ink outline-none placeholder:text-muted" />
          {items && <span className="shrink-0 text-xs text-muted">{bn(groups.reduce((s, g) => s + g[1].length, 0))}টি</span>}
        </label>
        {!q && groups.length > 1 && (
          <nav className="mt-2 flex flex-wrap gap-1" aria-label="অক্ষর">
            {groups.map(([ch]) => (
              <a
                key={ch}
                href={`#g-${ch}`}
                onClick={(e) => {
                  e.preventDefault()
                  document.getElementById(`g-${ch}`)?.scrollIntoView({ behavior: 'smooth' })
                }}
                className="mono flex h-8 w-8 items-center justify-center rounded border border-line text-sm text-ink-2 hover:border-accent hover:text-accent"
              >
                {ch}
              </a>
            ))}
          </nav>
        )}
      </div>
      {!items && <p className="mt-6 text-muted">লোড হচ্ছে...</p>}
      {groups.map(([ch, list]) => (
        <section key={ch} id={`g-${ch}`} className="mt-8 scroll-mt-40">
          <h2 className="mono mb-2 border-b border-line pb-1 text-xl font-bold text-accent">{ch}</h2>
          <dl className="divide-y divide-line">
            {list.map((it) => (
              <div key={it.term} className="py-3">
                <dt className="flex flex-wrap items-baseline gap-x-2">
                  <span className="font-semibold text-ink">{it.term}</span>
                  {it.bn && <span className="text-[15px] text-muted">{it.bn}</span>}
                </dt>
                <dd className="mt-0.5 text-[15.5px] text-ink-2">
                  {it.def}
                  {it.lesson && (
                    <>
                      {' '}
                      <Link to={`/level/${it.level}/${it.lesson}`} className="whitespace-nowrap text-accent hover:underline">
                        লেসন দেখুন →
                      </Link>
                    </>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  )
}
