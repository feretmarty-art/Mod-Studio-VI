// Mod Studio VI - Copyright (C) 2026 Aktarus. GNU GPL version 3 only. Section 7 terms: see ADDITIONAL-TERMS.md at the project root.
import { groupMods } from './variants'
import type { Mod } from './studio'

type Sync = {
  recent: string
  latest: string[]
  changed: string[]
  arrivals?: { id: string; at: string }[]
}
const collator = new Intl.Collator('fr', { numeric: true, sensitivity: 'base' })
export const fold = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[’]/g, "'")
    .replace(/[_-]+/g, ' ')
const dateKey = (s?: string) => {
  if (!s || !/^\d{4}-\d{2}-\d{2}/.test(s) || s.startsWith('1970-')) return 0
  const stamp = Date.parse(s)
  return Number.isFinite(stamp) &&
    new Date(stamp).toISOString().slice(0, 10) === s.slice(0, 10)
    ? stamp
    : 0
}
const week = 7 * 86400000
export function buildFeed(
  mods: Mod[],
  sync?: Sync,
  today = '',
  translate = (text: string) => text,
) {
  const end =
    (dateKey(today) || dateKey(new Date().toISOString().slice(0, 10))) +
    86400000
  const safeDate = (s?: string) => {
    const ts = dateKey(s)
    return ts > 0 && ts < end ? ts : 0
  }
  const arrivals = new Map(
    (sync?.arrivals || []).map((e) => [e.id, safeDate(e.at)]),
  )
  const latest = new Set<string>(sync?.latest || [])
  const changed = new Set<string>(sync?.changed || [])
  const { sources, media, related } = groupMods(mods)
  const entries = mods.map((original, pos) => {
    const m = media.get(original.id) ?? original
    const seen =
      arrivals.get(m.id) || (latest.has(m.id) ? safeDate(sync?.recent) : 0)
    const updated = safeDate(m.date)
    const published = safeDate(m.published)
    return {
      m,
      pos,
      seen,
      updated,
      published,
      first: published || updated,
      latest: latest.has(m.id),
      changed: changed.has(m.id),
      search: fold(
        [
          m.id,
          m.title,
          m.author,
          m.release,
          m.source,
          m.summary,
          m.summary_en,
          translate(m.category),
          m.search,
          m.category,
          m.page,
          ...m.keys,
          ...m.deps,
        ].join(' '),
      ),
    }
  })
  // Local batches are primary. Dated historical records precede undated records in source order.
  entries.sort((a, b) => b.seen - a.seen || b.first - a.first || a.pos - b.pos)
  const byId = new Map(entries.map((e) => [e.m.id, e]))
  const fresh = entries.filter((e) => e.latest)
  const edits = entries.filter((e) => e.changed)
  const recent = entries.filter(
    (e) => Math.max(e.seen, e.updated, e.published) >= end - week,
  )
  function unique(rows: typeof entries) {
    const seen = new Set<Mod[]>()
    return rows.filter(({ m }) => {
      const group = sources.get(m.id)!
      if (seen.has(group)) return false
      seen.add(group)
      return true
    })
  }
  return {
    entries,
    byId,
    fresh,
    edits,
    recent,
    sources,
    related,
    unique,
    discover: unique(entries),
  }
}

export type Feed = ReturnType<typeof buildFeed>
export type View = {
  scope: string
  sort: string
  query: string
  src: string
  cat: string
  page: number
  favorites: string[]
  queue: string[]
  authors: string[]
  direct: boolean
  followed: boolean
  group: boolean
  illustrated: boolean
}
export function hasArchive(m: Mod) {
  return (
    m.source === 'aVIary' &&
    m.direct &&
    m.hash.length === 64 &&
    m.size <= 134217728 &&
    /^https:\/\/github.com\/.+\.zip$/i.test(m.url)
  )
}

export function filterFeed(feed: Feed, v: View) {
  const words = fold(v.query.trim()).split(/\s+/).filter(Boolean)
  const set =
    v.scope === 'latest'
      ? feed.fresh
      : v.scope === 'changed'
        ? feed.edits
        : v.scope === 'week'
          ? feed.recent
          : feed.entries
  const ids = v.page === 2 ? v.favorites : v.page === 3 ? v.queue : null
  const index = new Map(ids?.map((id, i) => [id, i]))
  const authors = new Set(v.authors)
  const rows = set.filter(
    ({ m, search }) =>
      (!ids || index.has(m.id)) &&
      (v.src === 'Toutes' || m.source === v.src) &&
      (v.cat === 'Tous' || m.category === v.cat) &&
      (!v.followed || (!!m.author && authors.has(m.author))) &&
      (!v.illustrated || m.photos.length > 0) &&
      (!v.direct || hasArchive(m)) &&
      words.every((word) => search.includes(word)),
  )
  switch (v.sort) {
    case 'File':
      rows.sort((a, b) => index.get(a.m.id)! - index.get(b.m.id)!)
      break
    case 'Activité':
      rows.sort((a, b) => b.updated - a.updated)
      break
    case 'Source':
      rows.sort((a, b) => collator.compare(a.m.source, b.m.source))
      break
    case 'Titre':
      rows.sort((a, b) => collator.compare(a.m.title, b.m.title))
      break
    case 'Photos':
      rows.sort((a, b) => b.m.photos.length - a.m.photos.length)
      break
  }
  const visible = v.group && v.page === 1 ? feed.unique(rows) : rows
  return {
    mods: visible.map((e) => e.m),
    grouped: rows.length - visible.length,
  }
}
