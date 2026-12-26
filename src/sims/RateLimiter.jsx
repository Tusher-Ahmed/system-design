import { useEffect, useRef, useState } from 'react'
import { Btn, Frame, Slider, Stat } from './Frame.jsx'

export default function RateLimiter() {
  const [capacity, setCapacity] = useState(5)
  const [rate, setRate] = useState(1)
  const [tokens, setTokens] = useState(5)
  const [stats, setStats] = useState({ ok: 0, blocked: 0 })
  const [log, setLog] = useState([])
  const tokRef = useRef(5)

  useEffect(() => {
    const id = setInterval(() => {
      tokRef.current = Math.min(capacity, tokRef.current + rate / 10)
      setTokens(tokRef.current)
    }, 100)
    return () => clearInterval(id)
  }, [capacity, rate])

  const hit = (n) => {
    let ok = 0
    let blocked = 0
    for (let i = 0; i < n; i++) {
      if (tokRef.current >= 1) {
        tokRef.current -= 1
        ok++
      } else blocked++
    }
    setTokens(tokRef.current)
    setStats((s) => ({ ok: s.ok + ok, blocked: s.blocked + blocked }))
    const t = new Date().toLocaleTimeString('en-GB')
    setLog((l) => [`${t}  ${n}টি রিকোয়েস্ট → ${ok}টি 200 OK${blocked ? `, ${blocked}টি 429 Too Many Requests` : ''}`, ...l].slice(0, 6))
  }

  const full = Math.floor(tokens)

  return (
    <Frame title="Token Bucket Rate Limiter" hint="বালতিতে টোকেন জমা হয় নির্দিষ্ট হারে। প্রতিটি রিকোয়েস্টে ১টি টোকেন খরচ হয়। টোকেন না থাকলে রিকোয়েস্ট আটকে যায় (HTTP 429)। হঠাৎ ১০টি পাঠিয়ে দেখুন — burst কতটুকু সামলায়।">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-4">
          <Slider label="বালতির ক্ষমতা (burst)" value={capacity} min={1} max={10} onChange={(v) => { setCapacity(v); tokRef.current = Math.min(tokRef.current, v) }} />
          <Slider label="টোকেন জমার হার" value={rate} min={0.5} max={5} step={0.5} onChange={setRate} format={(v) => v + ' /সেকেন্ড'} />
          <div className="flex flex-wrap gap-2">
            <Btn onClick={() => hit(1)}>১টি রিকোয়েস্ট</Btn>
            <Btn onClick={() => hit(10)}>হঠাৎ ১০টি (burst)</Btn>
          </div>
        </div>
        <div>
          <div className="mb-1 text-sm text-ink-2">বালতি ({tokens.toFixed(1)} / {capacity})</div>
          <div className="flex flex-wrap gap-1.5" aria-hidden="true">
            {Array.from({ length: capacity }).map((_, i) => (
              <div key={i} className={`h-9 w-9 rounded-full border transition-colors duration-150 ${i < full ? 'border-accent bg-accent' : 'border-dashed border-line-strong bg-surface-2'}`} />
            ))}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Stat label="অনুমোদিত (200)" value={stats.ok} tone="good" />
            <Stat label="আটকানো (429)" value={stats.blocked} tone="bad" />
          </div>
        </div>
      </div>
      {log.length > 0 && (
        <ul className="mono mt-3 space-y-0.5 rounded-lg bg-code p-3 text-xs text-ink-2" aria-live="polite">
          {log.map((l, i) => (
            <li key={i}>{l}</li>
          ))}
        </ul>
      )}
    </Frame>
  )
}
