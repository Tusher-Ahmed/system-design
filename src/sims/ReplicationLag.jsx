import { useEffect, useRef, useState } from 'react'
import { Database } from 'lucide-react'
import { Btn, Frame, Slider } from './Frame.jsx'

let seq = 0

export default function ReplicationLag() {
  const [lag, setLag] = useState(1500)
  const [mode, setMode] = useState('async')
  const [primary, setPrimary] = useState('ঢাকা')
  const [replicas, setReplicas] = useState(['ঢাকা', 'ঢাকা'])
  const [packets, setPackets] = useState([])
  const [log, setLog] = useState([])
  const [pending, setPending] = useState(false)
  const timers = useRef([])

  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const cities = ['চট্টগ্রাম', 'সিলেট', 'খুলনা', 'রাজশাহী', 'বরিশাল']
  const push = (t) => setLog((l) => [t, ...l].slice(0, 6))

  const write = () => {
    if (pending) return
    const v = cities[seq++ % cities.length]
    setPrimary(v)
    const id = Date.now()
    setPackets([0, 1].map((r) => ({ id: id + r, r, dur: lag * (r === 0 ? 1 : 1.4) })))
    if (mode === 'sync') {
      setPending(true)
      push(`Primary-তে লেখা: ঠিকানা = ${v}। Sync — সব replica নিশ্চিত না হওয়া পর্যন্ত ইউজার অপেক্ষা করছে...`)
    } else push(`Primary-তে লেখা: ঠিকানা = ${v}। Async — ইউজার সাথে সাথে "সফল" পেল (৫ ms)`)
    ;[0, 1].forEach((r) => {
      const t = setTimeout(
        () => {
          setReplicas((reps) => reps.map((x, i) => (i === r ? v : x)))
          setPackets((p) => p.filter((x) => x.r !== r))
          if (r === 1) {
            if (mode === 'sync') {
              setPending(false)
              push(`সব replica আপডেট — এখন ইউজার "সফল" পেল (${Math.round(lag * 1.4)} ms পরে)`)
            } else push(`Replica-গুলো আপডেট শেষ (${Math.round(lag * 1.4)} ms পরে) — এখন সবাই ${v} দেখবে`)
          }
        },
        lag * (r === 0 ? 1 : 1.4),
      )
      timers.current.push(t)
    })
  }

  const read = (r) => {
    const stale = replicas[r] !== primary
    push(`Replica ${r + 1} থেকে পড়া → ${replicas[r]}${stale ? ' — পুরনো ডেটা! (stale read)' : ' — সর্বশেষ ডেটা'}`)
  }

  return (
    <Frame
      title="Replication Lag"
      hint="ইউজার Pathao অ্যাপে ঠিকানা বদলাচ্ছেন। Primary DB-তে লেখা হয়, তারপর replica-তে কপি যায়। লেখার পরপরই replica থেকে পড়ে দেখুন — পুরনো ঠিকানা আসছে কিনা। Async আর Sync মোড তুলনা করুন।"
    >
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <Btn active={mode === 'async'} onClick={() => setMode('async')}>
          Async replication
        </Btn>
        <Btn active={mode === 'sync'} onClick={() => setMode('sync')}>
          Sync replication
        </Btn>
        <div className="min-w-48 flex-1">
          <Slider label="নেটওয়ার্ক lag" value={lag} min={300} max={4000} step={100} onChange={setLag} format={(v) => v + ' ms'} />
        </div>
      </div>
      <div className="grid items-center gap-3 sm:grid-cols-[9rem_1fr]">
        <div className="rounded-xl border border-accent/40 bg-accent-soft p-3 text-center">
          <Database size={18} className="mx-auto text-accent" aria-hidden="true" />
          <div className="text-xs text-muted">Primary</div>
          <div className="font-semibold text-ink">{primary}</div>
        </div>
        <div className="space-y-2">
          {replicas.map((val, r) => (
            <div key={r} className="grid grid-cols-[1fr_8rem] items-center gap-2">
              <div className="relative h-2 overflow-hidden rounded-full bg-surface-2 [container-type:inline-size]">
                {packets
                  .filter((p) => p.r === r)
                  .map((p) => (
                    <span key={p.id} className="packet absolute top-0 left-0 h-2 w-6 rounded-full bg-accent" style={{ '--dur': p.dur + 'ms', '--dist': 'calc(100cqw - 1.5rem)' }} />
                  ))}
              </div>
              <button
                onClick={() => read(r)}
                className={`press cursor-pointer rounded-xl border p-2 text-center ${val !== primary ? 'border-warn/50 bg-warn-soft' : 'border-tip/40 bg-tip-soft'}`}
                aria-label={`Replica ${r + 1} থেকে পড়ুন`}
              >
                <div className="text-xs text-muted">Replica {r + 1} · পড়ুন</div>
                <div className="font-semibold text-ink">{val}</div>
              </button>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Btn onClick={write} disabled={pending}>
          নতুন ঠিকানা লিখুন
        </Btn>
      </div>
      {log.length > 0 && (
        <ul className="mono mt-3 space-y-0.5 rounded-lg bg-code p-3 text-xs text-ink-2" aria-live="polite">
          {log.map((l, i) => (
            <li key={i} className={i === 0 ? 'text-ink' : ''}>
              {l}
            </li>
          ))}
        </ul>
      )}
    </Frame>
  )
}
