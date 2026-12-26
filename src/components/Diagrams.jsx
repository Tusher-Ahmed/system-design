import { useEffect, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowRight,
  Boxes,
  Cloud,
  Cpu,
  Database,
  Globe,
  HardDrive,
  Layers,
  ListOrdered,
  Monitor,
  Network,
  Pause,
  Play,
  RotateCcw,
  Search,
  Server,
  Shield,
  Smartphone,
  Zap,
} from 'lucide-react'
import { Inline } from './Inline.jsx'

const KIND = {
  client: { icon: Smartphone, cls: 'border-line-strong bg-surface' },
  web: { icon: Monitor, cls: 'border-line-strong bg-surface' },
  dns: { icon: Globe, cls: 'border-info/40 bg-info-soft' },
  cdn: { icon: Cloud, cls: 'border-info/40 bg-info-soft' },
  lb: { icon: Network, cls: 'border-accent/40 bg-accent-soft' },
  gateway: { icon: Shield, cls: 'border-accent/40 bg-accent-soft' },
  service: { icon: Server, cls: 'border-line-strong bg-surface-2' },
  worker: { icon: Cpu, cls: 'border-line-strong bg-surface-2' },
  cache: { icon: Zap, cls: 'border-warn/40 bg-warn-soft' },
  queue: { icon: ListOrdered, cls: 'border-real/40 bg-real-soft' },
  db: { icon: Database, cls: 'border-tip/40 bg-tip-soft' },
  storage: { icon: HardDrive, cls: 'border-tip/40 bg-tip-soft' },
  search: { icon: Search, cls: 'border-info/40 bg-info-soft' },
  group: { icon: Boxes, cls: 'border-line-strong bg-surface-2' },
  other: { icon: Layers, cls: 'border-line-strong bg-surface' },
}

const STEP_MS = 850

function useStepper(count) {
  const [step, setStep] = useState(-1)
  const [playing, setPlaying] = useState(false)
  const timer = useRef(null)

  useEffect(() => {
    if (!playing) return
    timer.current = setInterval(() => {
      setStep((s) => {
        if (s >= count - 1) {
          setPlaying(false)
          return s
        }
        return s + 1
      })
    }, STEP_MS)
    return () => clearInterval(timer.current)
  }, [playing, count])

  const toggle = () => {
    if (playing) return setPlaying(false)
    if (step >= count - 1) setStep(0)
    else if (step < 0) setStep(0)
    setPlaying(true)
  }
  const reset = () => {
    setPlaying(false)
    setStep(-1)
  }
  const stateOf = (i) => (step < 0 ? undefined : i === step ? 'active' : i < step ? 'done' : 'idle')
  const arrowState = (i) => (step < 0 ? undefined : i < step ? 'active' : undefined)
  return { step, playing, toggle, reset, stateOf, arrowState, setStep, setPlaying }
}

function Controls({ stepper, count }) {
  const { step, playing, toggle, reset, setStep, setPlaying } = stepper
  if (count < 2) return null
  return (
    <div className="mb-3 flex flex-wrap items-center gap-2">
      <button onClick={toggle} className="press inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-accent/40 bg-accent-soft px-3 text-sm font-medium text-accent hover:border-accent">
        {playing ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
        {playing ? 'থামান' : step >= count - 1 ? 'আবার দেখুন' : step >= 0 ? 'চালিয়ে যান' : 'ধাপে ধাপে দেখুন'}
      </button>
      {step >= 0 && (
        <>
          <button
            onClick={() => {
              setPlaying(false)
              setStep((s) => Math.max(0, s - 1))
            }}
            className="press min-h-9 cursor-pointer rounded-lg border border-line px-2.5 text-sm text-ink-2 hover:bg-surface-2"
            aria-label="আগের ধাপ"
          >
            ‹
          </button>
          <button
            onClick={() => {
              setPlaying(false)
              setStep((s) => Math.min(count - 1, s + 1))
            }}
            className="press min-h-9 cursor-pointer rounded-lg border border-line px-2.5 text-sm text-ink-2 hover:bg-surface-2"
            aria-label="পরের ধাপ"
          >
            ›
          </button>
          <button onClick={reset} className="press inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-lg px-2 text-sm text-muted hover:text-ink" aria-label="রিসেট">
            <RotateCcw size={13} aria-hidden="true" />
          </button>
          <span className="text-xs text-muted tabular-nums" aria-live="polite">
            ধাপ {step + 1}/{count}
          </span>
        </>
      )}
    </div>
  )
}

function Node({ node, state }) {
  const n = typeof node === 'string' ? { label: node } : node
  const k = KIND[n.kind] || KIND.other
  const Icon = k.icon
  return (
    <div data-state={state} className={`diagram-node flex min-w-0 items-start gap-2 rounded-lg border px-3 py-2 ${k.cls}`}>
      <Icon size={16} className="mt-1 shrink-0 text-ink-2" aria-hidden="true" />
      <div className="min-w-0">
        <div className="text-[15px] leading-snug font-semibold text-ink">
          <Inline text={n.label} />
        </div>
        {n.sub && (
          <div className="text-[13px] leading-snug text-muted">
            <Inline text={n.sub} />
          </div>
        )}
      </div>
    </div>
  )
}

function Caption({ text }) {
  if (!text) return null
  return (
    <figcaption className="mt-3 text-center text-sm text-muted">
      <Inline text={text} />
    </figcaption>
  )
}

export function Flow({ steps = [], caption }) {
  const st = useStepper(steps.length)
  return (
    <figure className="my-6 rounded-xl border border-line bg-surface p-4">
      <Controls stepper={st} count={steps.length} />
      <ol className="flex flex-col items-stretch gap-2 md:flex-row md:flex-wrap md:items-center">
        {steps.map((s, i) => (
          <li key={i} className="flex flex-col items-center gap-2 md:flex-row">
            <Node node={s} state={st.stateOf(i)} />
            {i < steps.length - 1 && (
              <>
                <ArrowDown size={16} data-dir="down" data-state={st.arrowState(i)} className="diagram-arrow text-muted md:hidden" aria-hidden="true" />
                <ArrowRight size={16} data-dir="right" data-state={st.arrowState(i)} className="diagram-arrow hidden text-muted md:block" aria-hidden="true" />
              </>
            )}
          </li>
        ))}
      </ol>
      <Caption text={caption} />
    </figure>
  )
}

export function Arch({ tiers = [], caption }) {
  const st = useStepper(tiers.length)
  return (
    <figure className="my-6 rounded-xl border border-line bg-surface p-4">
      <Controls stepper={st} count={tiers.length} />
      <div className="flex flex-col items-center gap-2">
        {tiers.map((tier, i) => {
          const row = Array.isArray(tier) ? tier : tier.nodes || []
          const label = Array.isArray(tier) ? null : tier.label
          return (
            <div key={i} className="flex w-full flex-col items-center gap-2">
              {label && <div className="text-xs font-medium tracking-wide text-muted">{label}</div>}
              <div className="flex w-full flex-wrap justify-center gap-2">
                {row.map((n, j) => (
                  <div key={j} className="max-w-full min-w-[8.5rem] flex-1 sm:flex-none">
                    <Node node={n} state={st.stateOf(i)} />
                  </div>
                ))}
              </div>
              {i < tiers.length - 1 && <ArrowDown size={18} data-dir="down" data-state={st.arrowState(i)} className="diagram-arrow text-muted" aria-hidden="true" />}
            </div>
          )
        })}
      </div>
      <Caption text={caption} />
    </figure>
  )
}
