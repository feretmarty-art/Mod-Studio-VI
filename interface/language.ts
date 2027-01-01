// Mod Studio VI - Copyright (C) 2026 Aktarus. GNU GPL version 3 only. Section 7 terms: see ADDITIONAL-TERMS.md at the project root.
import React from 'react'
import { english } from './english'

export type Language = 'fr' | 'en'
export let language: Language = 'fr'
export let locale = 'fr-FR'
export let formatDay: Intl.DateTimeFormat
export function setLanguage(value: Language) {
  language = value
  locale = value === 'en' ? 'en-GB' : 'fr-FR'
  formatDay = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
  document.documentElement.lang = value
}
export const englishLabel = (key: string) => lookup(key) ?? key
const lookup = (key: string) =>
  Object.hasOwn(english, key) ? english[key] : undefined
// The engine sends a stable French protocol. Interpolated messages use the same
// dictionary, longest phrase first. Preserve paths, URLs and filenames intact.
const terms = Object.keys(english)
  .filter((k) => k.length >= 3 && !['File', 'Nom', 'Son', 'via'].includes(k))
  .sort((a, b) => b.length - a.length)
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const fragments = new RegExp(
  String.raw`(https?:\/\/\S+|[a-zA-Z]:[\\/][^·\n]+|[\w.-]+(?:[\\/][^\s·]+)+|[\w-]+\.(?:ini|asi|dll|json|zip|lua|luau|log|exe))|(?<![\p{L}\p{N}_])(?:${terms.map(escape).join('|')})(?![\p{L}\p{N}_])`,
  'gu',
)
export function t(text: string) {
  if (language === 'fr' || !text || !/[a-zÀ-ÿA-Z]/.test(text)) return text
  const clean = text.trim().replace(/\s+/g, ' ')
  const exact = lookup(clean)
  if (exact !== undefined)
    return (
      text.slice(0, text.length - text.trimStart().length) +
      exact +
      text.slice(text.trimEnd().length)
    )
  if (
    /^([a-zA-Z0-9_./-]+\.(?:asi|zip|luau?|dll|txt|log|json|ini)|[a-zA-Z]:[\\/].*)$/i.test(
      text,
    )
  )
    return text
  if (/^(https?:\/\/|[A-Za-z]:[\\/])/.test(text)) return text
  return text
    .replace(/(\d+),(\d+) Mio\b/g, '$1.$2 MiB')
    .replace(/\b(\d+) o\b/g, '$1 B')
    .replace(
      /(\d+) prérequis/g,
      (_, n) => n + (n === '1' ? ' requirement' : ' requirements'),
    )
    .replace(
      /(\d+) référence(s?)/g,
      (_, n) => n + (n === '1' ? ' entry' : ' entries'),
    )
    .replace(
      /\b(\d+(?:\.\d+)?) (Mo|Ko)\b/g,
      (_, n, unit) => n + (unit === 'Mo' ? ' MB' : ' KB'),
    )

    .replace(/Pavé (\d)/g, 'Numpad $1')
    .replace(/(\s)vers(\s)/g, '$1to$2')
    .replace(fragments, (match, raw) => raw || lookup(match) || match)
    .replace(/ +\?/g, '?')
    .replace(/“ +/g, '“')
    .replace(/ +”/g, '”')
    .replace(/(Profile|Settings|Modules|Scripts) :/g, '$1:')
}
const translated = (v: unknown): unknown =>
  typeof v === 'string' ? t(v) : Array.isArray(v) ? v.map(translated) : v

// Apply the language at the JSX boundary, never to event handlers, filter IDs,
// persisted records, requests or editable values. Pass translate="no" for data.
export type { JSX } from 'react'
export const createElement: typeof React.createElement = ((
  type: any,
  props: any,
  ...children: any[]
) => {
  if (
    language === 'en' &&
    (typeof type === 'string' || type === React.Fragment) &&
    props?.translate !== 'no'
  ) {
    if (
      props &&
      (props.title || props.placeholder || props['aria-label'] || props.alt)
    ) {
      props = { ...props }
      for (const k of ['title', 'aria-label', 'placeholder', 'alt'])
        if (typeof props[k] === 'string') props[k] = t(props[k])
    }
    if (
      type === 'option' &&
      props?.value === undefined &&
      typeof children[0] === 'string'
    )
      props = { ...props, value: children[0] }
    if (type !== 'code' && type !== 'textarea')
      children = children.map(translated)
  }
  return React.createElement(type, props, ...children)
}) as typeof React.createElement
