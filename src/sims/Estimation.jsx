import { useState } from 'react'
import { Frame, Slider, Stat } from './Frame.jsx'

const fmt = (n) => {
  if (n >= 1e12) return (n / 1e12).toFixed(1) + ' T'
  if (n >= 1e9) return (n / 1e9).toFixed(1) + ' B'
  if (n >= 1e6) return (n / 1e6).toFixed(1) + ' M'
  if (n >= 1e3) return (n / 1e3).toFixed(1) + ' K'
  return Math.round(n).toString()
}
const bytes = (b) => {
  const u = ['B', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB']
  let i = 0
  while (b >= 1000 && i < u.length - 1) {
    b /= 1000
    i++
  }
  return b.toFixed(b < 10 ? 2 : 1) + ' ' + u[i]
}

export default function Estimation() {
  const [dau, setDau] = useState(10)
  const [actions, setActions] = useState(20)
  const [ratio, setRatio] = useState(10)
  const [size, setSize] = useState(2)
  const [years, setYears] = useState(5)

  const users = dau * 1e6
  const totalReq = users * actions
  const avgQps = totalReq / 86400
  const peakQps = avgQps * 3
  const writes = totalReq / (ratio + 1)
  const writeQps = writes / 86400
  const readQps = avgQps - writeQps
  const perDay = writes * size * 1000
  const total = perDay * 365 * years * 3
  const servers = Math.ceil(peakQps / 2000)

  return (
    <Frame title="Back-of-envelope ক্যালকুলেটর" hint="স্লাইডার নাড়িয়ে দেখুন — DAU বা প্রতি রিকোয়েস্টের ডেটা সাইজ বাড়ালে QPS, স্টোরেজ আর সার্ভারের সংখ্যা কীভাবে বদলায়। (ধরে নেওয়া: peak = গড়ের ৩ গুণ, replication ৩ কপি, এক সার্ভার ~২০০০ QPS)">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-4">
          <Slider label="দৈনিক সক্রিয় ইউজার (DAU)" value={dau} min={1} max={500} onChange={setDau} format={(v) => v + ' মিলিয়ন'} />
          <Slider label="প্রতি ইউজার দিনে কতবার রিকোয়েস্ট" value={actions} min={1} max={200} onChange={setActions} />
          <Slider label="Read : Write অনুপাত" value={ratio} min={1} max={100} onChange={setRatio} format={(v) => v + ' : 1'} />
          <Slider label="প্রতি write-এ ডেটা (KB)" value={size} min={0.5} max={500} step={0.5} onChange={setSize} format={(v) => v + ' KB'} />
          <Slider label="কত বছরের ডেটা রাখব" value={years} min={1} max={10} onChange={setYears} format={(v) => v + ' বছর'} />
        </div>
        <div className="grid grid-cols-2 content-start gap-2">
          <Stat label="মোট রিকোয়েস্ট/দিন" value={fmt(totalReq)} />
          <Stat label="গড় QPS" value={fmt(avgQps)} />
          <Stat label="Peak QPS (×৩)" value={fmt(peakQps)} tone={peakQps > 1e5 ? 'warn' : undefined} />
          <Stat label="Read / Write QPS" value={`${fmt(readQps)} / ${fmt(writeQps)}`} />
          <Stat label="নতুন ডেটা/দিন" value={bytes(perDay)} />
          <Stat label={`${years} বছরে স্টোরেজ (×৩ কপি)`} value={bytes(total)} tone={total > 1e15 ? 'bad' : undefined} />
          <Stat label="অ্যাপ সার্ভার (আনুমানিক)" value={servers} />
          <Stat label="Bandwidth (write)" value={bytes((writeQps * size * 1000) / 1) + '/s'} />
        </div>
      </div>
    </Frame>
  )
}
