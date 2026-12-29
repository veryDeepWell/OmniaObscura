// Pure read-side contract. No database access, credentials or publishing logic.
export function translation(entry, locale = 'ru') {
  const preferred = Intl.getCanonicalLocales(locale)[0]
  for (const tag of new Set([preferred, preferred.split('-')[0], 'ru'])) {
    const text = entry.texts[tag]
    if (text?.basedOn === entry.revision && text.title?.trim()) {
      return { locale: tag, fallback: tag !== preferred, text }
    }
  }
  throw new Error('Нет актуального текста')
}

export function scenarios(entry) {
  const variants = entry.variants.length ? entry.variants.map(item => item.id) : [null]
  return variants.map(id => ({
    id,
    claims: entry.claims.filter(c => c.variant == null || c.variant === id)
  }))
}

function uniqueIds(items) {
  const ids = new Set(items.map(item => item.id))
  if (ids.size !== items.length || items.some(item => !item.id?.trim())) {
    throw new Error('Пустой или повторяющийся ID')
  }
  return ids
}

export function checkEntry(entry) {
  if (entry.format !== 1 || entry.published !== true || !entry.id?.trim() ||
      !Number.isSafeInteger(entry.revision) || entry.revision <= 0) {
    throw new Error('Неверный формат или неопубликованная запись')
  }
  translation(entry, 'ru')
  const sources = uniqueIds(entry.sources)
  if (!sources.size || entry.sources.some(source => !source.title?.trim())) {
    throw new Error('Укажите источник')
  }
  const variants = uniqueIds(entry.variants)
  uniqueIds(entry.claims)
  for (const claim of entry.claims) {
    if (claim.variant != null && !variants.has(claim.variant)) {
      throw new Error('Неизвестный вариант')
    }
    if (!claim.citations?.length || claim.citations.some(c =>
      !sources.has(c.source) || !c.locator?.trim() ||
      !['supports', 'disputes', 'context'].includes(c.stance))) {
      throw new Error('Проверьте ссылку и локатор')
    }
    if ([claim.statement, claim.field, claim.relation].filter(v => v != null).length !== 1) {
      throw new Error('У утверждения должна быть одна форма')
    }
    if (claim.field != null) {
      const { state, value } = claim.field
      if (!['known', 'unknown', 'absent', 'na'].includes(state) ||
          (state === 'known') !== (value != null)) {
        throw new Error('Неверное состояние поля')
      }
    }
    if (claim.relation != null && (!claim.relation.type?.trim() || !claim.relation.target?.trim())) {
      throw new Error('Не указаны тип или цель связи')
    }
  }
  return entry
}
