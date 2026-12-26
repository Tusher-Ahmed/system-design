import { createContext, useCallback, useContext, useEffect, useState } from 'react'

const KEY = 'sd-progress-v1'
const ProgressContext = createContext(null)

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? JSON.parse(raw) : { done: {}, quiz: {}, last: null }
  } catch {
    return { done: {}, quiz: {}, last: null }
  }
}

export function ProgressProvider({ children }) {
  const [state, setState] = useState(load)

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state))
    } catch {
      /* storage unavailable: progress lives only for this tab */
    }
  }, [state])

  const toggleDone = useCallback((id) => {
    setState((s) => {
      const done = { ...s.done }
      if (done[id]) delete done[id]
      else done[id] = Date.now()
      return { ...s, done }
    })
  }, [])

  const markDone = useCallback((id) => {
    setState((s) => (s.done[id] ? s : { ...s, done: { ...s.done, [id]: Date.now() } }))
  }, [])

  const saveQuiz = useCallback((id, score, total) => {
    setState((s) => ({ ...s, quiz: { ...s.quiz, [id]: { score, total } } }))
  }, [])

  const setLast = useCallback((path) => {
    setState((s) => (s.last === path ? s : { ...s, last: path }))
  }, [])

  const reset = useCallback(() => setState({ done: {}, quiz: {}, last: null }), [])

  return (
    <ProgressContext.Provider value={{ ...state, toggleDone, markDone, saveQuiz, setLast, reset }}>
      {children}
    </ProgressContext.Provider>
  )
}

export function useProgress() {
  return useContext(ProgressContext)
}
