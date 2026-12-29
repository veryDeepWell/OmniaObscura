import { render } from 'preact'
import { useEffect, useRef, useState } from 'preact/hooks'
import { ArrowUp, Bookmark, History, Moon, Search, Sun, X } from 'lucide-preact'
import '@fontsource-variable/manrope'
import '@fontsource-variable/lora'
import '@fontsource/cinzel/500.css'
import './styles.css'
import seal from './assets/seal.svg'
import { ru as t } from './i18n/ru.mjs'
import { mergePage } from './catalog.mjs'
import { useNavigation, useStored, href } from './navigation.jsx'
import { Catalog, Section, Library, sections } from './sections.jsx'
import { Article } from './article.jsx'

let reader
function getReader() {
  reader ??= import('./data/firestore.mjs').then(({openCatalog}) => {
    try { return openCatalog() }
    catch (error) { error.code = 'config'; throw error }
  })
  return reader
}

function useCatalog(enabled) {
  const [data, setData] = useState({ items:[], pages:[], next:'first' })
  const [loading,setLoading] = useState(true)
  const [error,setError] = useState(null)
  const busy = useRef(false)
  async function load() {
    if (!data.next || busy.current) return
    busy.current = true
    setLoading(true)
    setError(null)
    try {
      const page = await (await getReader()).getPage(data.next)
      setData(mergePage(data, data.next, page))
    } catch (e) { setError(e) }
    finally { setLoading(false); busy.current = false }
  }
  useEffect(() => {
    if (enabled && !data.pages.length && !error) load()
  }, [enabled])
  return {...data, error, loading, load}
}

function Header({route, query, navigate, theme, setTheme}) {
  const search = useRef(null)
  const mode = theme === 'light' ? 'dark' : 'light'
  function changeQuery(value) {
    if (value) {
      navigate(href({q:value}), {replace:!!query, focus:false})
      window.scrollTo(0,0)
    } else if (query) {
      navigate('./',{replace:true,focus:false})
    }
  }
  useEffect(() => {
    function keyboard(e) {
      if (e.key === '/' && e.target !== search.current && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault()
        search.current.focus()
      }
    }
    document.addEventListener('keydown', keyboard)
    return () => document.removeEventListener('keydown',keyboard)
  }, [])
  return <header class="mast">
    <div class="wrap header-inside">
      <a data-nav class="brand" href="./"><img src={seal} width="46" height="46" alt=""/>Omnia Obscura</a>
      <form class="search" role="search" onSubmit={e => {e.preventDefault(); search.current.blur()}}>
        <Search size={19}/>
        <input aria-label={t.search} ref={search} type="search" value={query} placeholder={t.search}
          onKeyDown={e => {
            if (e.key === 'Escape') { e.preventDefault(); changeQuery(''); search.current.blur() }
          }}
          onInput={e => changeQuery(e.currentTarget.value)}/>
        {query ? <button type="button" class="icon" aria-label={t.reset}
          onClick={() => {changeQuery(''); search.current.focus()}}><X size={18}/></button> : <kbd>/</kbd>}
      </form>
      <nav class="quick">
        {[[Bookmark, 'favorites'],[History,'history']].map(([Icon, name]) =>
          <a data-nav key={name} href={href({page:name})} aria-label={t[name]} title={t[name]}
            aria-current={route.page === name ? 'page' : undefined}><Icon size={20}/><span>{t[name]}</span></a>)}
        <button class="icon" aria-label={t[mode]} title={t[mode]} onClick={() => setTheme(mode)}>
          {theme === 'light' ? <Moon/> : <Sun/>}
        </button>
      </nav>
    </div>
  </header>
}

function App() {
  const [route,navigate] = useNavigation()
  const [theme, setTheme] = useStored('theme','dark')
  const [view,setView] = useStored('view','grid')
  const [saved,save,savedError] = useStored('saved',[])
  const [history,remember,historyError] = useStored('history',[])
  const query = route.q || ''
  const isLibrary = ['favorites','history'].includes(route.page)
  const section = sections.find(s => s.id === route.section)
  const catalog = useCatalog(!route.entry && !isLibrary)
  const library = {
    saved, history,
    toggle(item) {
      const rest = saved.filter(record => record.url !== item.url)
      save(rest.length === saved.length ? [item, ...rest] : rest)
    },
    visit(item) { remember([item,...history.filter(record => record.url !== item.url)].slice(0,80)) },
    clear() { remember([]) }
  }
  const props = { library, catalog, navigate, query, view, setView, route }
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.querySelector('meta[name=theme-color]').content = theme === 'dark' ? '#111210' : '#f6f2e9'
  }, [theme])
  useEffect(() => {
    if (route.entry) return
    const title = query ? t.results : section?.title || (isLibrary ? t[route.page] : route.all ? t.all : t.catalog)
    document.title = title + ' · Omnia Obscura'
  }, [route])

  return <>
    <a class="skip" href="#content">{t.skip}</a>
    <Header {...props} theme={theme} setTheme={setTheme}/>
    <main id="content" class="wrap" tabIndex="-1">
      {(savedError || historyError) && <p role="status">{t.noStorage}</p>}
      {route.entry ? <Article key={route.entry} {...props} getReader={getReader}/> :
        isLibrary ? <Library {...props}/> :
        section ? <Section key={section.id} {...props} section={section}/> :
        <Catalog {...props}/>}
    </main>
    <footer class="wrap">
      <a data-nav class="foot-brand" href="./">Omnia Obscura</a>
      <span lang="en">Everything hidden. Nothing forgotten.</span>
      <button class="subtle" onClick={() => window.scrollTo(0,0)}>{t.top}<ArrowUp size={15}/></button>
    </footer>
  </>
}

render(<App/>, document.getElementById('app'))
