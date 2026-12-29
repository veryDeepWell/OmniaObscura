import { useEffect, useState } from 'preact/hooks'
import { ExternalLink } from 'lucide-preact'
import { ru as t } from './i18n/ru.mjs'
import { entryRecord, sections } from './sections.jsx'
import { translation } from './model.mjs'
import { safeUrl } from './catalog.mjs'
import { Crumbs, Save, Problem, href } from './navigation.jsx'

function group(items, label, renderItem) {
  return items.length > 0 && <section><h2>{label}</h2>{items.map(renderItem)}</section>
}

function describe(data, lang) {
  if (data == null) return ''
  if (Array.isArray(data)) return data.map(value => describe(value,lang)).join(', ')
  if (typeof data === 'boolean') return data ? t.yes : t.no
  if (typeof data !== 'object') return String(data)
  if (data[lang] || data.ru) return describe(data[lang] || data.ru,lang)
  return Object.entries(data).map(([key,value]) => key + ' — ' + describe(value,lang)).join(', ')
}

function Claims({entry, claims, lang}) {
  const show = data => describe(data,lang)
  function claimView(c) {
    const {field, relation} = c
    const code = field?.code || relation?.type
    const label = show(field?.labels || relation?.labels || entry.labels?.[code]) || t.labels[code] || code
    return <div key={c.id} class="claim">
      {field && <p><strong>{label}</strong> — {field.state === 'known' ? show(field.value) : t.state[field.state]} {field.unit}</p>}
      {relation && <p>{label} — <a data-nav href={href({entry:relation.target,lang})}>
        {show(relation.titles) || relation.target}</a></p>}
      {c.statement && <p>{show(c.statement)}</p>}
      <div class="evidence">
        <span>{[t.nature[c.nature],t.statuses[c.verification]].filter(Boolean).join(' · ')}</span>
        {c.citations.map((ref,i) => {
          const index = entry.sources.findIndex(s => s.id === ref.source) + 1
          return <a key={i} href={'#source-' + index} title={t.stance[ref.stance]}>
            [{index}] {ref.locator}{ref.stance !== 'supports' && ' · ' + t.stance[ref.stance]}
          </a>
        })}
      </div>
    </div>
  }
  return <>
    {group(claims.filter(c => c.statement),t.description,claimView)}
    {group(claims.filter(c => c.field && c.field.state !== 'na'),t.facts,claimView)}
    {group(claims.filter(c => c.relation),t.links,claimView)}
  </>
}

function Content({entry, route, library, section}) {
  const langs = Object.keys(entry.texts).filter(key => entry.texts[key].basedOn === entry.revision)
  const lang = langs.includes(route.lang) ? route.lang : 'ru'
  const {text} = translation(entry,lang)
  const record = entryRecord(entry.id,entry.texts.ru.title,section?.id)
  useEffect(() => {
    library.visit(record)
    document.title = text.title + ' · Omnia Obscura'
    if (/^#source-\d+$/.test(location.hash)) document.querySelector(location.hash)?.scrollIntoView()
  }, [entry, lang])
  return <article>
    <div class="article-title">
      <div>
        <span class="latin">{section?.latin || t.types[entry.type] || entry.type}</span>
        <h1 lang={lang}>{text.title}</h1>
      </div>
      <Save library={library} record={record}/>
    </div>
    {langs.length > 1 && <nav class="topics" aria-label={t.languages}>
      {langs.map(code => <a data-nav key={code} aria-current={lang === code ? 'true' : undefined}
        href={href({entry:entry.id,lang:code})}>{code.toUpperCase()}</a>)}
    </nav>}
    {route.lang && route.lang !== lang && <p class="muted">{t.fallback}</p>}
    {!!entry.names?.length && <p class="muted">{t.names} — {entry.names.map(n => n.value ?? n).join(', ')}</p>}
    <div lang={lang}>
      {text.summary && <p class="summary">{text.summary}</p>}
      {text.body && <p class="body">{text.body}</p>}
    </div>
    <Claims lang={lang} entry={entry} claims={entry.claims.filter(c => c.variant == null)}/>
    {group(entry.variants, t.variants, v => <div key={v.id} class="variant">
      <h3>{describe(v.labels ?? v.id,lang)}</h3>
      <Claims lang={lang} entry={entry} claims={entry.claims.filter(c => c.variant === v.id)}/>
    </div>)}
    <section>
      <h2>{t.sourceList}</h2>
      <ol class="sources">
        {entry.sources.map((s,i) => <li id={'source-' + (i+1)} key={s.id}>
          {safeUrl(s.url) ? <a href={safeUrl(s.url)} target="_blank" rel="noopener noreferrer">{s.title} <ExternalLink size={14}/></a> : s.title}
          <div class="muted">{[s.authors?.join(', '),s.edition,s.publisher,s.year,s.doi,s.isbn].filter(Boolean).join(' · ')}</div>
        </li>)}
      </ol>
    </section>
  </article>
}

export function Article({route,library,getReader}) {
  const [entry,setEntry] = useState(null)
  const [error,setError] = useState(null)
  const [attempt,setAttempt] = useState(0)
  useEffect(() => {
    let current = true
    setError(null)
    document.title = t.entries + ' · Omnia Obscura'
    getReader().then(reader => reader.getEntry(route.entry))
      .then(data => {if (current) setEntry(data)})
      .catch(err => {if (current) setError(err)})
    return () => {current = false}
  }, [attempt])
  const section = sections.find(s => entry?.categories?.includes(s.id))
  return <>
    <Crumbs section={section} title={entry?.texts.ru.title}/>
    {entry ? <Content {...{entry,section,route,library}}/> :
      error ? <Problem error={error} article retry={() => setAttempt(attempt+1)}/> :
        <p role="status">{t.pending}</p>}
  </>
}
