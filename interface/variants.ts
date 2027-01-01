// Mod Studio VI - Copyright (C) 2026 Aktarus. GNU GPL version 3 only. Section 7 terms: see ADDITIONAL-TERMS.md at the project root.
import type { Mod } from './studio'

const key = (s: string) =>
  s
    .normalize('NFD')
    .toLowerCase()
    .replace(/\p{M}/gu, '')
    .replace(/[^\p{L}\p{N}]/gu, '')
function titleKey(s: string) {
  return key(
    s
      .replace(/&amp;/gi, '&')
      .replace(/\s*(?:[|–—]|\s-\s).*$/, '')
      .replace(
        /\s*[\[(](?:vise|vicehook|18\+|gta\s*(?:vi|6)|vise (?:and|&) vicehook)[\])]/gi,
        '',
      )
      .replace(/[\s_-]+v?\d+(?:\.\d+){1,4}(?:\s+is out\s*!?)?\s*$/i, ''),
  )
}
function canonical(s: string) {
  if (!s.startsWith('https://')) return ''
  try {
    const u = new URL(s)
    let path = u.pathname.replace(/\/+$/, '')
    if (!path || /^\/(mods?|files|repos|tools|downloads)$/i.test(path))
      return ''
    if (u.hostname === 'github.com') {
      const repo = path.match(/^\/([^/]+\/[^/]+)(?:\/releases(?:\/.*)?)?$/i)
      if (repo)
        return 'github.com/' + repo[1].replace(/\.git$/i, '').toLowerCase()
    }
    if (u.hostname === 'gta6-mods.fr') path = path.replace(/^\/en\//, '/')
    for (const k of [...u.searchParams.keys()])
      if (/^(utm_|ref$|fbclid$)/i.test(k)) u.searchParams.delete(k)
    return u.hostname + path + u.search
  } catch {
    return ''
  }
}
export function versionOrder(a: string, b: string) {
  const valid = /^v?\d+(\.\d+){0,4}$/i
  if (!valid.test(a.trim()) || !valid.test(b.trim())) return null
  const parts = (v: string) =>
    v.trim().replace(/^v/i, '').split('.').map(Number)
  const l = parts(a),
    r = parts(b)
  for (let i = 0; i < Math.max(l.length, r.length); i++) {
    const diff = (l[i] || 0) - (r[i] || 0)
    if (diff) return diff
  }
  return 0
}
export function groupMods(mods: Mod[]) {
  const parent = mods.map((_, i) => i)
  const root = (i: number) => {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]]
      i = parent[i]
    }
    return i
  }
  const links = new Map<string, number>()
  const names = new Map<string, number[]>()
  const join = (k: string, i: number) => {
    const prev = links.get(k)
    if (prev == null) links.set(k, i)
    else parent[root(i)] = root(prev)
  }
  const authors = mods.map((m) => key(m.author || ''))
  const pages = mods.map((m) => canonical(m.page))
  mods.forEach((m, i) => {
    if (m.hash) join('hash:' + m.hash.toLowerCase(), i)
    const title = titleKey(m.title)
    // One repository can publish a whole pack of unrelated mods.
    if (pages[i]) {
      if (!pages[i].startsWith('github.com/')) join('url:' + pages[i], i)
      else {
        const slug = key(
          m.id
            .replace(/^(port|hub|fr):/, '')
            .split('/')
            .pop()!,
        )
        for (const label of [title, slug])
          if (label.length >= 3) join('repo:' + pages[i] + '/' + label, i)
      }
    }
    if (title.length < 4) return
    if (authors[i]) join('author:' + authors[i] + '/' + title, i)
    const same = names.get(title) || []
    same.push(i)
    names.set(title, same)
  })
  // Never let a listing with no author connect two homonymous repositories.
  for (const [name, indices] of names) {
    if (indices.length < 2 || name.length < 6) continue
    const known = new Set(indices.filter((i) => authors[i]).map(root))
    if (known.size > 1) continue
    const first = indices[0]
    for (const i of indices.slice(1)) {
      if (mods[i].source === mods[first].source && pages[i] !== pages[first])
        continue
      if (key(mods[i].title) === key(mods[first].title))
        parent[root(i)] = root(first)
    }
  }
  // Mirror listings often credit a site account. These looser matches are only
  // for browsing, never for linking an installation or suggesting an upgrade.
  const identity = mods.map((_, i) => root(i))
  const exact = new Map<string, number[]>()
  mods.forEach((m, i) => {
    const k = key(m.title)
    if (k.length < 4) return
    const list = exact.get(k) || []
    list.push(i)
    exact.set(k, list)
  })
  for (const list of exact.values()) {
    if (list.length < 2) continue
    const repos = new Set(
      list.map((i) => pages[i]).filter((p) => p.startsWith('github.com/')),
    )
    if (repos.size > 1) continue
    const first = list[0]
    for (const i of list.slice(1)) {
      if (mods[i].source === mods[first].source) continue
      if (
        mods[first].engine &&
        mods[i].engine &&
        ['VISE', 'ViceHook'].includes(mods[first].engine) &&
        ['VISE', 'ViceHook'].includes(mods[i].engine) &&
        mods[i].engine !== mods[first].engine
      )
        continue
      parent[root(i)] = root(first)
    }
  }
  const related = new Map(mods.map((m, i) => [m.id, identity[i]]))
  const buckets = new Map<number, Mod[]>()
  mods.forEach((m, i) => {
    const k = root(i)
    if (!buckets.has(k)) buckets.set(k, [])
    buckets.get(k)!.push(m)
  })
  const sources = new Map<string, Mod[]>()
  const media = new Map<string, Mod>()
  for (const group of buckets.values()) {
    const hero = group.find((m) =>
      m.photos.some((x) => !x.includes('opengraph.githubassets.com')),
    )
    for (const m of group) {
      sources.set(m.id, group)
      // Only borrow public illustration, never an archive, permissions, version or install plan.
      if (
        hero &&
        (!m.photos.length || m.photos[0].includes('opengraph.githubassets.com'))
      )
        media.set(m.id, { ...m, photos: hero.photos })
    }
  }
  return { sources, media, related }
}
