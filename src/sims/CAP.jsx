import { useState } from 'react'
import { Database, Unplug } from 'lucide-react'
import { Btn, Frame } from './Frame.jsx'

export default function CAP() {
  const [partition, setPartition] = useState(false)
  const [mode, setMode] = useState('CP')
  const [dhaka, setDhaka] = useState(1000)
  const [ctg, setCtg] = useState(1000)
  const [msg, setMsg] = useState(null)

  const withdraw = () => {
    if (!partition) {
      setDhaka((v) => v - 200)
      setCtg((v) => v - 200)
      setMsg({ tone: 'good', text: 'ঢাকা নোডে ২০০ টাকা তোলা হলো, সাথে সাথে চট্টগ্রাম নোডেও replicate হলো। দুই জায়গায় ব্যালান্স একই — Consistent এবং Available।' })
      return
    }
    if (mode === 'CP') {
      setMsg({ tone: 'bad', text: 'নেটওয়ার্ক বিচ্ছিন্ন! ঢাকা নোড নিশ্চিত হতে পারছে না চট্টগ্রামে আপডেট যাবে কিনা — তাই রিকোয়েস্ট বাতিল (error/timeout)। ডেটা ভুল হবে না, কিন্তু সার্ভিস এখন unavailable। ব্যাংক এটাই বেছে নেয়।' })
    } else {
      setDhaka((v) => v - 200)
      setMsg({ tone: 'warn', text: 'নেটওয়ার্ক বিচ্ছিন্ন, তবু ঢাকা নোড টাকা তুলতে দিল। চট্টগ্রাম নোড এখনো পুরনো ব্যালান্স দেখাচ্ছে — inconsistent! নেটওয়ার্ক ঠিক হলে মেলাতে (reconcile) হবে। সোশ্যাল মিডিয়ার like count-এ এটা চলে।' })
    }
  }

  const heal = () => {
    setPartition(false)
    const v = Math.min(dhaka, ctg)
    setDhaka(v)
    setCtg(v)
    setMsg({ tone: 'good', text: 'নেটওয়ার্ক ঠিক হয়েছে, নোডগুলো sync হলো (eventual consistency)।' })
  }

  const Node = ({ name, bal }) => (
    <div className="flex-1 rounded-xl border border-line bg-surface-2 p-3 text-center">
      <Database size={20} className="mx-auto mb-1 text-tip" aria-hidden="true" />
      <div className="text-sm font-semibold text-ink">{name}</div>
      <div className="mono text-xl font-semibold text-ink">৳{bal}</div>
    </div>
  )

  return (
    <Frame title="CAP থিওরেম" hint="একটি ব্যাংক অ্যাকাউন্টের ডেটা ঢাকা ও চট্টগ্রাম — দুই ডেটা সেন্টারে রাখা। নেটওয়ার্ক কেটে দিন (Partition), তারপর টাকা তোলার চেষ্টা করুন। CP আর AP মোডে ফলাফল তুলনা করুন।">
      <div className="mb-4 flex flex-wrap gap-2">
        <Btn active={mode === 'CP'} onClick={() => setMode('CP')}>CP (Consistency আগে)</Btn>
        <Btn active={mode === 'AP'} onClick={() => setMode('AP')}>AP (Availability আগে)</Btn>
      </div>
      <div className="flex items-center gap-3">
        <Node name="ঢাকা নোড" bal={dhaka} />
        <div className="flex w-16 flex-col items-center sm:w-24">
          {partition ? <Unplug size={22} className="text-danger" aria-label="বিচ্ছিন্ন" /> : <div className="h-0.5 w-full bg-tip" aria-label="সংযুক্ত" />}
          <span className={`mt-1 text-xs ${partition ? 'text-danger' : 'text-tip'}`}>{partition ? 'Partition' : 'সংযুক্ত'}</span>
        </div>
        <Node name="চট্টগ্রাম নোড" bal={ctg} />
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Btn onClick={withdraw}>ঢাকা থেকে ৳২০০ তুলুন</Btn>
        {partition ? <Btn onClick={heal}>নেটওয়ার্ক ঠিক করুন</Btn> : <Btn onClick={() => { setPartition(true); setMsg(null) }}>নেটওয়ার্ক কেটে দিন</Btn>}
        <Btn onClick={() => { setDhaka(1000); setCtg(1000); setPartition(false); setMsg(null) }}>রিসেট</Btn>
      </div>
      {msg && (
        <p className={`mt-3 rounded-lg px-3 py-2 text-[15px] ${msg.tone === 'good' ? 'bg-tip-soft text-ink' : msg.tone === 'bad' ? 'bg-danger-soft text-ink' : 'bg-warn-soft text-ink'}`} aria-live="polite">
          {msg.text}
        </p>
      )}
    </Frame>
  )
}
