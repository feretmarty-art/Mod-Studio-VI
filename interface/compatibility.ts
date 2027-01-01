// Mod Studio VI - Copyright (C) 2026 Aktarus. GNU GPL version 3 only. Section 7 terms: see ADDITIONAL-TERMS.md at the project root.
import type { Mod } from './studio'

export type Trial = {
  id: string
  root: string
  when: string
  candidates: import('./studio').Control[]
  digest: string
  automatic: string[]
  archive: string
  verified: boolean
  inspected: boolean
  route: string
  count: number
  paths: string[]
  additions: string[]
  keys: string[]
  deps: string[]
  conflicts: string[]
  blocked: string[]
  review: string[]
}
type Entry = {
  title: string
  engine: string
  id: string
  rel: string
  files: string[]
  version: string
  keys: string[]
  conflicts: string[]
  missing: boolean
  matched: boolean
}
type Binding = { value: string; rel: string; kind: string }
export const normalizeKey = (s: string) =>
  s
    .toUpperCase()
    .replace(/\s/g, '')
    .replace(/^NUM(?:PAD)?([0-9])$/, 'NUMPAD$1')
    .replace(/^INS$/, 'INSERT')
const labelKey = (key: string) =>
  normalizeKey(key)
    .replace(/^END$/, 'Fin')
    .replace(/^INSERT$/, 'Inser')
    .replace(/^HOME$/, 'Début')
    .replace(/^NUMPAD/, 'Pavé ')
const stamp = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '')
const engines = new Set(['vicehook', 'vise'])
const components = new Map(
  [
    'vise-menu',
    'vise-luau',
    'vicemenu',
    'viceluau',
    'vicelua',
    'vicejs',
    'vicemodsdk',
  ].map((id) => [
    id,
    (id.startsWith('vise-') ? 'native/native/plugins/' : 'mods/') + id + '.asi',
  ]),
)
const file = (path: string) =>
  path
    .split('/')
    .pop()
    ?.replace(/\.(ini|json|lua|luau|asi|dll)$/i, '') || path

export function assess(
  candidate: Mod,
  trial: Trial,
  active: Entry[],
  bindings: Binding[],
  files: string[],
  versionOrder: (a: string, b: string) => number | null,
) {
  const errors = new Set(trial.blocked),
    warnings = new Set(trial.review)
  const destinations = new Set(files.map((f) => f.toLowerCase()))
  const prepared = new Set(trial.additions.map((f) => f.toLowerCase()))
  const keys = new Set(trial.keys.map(normalizeKey))
  const affected = new Set<string>()
  if (trial.inspected && trial.route === '' && !errors.size)
    warnings.add('Moteur du contenu non confirmé par l’archive')
  if (trial.inspected && trial.count === 0 && !errors.size)
    warnings.add('Aucun fichier analysé')
  const mark = (item: Entry) => affected.add(item.rel)
  const known = new Map(active.filter((x) => x.id).map((x) => [x.id, x]))
  const lookup = (id: string) =>
    known.get(id) ||
    active.find(
      (x) => stamp(id) === stamp(file(x.rel)) || stamp(id) === stamp(x.title),
    )
  for (const x of active) {
    if (
      trial.blocked.some(
        (reason) =>
          reason.includes(' · ') &&
          x.files.some((rel) =>
            reason.toLowerCase().endsWith(' · ' + rel.toLowerCase()),
          ),
      )
    )
      mark(x)
    if (x.missing) warnings.add(x.title + ' · installation incomplète')
    if (
      x.id === candidate.id ||
      stamp(file(x.rel)) === stamp(candidate.id) ||
      stamp(x.title) === stamp(candidate.title)
    ) {
      if (x.id === candidate.id && x.matched)
        errors.add(x.title + ' · déjà installé sur ce profil')
      else warnings.add(x.title + ' · installation similaire déjà présente')
      mark(x)
    }
    if (x.conflicts.includes(candidate.id)) {
      errors.add('Incompatibilité déclarée par ' + x.title)
      mark(x)
    }
    for (const k of x.keys)
      if (keys.has(normalizeKey(k))) {
        warnings.add(labelKey(k) + ' · touche partagée avec ' + x.title)
        mark(x)
      }
  }
  for (const x of bindings) {
    const key = normalizeKey(x.value)
    const shared = keys.has(key)
      ? key
      : x.kind === 'VISE' && ['INSERT', 'F4'].includes(key)
        ? ['INSERT', 'F4'].find((k) => keys.has(k))
        : null
    if (shared)
      warnings.add(labelKey(shared) + ' · touche partagée avec ' + x.kind)
  }
  for (const id of trial.conflicts) {
    const item = lookup(id)
    if (item) {
      errors.add('Conflit déclaré avec ' + item.title)
      mark(item)
    } else if (engines.has(id) || destinations.has(components.get(id) || ''))
      errors.add('Incompatible avec le moteur actif · ' + id)
  }
  for (const id of trial.deps) {
    if (engines.has(id)) continue
    const component = components.get(id)
    if (component) {
      if (!destinations.has(component) && !prepared.has(component))
        warnings.add('Composant à prévoir · ' + id)
      continue
    }
    const item = lookup(id)
    if (!item && trial.automatic?.includes(id)) continue
    if (!item) {
      warnings.add('Prérequis non détecté · ' + id)
      continue
    }
    if (!item.matched) warnings.add('Prérequis à confirmer · ' + item.title)
    for (const req of candidate.requirements) {
      const [needed, min] = req.split(' ≥ ')
      if (needed !== id || !min) continue
      const rank = versionOrder(item.version, min)
      if (rank === null) warnings.add('Version à vérifier · ' + req)
      else if (rank < 0) {
        errors.add(
          item.title + ' · version ' + item.version + ' inférieure à ' + min,
        )
        mark(item)
      }
    }
  }
  if (
    !trial.deps.includes('kerosene') &&
    !trial.conflicts.includes('kerosene') &&
    /\bkerosene\b/i.test(candidate.details + ' ' + candidate.summary) &&
    !lookup('kerosene')
  )
    warnings.add(
      'Kerosene est mentionné dans la fiche et non détecté. Vérifie son rôle auprès de l’auteur.',
    )
  if (
    trial.inspected &&
    trial.route &&
    candidate.basis === 'Prérequis déclarés' &&
    ['VISE', 'ViceHook'].includes(candidate.engine) &&
    ['VISE', 'ViceHook'].includes(trial.route) &&
    trial.route !== candidate.engine
  )
    warnings.add('Le routage du ZIP diffère du moteur déclaré')
  return {
    errors: [...errors],
    warnings: [...warnings],
    affected,
    level: errors.size
      ? 'blocked'
      : warnings.size || !trial.inspected || !trial.verified
        ? 'review'
        : 'clear',
  }
}
