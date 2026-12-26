import { Link, useParams } from 'react-router-dom'
import { CheckCircle2, Circle, Clock } from 'lucide-react'
import { levels } from '../content/index.js'
import { useProgress } from '../lib/progress.jsx'
import { bn } from '../lib/theme.js'
import { Paras } from '../components/Inline.jsx'
import { STAGE } from './LessonPage.jsx'

export function LevelPage() {
  const { num } = useParams()
  const lv = levels.find((l) => l.num === Number(num))
  const { done } = useProgress()
  if (!lv) return <div className="p-10 text-center">লেভেল পাওয়া যায়নি</div>
  const minutes = lv.lessons.reduce((s, l) => s + (l.minutes || 0), 0)

  return (
    <div className="mx-auto max-w-3xl px-4 pt-10 pb-20 sm:px-6">
      <div className="fade-in">
        <div className="text-sm font-semibold text-accent">লেভেল {bn(lv.num)}</div>
        <h1 className="mt-1 text-[2rem] leading-tight font-bold text-ink">{lv.title}</h1>
        <p className="mt-2 text-lg text-ink-2">{lv.tagline}</p>
        <div className="mt-5 space-y-3 text-ink-2">
          <Paras text={lv.intro} />
        </div>
        {lv.outcomes?.length > 0 && (
          <div className="mt-6 rounded-xl border border-line bg-surface p-4">
            <div className="mb-2 font-semibold text-ink">এই লেভেল শেষে আপনি পারবেন</div>
            <ul className="list-disc space-y-1 pl-5 text-ink-2 marker:text-accent">
              {lv.outcomes.map((o, i) => (
                <li key={i}>{o}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="mt-8 mb-3 flex items-baseline justify-between">
        <h2 className="text-xl font-bold text-ink">লেসনসমূহ</h2>
        <span className="text-sm text-muted">
          {bn(lv.lessons.length)}টি লেসন · ~{bn(minutes)} মিনিট
        </span>
      </div>
      <ol className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
        {lv.lessons.map((ls, i) => {
          const isDone = done[`${lv.num}/${ls.id}`]
          return (
            <li key={ls.id}>
              <Link to={`/level/${lv.num}/${ls.id}`} className="flex items-start gap-3 px-4 py-3.5 hover:bg-surface-2">
                {isDone ? <CheckCircle2 size={18} className="mt-1 shrink-0 text-tip" aria-label="সম্পন্ন" /> : <Circle size={18} className="mt-1 shrink-0 text-line-strong" aria-hidden="true" />}
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-ink">
                    <span className="mr-1.5 text-muted">
                      {bn(lv.num)}.{bn(i + 1)}
                    </span>
                    {ls.title}
                  </div>
                  {ls.summary && <div className="text-[15px] text-ink-2">{ls.summary}</div>}
                  {(ls.stage || ls.hasDeep) && (
                    <div className="mt-0.5 text-xs text-muted">
                      {ls.stage && <span>{STAGE[ls.stage]}</span>}
                      {ls.stage && ls.hasDeep && ' · '}
                      {ls.hasDeep && <span className="text-accent">অ্যাডভান্সড অংশসহ</span>}
                    </div>
                  )}
                </div>
                {ls.minutes && (
                  <span className="mt-1 flex shrink-0 items-center gap-1 text-xs text-muted">
                    <Clock size={12} aria-hidden="true" />
                    {bn(ls.minutes)} মি.
                  </span>
                )}
              </Link>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
