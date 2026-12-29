import { initializeApp } from 'firebase/app'
import { doc, getDoc, getFirestore } from 'firebase/firestore/lite'
import { checkEntry } from '../model.mjs'

export function firebaseConfig(env) {
  const values = {
    apiKey: env.VITE_FIREBASE_API_KEY?.trim(),
    projectId: env.VITE_FIREBASE_PROJECT_ID?.trim(),
    appId: env.VITE_FIREBASE_APP_ID?.trim()
  }
  if (Object.values(values).some(value => !value)) {
    throw new Error('Заполни три значения Firebase Web в .env.local по образцу .env.example.')
  }
  return values
}

function validId(id) {
  return typeof id === 'string' && id.trim().length > 0 &&
    !id.includes('/') && id !== '.' && id !== '..'
}

export function firestoreReader(db) {
  async function read(collection, id) {
    if (!validId(id)) throw new Error('Некорректный ID документа')
    const snapshot = await getDoc(doc(db, collection, id))
    const data = snapshot.data()
    if (data?.published !== true) throw new Error('Документ недоступен')
    if (data.format !== 1) throw new Error('Ожидается числовое поле format со значением 1')
    return data
  }

  return {
    async getPage(id = 'first') {
      const page = await read('catalog', id)
      if (!Array.isArray(page.items) || (page.next !== null && !validId(page.next))) {
        throw new Error('Проверь поля каталога. items должен быть массивом, next — ID страницы или null.')
      }
      return page
    },
    async getEntry(id) {
      const entry = await read('entries', id)
      if (entry.id !== id) throw new Error('ID статьи не совпадает с адресом')
      return checkEntry(entry)
    },
    getReference: id => read('reference', id)
  }
}

export function openCatalog(env = import.meta.env) {
  return firestoreReader(getFirestore(initializeApp(firebaseConfig(env))))
}
