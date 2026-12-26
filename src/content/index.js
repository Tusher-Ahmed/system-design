import { useEffect, useState } from 'react'
import meta from 'virtual:content-meta'
import { BASE_RE, DEEP_RE, assembleLevel, mergeDeep } from './assemble.js'

const modules = import.meta.glob(['./level*.js'])

export const levels = meta

export const allLessons = levels.flatMap((lv) => lv.lessons.map((ls) => ({ ...ls, level: lv.num, levelTitle: lv.title, path: `/level/${lv.num}/${ls.id}` })))

export function findLessonMeta(levelNum, lessonId) {
  const idx = allLessons.findIndex((l) => l.level === Number(levelNum) && l.id === lessonId)
  if (idx === -1) return null
  return { lesson: allLessons[idx], prev: allLessons[idx - 1] || null, next: allLessons[idx + 1] || null, index: idx }
}

const cache = new Map()

export function loadLevel(num) {
  num = Number(num)
  if (cache.has(num)) return cache.get(num)
  const entries = Object.entries(modules).map(([k, fn]) => ({ file: k.replace('./', ''), fn }))
  const partFiles = entries.filter((e) => {
    const m = e.file.match(BASE_RE)
    return m && Number(m[1]) === num
  })
  const deepFiles = entries
    .filter((e) => {
      const m = e.file.match(DEEP_RE)
      return m && Number(m[1]) === num
    })
    .sort((a, b) => a.file.localeCompare(b.file))
  const p = Promise.all([
    Promise.all(partFiles.map(async (e) => ({ file: e.file, mod: (await e.fn()).default }))),
    Promise.all(deepFiles.map((e) => e.fn().then((m) => m.default))),
  ]).then(([parts, deeps]) => assembleLevel(num, parts, mergeDeep(deeps)))
  cache.set(num, p)
  return p
}

export function useLevel(num) {
  const [state, setState] = useState({ num: null, data: null })
  useEffect(() => {
    let alive = true
    loadLevel(num).then((data) => alive && setState({ num: Number(num), data }))
    return () => {
      alive = false
    }
  }, [num])
  return state.num === Number(num) ? state.data : null
}

export const loadSearchIndex = () => import('virtual:content-search').then((m) => m.default)
