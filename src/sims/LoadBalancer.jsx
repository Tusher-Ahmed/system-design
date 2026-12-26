import { useRef, useState } from 'react'
import { Network, Server, Smartphone } from 'lucide-react'
import { Btn, Frame } from './Frame.jsx'

const ALGOS = {
  rr: 'Round Robin',
  least: 'Least Connections',
  weighted: 'Weighted (২:১:১)',
  hash: 'IP Hash',
}

const initServers = () => [
  { id: 'A', weight: 2, active: 0, total: 0, up: true },
  { id: 'B', weight: 1, active: 0, total: 0, up: true },
  { id: 'C', weight: 1, active: 0, total: 0, up: true },
]

const clients = ['103.4.1.10', '103.4.1.22', '27.147.9.5', '45.12.8.77', '182.16.3.4']

export default function LoadBalancer() {
  const [algo, setAlgo] = useState('rr')
  const [servers, setServers] = useState(initServers)
  const [log, setLog] = useState([])
  const rr = useRef(0)
  const wseq = useRef(0)

  const pickServer = (list, ip) => {
    const up = list.filter((s) => s.up)
    if (!up.length) return null
    if (algo === 'rr') return up[rr.current++ % up.length]
    if (algo === 'least') return up.reduce((a, b) => (b.active < a.active ? b : a))
    if (algo === 'weighted') {
      const seq = up.flatMap((s) => Array(s.weight).fill(s))
      return seq[wseq.current++ % seq.length]
    }
    const h = ip.split('.').reduce((a, n) => a * 31 + Number(n), 7)
    return up[h % up.length]
  }

  const send = (n = 1) => {
    let list = servers.map((s) => ({ ...s }))
    const entries = []
    for (let i = 0; i < n; i++) {
      const ip = clients[Math.floor(Math.random() * clients.length)]
      const s = pickServer(list, ip)
      if (!s) {
        entries.push(`${ip} → কোনো সার্ভার চালু নেই (503)`)
        continue
      }
      const target = list.find((x) => x.id === s.id)
      target.total++
      target.active += 1 + Math.floor(Math.random() * 3)
      entries.push(`${ip} → সার্ভার ${s.id}${algo === 'hash' ? ' (একই IP সবসময় একই সার্ভারে)' : ''}`)
    }
    list = list.map((s) => ({ ...s, active: Math.max(0, s.active - (Math.random() < 0.5 ? 2 : 1)) }))
    setServers(list)
    setLog((l) => [...entries.reverse(), ...l].slice(0, 8))
  }

  const toggle = (id) => setServers((l) => l.map((s) => (s.id === id ? { ...s, up: !s.up, active: 0 } : s)))
  const reset = () => {
    setServers(initServers())
    setLog([])
    rr.current = 0
    wseq.current = 0
  }
  const max = Math.max(1, ...servers.map((s) => s.total))

  return (
    <Frame title="Load Balancer অ্যালগরিদম" hint="অ্যালগরিদম বেছে নিয়ে রিকোয়েস্ট পাঠান। কোনো সার্ভারে ক্লিক করে সেটাকে ‘ডাউন’ করুন — দেখুন LB কীভাবে বাকিগুলোতে ট্রাফিক সরিয়ে নেয় (health check)।">
      <div className="mb-4 flex flex-wrap gap-2">
        {Object.entries(ALGOS).map(([k, v]) => (
          <Btn key={k} active={algo === k} onClick={() => setAlgo(k)}>
            {v}
          </Btn>
        ))}
      </div>
      <div className="grid items-center gap-3 md:grid-cols-[auto_auto_1fr]">
        <div className="flex items-center gap-2 rounded-lg border border-line bg-surface-2 px-3 py-2 text-sm">
          <Smartphone size={16} aria-hidden="true" /> ইউজাররা
        </div>
        <div className="flex items-center gap-2 rounded-lg border border-accent/40 bg-accent-soft px-3 py-2 text-sm font-medium">
          <Network size={16} aria-hidden="true" /> Load Balancer
        </div>
        <div className="grid gap-2">
          {servers.map((s) => (
            <button
              key={s.id}
              onClick={() => toggle(s.id)}
              className={`press relative grid cursor-pointer grid-cols-[auto_1fr_auto] items-center gap-3 overflow-hidden rounded-lg border px-3 py-2 text-left text-sm ${s.up ? 'border-line bg-surface hover:bg-surface-2' : 'border-danger/40 bg-danger-soft'}`}
              aria-label={`সার্ভার ${s.id} ${s.up ? 'চালু, ক্লিক করে বন্ধ করুন' : 'বন্ধ, ক্লিক করে চালু করুন'}`}
            >
              {s.total > 0 && <span key={s.total} className="flash pointer-events-none absolute inset-0 rounded-lg" aria-hidden="true" />}
              <span className="flex items-center gap-1.5 font-semibold">
                <Server size={15} aria-hidden="true" /> {s.id}
                {algo === 'weighted' && <span className="text-xs font-normal text-muted">w={s.weight}</span>}
              </span>
              <span className="h-2 overflow-hidden rounded-full bg-surface-2">
                <span className="block h-full rounded-full bg-accent transition-[width] duration-300" style={{ width: `${(s.total / max) * 100}%` }} />
              </span>
              <span className="mono text-xs text-muted tabular-nums">{s.up ? `মোট ${s.total} · সক্রিয় ${s.active}` : 'DOWN'}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Btn onClick={() => send(1)}>১টি রিকোয়েস্ট</Btn>
        <Btn onClick={() => send(10)}>১০টি রিকোয়েস্ট</Btn>
        <Btn onClick={reset}>রিসেট</Btn>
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
