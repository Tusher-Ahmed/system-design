export function Inline({ text }) {
  if (text == null) return null
  const str = String(text)
  const out = []
  const re = /(\*\*[^*]+\*\*|`[^`]+`)/g
  let last = 0
  let m
  let k = 0
  while ((m = re.exec(str))) {
    if (m.index > last) out.push(str.slice(last, m.index))
    const tok = m[0]
    if (tok.startsWith('**')) out.push(<strong key={k++} className="font-semibold text-ink">{tok.slice(2, -2)}</strong>)
    else out.push(<code key={k++} className="inline-code">{tok.slice(1, -1)}</code>)
    last = m.index + tok.length
  }
  if (last < str.length) out.push(str.slice(last))
  return <>{out}</>
}

export function Paras({ text, className = '' }) {
  if (!text) return null
  return String(text)
    .split(/\n\n+/)
    .map((p, i) => (
      <p key={i} className={className}>
        {p.split('\n').map((line, j, arr) => (
          <span key={j}>
            <Inline text={line} />
            {j < arr.length - 1 && <br />}
          </span>
        ))}
      </p>
    ))
}
