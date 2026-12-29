import { setLogLevel } from 'firebase/firestore/lite'
import { openCatalog } from '../src/data/firestore.mjs'

// SDK diagnostics include the full request URL and its API key.
setLogLevel('silent')

try {
  const page = await openCatalog(process.env).getPage()
  console.log('Firestore подключён. Карточек на первой странице —', page.items.length)
} catch (error) {
  const hints = {
    'permission-denied': 'Проверь правила Firestore, документ catalog/first и поле published типа boolean со значением true.',
    'not-found': 'Проверь наличие базы (default) и документа catalog/first.',
    'resource-exhausted': 'Проверь доступную квоту Firestore.',
    'unavailable': 'Проверь подключение к интернету и доступность Firebase.',
    'invalid-argument': 'Проверь значения публичной конфигурации Firebase Web.'
  }
  const serviceDenied = error.code === 'permission-denied' &&
    error.message.includes('Permission denied on the service')
  const message = serviceDenied
    ? 'Сервис Firestore отклонил запрос. Проверь создание базы (default) и включение Cloud Firestore API в проекте.'
    : hints[error.code] ?? error.message
  console.error(error.code ? `[${error.code}] ${message}` : message)
  process.exitCode = 1
}
