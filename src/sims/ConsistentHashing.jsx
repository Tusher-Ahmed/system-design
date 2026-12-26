import { useMemo, useState } from 'react'
import { Btn, Frame, Stat } from './Frame.jsx'

const hash = (s) => {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0) % 360
}

const KEYS = Array.from({ length: 24 }, (_, i) => `user_${100 + i * 7}`)
const COLORS = ['#0f766e', '#1d5fa8', '#a35a00', '#7a3e9d', '#b42318', '#2f7d32']
const NAMES = ['S1', 'S2', 'S3', 'S4', 'S5', 'S6']

export default function ConsistentHashing() {
  const [count, setCount] = useState(3)
  const [vnodes, setVnodes] = useState(false)
  const [mode, setMode] = useState('ring')
  const [prevMap, setPrevMap] = useState(null)

  const servers = NAMES.slice(0, count)

  const assign = (n, vn, md) => {
    const names = NAMES.slice(0, n)
    if (md === 'mod') {
      const m = {}
      KEYS.forEach((k) => (m[k] = names[hash(k) % n]))
      return { map: m, points: [] }
    }
    const points = names.flatMap((s) => (vn ? [0, 1, 2, 3].map((v) => ({ s, a: hash(`${s}#${v}`) })) : [{ s, a: hash(s + 'x') }])).sort((a, b) => a.a - b.a)
    const m = {}
    KEYS.forEach((k) => {
      const a = hash(k)
      const p = points.find((p) => p.a >= a) || points[0]
      m[k] = p.s
    })
    return { map: m, points }
  }

  const { map, points } = useMemo(() => assign(count, vnodes, mode), [count, vnodes, mode])

  const change = (n) => {
    setPrevMap(map)
    setCount(n)
  }
  const moved = prevMap ? KEYS.filter((k) => prevMap[k] !== map[k]).length : 0
  const load = servers.map((s) => KEYS.filter((k) => map[k] === s).length)

  const R = 120
  const pos = (deg, r = R) => {
    const rad = ((deg - 90) * Math.PI) / 180
    return [150 + r * Math.cos(rad), 150 + r * Math.sin(rad)]
  }

  return (
    <Frame title="Consistent Hashing" hint="সার্ভার যোগ/বাদ দিয়ে দেখুন কতগুলো key অন্য সার্ভারে সরে যায়। সাধারণ hash % N-এ প্রায় সব key সরে যায়; consistent hashing-এ সরে মাত্র ~1/N ভাগ।">
      <div className="mb-4 flex flex-wrap gap-2">
        <Btn active={mode === 'mod'} onClick={() => { setMode('mod'); setPrevMap(null) }}>hash % N</Btn>
        <Btn active={mode === 'ring'} onClick={() => { setMode('ring'); setPrevMap(null) }}>Consistent Hash Ring</Btn>
        {mode === 'ring' && (
          <Btn active={vnodes} onClick={() => { setVnodes(!vnodes); setPrevMap(null) }}>
            Virtual nodes {vnodes ? 'চালু' : 'বন্ধ'}
          </Btn>
        )}
      </div>
      <div className="grid items-center gap-4 md:grid-cols-[300px_1fr]">
        {mode === 'ring' ? (
          <svg viewBox="0 0 300 300" className="mx-auto w-full max-w-[300px]" role="img" aria-label="হ্যাশ রিং">
            <circle cx="150" cy="150" r={R} fill="none" stroke="var(--line-strong)" strokeWidth="2" />
            {KEYS.map((k) => {
              const [x, y] = pos(hash(k), R - 16)
              const moved = prevMap && prevMap[k] !== map[k]
              return <circle key={k} cx={x} cy={y} r={moved ? 5 : 3.5} fill={COLORS[NAMES.indexOf(map[k])]} stroke={moved ? 'var(--ink)' : 'none'} strokeWidth="1.5" />
            })}
            {points.map((p, i) => {
              const [x, y] = pos(p.a)
              const [lx, ly] = pos(p.a, R + 18)
              return (
                <g key={i}>
                  <rect x={x - 7} y={y - 7} width="14" height="14" rx="3" fill={COLORS[NAMES.indexOf(p.s)]} />
                  <text x={lx} y={ly + 4} textAnchor="middle" fontSize="11" fill="var(--ink-2)" fontFamily="JetBrains Mono">
                    {p.s}
                  </text>
                </g>
              )
            })}
          </svg>
        ) : (
          <div className="grid grid-cols-6 gap-1.5">
            {KEYS.map((k) => {
              const moved = prevMap && prevMap[k] !== map[k]
              return (
                <div key={k} className={`h-7 rounded ${moved ? 'ring-2 ring-ink' : ''}`} style={{ background: COLORS[NAMES.indexOf(map[k])] }} title={`${k} → ${map[k]}`} />
              )
            })}
          </div>
        )}
        <div>
          <div className="mb-3 flex flex-wrap gap-2">
            <Btn onClick={() => change(Math.min(6, count + 1))} disabled={count >= 6}>
              + সার্ভার যোগ
            </Btn>
            <Btn onClick={() => change(Math.max(2, count - 1))} disabled={count <= 2}>
              − সার্ভার বাদ
            </Btn>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Stat label="সার্ভার" value={count} />
            <Stat label="সরে যাওয়া key (২৪টির মধ্যে)" value={prevMap ? moved : '—'} tone={prevMap ? (moved > 12 ? 'bad' : 'good') : undefined} />
          </div>
          <div className="mt-3 space-y-1.5">
            {servers.map((s, i) => (
              <div key={s} className="flex items-center gap-2 text-sm">
                <span className="h-3 w-3 rounded-sm" style={{ background: COLORS[i] }} />
                <span className="mono w-6">{s}</span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-surface-2">
                  <span className="block h-full rounded-full" style={{ width: `${(load[i] / KEYS.length) * 100 * 2}%`, maxWidth: '100%', background: COLORS[i] }} />
                </span>
                <span className="mono w-14 text-right text-xs text-muted">{load[i]} key</span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-sm text-muted">মোটা বর্ডারের বিন্দু = শেষ পরিবর্তনে যে key-গুলো নতুন সার্ভারে গেছে। Virtual nodes চালু করলে লোড আরও সমান হয়।</p>
        </div>
      </div>
    </Frame>
  )
}
