import { useEffect, useLayoutEffect, useState } from 'preact/hooks'
import { Bookmark, ChevronRight, ArrowLeft, RefreshCw } from 'lucide-preact'
import { ru as t } from './i18n/ru.mjs'

export function href(params = {}) {
  const keys = Object.entries(params).filter(([,v]) => v)
  return keys.length ? '?' + new URLSearchParams(keys) : './'
}

function currentRoute() {
  return Object.fromEntries(new URLSearchParams(location.search))
}

export function useNavigation() {
  const [route, setRoute] = useState(currentRoute)
  function navigate(url, { replace = false, focus = true } = {}) {
    history.replaceState({ ...history.state, y: scrollY }, '')
    history[replace ? 'replaceState' : 'pushState']({ y: focus ? 0 : scrollY, focus }, '', url)
    setRoute(currentRoute())
  }
  useEffect(() => {
    history.scrollRestoration = 'manual'
    function back() { setRoute(currentRoute()) }
    function click(event) {
      const link = event.target.closest('a[data-nav]')
      if (!link || event.defaultPrevented || event.button || event.ctrlKey || event.shiftKey ||
        event.altKey || event.metaKey) return
      event.preventDefault()
      navigate(link.href)
    }
    window.addEventListener('popstate', back)
    document.addEventListener('click', click)
    return () => {
      window.removeEventListener('popstate', back)
      document.removeEventListener('click', click)
    }
  }, [])
  useLayoutEffect(() => {
    if (history.state?.focus) document.querySelector('main').focus({preventScroll: true})
    window.scrollTo(0, history.state?.y ?? 0)
  }, [route])
  return [route, navigate]
}

export function useStored(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('omnia.' + key))
      if (Array.isArray(initial) ? Array.isArray(saved) : typeof saved === typeof initial) return saved
    } catch {}
    return initial
  })
  const [error, setError] = useState(false)
  function save(next) {
    setValue(next)
    try { localStorage.setItem('omnia.' + key, JSON.stringify(next)) }
    catch { setError(true) }
  }
  return [value, save, error]
}

export function Crumbs({section, title}) {
  return <nav class="crumbs">
    <a data-nav href="./"><ArrowLeft size={16}/> {t.catalog}</a>
    {section && <><ChevronRight size={14}/><a data-nav href={href({section:section.id})}>{section.title}</a></>}
    {title && <><ChevronRight size={14}/><span>{title}</span></>}
  </nav>
}

export function Save({record, library}) {
  const active = library.saved.some(item => item.url === record.url)
  const label = active ? t.remove : t.add
  return <button class={'icon save' + (active ? ' marked' : '')} aria-pressed={active}
    aria-label={label} title={label} onClick={() => library.toggle(record)}>
    <Bookmark fill={active ? 'currentColor' : 'none'}/>
  </button>
}

export function Problem({error, retry, article}) {
  const message = {
    'permission-denied': t.blocked, 'not-found': t.blocked,
    unavailable: t.network, 'resource-exhausted': t.quota, config: t.config
  }[error.code] ?? t.invalid
  return <div role="alert" class="problem">
    <div><strong>{article ? t.unavailable : t.failed}</strong><p>{message}</p></div>
    <button class="outline" onClick={retry}><RefreshCw size={16}/>{t.retry}</button>
  </div>
}

export function Empty({title, hint, children}) {
  return <div class="empty">
    <div class="spark" aria-hidden="true">✦</div>
    <h2>{title}</h2>
    {hint && <p>{hint}</p>}
    {children}
  </div>
}
