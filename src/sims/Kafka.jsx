import { useState } from 'react'
import { Btn, Frame, Slider, Stat } from './Frame.jsx'

const RIDERS = ['rider-11', 'rider-27', 'rider-35', 'rider-42', 'rider-58', 'rider-63']
const COLORS = ['#0f766e', '#1d5fa8', '#a35a00', '#7a3e9d', '#b42318', '#2f7d32']
const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)

export default function Kafka() {
  const [parts, setParts] = useState(4)
  const [consumers, setConsumers] = useState(2)
  const [keyed, setKeyed] = useState(true)
  const [logs, setLogs] = useState(() => Array.from({ length: 4 }, () => []))
  const [offsets, setOffsets] = useState(() => Array(4).fill(0))
  const [rr, setRr] = useState(0)

  const resize = (p) => {
    setParts(p)
    setLogs(Array.from({ length: p }, () => []))
    setOffsets(Array(p).fill(0))
  }

  const produce = (n) => {
    const next = logs.map((l) => [...l])
    let r = rr
    for (let i = 0; i < n; i++) {
      const rider = RIDERS[Math.floor(Math.random() * RIDERS.length)]
      const p = keyed ? hash(rider) % parts : r++ % parts
      next[p].push({ rider, n: next[p].length, id: Math.random() })
    }
    setRr(r)
    setLogs(next)
  }

  const owner = (p) => (p % consumers)
  const consume = () => setOffsets((o) => o.map((off, p) => (owner(p) < consumers ? Math.min(logs[p].length, off + 2) : off)))

  const idle = Math.max(0, consumers - parts)
  const lag = logs.reduce((s, l, p) => s + (l.length - offsets[p]), 0)

  return (
    <Frame
      title="Kafka: Partition ও Consumer Group"
      hint="রাইডারদের লোকেশন ইভেন্ট একটি topic-এ যাচ্ছে। Key (rider_id) দিলে একই রাইডারের সব ইভেন্ট একই partition-এ যায় — তাই ক্রম ঠিক থাকে। Consumer partition-এর চেয়ে বেশি হলে বাড়তিগুলো বসে থাকে।"
    >
      <div className="mb-4 grid gap-4 sm:grid-cols-2">
        <Slider label="Partition সংখ্যা" value={parts} min={1} max={6} onChange={resize} />
        <Slider label="Consumer group-এ consumer" value={consumers} min={1} max={6} onChange={setConsumers} />
      </div>
      <div className="mb-3 flex flex-wrap gap-2">
        <Btn active={keyed} onClick={() => setKeyed(true)}>
          Key = rider_id
        </Btn>
        <Btn active={!keyed} onClick={() => setKeyed(false)}>
          Key ছাড়া (round robin)
        </Btn>
      </div>
      <div className="space-y-2">
        {logs.map((l, p) => (
          <div key={p} className="grid grid-cols-[4.5rem_1fr_5.5rem] items-center gap-2">
            <div className="text-xs font-semibold text-ink">P{p}</div>
            <div className="scrollbar-thin flex min-h-8 gap-1 overflow-x-auto rounded-lg border border-line bg-surface-2 p-1">
              {l.map((m, i) => (
                <span
                  key={m.id}
                  title={`${m.rider} · offset ${i}`}
                  className={`fade-in mono flex h-6 min-w-6 shrink-0 items-center justify-center rounded px-1 text-[10px] text-white ${i < offsets[p] ? 'opacity-30' : ''}`}
                  style={{ background: COLORS[RIDERS.indexOf(m.rider)] }}
                >
                  {m.rider.slice(-2)}
                </span>
              ))}
            </div>
            <div className="text-right text-xs text-muted">{owner(p) < consumers ? `C${owner(p)} পড়ে` : '—'}</div>
          </div>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Btn onClick={() => produce(1)}>১টি ইভেন্ট পাঠান</Btn>
        <Btn onClick={() => produce(8)}>৮টি ইভেন্ট পাঠান</Btn>
        <Btn onClick={consume}>Consumer-রা পড়ুক</Btn>
        <Btn onClick={() => resize(parts)}>রিসেট</Btn>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        <Stat label="Consumer lag (না পড়া)" value={lag} tone={lag > 15 ? 'bad' : undefined} />
        <Stat label="অলস consumer" value={idle} tone={idle ? 'warn' : 'good'} />
        <Stat label="ক্রম নিশ্চিত?" value={keyed ? 'প্রতি রাইডারে হ্যাঁ' : 'না'} tone={keyed ? 'good' : 'bad'} />
      </div>
      <p className="mt-3 text-sm text-muted">রং = রাইডার। ঝাপসা বক্স = consumer ইতিমধ্যে পড়েছে (offset commit হয়েছে)।</p>
    </Frame>
  )
}
