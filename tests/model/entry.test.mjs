import test from 'node:test'
import assert from 'node:assert/strict'
import { checkEntry, scenarios, translation } from '../../src/model.mjs'

// Synthetic example. Nothing here is an article or a real source.
function sample() {
  const field = (variant, code, value, source) => ({
    id: variant + '-' + code, variant,
    field: { code, state: 'known', value },
    citations: [{ source, locator: source === 'a' ? 'с. 5' : 'с. 9', stance: 'supports' }]
  })
  return {
    format: 1, published: true, id: 'guardian', revision: 2,
    texts: {
      ru: { title: 'Страж', basedOn: 2 },
      en: { title: 'Guardian', basedOn: 2 }
    },
    variants: [{ id: 'north' }, { id: 'south' }],
    sources: [{ id: 'a', title: 'Пример А' }, { id: 'b', title: 'Пример Б' }],
    claims: [
      field('north', 'color', 'white', 'a'), field('north', 'wings', 2, 'a'),
      field('south', 'color', 'black', 'b'), field('south', 'wings', 0, 'b'),
      { id: 'gate', relation: { type: 'guards', target: 'gate' },
        citations: [{ source: 'b', locator: 'с. 10', stance: 'context' }] }
    ]
  }
}

test('Переводы используют один ID и одну редакцию знаний', () => {
  const entry = checkEntry(sample())
  assert.equal(translation(entry).text.title, 'Страж')
  assert.equal(translation(entry, 'en-US').text.title, 'Guardian')
  entry.texts.en.basedOn = 1
  assert.equal(translation(entry, 'en').locale, 'ru')
  assert.equal(translation(entry, 'ja').fallback, true)
  entry.revision++
  assert.throws(() => checkEntry(entry), /актуального текста/)
})

test('Условия поиска проверяются внутри одной версии с общими связями', () => {
  const versions = scenarios(checkEntry(sample()))
  const matches = (color, wings) => versions.some(({ claims }) =>
    claims.some(c => c.field?.code === 'color' && c.field.value === color) &&
    claims.some(c => c.field?.code === 'wings' && c.field.value === wings) &&
    claims.some(c => c.relation?.target === 'gate'))
  assert.ok(matches('black', 0))
  assert.ok(matches('white', 2))
  assert.ok(!matches('black', 2))
  const entry = sample()
  entry.variants = []
  entry.claims = entry.claims.slice(-1)
  assert.equal(scenarios(checkEntry(entry))[0].claims.length, 1)
})

test('Источники и локаторы обязательны, в том числе у связи', () => {
  const entry = sample()
  assert.throws(() => checkEntry({ ...entry, sources: [] }), /источник/)
  entry.claims.at(-1).citations = []
  assert.throws(() => checkEntry(entry), /локатор/)
  for (const change of [{ source: 'missing' }, { locator: ' ' }, { stance: 'other' }]) {
    const article = sample()
    Object.assign(article.claims[0].citations[0], change)
    assert.throws(() => checkEntry(article), /локатор/)
  }
})

test('Значимые ноль и false отличаются от отсутствия значения', () => {
  const entry = sample()
  const field = entry.claims[0].field
  for (const value of [0, false]) {
    field.value = value
    checkEntry(entry)
  }
  for (const state of ['unknown', 'absent', 'na']) {
    field.state = state
    field.value = 0
    assert.throws(() => checkEntry(entry), /состояние/)
    delete field.value
    checkEntry(entry)
  }
})

test('Отклоняются черновики, повторные ID, смешанные формы и чужие варианты', () => {
  const entry = sample()
  assert.throws(() => checkEntry({ ...entry, published: false }), /неопубликованная/)
  assert.throws(() => checkEntry({ ...entry, format: 2 }), /формат/)
  assert.throws(() => checkEntry({ ...entry, claims: [...entry.claims, entry.claims[0]] }), /ID/)
  entry.claims[0].statement = 'Тезис'
  assert.throws(() => checkEntry(entry), /форма/)
  entry.claims[0].variant = 'unknown'
  assert.throws(() => checkEntry(entry), /вариант/)
})
