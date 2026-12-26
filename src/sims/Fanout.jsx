import { useState } from 'react'
import { Btn, Frame, Slider, Stat } from './Frame.jsx'

const fmt = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'K' : String(Math.round(n)))

export default function Fanout() {
  const [mode, setMode] = useState('write')
  const [followers, setFollowers] = useState(500)
  const [following, setFollowing] = useState(200)
  const [celeb, setCeleb] = useState(false)

  const authorFollowers = celeb ? 50_000_000 : followers
  const writeOps = mode === 'write' ? authorFollowers : mode === 'hybrid' ? (celeb ? 1 : authorFollowers) : 1
  const readOps = mode === 'write' ? 1 : mode === 'hybrid' ? 1 + Math.min(following, 5) : following
  const writeMs = mode === 'read' || (mode === 'hybrid' && celeb) ? 5 : Math.max(5, authorFollowers / 10000)
  const readMs = mode === 'write' ? 5 : mode === 'hybrid' ? 25 : 5 + following * 1.5

  const verdict = {
    write: celeb
      ? '৫ কোটি ফলোয়ারের টাইমলাইনে লিখতে হবে — একটা পোস্টেই কয়েক মিনিট লাগবে, কিউ জ্যাম! এটাই “celebrity problem”।'
      : 'পোস্ট করার সময় একটু বেশি কাজ, কিন্তু ফিড খোলা খুবই দ্রুত — আগে থেকেই তৈরি।',
    read: 'পোস্ট করা সস্তা, কিন্তু প্রতিবার ফিড খুললে সব ফলো করা মানুষের পোস্ট এনে merge করতে হয় — ধীর এবং DB-র উপর বেশি চাপ।',
    hybrid: 'সাধারণ ইউজারের পোস্ট push (fan-out on write), সেলিব্রিটির পোস্ট pull (read-এর সময় যোগ)। X/Instagram বাস্তবে প্রায় এটাই করে।',
  }

  return (
    <Frame title="News Feed: Fan-out on Write বনাম Read" hint="কেউ পোস্ট করলে ফলোয়ারদের ফিডে কীভাবে পৌঁছাবে? মোড আর সংখ্যা বদলে খরচ তুলনা করুন।">
      <div className="mb-4 flex flex-wrap gap-2">
        <Btn active={mode === 'write'} onClick={() => setMode('write')}>Fan-out on Write (Push)</Btn>
        <Btn active={mode === 'read'} onClick={() => setMode('read')}>Fan-out on Read (Pull)</Btn>
        <Btn active={mode === 'hybrid'} onClick={() => setMode('hybrid')}>Hybrid</Btn>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-4">
          <Slider label="লেখকের ফলোয়ার" value={followers} min={10} max={100000} step={10} onChange={setFollowers} format={fmt} />
          <Slider label="পাঠক কতজনকে ফলো করেন" value={following} min={10} max={2000} step={10} onChange={setFollowing} format={fmt} />
          <Btn active={celeb} onClick={() => setCeleb(!celeb)}>
            লেখক সেলিব্রিটি (৫ কোটি ফলোয়ার) {celeb ? '✓' : ''}
          </Btn>
        </div>
        <div className="grid grid-cols-2 content-start gap-2">
          <Stat label="পোস্টে write অপারেশন" value={fmt(writeOps)} tone={writeOps > 1e6 ? 'bad' : undefined} />
          <Stat label="ফিড খুলতে read অপারেশন" value={fmt(readOps)} tone={readOps > 300 ? 'bad' : undefined} />
          <Stat label="পোস্ট পৌঁছাতে সময় (আনু.)" value={writeMs > 1000 ? (writeMs / 1000).toFixed(0) + ' s' : Math.round(writeMs) + ' ms'} tone={writeMs > 1000 ? 'bad' : 'good'} />
          <Stat label="ফিড লোড সময় (আনু.)" value={Math.round(readMs) + ' ms'} tone={readMs > 300 ? 'bad' : 'good'} />
        </div>
      </div>
      <p className="mt-3 rounded-lg bg-surface-2 px-3 py-2 text-[15px] text-ink-2">{verdict[mode]}</p>
    </Frame>
  )
}
