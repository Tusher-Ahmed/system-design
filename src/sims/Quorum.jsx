import { useState } from 'react'
import { Database } from 'lucide-react'
import { Btn, Frame, Slider } from './Frame.jsx'

export default function Quorum() {
  const [n, setN] = useState(3)
  const [w, setW] = useState(2)
  const [r, setR] = useState(2)
  const [down, setDown] = useState([])
  const [nodes, setNodes] = useState([{ v: 1 }, { v: 1 }, { v: 1 }, { v: 1 }, { v: 1 }])
  const [version, setVersion] = useState(1)
  const [msg, setMsg] = useState(null)

  const alive = (i) => !down.includes(i)
  const ids = Array.from({ length: n }, (_, i) => i)

  const write = () => {
    const up = ids.filter(alive)
    if (up.length < w) return setMsg({ tone: 'bad', text: `Write ব্যর্থ — দরকার ${w}টি নোডের ack, চালু আছে মাত্র ${up.length}টি। (availability কমল)` })
    const v = version + 1
    const targets = up.slice(0, w)
    setNodes((ns) => ns.map((x, i) => (targets.includes(i) ? { v } : x)))
    setVersion(v)
    setMsg({ tone: 'good', text: `v${v} লেখা হলো নোড ${targets.map((t) => t + 1).join(', ')}-এ (W=${w})। বাকিরা পরে sync হবে।` })
  }

  const read = () => {
    const up = ids.filter(alive)
    if (up.length < r) return setMsg({ tone: 'bad', text: `Read ব্যর্থ — দরকার ${r}টি নোড, চালু ${up.length}টি।` })
    const picked = [...up].reverse().slice(0, r)
    const best = Math.max(...picked.map((i) => nodes[i].v))
    const fresh = best === version
    setMsg({
      tone: fresh ? 'good' : 'warn',
      text: `নোড ${picked.map((p) => p + 1).join(', ')} থেকে পড়া হলো → সর্বোচ্চ v${best}। ${fresh ? 'সর্বশেষ ডেটা পাওয়া গেছে।' : `পুরনো ডেটা! সর্বশেষ v${version} কোনো পড়া নোডে নেই — কারণ R + W ≤ N।`}`,
    })
  }

  const strong = r + w > n

  return (
    <Frame title="Quorum (N, W, R)" hint="N কপি রাখা হয়। লিখতে W টি নোডের সম্মতি, পড়তে R টি নোড লাগে। R + W > N হলে পড়া ও লেখার নোড অন্তত একটিতে মিলবেই — তাই সর্বশেষ ডেটা পাওয়া নিশ্চিত। নোডে ক্লিক করে বন্ধ করে দেখুন।">
      <div className="mb-4 grid gap-4 sm:grid-cols-3">
        <Slider
          label="N (কপি)"
          value={n}
          min={3}
          max={5}
          onChange={(v) => {
            setN(v)
            setW((x) => Math.min(x, v))
            setR((x) => Math.min(x, v))
          }}
        />
        <Slider label="W (write ack)" value={w} min={1} max={n} onChange={setW} />
        <Slider label="R (read)" value={r} min={1} max={n} onChange={setR} />
      </div>
      <div className={`mb-3 rounded-lg px-3 py-2 text-[15px] ${strong ? 'bg-tip-soft text-ink' : 'bg-warn-soft text-ink'}`}>
        R + W = {r + w} {strong ? '>' : '≤'} N = {n} → {strong ? 'Strong consistency (সর্বশেষ ডেটা নিশ্চিত)' : 'Eventual consistency (পুরনো ডেটা আসতে পারে, কিন্তু দ্রুত ও বেশি available)'}
      </div>
      <div className="flex flex-wrap gap-2">
        {ids.map((i) => (
          <button
            key={i}
            onClick={() => setDown((d) => (d.includes(i) ? d.filter((x) => x !== i) : [...d, i]))}
            className={`press w-24 cursor-pointer rounded-xl border p-2 text-center transition-colors duration-200 ${!alive(i) ? 'border-danger/50 bg-danger-soft' : nodes[i].v === version ? 'border-tip/40 bg-tip-soft' : 'border-warn/40 bg-warn-soft'}`}
            aria-label={`নোড ${i + 1} ${alive(i) ? 'চালু' : 'বন্ধ'}`}
          >
            <Database size={16} className="mx-auto text-ink-2" aria-hidden="true" />
            <div className="text-xs text-muted">নোড {i + 1}</div>
            <div className="mono font-semibold text-ink">{alive(i) ? `v${nodes[i].v}` : 'DOWN'}</div>
          </button>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Btn onClick={write}>লিখুন (নতুন version)</Btn>
        <Btn onClick={read}>পড়ুন</Btn>
        <Btn
          onClick={() => {
            setNodes(nodes.map(() => ({ v: version })))
            setMsg({ tone: 'good', text: 'Anti-entropy / read repair — সব চালু নোড সর্বশেষ version-এ sync হলো।' })
          }}
        >
          Sync (read repair)
        </Btn>
      </div>
      {msg && (
        <p className={`fade-in mt-3 rounded-lg px-3 py-2 text-[15px] text-ink ${msg.tone === 'good' ? 'bg-tip-soft' : msg.tone === 'bad' ? 'bg-danger-soft' : 'bg-warn-soft'}`} aria-live="polite">
          {msg.text}
        </p>
      )}
    </Frame>
  )
}
