import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const CONTENT = resolve(import.meta.dirname, 'src/content')
const META = 'virtual:content-meta'
const SEARCH = 'virtual:content-search'

async function collect() {
  const { BASE_RE, DEEP_RE, assembleLevel, mergeDeep, lessonMeta, lessonHaystack } = await import(pathToFileURL(join(CONTENT, 'assemble.js')).href + '?t=' + Date.now())
  const files = readdirSync(CONTENT)
  const load = async (f) => {
    try {
      return (await import(pathToFileURL(join(CONTENT, f)).href + '?t=' + Date.now())).default
    } catch (e) {
      console.warn(`[content] skipped ${f}: ${e.message}`)
      return { lessons: [] }
    }
  }
  const byNum = new Map()
  for (const f of files) {
    const m = f.match(BASE_RE)
    if (!m) continue
    const num = Number(m[1])
    if (!byNum.has(num)) byNum.set(num, { parts: [], deep: null })
    byNum.get(num).parts.push({ file: f, mod: await load(f) })
  }
  for (const f of [...files].sort()) {
    const m = f.match(DEEP_RE)
    if (m && byNum.has(Number(m[1]))) {
      const e = byNum.get(Number(m[1]))
      e.deep = mergeDeep([e.deep, await load(f)])
    }
  }
  const levels = [...byNum.keys()].sort((a, b) => a - b).map((n) => assembleLevel(n, byNum.get(n).parts, byNum.get(n).deep))
  const meta = levels.map((lv) => ({ ...lv, lessons: lv.lessons.map(lessonMeta) }))
  const search = levels.flatMap((lv) => lv.lessons.map((ls) => ({ path: `/level/${lv.num}/${ls.id}`, title: ls.title, summary: ls.summary, level: lv.num, haystack: lessonHaystack(ls) })))
  return { meta, search }
}

function contentPlugin() {
  let cache = null
  const get = async () => (cache ||= await collect())
  return {
    name: 'content-meta',
    resolveId(id) {
      if (id === META || id === SEARCH) return '\0' + id
    },
    async load(id) {
      if (id === '\0' + META) return `export default ${JSON.stringify((await get()).meta)}`
      if (id === '\0' + SEARCH) return `export default ${JSON.stringify((await get()).search)}`
    },
    configureServer(server) {
      const refresh = (file) => {
        if (!resolve(file).startsWith(CONTENT)) return
        cache = null
        for (const v of [META, SEARCH]) {
          const mod = server.moduleGraph.getModuleById('\0' + v)
          if (mod) server.moduleGraph.invalidateModule(mod)
        }
        server.ws.send({ type: 'full-reload' })
      }
      server.watcher.on('add', refresh)
      server.watcher.on('unlink', refresh)
      server.watcher.on('change', refresh)
    },
    handleHotUpdate({ file }) {
      if (resolve(file).startsWith(CONTENT)) return []
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), contentPlugin()],
  base: './',
  build: { chunkSizeWarningLimit: 3000 },
})
