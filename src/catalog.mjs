import {ru} from './i18n/ru.mjs'

export function normalize(text) {
  return String(text).normalize('NFKC').toLocaleLowerCase('ru').replaceAll('ё', 'е').trim()
}

export function matches(query, ...values) {
  const text = normalize(values.flat(Infinity).filter(Boolean).join(' '))
  return normalize(query).split(/\s+/).every(word => text.includes(word))
}

export function itemMatches(item, query) {
  return matches(query, Object.values(item.titles), Object.values(item.summaries ?? {}),
    item.tags, item.topics, item.names?.map(name => name.value ?? name), item.keywords,
    item.typeLabel, ru.types[item.type])
}

export function sorted(items, order, title) {
  if (!['alpha', 'reverse'].includes(order)) return items
  const collator = new Intl.Collator('ru', { sensitivity: 'base', numeric: true })
  return [...items].sort((a, b) => collator.compare(title(a), title(b)) * (order === 'alpha' ? 1 : -1))
}

export function safeUrl(value) {
  try {
    const url = new URL(value)
    if (['https:', 'http:'].includes(url.protocol)) return url.href
  } catch {}
}

export function mergePage(catalog, id, page) {
  const pages = [...catalog.pages, id]
  const ids = new Set(catalog.items.map(item => item.id))
  for (const item of page.items) {
    if (typeof item?.id !== 'string' || !item.id.trim() || item.id.includes('/') || ids.has(item.id)
      || typeof item.titles?.ru !== 'string' || !item.titles.ru.trim()
      || !Array.isArray(item.categories) || !item.categories.every(c => typeof c === 'string')
      || !Number.isInteger(item.sourceCount) || item.sourceCount < 1
      || typeof item.type !== 'string' || ['tags', 'topics', 'names', 'keywords'].some(k =>
        item[k] != null && !Array.isArray(item[k]))) throw new Error(ru.invalid)
    ids.add(item.id)
  }
  if (pages.includes(page.next)) throw new Error(ru.invalid)
  return { items: [...catalog.items, ...page.items], pages, next: page.next }
}
