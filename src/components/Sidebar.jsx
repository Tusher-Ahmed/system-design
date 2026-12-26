import { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { BookA, CheckCircle2, ChevronRight, Circle, Home, Layers3 } from 'lucide-react'
import { levels } from '../content/index.js'
import { useProgress } from '../lib/progress.jsx'
import { bn } from '../lib/theme.js'

export function Sidebar({ onNavigate }) {
  const { done } = useProgress()
  const { pathname } = useLocation()
  const activeLevel = Number(pathname.match(/^\/level\/(\d+)/)?.[1] ?? -1)
  const [open, setOpen] = useState(() => new Set([activeLevel]))

  useEffect(() => {
    if (activeLevel >= 0) setOpen((s) => (s.has(activeLevel) ? s : new Set(s).add(activeLevel)))
  }, [activeLevel])

  const toggle = (n) =>
    setOpen((s) => {
      const next = new Set(s)
      next.has(n) ? next.delete(n) : next.add(n)
      return next
    })

  return (
    <nav aria-label="লেসন তালিকা" className="scrollbar-thin h-full overflow-y-auto px-3 pt-4 pb-10">
      <NavLink
        to="/"
        end
        onClick={onNavigate}
        className={({ isActive }) =>
          `press mb-3 flex items-center gap-2 rounded-lg px-3 py-2 text-[15px] ${isActive ? 'bg-accent-soft font-semibold text-accent' : 'text-ink-2 hover:bg-surface-2'}`
        }
      >
        <Home size={16} aria-hidden="true" /> হোম ও রোডম্যাপ
      </NavLink>
      <div className="mb-3 grid grid-cols-2 gap-1.5">
        <NavLink
          to="/glossary"
          onClick={onNavigate}
          className={({ isActive }) => `press flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[14px] ${isActive ? 'border-accent bg-accent-soft text-accent' : 'border-line text-ink-2 hover:bg-surface-2'}`}
        >
          <BookA size={15} aria-hidden="true" /> শব্দকোষ
        </NavLink>
        <NavLink
          to="/flashcards"
          onClick={onNavigate}
          className={({ isActive }) => `press flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[14px] ${isActive ? 'border-accent bg-accent-soft text-accent' : 'border-line text-ink-2 hover:bg-surface-2'}`}
        >
          <Layers3 size={15} aria-hidden="true" /> ফ্ল্যাশকার্ড
        </NavLink>
      </div>

      <ul className="space-y-1">
        {levels.map((lv) => {
          const total = lv.lessons.length
          const doneCount = lv.lessons.filter((l) => done[`${lv.num}/${l.id}`]).length
          const isOpen = open.has(lv.num)
          const pct = total ? Math.round((doneCount / total) * 100) : 0
          return (
            <li key={lv.num}>
              <button
                onClick={() => toggle(lv.num)}
                aria-expanded={isOpen}
                className={`flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left hover:bg-surface-2 ${activeLevel === lv.num ? 'text-ink' : 'text-ink-2'}`}
              >
                <ChevronRight size={15} className={`shrink-0 text-muted transition-transform duration-200 ${isOpen ? 'rotate-90' : ''}`} aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-medium text-muted">লেভেল {bn(lv.num)}</span>
                  <span className="block truncate text-[15px] leading-snug font-semibold">{lv.title}</span>
                </span>
                <span className="shrink-0 text-xs text-muted tabular-nums" title={`${pct}% সম্পন্ন`}>
                  {bn(doneCount)}/{bn(total)}
                </span>
              </button>
              {isOpen && (
                <ul className="mt-0.5 mb-2 ml-[1.15rem] border-l border-line pl-2">
                  <li>
                    <NavLink
                      to={`/level/${lv.num}`}
                      end
                      onClick={onNavigate}
                      className={({ isActive }) =>
                        `block rounded-md px-2.5 py-1.5 text-[14px] ${isActive ? 'bg-accent-soft font-medium text-accent' : 'text-muted hover:bg-surface-2 hover:text-ink'}`
                      }
                    >
                      লেভেলের পরিচিতি
                    </NavLink>
                  </li>
                  {lv.lessons.map((ls) => {
                    const key = `${lv.num}/${ls.id}`
                    return (
                      <li key={ls.id}>
                        <NavLink
                          to={`/level/${lv.num}/${ls.id}`}
                          onClick={onNavigate}
                          className={({ isActive }) =>
                            `flex items-start gap-2 rounded-md px-2.5 py-1.5 text-[14px] leading-snug ${isActive ? 'bg-accent-soft font-medium text-accent' : 'text-ink-2 hover:bg-surface-2 hover:text-ink'}`
                          }
                        >
                          {done[key] ? (
                            <CheckCircle2 size={14} className="mt-[3px] shrink-0 text-tip" aria-label="সম্পন্ন" />
                          ) : (
                            <Circle size={14} className="mt-[3px] shrink-0 text-line-strong" aria-hidden="true" />
                          )}
                          <span>{ls.title}</span>
                        </NavLink>
                      </li>
                    )
                  })}
                </ul>
              )}
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
