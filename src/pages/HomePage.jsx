import { Link } from 'react-router-dom'
import { ArrowRight, PlayCircle } from 'lucide-react'
import { levels, allLessons } from '../content/index.js'
import { useProgress } from '../lib/progress.jsx'
import { bn } from '../lib/theme.js'

const companies = ['Netflix', 'WhatsApp', 'X (Twitter)', 'Instagram', 'Telegram']

export function HomePage() {
  const { done, last, reset } = useProgress()
  const doneCount = Object.keys(done).length
  const firstUndone = allLessons.find((l) => !done[`${l.level}/${l.id}`])
  const resumePath = last || firstUndone?.path || allLessons[0]?.path
  const totalMinutes = allLessons.reduce((s, l) => s + (l.minutes || 0), 0)

  return (
    <div className="mx-auto max-w-5xl px-4 pt-10 pb-20 sm:px-6 lg:px-10">
      <section className="fade-in max-w-3xl">
        <h1 className="text-[2.1rem] leading-[1.25] font-bold text-ink sm:text-[2.6rem]">শূন্য থেকে সিস্টেম ডিজাইন, বাংলায়, ধাপে ধাপে</h1>
        <p className="mt-4 text-lg text-ink-2">
          একটা সার্ভার থেকে শুরু করে কোটি মানুষের অ্যাপ কীভাবে বানানো হয় — প্রতিটি কনসেপ্ট সহজ উপমা, উদাহরণ ডেটা, ডায়াগ্রাম আর হাতে-কলমে সিমুলেটর দিয়ে। শেষে {companies.join(', ')}-এর
          ডিজাইন ভেঙে ভেঙে দেখব, আর জানব প্রতিটি সিদ্ধান্তের পেছনের কারণ।
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link to={resumePath} className="press inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent px-5 py-2.5 font-semibold text-accent-ink hover:opacity-90">
            <PlayCircle size={18} aria-hidden="true" />
            {doneCount ? 'যেখানে থেমেছিলেন, সেখান থেকে' : 'লেভেল ০ থেকে শুরু করুন'}
          </Link>
          <span className="text-sm text-muted">
            {bn(levels.length)}টি লেভেল · {bn(allLessons.length)}টি লেসন · প্রায় {bn(Math.round(totalMinutes / 60))} ঘণ্টা পড়া
          </span>
        </div>
        {doneCount > 0 && (
          <p className="mt-3 text-sm text-muted">
            আপনি {bn(doneCount)}টি লেসন শেষ করেছেন।{' '}
            <button
              onClick={() => {
                if (confirm('সব অগ্রগতি মুছে ফেলবেন?')) reset()
              }}
              className="cursor-pointer underline hover:text-ink"
            >
              অগ্রগতি রিসেট
            </button>
          </p>
        )}
      </section>

      <section className="mt-14">
        <h2 className="mb-1 text-2xl font-bold text-ink">রোডম্যাপ</h2>
        <p className="mb-6 text-ink-2">ক্রম মেনে পড়ুন — প্রতিটি লেভেল আগের লেভেলের উপর দাঁড়িয়ে আছে।</p>
        <ol className="relative space-y-3">
          {levels.map((lv) => {
            const total = lv.lessons.length
            const d = lv.lessons.filter((l) => done[`${lv.num}/${l.id}`]).length
            const pct = total ? (d / total) * 100 : 0
            return (
              <li key={lv.num}>
                <Link
                  to={`/level/${lv.num}`}
                  className="press group grid gap-x-5 gap-y-2 rounded-xl border border-line bg-surface p-4 hover:border-line-strong sm:grid-cols-[5.5rem_1fr_auto] sm:items-center sm:p-5"
                >
                  <div className="text-sm font-semibold text-muted">লেভেল {bn(lv.num)}</div>
                  <div className="min-w-0">
                    <div className="text-lg font-semibold text-ink">{lv.title}</div>
                    <div className="text-[15px] text-ink-2">{lv.tagline}</div>
                    <div className="mt-2 flex items-center gap-2">
                      <div className="h-1 w-32 overflow-hidden rounded-full bg-surface-2">
                        <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="text-xs text-muted">
                        {bn(d)}/{bn(total)} লেসন
                      </span>
                    </div>
                  </div>
                  <ArrowRight size={18} className="hidden text-muted transition-transform duration-200 group-hover:translate-x-0.5 sm:block" aria-hidden="true" />
                </Link>
              </li>
            )
          })}
        </ol>
      </section>

      <section className="mt-14 grid gap-8 md:grid-cols-2">
        <div>
          <h2 className="mb-3 text-xl font-bold text-ink">প্রতিটি লেসনে যা পাবেন</h2>
          <ul className="list-disc space-y-1.5 pl-5 text-ink-2 marker:text-accent">
            <li>একদম গোড়া থেকে সহজ ভাষায় ধারণা আর দৈনন্দিন জীবনের উপমা</li>
            <li>সংখ্যা আর টেবিলসহ বাস্তব উদাহরণ (bKash, Daraz, Pathao-র মতো পরিস্থিতি)</li>
            <li>আর্কিটেকচার ডায়াগ্রাম ও trade-off তুলনা</li>
            <li>কিছু লেসনে হাতে-কলমে চালানোর সিমুলেটর</li>
            <li>সাধারণ ভুল, মূল কথা আর ছোট কুইজ</li>
          </ul>
        </div>
        <div>
          <h2 className="mb-3 text-xl font-bold text-ink">কীভাবে পড়বেন</h2>
          <ul className="list-disc space-y-1.5 pl-5 text-ink-2 marker:text-accent">
            <li>দিনে ১–২টি লেসন যথেষ্ট — কুইজ না মিলিয়ে পরের লেসনে যাবেন না</li>
            <li>উদাহরণ ডেটার হিসাবগুলো খাতায় নিজে করে দেখুন</li>
            <li>কেস স্টাডি পড়ার আগে নিজে ১৫ মিনিট ডিজাইন করার চেষ্টা করুন</li>
            <li>
              যেকোনো কনসেপ্ট খুঁজতে <kbd className="mono rounded border border-line px-1 text-xs">Ctrl K</kbd> চাপুন
            </li>
          </ul>
        </div>
      </section>
    </div>
  )
}
