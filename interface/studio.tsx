/** @jsx I18n.createElement */
/** @jsxFrag React.Fragment */
// Mod Studio VI - Copyright (C) 2026 Aktarus. GNU GPL version 3 only. Section 7 terms: see ADDITIONAL-TERMS.md at the project root.
import * as I18n from './language'
import {
  t,
  locale,
  language,
  formatDay,
  englishLabel,
  setLanguage,
  type Language,
} from './language'
import { creatorURL } from './support'
import React, { useState, useEffect, useRef, useMemo } from 'react'
import { createRoot } from 'react-dom/client'
import './studio.css'
import { assess, normalizeKey, type Trial } from './compatibility'
const w = (window as any).chrome.webview
const send = (op: string, value = '', i = 0, j = 0) =>
  w.postMessage({ op, value, i, j })
const mode = new URLSearchParams(location.search).get('mode') || 'app'
const intro = document.getElementById('startup')!
const startupPreview = mode === 'proof-start'
const showIntro = mode === 'app' || startupPreview
setLanguage(
  new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : 'fr',
)
if (language === 'en') {
  intro.setAttribute('aria-label', 'Starting Mod Studio VI')
  const paragraphs = intro.querySelectorAll('p')
  paragraphs[0].innerHTML =
    'Manage <b>VISE</b> and <b>ViceHook</b> mods in one profile.'
  paragraphs[1].textContent =
    'Hybrid mode routes mods to the right engine and checks that both engines load in game.'
  intro.querySelector('span')!.textContent = 'In development'
  intro.querySelector('button')!.innerHTML = '<kbd>Esc</kbd> Skip'
}
const introTime = performance.now()
if (!showIntro) intro.remove()
window.onerror = (event, _, line, __, err) =>
  send('error', String(event) + ' @' + line + ' ' + err?.stack)
import { versionOrder } from './variants'
import { buildFeed, filterFeed, hasArchive, type Feed } from './catalog'
import {
  ArrowRight,
  ArrowUpRight,
  ArrowLeft,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  Check,
  Heart,
  Bookmark,
  Layers,
  Download,
  Plus,
  Search,
  Command,
  Settings2,
  SlidersHorizontal,
  Compass,
  Package,
  LayoutGrid,
  LibraryBig,
  Folder,
  FolderOpen,
  Archive,
  ArrowDownToLine,
  Radio,
  Server,
  Activity,
  RefreshCw,
  Clock3,
  Bell,
  Settings,
  Gauge,
  ShieldCheck,
  Cloud,
  Sun,
  Menu,
  X,
  Eye,
  Link,
  Trash2,
  Boxes,
  PackageCheck,
  List,
  Grid2X2,
  CircleDot,
  Monitor,
  Star,
  Disc3,
  FileText,
  HardDrive,
  TriangleAlert,
  RotateCcw,
  Undo2,
  CheckCheck,
  Plane,
  CarFront,
  GalleryHorizontal,
  ChevronsRight,
  User,
  Keyboard,
  ScanLine,
  Database,
  Sliders,
  Save,
  Ellipsis,
  ExternalLink,
  Newspaper,
  Pause,
  Play,
} from 'lucide-react'
export type Mod = {
  engine: string
  basis: string
  published?: string
  id: string
  title: string
  page: string
  author: string
  release: string
  source: string
  category: string
  photos: string[]
  summary: string
  summary_en?: string
  details_en?: string
  how_en?: string
  details: string
  how: string
  hash: string
  url: string
  size: number
  search: string
  date: string
  keys: string[]
  deps: string[]
  conflicts: string[]
  requirements: string[]
  direct: boolean
  rules: any[]
}
const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’]/g, "'")
const fmt = (n: number) => n.toLocaleString(locale)
const size = (n: number) =>
  n > 1048576
    ? (n / 1048576).toFixed(1) + (language === 'en' ? ' MB' : ' Mo')
    : Math.ceil(n / 1024) + (language === 'en' ? ' KB' : ' Ko')
const ver = (m: Mod) =>
  m.release ? m.release.replace(/^v/i, 'v').replace(/^(\d)/, 'v$1') : ''
const name = (m: Mod) => m.title.replace(/&rsquo;/g, '’').replace(/&amp;/g, '&')
const environments = ['VISE', 'ViceHook']
const providers = ['aVIary', 'GTA6-Mods.fr', 'Portwatch', 'GitHub', 'VISE Hub']
const labels = [
  'Découvrir',
  'Catalogue',
  'Favoris',
  'File et collections',
  'Mes mods',
  'Mises à jour',
  'Profils',
  'VISE & ViceHook',
  'Mode hybride',
  'Dépannage',
  'Sauvegardes',
  'Diagnostic',
  'Performances',
  'Configurations',
  'Sources',
  'Réglages',
]
const icons = [
  Compass,
  LayoutGrid,
  Heart,
  Layers,
  Package,
  RefreshCw,
  Folder,
  Boxes,
  Server,
  Activity,
  Archive,
  ShieldCheck,
  Gauge,
  SlidersHorizontal,
  Radio,
  Settings,
]
const styles = ['Altitude', 'Édition', 'Fréquence']

function Brand() {
  return (
    <div className="brand">
      <svg width="48" height="37" viewBox="0 0 60 44" fill="currentColor">
        <path d="M0 4h12l9 21L32 4h12L25 41h-9zM49 4h11L41 41H30z" />
      </svg>
      <span>
        MOD<span>STUDIO</span>
      </span>
    </div>
  )
}
// Native lazy loading can fetch several screens' worth of full-resolution
// photos at once. Start previews just ahead of the viewport instead.
const sourceCache = new Map<string, { at: number; item?: Partial<Mod> }>()
const waiting = new Map<string, Set<() => void>>()
const pendingPages = new Set<string>()
let allowMetadata = false
function hydrate(page: string) {
  if (!allowMetadata || !page || pendingPages.has(page)) return
  const cached = sourceCache.get(page)
  if (cached && Date.now() - cached.at < (cached.item ? 1800000 : 60000)) return
  pendingPages.add(page)
  send('sourceDetails', page)
}
function sourceResult(page: string, item?: Partial<Mod>) {
  pendingPages.delete(page)
  if (sourceCache.size > 800)
    sourceCache.delete(sourceCache.keys().next().value!)
  sourceCache.set(page, { at: Date.now(), item })
  waiting.get(page)?.forEach((fn) => fn())
}
function useSource(m: Mod, detail = false) {
  const page =
    m && (m.id.startsWith('feed:') || (detail && m.source === 'GTA6-Mods.fr'))
      ? m.page
      : ''
  const [, redraw] = useState(0)
  useEffect(() => {
    if (!page) return
    const callbacks = waiting.get(page) || new Set<() => void>()
    const refresh = () => redraw((n) => n + 1)
    callbacks.add(refresh)
    waiting.set(page, callbacks)
    if (detail && (!m.details || !m.photos.length)) hydrate(page)
    return () => {
      callbacks.delete(refresh)
      if (!callbacks.size) waiting.delete(page)
    }
  }, [page, detail])
  const item = sourceCache.get(page)?.item
  if (!item) return m
  return {
    ...m,
    photos: Array.from(
      new Set([
        ...m.photos.filter((x) => !x.includes('opengraph.githubassets.com')),
        ...(item.photos || []),
        ...m.photos,
      ]),
    ),
    summary: m.summary || item.summary || '',
    details: m.details || item.details || item.summary || '',
    how: m.how || item.how || '',
    author: m.author || item.author || '',
    release: m.release || item.release || '',
  }
}
const missingPictures = new IntersectionObserver((entries) => {
  for (const entry of entries)
    if (entry.isIntersecting) {
      const el = entry.target as HTMLElement
      missingPictures.unobserve(el)
      if (el.dataset.page && el.isConnected) hydrate(el.dataset.page)
    }
})
function loadMissing(el: HTMLDivElement) {
  missingPictures.observe(el)
  return () => missingPictures.unobserve(el)
}
const previewTimers = new WeakMap<HTMLImageElement, number>()
const previews = new IntersectionObserver(
  (entries, observer) => {
    for (const entry of entries) {
      const img = entry.target as HTMLImageElement
      window.clearTimeout(previewTimers.get(img))
      if (!entry.isIntersecting || !img.isConnected) continue
      // Don't start a GPU decode for cards crossed during a fast page change.
      previewTimers.set(
        img,
        window.setTimeout(() => {
          observer.unobserve(img)
          previewTimers.delete(img)
          if (img.isConnected && img.dataset.preview)
            img.src = img.dataset.preview
        }, 65),
      )
    }
  },
  { rootMargin: '360px' },
)
function observePreview(img: HTMLImageElement) {
  previews.observe(img)
  return () => {
    window.clearTimeout(previewTimers.get(img))
    previews.unobserve(img)
  }
}

function Picture({
  m,
  n = 0,
  cls = '',
  eager = false,
  onEmpty,
}: {
  m: Mod
  n?: number
  cls?: string
  eager?: boolean
  onEmpty?: () => void
}) {
  m = useSource(m)
  const personal = m?.id.startsWith('feed:')
  const [bad, error] = useState<string[]>([])
  const src =
    cls === 'land' || (!n && (!eager || personal))
      ? m?.photos.slice(n).find((u) => !bad.includes(u)) || m?.photos[n]
      : m?.photos[n]
  const relay =
    personal ||
    (src &&
      !/^https:\/\/(?:raw\.githubusercontent\.com|git\.gtahub\.st|(?:img\.)?gta6-mods\.fr|vise\.website|opengraph\.githubassets\.com|user-images\.githubusercontent\.com|github\.com|avatars\.githubusercontent\.com|repository-images\.githubusercontent\.com|i\.imgur\.com|codefloe\.com|gitlab\.com|codeberg\.org)\//i.test(
        src,
      ))
  const preview =
    relay && src
      ? 'https://images.studio.invalid/preview?url=' + encodeURIComponent(src)
      : src
  return !src || bad.includes(src) ? (
    <div
      ref={personal ? loadMissing : undefined}
      data-page={personal ? m.page : undefined}
      className={'emptyArt ' + cls}
    >
      <Boxes size={35} />
      <small>{src ? 'Visuel indisponible' : 'Aucun visuel publié'}</small>
    </div>
  ) : (
    <img
      key={src}
      decoding="async"
      fetchPriority={eager ? 'high' : 'auto'}
      ref={eager ? undefined : observePreview}
      data-preview={eager ? undefined : preview}
      className={cls}
      translate="no"
      alt={name(m)}
      src={eager ? preview : undefined}
      referrerPolicy="no-referrer"
      onError={() => {
        error((a) => [...a, src])
        if (onEmpty && !m.photos.some((u) => u !== src && !bad.includes(u)))
          onEmpty()
      }}
    />
  )
}
function Tag({ children }: any) {
  return <span className="tag">{children}</span>
}
function Icon({ title, children, onClick, active = false, cls = '' }: any) {
  return (
    <button
      title={title}
      aria-label={title}
      className={'icon ' + cls + (active ? ' active' : '')}
      onClick={onClick}
    >
      {children}
    </button>
  )
}
function HeartBtn({ liked, m }: { liked: boolean; m: Mod }) {
  return (
    <Icon
      title={liked ? 'Retirer des favoris' : 'Ajouter aux favoris'}
      onClick={(e: any) => {
        e.stopPropagation()
        send('favorite', m.id)
      }}
      active={liked}
    >
      <Heart fill={liked ? 'currentColor' : 'none'} />
    </Icon>
  )
}
// Keep the app's transient state out of card props. Language is explicit
// because the JSX translator reads the current locale outside React.
const Item = React.memo(function Item({
  m,
  open,
  liked,
  feed,
  activity,
  list,
  queued,
}: {
  m: Mod
  open: (m: Mod) => void
  liked: boolean
  lang: Language
  feed?: Feed
  activity?: boolean
  list?: boolean
  queued?: boolean
}) {
  if (list && feed)
    return (
      <div className="line">
        <button onClick={() => open(m)}>
          <Picture m={m} />
          <div className="linecopy">
            <b translate="no">{name(m)}</b>
            <small>
              {[m.author, ver(m), m.category].filter(Boolean).join(' · ')}
            </small>
          </div>
        </button>
        <FeedStamp feed={feed} activity={activity} m={m} />
        <HeartBtn liked={liked} m={m} />
        <Icon
          title={queued ? 'Retirer de la file' : 'Ajouter à la file'}
          onClick={() => send('queue', m.id)}
        >
          {queued ? <Check /> : <Plus />}
        </Icon>
      </div>
    )
  return (
    <article
      className="item"
      onClick={() => open(m)}
      tabIndex={0}
      onKeyDown={(e) => {
        if (
          e.target === e.currentTarget &&
          (e.key === 'Enter' || e.key === ' ')
        ) {
          e.preventDefault()
          open(m)
        }
      }}
    >
      <div className="cover">
        <Picture m={m} />
        <HeartBtn liked={liked} m={m} />
      </div>
      <div className="byline">
        <div>
          <b translate="no" title={name(m)}>
            {name(m)}
          </b>
          <small>
            {m.author || m.source} {ver(m) && ' · ' + ver(m)}
          </small>
        </div>
        <ArrowUpRight />
      </div>
      {feed && <FeedStamp feed={feed} activity={activity} m={m} />}
    </article>
  )
})

function timing(feed: Feed, m: Mod, activity = false) {
  const entry = feed.byId.get(m.id)
  if (!entry) return ''
  const { seen, first, published, updated } = entry
  if (activity && updated) return 'Mis à jour le ' + formatDay.format(updated)
  if (seen) return 'Ajouté le ' + formatDay.format(seen)
  if (first)
    return (published ? 'Publié le ' : 'Source du ') + formatDay.format(first)
  return 'Date non fournie'
}
function FeedStamp({
  feed,
  activity,
  m,
}: {
  feed: Feed
  activity?: boolean
  m: Mod
}) {
  const entry = feed.byId.get(m.id)
  const stamp = timing(feed, m, activity)
  const mark = entry?.latest ? 'Ajout' : entry?.changed ? 'Modifié' : ''
  return (
    <div className="feedStamp" title={stamp}>
      {mark && <span className={entry.latest ? 'new' : 'changed'}>{mark}</span>}
      <span>{m.source}</span>
      <time>
        {stamp
          .replace(/^(Ajouté le |Source du |Mis à jour le |Publié le )/, '')
          .replace('Date non fournie', '')}
      </time>
    </div>
  )
}
function splitHeadline(text: string) {
  const clean = text
    .replace(/[_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toUpperCase()
  const core = clean.split(/\s+(?:—|–|\||:)\s+|\s+[([]/)[0] || clean
  const words = core.split(' ')
  if (words.length < 2)
    return [core.slice(0, 23) + (core.length > 23 ? '…' : ''), '']
  let best = 1
  for (let i = 2; i < words.length; i++)
    if (
      Math.abs(words.slice(0, i).join(' ').length - core.length / 2) <
      Math.abs(words.slice(0, best).join(' ').length - core.length / 2)
    )
      best = i
  return [words.slice(0, best).join(' '), words.slice(best).join(' ')].map(
    (x) => (x.length > 22 ? x.slice(0, 21).trimEnd() + '…' : x),
  )
}
function HomeA({ c }: { c: any }) {
  const { go, open, feed } = c
  const [failed, skip] = useState<Set<string>>(new Set())
  const heroes: Mod[] = feed.discover
    .filter(({ m }: any) => m.photos.length && !failed.has(m.id))
    .slice(0, 5)
    .map((x: any) => x.m)
  if (!heroes.length)
    heroes.push(...feed.discover.slice(0, 5).map((x: any) => x.m))
  const slide = c.slide < heroes.length ? c.slide : 0
  const m = heroes[slide]
  if (!m)
    return (
      <div className="workspace">
        <h2>Catalogue indisponible</h2>
        <button className="std" onClick={() => go(14)}>
          Gérer les sources
        </button>
      </div>
    )
  const [first, second] = splitHeadline(name(m))
  const longest = Math.max(first.length, second.length)
  const info = [m.author, ver(m), m.source].filter(Boolean)
  const summary =
    m.source === 'GTA6-Mods.fr'
      ? ''
      : (language === 'en' && m.summary_en) || m.summary
  const rail = feed.discover
    .filter((x: any) => x.m.id !== heroes[0].id)
    .slice(0, 10)
  const shown = new Set([heroes[0].id, ...rail.map(({ m }: any) => m.id)])
  const picks = new Map<string, Mod>()
  for (const { m } of feed.discover) {
    if (!shown.has(m.id) && !picks.has(m.source) && m.photos.length)
      picks.set(m.source, m)
  }
  return (
    <div className="altitude">
      <section className="heroA liveHero" key={m.id}>
        <Picture
          m={m}
          cls="land"
          eager
          onEmpty={() => skip((prev) => new Set([...prev, m.id]))}
        />
        <div className="hero-shade" />
        <div className="sight">
          <div className="target" />
          <span>VI / {String(slide + 1).padStart(2, '0')}</span>
        </div>
        <div className="telem">
          <i />
          <span>NOUVEAUTÉS</span>
          <hr />
          {t(m.category).toUpperCase()}
          <span className="heroDate">{timing(feed, m)}</span>
        </div>
        <h1
          title={name(m)}
          style={{
            fontSize:
              'min(clamp(90px,13.3vh,155px),' +
              (91 / Math.max(1, longest)).toFixed(2) +
              'vw)',
          }}
        >
          <span>{first}</span>
          {second && <i>{second}</i>}
        </h1>
        <div className="spec">
          {info.map((value, i) => (
            <React.Fragment key={i}>
              {!!i && <span>/</span>}
              <b>{value}</b>
            </React.Fragment>
          ))}
        </div>
        <p translate="no">{summary || name(m)}</p>
        <div className="buttons">
          <button className="primary" onClick={() => open(m)}>
            Voir le mod <ArrowUpRight />
          </button>
          <HeartBtn liked={c.p.favorites.includes(m.id)} m={m} />
        </div>
        {heroes.length > 1 && (
          <div className="reel">
            <strong>0{slide + 1}</strong>
            <div>
              {heroes.map((hero, k) => (
                <button
                  aria-label={name(hero)}
                  title={name(hero)}
                  key={hero.id}
                  className={k === slide ? 'active' : ''}
                  onClick={() => c.setSlide(k)}
                />
              ))}
            </div>
            <small>0{heroes.length}</small>
            <Icon
              title="Précédent"
              onClick={() =>
                c.setSlide((slide + heroes.length - 1) % heroes.length)
              }
            >
              <ChevronLeft />
            </Icon>
            <Icon
              title="Suivant"
              onClick={() => c.setSlide((slide + 1) % heroes.length)}
            >
              <ChevronRight />
            </Icon>
          </div>
        )}
      </section>
      <div className="railA">
        <div className="sectionTitle">
          <h2>Derniers ajouts</h2>
          <span className="num">{fmt(feed.discover.length)} RÉFÉRENCES</span>
          <button
            className="homeSync"
            onClick={() => c.act('refresh')}
            disabled={c.syncing}
            title="Actualiser les sources"
          >
            <RefreshCw />
            {c.syncing ? 'Actualisation…' : 'Actualiser'}
          </button>
          <button onClick={() => go(1)}>
            Tout voir <ArrowRight />
          </button>
        </div>
        <div className="shelf">
          {rail.map(({ m }: any) => (
            <Item
              key={m.id}
              open={open}
              lang={language}
              liked={c.p.favorites.includes(m.id)}
              m={m}
            />
          ))}
        </div>
        {picks.size > 0 && (
          <section className="sourcePicks">
            <div className="sectionTitle">
              <h2>Explorer par source</h2>
              <button onClick={() => go(14)}>
                Gérer les sources <ArrowRight />
              </button>
            </div>
            <div className="shelf">
              {Array.from(picks.values()).map((m) => (
                <div key={m.source}>
                  <button
                    className="sourceName"
                    onClick={() => {
                      go(1)
                      c.B(m.source)
                    }}
                  >
                    {m.source}
                    <ChevronRight />
                  </button>
                  <Item
                    open={open}
                    lang={language}
                    liked={c.p.favorites.includes(m.id)}
                    m={m}
                  />
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}

function WindowControls() {
  const [maximized, setMaximized] = useState(false)
  useEffect(() => {
    const onState = ({ data }: MessageEvent) => {
      if (typeof data.maximized === 'boolean') setMaximized(data.maximized)
    }
    w.addEventListener('message', onState)
    send('windowState')
    return () => w.removeEventListener('message', onState)
  }, [])
  const toggle = maximized ? 'Restaurer' : 'Agrandir'
  return (
    <div className="window-actions" role="group" aria-label="Fenêtre">
      <button
        aria-label="Réduire"
        title="Réduire"
        onClick={() => send('window', 'minimize')}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M2.5 8.5h11" />
        </svg>
      </button>
      <button
        aria-label={toggle}
        title={toggle}
        onClick={() => send('window', 'maximize')}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          {maximized ? (
            <>
              <path d="M5 4V2.5h8.5V11H12" />
              <rect x="2.5" y="5.5" width="8" height="8" rx="1" />
            </>
          ) : (
            <rect x="2.5" y="2.5" width="11" height="11" rx="1.7" />
          )}
        </svg>
      </button>
      <button
        aria-label="Fermer Mod Studio VI"
        title="Fermer"
        onClick={() => send('window', 'close')}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M3 3l10 10M13 3L3 13" />
        </svg>
      </button>
    </div>
  )
}
function HeaderTools({ c }: any) {
  return (
    <div className="headerTools">
      <button
        className="kofi"
        title="Soutenir le développement sur Ko-fi"
        aria-label="Soutenir le développement sur Ko-fi"
        onClick={() => send('open', creatorURL)}
      >
        <svg viewBox="0 0 32 24" width="25" height="20" aria-hidden="true">
          <path
            fill="#fff"
            fillRule="evenodd"
            d="M1 3Q1 1 3 1H24a8 8 0 1 1 0 16h-2q-1 5-6 5H7q-6 0-6-6ZM23 5v8h1a4 4 0 0 0 0-8Z"
          />
          <path
            fill="#ff5367"
            d="M12 18 5.9 11.8C2.7 8 7.5 3.2 12 7.5 16.5 3.2 21.3 8 18.1 11.8Z"
          />
        </svg>
        <span>Ko-fi</span>
      </button>
      <label className="langPicker" title="Langue de l’application">
        <select
          value={language}
          aria-label="Langue de l’application"
          onChange={(e) => c.changeLanguage(e.target.value)}
        >
          <option value="fr" lang="fr">
            FR
          </option>
          <option value="en" lang="en">
            EN
          </option>
        </select>
        <ChevronDown />
      </label>
    </div>
  )
}

function Nav({ c }: any) {
  const { d, p, go, page } = c
  const [menu, setMenu] = useState(false)
  const [raised, setRaised] = useState(false)
  useEffect(() => {
    const scroll = () => setRaised(window.scrollY > 12)
    scroll()
    window.addEventListener('scroll', scroll, { passive: true })
    return () => window.removeEventListener('scroll', scroll)
  }, [])
  const link = (i: number, forced?: string) => {
    const I = icons[i],
      num = i === 2 ? p.favorites.length : i === 3 ? p.queue.length : 0
    return (
      <button
        key={i}
        title={labels[i]}
        className={'navlink ' + (page === i ? 'current' : '')}
        onClick={() => {
          React.startTransition(() => go(i))
          setMenu(false)
        }}
      >
        <I />
        <span>{forced || labels[i]}</span>
        {!!num && <sup>{num}</sup>}
      </button>
    )
  }
  const logo = (
    <button onClick={() => React.startTransition(() => go(0))}>
      <Brand />
    </button>
  )
  return (
    <>
      <header className={raised ? 'raised' : ''}>
        {logo}
        <nav>{[0, 1, 4, 7].map((i) => link(i))}</nav>
        <div className="spacer" />
        <button
          className="searchBar"
          onClick={() => c.showSearch()}
          title="Rechercher"
        >
          <Search />
          <span>Rechercher</span>
          <kbd>Ctrl K</kbd>
        </button>
        <HeaderTools c={c} />
        <div className="hicons">
          <button
            className="navlink alertBell"
            aria-label={c.bellTitle}
            title={c.bellTitle}
            onClick={() => c.M('notifications')}
          >
            <Bell size={19} />
            {c.updates.length > 0 && <sup>{c.updates.length}</sup>}
          </button>
          {[2, 3].map((i) => link(i))}
        </div>
        <button
          className="profile"
          title={p.root || 'Laboratoire'}
          onClick={() => {
            go(6)
            setMenu(false)
          }}
        >
          <i />
          <span>
            {d.privateMode
              ? 'Privé'
              : p.root
                ? p.root.split(/[\\/]/).pop()
                : 'Laboratoire'}
          </span>
          <ChevronDown />
        </button>
        <Icon
          title="Toutes les rubriques"
          cls="menubtn"
          onClick={() => setMenu(true)}
        >
          <Menu />
        </Icon>
      </header>

      {menu && (
        <div className="shade" onClick={() => setMenu(false)}>
          <div className="drawer" onClick={(e) => e.stopPropagation()}>
            <div className="sectionTitle">
              <Brand />
              <Icon title="Fermer" onClick={() => setMenu(false)}>
                <X />
              </Icon>
            </div>
            {labels.map((l, i) => (
              <React.Fragment key={i}>
                {[0, 4, 9, 14].includes(i) && (
                  <small>
                    {i === 0
                      ? 'Bibliothèque'
                      : i === 4
                        ? 'Gestion'
                        : i === 9
                          ? 'Entretien'
                          : 'Préférences'}
                  </small>
                )}
                {link(i)}
              </React.Fragment>
            ))}
          </div>
        </div>
      )}
    </>
  )
}
function App() {
  const [lang, updateLanguage] = useState<Language>(language)
  function changeLanguage(value: Language) {
    setLanguage(value)
    updateLanguage(value)
    send('language', value)
  }
  const [d, D] = useState<any>(null),
    [page, P] = useState(0),
    [slide, S] = useState(0)
  const [modal, M] = useState(''),
    [focus, F] = useState(''),
    [query, Q] = useState(''),
    [cat, C] = useState('Tous'),
    [src, B] = useState('Toutes'),
    [scope, setScope] = useState('all'),
    [epoch, resetView] = useState(0),
    [toast, N] = useState(''),
    [busy, W] = useState(''),
    [syncing, Y] = useState(false),
    [compare, K] = useState(''),
    [sort, R] = useState('Ajouts'),
    [confirm, H] = useState<any>(null)
  const [step, Step] = useState(0),
    [photo, Z] = useState(0)
  const proof = mode.startsWith('proof')
  allowMetadata = !!d && !d.privateMode && (!proof || mode === 'proof-feed')
  const [ota, setOta] = useState<any>({ ota: 'idle' })
  const nextSync = useRef(0)
  const nextEngineCheck = useRef(0)
  useEffect(() => {
    if (proof || !d?.mods || d.privateMode) return
    const check = () => send('checkStudio')
    const timer = window.setTimeout(check, 1600)
    const poll = window.setInterval(() => {
      nextEngineCheck.current = 0
      check()
    }, 6 * 3600000)
    return () => {
      clearTimeout(timer)
      clearInterval(poll)
    }
  }, [!!d?.mods, d?.privateMode, proof])
  const [opening, setOpening] = useState(showIntro)
  const [startupError, setStartupError] = useState('')
  useEffect(() => {
    if (!opening || (!d && !startupError) || startupPreview) return
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    let closing = false
    let fade: number | undefined
    const finish = () => {
      if (closing) return
      closing = true
      intro.classList.add('leaving')
      fade = window.setTimeout(
        () => {
          intro.remove()
          setOpening(false)
        },
        reduced ? 0 : 300,
      )
    }
    const skip = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        finish()
      }
    }
    const elapsed = performance.now() - introTime
    const timeout = window.setTimeout(
      finish,
      Math.max(0, (reduced ? 4800 : 5650) - elapsed),
    )
    intro.addEventListener('click', finish)
    window.addEventListener('keydown', skip)
    return () => {
      clearTimeout(timeout)
      clearTimeout(fade)
      intro.removeEventListener('click', finish)
      window.removeEventListener('keydown', skip)
    }
  }, [opening, !!d, startupError])
  function go(i: number) {
    P(i)
    R(i === 3 ? 'File' : 'Ajouts')
    setScope('all')
    S(0)
    resetView((n) => n + 1)
    M('')
    C('Tous')
    B('Toutes')

    Q('')
  }
  React.useLayoutEffect(() => {
    if (epoch) window.scrollTo(0, 0)
  }, [epoch])
  const open = React.useCallback((m: Mod) => {
    D((prev: any) => (prev.trial?.id ? { ...prev, trial: null } : prev))
    F(m.id)
    Z(0)
    M('detail')
  }, [])

  function act(op: string, value = '', i = 0, j = 0) {
    if (op === 'engines') nextEngineCheck.current = Date.now() + 5 * 60000
    if (op === 'refresh') {
      if (!syncing) send('refresh')
      return
    }
    if (
      [
        'repository',
        'repoDownload',
        'engine',
        'engines',
        'upgrade',
        'stage',
        'check',
        'download',
        'install',
        'audit',
        'snapshot',
        'toggle',
        'diff',
        'rescan',
        'exportProfile',
        'compareProfile',
      ].includes(op)
    )
      W(op)
    if (op === 'upgrade') w.postMessage({ op, value, i, root: d.root })
    else send(op, value, i, j)
  }
  useEffect(() => {
    const on = ({ data }: any) => {
      if (data.sourceDetails !== undefined) {
        sourceResult(data.sourceDetails, data.details)
        return
      }
      if (data.ota) {
        setOta((prev: any) =>
          data.ota === 'current' || data.ota === 'available'
            ? data
            : { ...prev, ...data },
        )
        if (data.ota === 'available')
          N(
            'Mod Studio VI ' +
              data.version +
              ' · ' +
              (language === 'en'
                ? 'Update available'
                : 'Mise à jour disponible'),
          )
        if (data.ota === 'failed')
          N(
            language === 'en'
              ? 'Update interrupted. Check your connection, archive or folder access.'
              : 'Mise à jour interrompue. Vérifie la connexion, le ZIP ou les droits du dossier.',
          )
        return
      }
      if (typeof data.maximized === 'boolean' || data.engineHint) return
      if (data.captured) {
        Step((n) => n + 1)
        return
      }
      if (data.syncing !== undefined) {
        Y(data.syncing)
        return
      }
      if (data.session) {
        D((prev: any) =>
          prev && prev.root === data.root
            ? { ...prev, profile: { ...prev.profile, hybrid: data.session } }
            : prev,
        )
        return
      }
      W('')
      if (data.cancelled) return
      if (data.error) {
        setStartupError(data.error)
        N(data.error)
        return
      }

      D((prev: any) => ({ ...prev, plan: null, ...data }))
      if (data.note) N(data.note)
      if (data.plan) M('plan')
      else if (data.body) M('report')
      else M((old) => (old === 'plan' ? '' : old))
    }
    w.addEventListener('message', on)
    send('init')
    return () => w.removeEventListener('message', on)
  }, [])
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => N(''), 6000)
      return () => clearTimeout(t)
    }
  }, [toast])
  useEffect(() => {
    if (
      proof ||
      (page !== 7 && !!nextEngineCheck.current) ||
      !d ||
      d.privateMode ||
      busy ||
      modal ||
      confirm ||
      syncing
    )
      return
    // An automatic check does two serial network reads on the Blood channel.
    // Cancel it on navigation. Explicit checks always bypass the cooldown.
    const timer = window.setTimeout(() => {
      if (document.hidden || Date.now() < nextEngineCheck.current) return
      nextEngineCheck.current = Date.now() + 5 * 60000
      send('engines')
    }, 500)
    return () => window.clearTimeout(timer)
  }, [page, d?.root, d?.privateMode, busy, modal, confirm, syncing, ota.ota])
  useEffect(() => {
    if (
      proof ||
      page !== 8 ||
      !d?.profile?.hybrid?.detected ||
      busy ||
      modal ||
      confirm
    )
      return
    const check = () => {
      if (!document.hidden) send('session')
    }
    const first = window.setTimeout(check, 250)
    const refresh = window.setInterval(check, 4000)
    return () => {
      window.clearTimeout(first)
      window.clearInterval(refresh)
    }
  }, [page, d?.root, d?.profile?.hybrid?.detected, !!busy, !!modal, !!confirm])
  useEffect(() => {
    const last = Date.parse(d?.sync?.date || '')
    nextSync.current =
      (syncing ? Date.now() : Number.isFinite(last) ? last : 0) +
      (d?.schedule || 0) * 60000
  }, [d?.schedule, d?.privateMode, syncing, d?.sync?.date])
  useEffect(() => {
    if (proof || !d?.schedule || d.privateMode || syncing) return
    const t = setInterval(() => {
      if (!modal && !busy && !confirm && Date.now() >= nextSync.current) {
        nextSync.current = Date.now() + d.schedule * 60000
        send('refresh')
      }
    }, 10000)
    return () => clearInterval(t)
  }, [d?.schedule, d?.privateMode, !!modal, !!busy, !!confirm, syncing])
  useEffect(() => {
    const listener = (e: KeyboardEvent) => {
      if (busy || opening) return
      if (e.key === 'Escape') {
        if (confirm) {
          H(null)
          return
        }
        if (modal === 'plan') act('cancel')
        M('')
        return
      }
      if (modal || confirm) return
      if (e.ctrlKey) {
        if (e.key === 'k') {
          e.preventDefault()
          go(1)
          setTimeout(
            () => document.querySelector<HTMLInputElement>('#q')?.focus(),
            50,
          )
        }
        if (e.key === 'o') {
          e.preventDefault()
          act('zip')
        }
        if (['1', '2', '3'].includes(e.key)) go([0, 1, 4][+e.key - 1])
      }
    }
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [modal, confirm, busy, opening])
  useEffect(() => {
    function over(e: DragEvent) {
      e.preventDefault()
      if (e.dataTransfer)
        e.dataTransfer.dropEffect =
          busy || confirm || modal === 'plan' ? 'none' : 'copy'
    }
    function drop(e: DragEvent) {
      e.preventDefault()
      if (busy || confirm || modal === 'plan' || proof || opening) return
      const files = Array.from(e.dataTransfer?.files || [])
      if (
        !files.length ||
        files.length > 40 ||
        files.some((f) => !f.name.toLowerCase().endsWith('.zip'))
      ) {
        N('Dépose entre 1 et 40 archives ZIP.')
        return
      }
      try {
        w.postMessageWithAdditionalObjects({ op: 'drop' }, files)
        W('zip')
      } catch {
        W('')
        N('Utilise le bouton Importer un ZIP.')
      }
    }
    window.addEventListener('dragover', over)
    window.addEventListener('drop', drop)
    return () => {
      window.removeEventListener('dragover', over)
      window.removeEventListener('drop', drop)
    }
  }, [busy, confirm, modal, opening])
  const map = useMemo(
    () => new Map<string, Mod>(d?.mods?.map((m: Mod) => [m.id, m])),
    [d?.mods],
  )
  const feed = useMemo(
    () => buildFeed(d?.mods || [], d?.sync, d?.day, englishLabel),
    [d?.mods, d?.sync, d?.day],
  )
  // The shelf and compatibility panel read the same inventory. Build it
  // once on demand and discard it when the profile or catalog changes.
  const library = useMemo(() => {
    let result:
      { items: LocalMod[]; infos: ReturnType<typeof libraryInfo> } | undefined
    return () => {
      if (!result) {
        const items = modInventory(d, map)
        result = {
          items,
          infos: libraryInfo({ d, p: d.prefs, map, feed }, items),
        }
      }
      return result
    }
  }, [d?.profile, d?.journals, d?.prefs?.links, d?.root, map, feed, lang])
  useEffect(() => {
    if (!opening || !d?.mods || proof) return
    const idle = window.requestIdleCallback((time) => {
      if (time.timeRemaining() > 20) library()
    })
    return () => window.cancelIdleCallback(idle)
  }, [opening, library])
  const [modUpdates, setModUpdates] = useState<any[]>([])
  useEffect(() => {
    if (!d?.mods) return
    const idle = window.requestIdleCallback(
      () => {
        const list = Array.from(library().infos.values()).filter(
          (x) => !isPaused(x.g) && x.update,
        )
        setModUpdates(
          Array.from(new Map(list.map((x) => [x.m!.id, x])).values()),
        )
      },
      { timeout: 1500 },
    )
    return () => window.cancelIdleCallback(idle)
  }, [library])
  useEffect(() => {
    S(0)
  }, [feed])
  useEffect(() => {
    if (!proof || !d?.mods) return
    if (mode === 'proof-feed') {
      if (step) {
        send('done')
        return
      }
      const first = d.mods.find((m: Mod) => m.id.startsWith('feed:'))
      if (!first) {
        send('error', 'Missing sample')
        return
      }
      open(first)
      const timer = setInterval(() => {
        if (
          document.querySelector<HTMLImageElement>('.gallery img')
            ?.naturalWidth &&
          document.querySelector('.prose p')?.textContent
        ) {
          clearInterval(timer)
          send('shot', 'VI-Feed')
        }
      }, 300)
      return () => clearInterval(timer)
    }
    if (mode === 'proof-updates') {
      if (step >= 3) {
        send('done')
        return
      }
      const sample =
        feed.sources.get('driveview') ||
        Array.from(feed.sources.values()).find((a) => a.length > 1)
      if (!step) M('notifications')
      else if (step === 1 && sample) open(sample[0])
      else if (step === 2 && sample?.[1]) {
        const sel = document.querySelector<HTMLSelectElement>(
          '.otherSources select',
        )
        if (!sel) {
          send('error', 'Missing source picker')
          return
        }
        sel.value = sample[1].id
        sel.dispatchEvent(new Event('change', { bubbles: true }))
      } else {
        send('error', 'No example')
        return
      }
      const timer = setTimeout(() => {
        if (
          step > 0 &&
          document.querySelector<HTMLSelectElement>('.otherSources select')
            ?.value !== sample?.[step - 1]?.id
        ) {
          send('error', 'Wrong source')
          return
        }
        send('shot', 'VI-Updates-' + step)
      }, 1100)
      return () => clearTimeout(timer)
    }
    if (mode === 'proof-language') {
      const checks = ['fr', 'en', 'fr']
      if (step >= checks.length) {
        send('done')
        return
      }
      go(1)
      const timer = setTimeout(() => {
        const choice =
          document.querySelector<HTMLSelectElement>('.langPicker select')!
        choice.value = checks[step]
        choice.dispatchEvent(new Event('change', { bubbles: true }))
        window.setTimeout(() => {
          if (
            document.documentElement.lang !== checks[step] ||
            !document
              .querySelector('header nav')
              ?.textContent?.includes(step === 1 ? 'Discover' : 'Découvrir') ||
            !document
              .querySelector('option[value="Ajouts"]')
              ?.textContent?.includes(
                step === 1 ? 'Latest additions' : 'Derniers ajouts',
              ) ||
            document.querySelector('.menubtn')!.getBoundingClientRect().right >
              document.querySelector('.window-actions')!.getBoundingClientRect()
                .left
          )
            send('error', 'Language switch failed')
          else send('shot', 'VI-Language-' + step)
        }, 450)
      }, 500)
      return () => window.clearTimeout(timer)
    }
    if (startupPreview) {
      if (step > 0) {
        send('done')
        return
      }
      const timer = setTimeout(() => send('shot', 'VI-Demarrage'), 1360)
      return () => clearTimeout(timer)
    }
    const pages = [
      'VI-Accueil',
      'VI-Catalogue',
      'VI-Mod',
      'VI-Moteurs',
      'VI-Sources',
      'VI-Profils',
      'VI-Favoris',
      'VI-File',
      'VI-Mods',
      'VI-Mises-a-jour',
      'VI-Hybride',
      'VI-Depannage',
      'VI-Sauvegardes',
      'VI-Diagnostic',
      'VI-Performances',
      'VI-Configurations',
      'VI-Reglages',
    ]
    if (mode === 'proof-trial') {
      const ids = [
        'nocat-menu',
        'driveview',
        'port:steady-clock',
        'mtvi',
        'leonida-air',
        'heavy-weight',
      ]
      if (step >= ids.length) {
        send('done')
        return
      }
      const mod = map.get(ids[step])
      if (!mod) {
        send('error', 'Fiche de test absente')
        return
      }
      go(1)
      open(mod)
      w.postMessage({
        op: 'trial',
        value: mod.id,
        root: d.root,
        release: mod.release,
      })
      const started = performance.now()
      const t = setInterval(() => {
        if (document.querySelector('.trialResult')) {
          clearInterval(t)
          send('shot', 'VI-Test-' + step)
        } else if (performance.now() - started > 32000) {
          clearInterval(t)
          send('error', 'Rapport de test absent')
        }
      }, 350)
      return () => clearInterval(t)
    }
    const focusList = mode === 'proof-list'
    const focusMods = ['proof-keys', 'proof-library'].includes(mode)
    const compactProof =
      mode === 'proof-small' || mode === 'proof-frame' || focusMods || focusList
    if (
      step >= (focusMods || focusList ? 1 : compactProof ? 2 : pages.length)
    ) {
      send('done')
      return
    }
    {
      go(
        focusList
          ? 1
          : focusMods
            ? 4
            : [0, 1, 1, 7, 14, 6, 2, 3, 4, 5, 8, 9, 10, 11, 12, 13, 15][step],
      )
      if (focusList) setScope('latest')
      if (mode === 'proof-frame' && !step) S(4)
      if (step === 2 && feed.discover[0]) open(feed.discover[0].m)
    }
    let cancelled = false
    const take = async () => {
      await document.fonts.ready
      if (
        !document.querySelector('main') ||
        document.documentElement.scrollWidth > innerWidth + 5 ||
        (document.querySelector('header .menubtn')?.getBoundingClientRect()
          .right ?? 0) >
          (document.querySelector('.window-actions')?.getBoundingClientRect()
            .left ?? innerWidth)
      ) {
        send('error', 'Débordement ou rendu absent · ' + pages[step])
        return
      }
      await Promise.race([
        new Promise((r) => setTimeout(r, 8000)),
        Promise.allSettled(
          Array.from(document.images)
            .filter((i) => i.getBoundingClientRect().top < innerHeight)
            .map((i) => i.decode()),
        ),
      ])
      if (!cancelled)
        send('shot', compactProof ? mode + '-' + step : pages[step])
    }
    const t = setTimeout(take, 850)
    return () => {
      cancelled = true
      clearTimeout(t)
    }
  }, [!!d?.mods, step])
  if (!d)
    return (
      <div className="loading">
        {startupError && (
          <>
            <Brand />
            <small>{startupError}</small>
          </>
        )}
      </div>
    )
  const p = d.prefs
  const updates: any[] = []
  if (ota.version)
    updates.push({
      name: 'Mod Studio VI',
      from: ota.current,
      to: ota.version,
      type: 'app',
    })
  d.engines.forEach((r: any, i: number) => {
    const from = i ? d.profile.hybrid?.hook : d.profile.hybrid?.vise
    if (from && r.version && (versionOrder(r.version, from) ?? 0) > 0)
      updates.push({
        name: environments[i],
        type: 'engine',
        from,
        to: r.version,
      })
  })
  for (const x of modUpdates)
    if (map.has(x.m.id))
      updates.push({
        name: x.g.title,
        type: 'mod',
        from: x.installed,
        to: x.m.release,
        m: x.m,
      })
  const bellTitle =
    (language === 'en' ? 'Updates' : 'Mises à jour') + ' · ' + updates.length
  const c = {
    ota,
    updates,
    bellTitle,
    changeLanguage,
    library,
    d,
    p,
    page,
    go,
    slide,
    setSlide: S,
    feed,
    scope,
    setScope,
    epoch,
    open,
    act,
    modal,
    close: () => M(''),
    M,
    focus,
    map,
    query,
    Q,
    cat,
    C,
    src,
    B,

    compare,
    K,
    sort,
    R,
    photo,
    Z,
    ask: (message: string, ok: any) => H({ message, ok }),
    N,
    request: (data: any) => {
      W(data.op)
      w.postMessage(data)
    },
    syncing,
    category: (x: string) => {
      go(1)
      C(x)
    },
    showSearch: () => {
      go(1)
      setTimeout(
        () => document.querySelector<HTMLInputElement>('#q')?.focus(),
        50,
      )
    },
  }
  return (
    <div
      lang={lang}
      inert={opening}
      className={
        'app theme0' +
        (page === 0 ? ' home' : ' inside') +
        (proof ? ' proof' : '') +
        (p.compact ? ' compact' : '')
      }
    >
      <Nav c={c} />
      <main key={page}>
        {page === 0 ? (
          <HomeA c={c} key={d.sync?.date || 'home'} />
        ) : (
          <Workspace c={c} />
        )}
      </main>
      {modal && <Overlay c={c} />}
      {ota.ota === 'downloading' && (
        <div className="shade high">
          <div className="dialog">
            <h2>Mod Studio VI {ota.version}</h2>
            <p>
              {language === 'en'
                ? 'Downloading and verifying'
                : 'Téléchargement et vérification'}{' '}
              · {ota.progress}%
            </p>
            <progress max="100" value={ota.progress} />
          </div>
        </div>
      )}
      {confirm && (
        <div className="shade high">
          <div className="dialog">
            <h2>Confirmer</h2>
            <p>{confirm.message}</p>
            <div className="buttons">
              <button className="std" onClick={() => H(null)}>
                Annuler
              </button>
              <button
                className="primary"
                onClick={() => {
                  confirm.ok()
                  H(null)
                }}
              >
                Confirmer
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && (
        <button className="toast" onClick={() => N('')}>
          {toast} <X />
        </button>
      )}
      {busy && (
        <div className="shade high">
          <div className="wait">
            <RefreshCw className="spin" />
            {busy.startsWith('feed')
              ? 'Vérification de la source…'
              : busy === 'prepareTrial'
                ? 'Préparation du mod et de ses dépendances…'
                : busy === 'trial' || busy === 'trialZip'
                  ? 'Simulation de compatibilité en cours…'
                  : busy === 'engine'
                    ? 'Téléchargement et vérification du ZIP…'
                    : 'Traitement par le moteur Blood…'}
          </div>
        </div>
      )}
      {syncing && (
        <div className="sync">
          <RefreshCw className="spin" /> Actualisation des sources
        </div>
      )}
    </div>
  )
}
createRoot(document.getElementById('root')!).render(
  <>
    <App />
    <WindowControls />
  </>,
)

function Workspace({ c }: any) {
  const { page, d, p, go, act } = c
  const library = page <= 3
  const links =
    page < 4
      ? [1, 2, 3, 14]
      : page <= 8
        ? [4, 5, 6, 7, 8, 10]
        : page < 14
          ? [9, 10, 11, 12, 13]
          : [14, 15]
  return (
    <div className="workspace">
      <div className="subnav">
        {links.map((i) => {
          const I = icons[i]
          return (
            <button
              key={i}
              className={i === page ? 'picked' : ''}
              onClick={() => React.startTransition(() => go(i))}
            >
              <I />
              {labels[i]}
            </button>
          )
        })}
      </div>
      <div className="wsTitle">
        <div>
          <small>
            <i />
            {page === 14
              ? 'INDEX'
              : library
                ? 'BIBLIOTHÈQUE'
                : page === 7
                  ? 'COMPOSANTS WINDOWS X64'
                  : 'GESTION LOCALE'}
          </small>
          <h1>{labels[page]}</h1>
        </div>
        <div className="spacer" />
        {page === 7 ? (
          <>
            <button
              className="std"
              onClick={() => act('folder', 'Telechargements')}
            >
              <Folder /> Téléchargements
            </button>
            <button className="primary" onClick={() => act('engines')}>
              <RefreshCw /> Vérifier les mises à jour
            </button>
          </>
        ) : (
          <>
            {page < 4 || page === 14 ? (
              <button
                className="std"
                disabled={c.syncing}
                onClick={() => act('refresh')}
              >
                <RefreshCw /> Actualiser
              </button>
            ) : (
              <button className="std" onClick={() => act('rescan')}>
                <ScanLine /> Réanalyser
              </button>
            )}
            <button className="primary" onClick={() => act('zip')}>
              <Plus /> Importer un ZIP
            </button>
          </>
        )}
      </div>
      {library ? (
        <Catalog c={c} key={c.epoch} />
      ) : page === 4 ? (
        <ModShelf c={c} key={d.root} />
      ) : page === 7 ? (
        <EnginePanel c={c} />
      ) : page === 14 || page === 15 ? (
        <Sources c={c} />
      ) : (
        <Management c={c} />
      )}
    </div>
  )
}

function Catalog({ c }: any) {
  const {
    d,
    p,
    query,
    Q,
    cat,
    C,
    src,
    B,
    page,
    map,
    act,
    sort,
    R,
    scope,
    setScope,
    feed,
  } = c
  const [directOnly, U] = useState(false),
    [followed, follow] = useState(false),
    [list, V] = useState(mode === 'proof-list'),
    [group, G] = useState(true),
    [illustrated, I] = useState(false)
  const [offset, move] = useState(0),
    [count, setCount] = useState(36)
  const favorites = useMemo(() => new Set<string>(p.favorites), [p.favorites])
  const queued = useMemo(() => new Set<string>(p.queue), [p.queue])
  const search = React.useDeferredValue(query)
  const { mods: rows, grouped } = useMemo(
    () =>
      filterFeed(feed, {
        scope,
        sort,
        query: search,
        src,
        cat,
        page,
        favorites: p.favorites,
        queue: p.queue,
        authors: p.authors,
        direct: directOnly,
        followed,
        group,
        illustrated,
      }),
    [
      feed,
      scope,
      sort,
      search,
      src,
      cat,
      page,
      p.favorites,
      p.queue,
      p.authors,
      directOnly,
      followed,
      group,
      illustrated,
    ],
  )
  const pages = Math.max(1, Math.ceil(rows.length / count))
  const current = Math.min(pages - 1, offset)
  const start = current * count
  useEffect(
    () => move(0),
    [
      feed,
      scope,
      search,
      src,
      cat,
      sort,
      followed,
      directOnly,
      illustrated,
      group,
      count,
    ],
  )
  function jump(n: number) {
    move(Math.min(pages - 1, Math.max(0, n)))
    window.scrollTo(0, 0)
  }
  function reset() {
    move(0)
    U(false)
    follow(false)
    G(true)
    I(false)
    Q('')
    B('Toutes')
    C('Tous')
    R(page === 3 ? 'File' : 'Ajouts')
    setScope('all')
  }
  const { filters, sources } = useMemo(() => {
    const filters = [
      'Tous',
      ...Array.from(
        new Set<string>(d.mods.map((x: Mod) => x.category).filter(Boolean)),
      ).sort((a, b) => t(a).localeCompare(t(b), locale)),
    ]
    const sources = Array.from(
      new Set<string>(d.mods.map((m: Mod) => m.source)),
    ).sort((a, b) => a.localeCompare(b, locale))

    return { filters, sources }
  }, [d.mods, language])
  const pager =
    pages > 1 ? (
      <div className="feedPager">
        <button
          aria-label="Page précédente"
          disabled={current === 0}
          onClick={() => jump(current - 1)}
        >
          <ChevronLeft />
        </button>
        <select
          aria-label="Aller à la page"
          value={current}
          onChange={(e) => jump(Number(e.target.value))}
        >
          {Array.from({ length: pages }, (_, i) => (
            <option key={i} value={i}>
              Page {i + 1} / {pages}
            </option>
          ))}
        </select>
        <button
          aria-label="Page suivante"
          disabled={current === pages - 1}
          onClick={() => jump(current + 1)}
        >
          <ChevronRight />
        </button>
      </div>
    ) : null
  return (
    <>
      {page === 3 && <Collections c={c} />}
      {page === 2 &&
        p.favorites
          .filter((id: string) => !map.has(id))
          .map((id: string) => (
            <div className="callout" key={id}>
              <Heart />
              Favori absent des sources · {id}
            </div>
          ))}
      {c.compare && map.has(c.compare) && (
        <div className="callout">
          <Layers />
          Comparaison avec {name(map.get(c.compare))}. Ouvre une autre fiche.
          <div className="spacer" />
          <Icon title="Annuler" onClick={() => c.K('')}>
            <X />
          </Icon>
        </div>
      )}
      {page === 1 && (
        <div className="feedBar">
          <div className="feedScopes" aria-label="Périmètre du catalogue">
            {(
              [
                [
                  'all',
                  'Tout le catalogue',
                  group ? feed.discover.length : feed.entries.length,
                ],
                [
                  'latest',
                  'Dernier lot ajouté',
                  group ? feed.unique(feed.fresh).length : feed.fresh.length,
                ],
                [
                  'changed',
                  'Fiches modifiées',
                  group ? feed.unique(feed.edits).length : feed.edits.length,
                ],
                [
                  'week',
                  '7 derniers jours',
                  group ? feed.unique(feed.recent).length : feed.recent.length,
                ],
              ] as const
            ).map(([id, label, n]) => (
              <button
                key={id}
                title={
                  id === 'latest'
                    ? 'Seulement les fiches du dernier lot de nouveautés'
                    : id === 'week'
                      ? 'Ajouts, publications ou mises à jour sur sept jours'
                      : label
                }
                aria-pressed={scope === id}
                className={scope === id ? 'selected' : ''}
                onClick={() => (id === 'all' ? reset() : setScope(id))}
              >
                {label}
                <small>{fmt(n)}</small>
              </button>
            ))}
          </div>
          <button
            className={'syncInfo ' + (d.sync?.incomplete?.length ? 'warn' : '')}
            onClick={() => c.go(14)}
            title={
              d.sync?.incomplete?.length
                ? 'À vérifier · ' + d.sync.incomplete.join(', ')
                : 'Voir les sources et la dernière synchronisation'
            }
          >
            {d.sync?.incomplete?.length ? <TriangleAlert /> : <Radio />}
            {c.syncing
              ? 'Actualisation…'
              : d.sync?.incomplete?.length
                ? 'Sync partielle'
                : d.sync?.date
                  ? 'Sync · ' +
                    new Date(d.sync.date).toLocaleString(locale, {
                      day: 'numeric',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : 'Sources'}
            <ChevronRight />
          </button>
        </div>
      )}
      <div className="tools feedTools">
        <label className="field">
          <Search />
          <input
            aria-label="Rechercher un mod"
            placeholder="Mod, auteur, version ou lien…"
            id="q"
            value={query}
            onChange={(e) => Q(e.target.value)}
          />
          {query ? (
            <Icon title="Effacer" onClick={() => Q('')}>
              <X />
            </Icon>
          ) : (
            <kbd>Ctrl K</kbd>
          )}
        </label>
        <select
          aria-label="Source"
          value={src}
          onChange={(e) => B(e.target.value)}
        >
          {['Toutes', ...sources].map((x) => (
            <option key={x} value={x}>
              {x === 'Toutes' ? 'Toutes les sources' : x}
            </option>
          ))}
        </select>
        <select
          aria-label="Catégorie"
          value={cat}
          onChange={(e) => C(e.target.value)}
        >
          {filters.map((x) => (
            <option key={x} value={x}>
              {x === 'Tous' ? 'Toutes les catégories' : x}
            </option>
          ))}
        </select>
        <select
          aria-label="Tri"
          value={sort}
          onChange={(e) => R(e.target.value)}
        >
          {page === 3 && <option value="File">Ordre de la file</option>}
          <option value="Ajouts">Derniers ajouts</option>
          <option value="Activité">Mises à jour récentes</option>
          <option value="Source">Par source</option>
          <option value="Titre">Ordre A – Z</option>
          <option value="Photos">Plus de photos</option>
        </select>
        <Icon title="Grille" active={!list} onClick={() => V(false)}>
          <LayoutGrid />
        </Icon>
        <Icon title="Liste" active={list} onClick={() => V(true)}>
          <List />
        </Icon>
      </div>
      <div className="resultLine feedResults">
        <b aria-live="polite">
          {rows.length
            ? fmt(start + 1) +
              '–' +
              fmt(Math.min(start + count, rows.length)) +
              (language === 'en' ? ' of ' : ' sur ')
            : ''}
          {fmt(rows.length)} {rows.length === 1 ? 'référence' : 'références'}
        </b>
        <span className="spacer" />
        <button
          aria-pressed={directOnly}
          className={directOnly ? 'accent' : ''}
          onClick={() => U(!directOnly)}
        >
          <Download /> ZIP direct
        </button>
        <button
          aria-pressed={illustrated}
          className={illustrated ? 'accent' : ''}
          onClick={() => I(!illustrated)}
        >
          <GalleryHorizontal /> Avec visuel
        </button>
        <button
          aria-pressed={followed}
          className={followed ? 'accent' : ''}
          onClick={() => follow(!followed)}
        >
          <User /> Auteurs suivis
        </button>
        {page === 1 && (
          <button
            title={
              language === 'en'
                ? 'Group listings for the same mod'
                : 'Regrouper les fiches du même mod'
            }
            aria-pressed={group}
            className={group ? 'accent' : ''}
            onClick={() => G(!group)}
          >
            {group ? <CheckCheck /> : <Layers />}
            {group ? 'Regroupés · ' + grouped : 'Regrouper'}
          </button>
        )}
        <button onClick={reset}>
          <RotateCcw /> Réinitialiser
        </button>
        {pager}
      </div>
      {!rows.length && (
        <div className="empty">
          <Search />
          <h3>Aucun résultat dans cette vue</h3>
          <button
            className="std"
            onClick={() => {
              reset()
              if (page !== 1) c.go(1)
            }}
          >
            Voir tout le catalogue
          </button>
        </div>
      )}
      <div className={list ? 'listbox feedList' : 'grid catalogGrid'}>
        {rows.slice(start, start + count).map((m: Mod) => (
          <Item
            key={m.id}
            m={m}
            open={c.open}
            lang={language}
            liked={favorites.has(m.id)}
            feed={feed}
            activity={sort === 'Activité'}
            list={list}
            queued={list && queued.has(m.id)}
          />
        ))}
      </div>
      {rows.length > 0 && (
        <div className="feedFoot">
          <select
            aria-label="Résultats par page"
            value={count}
            onChange={(e) => {
              setCount(Number(e.target.value))
              jump(0)
            }}
          >
            {[36, 72, 144].map((n) => (
              <option value={n} key={n}>
                {n} par page
              </option>
            ))}
          </select>
          {pager}
          <button onClick={() => jump(current)}>
            Haut de page <ArrowUpRight />
          </button>
        </div>
      )}
    </>
  )
}

function Collections({ c }: any) {
  const [label, set] = useState('')
  const { d, p, act, map } = c
  return (
    <section className="box">
      <div className="buttons">
        <button
          className="primary"
          disabled={!p.queue.length}
          onClick={() => act('check')}
        >
          <ShieldCheck /> Vérifier le lot ({p.queue.length})
        </button>
        <button className="std" onClick={() => act('list')}>
          Importer une liste
        </button>
        <button className="std" onClick={() => act('saveList')}>
          Exporter
        </button>
        <button
          onClick={() =>
            c.ask('Vider la file de préparation ?', () => act('clear'))
          }
        >
          Vider
        </button>
      </div>
      <div className="buttons">
        <input
          value={label}
          placeholder="Nom de la collection"
          onChange={(e) => set(e.target.value)}
          maxLength={80}
        />
        <button
          className="std"
          disabled={!label.trim() || !p.queue.length}
          onClick={() => {
            act('save', label)
            set('')
          }}
        >
          <Save /> Enregistrer
        </button>
      </div>
      {p.collections.map((x: string, i: number) => (
        <div className="line" key={i}>
          <b>{x.split('|')[0]}</b>
          <div className="spacer" />
          <button onClick={() => act('load', '', i)}>Ajouter à la file</button>
          <Icon
            title="Supprimer"
            onClick={() =>
              c.ask('Supprimer cette collection ?', () => act('forget', '', i))
            }
          >
            <Trash2 />
          </Icon>
        </div>
      ))}
      {p.queue.map((id: string, i: number) =>
        map.has(id) ? null : (
          <div key={id} className="line">
            {id} · introuvable
            <button onClick={() => act('remove', '', i)}>Retirer</button>
          </div>
        ),
      )}
      {d.issues.map((x: string, i: number) => (
        <p className="warning" key={i}>
          {x}
        </p>
      ))}
    </section>
  )
}
function EnginePanel({ c }: any) {
  const { d, act } = c
  const h = d.profile.hybrid
  const upgrade = (i: number, version: string) =>
    c.ask(
      'Mettre à jour ' +
        environments[i] +
        ' vers ' +
        version +
        ' dans « ' +
        d.root.split(/[\\/]/).pop() +
        ' » ? Ferme le jeu et le lanceur. Studio sauvegardera les composants remplacés et conservera les réglages, les mods et les parties.',
      () => act('upgrade', version, i),
    )
  return (
    <>
      <div className="callout">
        <ShieldCheck />
        <div>
          <b>Distributions officielles · Windows 64 bits</b>
          <p>
            Vérification automatique à l’ouverture si la dernière remonte à plus
            de cinq minutes. Toute installation demande ta confirmation.
          </p>
        </div>
      </div>
      <button className="pairlink" onClick={() => c.go(8)}>
        <span>
          <strong>Mode hybride</strong>{' '}
          {d.profile.hybrid?.ready
            ? 'VISE et ViceHook · profil vérifié'
            : 'Configurer un profil de jeu'}
        </span>
        <ArrowRight />
      </button>
      <div className="enginegrid">
        {d.engines.map((r: any, i: number) => {
          const installed = d.profile.files.some((f: any) =>
            f.rel.toLowerCase().endsWith(i ? 'vicehook.dll' : 'vise_core.dll'),
          )
          const current = i ? h?.hook : h?.vise
          const newer =
            !!current &&
            !!r.version &&
            r.version.localeCompare(current, 'en', { numeric: true }) > 0
          const available = d.canUpgrade[i] && !d.privateMode
          const ready =
            !!r.items.length && d.downloads.includes(r.items[0].name)
          return (
            <article className={'engine engine' + i} key={i}>
              <div className="engineArt">
                <div className="motif">{i ? <Layers /> : <Boxes />}</div>
                <small>
                  0{i + 1} /{' '}
                  {current
                    ? t('INSTALLÉ · v') + current
                    : installed
                      ? 'VERSION INCONNUE'
                      : 'NON DÉTECTÉ'}
                </small>
                <h2>{environments[i]}</h2>
                <div className="buttons">
                  <Tag>{r.version ? 'v' + r.version : 'À actualiser'}</Tag>
                  {r.date}
                  <span className="spacer" />
                  <button
                    onClick={() =>
                      send(
                        'open',
                        'https://github.com/' +
                          (i ? '0x000NULL/vicehook' : 'letilav0/VISE') +
                          '/releases',
                      )
                    }
                  >
                    GitHub <ExternalLink />
                  </button>
                </div>
              </div>
              <div className="engineUpdate">
                <div>
                  <b className={newer ? 'accent' : ''}>
                    {newer
                      ? 'Mise à jour disponible'
                      : !current
                        ? 'Profil à vérifier'
                        : !d.checked[i]
                          ? 'Version en cache'
                          : current === r.version
                            ? 'À jour'
                            : 'Version locale plus récente'}
                  </b>
                  <small>
                    {current ? 'v' + current + ' → ' : ''}
                    {r.version ? 'v' + r.version : 'Publication indisponible'}
                    {!d.checked[i] ? ' · non vérifiée' : ''}
                  </small>
                </div>
                {newer && available && (
                  <button
                    className="primary"
                    onClick={() => upgrade(i, r.version)}
                  >
                    <Download /> Mettre à jour
                  </button>
                )}
                {newer && !available && (
                  <small>
                    {d.privateMode
                      ? 'Quitte la session privée.'
                      : 'Mise à jour directe indisponible pour cette combinaison de versions.'}
                  </small>
                )}
              </div>
              <div className="assets">
                {r.items.map((a: any, j: number) => (
                  <div className="line" key={a.name}>
                    <Package />
                    <div className="linecopy">
                      <b title={a.name}>{a.name.split('-' + r.version)[0]}</b>
                      <small>
                        ZIP · {size(a.bytes)} · {a.digest.slice(0, 9)}…
                      </small>
                    </div>
                    <button
                      className={j === 0 ? 'primary' : 'std'}
                      onClick={() => act('engine', '', i, j)}
                    >
                      {d.downloads.includes(a.name) ? (
                        <ShieldCheck />
                      ) : (
                        <Download />
                      )}
                      {d.downloads.includes(a.name)
                        ? 'Revérifier'
                        : 'Télécharger'}
                    </button>
                  </div>
                ))}
                {!r.items.length && (
                  <button className="std" onClick={() => act('engines')}>
                    Charger les publications
                  </button>
                )}
                {!!ready && i === 1 && (
                  <div className="modules">
                    {[
                      'ViceHook',
                      'ViceLua',
                      'ViceMenu',
                      'ViceLuau',
                      'ViceJS',
                      'ViceModSdk',
                    ].map((x, k) => (
                      <label key={k}>
                        <input
                          type="checkbox"
                          disabled={!k}
                          checked={d.parts[k]}
                          onChange={() => act('part', '', k)}
                        />
                        {x}
                      </label>
                    ))}
                  </div>
                )}
                {!!ready && (
                  <button
                    className="primary"
                    onClick={() => act('stage', '', i)}
                  >
                    Préparer dans le laboratoire {environments[i]}{' '}
                    <ArrowRight />
                  </button>
                )}
              </div>
            </article>
          )
        })}
      </div>
      <div className="box">
        <h3>Après le téléchargement</h3>
        <p>
          Le ZIP reste dans le dossier Telechargements. Pour tester la
          distribution principale, ouvre son aperçu dans le laboratoire dédié.
          Tu y verras la destination et la liste des fichiers avant de
          confirmer. Le bouton « Mettre à jour » agit sur le profil actif et
          conserve une copie des composants remplacés dans Donnees.
        </p>
        <button onClick={() => c.go(6)}>
          Gérer les laboratoires <ArrowRight />
        </button>
      </div>
    </>
  )
}
function Repository({ c, url = '' }: any) {
  const { d, act } = c
  const [address, set] = useState(d.repo ? 'https://github.com/' + d.repo : '')
  const entry = (url || address).trim().replace(/\/$/, '')
  if (
    url &&
    !/^https:\/\/github\.com\/[a-z0-9_.-]+\/[a-z0-9_.-]+$/i.test(entry)
  )
    return null
  const match = d.repo && entry === 'https://github.com/' + d.repo
  const r = d.publication
  return (
    <section className="box">
      <h3>Publication GitHub</h3>
      {!url && (
        <p>
          Colle le lien d’un dépôt public pour consulter sa dernière version
          stable. Les ZIP doivent avoir une empreinte SHA-256 et peser au
          maximum 128 Mio.
        </p>
      )}
      <div className="buttons">
        {!url && (
          <input
            className="spacer"
            value={address}
            placeholder={
              language === 'en'
                ? 'https://github.com/owner/repository'
                : 'https://github.com/auteur/depot'
            }
            onChange={(e) => set(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') act('repository', entry)
            }}
          />
        )}
        <button
          disabled={!entry}
          className="std"
          onClick={() => act('repository', entry)}
        >
          <Search /> Rechercher les ZIP
        </button>
      </div>
      {match && r.version && (
        <>
          <p>
            {d.repo} · {r.version} · {r.date}
          </p>
          {r.items.map((a: any, i: number) => (
            <div key={a.name} className="line">
              <div className="linecopy">
                <b title={a.name}>{a.name}</b>
                <small title={a.digest}>
                  {size(a.bytes)} · {a.digest.slice(0, 10)}…
                </small>
              </div>
              <button
                className="std"
                title="Télécharger le ZIP"
                onClick={() => act('repoDownload', d.repo, i)}
              >
                <Download /> ZIP
              </button>
            </div>
          ))}
          <p>
            {r.items.length
              ? 'Archive externe. Vérifie son auteur et son contenu avant l’import manuel.'
              : 'Aucune archive admissible.'}
          </p>
          <button onClick={() => send('folder', 'Telechargements')}>
            <Folder /> Téléchargements
          </button>
        </>
      )}
    </section>
  )
}
function SyncReport({ c }: any) {
  const { d, go, setScope, feed } = c,
    log = d.sync
  if (!log?.date) return null
  const view = (mode: string) => {
    go(1)
    setScope(mode)
  }
  const date = (s: string) =>
    new Date(s).toLocaleString(locale, {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    })
  return (
    <div className="syncReport">
      <RefreshCw size={17} />
      <div>
        <b>
          {log.incomplete.length ? 'Synchronisation partielle' : 'Synchronisé'}{' '}
          · {date(log.date)}
        </b>
        <small>
          {log.added.length} ajout{log.added.length === 1 ? '' : 's'} ·{' '}
          {log.changed.length} modification{log.changed.length === 1 ? '' : 's'}
          {log.incomplete.length > 0 &&
            ' · À vérifier — ' + log.incomplete.join(', ')}
        </small>
      </div>
      <span className="spacer" />
      {!!feed.edits.length && (
        <button onClick={() => view('changed')}>Modifications</button>
      )}
      {!!feed.fresh.length && (
        <button
          className="std"
          title={'Ajouts du ' + date(log.recent)}
          onClick={() => view('latest')}
        >
          Dernier lot ajouté · {feed.fresh.length} <ArrowRight />
        </button>
      )}
    </div>
  )
}
type PersonalSource = {
  name: string
  url: string
  kind: string
  last: string
  count: number
  error: string
  enabled: boolean
}
function FeedManager({ c }: any) {
  const [url, U] = useState(''),
    [name, A] = useState('')
  const feeds: PersonalSource[] = c.d.feeds || []
  const disabled = c.d.privateMode || c.syncing
  useEffect(() => {
    if (c.d.note === 'Source ajoutée') {
      U('')
      A('')
    }
  }, [c.d.feeds])
  return (
    <section className="box feedManager">
      <div className="feedTitle">
        <div>
          <h3>Ajouter une source</h3>
          <p>
            Colle le lien public d’une page de mods, d’un dépôt GitHub ou d’un
            flux RSS, Atom, JSON ou Sitemap.
          </p>
        </div>
        <span className="num">{feeds.length} / 24</span>
      </div>
      <div className="feedLinks">
        Remplir avec
        {[
          ['LibertyCity · Mods', 'https://libertycity.net/files/gta-6/mods/'],
          ['GitHub · GTA6', 'https://github.com/topics/gta6'],
          [
            'LibertyCity · Sauvegardes',
            'https://libertycity.net/files/gta-6/various-files/saves/',
          ],
        ].map(([label, href]) => (
          <button
            type="button"
            key={href}
            disabled={disabled || feeds.some((f) => f.url === href)}
            onClick={() => {
              U(href)
              A(label)
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (url.trim() && !disabled)
            c.request({ op: 'feedAdd', value: url.trim(), name: name.trim() })
        }}
      >
        <label>
          <Link />
          <input
            aria-label="Adresse HTTPS"
            type="url"
            required
            maxLength={1300}
            value={url}
            onChange={(e) => U(e.target.value)}
            placeholder="https://…"
          />
        </label>
        <input
          aria-label="Nom de la source"
          placeholder="Nom facultatif"
          maxLength={48}
          value={name}
          onChange={(e) => A(e.target.value)}
        />
        <button
          className="primary"
          type="submit"
          disabled={!url.trim() || disabled}
        >
          <Plus />
          Vérifier et ajouter
        </button>
      </form>
      <small>
        {c.d.privateMode
          ? 'Quitte la session privée pour gérer tes sources.'
          : 'Jusqu’à 400 fiches par lien. Utilise un lien sans clé privée. Les sites protégés ou chargés par JavaScript peuvent nécessiter un flux. Import manuel des ZIP.'}
      </small>
      {feeds.map((f) => (
        <div key={f.url} className="feedRow">
          <Radio />
          <div className="linecopy">
            <button
              disabled={!f.enabled}
              onClick={() => {
                c.go(1)
                c.B(f.name)
              }}
              title="Parcourir dans le catalogue"
            >
              <b>{f.name}</b> · {f.count} {f.count === 1 ? 'fiche' : 'fiches'}{' '}
              <ArrowUpRight />
            </button>
            <small>
              {f.kind} ·{' '}
              {f.enabled
                ? 'Dernière lecture le ' +
                  new Date(f.last).toLocaleString(locale)
                : 'En pause'}{' '}
              ·{' '}
              <button onClick={() => send('open', f.url)}>
                {f.url.split('/')[2]} <ExternalLink />
              </button>
            </small>
            {f.error && (
              <small className="collision">
                {f.error} Index précédent conservé.
              </small>
            )}
          </div>
          <button
            disabled={disabled || !f.enabled}
            className="std"
            onClick={() => c.request({ op: 'feedRefresh', value: f.url })}
          >
            <RefreshCw />
            Actualiser
          </button>
          <button
            disabled={disabled}
            className="std"
            onClick={() => c.request({ op: 'feedToggle', value: f.url })}
          >
            {f.enabled ? 'Suspendre' : 'Réactiver'}
          </button>
          <button
            disabled={disabled}
            className="std"
            aria-label={'Retirer ' + f.name}
            title="Retirer cette source"
            onClick={() =>
              c.ask(
                'Retirer ' +
                  f.name +
                  ' et ses fiches du catalogue ? Les mods installés seront conservés.',
                () => c.request({ op: 'feedRemove', value: f.url }),
              )
            }
          >
            <Trash2 />
          </button>
        </div>
      ))}
    </section>
  )
}

function Sources({ c }: any) {
  const { d, p, act, go } = c
  if (c.page === 15)
    return (
      <>
        <section className="box">
          <h2>Bibliothèque et confidentialité</h2>
          <p>
            La session privée utilise des favoris et une file temporaires. Les
            téléchargements, le cache, les exports et les installations restent
            sur disque.
          </p>
          <div className="buttons">
            <button className="std" onClick={() => act('private')}>
              {d.privateMode
                ? 'Retrouver ma bibliothèque'
                : 'Ouvrir une session privée'}
            </button>
            <button className="std" onClick={() => act('compact')}>
              {p.compact ? 'Vue confortable' : 'Vue compacte'}
            </button>
            <button className="std" onClick={() => act('folder', 'Exports')}>
              <Folder /> Exports
            </button>
            <button className="std" onClick={() => go(14)}>
              Sources et fréquence
            </button>
            <button className="std" onClick={() => send('tray')}>
              Réduire dans la zone de notification
            </button>
          </div>
          <p>
            Ctrl K · Rechercher　 Ctrl O · Importer un ZIP　 Ctrl 1 / 2 / 3 ·
            Découvrir / Catalogue / Mes mods
          </p>
        </section>
        <section className="box">
          <h3>Historique local</h3>
          {[...p.history]
            .reverse()
            .slice(0, 20)
            .map((txt, i) => (
              <div key={i} className="line">
                {txt}
              </div>
            ))}
        </section>
      </>
    )
  return (
    <>
      <div className="callout">
        <Database />
        <div>
          <b>{fmt(d.mods.length)} références indexées</b>
          <p>
            Un projet peut exister sur plusieurs sites. Les dépôts GitHub
            incluent aussi des outils. Les dates disponibles varient selon la
            source.
          </p>
        </div>
      </div>
      <FeedManager c={c} />
      <SyncReport c={c} />
      <div className="listbox">
        {providers.map((src) => {
          const a = d.mods.filter((m: Mod) => m.source === src)
          return (
            <button
              className="line"
              key={src}
              onClick={() => {
                go(1)
                c.B(src)
              }}
            >
              <Radio />
              <div className="linecopy">
                <b>{src}</b>
                <small>
                  {src === 'aVIary'
                    ? d.registry + ' · ' + d.date.slice(0, 10)
                    : 'Index de découverte · import manuel'}
                  {d.sync?.incomplete?.includes(src)
                    ? ' · actualisation partielle'
                    : ''}
                  {d.sync?.added.length > 0 &&
                    ' · +' +
                      a.filter((m: Mod) => d.sync.added.includes(m.id)).length}
                </small>
              </div>
              <div className="bar">
                <i
                  style={{
                    width: (100 * a.length) / Math.max(1, d.mods.length) + '%',
                  }}
                />
              </div>
              <strong>{fmt(a.length)}</strong>
              <ChevronRight />
            </button>
          )
        })}
      </div>
      <Repository c={c} />
      <section className="box">
        <h3>Actualisation de la bibliothèque</h3>
        <div className="buttons">
          {[0, 15, 60, 360, 1440].map((n, i) => (
            <button
              className={d.schedule === n ? 'primary' : 'std'}
              key={n}
              onClick={() => act('schedule', '', n)}
            >
              {['Manuelle', '15 min', '1 heure', '6 heures', '24 heures'][i]}
            </button>
          ))}
        </div>
        <label>
          <input
            type="checkbox"
            checked={d.autoqueue}
            onChange={() => act('auto')}
          />{' '}
          Ajouter les mises à jour candidates à la file, sans installation
        </label>
        <p>
          Le contrôle périodique fonctionne quand Studio est ouvert, hors
          session privée.
        </p>
        <div className="buttons">
          <button
            onClick={() => send('open', 'https://libertycity.net/files/gta-6/')}
          >
            Parcourir LibertyCity <ExternalLink />
          </button>
          <button onClick={() => go(15)}>
            Réglages <ArrowRight />
          </button>
        </div>
      </section>
    </>
  )
}

function ExternalGroup({ c }: any) {
  const [title, T] = useState(''),
    [query, Q] = useState(''),
    [paths, P] = useState<string[]>([]),
    [cap, L] = useState(80)
  const active = new Set(
    c.d.journals
      .filter((j: any) => j.state !== 'désactivé')
      .flatMap((j: any) => j.items.map((f: any) => normalize(f.rel))),
  )
  const available = c.d.profile.files.filter(
    (f: any) =>
      /^(native\/native\/)?(mods|plugins|scripts|packages)\//i.test(f.rel) &&
      !active.has(normalize(f.rel)) &&
      f.kind !== 'Journal',
  )
  const visible = available.filter((f: any) =>
    normalize(f.rel).includes(normalize(query)),
  )
  return (
    <details className="box">
      <summary>
        <FolderOpen /> <b>Gérer des fichiers déjà installés</b>
        <span className="spacer" />
        {available.length} hors suivi <ChevronDown />
      </summary>
      <p>
        Choisis les fichiers d’un même mod. Studio conservera une copie avant de
        permettre leur désactivation. Le contrôle exclut les fichiers non pris
        en charge.
      </p>
      <div className="buttons">
        <input
          maxLength={80}
          placeholder="Nom du groupe"
          value={title}
          onChange={(e) => T(e.target.value)}
        />
        <input
          value={query}
          onChange={(e) => Q(e.target.value)}
          placeholder="Dossier ou fichier"
        />
        <button className="std" onClick={() => P([])}>
          Désélectionner
        </button>
        <button
          className="primary"
          disabled={!paths.length || paths.length > 500 || !title.trim()}
          onClick={() =>
            w.postMessage({ op: 'adopt', value: title.trim(), paths })
          }
        >
          Examiner le groupe ({paths.length})
        </button>
      </div>
      {visible.slice(0, cap).map((f: any) => (
        <label className="line" key={f.rel}>
          <input
            type="checkbox"
            checked={paths.includes(f.rel)}
            onChange={(e) =>
              P(
                e.target.checked
                  ? [...paths, f.rel]
                  : paths.filter((p) => p !== f.rel),
              )
            }
          />
          {f.rel}
          <span className="spacer" />
          {size(f.size)}
        </label>
      ))}
      {cap < visible.length && (
        <button onClick={() => L(cap + 80)}>Afficher plus</button>
      )}
    </details>
  )
}
function hostLabel(h: any, rel: string) {
  const name = rel.split('/').pop()!.toLowerCase()
  if (h?.detected) {
    if (/^native\/native\//i.test(rel)) return 'VISE'
    if (/^mods\//i.test(rel))
      return h.compat.includes(name) ? 'VISE via ViceHook' : 'ViceHook'
    return 'Hors circuit'
  }
  return /^plugins\//i.test(rel)
    ? 'VISE probable'
    : /^mods\//i.test(rel)
      ? 'ViceHook probable'
      : 'Indéterminé'
}

function HybridPanel({ c }: any) {
  const { d, act, p } = c,
    h = d.profile.hybrid
  const profiles = p.profiles
    .map((path: string, i: number) => ({ path, i }))
    .filter(
      ({ path }: any) =>
        path !== d.root && !/[\\/]Laboratoire([\\/]|$)/i.test(path),
    )
  const switches = (
    <div className="buttons">
      {profiles.map(({ path, i }: any) => (
        <button
          key={i}
          className="std"
          title={path}
          onClick={() => act('profile', '', i)}
        >
          <FolderOpen />
          <span translate="no">{path.split(/[\\/]/).pop()}</span>
        </button>
      ))}
    </div>
  )
  if (!h?.detected)
    return (
      <section className="box">
        <h2>Associer une partie</h2>
        <p>
          Choisis la racine du profil Suspect Native contenant les dossiers{' '}
          <b>native</b> et <b>mods</b>. Studio vérifiera les moteurs installés
          avant de proposer une installation en jeu.
        </p>
        {switches}
      </section>
    )
  const live = h.proof === 'live'
  const same = live || h.proof === 'common'
  const loaded = (prefix: string) =>
    h.live.filter(
      (path: string) => path.startsWith(prefix) && path.endsWith('.asi'),
    ).length
  const status = live
    ? 'En jeu · VISE et ViceHook actifs · PID 0x' + h.pid
    : same
      ? 'Session commune confirmée · PID 0x' + h.pid
      : h.proof === 'distinct'
        ? 'Processus distincts dans les derniers journaux'
        : h.proof === 'incomplete'
          ? 'Témoins présents, chargement commun à confirmer'
          : 'En attente des deux témoins en jeu'
  return (
    <section className="dual">
      <div className="dualhead">
        <strong>Suspect Native</strong>
        <span className={h.ready ? 'ok' : ''}>
          {h.ready ? 'Configuration vérifiée' : 'Installation bloquée'}
        </span>
      </div>
      <div className="channels">
        <div>
          <h2>
            VISE <small>{h.vise || 'À vérifier'}</small>
          </h2>
          <code>native/native/</code>
          <p>Plugins, scripts Luau et packages</p>
          <b>
            {live ? loaded('native/native/plugins/') : h.viseLoaded} ASI chargés
          </b>{' '}
          · {live ? 'en jeu' : 'dernier journal VISE'}
        </div>
        <div>
          <h2>
            ViceHook <small>{h.hook || 'À vérifier'}</small>
          </h2>
          <code>mods/</code>
          <p>Plugins, ViceLua, ViceLuau et ViceJS</p>
          <b>{live ? loaded('mods/') : h.hookLoaded} ASI chargés</b> · dont{' '}
          {live
            ? h.compat.filter((name: string) => h.live.includes('mods/' + name))
                .length
            : h.compat.length}{' '}
          via la compatibilité VISE
        </div>
      </div>
      <div className="pairfoot">
        <div>
          <b className={same ? 'ok' : ''} role="status">
            {status}
          </b>
          <p>
            {h.reason ||
              (live
                ? 'Les deux moteurs sont chargés dans la fenêtre de cette partie. Ferme le jeu avant toute installation.'
                : 'Lance cette partie avec Suspect Native. Studio vérifie son état toutes les 4 secondes sur cette page.')}
          </p>
        </div>
        <button className="std" onClick={() => act('logs')}>
          <ScanLine />
          Journaux
        </button>
      </div>
      {profiles.length > 0 && (
        <div className="pairChange">Changer de partie {switches}</div>
      )}
    </section>
  )
}

type LocalFile = {
  pause?: string
  rel: string
  size: number
  kind: string
  i: number
}
type LocalMod = {
  id: string
  title: string
  engine: string
  state: string
  files: LocalFile[]
  journal: number
  system: boolean
  entry?: LocalFile
  missing: boolean
  origin?: string
  release?: string
}
function modInventory(d: any, catalog: Map<string, Mod>) {
  const rows = new Map<string, LocalMod>(),
    known = new Map<string, number>()
  const key = (s: string) => s.toLowerCase().replace(/\\/g, '/')
  const actual = new Map<string, LocalFile>(
    d.profile.files.map((r: any, i: number) => [key(r.rel), { ...r, i }]),
  )
  const managed = new Set<string>()
  const manifests = new Map<string, any>()
  const remainingPhone =
    !actual.has('mods/phone-kit.asi') &&
    d.journals.some((j: any) =>
      j.items.some(
        (e: any) =>
          key(e.rel) === 'mods/phone-kit.asi' &&
          (e.pause || ['désactivé', 'retiré'].includes(j.state)),
      ),
    )
  d.journals.forEach((j: any, i: number) => {
    if (!['désactivé', 'retiré'].includes(j.state))
      for (const file of j.items) if (!file.pause) known.set(key(file.rel), i)
    for (const file of j.items)
      if (file.origin) manifests.set(i + ':' + key(file.rel), file)
    for (const file of j.shared || []) managed.add(key(file.rel))
  })
  function group(file: LocalFile, journal: number) {
    const path = key(file.rel),
      local = path.replace(/^native\/native\//, '')
    const pause = file.pause || d.journals[journal]?.state
    const off = ['désactivé', 'retiré'].includes(pause)
    const raw = file.rel
      .replace(/^native\/native\//i, '')
      .replace(/^(?:mods\/)?(?:scripts|js|packages)\/|^(?:mods|plugins)\//i, '')
    const parts = raw.split('/'),
      base = parts[0].replace(
        /\.(?:dll|asi|luau?|js|ini|json|cfg|toml|xml|disabled)$/i,
        '',
      )
    let title = base.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim()
    let id = normalize(base).replace(/[^a-z0-9]/g, '') || base
    let system = false
    const script = /^(?:mods\/)?(?:scripts|js|packages)\//.test(local)
    const main =
      /\.(asi|dll)$/i.test(raw) ||
      (script && /\.(?:luau?|js)$/i.test(raw) && !/^(\.data|lib)\//.test(raw))
    let engine = hostLabel(d.profile.hybrid, file.rel)
    if (/^scripts\/phone_kit(?:\/|_runtime)/.test(local) || id === 'phonekit') {
      id = 'phonekit'
      title = 'Phone Kit'
      engine = 'VISE via ViceHook'
    } else if (
      /^mods\/scripts\/(lib|\.data)\/snapvice/.test(local) ||
      id === 'snapvice'
    ) {
      id = 'snapvice'
      title = 'SnapVice'
      engine = 'ViceHook'
    } else if (
      /^scripts\/\.data\//.test(local) ||
      /^mods\/scripts\/\.data\//.test(local)
    ) {
      title =
        parts[1]?.replace(/\.json$/i, '').replaceAll('_', ' ') || 'Données'
      id = normalize(title).replace(/[^a-z0-9]/g, '') || title
    } else if (
      /^(plugins\/vise-|plugins\/vise_|plugins\/locales\/|vise[._]|scripts\/lib\/|(?:plugins|mods)\/studiopreuve|mods\/(?:vice(?:hook|lua|luau|menu|js|modsdk|console)[.]|fonts\/))/.test(
        local,
      ) ||
      managed.has(path)
    ) {
      system = true
      const vise =
        path.startsWith('native/') || /^(plugins|scripts|vise)/.test(local)
      engine = vise ? 'VISE' : 'ViceHook'
      title = engine + ' et composants'
      id = engine
    } else if (!/^(plugins|scripts|packages|mods)\//.test(local)) {
      title = 'Journaux et fichiers du profil'
      id = 'profile'
      system = true
      engine = 'Profil'
    } else if (/^mods\/addon-packs\//.test(local)) {
      title = 'VI Interiors'
      id = 'addonpacks'
    }
    if (id === 'speedtrap') title = 'Speed Trap'
    if (id === 'chronovi') title = 'Chrono VI'
    if (id === 'bgsbettergunsounds') title = 'Better Gun Sounds'
    if (!off && id === 'phonekit' && remainingPhone) {
      system = true
      title = 'Phone Kit · ressources conservées'
    }
    const manifest = manifests.get(journal + ':' + path)
    if (manifest?.origin && !system) {
      id = 'publication:' + manifest.origin
      title = catalog.get(manifest.origin)?.title || manifest.origin
    }
    if (!title) title = file.rel
    const identifier =
      (off ? pause + ':' + d.journals[journal].stamp + ':' : '') +
      (manifest?.origin && !system ? d.journals[journal].stamp : engine) +
      ':' +
      id
    let g = rows.get(identifier)
    if (!g) {
      g = {
        id: identifier,
        title,
        engine,
        state: off ? (pause === 'retiré' ? 'Retiré' : 'Désactivé') : 'Présent',
        files: [],
        journal,
        system,
        missing: false,
        origin: manifest?.origin,
        release: manifest?.release,
      }
      rows.set(identifier, g)
    }
    g.files.push(file)
    if (!off && file.i < 0) g.missing = true
    if (main && (!g.entry || /\.asi$/i.test(file.rel))) {
      g.entry = file
      g.engine = engine
      g.title = title
      g.journal = journal
    }
    if (g.journal < 0 && journal >= 0) g.journal = journal
  }
  for (const [path, file] of actual) group(file, known.get(path) ?? -1)
  d.journals.forEach((j: any, i: number) => {
    for (const f of j.items) {
      if (
        f.pause ||
        ['désactivé', 'retiré'].includes(j.state) ||
        (!actual.has(key(f.rel)) && known.get(key(f.rel)) === i)
      )
        group({ ...f, i: -1, kind: 'Copie' }, i)
    }
  })
  for (const g of rows.values()) {
    const j = d.journals[g.journal]
    if (!g.entry && g.journal < 0 && !g.system) g.system = true
    if (isPaused(g)) continue
    if (g.missing || (j && !['actif', 'partiel'].includes(j.state)))
      g.state = 'À vérifier'
    else if (j) g.state = 'Actif'
    if (
      !g.missing &&
      g.entry &&
      d.profile.hybrid?.live?.includes(key(g.entry.rel))
    )
      g.state = 'En jeu'
  }
  return Array.from(rows.values()).sort((a, b) =>
    a.title.localeCompare(b.title, locale),
  )
}

export type Control = {
  rel: string
  line: number
  kind: string
  value: string
  digest: string
  choices: string[]
}
const isPaused = (g: LocalMod) => ['Désactivé', 'Retiré'].includes(g.state)
const isKey = (b: Control) => !['version', 'volume'].includes(b.kind)
const keyName = (key: string) =>
  key
    .replace('NUMPAD', 'Pavé ')
    .replace('INSERT', 'Inser')
    .replace('END', 'Fin')
    .replace('HOME', 'Début')
const cleanName = (value: string) => normalize(value).replace(/[^a-z0-9]/g, '')
function collisions(d: any, b: Control, value = b.value) {
  const all = (d.profile.bindings || []) as Control[]
  const keys = (kind: string, key: string) =>
    kind === 'VISE' && ['F4', 'INSERT'].includes(key) ? ['F4', 'INSERT'] : [key]
  return all.filter(
    (x) =>
      x !== b &&
      isKey(x) &&
      keys(x.kind, x.value).some((k) => keys(b.kind, value).includes(k)),
  )
}
function controlLabel(b: Control, d: any) {
  if (['VISE', 'ViceHook'].includes(b.kind)) return 'Ouvrir ' + b.kind
  if (b.kind === 'fixed') return 'Son du mod / son du jeu'
  if (b.kind === 'volume') return 'Volume principal'
  if (/speed_trap/i.test(b.rel))
    return d.profile.bindings.find(
      (x: Control) => x.rel === b.rel && isKey(x),
    ) === b
      ? 'Compteur de vitesse et drift'
      : 'Journal de la session'
  if (/chrono_vi/i.test(b.rel)) return 'Afficher le chronomètre'
  return 'Raccourci · ligne ' + (b.line + 1)
}
const fileLabel = (path: string) =>
  (
    ({
      'speed_trap.luau': 'Speed Trap',
      'chrono_vi.luau': 'Chrono VI',
      'vise-menu-settings.json': 'VISE Menu',
      'vicemenu.ini': 'ViceHook · ViceMenu',
      'bgs - better gun sounds.ini': 'Better Gun Sounds',
    }) as Record<string, string>
  )[path.split('/').pop()!.toLowerCase()] ||
  path
    .split('/')
    .pop()!
    .replace(/\.(ini|json|luau?)$/i, '')
    .replaceAll('_', ' ')
function keyOverlap(b: Control, x: string, reserved: string[]) {
  return (
    reserved.includes(x) ||
    (b.kind === 'VISE' &&
      ['F4', 'INSERT'].includes(x) &&
      reserved.some((k) => ['F4', 'INSERT'].includes(k)))
  )
}
function ControlRow({
  c,
  b,
  trialId,
  reserved = [],
}: {
  c: any
  b: Control
  trialId?: string
  reserved?: string[]
}) {
  const { d } = c
  const conflicts = isKey(b) ? collisions(d, b) : []
  const choose = (value: string) => {
    const other = isKey(b) ? collisions(d, b, value) : []
    const msg = other.length
      ? 'Cette touche est aussi utilisée par ' +
        other.map((x) => fileLabel(x.rel)).join(', ') +
        '. '
      : ''
    c.ask(
      msg +
        controlLabel(b, d) +
        ' · ' +
        keyName(b.value) +
        ' → ' +
        keyName(value) +
        ' ? L’original sera sauvegardé dans Exports. Jeu et lanceur fermés.',
      () =>
        c.request({
          op: 'bind',
          trialId,
          root: d.root,
          rel: b.rel,
          digest: b.digest,
          value,
          i: d.profile.bindings.indexOf(b),
          j: b.line,
        }),
    )
  }
  return (
    <div className="controlRow">
      <div>
        <b>{controlLabel(b, d)}</b>
        {trialId && <small>{fileLabel(b.rel)}</small>}
        {controlLabel(b, d) === 'Compteur de vitesse et drift' && (
          <small>
            Maj + touche pour les unités · Ctrl + touche pour réinitialiser
          </small>
        )}
        {conflicts.length > 0 && (
          <small className="collision">
            Aussi utilisé par{' '}
            {conflicts.map((x) => fileLabel(x.rel)).join(', ')}
          </small>
        )}
        {b.kind === 'fixed' && <small>Touche indiquée par le mod · fixe</small>}
        {b.kind === 'VISE' && ['INSERT', 'F4'].includes(b.value) && (
          <small>Réagit aussi à {b.value === 'F4' ? 'Inser' : 'F4'}</small>
        )}
      </div>
      {b.choices.length ? (
        <select
          aria-label={controlLabel(b, d)}
          value={b.value}
          disabled={d.privateMode}
          onChange={(e) => choose(e.target.value)}
        >
          {Array.from(new Set([...b.choices, b.value])).map((x) => (
            <option
              value={x}
              key={x}
              disabled={
                !!trialId &&
                x !== b.value &&
                (keyOverlap(b, x, reserved) || collisions(d, b, x).length > 0)
              }
            >
              {keyName(x)}
              {isKey(b) && collisions(d, b, x).length ? ' •' : ''}
            </option>
          ))}
        </select>
      ) : (
        <kbd>{keyName(b.value)}</kbd>
      )}
    </div>
  )
}

function libraryInfo(c: any, items: LocalMod[]) {
  const { d, p } = c
  const byName = new Map<string, Mod[]>()
  const byHash = new Map<string, Mod>()
  const mods: Mod[] = d.mods || []
  for (const m of mods) {
    if (m.hash) byHash.set(m.hash, m)
    for (const key of new Set([
      cleanName(m.title),
      cleanName(m.id.split(':').pop()!),
    ])) {
      if (!key) continue
      const list = byName.get(key) || []
      list.push(m)
      byName.set(key, list)
    }
  }
  const info = items.map((g) => {
    const j = d.journals[g.journal]
    const paths = new Set(g.files.filter((f) => f.i >= 0).map((f) => f.rel))
    const controls: Control[] = (d.profile.bindings || []).filter(
      (b: Control) => paths.has(b.rel),
    )
    const keys = controls.filter(isKey)
    const conflict = keys.some((b) => collisions(d, b).length > 0)
    const rel = g.entry?.rel || g.files[0].rel
    const link = p.links?.find((a: any) => a.root === d.root && a.rel === rel)
    const exact = j?.digest ? byHash.get(j.digest) : undefined
    // A refreshed registry may no longer contain the installed ZIP's digest.
    // Remember only the matching catalog id and version, never local file paths.
    let knownArchive: { id: string; release: string } | undefined
    if (!d.privateMode && /^[a-f0-9]{64}$/i.test(j?.digest || '')) {
      const storageKey = 'version:' + j.digest
      try {
        if (exact?.release)
          localStorage.setItem(
            storageKey,
            JSON.stringify({ id: exact.id, release: exact.release }),
          )
        else
          knownArchive = JSON.parse(localStorage.getItem(storageKey) || 'null')
      } catch {
        /* Tracking still works from journal entries without WebView storage. */
      }
    }
    const alias = (
      {
        'Better Gun Sounds': 'fr:bgs-better-gun-sounds',
        'Phone Kit': 'phone-kit',
      } as Record<string, string>
    )[g.title]
    const candidates = byName.get(cleanName(g.title)) || []
    const match =
      candidates.length &&
      candidates.every(
        (x) =>
          c.feed.related.get(x.id) === c.feed.related.get(candidates[0].id),
      )
        ? candidates.find(hasArchive) || candidates[0]
        : undefined
    let m: Mod | undefined = g.system
      ? undefined
      : link
        ? c.map.get(link.id)
        : c.map.get(g.origin) ||
          exact ||
          c.map.get(knownArchive?.id) ||
          c.map.get(alias) ||
          match
    const detected =
      (g.origin === m?.id ? g.release : '') ||
      controls.find((x) => x.kind === 'version')?.value ||
      (exact && exact.id === m?.id ? exact.release : '') ||
      (knownArchive && knownArchive.id === m?.id ? knownArchive.release : '')
    const archive = j?.title?.match(/^(.+?)[ ._-]v?(\d+(?:\.\d+){1,4})\.zip$/i)
    const namedVersion =
      archive && m && cleanName(archive[1]) === cleanName(m.title)
        ? archive[2]
        : ''
    const installed = detected || link?.version || namedVersion
    if (m && installed && !link) {
      for (const other of c.feed.sources.get(m.id) || []) {
        if (c.feed.related.get(m.id) !== c.feed.related.get(other.id)) continue
        if (
          (versionOrder(other.release, installed) ?? 0) > 0 &&
          (!m.release || (versionOrder(other.release, m.release) ?? 0) > 0)
        )
          m = other
      }
    }
    const rank =
      m?.release && installed ? versionOrder(m.release, installed) : null
    const status =
      rank == null
        ? ''
        : rank > 0
          ? 'Mise à jour'
          : rank === 0
            ? 'À jour'
            : 'Version locale plus récente'
    return {
      g,
      m,
      keys,
      controls,
      conflict,
      link,
      rel,
      detected,
      installed,
      status,
      update: rank != null && rank > 0,
    }
  })
  const ids = new Set(info.filter((x) => !isPaused(x.g)).map((x) => x.m?.id))
  for (const x of info)
    if (x.m?.conflicts.some((id) => ids.has(id))) x.conflict = true
  return new Map(info.map((x) => [x.g.id, x]))
}

function ReleaseTools({ c, info, all }: { c: any; info: any; all: any[] }) {
  const { m, installed, detected, link, rel, status, update, g } = info
  const [term, search] = useState(g.title)
  const [version, edit] = useState(installed)
  const [choice, pick] = useState(m?.id || '')
  const [editing, start] = useState(false)
  const installedIds = new Set(
    all.filter((x) => !isPaused(x.g)).map((x) => x.m?.id),
  )
  const conflicts = (m?.conflicts || []).filter((id: string) =>
    installedIds.has(id),
  )
  const options: Mod[] =
    editing && term.trim()
      ? (c.d.mods || [])
          .filter((row: Mod) =>
            normalize(row.title + ' ' + row.id + ' ' + row.author).includes(
              normalize(term.trim()),
            ),
          )
          .slice(0, 15)
      : []
  const save = (id: string) => {
    c.request({
      op: 'modLink',
      root: c.d.root,
      rel,
      value: id,
      version: version.trim(),
    })
    start(false)
  }
  return (
    <>
      <div className="librarySource">
        <div>
          <b>{installed ? 'v' + installed : 'Version locale inconnue'}</b>
          <small>
            {detected ? 'Détectée' : installed ? 'Renseignée' : 'Sur ce profil'}
            {m ? '  ·  ' + m.source + (m.release ? '  v' + m.release : '') : ''}
          </small>
        </div>
        {status && <span className={update ? 'collision' : ''}>{status}</span>}
        {m && (
          <button className="std" onClick={() => c.open(m)}>
            Fiche <ArrowUpRight />
          </button>
        )}
      </div>
      {conflicts.length > 0 && (
        <p className="collision">
          Incompatibilités déclarées avec {conflicts.join(', ')}
        </p>
      )}
      {m && (
        <div className="libraryLinks">
          <button onClick={() => c.act('queue', m.id)}>
            {c.p.queue.includes(m.id)
              ? 'Retirer de la file'
              : update
                ? 'Préparer la mise à jour'
                : 'Ajouter à la file'}
          </button>
          <button onClick={() => c.act('pin', m.id)}>
            {c.p.pinned.includes(m.id)
              ? 'Déverrouiller la version'
              : 'Épingler la version'}
          </button>
        </div>
      )}
      <div className="libraryLinks">
        <button onClick={() => start(!editing)}>
          {editing
            ? 'Fermer'
            : link
              ? 'Modifier le suivi'
              : m
                ? 'Ajuster la fiche ou la version'
                : 'Associer une fiche du catalogue'}
        </button>
        {link && (
          <button disabled={c.d.privateMode} onClick={() => save('')}>
            Dissocier
          </button>
        )}
      </div>
      {editing && (
        <div className="linkForm">
          <input
            aria-label="Nom du mod dans le catalogue"
            placeholder="Titre, auteur ou identifiant"
            value={term}
            onChange={(e) => {
              search(e.target.value)
              pick('')
            }}
          />
          <select
            aria-label="Fiche du catalogue"
            value={choice}
            onChange={(e) => pick(e.target.value)}
          >
            <option value="">
              {options.length ? 'Choisir la fiche' : 'Aucun résultat'}
            </option>
            {choice && !options.some((o) => o.id === choice) && (
              <option value={choice}>{c.map.get(choice)?.title}</option>
            )}
            {options.map((row) => (
              <option key={row.id} value={row.id}>
                {row.title} · {row.source} · {row.author}
              </option>
            ))}
          </select>
          <input
            aria-label="Version installée"
            disabled={!!detected}
            value={version}
            maxLength={32}
            placeholder="Version installée, si connue"
            onChange={(e) => edit(e.target.value)}
          />
          <button
            className="std"
            disabled={!choice || c.d.privateMode}
            onClick={() => save(choice)}
          >
            Enregistrer le suivi
          </button>
        </div>
      )}
    </>
  )
}

function ModTools({
  c,
  info,
  all,
  candidates,
}: {
  c: any
  info: any
  all: any[]
  candidates: LocalFile[]
}) {
  const { d, act, go } = c
  const { g, controls } = info
  const j = d.journals[g.journal]
  const subset = new Set(g.files.map((f: LocalFile) => f.rel))
  const paths: string[] = j
    ? j.items.filter((f: any) => subset.has(f.rel)).map((f: any) => f.rel)
    : candidates.map((f) => f.rel)
  const off = isPaused(g)
  const shared = all.some((x) => x.g !== g && x.g.journal === g.journal && !!j)
  const settings = g.files.filter(
    (f: LocalFile) =>
      f.kind === 'Réglage' && f.i >= 0 && !f.rel.includes('/.data/'),
  )
  const editable = controls.filter((b: Control) => b.kind !== 'version')
  const main = g.entry || g.files[0]
  const disabled = !paths.length || paths.length > (j ? 3500 : 500)
  const blocked =
    disabled ||
    d.privateMode ||
    !!(j && !['actif', 'partiel', 'désactivé', 'retiré'].includes(j.state))
  const request = (value: string, message = '') => {
    const send = () =>
      c.request({
        op: 'modAction',
        root: d.root,
        stamp: j?.stamp || '',
        title: g.title,
        paths,
        value,
      })
    if (!message) {
      send()
      return
    }
    c.ask(
      message +
        ' ' +
        g.title +
        ' (' +
        paths.length +
        ' fichier(s)) ? ' +
        (!j ? 'Une copie sera enregistrée avant tout retrait. ' : '') +
        'Jeu et lanceur fermés. Les fichiers modifiés restent protégés.',
      send,
    )
  }
  return (
    <>
      {!g.system && (
        <>
          <div className="buttons modActions">
            {off ? (
              <button
                className="std strong"
                disabled={blocked}
                onClick={() => request('enable', 'Restaurer')}
              >
                <Play />
                {g.state === 'Retiré' ? 'Restaurer' : 'Activer'}
              </button>
            ) : (
              <>
                <button
                  className="std strong"
                  disabled={blocked || g.missing}
                  onClick={() => request('disable', 'Désactiver')}
                >
                  <Pause />
                  Désactiver
                </button>
                <button
                  className="std removeMod"
                  disabled={blocked || g.missing}
                  onClick={() =>
                    request(
                      'retire',
                      'Retirer du profil et conserver une copie restaurable de',
                    )
                  }
                >
                  <Trash2 />
                  Retirer
                </button>
              </>
            )}
            <button
              className="std"
              disabled={disabled}
              onClick={() => request('verify')}
            >
              <ShieldCheck />
              Vérifier
            </button>
            <button
              className="std"
              disabled={disabled}
              onClick={() => request('backup')}
            >
              <Archive />
              Créer un ZIP
            </button>
            {j && !off && (
              <button
                className="std"
                disabled={blocked}
                onClick={() =>
                  request(
                    'repair',
                    'Rétablir uniquement les fichiers absents de',
                  )
                }
              >
                <RotateCcw />
                Réparer
              </button>
            )}
            {!j && (
              <button
                className="std"
                disabled={blocked}
                onClick={() =>
                  c.request({ op: 'adopt', value: g.title.slice(0, 80), paths })
                }
              >
                <PackageCheck />
                Suivre
              </button>
            )}
          </div>
          {(shared || paths.length !== g.files.length) && (
            <small className="scopeHint">
              {paths.length}{' '}
              {paths.length > 1 ? 'fichiers ciblés' : 'fichier ciblé'} sur{' '}
              {g.files.length}.{' '}
              {shared ? 'Les autres mods du lot sont conservés. ' : ''}
              {paths.length !== g.files.length
                ? 'Les fichiers hors sélection restent en place.'
                : ''}
            </small>
          )}
          {paths.length !== g.files.length && (
            <details>
              <summary>
                Fichiers ciblés ({paths.length}) <ChevronDown />
              </summary>
              <div className="scopeList">
                {paths.map((path) => (
                  <div key={path}>{path}</div>
                ))}
              </div>
            </details>
          )}
          {g.title === 'SnapVice' && (
            <small className="scopeHint">
              Nécessite Phone Kit et son hôte.
            </small>
          )}
          {disabled && (
            <small className="scopeHint">
              Sélection non gérable ici. Examine les fichiers dans l’onglet
              Fichiers.
            </small>
          )}
          <ReleaseTools c={c} info={info} all={all} />
        </>
      )}
      {g.system && (
        <button className="std" onClick={() => go(7)}>
          VISE & ViceHook <ArrowRight />
        </button>
      )}
      {editable.length > 0 && (
        <div className="localControls">
          {editable.map((b: Control) => (
            <ControlRow key={b.rel + b.line} c={c} b={b} />
          ))}
        </div>
      )}
      <div className="libraryLinks">
        {main.i >= 0 && (
          <button onClick={() => act('showLocal', main.rel, main.i)}>
            <FolderOpen />
            Emplacement
          </button>
        )}
        <button onClick={() => send('folder', 'Exports')}>
          <Archive />
          Exports
        </button>
      </div>
      {settings.length > 0 && (
        <details>
          <summary>
            Réglages ({settings.length}) <ChevronDown />
          </summary>
          {settings.map((f: LocalFile) => (
            <div className="libraryLinks" key={f.rel}>
              <button onClick={() => act('file', '', f.i)}>
                <FileText />
                {f.rel.split('/').pop()}
              </button>
              <button
                title="Afficher dans le dossier"
                onClick={() => act('showLocal', f.rel, f.i)}
              >
                <FolderOpen />
              </button>
            </div>
          ))}
        </details>
      )}
    </>
  )
}

function ModShelf({ c }: any) {
  const { d, act, go, p } = c
  const {
    items,
    infos,
  }: { items: LocalMod[]; infos: ReturnType<typeof libraryInfo> } = c.library()
  const [view, setView] = useState(mode === 'proof-keys' ? 'Touches' : 'Mods'),
    [filter, setFilter] = useState('Tous'),
    [q, setQ] = useState(''),
    [selected, select] = useState(''),
    [fileLimit, more] = useState(30)
  const every = Array.from(infos.values())
  const [sort, order] = useState('Nom')
  const active = items.filter((g) => !g.system && !isPaused(g))
  const keys = (d.profile.bindings || []).filter(isKey) as Control[]
  const needle = normalize(q.trim())
  const visibleKeys =
    view !== 'Touches'
      ? []
      : keys.filter((b) =>
          normalize(
            [
              b.rel,
              fileLabel(b.rel),
              controlLabel(b, d),
              t(controlLabel(b, d)),
              t(keyName(b.value)),
              b.value,
              keyName(b.value),
            ].join(' '),
          ).includes(needle),
        )
  const clashes = new Set(
    keys.filter((b) => collisions(d, b).length).map((b) => b.value),
  )
  const upgrades = every.filter((x) => !isPaused(x.g) && x.update).length
  const tabs = [
    ['Mods', active.length],
    ['Désactivés', items.filter((g) => g.state === 'Désactivé').length],
    ['Retirés', items.filter((g) => g.state === 'Retiré').length],
    ['Touches', keys.length],
    ['Composants', items.filter((g) => g.system && !isPaused(g)).length],
    ['Fichiers', d.profile.files.length],
  ]
  const matches = (text: string) => !needle || normalize(text).includes(needle)
  const list = items.filter(
    (g) =>
      (view === 'Désactivés'
        ? g.state === 'Désactivé'
        : view === 'Retirés'
          ? g.state === 'Retiré'
          : !isPaused(g) && g.system === (view === 'Composants')) &&
      (filter === 'Tous' ||
        g.engine.includes(filter) ||
        (filter === 'Conflits' && infos.get(g.id)?.conflict) ||
        (filter === 'Mises à jour' && infos.get(g.id)?.update) ||
        (filter === 'Externes' && g.journal < 0) ||
        (filter === 'À vérifier' && g.state === 'À vérifier')) &&
      (matches(
        g.title +
          ' ' +
          t(g.engine) +
          ' ' +
          g.engine +
          ' ' +
          (d.journals[g.journal]?.title || ''),
      ) ||
        g.files.some((f) => matches(f.rel))),
  )
  const bytes = (g: LocalMod) => g.files.reduce((n, f) => n + f.size, 0)
  if (sort === 'Taille') list.sort((a, b) => bytes(b) - bytes(a))
  if (sort === 'Moteur')
    list.sort((a, b) => t(a.engine).localeCompare(t(b.engine), locale))
  if (sort === 'État')
    list.sort((a, b) => t(a.state).localeCompare(t(b.state), locale))
  const current = list.find((g) => g.id === selected) || list[0]
  const j = d.journals[current?.journal]
  const candidates =
    current?.files.filter(
      (f) =>
        f.i >= 0 &&
        !['Journal', 'Désactivé'].includes(f.kind) &&
        !/\/\.data\//.test(f.rel),
    ) || []
  const all =
    view !== 'Fichiers'
      ? []
      : d.profile.files
          .map((r: any, i: number) => ({ ...r, i }))
          .filter((f: LocalFile) =>
            matches(f.rel + ' ' + f.kind + ' ' + t(f.kind)),
          )
  const display = (files: LocalFile[]) => (
    <div className="shelfFiles">
      {files.slice(0, fileLimit).map((f) => (
        <button
          key={f.rel}
          disabled={f.i < 0}
          onClick={() => act('file', '', f.i)}
        >
          <FileText />
          <span title={f.rel}>{f.rel}</span>
          <small>{size(f.size)}</small>
          {f.i >= 0 && <ArrowUpRight />}
        </button>
      ))}
      {files.length > fileLimit && (
        <button onClick={() => more(fileLimit + 60)}>Afficher la suite</button>
      )}
    </div>
  )
  const mark = (g: LocalMod) => {
    const I = g.system
      ? Boxes
      : g.title === 'Speed Trap'
        ? Gauge
        : g.title === 'Chrono VI'
          ? Clock3
          : g.title === 'Better Gun Sounds'
            ? Radio
            : g.title === 'Phone Kit'
              ? Monitor
              : g.title === 'SnapVice'
                ? GalleryHorizontal
                : Package
    return (
      <span
        className={
          'shelfMark ' +
          (g.engine === 'VISE'
            ? 'gold'
            : g.engine === 'ViceHook'
              ? 'blue'
              : 'violet')
        }
      >
        <I />
      </span>
    )
  }
  return (
    <>
      <div className="shelfHead">
        <div className="shelfTabs">
          {tabs.map(([t, n]) => (
            <button
              key={t}
              className={view === t ? 'here' : ''}
              onClick={() => {
                setView(String(t))
                setFilter('Tous')
                setQ('')
                select('')
                more(30)
              }}
            >
              {t}
              <small>{n}</small>
            </button>
          ))}
        </div>
        <button title={d.root} onClick={() => go(6)}>
          <FolderOpen />
          {p.root ? (
            <span translate="no">{p.root.split(/[\\/]/).pop()}</span>
          ) : (
            'Laboratoire'
          )}
          <ChevronDown />
        </button>
      </div>
      {view === 'Mods' && !active.length && (
        <div className="modProfiles">
          <div>
            <b>
              {d.root.replaceAll('\\', '/').includes('/Laboratoire')
                ? 'Laboratoire isolé'
                : 'Aucun mod actif sur ce profil'}
            </b>
            <small>Choisis la partie dont tu veux gérer les mods.</small>
          </div>
          {p.profiles
            .filter(
              (path: string) =>
                path !== d.root &&
                !path.replaceAll('\\', '/').includes('/Laboratoire'),
            )
            .map((path: string) => (
              <button
                key={path}
                title={path}
                className="std"
                onClick={() => act('profile', '', p.profiles.indexOf(path))}
              >
                <FolderOpen />
                {path.split(/[\\/]/).pop()}
              </button>
            ))}
          <button className="std" onClick={() => go(6)}>
            Profils
            <ChevronRight />
          </button>
        </div>
      )}
      {d.profile.warnings.map((x: string, i: number) => (
        <p className="warning" key={i}>
          {x}
        </p>
      ))}
      <div className="shelfTools">
        <label className="field">
          <Search />
          <input
            aria-label="Rechercher dans mes mods"
            value={q}
            onChange={(e) => {
              setQ(e.target.value)
              more(30)
            }}
            placeholder={
              view === 'Touches'
                ? 'Chercher une touche ou un mod'
                : view === 'Fichiers'
                  ? 'Filtrer par nom, dossier ou type'
                  : 'Rechercher un mod ou un fichier'
            }
          />
          {q && (
            <button onClick={() => setQ('')}>
              <X />
            </button>
          )}
        </label>
        {view !== 'Fichiers' && view !== 'Touches' && (
          <>
            <select
              aria-label="Moteur"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="Tous">Tous les moteurs</option>
              <option>VISE</option>
              <option>ViceHook</option>
              {view === 'Mods' && (
                <>
                  <option>Externes</option>
                  <option>Conflits</option>
                  <option>Mises à jour</option>
                  <option>À vérifier</option>
                </>
              )}
            </select>
            <select
              aria-label="Trier les mods"
              value={sort}
              onChange={(e) => order(e.target.value)}
            >
              <option>Nom</option>
              <option>Taille</option>
              <option>État</option>
              <option>Moteur</option>
            </select>
          </>
        )}
        <button
          className="std"
          disabled={c.syncing}
          onClick={() => act('refresh')}
        >
          <RefreshCw />
          {c.syncing ? 'Vérification…' : 'Vérifier les mises à jour'}
        </button>
        <button className="std" onClick={() => go(10)}>
          <Archive /> Sauvegardes
        </button>
      </div>
      {view === 'Mods' && (clashes.size > 0 || upgrades > 0) && (
        <div className="modAlerts">
          {clashes.size > 0 && (
            <button
              onClick={() => {
                setView('Touches')
                setQ('')
                setFilter('Tous')
              }}
            >
              <Keyboard />
              {Array.from(clashes).map(keyName).join(', ')} ·{' '}
              {clashes.size > 1 ? 'touches partagées' : 'touche partagée'}{' '}
              <ChevronRight />
            </button>
          )}
          {upgrades > 0 && (
            <button
              onClick={() => {
                setFilter('Mises à jour')
                setQ('')
              }}
            >
              <Download />
              {upgrades} {upgrades > 1 ? 'mises à jour' : 'mise à jour'}{' '}
              <ChevronRight />
            </button>
          )}
        </div>
      )}
      {view === 'Touches' ? (
        <div className="bindingsPage">
          <div className="keyHead">
            <Keyboard />
            <h3>Raccourcis du profil</h3>
            <small>Le point indique une touche déjà utilisée.</small>
          </div>
          {!!keys.length && !visibleKeys.length && (
            <p>Aucun raccourci ne correspond à cette recherche.</p>
          )}
          {visibleKeys
            .sort(
              (a, b) =>
                Number(!!collisions(d, b).length) -
                Number(!!collisions(d, a).length),
            )
            .map((b) => (
              <div className="keyLine" key={b.rel + b.line}>
                <div title={b.rel}>{fileLabel(b.rel)}</div>
                <ControlRow c={c} b={b} />
              </div>
            ))}
          <p>
            {keys.length
              ? 'Détection des menus et des raccourcis explicites compatibles. Les commandes contextuelles peuvent partager une touche.'
              : 'Aucun raccourci compatible détecté dans ce profil.'}
          </p>
        </div>
      ) : view === 'Fichiers' ? (
        <>
          <ExternalGroup c={c} />
          {display(all)}
        </>
      ) : !current ? (
        <div className="empty">
          {q || filter !== 'Tous'
            ? 'Aucun résultat pour ces filtres.'
            : view === 'Désactivés'
              ? 'Aucun mod désactivé.'
              : view === 'Mods'
                ? 'Tu peux aussi importer un ZIP pour ce profil.'
                : 'Aucun élément dans cette vue.'}
        </div>
      ) : (
        <div className="shelfMain">
          <div className="shelfList">
            {list.map((g) => (
              <button
                key={g.id}
                className={g.id === current.id ? 'selected' : ''}
                onClick={() => {
                  select(g.id)
                  more(30)
                }}
              >
                {mark(g)}
                <div className="linecopy">
                  <b>{g.title}</b>
                  <small>
                    {g.engine} · {g.files.length} fichier
                    {g.files.length > 1 ? 's' : ''}
                    {infos.get(g.id)?.installed
                      ? '  ·  v' + infos.get(g.id)?.installed
                      : ''}
                  </small>
                </div>
                {infos.get(g.id)?.conflict && (
                  <span title="Touche partagée" className="collision">
                    <Keyboard />
                  </span>
                )}
                {infos.get(g.id)?.update && (
                  <span className="collision" title="Mise à jour disponible">
                    <Download />
                  </span>
                )}
                <span
                  className={
                    'shelfState ' +
                    (g.state === 'Actif' || g.state === 'En jeu'
                      ? 'on'
                      : g.state === 'À vérifier'
                        ? 'warn'
                        : '')
                  }
                >
                  {g.state}
                </span>
                <ChevronRight />
              </button>
            ))}
          </div>
          <aside className="shelfDetail" key={current.id}>
            <div className="shelfIdentity">
              {mark(current)}
              <div>
                <small>{current.engine}</small>
                <h2>{current.title}</h2>
              </div>
            </div>
            <dl className="modMeta">
              <dt>Gestion</dt>
              <dd>
                {current.system
                  ? 'Composant du profil'
                  : j
                    ? 'Suivi par Studio'
                    : 'Installation externe'}
              </dd>
              {j && (
                <>
                  <dt>Paquet</dt>
                  <dd title={j.title}>{j.title}</dd>
                </>
              )}
              <dt>Taille</dt>
              <dd>{size(current.files.reduce((n, f) => n + f.size, 0))}</dd>
            </dl>
            <ModTools
              c={c}
              info={infos.get(current.id)}
              all={every}
              candidates={candidates}
            />
            <details open={!!q.trim()}>
              <summary>
                Fichiers associés ({current.files.length}) <ChevronDown />
              </summary>
              {display(current.files)}
            </details>
          </aside>
        </div>
      )}
    </>
  )
}

function Management({ c }: any) {
  const { d, p, act, go, page } = c,
    f = d.profile
  const [term, T] = useState(''),
    [take, K] = useState(60)
  const files = f.files
    .map((r: any, i: number) => ({ ...r, i }))
    .filter(
      (r: any) =>
        (page !== 13 || r.kind === 'Réglage') &&
        (page !== 12 || r.kind === 'Journal') &&
        (page !== 8 || ['Module', 'Script'].includes(r.kind)) &&
        r.rel.toLowerCase().includes(term.toLowerCase()),
    )
  const journals = d.journals.map((j: any, i: number) => (
    <details key={j.stamp}>
      <summary>
        <Package />
        <b>{j.title}</b>
        <span className="spacer" />
        {j.items.length} {j.items.length === 1 ? 'fichier' : 'fichiers'}{' '}
        <Tag>{j.state}</Tag>
        <ChevronDown />
      </summary>
      <div className="box">
        <div className="buttons">
          <button className="std" onClick={() => act('audit')}>
            Vérifier les copies
          </button>
          {['actif', 'désactivé'].includes(j.state) && (
            <button
              className="primary"
              onClick={() =>
                c.ask(
                  (j.state === 'actif'
                    ? 'Retirer les fichiers inchangés de ce paquet et conserver leur copie ?'
                    : 'Restaurer ce paquet sans écraser de fichier ?') +
                    ' ' +
                    j.title,
                  () => act('toggle', '', i),
                )
              }
            >
              {j.state === 'actif' ? 'Désactiver' : 'Restaurer'}
            </button>
          )}
        </div>
        <pre>{j.items.map((x: any) => x.rel).join('\n')}</pre>
      </div>
    </details>
  ))
  const commands: any = {
    9: [
      ['logs', 'Rechercher les erreurs'],
      ['audit', 'Contrôler les copies'],
      ['report', 'Afficher le rapport'],
    ],
    11: [
      ['report', 'Rapport du profil'],
      ['logs', 'Analyser les journaux'],
      ['snapshot', 'Capturer les empreintes'],
      ['diff', 'Comparer avec la capture'],
      ['export', 'Exporter le diagnostic'],
    ],
    12: [
      ['fps', 'Calculer les FPS'],
      ['logs', 'Lire les alertes'],
    ],
    10: [['audit', 'Vérifier les sauvegardes']],
    8: [['report', 'Inventaire complet']],
    6: [
      ['reveal', 'Afficher le dossier actif'],
      ['exportProfile', 'Exporter les empreintes'],
      ['compareProfile', 'Comparer à un export'],
    ],
  }
  return (
    <>
      <div className="callout">
        <FolderOpen />
        <div className="linecopy">
          <b>{p.root ? p.root.split(/[\\/]/).pop() : 'Laboratoire isolé'}</b>
          <small title={d.root}>{d.root}</small>
        </div>
        <button className="std" onClick={() => act('path')}>
          Choisir un dossier
        </button>
      </div>
      {page === 6 && (
        <section className="box">
          <h2>Changer de profil</h2>
          <p>
            La sélection est propre à Studio. Pour le jeu, choisis le dossier
            contenant mods ou plugins. Les laboratoires utilisent des dossiers
            séparés.
          </p>
          <div className="buttons">
            <button className="std" onClick={() => act('lab')}>
              Laboratoire isolé
            </button>
            {environments.map((x, i) => (
              <button
                className="std"
                key={i}
                onClick={() => act('engineLab', '', i)}
              >
                Laboratoire {x}
              </button>
            ))}
          </div>
          {p.profiles.map((x: string, i: number) => (
            <button
              key={i}
              className="line"
              onClick={() => act('profile', '', i)}
            >
              <Folder /> {x}
              <span className="spacer" />
              {p.root === x ? <Check /> : <ArrowRight />}
            </button>
          ))}
        </section>
      )}
      {page === 5 && (
        <section className="box">
          <h2>Versions des paquets</h2>
          <p>
            Les empreintes identiques sont signalées. Les rapprochements par nom
            restent à contrôler. Les paquets désactivés et exclus du suivi sont
            ignorés lors de l’ajout groupé.
          </p>
          <div className="buttons">
            <button className="std" onClick={() => act('refresh')}>
              Actualiser les sources
            </button>
            <button
              className="primary"
              onClick={() => {
                act('updates')
                go(3)
              }}
            >
              Ajouter les écarts à la file
            </button>
          </div>
          {!d.journals.length && <p>Aucun paquet suivi pour ce profil.</p>}
          {d.journals.map((j: any, i: number) => {
            const m =
              d.mods.find((x: Mod) => x.hash && x.hash === j.digest) ||
              d.mods.find((x: Mod) => x.title === j.title)
            return (
              <button
                className="line"
                key={i}
                onClick={() => (m ? c.open(m) : go(10))}
              >
                <b>{j.title}</b>
                <span className="spacer" />
                {m
                  ? m.hash === j.digest
                    ? 'Empreinte identique'
                    : 'Version à vérifier · ' + ver(m)
                  : 'Suivi manuel'}
                <ChevronRight />
              </button>
            )
          })}
        </section>
      )}
      {[8, 9, 11, 12, 13].includes(page) && (
        <div className="gauges">
          {[
            ['Fichiers', f.files.length],
            ['Modules', f.plugins],
            ['Scripts', f.scripts],
            ['Espace utilisé', size(f.bytes)],
          ].map(([k, n]) => (
            <div key={k}>
              <small>{k}</small>
              <strong>{n}</strong>
            </div>
          ))}
        </div>
      )}
      {commands[page] && (
        <div className="buttons">
          {commands[page].map(([op, x]: any) => (
            <button
              className="std"
              key={op}
              onClick={() =>
                op === 'snapshot'
                  ? c.ask(
                      'Remplacer les empreintes de référence pour ce profil ?',
                      () => act(op),
                    )
                  : act(op)
              }
            >
              {x}
            </button>
          ))}
        </div>
      )}
      {f.warnings.map((x: string, i: number) => (
        <p className="warning" key={i}>
          {x}
        </p>
      ))}
      {page === 8 && <HybridPanel c={c} />}
      {page === 9 && (
        <div className="box">
          <h2>Isoler un incident</h2>
          <p>
            Sur une copie de travail, teste un seul groupe à la fois, en
            vérifiant les dépendances. Conserve le même trajet. Restaure les
            paquets depuis Sauvegardes après chaque essai.
          </p>
          {['A', 'B'].map((x, i) => {
            const active = d.journals.filter((j: any) => j.state === 'actif'),
              n = Math.ceil(active.length / 2),
              a = active.slice(i * n, i * n + n)
            return a.length ? (
              <p key={x}>
                Groupe {x} · {a.map((j: any) => j.title).join(', ')}
              </p>
            ) : null
          })}
          <button onClick={() => go(10)}>
            Gérer les paquets <ArrowRight />
          </button>
        </div>
      )}
      {page === 11 && (
        <p className="help">
          La capture garde les empreintes des fichiers éligibles. Les
          sauvegardes de partie sont exclues.
        </p>
      )}
      {page === 12 && (
        <p className="help">
          Les mesures sont extraites des journaux du profil contenant des
          valeurs FPS explicites.
        </p>
      )}
      {page === 10 && (
        <section className="box">
          <h3>Paquets gérés</h3>
          {journals.length ? (
            journals
          ) : (
            <p>
              Aucune installation suivie dans ce profil. Les copies des paquets
              désactivés restent dans Studio.
            </p>
          )}
        </section>
      )}
      {[8, 12, 13].includes(page) && (
        <section className="box">
          <div className="buttons">
            <h3>Inventaire · {files.length}</h3>
            <div className="spacer" />
            <input
              value={term}
              placeholder="Filtrer les fichiers"
              onChange={(e) => T(e.target.value)}
            />
          </div>
          {files.slice(0, take).map((r: any) => (
            <button
              key={r.i}
              className="line"
              onClick={() => act('file', '', r.i)}
            >
              <FileText />
              <div className="linecopy">{r.rel}</div>
              <Tag>
                {page === 8
                  ? (f.hybrid.live.includes(r.rel.toLowerCase())
                      ? 'En jeu · '
                      : '') + hostLabel(f.hybrid, r.rel)
                  : r.kind}
              </Tag>
              {size(r.size)}
              <ArrowUpRight />
            </button>
          ))}
          {take < files.length && (
            <button onClick={() => K(take + 60)}>Afficher plus</button>
          )}
        </section>
      )}
    </>
  )
}

type Hint = { id: string; engine: string; basis: string }
// At most one background lookup can occupy the serial Blood command channel.
// A closed detail view drops its turn. Successful hints live only as long
// as their catalog record, so a source refresh also refreshes the hint.
const hints = new WeakMap<Mod, Hint>()
let pendingHint: Promise<void> | undefined
function readHint(m: Mod) {
  return new Promise<Hint | null>((resolve) => {
    const finish = (hint: Hint | null) => {
      window.clearTimeout(timeout)
      w.removeEventListener('message', receive)
      if (hint?.engine) hints.set(m, hint)
      resolve(hint)
    }
    const receive = ({ data }: MessageEvent) => {
      if (data.engineHint?.id === m.id) finish(data.engineHint)
    }
    const timeout = window.setTimeout(() => finish(null), 15000)
    w.addEventListener('message', receive)
    send('lookupEngine', m.id)
  })
}

function HybridTrial({ c, m }: { c: any; m: Mod }) {
  const { d } = c
  const h = d.profile.hybrid
  const root = d.root
  const profile = root.split(/[\\/]/).filter(Boolean).pop()
  const core = ['vise', 'vicehook'].includes(m.id)
  const original: Trial | undefined =
    d.trial?.id === m.id && d.trial.root === root ? d.trial : undefined
  const [draft, setDraft] = useState<{ when: string; edits: string[] }>({
    when: '',
    edits: [],
  })
  const edits =
    original && original.when === draft.when
      ? draft.edits
      : original?.candidates.map((b) => b.value) || []
  const trial = useMemo(
    () =>
      original
        ? {
            ...original,
            keys: Array.from(
              new Set([
                ...original.keys.filter(
                  (k) =>
                    !original.candidates.some(
                      (b) => b.value === normalizeKey(k),
                    ),
                ),
                ...edits,
              ]),
            ),
          }
        : undefined,
    [original, draft],
  )
  const [answer, setAnswer] = useState<{ record: Mod; hint: Hint } | null>(null)
  const twin = useMemo(
    () =>
      !m.engine && m.page.startsWith('https://github.com/')
        ? d.mods.find(
            (other: Mod) =>
              other.page.toLowerCase() === m.page.toLowerCase() &&
              other.basis === 'Prérequis déclarés' &&
              other.engine,
          )
        : null,
    [d.mods, m.page, m.engine],
  )
  const lookup =
    !m.engine &&
    !twin &&
    !d.privateMode &&
    (m.source === 'GTA6-Mods.fr' || m.page.startsWith('https://github.com/')) &&
    !mode.startsWith('proof')
  useEffect(() => {
    if (!lookup) return
    const record = c.map.get(m.id) as Mod
    if (hints.has(record)) return
    let closed = false
    const timer = window.setTimeout(async () => {
      while (pendingHint && !closed) await pendingHint
      if (closed) return
      let hint = hints.get(record)
      if (!hint) {
        const reply = readHint(record)
        pendingHint = reply.then(() => {
          pendingHint = undefined
        })
        hint = (await reply) || { id: record.id, engine: '', basis: '' }
      }
      if (!closed) setAnswer({ record, hint })
    }, 400)
    return () => {
      closed = true
      window.clearTimeout(timer)
    }
  }, [m.id, c.map, lookup])
  const record = c.map.get(m.id)
  const hint =
    lookup && (hints.get(record) || (answer?.record === record && answer?.hint))
  const inferred = m.engine || twin?.engine || hint?.engine
  const label =
    inferred || trial?.route || (lookup && !hint ? 'Recherche…' : 'Non précisé')
  const basis = m.engine
    ? m.basis
    : twin
      ? 'Autre fiche du même dépôt · à confirmer'
      : hint?.engine
        ? hint.basis
        : trial?.route
          ? 'Destination détectée dans le ZIP'
          : lookup && !hint
            ? 'Lecture des indications de l’auteur'
            : 'Tester le ZIP pour préciser le moteur'
  const active = useMemo(() => {
    if (!trial) return []
    const local: ReturnType<typeof libraryInfo> = c.library().infos
    return Array.from(local.values())
      .filter(
        ({ g }) =>
          !g.system &&
          !isPaused(g) &&
          (g.entry ? g.entry.i >= 0 : g.files.some((f) => f.i >= 0)),
      )
      .map(({ g, link, m: row, installed, keys, rel }) => ({
        title: g.title,
        engine: g.engine,
        files: g.files.filter((f) => f.i >= 0).map((f) => f.rel),
        rel,
        id: row?.id || g.origin || link?.id || '',
        version: installed,
        missing: g.missing,
        matched: !!(
          link ||
          g.origin ||
          (row?.hash && row.hash === d.journals[g.journal]?.digest)
        ),
        keys: keys.length ? keys.map((b) => b.value) : row?.keys || [],
        conflicts: row?.conflicts || [],
      }))
  }, [trial, d.profile, d.journals, d.mods, d.prefs.links])
  const result = trial
    ? assess(
        m,
        trial,
        active,
        d.profile.bindings.filter((b: Control) =>
          ['VISE', 'ViceHook'].includes(b.kind),
        ),
        d.profile.files.map((f: LocalFile) => f.rel),
        versionOrder,
      )
    : null
  const test = (pick = false) =>
    c.request({
      op: pick ? 'trialZip' : 'trial',
      root,
      value: m.id,
      release: m.release,
    })
  const direct = hasArchive(m)
  const reserved = trial?.keys.map(normalizeKey) || []
  const shared = (d.profile.bindings as Control[]).filter(
    (b) => isKey(b) && keyOverlap(b, b.value, reserved),
  )
  const occupied = active.flatMap((x) => x.keys.map(normalizeKey))
  const hasConflict = result?.warnings.some((s) =>
    s.includes('touche partagée'),
  )
  const tested = result && trial
  const green = result?.level === 'clear'
  const blocked = result?.level === 'blocked'
  const text = blocked
    ? 'Installation bloquée'
    : green
      ? 'Aucun blocage détecté'
      : 'À vérifier'
  const checked =
    trial &&
    new Date(trial.when).toLocaleTimeString(locale, {
      hour: '2-digit',
      minute: '2-digit',
    })
  return (
    <section className="hybridTrial" aria-label="Compatibilité hybride">
      <div className="trialHeading">
        <span className="trialGlyph">
          <Layers />
        </span>
        <div>
          <small>MOTEUR DU MOD</small>
          <strong>{label}</strong>
        </div>
        <button title={root} onClick={() => c.go(6)}>
          <FolderOpen />
          {profile}
          <ChevronRight />
        </button>
      </div>
      <div className="trialBasis">{basis}</div>
      {!core && (
        <>
          <div className={'pairLine ' + (h.ready ? 'ready' : '')}>
            <span />
            {h.ready
              ? 'Hybride · VISE ' + h.vise + ' + ViceHook ' + h.hook
              : 'Mode hybride indisponible sur ce profil'}
          </div>
          {tested && (
            <div className={'trialResult ' + result.level} aria-live="polite">
              <div className="trialStatus">
                {green ? <ShieldCheck /> : <TriangleAlert />}
                <b>{text}</b>
                <time>{checked}</time>
              </div>
              <small>
                {trial.verified
                  ? 'ZIP vérifié'
                  : trial.inspected
                    ? 'ZIP local'
                    : 'Fiche seule'}
                {trial.route ? ' · ' + trial.route : ''}
                {trial.inspected
                  ? ' · ' +
                    trial.count +
                    ' fichier' +
                    (trial.count > 1 ? 's' : '')
                  : ''}
              </small>
              {result.errors
                .concat(result.warnings)
                .slice(0, 3)
                .map((s) => (
                  <div key={s} className="trialIssue">
                    {s}
                  </div>
                ))}
              {result.errors.length + result.warnings.length > 3 && (
                <details>
                  <summary>Voir les autres points à vérifier</summary>
                  {result.errors
                    .concat(result.warnings)
                    .slice(3)
                    .map((s) => (
                      <div key={s} className="trialIssue">
                        {s}
                      </div>
                    ))}
                </details>
              )}
              {original && original.candidates.length > 0 && (
                <div className="keyFix">
                  <b>Touches du nouveau mod</b>
                  <small>
                    Appliquées à l’installation. Le ZIP reste intact.
                  </small>
                  {original.candidates.map((b, i) => (
                    <div className="controlRow" key={b.rel + b.line}>
                      <div>
                        <b>{fileLabel(b.rel)}</b>
                        <small>
                          Ligne {b.line + 1} · {keyName(b.value)} par défaut
                        </small>
                      </div>
                      <select
                        aria-label={
                          'Touche de ' + b.rel + ' ligne ' + (b.line + 1)
                        }
                        value={edits[i]}
                        onChange={(e) =>
                          setDraft({
                            when: original.when,
                            edits: edits.map((v, j) =>
                              j === i ? e.target.value : v,
                            ),
                          })
                        }
                      >
                        {b.choices.map((x) => (
                          <option
                            key={x}
                            value={x}
                            disabled={
                              x !== b.value &&
                              (occupied.includes(x) ||
                                original.keys.map(normalizeKey).includes(x) ||
                                edits.includes(x) ||
                                collisions(d, b, x).length > 0)
                            }
                          >
                            {keyName(x)}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              )}
              {hasConflict && (
                <div className="keyFix">
                  <b>Résoudre le conflit</b>
                  {shared.some((b) => b.choices.length > 0) ? (
                    <small>
                      Déplace la touche sur cette partie. Après confirmation, le
                      réglage actuel sera sauvegardé et le résultat actualisé.
                    </small>
                  ) : (
                    <small>
                      Aucun raccourci actif modifiable pour ce conflit.{' '}
                      {original?.candidates.length
                        ? 'Essaie une autre touche du nouveau mod.'
                        : 'Ces touches sont intégrées au mod.'}
                    </small>
                  )}
                  {shared.map((b) => (
                    <ControlRow
                      key={b.rel + b.line}
                      c={c}
                      b={b}
                      trialId={m.id}
                      reserved={[...reserved, ...occupied]}
                    />
                  ))}
                </div>
              )}
              {trial.automatic.length > 0 && (
                <div className="keyFix">
                  <b>Dépendances ajoutées automatiquement</b>
                  {trial.automatic.map((id) => (
                    <div key={id}>
                      {c.map.get(id)?.title} · {c.map.get(id)?.release}
                    </div>
                  ))}
                  <small>
                    Les archives seront vérifiées pendant la préparation.
                  </small>
                </div>
              )}
              {trial.additions.length > 0 && (
                <details className="trialDetails">
                  <summary>
                    {trial.additions.length} composant
                    {trial.additions.length > 1 ? 's' : ''} à ajouter à
                    l’installation
                    <ChevronDown />
                  </summary>
                  {trial.additions.map((path) => (
                    <code key={path}>{path}</code>
                  ))}
                </details>
              )}
              <details className="trialDetails" open={result.affected.size > 0}>
                <summary>
                  <span>
                    {language === 'en'
                      ? `${active.length} active mod${active.length === 1 ? '' : 's'} on this profile`
                      : `${active.length} mod${active.length === 1 ? '' : 's'} actif${active.length === 1 ? '' : 's'} sur le profil`}
                  </span>
                  <ChevronDown />
                </summary>
                {active.map((x) => (
                  <div className="trialMod" key={x.rel} title={x.rel}>
                    <b>{x.title}</b>
                    <span
                      className={result.affected.has(x.rel) ? 'collision' : ''}
                    >
                      {result.affected.has(x.rel) ? 'À vérifier' : x.engine}
                    </span>
                  </div>
                ))}
                <small>
                  Inventaire sur disque, hors mods désactivés et retirés. Les
                  fichiers non identifiés peuvent échapper au contrôle.
                </small>
              </details>
              {(trial.paths.length > 0 ||
                trial.keys.length > 0 ||
                trial.deps.length > 0) && (
                <details className="trialDetails">
                  <summary>
                    Fichiers, prérequis et touches
                    <ChevronDown />
                  </summary>
                  {trial.archive && <small>{trial.archive}</small>}
                  {trial.deps.length > 0 && (
                    <div>Prérequis · {trial.deps.join(', ')}</div>
                  )}
                  {trial.keys.length > 0 && (
                    <div>Touches · {trial.keys.map(keyName).join(', ')}</div>
                  )}
                  {trial.paths.map((path) => (
                    <code key={path}>{path}</code>
                  ))}
                  {trial.count > trial.paths.length && (
                    <small>
                      Et {trial.count - trial.paths.length} autres fichiers
                    </small>
                  )}
                </details>
              )}
              <small>
                Contrôle statique, sans installation ni exécution. Le
                fonctionnement en jeu reste à confirmer.
              </small>
            </div>
          )}
          {h.ready ? (
            <>
              <div className="trialActions">
                <button
                  className="std"
                  disabled={c.syncing}
                  onClick={() => test()}
                >
                  <ScanLine />
                  {trial
                    ? trial.inspected && !trial.verified
                      ? 'Tester la fiche'
                      : 'Relancer le test'
                    : 'Tester avec mes mods'}
                </button>
                <button
                  className="std"
                  title="Simuler avec une archive ZIP locale"
                  disabled={c.syncing}
                  onClick={() => test(true)}
                >
                  <Archive />
                  ZIP local
                </button>
              </div>
              {trial?.inspected && !result?.errors.length && (
                <button
                  className="primary stageTrial"
                  disabled={c.syncing}
                  onClick={() =>
                    c.request({
                      op: 'prepareTrial',
                      value: m.id,
                      root,
                      release: m.release,
                      digest: trial.digest,
                      edits,
                    })
                  }
                >
                  <Download />
                  Préparer l’installation
                </button>
              )}
              {!trial && (
                <small>
                  {direct
                    ? 'Le test télécharge le ZIP en mémoire, sans rien installer.'
                    : 'Analyse de la fiche. Choisis un ZIP local pour vérifier les fichiers.'}
                </small>
              )}
            </>
          ) : (
            <>
              <small>
                {h.reason ||
                  'Sélectionne une partie configurée avec les deux moteurs.'}
              </small>
              <button className="std" onClick={() => c.go(8)}>
                Vérifier le profil <ArrowRight />
              </button>
            </>
          )}
        </>
      )}
    </section>
  )
}

function Details({ c, m, comparison = false }: any) {
  m = useSource(c.feed.byId.get(m.id)?.m || m, true)
  if (language === 'en')
    m = {
      ...m,
      summary: m.summary_en || m.summary,
      details: m.details_en || m.details,
      how: m.how_en || m.how,
    }
  const { d, p, act, photo, Z } = c
  const n = comparison ? 0 : Math.min(photo, Math.max(0, m.photos.length - 1)),
    multiple = !comparison && m.photos.length > 1
  const change = (i: number) => Z((i + m.photos.length) % m.photos.length)
  const offers: Mod[] = c.feed.sources.get(m.id) || [m]
  const direct = hasArchive(m)
  return (
    <div className={'detail ' + (comparison ? 'paired' : '')}>
      <div>
        <div className="gallery">
          <Picture m={m} n={n} eager />
          {multiple && (
            <>
              <Icon title="Image précédente" onClick={() => change(n - 1)}>
                <ChevronLeft />
              </Icon>
              <Icon title="Image suivante" onClick={() => change(n + 1)}>
                <ChevronRight />
              </Icon>
              <span className="pos">
                {n + 1} / {m.photos.length}
              </span>
            </>
          )}
          {!!m.photos[n] && (
            <Icon
              title="Image originale"
              cls="original"
              onClick={() => send('open', m.photos[n])}
            >
              <ExternalLink />
            </Icon>
          )}
        </div>
        {multiple && (
          <div className="thumbs">
            {m.photos.slice(0, 24).map((url: string, i: number) => (
              <button
                title={'Image ' + (i + 1)}
                key={i}
                className={i === n ? 'selected' : ''}
                onClick={() => Z(i)}
              >
                <Picture m={m} n={i} />
              </button>
            ))}
          </div>
        )}
        {m.photos[0]?.includes('opengraph.githubassets.com') && (
          <p className="help">Aperçu du dépôt GitHub</p>
        )}
        {!comparison && (
          <div className="prose">
            {m.details && m.details !== m.summary && (
              <>
                <h3>Présentation</h3>
                <p translate="no">{m.details}</p>
              </>
            )}
            {m.how && (
              <>
                <h3>Utilisation</h3>
                <p translate="no">{m.how}</p>
              </>
            )}
            {direct && (
              <>
                <h3>Destinations prévues</h3>
                <pre>
                  {m.rules
                    .map((r: any) => r.source + '  →  ' + r.dest)
                    .join('\n')}
                </pre>
              </>
            )}
          </div>
        )}
      </div>
      <div className="facts">
        <div className="buttons">
          <Tag>{m.category}</Tag>
          <small>{m.source}</small>
          <span className="spacer" />
          <HeartBtn liked={c.p.favorites.includes(m.id)} m={m} />
        </div>
        <h2 translate="no">{name(m)}</h2>
        <small>
          {[m.author, ver(m), timing(c.feed, m)].filter(Boolean).join('  /  ')}
          {c.feed.byId.get(m.id)?.seen > 0 &&
            c.feed.byId.get(m.id)?.updated > 0 && (
              <span className="updateDay">
                Dernière date de la source ·{' '}
                {formatDay.format(c.feed.byId.get(m.id).updated)}
              </span>
            )}
        </small>
        {!comparison && offers.length > 1 && (
          <label className="otherSources">
            <span>
              <Layers size={15} />
              {language === 'en' ? 'Choose source' : 'Choisir la source'} ·{' '}
              {offers.length}
            </span>
            <select
              translate="no"
              value={m.id}
              onChange={(e) => {
                const other = c.map.get(e.target.value)
                if (other) c.open(other)
              }}
            >
              {offers.map((o) => (
                <option key={o.id} value={o.id}>
                  {[
                    o.source,
                    o.id === m.id ? ver(m) : o.release && ver(o),
                    o.author,
                    hasArchive(o)
                      ? language === 'en'
                        ? 'Verified ZIP'
                        : 'ZIP vérifié'
                      : '',
                    offers.some((q) => q.id !== o.id && q.source === o.source)
                      ? o.title
                      : '',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </option>
              ))}
            </select>
          </label>
        )}
        <HybridTrial c={c} m={m} key={m.id + d.root} />
        <p translate="no">
          {m.source === 'GTA6-Mods.fr' ? t(m.summary) : m.summary}
        </p>
        {direct && !(d.trial?.id === m.id && d.trial.inspected) && (
          <button className="primary" onClick={() => act('download', m.id)}>
            <Download /> Vérifier le ZIP · {size(m.size)}
          </button>
        )}
        {['vicehook', 'vise'].includes(m.id) && (
          <button className="primary" onClick={() => c.go(7)}>
            Ouvrir les moteurs <ArrowRight />
          </button>
        )}
        <div className="buttons">
          <button className="std" onClick={() => act('queue', m.id)}>
            {p.queue.includes(m.id) ? (
              <>
                <Check /> Retirer de la file
              </>
            ) : (
              <>
                <Plus /> Ajouter à la file
              </>
            )}
          </button>
          {m.page.startsWith('https://') && (
            <button className="std" onClick={() => send('open', m.page)}>
              Source <ExternalLink />
            </button>
          )}
        </div>
        {m.author && (
          <button onClick={() => act('follow', m.id)}>
            <User />
            {p.authors.includes(m.author)
              ? 'Ne plus suivre'
              : 'Suivre l’auteur'}
          </button>
        )}
        {!comparison && (
          <button
            onClick={() => {
              c.K(m.id)
              c.go(1)
            }}
          >
            <Layers /> Comparer à un autre mod
          </button>
        )}
        {m.source === 'aVIary' && (
          <button onClick={() => act('pin', m.id)}>
            <Bookmark />
            {p.pinned.includes(m.id)
              ? 'Reprendre les mises à jour'
              : 'Exclure des mises à jour groupées'}
          </button>
        )}
        {[
          ['Dépendances', m.deps],
          ['Versions minimales', m.requirements],
          ['Touches', m.keys],
          ['Conflits', m.conflicts],
        ].map(([label, values]: any) =>
          values.length ? (
            <div key={label}>
              <b>{label}</b>
              <p>{values.join(' · ')}</p>
            </div>
          ) : null,
        )}
        {!!m.deps.length && (
          <button
            className="std"
            onClick={() => {
              act('dependencies', m.id)
              c.go(3)
            }}
          >
            Ajouter avec les dépendances
          </button>
        )}

        {m.hash && (
          <div className="hash">
            SHA-256
            <br />
            {m.hash}
          </div>
        )}
        {m.source !== 'aVIary' && (
          <p>
            Source externe. Vérifie l’auteur et la publication avant tout import
            manuel.
          </p>
        )}
        {!direct && !comparison && !['vise', 'vicehook'].includes(m.id) && (
          <Repository key={m.page} c={c} url={m.page} />
        )}
      </div>
    </div>
  )
}
function Notifications({ c }: any) {
  const { ota, d, updates } = c
  const en = language === 'en'
  const checking =
    ota.ota === 'checking' || c.syncing || ota.ota === 'downloading'
  const install = () =>
    c.ask(
      en
        ? 'Mod Studio will verify the ZIP, close and restart. Your profiles and downloads will be kept.'
        : 'Mod Studio va vérifier le ZIP, se fermer et redémarrer. Tes profils et téléchargements seront conservés.',
      () => send('installStudio', ota.version),
    )
  return (
    <div className="notices">
      <div className="noticeTop">
        <div>
          <small>MOD STUDIO VI {ota.current && ' / ' + ota.current}</small>
          <h2>{c.bellTitle}</h2>
        </div>
        <button
          className="std"
          disabled={checking || d.privateMode}
          onClick={() => {
            send('checkStudio')
            send('engines')
            c.act('refresh')
          }}
        >
          <RefreshCw className={checking ? 'spin' : ''} />
          {en ? 'Check all' : 'Tout vérifier'}
        </button>
      </div>
      <p aria-live="polite">
        {d.privateMode
          ? en
            ? 'Automatic checks are paused in private mode.'
            : 'Vérification en pause en session privée.'
          : ota.ota === 'offline'
            ? en
              ? 'Unable to contact GitHub or verify the published package.'
              : 'GitHub indisponible ou publication impossible à vérifier.'
            : ota.ota === 'failed'
              ? en
                ? 'Installation interrupted. Check the release on GitHub.'
                : 'Installation interrompue. Vérifie la publication sur GitHub.'
              : checking
                ? en
                  ? 'Checking for updates…'
                  : 'Recherche de mises à jour…'
                : ota.ota === 'current'
                  ? en
                    ? 'Your version of Mod Studio VI is up to date.'
                    : 'Ta version de Mod Studio VI est à jour.'
                  : ota.version
                    ? en
                      ? 'A new stable version is available.'
                      : 'Une nouvelle version stable est disponible.'
                    : ''}
      </p>
      {updates.map((x: any) => (
        <div className="noticeRow" key={x.m?.id || x.name}>
          <div>
            <small translate="no">
              {x.type === 'mod'
                ? x.m.source
                : x.type === 'app'
                  ? 'GITHUB · WINDOWS X64'
                  : en
                    ? 'LOADER'
                    : 'MOTEUR'}
            </small>
            <strong translate="no">{x.name}</strong>
            <span translate="no">
              {x.from} → {x.to}
            </span>
          </div>
          {x.type === 'app' ? (
            <button
              className="primary"
              disabled={d.privateMode || checking}
              onClick={install}
            >
              <Download />
              {en ? 'Install' : 'Installer'} · {size(ota.size)}
            </button>
          ) : (
            <button
              className="std"
              onClick={() => (x.type === 'engine' ? c.go(7) : c.open(x.m))}
            >
              {x.type === 'engine'
                ? en
                  ? 'Manage'
                  : 'Gérer'
                : en
                  ? 'View mod'
                  : 'Voir le mod'}
              <ArrowRight />
            </button>
          )}
        </div>
      ))}
      {!updates.length && !checking && (
        <div className="noticeBlank">
          <Bell />
          {en
            ? 'No newer versions detected for tracked mods and loaders.'
            : 'Aucune nouvelle version détectée pour les mods suivis et les moteurs.'}
        </div>
      )}
      <div className="noticeFoot">
        <p>
          {en
            ? 'Mod alerts use the active profile, known versions and the last catalog sync.'
            : 'Les alertes de mods utilisent le profil actif, les versions connues et la dernière synchronisation.'}
        </p>
        <button
          onClick={() =>
            send(
              'open',
              'https://github.com/feretmarty-art/Mod-Studio-VI/releases/latest',
            )
          }
        >
          GitHub <ExternalLink size={15} />
        </button>
      </div>
    </div>
  )
}
function Overlay({ c }: any) {
  const { modal, d, act, map, focus, compare } = c,
    other = compare && compare !== focus && map.has(compare)
  const close = () => {
    if (modal === 'plan') act('cancel')
    c.close()
  }
  return (
    <div className="shade" onClick={close}>
      <section
        className="modal"
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modalTop">
          <button onClick={close}>
            <ArrowLeft /> Retour
          </button>
          <span className="spacer" />
          {modal === 'detail' && (
            <small>
              {other
                ? 'COMPARAISON'
                : map.get(focus)?.source === 'aVIary'
                  ? d.registry
                  : 'SOURCE EXTERNE'}
            </small>
          )}
          {other && modal === 'detail' && (
            <button onClick={() => c.K('')}>Arrêter la comparaison</button>
          )}
          <Icon title="Fermer" onClick={close}>
            <X />
          </Icon>
        </div>
        {modal === 'detail' && map.has(focus) && (
          <div className={other ? 'duel' : ''}>
            {other && <Details c={c} m={map.get(compare)} comparison />}
            <Details
              key={focus}
              c={c}
              m={map.get(focus)}
              comparison={!!other}
            />
          </div>
        )}
        {modal === 'notifications' && <Notifications c={c} />}
        {modal === 'report' && (
          <div className="box">
            <h2>{d.heading}</h2>
            <pre translate="no">
              {d.heading?.includes('/') || d.heading?.includes('.')
                ? d.body
                : t(d.body)}
            </pre>
          </div>
        )}
        {modal === 'plan' && d.plan && (
          <div className="box">
            <h2>{d.plan.title}</h2>
            <p>Destination · {d.plan.root}</p>
            {d.manual && (
              <div className="buttons">
                <span>Fichiers sans dossier</span>
                {['auto', 'mods', 'plugins', 'scripts', 'packages'].map((x) => (
                  <button
                    className={d.target === x ? 'primary' : 'std'}
                    key={x}
                    onClick={() => act('target', x)}
                  >
                    {x}
                  </button>
                ))}
              </div>
            )}
            <h3>
              {d.plan.items.length}{' '}
              {d.plan.items.length > 1 ? 'fichiers' : 'fichier'}
              {d.additions.length > 0 && ` + ${d.additions.length} prérequis`}
              {d.errors.length > 0 &&
                ` · ${d.errors.length} blocage${d.errors.length > 1 ? 's' : ''}`}
            </h3>
            {d.errors.map((s: string, i: number) => (
              <p className="warning" key={i}>
                {s}
              </p>
            ))}
            {!!d.plan.shared?.length && (
              <section className="prerequisites">
                <strong>
                  {d.additions.length
                    ? 'Composants à ajouter au profil'
                    : 'Prérequis du profil vérifiés'}
                </strong>
                {!!d.additions.length && (
                  <>
                    <ul>
                      {d.additions.map(({ rel, size: bytes }: any) => (
                        <li key={rel}>
                          <b>{rel.split('/').pop()}</b>
                          <span>{size(bytes)}</span>
                        </li>
                      ))}
                    </ul>
                    {d.additions.some((item: any) =>
                      item.rel.endsWith('/vise-menu.asi'),
                    ) && (
                      <p>
                        VISE Menu affiche les informations du mod avec la
                        génération d’images DLSS. Il ajoute aussi un menu
                        accessible avec Inser.
                      </p>
                    )}
                    <p>
                      Au prochain lancement, ces composants seront disponibles
                      pour tous les mods du profil. Ils resteront en place si tu
                      désactives ce mod.
                    </p>
                  </>
                )}
                <details>
                  <summary>
                    {d.plan.shared.length === 1
                      ? 'Voir le fichier vérifié'
                      : `Voir les ${d.plan.shared.length} fichiers vérifiés`}
                  </summary>
                  <pre>
                    {d.plan.shared.map((item: any) => item.rel).join('\n')}
                  </pre>
                </details>
              </section>
            )}
            {d.notes.length > 0 && <pre>{d.notes.join('\n')}</pre>}
            <pre>
              {d.plan.items
                .map((item: any) => item.rel + '  ·  ' + size(item.size))
                .join('\n')}
            </pre>
            {d.armed && (
              <div className="warning">
                Ferme le jeu et son lanceur. Vérifie la provenance, les
                dépendances et les fichiers ci-dessus. Le jeu pourra exécuter
                les scripts et les modules.
              </div>
            )}
            <div className="buttons">
              <button className="std" onClick={close}>
                Annuler
              </button>
              {!d.errors.length && !!d.plan.items.length && (
                <button
                  className="primary"
                  onClick={() => act(d.armed ? 'install' : 'arm')}
                >
                  {d.adopting
                    ? d.armed
                      ? 'Confirmer le suivi'
                      : 'Préparer le suivi'
                    : d.armed
                      ? 'Confirmer l’installation'
                      : 'Préparer l’installation'}
                </button>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
