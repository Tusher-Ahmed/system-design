import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, CheckCircle2, ChevronDown, Circle, Clock, ListChecks, Microscope, MessagesSquare } from 'lucide-react'
import { findLessonMeta, useLevel } from '../content/index.js'
import { useProgress } from '../lib/progress.jsx'
import { bn } from '../lib/theme.js'
import { Blocks, Block, headingId } from '../components/Blocks.jsx'
import { Inline } from '../components/Inline.jsx'
import { Quiz } from '../components/Quiz.jsx'
import { Collapse } from '../components/Interactive.jsx'

export const STAGE = { basic: 'মৌলিক', intermediate: 'মধ্যম', advanced: 'অ্যাডভান্সড' }

function DeepSection({ blocks, open, setOpen }) {
  return (
    <section id="deep-dive" className="mt-12 scroll-mt-24 rounded-2xl border border-line-strong bg-surface">
      <button onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="deep-body" className="flex w-full cursor-pointer items-start gap-3 rounded-2xl px-5 py-4 text-left hover:bg-surface-2">
        <Microscope size={22} className="mt-1 shrink-0 text-accent" aria-hidden="true" />
        <span className="flex-1">
          <span className="block text-xl font-bold text-ink">গভীরে যাই — অ্যাডভান্সড অংশ</span>
          <span className="block text-[15px] text-ink-2">ভেতরের কার্যপ্রণালী, কখন কোনটা বেছে নেবেন, বাস্তব ঘটনা ও প্রোডাকশন টিউনিং। মূল অংশ বোঝার পর খুলুন।</span>
        </span>
        <ChevronDown size={20} className={`mt-1.5 shrink-0 text-muted transition-transform duration-200 ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      <Collapse open={open} id="deep-body">
        <div className="border-t border-line px-5 pb-6">
          <Blocks blocks={blocks} />
        </div>
      </Collapse>
    </section>
  )
}

export function LessonPage() {
  const { num, lessonId } = useParams()
  const found = findLessonMeta(num, lessonId)
  const level = useLevel(num)
  const full = level?.lessons.find((l) => l.id === lessonId)
  const { done, toggleDone, setLast } = useProgress()
  const [deepOpen, setDeepOpen] = useState(false)
  const key = `${num}/${lessonId}`

  useEffect(() => {
    if (found) setLast(found.lesson.path)
    setDeepOpen(false)
  }, [found?.lesson.path])

  const toc = useMemo(() => {
    const items = (full?.blocks || []).filter((b) => b.t === 'h').map((b) => ({ id: headingId(b.text), text: b.text }))
    if (full?.deep?.length) items.push({ id: 'deep-dive', text: 'গভীরে যাই', deep: true })
    if (full?.interview?.length) items.push({ id: 'interview', text: 'ইন্টারভিউ প্রশ্ন' })
    if (full?.quiz?.length) items.push({ id: 'quiz-title', text: 'কুইজ' })
    return items
  }, [full])

  if (!found) return <div className="p-10 text-center">লেসন পাওয়া যায়নি</div>
  const { lesson, prev, next } = found
  const isDone = !!done[key]

  const jump = (h) => {
    if (h.deep) setDeepOpen(true)
    setTimeout(() => document.getElementById(h.id)?.scrollIntoView({ behavior: 'smooth' }), h.deep ? 60 : 0)
  }

  return (
    <div className="mx-auto flex max-w-6xl gap-10 px-4 pt-8 pb-24 sm:px-6 lg:px-10">
      <article className="max-w-3xl min-w-0 flex-1" key={lesson.path}>
        <nav aria-label="breadcrumb" className="mb-3 text-sm text-muted">
          <Link to={`/level/${lesson.level}`} className="hover:text-ink hover:underline">
            লেভেল {bn(lesson.level)} · {lesson.levelTitle}
          </Link>
        </nav>
        <header className="fade-in">
          <h1 className="text-[1.9rem] leading-tight font-bold text-ink sm:text-[2.2rem]">{lesson.title}</h1>
          {lesson.summary && <p className="mt-2 text-lg text-ink-2">{lesson.summary}</p>}
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
            {lesson.minutes && (
              <span className="flex items-center gap-1">
                <Clock size={14} aria-hidden="true" /> {bn(lesson.minutes)} মিনিট
              </span>
            )}
            {lesson.stage && <span>পর্যায়: {STAGE[lesson.stage] || lesson.stage}</span>}
            {lesson.tags?.length > 0 && <span>{lesson.tags.join(' · ')}</span>}
          </div>
        </header>

        {!full ? (
          <div className="mt-8 space-y-3" aria-busy="true" aria-label="লোড হচ্ছে">
            {[90, 75, 85, 60].map((w, i) => (
              <div key={i} className="h-4 animate-pulse rounded bg-surface-2" style={{ width: `${w}%` }} />
            ))}
          </div>
        ) : (
          <>
            <div className="mt-6">
              <Blocks blocks={full.blocks} />
            </div>

            {full.deep?.length > 0 && <DeepSection blocks={full.deep} open={deepOpen} setOpen={setDeepOpen} />}

            {full.interview?.length > 0 && (
              <section id="interview" className="mt-12 scroll-mt-24">
                <h2 className="mb-1 flex items-center gap-2 text-[1.6rem] font-bold text-ink">
                  <MessagesSquare size={22} className="text-accent" aria-hidden="true" /> ইন্টারভিউ প্রশ্ন
                </h2>
                <p className="text-[15px] text-muted">আগে নিজে উত্তর ভাবুন, তারপর খুলে মিলিয়ে নিন।</p>
                <Block b={{ t: 'qa', items: full.interview }} />
              </section>
            )}

            {full.takeaways?.length > 0 && (
              <section className="mt-12 rounded-2xl border border-accent/30 bg-accent-soft p-5">
                <h2 className="mb-3 flex items-center gap-2 text-xl font-bold text-ink">
                  <ListChecks size={20} className="text-accent" aria-hidden="true" /> মূল কথা
                </h2>
                <ul className="space-y-2 text-ink-2">
                  {full.takeaways.map((t, i) => (
                    <li key={i} className="flex gap-2">
                      <CheckCircle2 size={16} className="mt-1.5 shrink-0 text-accent" aria-hidden="true" />
                      <span>
                        <Inline text={t} />
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <Quiz key={lesson.path} id={key} questions={full.quiz} />
          </>
        )}

        <div className="mt-10 flex justify-center">
          <button
            onClick={() => toggleDone(key)}
            className={`press inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-5 py-2.5 font-semibold ${
              isDone ? 'border-tip/40 bg-tip-soft text-tip' : 'border-line-strong bg-surface text-ink hover:bg-surface-2'
            }`}
          >
            {isDone ? <CheckCircle2 size={18} /> : <Circle size={18} />}
            {isDone ? 'সম্পন্ন হয়েছে' : 'লেসনটি সম্পন্ন হিসেবে চিহ্নিত করুন'}
          </button>
        </div>

        <nav className="mt-10 grid gap-3 border-t border-line pt-6 sm:grid-cols-2" aria-label="লেসন নেভিগেশন">
          {prev ? (
            <Link to={prev.path} className="press group rounded-xl border border-line bg-surface p-4 hover:border-line-strong">
              <span className="flex items-center gap-1 text-sm text-muted">
                <ArrowLeft size={14} aria-hidden="true" /> আগের লেসন
              </span>
              <span className="mt-1 block font-semibold text-ink">{prev.title}</span>
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link to={next.path} className="press group rounded-xl border border-line bg-surface p-4 text-right hover:border-line-strong" onClick={() => !isDone && toggleDone(key)}>
              <span className="flex items-center justify-end gap-1 text-sm text-muted">
                পরের লেসন <ArrowRight size={14} aria-hidden="true" />
              </span>
              <span className="mt-1 block font-semibold text-ink">{next.title}</span>
              {next.level !== lesson.level && <span className="mt-0.5 block text-xs text-accent">লেভেল {bn(next.level)} শুরু</span>}
            </Link>
          )}
        </nav>
      </article>

      {toc.length > 2 && (
        <aside className="sticky top-20 hidden h-fit max-h-[calc(100vh-6rem)] w-56 shrink-0 overflow-y-auto xl:block">
          <div className="mb-2 text-sm font-semibold text-ink">এই লেসনে</div>
          <ul className="space-y-1 border-l border-line text-[14px]">
            {toc.map((h) => (
              <li key={h.id}>
                <a
                  href={`#${h.id}`}
                  onClick={(e) => {
                    e.preventDefault()
                    jump(h)
                  }}
                  className={`-ml-px block border-l border-transparent py-0.5 pl-3 leading-snug hover:border-line-strong hover:text-ink ${h.deep ? 'font-medium text-accent' : 'text-muted'}`}
                >
                  {h.text}
                </a>
              </li>
            ))}
          </ul>
        </aside>
      )}
    </div>
  )
}
