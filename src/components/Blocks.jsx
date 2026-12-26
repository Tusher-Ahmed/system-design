import { useState } from 'react'
import { AlertTriangle, Calculator, Check, ChevronDown, Copy, Database, Info, Lightbulb, Building2, Sparkles, ThumbsDown, ThumbsUp, X } from 'lucide-react'
import { Inline, Paras } from './Inline.jsx'
import { Arch, Flow } from './Diagrams.jsx'
import { Sim } from '../sims/index.jsx'
import { When, Decide, Incident, Solved, DeepBox } from './Interactive.jsx'

const slug = (s) =>
  String(s)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '')

export const headingId = slug

const NOTE = {
  info: { icon: Info, label: 'জেনে রাখুন', cls: 'border-info/30 bg-info-soft', ic: 'text-info' },
  tip: { icon: Lightbulb, label: 'টিপস', cls: 'border-tip/30 bg-tip-soft', ic: 'text-tip' },
  warn: { icon: AlertTriangle, label: 'সাবধান', cls: 'border-warn/30 bg-warn-soft', ic: 'text-warn' },
  real: { icon: Building2, label: 'বাস্তবে যেভাবে হয়', cls: 'border-real/30 bg-real-soft', ic: 'text-real' },
  analogy: { icon: Sparkles, label: 'সহজ উপমা', cls: 'border-accent/30 bg-accent-soft', ic: 'text-accent' },
}

function Note({ kind = 'info', title, text }) {
  const n = NOTE[kind] || NOTE.info
  const Icon = n.icon
  return (
    <aside className={`my-6 rounded-xl border px-4 py-3 ${n.cls}`}>
      <div className={`mb-1 flex items-center gap-2 text-sm font-semibold ${n.ic}`}>
        <Icon size={16} aria-hidden="true" />
        <span>{title || n.label}</span>
      </div>
      <div className="space-y-2 text-[16px] text-ink-2">
        <Paras text={text} />
      </div>
    </aside>
  )
}

function Table({ head = [], rows = [], caption }) {
  return (
    <figure className="my-6">
      <div className="scrollbar-thin overflow-x-auto rounded-xl border border-line">
        <table className="w-full border-collapse text-left text-[15px]">
          <thead className="bg-surface-2">
            <tr>
              {head.map((h, i) => (
                <th key={i} scope="col" className="border-b border-line px-3 py-2 font-semibold whitespace-nowrap text-ink">
                  <Inline text={h} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-surface">
            {rows.map((r, i) => (
              <tr key={i} className="border-b border-line last:border-0">
                {r.map((c, j) => (
                  <td key={j} className={`px-3 py-2 align-top text-ink-2 ${j === 0 ? 'font-medium text-ink' : ''}`}>
                    <Inline text={c} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {caption && (
        <figcaption className="mt-2 text-sm text-muted">
          <Inline text={caption} />
        </figcaption>
      )}
    </figure>
  )
}

function Code({ lang, code }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 1400)
    } catch {
      /* clipboard blocked */
    }
  }
  return (
    <div className="group relative my-6 overflow-hidden rounded-xl border border-line bg-code">
      <div className="flex items-center justify-between border-b border-line px-3 py-1.5 text-xs text-muted">
        <span className="mono">{lang || 'text'}</span>
        <button onClick={copy} className="press flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 hover:bg-surface-2" aria-label="কোড কপি করুন">
          {copied ? <Check size={13} /> : <Copy size={13} />}
          {copied ? 'কপি হয়েছে' : 'কপি'}
        </button>
      </div>
      <pre className="scrollbar-thin overflow-x-auto p-4 text-[13.5px] leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  )
}

function Compare({ items = [] }) {
  return (
    <div className={`my-6 grid gap-3 ${items.length > 2 ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}>
      {items.map((it, i) => (
        <div key={i} className="rounded-xl border border-line bg-surface p-4">
          <h4 className="mb-2 text-base font-semibold text-ink">
            <Inline text={it.title} />
          </h4>
          {it.text && (
            <p className="mb-2 text-[15px] text-ink-2">
              <Inline text={it.text} />
            </p>
          )}
          <ul className="space-y-1.5 text-[15px]">
            {(it.pros || []).map((p, j) => (
              <li key={'p' + j} className="flex gap-2 text-ink-2">
                <ThumbsUp size={14} className="mt-1.5 shrink-0 text-tip" aria-label="সুবিধা" />
                <span>
                  <Inline text={p} />
                </span>
              </li>
            ))}
            {(it.cons || []).map((p, j) => (
              <li key={'c' + j} className="flex gap-2 text-ink-2">
                <ThumbsDown size={14} className="mt-1.5 shrink-0 text-danger" aria-label="অসুবিধা" />
                <span>
                  <Inline text={p} />
                </span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}

function Steps({ items = [] }) {
  return (
    <ol className="my-6 space-y-0">
      {items.map((s, i) => (
        <li key={i} className="relative flex gap-4 pb-5 last:pb-0">
          {i < items.length - 1 && <span className="absolute top-8 left-[15px] h-[calc(100%-2rem)] w-px bg-line-strong" aria-hidden="true" />}
          <span className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-accent/40 bg-accent-soft text-sm font-semibold text-accent">
            {i + 1}
          </span>
          <div className="min-w-0 pt-0.5">
            {s.title && (
              <div className="font-semibold text-ink">
                <Inline text={s.title} />
              </div>
            )}
            <div className="space-y-2 text-ink-2">
              <Paras text={s.text} />
            </div>
          </div>
        </li>
      ))}
    </ol>
  )
}

function Scenario({ title, intro, data, steps, result }) {
  return (
    <section className="my-8 rounded-2xl border border-line-strong bg-surface">
      <header className="flex items-center gap-2 border-b border-line px-4 py-3">
        <Database size={16} className="text-accent" aria-hidden="true" />
        <span className="text-sm font-semibold text-accent">উদাহরণ ডেটা দিয়ে পরিস্থিতি</span>
      </header>
      <div className="px-4 pt-3 pb-4">
        {title && (
          <h4 className="mb-2 text-lg font-semibold text-ink">
            <Inline text={title} />
          </h4>
        )}
        <div className="space-y-2 text-ink-2">
          <Paras text={intro} />
        </div>
        {data && <Table head={data.head} rows={data.rows} caption={data.caption} />}
        {steps && steps.length > 0 && (
          <ol className="mt-4 list-decimal space-y-2 pl-6 text-ink-2 marker:font-semibold marker:text-accent">
            {steps.map((s, i) => (
              <li key={i}>
                <Inline text={s} />
              </li>
            ))}
          </ol>
        )}
        {result && (
          <div className="mt-4 rounded-lg border border-accent/30 bg-accent-soft px-3 py-2 text-[15px] text-ink">
            <span className="font-semibold">ফলাফল: </span>
            <Inline text={result} />
          </div>
        )}
      </div>
    </section>
  )
}

function Calc({ title, rows = [], note }) {
  return (
    <section className="my-6 rounded-xl border border-line bg-surface">
      <header className="flex items-center gap-2 border-b border-line px-4 py-2.5">
        <Calculator size={16} className="text-accent" aria-hidden="true" />
        <span className="text-sm font-semibold text-ink">{title || 'হিসাব'}</span>
      </header>
      <dl className="divide-y divide-line">
        {rows.map((r, i) => (
          <div key={i} className="grid gap-1 px-4 py-2.5 sm:grid-cols-[1fr_auto] sm:gap-4">
            <dt className="text-[15px] text-ink-2">
              <span className="font-medium text-ink">
                <Inline text={r.label} />
              </span>
              {r.expr && <div className="mono mt-0.5 text-[13px] break-words text-muted">{r.expr}</div>}
            </dt>
            <dd className="mono text-[15px] font-medium text-accent sm:text-right">
              <Inline text={r.value} />
            </dd>
          </div>
        ))}
      </dl>
      {note && (
        <p className="border-t border-line px-4 py-2.5 text-sm text-muted">
          <Inline text={note} />
        </p>
      )}
    </section>
  )
}

function QA({ items = [] }) {
  return (
    <div className="my-6 divide-y divide-line rounded-xl border border-line bg-surface">
      {items.map((it, i) => (
        <details key={i} className="group">
          <summary className="flex cursor-pointer list-none items-start justify-between gap-3 px-4 py-3 font-medium text-ink hover:bg-surface-2 [&::-webkit-details-marker]:hidden">
            <span>
              <Inline text={it.q} />
            </span>
            <ChevronDown size={18} className="mt-1 shrink-0 text-muted transition-transform duration-200 group-open:rotate-180" aria-hidden="true" />
          </summary>
          <div className="space-y-2 px-4 pb-4 text-ink-2">
            <Paras text={it.a} />
          </div>
        </details>
      ))}
    </div>
  )
}

function List({ items = [], ordered }) {
  const Tag = ordered ? 'ol' : 'ul'
  return (
    <Tag className={`my-4 space-y-1.5 pl-6 text-ink-2 ${ordered ? 'list-decimal marker:text-muted' : 'list-disc marker:text-accent'}`}>
      {items.map((it, i) => (
        <li key={i} className="pl-1">
          <Inline text={it} />
        </li>
      ))}
    </Tag>
  )
}

function DoDont({ dos = [], donts = [] }) {
  return (
    <div className="my-6 grid gap-3 md:grid-cols-2">
      <div className="rounded-xl border border-tip/30 bg-tip-soft p-4">
        <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-tip">
          <Check size={16} aria-hidden="true" /> করবেন
        </div>
        <ul className="space-y-1.5 text-[15px] text-ink-2">
          {dos.map((d, i) => (
            <li key={i}>
              <Inline text={d} />
            </li>
          ))}
        </ul>
      </div>
      <div className="rounded-xl border border-danger/30 bg-danger-soft p-4">
        <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-danger">
          <X size={16} aria-hidden="true" /> করবেন না
        </div>
        <ul className="space-y-1.5 text-[15px] text-ink-2">
          {donts.map((d, i) => (
            <li key={i}>
              <Inline text={d} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

export function Block({ b }) {
  switch (b.t) {
    case 'h':
      return (
        <h2 id={headingId(b.text)} className="mt-12 mb-3 scroll-mt-24 text-[1.6rem] leading-tight font-bold text-ink">
          <Inline text={b.text} />
        </h2>
      )
    case 'h3':
      return (
        <h3 className="mt-8 mb-2 text-xl font-semibold text-ink">
          <Inline text={b.text} />
        </h3>
      )
    case 'p':
      return (
        <div className="my-3 space-y-3 text-ink-2">
          <Paras text={b.text} />
        </div>
      )
    case 'list':
      return <List items={b.items} ordered={b.ordered} />
    case 'note':
      return <Note {...b} />
    case 'table':
      return <Table {...b} />
    case 'code':
      return <Code {...b} />
    case 'flow':
      return <Flow {...b} />
    case 'arch':
      return <Arch {...b} />
    case 'compare':
      return <Compare {...b} />
    case 'steps':
      return <Steps {...b} />
    case 'scenario':
      return <Scenario {...b} />
    case 'calc':
      return <Calc {...b} />
    case 'qa':
      return <QA {...b} />
    case 'dodont':
      return <DoDont {...b} />
    case 'sim':
      return <Sim name={b.name} />
    case 'when':
      return <When {...b} />
    case 'decide':
      return <Decide {...b} />
    case 'incident':
      return <Incident {...b} />
    case 'solved':
      return <Solved {...b} />
    case 'deep':
      return (
        <DeepBox title={b.title}>
          <Blocks blocks={b.blocks} />
        </DeepBox>
      )
    default:
      return null
  }
}

export function Blocks({ blocks = [] }) {
  return blocks.map((b, i) => <Block key={i} b={b} />)
}
