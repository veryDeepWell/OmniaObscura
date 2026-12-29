import test from 'node:test'
import assert from 'node:assert/strict'
import { matches, itemMatches, mergePage, sorted, safeUrl } from '../src/catalog.mjs'
import sections from '../src/i18n/sections.ru.json' with { type: 'json' }
import { ru, count } from '../src/i18n/ru.mjs'

const page = { items:[], pages:[] }
const item = {id:'fox', type:'being', titles:{ru:'Лиса',en:'Fox'},
  names:[{value:'狐'},'Kitsune'], categories:['bestiarium'],sourceCount:1}

test('В каталоге 12 уникальных разделов и 221 рубрика', () => {
  assert.equal(new Set(sections.map(s => s.id)).size,12)
  assert.equal(sections.flatMap(s => s.topics).length,221)
  assert.ok(matches('екаи',sections[0].topics))
  assert.equal(count(221,ru.topic),'221 рубрика')
})

test('Поиск среди названий, оригиналов и транслитераций', () => {
  for (const q of ['лис','fox','狐','KITSUNE','суЩность fox']) assert.ok(itemMatches(item,q))
  assert.ok(!itemMatches(item,'дракон'))
})

test('Порядок карточек и защита от циклической пагинации', () => {
  const b = {...item, id:'wolf',titles:{ru:'Волк'}}
  const current = mergePage(page,'first',{items:[item],next:'second'})
  const result = mergePage(current,'second',{items:[b],next:null})
  assert.equal(sorted(result.items,'alpha',i => i.titles.ru)[0].id,'wolf')
  assert.equal(result.items[0].id,'fox')
  assert.throws(() => mergePage(current,'second',{items:[],next:'first'}))
  assert.throws(() => mergePage(current,'second',{items:[item],next:null}))
  assert.throws(() => mergePage(page,'first',{items:[''],next:null}))
})

test('Для внешних источников разрешён только HTTP(S)', () => {
  assert.equal(safeUrl('javascript:alert(1)'),undefined)
  assert.equal(safeUrl('https://example.com/'),'https://example.com/')
})
