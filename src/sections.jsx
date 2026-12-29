import sectionsData from './i18n/sections.ru.json'
import { ArrowRight, BookOpen, ChevronDown, ChevronRight, LayoutGrid, List, Trash2 } from 'lucide-preact'
import { useEffect, useState } from 'preact/hooks'
import { href, Crumbs, Save, Problem, Empty } from './navigation.jsx'
import { matches, sorted, itemMatches } from './catalog.mjs'
import { ru as t, count } from './i18n/ru.mjs'

const images = import.meta.glob('./assets/*.webp', {eager:true, import:'default'})
const numerals = 'I II III IV V VI VII VIII IX X XI XII'.split(' ')
export const sections = sectionsData.map((item, i) => ({
  ...item, roman: numerals[i], image: images['./assets/' + item.id + '.webp']
}))

export const sectionRecord = s => ({ url: href({section:s.id}), title:s.title, section:s.id, kind:t.sections })
export const entryRecord = (id, title, section) => ({ url: href({entry:id}), title, section, kind:t.entries })

function ViewSwitch({view, setView}) {
  return <div class="views" role="group" aria-label={t.view}>
    {[[LayoutGrid,'grid'],[List,'list']].map(([Icon, name]) =>
      <button key={name} aria-label={t[name]} title={t[name]} aria-pressed={view === name}
        onClick={() => setView(name)}><Icon size={19}/></button>)}
  </div>
}

function SectionCard({section:s, n, query}) {
  const hits = query && s.topics.filter(topic => matches(query, topic))
  const topic = hits?.length === 1 ? hits[0] : ''
  return <a class="plate" href={href({section:s.id, topic})} data-nav>
    <img alt="" width="621" height="412" src={s.image} loading={n < 6 ? 'eager' : 'lazy'}/>
    <span class="roman" aria-hidden="true">{s.roman}</span>
    <div class="caption">
      <span class="latin" lang="la">{s.latin}</span>
      <h2>{s.title}</h2>
      <span class={hits?.length ? 'hit' : 'topic-count'}>{hits?.length ? hits.join(' · ') : count(s.topics.length,t.topic)}</span>
    </div>
    <ArrowRight class="go" size={23} strokeWidth={1.35}/>
  </a>
}

function Select({label, value, options, onChange}) {
  return <select value={value || ''} aria-label={label} onChange={event => onChange(event.currentTarget.value)}>
    {options.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
  </select>
}

function Entries({catalog, library, query, section, topic, route, navigate, search = false}) {
  const {items, error, loading, next, load} = catalog
  const filter = (key, value) => navigate(href({...route, [key]:value}), {focus:false})
  const category = section?.id || route.category
  const base = items.filter(item => (!category || item.categories.includes(category)) &&
    (!topic || item.topics?.includes(topic)) && (!query || itemMatches(item,query)))
  const types = [...new Map(base.map(item => [item.type,item.typeLabel || t.types[item.type] || item.type]))]
  const found = sorted(base.filter(item => !route.type || item.type === route.type),
    route.order, item => item.titles.ru)

  if (search && !found.length && !error && !next) return null
  return <div class="entries">
    <div class="entries-head">
      {!route.all && <h2>{t.entries}</h2>}
      {route.all && <Select label={t.sectionFilter} value={category}
        options={[['',t.allSections], ...sections.map(s => [s.id,s.title])]}
        onChange={value => navigate(href({...route, category:value, type:''}), {focus:false})}/>}
      {!search && (types.length > 1 || route.type) && <Select label={t.type} value={route.type}
        options={[['',t.allTypes], ...types]} onChange={value => filter('type',value)}/>}
      {!search && found.length > 1 && <Select label={t.sort} value={route.order}
        options={[['',t.original],['alpha',t.alpha],['reverse',t.reverse]]} onChange={value => filter('order',value)}/>}
      {next && !loading && <span class="muted">{t.partial}</span>}
    </div>
    {found.map(item => {
      const group = sections.find(s => item.categories.includes(s.id))
      const record = entryRecord(item.id,item.titles.ru,group?.id)
      return <div key={item.id} class="row">
        <a data-nav href={record.url}>
          <div>
            <small>{[group?.title, item.typeLabel || t.types[item.type] || item.type].filter(Boolean).join(' · ')}</small>
            <h3>{record.title}</h3>
            {item.summaries?.ru && <p>{item.summaries.ru}</p>}
          </div>
          <span class="source-count">{count(item.sourceCount,t.source)}</span>
        </a>
        <Save record={record} library={library}/>
      </div>
    })}
    {loading && <p role="status">{t.pending}</p>}
    {error && <Problem error={error} retry={load}/>}
    {!error && !loading && next && <button class="outline more" onClick={load}>{query ? t.moreSearch : t.more}</button>}
    {!error && !next && !found.length && !search && <Empty
      title={topic ? t.noTopicEntries : category ? t.noSectionEntries : t.noArticles}>
      {topic ? <a data-nav href={href({section:section.id})}>{t.allTopics}</a> :
        <a data-nav href="./">{t.back}</a>}
    </Empty>}
  </div>
}

export function Catalog(props) {
  const {query, view, setView, catalog, route} = props
  const shown = sections.filter(s => matches(query,s.latin,s.title,s.topics))
  const found = catalog.items.some(item => itemMatches(item,query))
  if (route.all && !query) return <>
    <Crumbs title={t.all}/>
    <h1>{t.all}</h1>
    <Entries {...props}/>
  </>

  return <>
    <div class="toolbar">
      <h1>{query ? t.results : t.catalog}</h1>
      {!query && <span class="quantity">{count(sections.length,t.section)}</span>}
      <div class="toolbar-actions">
        <a data-nav class="articles-link" href={href({all:'1'})}><BookOpen size={18}/>{t.all}</a>
        <ViewSwitch view={view} setView={setView}/>
      </div>
    </div>
    {shown.length > 0 && <div class={'plates ' + view}>
      {shown.map((s,i) => <SectionCard key={s.id} section={s} query={query} n={i}/>)}
    </div>}
    {query && !shown.length && !found && !catalog.next && !catalog.error &&
      <Empty title={t.none} hint={t.tryOther}><a data-nav href="./">{t.reset}</a></Empty>}
    {query || catalog.items.length || catalog.error || (catalog.next && !catalog.loading && catalog.pages.length > 0)
      ? <Entries {...props} search/> : null}
  </>
}

export function Section(props) {
  const {section:s, library, route} = props
  const record = sectionRecord(s)
  useEffect(() => { library.visit(record) }, [s.id])
  const selected = s.topics.includes(route.topic) ? route.topic : ''
  const [expanded, setExpanded] = useState(false)
  useEffect(() => { setExpanded(false) }, [selected])
  return <>
    <Crumbs title={s.title}/>
    <div class="section-title">
      <img src={s.image} alt=""/>
      <div><span class="latin" lang="la">{s.latin}</span><h1>{s.title}</h1></div>
      <Save record={record} library={library}/>
    </div>
    <div class="subhead"><h2>{t.topics}</h2><span class="quantity">{s.topics.length}</span></div>
    {selected && <button class="topic-choice outline" aria-expanded={expanded} aria-controls="topic-list"
      onClick={() => setExpanded(!expanded)}>{selected}<ChevronDown size={17}/></button>}
    <div id="topic-list" class={'topics' + (selected && !expanded ? ' folded' : '')}>
      {['', ...s.topics].map(topic => <a data-nav key={topic} aria-current={topic===selected?'true':undefined}
        href={href({section:s.id,topic:topic || ''})}>{topic || t.allTopics}</a>)}
    </div>
    <Entries {...props} topic={selected}/>
  </>
}

export function Library({library, route}) {
  const isHistory = route.page === 'history'
  const items = isHistory ? library.history : library.saved
  return <>
    <Crumbs title={isHistory ? t.history : t.favorites}/>
    <div class="toolbar">
      <h1>{isHistory ? t.history : t.favorites}</h1>
      {isHistory && items.length > 0 && <button class="subtle" onClick={() => {
        if (window.confirm(t.confirm)) library.clear()
      }}><Trash2 size={16}/>{t.clear}</button>}
    </div>
    {!items.length && <Empty title={isHistory ? t.noHistory : t.noFavorites}
      hint={isHistory ? t.historyHint : t.favoriteHint}><a data-nav href="./">{t.loadCatalog}</a></Empty>}
    {items.map(item => {
      const s = sections.find(s => s.id === item.section)
      return <div class="row" key={item.url}>
        <a data-nav href={item.url}>
          {s && <img src={s.image} alt=""/>}
          <div><small>{item.kind}</small><h3>{item.title}</h3></div>
          <ChevronRight class="chev" size={18}/>
        </a>
        <Save library={library} record={item}/>
      </div>
    })}
  </>
}
