import { useState } from 'react'
import { Check, RotateCcw, X } from 'lucide-react'
import { Inline } from './Inline.jsx'
import { useProgress } from '../lib/progress.jsx'
import { bn } from '../lib/theme.js'

export function Quiz({ id, questions = [] }) {
  const { saveQuiz, quiz } = useProgress()
  const [picked, setPicked] = useState({})
  if (!questions.length) return null

  const answered = Object.keys(picked).length
  const correct = questions.reduce((n, q, i) => n + (picked[i] === q.answer ? 1 : 0), 0)
  const finished = answered === questions.length
  const best = quiz[id]

  const pick = (qi, oi) => {
    if (picked[qi] !== undefined) return
    const next = { ...picked, [qi]: oi }
    setPicked(next)
    if (Object.keys(next).length === questions.length) {
      const score = questions.reduce((n, q, i) => n + (next[i] === q.answer ? 1 : 0), 0)
      saveQuiz(id, score, questions.length)
    }
  }

  return (
    <section className="mt-12" aria-labelledby="quiz-title">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <h2 id="quiz-title" className="text-[1.6rem] font-bold text-ink">
          নিজেকে যাচাই করুন
        </h2>
        {best && (
          <span className="text-sm text-muted">
            আগের স্কোর: {bn(best.score)}/{bn(best.total)}
          </span>
        )}
      </div>
      <div className="space-y-4">
        {questions.map((q, qi) => {
          const sel = picked[qi]
          const done = sel !== undefined
          return (
            <fieldset key={qi} className="rounded-xl border border-line bg-surface p-4">
              <legend className="sr-only">প্রশ্ন {bn(qi + 1)}</legend>
              <p className="mb-3 font-medium text-ink">
                <span className="mr-1 text-muted">{bn(qi + 1)}.</span>
                <Inline text={q.q} />
              </p>
              <div className="grid gap-2">
                {q.options.map((o, oi) => {
                  const isAns = oi === q.answer
                  const isSel = oi === sel
                  let cls = 'border-line hover:border-line-strong hover:bg-surface-2'
                  if (done && isAns) cls = 'border-tip/50 bg-tip-soft'
                  else if (done && isSel) cls = 'border-danger/50 bg-danger-soft'
                  else if (done) cls = 'border-line opacity-70'
                  return (
                    <button
                      key={oi}
                      onClick={() => pick(qi, oi)}
                      disabled={done}
                      className={`press flex min-h-11 w-full items-start gap-2 rounded-lg border px-3 py-2 text-left text-[15px] text-ink-2 ${done ? 'cursor-default' : 'cursor-pointer'} ${cls}`}
                    >
                      <span className="mt-1 shrink-0">
                        {done && isAns ? (
                          <Check size={15} className="text-tip" aria-label="সঠিক" />
                        ) : done && isSel ? (
                          <X size={15} className="text-danger" aria-label="ভুল" />
                        ) : (
                          <span className="block h-[15px] w-[15px] rounded-full border border-line-strong" />
                        )}
                      </span>
                      <span>
                        <Inline text={o} />
                      </span>
                    </button>
                  )
                })}
              </div>
              {done && q.why && (
                <p className="fade-in mt-3 rounded-lg bg-surface-2 px-3 py-2 text-[15px] text-ink-2" aria-live="polite">
                  <span className="font-semibold text-ink">ব্যাখ্যা: </span>
                  <Inline text={q.why} />
                </p>
              )}
            </fieldset>
          )
        })}
      </div>
      {finished && (
        <div className="fade-in mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-accent/30 bg-accent-soft px-4 py-3">
          <span className="font-medium text-ink">
            স্কোর: {bn(correct)}/{bn(questions.length)}
            {correct === questions.length ? ' — চমৎকার!' : correct >= questions.length / 2 ? ' — ভালো, ভুলগুলো আবার দেখুন।' : ' — লেসনটা আরেকবার পড়ে নিন।'}
          </span>
          <button onClick={() => setPicked({})} className="press flex cursor-pointer items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3 py-1.5 text-sm text-ink hover:bg-surface-2">
            <RotateCcw size={14} aria-hidden="true" /> আবার দিন
          </button>
        </div>
      )}
    </section>
  )
}
