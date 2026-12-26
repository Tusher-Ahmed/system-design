import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CornerDownLeft, Search } from 'lucide-react'
import { loadSearchIndex } from '../content/index.js'
import { bn } from '../lib/theme.js'

export function SearchDialog({ open, onClose }) {
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)
  const [searchIndex, setSearchIndex] = useState(null)
  const inputRef = useRef(null)
  const navigate = useNavigate()

  useEffect(() => {
    if (open && !searchIndex) loadSearchIndex().then(setSearchIndex)
  }, [open, searchIndex])

  useEffect(() => {
    if (open) {
      setQ('')
      setActive(0)
      setTimeout(() => inputRef.current?.focus(), 0)
    }
  }, [open])

  const results = useMemo(() => {
    const terms = q.trim().toLowerCase().split(/\s+/).filter(Boolean)
    if (!terms.length || !searchIndex) return []
    return searchIndex
      .map((r) => {
        if (!terms.every((t) => r.haystack.includes(t))) return null
        const t = r.title.toLowerCase()
        const score = terms.reduce((s, term) => s + (t.includes(term) ? 10 : 0) + (r.summary?.toLowerCase().includes(term) ? 3 : 0), 0)
        return { ...r, score }
      })
      .filter(Boolean)
      .sort((a, b) => b.score - a.score)
      .slice(0, 12)
  }, [q, searchIndex])

  if (!open) return null

  const go = (r) => {
    navigate(r.path)
    onClose()
  }

  const onKey = (e) => {
    if (e.key === 'Escape') onClose()
    else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((a) => Math.min(a + 1, results.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => Math.max(a - 1, 0))
    } else if (e.key === 'Enter' && results[active]) go(results[active])
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 px-4 pt-[12vh]" onMouseDown={onClose} role="presentation">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="লেসন খুঁজুন"
        onMouseDown={(e) => e.stopPropagation()}
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl"
      >
        <div className="flex items-center gap-2 border-b border-line px-4">
          <Search size={18} className="text-muted" aria-hidden="true" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => {
              setQ(e.target.value)
              setActive(0)
            }}
            onKeyDown={onKey}
            placeholder="যেমন: cache, sharding, WhatsApp, কাফকা..."
            aria-label="সার্চ"
            className="h-14 w-full bg-transparent text-[16px] text-ink outline-none placeholder:text-muted"
          />
          <kbd className="mono hidden rounded border border-line px-1.5 text-xs text-muted sm:block">Esc</kbd>
        </div>
        <ul className="scrollbar-thin max-h-[55vh] overflow-y-auto p-2" role="listbox">
          {q && !searchIndex && <li className="px-3 py-6 text-center text-muted">সার্চ ইনডেক্স লোড হচ্ছে...</li>}
          {q && searchIndex && results.length === 0 &&<li className="px-3 py-6 text-center text-muted">কিছু পাওয়া যায়নি। অন্য শব্দ (ইংরেজি বা বাংলা) দিয়ে চেষ্টা করুন।</li>}
          {!q && <li className="px-3 py-6 text-center text-sm text-muted">কনসেপ্ট, প্রযুক্তি বা কোম্পানির নাম লিখুন</li>}
          {results.map((r, i) => (
            <li key={r.path} role="option" aria-selected={i === active}>
              <button
                onClick={() => go(r)}
                onMouseMove={() => setActive(i)}
                className={`flex w-full cursor-pointer items-start gap-3 rounded-lg px-3 py-2.5 text-left ${i === active ? 'bg-accent-soft' : ''}`}
              >
                <span className="mt-0.5 shrink-0 rounded border border-line px-1.5 text-xs text-muted">L{bn(r.level)}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium text-ink">{r.title}</span>
                  {r.summary && <span className="line-clamp-1 block text-sm text-muted">{r.summary}</span>}
                </span>
                {i === active && <CornerDownLeft size={14} className="mt-1.5 text-muted" aria-hidden="true" />}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
