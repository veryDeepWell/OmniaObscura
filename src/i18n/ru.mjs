export const ru = {
  catalog: 'Каталог', sections: 'Разделы', all: 'Все статьи', entries: 'Статьи',
  favorites: 'Избранное', history: 'История', remove: 'Удалить из избранного',
  add: 'Добавить в избранное', clear: 'Очистить историю', confirm: 'Очистить историю на этом устройстве?',
  search: 'Поиск по энциклопедии', reset: 'Очистить поиск', results: 'Результаты поиска',
  light: 'Светлая тема', dark: 'Тёмная тема', grid: 'Плитки', list: 'Список', view: 'Вид каталога',
  none: 'Ничего не найдено', tryOther: 'Попробуйте другое название или часть слова.',
  noArticles: 'Статей пока нет', noSectionEntries: 'В этом разделе пока нет статей',
  noTopicEntries: 'В этой рубрике пока нет статей', topics: 'Рубрики', allTopics: 'Все рубрики',
  noHistory: 'История пуста', historyHint: 'Здесь появятся недавно открытые разделы и статьи.',
  noFavorites: 'В избранном пока ничего нет', favoriteHint: 'Откройте раздел или статью и нажмите на значок закладки.',
  back: 'Вернуться в каталог', more: 'Загрузить ещё', moreSearch: 'Искать на следующей странице',
  partial: 'Поиск по загруженным страницам', retry: 'Повторить', pending: 'Загрузка…',
  unavailable: 'Запись недоступна', failed: 'Не удалось загрузить статьи', invalid: 'Ошибка в формате данных',
  network: 'Нет связи с базой. Проверьте подключение и повторите попытку.',
  quota: 'Достигнут лимит обращений к базе. Попробуйте позже.',
  blocked: 'Документ не найден или закрыт для чтения.',
  config: 'Подключение к базе не настроено.', noStorage: 'Данные сохранятся только до перезагрузки.',
  sourceList: 'Источники', variants: 'Версии предания', facts: 'Характеристики', links: 'Связи',
  description: 'Описание', names: 'Другие названия', type: 'Тип', allTypes: 'Все типы',
  sort: 'Сортировка', original: 'По порядку', alpha: 'По алфавиту', reverse: 'От Я до А',
  sectionFilter: 'Раздел', allSections: 'Все разделы', skip: 'Перейти к содержимому',
  resetFilters: 'Сбросить фильтры', languages: 'Язык статьи', fallback: 'Перевод недоступен. Показан русский текст.',
  source: ['источник', 'источника', 'источников'], topic: ['рубрика', 'рубрики', 'рубрик'],
  section: ['раздел', 'раздела', 'разделов'], article: ['статья', 'статьи', 'статей'],
  state: { unknown: 'Неизвестно', absent: 'Отсутствует', na: 'Неприменимо' },
  stance: { supports: 'Подтверждает', disputes: 'Оспаривает', context: 'Контекст' },
  statuses: { unchecked: 'Не проверено', verified: 'Проверено', partial: 'Частично подтверждено',
    disputed: 'Спорно', insufficient: 'Недостаточно данных', refuted: 'Опровергнуто', na: 'Неприменимо' },
  nature: { history: 'Исторический факт', belief: 'Верование', folklore: 'Предание',
    testimony: 'Свидетельство', hypothesis: 'Гипотеза', occult: 'Оккультное учение', fiction: 'Вымысел' },
  types: { being: 'Сущность', place: 'Место', artifact: 'Артефакт', tradition: 'Традиция',
    ritual: 'Ритуал', event: 'Событие', character: 'Персонаж', legend: 'Легенда', world: 'Мир',
    phenomenon: 'Явление', person: 'Личность', work: 'Произведение', research: 'Исследование' },
  labels: {wings: 'Количество крыльев', guards: 'Охраняет', color: 'Цвет', habitat: 'Среда обитания'},
  yes: 'Да', no: 'Нет', loadCatalog: 'Открыть каталог', catalogOrder: 'Порядок разделов',
  top: 'Наверх'
}

const plural = new Intl.PluralRules('ru')
export function count(n, forms) {
  const index = {one: 0, few: 1}[plural.select(n)] ?? 2
  return n + ' ' + forms[index]
}
