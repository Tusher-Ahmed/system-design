import { useState } from 'react'
import { Btn, Frame, Stat } from './Frame.jsx'

const orders = Array.from({ length: 40 }, (_, i) => {
  const day = i < 26 ? 25 + (i % 6) : 1 + (i % 5)
  return { id: 1001 + i * 13, userId: 501 + ((i * 37) % 97), date: `${i < 26 ? 'Nov' : 'Dec'}-${String(day).padStart(2, '0')}`, eleven: i < 26 && i % 2 === 0 }
})
const SH = 4

export default function Sharding() {
  const [strategy, setStrategy] = useState('hash')
  const shardOf = (o) => {
    if (strategy === 'hash') return o.userId % SH
    if (strategy === 'range') return o.id < 1131 ? 0 : o.id < 1261 ? 1 : o.id < 1391 ? 2 : 3
    return o.eleven ? 0 : (o.userId % 3) + 1
  }
  const buckets = Array.from({ length: SH }, () => [])
  orders.forEach((o) => buckets[shardOf(o)].push(o))
  const max = Math.max(...buckets.map((b) => b.length))
  const min = Math.min(...buckets.map((b) => b.length))
  const skew = (max / (orders.length / SH)).toFixed(1)

  const explain = {
    hash: 'user_id % 4 — ডেটা মোটামুটি সমানভাবে ছড়ায়। কিন্তু “Nov-25 থেকে Nov-30-এর সব অর্ডার” খুঁজতে চারটি shard-এই query করতে হবে (scatter-gather)।',
    range: 'order_id-র range অনুযায়ী (১০০১–১১৩০, ১১৩১–১২৬০ ...) — range query সহজ, ডেটাও এখন সমান। কিন্তু এখন থেকে নতুন সব order_id (১৫০৯, ১৫১০ ...) শুধু Shard 3-এ যাবে — সব write একটি shard-এ, বাকি তিনটি বসে থাকবে।',
    geo: 'ধরা যাক ‘১১.১১ সেল’-এর অর্ডার সব একটা category key-তে গেল — একটি shard-এ অর্ধেকের বেশি ডেটা! এটাই hot spot / hot partition।',
  }

  return (
    <Frame title="Sharding কৌশল" hint="একটি ই-কমার্সের ৪০টি অর্ডার ৪টি shard-এ ভাগ করা হচ্ছে। কৌশল বদলে দেখুন লোড কেমন ছড়ায়।">
      <div className="mb-4 flex flex-wrap gap-2">
        <Btn active={strategy === 'hash'} onClick={() => setStrategy('hash')}>Hash (user_id)</Btn>
        <Btn active={strategy === 'range'} onClick={() => setStrategy('range')}>Range (order_id)</Btn>
        <Btn active={strategy === 'geo'} onClick={() => setStrategy('geo')}>খারাপ key (hot spot)</Btn>
      </div>
      <div className="grid gap-2 sm:grid-cols-4">
        {buckets.map((b, i) => (
          <div key={i} className={`rounded-lg border p-2 ${b.length === max && max > orders.length / SH * 1.5 ? 'border-danger/50 bg-danger-soft' : 'border-line bg-surface-2'}`}>
            <div className="mb-1 flex justify-between text-xs">
              <span className="font-semibold text-ink">Shard {i}</span>
              <span className="mono text-muted">{b.length} row</span>
            </div>
            <div className="flex flex-wrap gap-1">
              {b.map((o) => (
                <span key={o.id} className="mono rounded bg-surface px-1 text-[10px] text-ink-2" title={`order ${o.id}, user ${o.userId}, ${o.date}`}>
                  {o.id}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        <Stat label="সবচেয়ে বড় shard" value={max} />
        <Stat label="সবচেয়ে ছোট shard" value={min} />
        <Stat label="Skew (max/গড়)" value={skew + '×'} tone={skew > 1.5 ? 'bad' : 'good'} />
      </div>
      <p className="mt-3 text-[15px] text-ink-2">{explain[strategy]}</p>
    </Frame>
  )
}
