import { useId, useState } from 'react'
import { Check, ChevronDown, CircleHelp, Flame, Microscope, Target, X } from 'lucide-react'
import { Inline, Paras } from './Inline.jsx'

export function Collapse({ open, children, id }) {
  return (
    <div id={id} className="collapse-grid" data-open={open} inert={!open}>
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  )
}

function WhenItem({ item, tone }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const good = tone === 'use'
  return (
    <li className={`rounded-lg border ${good ? 'border-tip/30 bg-surface' : 'border-danger/30 bg-surface'}`}>
      <button
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls={id}
        className="flex w-full cursor-pointer items-start gap-2 px-3 py-2.5 text-left text-[15px] text-ink"
      >
        {good ? <Check size={16} className="mt-1 shrink-0 text-tip" aria-hidden="true" /> : <X size={16} className="mt-1 shrink-0 text-danger" aria-hidden="true" />}
        <span className="flex-1">
          <Inline text={item.s} />
        </span>
        {item.why && <ChevronDown size={16} className={`mt-1 shrink-0 text-muted transition-transform duration-200 ${open ? 'rotate-180' : ''}`} aria-hidden="true" />}
      </button>
      {item.why && (
        <Collapse open={open} id={id}>
          <div className="px-3 pb-3 pl-9 text-[14.5px] text-ink-2">
            <span className="font-semibold text-ink">কেন: </span>
            <Inline text={item.why} />
          </div>
        </Collapse>
      )}
    </li>
  )
}

export function When({ title, use = [], avoid = [] }) {
  return (
    <section className="my-8 rounded-2xl border border-line-strong bg-surface-2 p-4">
      <h4 className="mb-1 flex items-center gap-2 font-semibold text-ink">
        <Target size={17} className="text-accent" aria-hidden="true" />
        {title || 'কোন পরিস্থিতিতে ব্যবহার করবেন'}
      </h4>
      <p className="mb-3 text-sm text-muted">যেকোনো পরিস্থিতিতে ক্লিক করে কারণ দেখুন</p>
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <div className="mb-2 text-sm font-semibold text-tip">ব্যবহার করুন যখন...</div>
          <ul className="space-y-2">
            {use.map((it, i) => (
              <WhenItem key={i} item={it} tone="use" />
            ))}
          </ul>
        </div>
        <div>
          <div className="mb-2 text-sm font-semibold text-danger">এড়িয়ে চলুন যখন...</div>
          <ul className="space-y-2">
            {avoid.map((it, i) => (
              <WhenItem key={i} item={it} tone="avoid" />
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

export function Decide({ title, situation, options = [] }) {
  const [tried, setTried] = useState([])
  const solved = tried.some((i) => options[i]?.ok)
  const pick = (i) => setTried((t) => (t.includes(i) ? t : [...t, i]))
  return (
    <section className="my-8 rounded-2xl border border-info/30 bg-info-soft p-4">
      <h4 className="mb-2 flex items-center gap-2 font-semibold text-info">
        <CircleHelp size={17} aria-hidden="true" />
        {title || 'আপনি হলে কী করতেন?'}
      </h4>
      <div className="mb-3 space-y-2 text-ink">
        <Paras text={situation} />
      </div>
      <div className="grid gap-2">
        {options.map((o, i) => {
          const done = tried.includes(i)
          const show = done || solved
          const cls = !show ? 'border-line bg-surface hover:border-line-strong' : o.ok ? 'border-tip/50 bg-tip-soft' : done ? 'border-danger/40 bg-danger-soft' : 'border-line bg-surface opacity-80'
          return (
            <div key={i} className={`rounded-lg border transition-colors duration-200 ${cls}`}>
              <button onClick={() => pick(i)} disabled={solved} className={`press flex min-h-11 w-full items-start gap-2 px-3 py-2 text-left text-[15px] text-ink ${solved ? 'cursor-default' : 'cursor-pointer'}`}>
                <span className="mt-1 shrink-0">
                  {show && o.ok ? <Check size={15} className="text-tip" aria-label="সঠিক" /> : done ? <X size={15} className="text-danger" aria-label="ভুল" /> : <span className="block h-[15px] w-[15px] rounded-full border border-line-strong" />}
                </span>
                <span className="font-medium">
                  <Inline text={o.label} />
                </span>
              </button>
              <Collapse open={show && !!o.why}>
                <p className="px-3 pb-2.5 pl-9 text-[14.5px] text-ink-2">
                  <Inline text={o.why} />
                </p>
              </Collapse>
            </div>
          )
        })}
      </div>
      {!solved && tried.length > 0 && <p className="mt-2 text-sm text-ink-2" aria-live="polite">আরেকবার ভাবুন — অন্য অপশন চেষ্টা করুন।</p>}
    </section>
  )
}

export function Incident({ company, year, title, what, why, lessons = [] }) {
  return (
    <article className="my-6 overflow-hidden rounded-xl border border-danger/30 bg-surface">
      <header className="flex flex-wrap items-center gap-x-2 gap-y-0.5 border-b border-line bg-danger-soft px-4 py-2.5">
        <Flame size={16} className="text-danger" aria-hidden="true" />
        <span className="text-sm font-semibold text-danger">বাস্তব ঘটনা</span>
        <span className="text-sm text-ink">
          · {company}
          {year ? `, ${year}` : ''}
        </span>
      </header>
      <div className="space-y-2 px-4 py-3 text-[15.5px] text-ink-2">
        {title && (
          <h4 className="text-base font-semibold text-ink">
            <Inline text={title} />
          </h4>
        )}
        {what && (
          <div>
            <span className="font-semibold text-ink">কী হয়েছিল: </span>
            <Inline text={what} />
          </div>
        )}
        {why && (
          <div>
            <span className="font-semibold text-ink">কেন: </span>
            <Inline text={why} />
          </div>
        )}
        {lessons.length > 0 && (
          <div>
            <span className="font-semibold text-ink">শিক্ষা:</span>
            <ul className="mt-1 list-disc space-y-1 pl-5 marker:text-danger">
              {lessons.map((l, i) => (
                <li key={i}>
                  <Inline text={l} />
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </article>
  )
}

export function Solved({ company, year, title, problem, impact, solution, result, concepts = [] }) {
  const rows = [
    ['সমস্যা', problem, 'text-danger'],
    ['প্রভাব', impact, 'text-warn'],
    ['সমাধান', solution, 'text-accent'],
    ['ফলাফল', result, 'text-tip'],
  ].filter((r) => r[1])
  return (
    <article className="my-6 overflow-hidden rounded-xl border border-accent/40 bg-surface">
      <header className="border-b border-line bg-accent-soft px-4 py-2.5">
        <div className="text-sm font-semibold text-accent">
          বাস্তব সমস্যা ও সমাধান · {company}
          {year ? `, ${year}` : ''}
        </div>
        {title && (
          <h4 className="mt-0.5 text-base leading-snug font-semibold text-ink">
            <Inline text={title} />
          </h4>
        )}
      </header>
      <ol className="relative px-4 py-3">
        {rows.map(([label, text, c], i) => (
          <li key={label} className="relative grid grid-cols-[1.25rem_1fr] gap-3 pb-3 last:pb-0">
            {i < rows.length - 1 && <span className="absolute top-5 left-[9px] h-[calc(100%-1rem)] w-px bg-line-strong" aria-hidden="true" />}
            <span className="relative z-10 mt-1.5 h-[18px] w-[18px] rounded-full border-2 border-current bg-surface" style={{ color: `var(--${c.replace('text-', '')})` }} aria-hidden="true" />
            <div className="text-[15.5px] text-ink-2">
              <span className={`font-semibold ${c}`}>{label}: </span>
              <Paras text={text} />
            </div>
          </li>
        ))}
      </ol>
      {concepts.length > 0 && (
        <footer className="border-t border-line px-4 py-2 text-sm text-muted">
          যে কনসেপ্ট কাজে লাগল: <span className="text-ink-2">{concepts.join(' · ')}</span>
        </footer>
      )}
    </article>
  )
}

export function DeepBox({ title, children }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  return (
    <section className="my-6 rounded-xl border border-line-strong bg-surface">
      <button onClick={() => setOpen(!open)} aria-expanded={open} aria-controls={id} className="flex w-full cursor-pointer items-center gap-2 px-4 py-3 text-left hover:bg-surface-2">
        <Microscope size={17} className="shrink-0 text-accent" aria-hidden="true" />
        <span className="flex-1 font-semibold text-ink">
          <Inline text={title || 'আরও গভীরে'} />
        </span>
        <span className="text-xs text-muted">{open ? 'বন্ধ করুন' : 'খুলুন'}</span>
        <ChevronDown size={17} className={`text-muted transition-transform duration-200 ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      <Collapse open={open} id={id}>
        <div className="border-t border-line px-4 pb-2">{children}</div>
      </Collapse>
    </section>
  )
}
