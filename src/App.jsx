import { useEffect, useState } from 'react'
import { Link, Route, Routes, useLocation } from 'react-router-dom'
import { Menu, Moon, Search, Sun, X } from 'lucide-react'
import { Sidebar } from './components/Sidebar.jsx'
import { SearchDialog } from './components/SearchDialog.jsx'
import { HomePage } from './pages/HomePage.jsx'
import { LevelPage } from './pages/LevelPage.jsx'
import { LessonPage } from './pages/LessonPage.jsx'
import { GlossaryPage } from './pages/GlossaryPage.jsx'
import { FlashcardsPage } from './pages/FlashcardsPage.jsx'
import { useTheme } from './lib/theme.js'
import { allLessons } from './content/index.js'
import { useProgress } from './lib/progress.jsx'

function NotFound() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-24 text-center">
      <h1 className="mb-2 text-2xl font-bold">পেজটি পাওয়া যায়নি</h1>
      <Link to="/" className="text-accent underline">
        হোমে ফিরে যান
      </Link>
    </div>
  )
}

export default function App() {
  const [dark, setDark] = useTheme()
  const [navOpen, setNavOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const { pathname } = useLocation()
  const { done } = useProgress()
  const doneCount = Object.keys(done).length
  const pct = Math.round((doneCount / allLessons.length) * 100)

  useEffect(() => {
    window.scrollTo(0, 0)
    setNavOpen(false)
  }, [pathname])

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearchOpen(true)
      } else if (e.key === '/' && !['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) {
        e.preventDefault()
        setSearchOpen(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className="min-h-screen">
      <a href="#main" className="sr-only z-50 rounded bg-accent px-3 py-2 text-accent-ink focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
        মূল কনটেন্টে যান
      </a>

      <header className="sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur">
        <div className="flex h-14 items-center gap-2 px-3 sm:px-4">
          <button onClick={() => setNavOpen(true)} className="press flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg hover:bg-surface-2 lg:hidden" aria-label="মেনু খুলুন">
            <Menu size={20} />
          </button>
          <Link to="/" className="flex min-w-0 items-center gap-2">
            <img src="./favicon.svg" alt="" width="26" height="26" className="shrink-0" />
            <span className="truncate text-[17px] font-bold text-ink">সিস্টেম ডিজাইন পাঠশালা</span>
          </Link>
          <div className="ml-auto flex items-center gap-1.5">
            <div className="mr-2 hidden items-center gap-2 md:flex" title="মোট অগ্রগতি">
              <div className="h-1.5 w-28 overflow-hidden rounded-full bg-surface-2">
                <div className="h-full rounded-full bg-accent transition-[width] duration-300" style={{ width: `${pct}%` }} />
              </div>
              <span className="text-xs text-muted tabular-nums">{pct}%</span>
            </div>
            <button
              onClick={() => setSearchOpen(true)}
              className="press flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-line bg-surface px-3 text-sm text-muted hover:border-line-strong"
              aria-label="সার্চ"
            >
              <Search size={16} />
              <span className="hidden sm:inline">খুঁজুন</span>
              <kbd className="mono hidden rounded border border-line px-1 text-[11px] sm:inline">Ctrl K</kbd>
            </button>
            <button
              onClick={() => setDark(!dark)}
              className="press flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg hover:bg-surface-2"
              aria-label={dark ? 'লাইট মোড' : 'ডার্ক মোড'}
            >
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
        </div>
      </header>

      <div className="flex">
        <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-72 shrink-0 border-r border-line lg:block">
          <Sidebar />
        </aside>

        {navOpen && (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="লেসন তালিকা">
            <div className="absolute inset-0 bg-black/40" onClick={() => setNavOpen(false)} />
            <div className="drawer-in absolute inset-y-0 left-0 flex w-[85vw] max-w-80 flex-col bg-bg shadow-xl">
              <div className="flex h-14 items-center justify-between border-b border-line px-4">
                <span className="font-semibold">লেসন তালিকা</span>
                <button onClick={() => setNavOpen(false)} className="press flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg hover:bg-surface-2" aria-label="মেনু বন্ধ করুন">
                  <X size={20} />
                </button>
              </div>
              <div className="min-h-0 flex-1">
                <Sidebar onNavigate={() => setNavOpen(false)} />
              </div>
            </div>
          </div>
        )}

        <main id="main" className="min-w-0 flex-1">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/level/:num" element={<LevelPage />} />
            <Route path="/level/:num/:lessonId" element={<LessonPage />} />
            <Route path="/glossary" element={<GlossaryPage />} />
            <Route path="/flashcards" element={<FlashcardsPage />} />
            <Route path="/flashcards/:num" element={<FlashcardsPage />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
      </div>

      <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  )
}
