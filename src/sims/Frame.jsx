import { FlaskConical } from 'lucide-react'

export function Frame({ title, hint, children }) {
  return (
    <section className="my-8 overflow-hidden rounded-2xl border border-accent/40 bg-surface">
      <header className="flex flex-wrap items-center gap-2 border-b border-line bg-accent-soft px-4 py-2.5">
        <FlaskConical size={16} className="text-accent" aria-hidden="true" />
        <span className="text-sm font-semibold text-accent">হাতে-কলমে সিমুলেটর</span>
        <span className="text-sm font-semibold text-ink">· {title}</span>
      </header>
      <div className="p-4">
        {hint && <p className="mb-4 text-[15px] text-ink-2">{hint}</p>}
        {children}
      </div>
    </section>
  )
}

export function Btn({ children, onClick, active, disabled, className = '' }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`press inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50 ${
        active ? 'border-accent bg-accent text-accent-ink' : 'border-line-strong bg-surface text-ink hover:bg-surface-2'
      } ${className}`}
    >
      {children}
    </button>
  )
}

export function Slider({ label, value, min, max, step = 1, onChange, format = (v) => v }) {
  return (
    <label className="block">
      <span className="flex justify-between text-sm text-ink-2">
        <span>{label}</span>
        <span className="mono font-medium text-ink">{format(value)}</span>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="mt-1 w-full accent-[var(--accent)]" />
    </label>
  )
}

export function Stat({ label, value, tone }) {
  const c = tone === 'good' ? 'text-tip' : tone === 'bad' ? 'text-danger' : tone === 'warn' ? 'text-warn' : 'text-ink'
  return (
    <div className="rounded-lg border border-line bg-surface-2 px-3 py-2">
      <div className="text-xs text-muted">{label}</div>
      <div className={`mono text-lg font-semibold tabular-nums ${c}`}>{value}</div>
    </div>
  )
}
