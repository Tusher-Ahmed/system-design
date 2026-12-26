import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, RotateCcw, Shuffle, X } from 'lucide-react'
import { levels, useLevel } from '../content/index.js'
import { bn } from '../lib/theme.js'
import { Inline } from '../components/Inline.jsx'

const KEY = 'sd-flash-v1'
const loadKnown = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {}
  } catch {
    return {}
  }
}

function shuffle(arr, seed) {
  const a = [...arr]
  let s = seed
  for (let i = a.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280
    const j = Math.floor((s / 233280) * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function FlashcardsPage() {
  const { num = '1' } = useParams()
  const level = useLevel(num)
  const [i, setI] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [seed, setSeed] = useState(0)
  const [known, setKnown] = useState(loadKnown)
  const [onlyUnknown, setOnlyUnknown] = useState(false)

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(known))
    } catch {
      /* ignore */
    }
  }, [known])

  const cards = useMemo(() => {
    if (!level) return []
    const all = level.lessons.flatMap((ls) => [
      ...(ls.quiz || []).map((q, k) => ({ id: `${num}/${ls.id}/q${k}`, lesson: ls.title, front: q.q, back: q.options[q.answer], why: q.why })),
      ...(ls.interview || []).map((q, k) => ({ id: `${num}/${ls.id}/i${k}`, lesson: ls.title, front: q.q, back: q.a })),
    ])
    const list = onlyUnknown ? all.filter((c) => !known[c.id]) : all
    return seed ? shuffle(list, seed) : list
  }, [level, num, seed, onlyUnknown, known])

  useEffect(() => {
    setI(0)
    setFlipped(false)
  }, [num, seed, onlyUnknown])

  const card = cards[Math.min(i, cards.length - 1)]
  const go = (d) => {
    setFlipped(false)
    setI((x) => Math.max(0, Math.min(cards.length - 1, x + d)))
  }
  const mark = (ok) => {
    if (!card) return
    setKnown((k) => ({ ...k, [card.id]: ok }))
    if (!onlyUnknown) go(1)
    else setFlipped(false)
  }
  const knownCount = level ? Object.keys(known).filter((k) => k.startsWith(num + '/') && known[k]).length : 0

  return (
    <div className="mx-auto max-w-3xl px-4 pt-10 pb-20 sm:px-6">
      <h1 className="text-[2rem] leading-tight font-bold text-ink">ফ্ল্যাশকার্ড রিভিশন</h1>
      <p className="mt-2 text-ink-2">কার্ডে চাপ দিয়ে উল্টান। জানা থাকলে “পারি”, না হলে “আবার দেখব” — অগ্রগতি সেভ থাকে।</p>
      <div className="mt-5 flex flex-wrap gap-1.5" role="tablist" aria-label="লেভেল">
        {levels.map((lv) => (
          <Link
            key={lv.num}
            to={`/flashcards/${lv.num}`}
            role="tab"
            aria-selected={String(lv.num) === String(num)}
            className={`press rounded-lg border px-3 py-1.5 text-sm ${String(lv.num) === String(num) ? 'border-accent bg-accent text-accent-ink' : 'border-line bg-surface text-ink-2 hover:border-line-strong'}`}
          >
            L{bn(lv.num)}
          </Link>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
        <button onClick={() => setSeed(Date.now() % 100000)} className="press inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-line bg-surface px-3 hover:bg-surface-2">
          <Shuffle size={14} aria-hidden="true" /> এলোমেলো
        </button>
        <button onClick={() => setOnlyUnknown(!onlyUnknown)} className={`press inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border px-3 ${onlyUnknown ? 'border-accent bg-accent-soft text-accent' : 'border-line bg-surface hover:bg-surface-2'}`}>
          শুধু যেগুলো এখনো পারি না
        </button>
        <span className="ml-auto text-muted">
          জানা: {bn(knownCount)} · কার্ড {bn(cards.length ? Math.min(i, cards.length - 1) + 1 : 0)}/{bn(cards.length)}
        </span>
      </div>

      {!level && <p className="mt-8 text-muted">লোড হচ্ছে...</p>}
      {level && !card && <p className="mt-8 rounded-xl border border-line bg-surface p-6 text-center text-ink-2">{onlyUnknown ? 'সব কার্ড শেখা হয়ে গেছে! চমৎকার।' : 'এই লেভেলে এখনো কার্ড নেই।'}</p>}
      {card && (
        <div className="mt-6">
          <div
            role="button"
            tabIndex={0}
            className="flip-card block w-full cursor-pointer rounded-2xl text-left"
            onClick={() => setFlipped(!flipped)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                setFlipped(!flipped)
              }
            }}
            aria-pressed={flipped}
            aria-label={flipped ? 'প্রশ্ন দেখুন' : 'উত্তর দেখুন'}
          >
            <div className="flip-inner" data-flipped={flipped}>
              <div className="flip-face flex min-h-72 flex-col rounded-2xl border border-line-strong bg-surface p-6">
                <span className="text-xs text-muted">{card.lesson}</span>
                <span className="my-auto py-6 text-xl leading-relaxed font-semibold text-ink">
                  <Inline text={card.front} />
                </span>
                <span className="text-sm text-accent">চাপ দিয়ে উত্তর দেখুন</span>
              </div>
              <div className="flip-face flip-back flex min-h-72 flex-col rounded-2xl border border-accent/40 bg-accent-soft p-6">
                <span className="text-xs text-muted">উত্তর</span>
                <span className="mt-3 text-lg font-semibold text-ink">
                  <Inline text={card.back} />
                </span>
                {card.why && (
                  <span className="mt-3 text-[15px] text-ink-2">
                    <Inline text={card.why} />
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <button onClick={() => go(-1)} disabled={i === 0} className="press inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-lg border border-line bg-surface px-3 disabled:opacity-40" aria-label="আগের কার্ড">
              <ArrowLeft size={16} />
            </button>
            <div className="flex gap-2">
              <button onClick={() => mark(false)} className="press inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg border border-danger/40 bg-danger-soft px-4 font-medium text-danger">
                <RotateCcw size={15} aria-hidden="true" /> আবার দেখব
              </button>
              <button onClick={() => mark(true)} className="press inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg border border-tip/40 bg-tip-soft px-4 font-medium text-tip">
                <Check size={15} aria-hidden="true" /> পারি
              </button>
            </div>
            <button onClick={() => go(1)} disabled={i >= cards.length - 1} className="press inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-lg border border-line bg-surface px-3 disabled:opacity-40" aria-label="পরের কার্ড">
              <ArrowRight size={16} />
            </button>
          </div>
          {known[card.id] !== undefined && (
            <p className="mt-2 text-center text-sm text-muted">
              এই কার্ড আগে চিহ্নিত: {known[card.id] ? <span className="text-tip">পারি</span> : <span className="text-danger">আবার দেখব</span>}
              {known[card.id] === false && <X size={12} className="ml-1 inline" aria-hidden="true" />}
            </p>
          )}
        </div>
      )}
    </div>
  )
}
