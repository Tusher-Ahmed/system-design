import { useState } from 'react'
import { Btn, Frame, Stat } from './Frame.jsx'

const THRESHOLD = 3

export default function CircuitBreaker() {
  const [healthy, setHealthy] = useState(true)
  const [state, setState] = useState('CLOSED')
  const [fails, setFails] = useState(0)
  const [log, setLog] = useState([])
  const [counts, setCounts] = useState({ ok: 0, fail: 0, fast: 0 })

  const push = (t) => setLog((l) => [t, ...l].slice(0, 7))

  const call = () => {
    if (state === 'OPEN') {
      setCounts((c) => ({ ...c, fast: c.fast + 1 }))
      push('OPEN → Payment সার্ভিসে কল না করেই সাথে সাথে fallback: “পেমেন্ট সাময়িক বন্ধ, পরে চেষ্টা করুন” (১ ms)')
      return
    }
    if (healthy) {
      setCounts((c) => ({ ...c, ok: c.ok + 1 }))
      if (state === 'HALF_OPEN') {
        setState('CLOSED')
        setFails(0)
        push('HALF_OPEN → পরীক্ষামূলক কল সফল! আবার CLOSED')
      } else {
        setFails(0)
        push('CLOSED → কল সফল (120 ms)')
      }
    } else {
      setCounts((c) => ({ ...c, fail: c.fail + 1 }))
      if (state === 'HALF_OPEN') {
        setState('OPEN')
        push('HALF_OPEN → পরীক্ষামূলক কল ব্যর্থ, আবার OPEN')
        return
      }
      const f = fails + 1
      setFails(f)
      if (f >= THRESHOLD) {
        setState('OPEN')
        push(`CLOSED → টানা ${f}টি ব্যর্থ (প্রতিটি ৫ সেকেন্ড timeout)। সার্কিট OPEN!`)
      } else push(`CLOSED → কল ব্যর্থ, timeout ৫ সেকেন্ড (${f}/${THRESHOLD})`)
    }
  }

  const color = state === 'CLOSED' ? 'text-tip border-tip/40 bg-tip-soft' : state === 'OPEN' ? 'text-danger border-danger/40 bg-danger-soft' : 'text-warn border-warn/40 bg-warn-soft'

  return (
    <Frame title="Circuit Breaker" hint="Order সার্ভিস Payment সার্ভিসকে কল করে। Payment-কে ‘ডাউন’ করে কয়েকবার কল দিন — দেখুন breaker কীভাবে OPEN হয়ে বাকি সিস্টেমকে বাঁচায়। তারপর ‘কিছুক্ষণ পর’ চাপুন।">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Btn active={!healthy} onClick={() => setHealthy(!healthy)}>
          Payment সার্ভিস: {healthy ? 'সুস্থ' : 'ডাউন'}
        </Btn>
        <Btn onClick={call}>Payment কল করুন</Btn>
        <Btn onClick={() => { if (state === 'OPEN') { setState('HALF_OPEN'); push('৩০ সেকেন্ড পর → HALF_OPEN: একটি পরীক্ষামূলক কল যেতে দেওয়া হবে') } }} disabled={state !== 'OPEN'}>
          ৩০ সেকেন্ড পর
        </Btn>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <div className={`rounded-xl border px-4 py-3 text-center ${color}`}>
          <div className="text-xs">অবস্থা</div>
          <div className="mono text-xl font-bold">{state}</div>
        </div>
        <div className="grid flex-1 grid-cols-3 gap-2">
          <Stat label="সফল" value={counts.ok} tone="good" />
          <Stat label="ব্যর্থ (ধীর)" value={counts.fail} tone="bad" />
          <Stat label="দ্রুত fallback" value={counts.fast} tone="warn" />
        </div>
      </div>
      {log.length > 0 && (
        <ul className="mono mt-3 space-y-0.5 rounded-lg bg-code p-3 text-xs text-ink-2" aria-live="polite">
          {log.map((l, i) => (
            <li key={i} className={i === 0 ? 'text-ink' : ''}>{l}</li>
          ))}
        </ul>
      )}
    </Frame>
  )
}
