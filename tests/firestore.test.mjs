import test from 'node:test'
import assert from 'node:assert/strict'
import { initializeApp, deleteApp } from 'firebase/app'
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore/lite'
import { firebaseConfig, firestoreReader } from '../src/data/firestore.mjs'

test('Пустая конфигурация обнаруживается до обращения к сети', () => {
  assert.throws(() => firebaseConfig({}), /.env.local/)
})

test('Firestore Lite запрашивает только catalog/first и читает пустой каталог', async t => {
  const requests = []
  const name = 'projects/demo-omnia/databases/(default)/documents/catalog/first'
  const fields = {
    published: { booleanValue: true }, format: { integerValue: '1' },
    items: { arrayValue: { values: [] } }, next: { nullValue: null }
  }
  const time = '2026-01-01T00:00:00Z'
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    requests.push({ path: String(url), body: options.body })
    return Response.json([{ found: { name, fields, createTime: time, updateTime: time }, readTime: time }])
  })
  const app = initializeApp({ projectId: 'demo-omnia' })
  t.after(() => deleteApp(app))
  const db = getFirestore(app)
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
  const reader = firestoreReader(db)
  await assert.rejects(reader.getPage('first/other/path'), /ID/)
  const page = await reader.getPage()
  assert.deepEqual(page, { format: 1, published: true, items: [], next: null })
  assert.equal(requests.length, 1)
  assert.match(requests[0].path, /documents:batchGet/)
  assert.deepEqual(JSON.parse(requests[0].body).documents, [name])
})
