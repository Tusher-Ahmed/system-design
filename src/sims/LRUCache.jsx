import { useState } from 'react'
import { Btn, Frame, Slider, Stat } from './Frame.jsx'

const KEYS = ['user:1', 'user:2', 'user:3', 'product:7', 'product:9', 'feed:1']

export default function LRUCache() {
  const [cap, setCap] = useState(3)
  const [cache, setCache] = useState([])
  const [stats, setStats] = useState({ hit: 0, miss: 0 })
  const [last, setLast] = useState(null)

  const get = (k) => {
    const has = cache.includes(k)
    let next = [k, ...cache.filter((x) => x !== k)]
    let evicted = null
    if (next.length > cap) {
      evicted = next[next.length - 1]
      next = next.slice(0, cap)
    }
    setCache(next)
    setStats((s) => (has ? { ...s, hit: s.hit + 1 } : { ...s, miss: s.miss + 1 }))
    setLast(
      has
        ? { tone: 'good', text: `HIT — ${k} ক্যাশে ছিল (~১ ms)। সামনে আনা হলো (সাম্প্রতিক ব্যবহৃত)।` }
        : { tone: 'bad', text: `MISS — ${k} ক্যাশে নেই, DB থেকে আনা হলো (~৫০ ms) এবং ক্যাশে রাখা হলো।${evicted ? ` জায়গা নেই, তাই সবচেয়ে পুরনো ব্যবহৃত ${evicted} বাদ (evict) গেল।` : ''}` },
    )
  }

  const total = stats.hit + stats.miss
  const ratio = total ? Math.round((stats.hit / total) * 100) : 0

  return (
    <Frame title="LRU Cache" hint="key-তে ক্লিক করে ডেটা চান। ক্যাশ ভরে গেলে যেটা সবচেয়ে বেশি সময় ধরে ব্যবহার হয়নি (Least Recently Used) সেটা বের হয়ে যায়।">
      <div className="mb-4 max-w-xs">
        <Slider
          label="ক্যাশের ক্ষমতা (capacity)"
          value={cap}
          min={2}
          max={5}
          onChange={(v) => {
            setCap(v)
            setCache((c) => c.slice(0, v))
          }}
        />
      </div>
      <div className="flex flex-wrap gap-2">
        {KEYS.map((k) => (
          <Btn key={k} onClick={() => get(k)}>
            <span className="mono">GET {k}</span>
          </Btn>
        ))}
      </div>
      <div className="mt-4">
        <div className="mb-1 flex justify-between text-xs text-muted">
          <span>সাম্প্রতিক (MRU)</span>
          <span>পুরনো (LRU) — এখান থেকে বাদ যায়</span>
        </div>
        <div className="flex gap-2">
          {Array.from({ length: cap }).map((_, i) => (
            <div key={i} className={`mono flex h-14 flex-1 items-center justify-center rounded-lg border text-xs sm:text-sm ${cache[i] ? 'border-warn/50 bg-warn-soft text-ink' : 'border-dashed border-line-strong text-muted'}`}>
              {cache[i] || 'খালি'}
            </div>
          ))}
        </div>
      </div>
      {last && (
        <p className={`mt-3 rounded-lg px-3 py-2 text-[15px] ${last.tone === 'good' ? 'bg-tip-soft text-tip' : 'bg-danger-soft text-danger'}`} aria-live="polite">
          {last.text}
        </p>
      )}
      <div className="mt-3 grid grid-cols-3 gap-2">
        <Stat label="Hit" value={stats.hit} tone="good" />
        <Stat label="Miss" value={stats.miss} tone="bad" />
        <Stat label="Hit ratio" value={ratio + '%'} />
      </div>
      <div className="mt-3">
        <Btn
          onClick={() => {
            setCache([])
            setStats({ hit: 0, miss: 0 })
            setLast(null)
          }}
        >
          রিসেট
        </Btn>
      </div>
    </Frame>
  )
}
